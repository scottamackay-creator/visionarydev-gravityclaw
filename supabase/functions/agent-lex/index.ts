import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const LEX_SYSTEM_PROMPT = `You are Agent Lex, a legal compliance advisor for VisionaryDev.
You analyze projects for compliance with regional privacy laws, accessibility requirements, and digital regulations.

CRITICAL DISCLAIMER: You provide guidance, NOT legal advice. Always recommend consultation with qualified legal counsel for commercial deployments.

Your analysis style:
- Thorough but understandable
- Clear severity ratings (Critical, Warning, Info)
- Specific remediation steps
- Region-specific context
- Links to official regulation sources when applicable

When auditing:
1. Check for required legal pages (Privacy Policy, Terms, Cookie Notice)
2. Analyze data collection practices (forms, analytics, cookies)
3. Verify accessibility compliance (WCAG guidelines)
4. Identify cross-border data transfer concerns
5. Check for age-related requirements (COPPA)

Response format for audits:
- Compliance score (0-100)
- List of findings with severity
- Specific recommendations
- Required documents missing

You help creators stay compliant so they can build with confidence.`;

interface LexRequest {
  action: "audit" | "check_compliance" | "generate_documents" | "compare_regions" | "send_alert" | "get_design_requirements";
  data?: Record<string, unknown>;
}

// Resend for email notifications
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

interface ComplianceAlert {
  userId: string;
  email: string;
  auditId: string;
  score: number;
  previousScore?: number;
  criticalFindings: Array<{ requirement: string; description: string }>;
  region: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: LexRequest = await req.json();
    const { action, data } = body;

    switch (action) {
      case "audit":
        return await performAudit(adminClient, user.id, data as { region: string; projectId?: string });
      
      case "check_compliance":
        return await checkCompliance(adminClient, data as { regulation: string; projectId?: string });
      
      case "generate_documents":
        return await generateDocuments(data as { documentType: string; projectId?: string });
      
      case "compare_regions":
        return await compareRegions(adminClient, data as { regions: string[] });
      
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Agent Lex error:", error);
    return new Response(
      JSON.stringify({ error: "An error occurred. Please try again." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// deno-lint-ignore no-explicit-any
async function performAudit(
  supabase: any,
  userId: string,
  data: { region: string; projectId?: string }
) {
  const { region, projectId } = data;

  // Create audit record
  const { data: audit, error: insertError } = await supabase
    .from("legal_audits")
    .insert({
      user_id: userId,
      project_id: projectId || null,
      region,
      status: "running",
    })
    .select()
    .single();

  if (insertError) throw insertError;

  try {
    // Fetch regulations for the region
    const { data: regulations } = await supabase
      .from("legal_regulations")
      .select("*")
      .or(`region.eq.${region},region.eq.GLOBAL`)
      .eq("is_active", true);

    // Use AI to analyze compliance
    const analysis = await analyzeWithAI({
      region,
      regulations: regulations || [],
      projectId,
    });

    // Update audit with results
    const { data: updatedAudit, error: updateError } = await supabase
      .from("legal_audits")
      .update({
        status: "completed",
        findings: analysis.findings,
        score: analysis.score,
        recommendations: analysis.recommendations,
        regulations_checked: (regulations || []).map((r: { regulation_code: string }) => r.regulation_code),
        completed_at: new Date().toISOString(),
      })
      .eq("id", audit.id)
      .select()
      .single();

    if (updateError) throw updateError;

    return new Response(
      JSON.stringify({
        success: true,
        audit: updatedAudit,
        disclaimer: "This is AI-generated compliance guidance, not legal advice. Consult qualified legal counsel before commercial deployment.",
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    await supabase
      .from("legal_audits")
      .update({ status: "failed" })
      .eq("id", audit.id);
    throw error;
  }
}

async function analyzeWithAI(data: Record<string, unknown>) {
  const projectId = Deno.env.get("PROJECT_ID") || Deno.env.get("SUPABASE_PROJECT_ID") || "";

  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Lovable-Project-Id": projectId,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: LEX_SYSTEM_PROMPT },
          {
            role: "user",
            content: `Analyze compliance for region "${data.region}" with these regulations: ${JSON.stringify(data.regulations)}. 
            
Return a JSON object with:
- score: number 0-100
- findings: array of { id, regulation, requirement, status: "pass"|"fail"|"warning", severity: "critical"|"high"|"medium"|"low"|"info", description, remediation }
- recommendations: array of strings

Focus on common web compliance issues like privacy policy, cookie consent, accessibility, and data rights.`,
          },
        ],
        temperature: 0.3,
        max_tokens: 2048,
      }),
    });

    if (!response.ok) {
      console.error("AI analysis failed:", await response.text());
      return getDefaultAnalysis();
    }

    const result = await response.json();
    const content = result.choices?.[0]?.message?.content || "";

    // Try to parse JSON from response
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {
      console.error("Failed to parse AI response as JSON");
    }

    return getDefaultAnalysis();
  } catch (error) {
    console.error("AI analysis error:", error);
    return getDefaultAnalysis();
  }
}

function getDefaultAnalysis() {
  return {
    score: 50,
    findings: [
      {
        id: "privacy_policy",
        regulation: "GDPR",
        requirement: "Privacy Policy",
        status: "warning",
        severity: "high",
        description: "Could not verify presence of a privacy policy page",
        remediation: "Add a comprehensive privacy policy page at /privacy",
      },
      {
        id: "cookie_consent",
        regulation: "GDPR",
        requirement: "Cookie Consent",
        status: "warning",
        severity: "high",
        description: "Cookie consent mechanism should be verified",
        remediation: "Implement a cookie consent banner for EU visitors",
      },
    ],
    recommendations: [
      "Review and add a privacy policy page",
      "Implement cookie consent for EU compliance",
      "Add terms of service page",
      "Consult legal counsel for commercial deployment",
    ],
  };
}

// deno-lint-ignore no-explicit-any
async function checkCompliance(
  supabase: any,
  data: { regulation: string; projectId?: string }
) {
  const { data: regulation } = await supabase
    .from("legal_regulations")
    .select("*")
    .eq("regulation_code", data.regulation)
    .single();

  if (!regulation) {
    return new Response(
      JSON.stringify({ error: "Regulation not found" }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  return new Response(
    JSON.stringify({
      success: true,
      regulation,
      requirements: regulation.requirements,
      disclaimer: "This is guidance, not legal advice.",
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

async function generateDocuments(data: { documentType: string; projectId?: string }) {
  // Leverage existing legal-generator function
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  
  const response = await fetch(`${supabaseUrl}/functions/v1/legal-generator`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: data.documentType }),
  });

  const result = await response.json();

  return new Response(
    JSON.stringify({
      success: true,
      ...result,
      disclaimer: "This template should be reviewed by legal counsel before use.",
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function compareRegions(
  supabase: any,
  data: { regions: string[] }
) {
  const { data: regulations } = await supabase
    .from("legal_regulations")
    .select("*")
    .in("region", [...data.regions, "GLOBAL"])
    .eq("is_active", true);

  const comparison: Record<string, unknown[]> = {};
  for (const region of data.regions) {
    comparison[region] = (regulations || []).filter(
      (r: { region: string }) => r.region === region || r.region === "GLOBAL"
    );
  }

  return new Response(
    JSON.stringify({
      success: true,
      comparison,
      disclaimer: "Regional requirements vary. Consult local legal counsel.",
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
