import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/**
 * Cloudflare Workers AI - Free tier AI inference
 * Models available: LLaMA, Stable Diffusion, Whisper, etc.
 */

interface WorkersAIRequest {
  model: string;
  task: "text-generation" | "text-classification" | "summarization" | "image-classification" | "translation";
  input: string | string[];
  options?: Record<string, unknown>;
}

const AVAILABLE_MODELS = {
  "text-generation": "@cf/meta/llama-2-7b-chat-int8",
  "text-classification": "@cf/huggingface/distilbert-sst-2-int8",
  "summarization": "@cf/facebook/bart-large-cnn",
  "image-classification": "@cf/microsoft/resnet-50",
  "translation": "@cf/meta/m2m100-1.2b",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const accountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
    const apiToken = Deno.env.get("CLOUDFLARE_API_TOKEN");

    if (!accountId || !apiToken) {
      return new Response(
        JSON.stringify({ 
          error: "Cloudflare Workers AI not configured",
          needsSetup: true 
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: WorkersAIRequest = await req.json();
    const { model, task, input, options = {} } = body;

    if (!task || !input) {
      return new Response(
        JSON.stringify({ error: "task and input are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use specified model or default for task
    const modelId = model || AVAILABLE_MODELS[task];
    if (!modelId) {
      return new Response(
        JSON.stringify({ error: `Unknown task: ${task}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build request body based on task
    let requestBody: Record<string, unknown>;
    
    switch (task) {
      case "text-generation":
        requestBody = {
          prompt: input,
          max_tokens: options.maxTokens || 256,
          temperature: options.temperature || 0.7,
        };
        break;
      
      case "text-classification":
        requestBody = { text: input };
        break;
      
      case "summarization":
        requestBody = { 
          input_text: input,
          max_length: options.maxLength || 150,
        };
        break;
      
      case "translation":
        requestBody = {
          text: input,
          source_lang: options.sourceLang || "en",
          target_lang: options.targetLang || "es",
        };
        break;
      
      default:
        requestBody = { input };
    }

    console.log(`Running Workers AI: ${modelId} for task ${task}`);

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${modelId}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Workers AI error:", errorText);
      return new Response(
        JSON.stringify({ error: `Workers AI error: ${response.status}` }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = await response.json();

    return new Response(
      JSON.stringify({
        success: true,
        model: modelId,
        task,
        result: result.result,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Workers AI error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
