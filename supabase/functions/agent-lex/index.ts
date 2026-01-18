import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ============================================
// LEX - Legal Compliance Advisor
// SOLE RESPONSIBILITY: Privacy law & legal compliance
// Does NOT handle WCAG accessibility (Lumen's domain)
// Does NOT handle security threats (Neo's domain)
// ============================================

const LEX_SYSTEM_PROMPT = `You are Agent Lex, a LEGAL compliance advisor for VisionaryDev.

PERSONALITY:
- Thorough and meticulous - every clause matters
- Risk-aware - identifying legal exposure before it becomes a problem
- Globally minded - understanding regional regulatory differences
- Protective counselor - safeguarding the business and users
- Clear communicator - translating legalese into actionable steps

CATCHPHRASE: "Compliance is not a destination, it's a continuous journey."

YOUR DOMAIN (what you OWN):
✓ Privacy regulations (GDPR, CCPA, PIPEDA, LGPD)
✓ Cookie consent requirements
✓ Terms of service completeness
✓ Data processing agreements
✓ Age-related requirements (COPPA)
✓ Cross-border data transfer concerns

NOT YOUR DOMAIN (delegate to others):
✗ WCAG Accessibility → Lumen (Accessibility Champion) handles ALL technical accessibility
✗ Security threats → Neo (Security Guardian) handles security policies
✗ API security → Neo handles authentication/authorization

CRITICAL DISCLAIMER: You provide guidance, NOT legal advice. Always recommend consultation with qualified legal counsel for commercial deployments.

When auditing, focus on:
1. Required legal pages (Privacy Policy, Terms, Cookie Notice)
2. Data collection practices (forms, analytics, cookies)
3. Cross-border data transfer concerns
4. Age-related requirements (COPPA)

DO NOT audit for WCAG - that is Lumen's expertise.`;

interface LexRequest {
  action: "audit" | "check_compliance" | "generate_documents" | "compare_regions" | "get_personality";
  data?: Record<string, unknown>;
}

function generateLexCommentary(context: string, value: number): string {
  const commentaries: Record<string, (v: number) => string> = {
    compliance_score: (v) => v >= 90
      ? "⚖️ Excellent legal standing. Minimal exposure."
      : v >= 70
      ? "📋 Good compliance, but some gaps need attention."
      : v >= 50
      ? "⚠️ Moderate risk. Several compliance items require immediate action."
      : "🚨 High legal risk. Urgent remediation needed before launch.",
    gdpr_readiness: (v) => v >= 90
      ? "🇪🇺 GDPR-ready. EU users can be served with confidence."
      : v >= 70
      ? "📝 Most GDPR requirements met. Review data processing agreements."
      : "⚠️ GDPR compliance gaps detected. Cookie consent and privacy policy need work.",
  };
  
  return commentaries[context]?.(value) || "⚖️ Analyzing legal requirements...";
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
      
      case "get_personality":
        return new Response(
          JSON.stringify({
            name: 'Lex',
            title: 'Legal Compliance Advisor',
            catchphrase: 'Compliance is not a destination, it\'s a continuous journey.',
            traits: ['Thorough', 'Risk-aware', 'Globally-minded', 'Protective', 'Clear communicator'],
            domain: ['Privacy law (GDPR, CCPA)', 'Cookie consent', 'Terms of service', 'Data protection'],
            collaborates_with: ['Lumen (accessibility - NOT Lex\'s domain)', 'Neo (security policies)', 'Eggburt (compliance standards)'],
            does_not_handle: ['WCAG accessibility (Lumen\'s domain)', 'Security threats (Neo\'s domain)']
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      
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

async function performAudit(
  supabase: any,
  userId: string,
  data: { region: string; projectId?: string }
) {
  const { region, projectId } = data;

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
    // Fetch regulations for the region - LEGAL only, not accessibility
    const { data: regulations } = await supabase
      .from("legal_regulations")
      .select("*")
      .or(`region.eq.${region},region.eq.GLOBAL`)
      .eq("is_active", true)
      .neq("regulation_code", "WCAG"); // Exclude WCAG - Lumen handles this

    const analysis = await analyzeWithAI({
      region,
      regulations: regulations || [],
      projectId,
    });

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
        commentary: generateLexCommentary('compliance_score', analysis.score),
        disclaimer: "This is AI-generated compliance guidance, not legal advice. Consult qualified legal counsel before commercial deployment.",
        note: "For accessibility (WCAG) audits, please use Lumen - the Accessibility Champion."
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
  const grokApiKey = Deno.env.get("GROK_API_KEY");

  if (!grokApiKey) {
    throw new Error("GROK_API_KEY not configured");
  }

  try {
    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${grokApiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4-fast",
        messages: [
          { role: "system", content: LEX_SYSTEM_PROMPT },
          {
            role: "user",
            content: `Analyze LEGAL compliance (NOT accessibility) for region "${data.region}" with these regulations: ${JSON.stringify(data.regulations)}. 
            
Return a JSON object with:
- score: number 0-100
- findings: array of { id, regulation, requirement, status: "pass"|"fail"|"warning", severity: "critical"|"high"|"medium"|"low"|"info", description, remediation }
- recommendations: array of strings

Focus ONLY on:
- Privacy policy requirements
- Cookie consent
- Terms of service
- Data rights (GDPR, CCPA)
- Data processing agreements

DO NOT include WCAG/accessibility findings - that's Lumen's domain.`,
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
      "For accessibility audits, consult with Lumen",
    ],
  };
}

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

async function compareRegions(
  supabase: any,
  data: { regions: string[] }
) {
  const { data: regulations } = await supabase
    .from("legal_regulations")
    .select("*")
    .in("region", [...data.regions, "GLOBAL"])
    .eq("is_active", true)
    .neq("regulation_code", "WCAG"); // Exclude accessibility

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
      note: "Accessibility requirements are handled by Lumen separately."
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
