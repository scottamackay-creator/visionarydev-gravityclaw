import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ConsumeCreditsRequest {
  amount: number;
  description: string;
  metadata?: Record<string, string | number | boolean>;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  try {
    // Get authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error("User not authenticated");
    }

    const { amount, description, metadata = {} }: ConsumeCreditsRequest = await req.json();

    if (!amount || amount <= 0) {
      throw new Error("Invalid credit amount");
    }

    // Use service role for RPC call
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Consume credits using database function
    const { data, error } = await supabaseAdmin.rpc("consume_credits", {
      p_user_id: user.id,
      p_amount: amount,
      p_description: description,
      p_metadata: metadata,
    });

    if (error) {
      console.error("Error consuming credits:", error);
      throw new Error("Failed to consume credits");
    }

    if (data === false) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Insufficient credits",
          message: "You don't have enough credits for this action. Please top up or upgrade your plan."
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 402 }
      );
    }

    return new Response(
      JSON.stringify({ success: true, message: "Credits consumed successfully" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error:", message);
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
