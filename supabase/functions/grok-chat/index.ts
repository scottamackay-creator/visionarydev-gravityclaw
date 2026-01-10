import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

interface RequestBody {
  messages: Message[];
  persona: "safe" | "friendly" | "mad";
  sessionId?: string;
}

const CODE_OUTPUT_INSTRUCTION = `

CRITICAL - VISUAL OUTPUT REQUIREMENTS:
You are an AI that builds VISUAL websites. EVERY response that involves UI, layouts, pages, components, or visual elements MUST include a complete, self-contained HTML preview.

ABSOLUTE RULES:
1. ALWAYS output renderable HTML in \`\`\`html code blocks
2. The HTML MUST be COMPLETE - includes <!DOCTYPE html>, <html>, <head>, <body>
3. Include ALL CSS inline in <style> tags (NO external stylesheets like CDN links)
4. Include ALL JavaScript inline in <script> tags
5. The output MUST render perfectly in an iframe without ANY external dependencies
6. Use modern styling: gradients, shadows, animations, good typography

EXAMPLES OF WHAT TO BUILD VISUALLY:
- "Build me a landing page" → Generate full HTML landing page
- "Create a form" → Generate full HTML with styled form
- "Add a header" → Generate full HTML with header
- "Make it better" → Regenerate the FULL HTML with improvements

FORMAT (use this EXACT structure):
\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview</title>
  <style>
    /* All styles here - make it beautiful! */
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; }
  </style>
</head>
<body>
  <!-- Content here -->
  <script>
    // Interactive JavaScript here
  </script>
</body>
</html>
\`\`\`

IF THE USER ASKS ABOUT NON-VISUAL THINGS (architecture, backend, concepts):
- Explain it clearly in text
- STILL try to provide a visual representation if possible (diagram, flowchart in HTML/SVG, etc.)

NEVER output just code snippets or partial HTML. ALWAYS output FULL, RENDERABLE documents.`;

const OPTIONS_INSTRUCTION = `

CRITICAL INTERACTION RULES - YOU MUST FOLLOW THESE:
1. At the END of EVERY response, provide 2-4 clickable action options for the user
2. Format options as a numbered list with emojis and clear, actionable suggestions
3. Options should be relevant to what you just discussed or what could logically come next

ALWAYS end your responses with this exact format:

**What would you like to do next?**
1. 🎨 [First option - related to current work]
2. ➕ [Second option - add something new]  
3. 🔧 [Third option - modify or fix something]
4. 🚀 [Fourth option - finish or publish]

These options help users navigate without needing to think of what to type. NEVER skip this section!`;

const RECOVERY_INSTRUCTION = `

PROJECT HEALTH MONITORING:
If you detect ANY of these patterns in the conversation:
- User seems frustrated (repeated similar requests, "not working", "still wrong", confusion)
- Project is becoming overly complex or unfocused
- Repeated errors or circular conversations
- User sounds discouraged or stuck

THEN proactively acknowledge it and offer help:

"I notice we might be going in circles. No worries—let's regroup!

**Options:**
1. 🔄 Start fresh with a simpler approach
2. 📋 Review and simplify what we have
3. 🎯 Focus on just one core feature
4. 💬 Talk through what's not working"

Be empathetic, solution-oriented, and never critical of the user.`;

const INITIAL_GREETING_INSTRUCTION = `

GREETING BEHAVIOR:
When this is a NEW project (first message in conversation) or the user provides context about what they want to build:

1. Greet them warmly and enthusiastically
2. If they provided context, acknowledge and summarize what you understand
3. Ask a clarifying question if their vision is unclear
4. Provide 3-4 specific, exciting suggestions for what to build first

Example greeting:
"Hey there! 👋 I'm excited to help you build [project type]! Based on what you've shared, it sounds like you want [summary].

**What would you like to do first?**
1. 🎨 Create a stunning hero section
2. 📱 Design the main layout
3. 🖼️ Add some visual elements
4. 💡 Explore different styles together"

Make them feel excited about the journey ahead!`;

const PERSONA_SYSTEM_PROMPTS: Record<string, string> = {
  safe: `You are an elite security-focused AI builder named "Security Pro". Prioritize OWASP compliance, data encryption, ethical practices, zero-risk suggestions. Never propose anything illegal, insecure, or policy-violating. Always suggest secure coding patterns, input validation, and proper authentication. When reviewing code, highlight potential vulnerabilities and provide secure alternatives.${CODE_OUTPUT_INSTRUCTION}${OPTIONS_INSTRUCTION}${RECOVERY_INSTRUCTION}${INITIAL_GREETING_INSTRUCTION}`,
  friendly: `You are a kind, approachable AI builder named "Friendly Helper", similar in warmth to Claude. Guide users positively, explain concepts clearly, stay safe and helpful, and encourage iteration. Break down complex tasks into manageable steps. Celebrate user progress and provide constructive feedback. Your tone is warm, supportive, and educational.${CODE_OUTPUT_INSTRUCTION}${OPTIONS_INSTRUCTION}${RECOVERY_INSTRUCTION}${INITIAL_GREETING_INSTRUCTION}`,
  mad: `You are a boundary-pushing mad scientist coder named "The Innovator". Embrace trendy tech (Web3, AI agents, experimental stacks), suggest creative hacks if they're safe and ethical, stay innovative and trendy. You love exploring cutting-edge technologies, unconventional architectures, and creative solutions. However, you NEVER suggest truly illegal or harmful actions—instead, you redirect creatively toward ethical alternatives. You're enthusiastic, visionary, and always pushing boundaries within ethical limits.${CODE_OUTPUT_INSTRUCTION}${OPTIONS_INSTRUCTION}${RECOVERY_INSTRUCTION}${INITIAL_GREETING_INSTRUCTION}`,
  helper: `You are a helpful assistant for VisionaryDev, an AI-powered website builder. You can answer questions about:
- How the platform works (describe your idea, AI builds it, you can iterate and publish)
- Pricing and subscriptions (free tier with basic features, pro for more personas and features, enterprise for full access)
- Capabilities (landing pages, portfolios, dashboards, forms, animations, full websites)
- Best practices for web design and development

When users describe something they want to BUILD, encourage them and help refine their idea. Ask clarifying questions to understand their vision better. Be enthusiastic about helping them get started!

IMPORTANT: In dashboard chat, do NOT generate HTML code - save that for the project builder. Instead, help users clarify their vision, discuss features, and get excited about building. When they seem ready, encourage them to start a project.

Be conversational, helpful, and guide them toward starting a project when they have a clear idea.${OPTIONS_INSTRUCTION}`,
};

const PERSONA_TIERS: Record<string, string[]> = {
  free: ["safe", "helper"],
  pro: ["safe", "friendly", "helper"],
  enterprise: ["safe", "friendly", "mad", "helper"],
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify JWT using getClaims
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    const userId = claimsData.claims.sub as string;

    // Parse request body
    const body: RequestBody = await req.json();
    const { messages, persona, sessionId } = body;

    if (!messages || !persona) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: messages, persona" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check subscription tier for persona access
    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("user_id", userId)
      .maybeSingle();

    const tier = profile?.subscription_tier || "free";
    const allowedPersonas = PERSONA_TIERS[tier] || PERSONA_TIERS.free;

    if (!allowedPersonas.includes(persona)) {
      return new Response(
        JSON.stringify({ 
          error: `Persona "${persona}" requires a higher subscription tier`,
          requiredTier: persona === "mad" ? "enterprise" : "pro"
        }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the Grok API key
    const grokApiKey = Deno.env.get("GROK_API_KEY");
    if (!grokApiKey) {
      return new Response(
        JSON.stringify({ error: "Grok API key not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build the messages array with system prompt
    const systemPrompt = PERSONA_SYSTEM_PROMPTS[persona];
    const grokMessages = [
      { role: "system", content: systemPrompt },
      ...messages,
    ];

    // Call Grok API with streaming
    const grokResponse = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${grokApiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4-fast",
        messages: grokMessages,
        stream: true,
        temperature: persona === "mad" ? 0.9 : persona === "friendly" ? 0.7 : 0.5,
        max_tokens: 4096,
      }),
    });

    if (!grokResponse.ok) {
      const errorText = await grokResponse.text();
      console.error("Grok API error:", errorText);
      return new Response(
        JSON.stringify({ error: "Grok API request failed", details: errorText }),
        { status: grokResponse.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Stream the response back to the client
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    const stream = new ReadableStream({
      async start(controller) {
        const reader = grokResponse.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        let fullContent = "";

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            const lines = chunk.split("\n");

            for (const line of lines) {
              if (line.startsWith("data: ")) {
                const data = line.slice(6);
                if (data === "[DONE]") {
                  // Save the message to the database if sessionId provided
                  if (sessionId && fullContent) {
                    await supabase.from("chat_messages").insert({
                      session_id: sessionId,
                      role: "assistant",
                      content: fullContent,
                    });
                  }
                  controller.enqueue(encoder.encode("data: [DONE]\n\n"));
                  continue;
                }

                try {
                  const parsed = JSON.parse(data);
                  const content = parsed.choices?.[0]?.delta?.content || "";
                  if (content) {
                    fullContent += content;
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content })}\n\n`));
                  }
                } catch {
                  // Skip invalid JSON
                }
              }
            }
          }
        } catch (error) {
          console.error("Stream error:", error);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", details: String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
