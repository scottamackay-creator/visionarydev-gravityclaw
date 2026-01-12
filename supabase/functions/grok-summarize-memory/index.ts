import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SummaryRequest {
  projectId: string;
  forceUpdate?: boolean;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Get auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the user
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { projectId, forceUpdate = false }: SummaryRequest = await req.json();

    if (!projectId) {
      return new Response(
        JSON.stringify({ error: "Missing projectId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get project memory
    const { data: memory, error: memoryError } = await supabase
      .from("grok_project_memory")
      .select("*")
      .eq("project_id", projectId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (memoryError) {
      throw memoryError;
    }

    if (!memory) {
      return new Response(
        JSON.stringify({ error: "No memory found for this project" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if we need to summarize (every 50 messages or forced)
    const messageThreshold = 50;
    const messagesSinceLastSummary = memory.total_message_count - (memory.last_summarized_at ? 0 : 0);
    
    if (!forceUpdate && messagesSinceLastSummary < messageThreshold) {
      return new Response(
        JSON.stringify({ 
          message: "Summary not needed yet",
          messagesUntilSummary: messageThreshold - messagesSinceLastSummary,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the project's chat session
    const { data: project } = await supabase
      .from("projects")
      .select("chat_session_id, title")
      .eq("id", projectId)
      .single();

    if (!project?.chat_session_id) {
      return new Response(
        JSON.stringify({ error: "No chat session found for this project" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get all messages from the chat session
    const { data: messages, error: messagesError } = await supabase
      .from("chat_messages")
      .select("role, content, created_at")
      .eq("session_id", project.chat_session_id)
      .order("created_at", { ascending: true });

    if (messagesError) {
      throw messagesError;
    }

    if (!messages || messages.length === 0) {
      return new Response(
        JSON.stringify({ message: "No messages to summarize" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get memory entries for additional context
    const { data: memoryEntries } = await supabase
      .from("grok_memory_entries")
      .select("entry_type, content, importance")
      .eq("project_id", projectId)
      .order("importance", { ascending: false })
      .limit(20);

    // Prepare the conversation text
    const conversationText = messages
      .map(m => `${m.role.toUpperCase()}: ${m.content}`)
      .join("\n\n");

    const entriesText = memoryEntries?.length 
      ? `\n\nIMPORTANT NOTES:\n${memoryEntries.map(e => `[${e.entry_type}] ${e.content}`).join("\n")}`
      : "";

    // Call Grok to generate summary
    const grokApiKey = Deno.env.get("GROK_API_KEY");
    if (!grokApiKey) {
      return new Response(
        JSON.stringify({ error: "Grok API key not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const summaryPrompt = `You are a project memory summarizer. Analyze this conversation history from a web design project and create a comprehensive summary that captures:

1. **Project Vision**: What the user is building (high-level goal)
2. **Current State**: Where the project stands now
3. **Key Decisions**: Important choices made and why
4. **User Preferences**: Design preferences, likes/dislikes discovered
5. **What Works**: Successful approaches and designs
6. **What Was Rejected**: Things the user didn't like
7. **Next Steps**: What should happen next

PROJECT: ${project.title || "Untitled Project"}

CONVERSATION:
${conversationText}
${entriesText}

Create a structured summary that a future AI can use to continue this project seamlessly. Be concise but comprehensive. Focus on actionable insights.`;

    const grokResponse = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${grokApiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4-fast",
        messages: [
          { role: "system", content: "You are an expert at summarizing project conversations. Create clear, actionable summaries that preserve context." },
          { role: "user", content: summaryPrompt },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      }),
    });

    if (!grokResponse.ok) {
      const errorText = await grokResponse.text();
      console.error("Grok API error:", errorText);
      throw new Error("Failed to generate summary");
    }

    const grokData = await grokResponse.json();
    const summary = grokData.choices?.[0]?.message?.content;

    if (!summary) {
      throw new Error("No summary generated");
    }

    // Extract key information from the summary using another AI call
    const extractionPrompt = `From this project summary, extract structured data:

${summary}

Return a JSON object with these fields:
{
  "vision": "one sentence project vision",
  "phase": "current phase (e.g., 'initial', 'designing hero', 'refining', 'adding features', 'polish')",
  "next_steps": ["array", "of", "next", "steps"],
  "styles": {
    "colors": ["primary colors used"],
    "fonts": ["fonts mentioned"],
    "vibe": "overall design vibe"
  }
}

Only return valid JSON, no other text.`;

    const extractionResponse = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${grokApiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4-fast",
        messages: [
          { role: "system", content: "You extract structured data from text. Return only valid JSON." },
          { role: "user", content: extractionPrompt },
        ],
        temperature: 0.1,
        max_tokens: 500,
      }),
    });

    let extractedData = {};
    if (extractionResponse.ok) {
      const extractData = await extractionResponse.json();
      const extractContent = extractData.choices?.[0]?.message?.content;
      if (extractContent) {
        try {
          // Try to parse JSON, handling potential markdown code blocks
          let jsonStr = extractContent.trim();
          if (jsonStr.startsWith("```")) {
            jsonStr = jsonStr.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
          }
          extractedData = JSON.parse(jsonStr);
        } catch {
          console.log("Failed to parse extracted data, using defaults");
        }
      }
    }

    // Update the project memory with the summary
    const updateData: Record<string, unknown> = {
      conversation_summary: summary,
      last_summarized_at: new Date().toISOString(),
      total_message_count: messages.length,
      updated_at: new Date().toISOString(),
    };

    // Add extracted data if available
    const extracted = extractedData as Record<string, unknown>;
    if (extracted.vision) updateData.project_vision = extracted.vision;
    if (extracted.phase) updateData.current_phase = extracted.phase;
    if (extracted.next_steps) updateData.next_steps = extracted.next_steps;
    if (extracted.styles) {
      updateData.established_styles = {
        ...memory.established_styles,
        ...(extracted.styles as Record<string, unknown>),
      };
    }

    const { error: updateError } = await supabase
      .from("grok_project_memory")
      .update(updateData)
      .eq("id", memory.id);

    if (updateError) {
      throw updateError;
    }

    // Compress old memory entries (keep only high-importance ones)
    const { error: deleteError } = await supabase
      .from("grok_memory_entries")
      .delete()
      .eq("project_id", projectId)
      .lt("importance", 6)
      .lt("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

    if (deleteError) {
      console.error("Failed to clean old entries:", deleteError);
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        summary,
        extractedData,
        messagesProcessed: messages.length,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
