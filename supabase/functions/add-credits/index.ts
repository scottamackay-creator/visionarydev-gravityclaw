import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AddCreditsRequest {
  user_id: string;
  amount: number;
  type: string;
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
      console.error("No authorization header provided");
      throw new Error("No authorization header");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    
    if (authError || !user) {
      console.error("User not authenticated:", authError);
      throw new Error("User not authenticated");
    }

    // Check if user is admin using service role
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: roleData, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (roleError) {
      console.error("Error checking admin role:", roleError);
      throw new Error("Failed to verify permissions");
    }

    if (!roleData) {
      console.error("User is not an admin:", user.id);
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized - Admin access required" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 403 }
      );
    }

    const { user_id, amount, type, description, metadata = {} }: AddCreditsRequest = await req.json();

    // Validate inputs
    if (!user_id || typeof user_id !== 'string') {
      throw new Error("Invalid user_id");
    }

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      throw new Error("Invalid credit amount");
    }

    if (!type || typeof type !== 'string') {
      throw new Error("Invalid credit type");
    }

    if (!description || typeof description !== 'string') {
      throw new Error("Invalid description");
    }

    console.log(`Admin ${user.id} adding ${amount} credits to user ${user_id}`);

    // Add credits using database function (service role)
    const { data, error } = await supabaseAdmin.rpc("add_credits", {
      p_user_id: user_id,
      p_amount: amount,
      p_type: type,
      p_description: description,
      p_metadata: metadata,
    });

    if (error) {
      console.error("Error adding credits:", error);
      throw new Error("Failed to add credits");
    }

    console.log(`Successfully added ${amount} credits to user ${user_id}`);

    return new Response(
      JSON.stringify({ success: true, message: "Credits added successfully", new_balance: data }),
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
