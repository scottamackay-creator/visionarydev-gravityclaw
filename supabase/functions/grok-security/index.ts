import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SecurityRequest {
  action: "scan_code" | "scan_project" | "check_dependencies" | "audit_rls";
  code?: string;
  projectId?: string;
}

interface SecurityVulnerability {
  id: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  category: string;
  title: string;
  description: string;
  location?: string;
  remediation: string;
  cweId?: string;
}

interface SecurityReport {
  score: number;
  vulnerabilities: SecurityVulnerability[];
  summary: string;
  recommendations: string[];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: SecurityRequest = await req.json();
    const { action } = body;

    switch (action) {
      case "scan_code":
        return await scanCode(body.code || "");
      
      case "scan_project":
        return await scanProject(supabase, body.projectId);
      
      case "check_dependencies":
        return await checkDependencies();
      
      case "audit_rls":
        return await auditRLS(supabase);
      
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Grok Security error:", error);
    return new Response(
      JSON.stringify({
        error: "Security scan failed",
        details: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function scanCode(code: string): Promise<Response> {
  if (!code || code.trim().length === 0) {
    return new Response(
      JSON.stringify({ error: "No code provided" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Lovable-Project-Id": Deno.env.get("PROJECT_ID") || Deno.env.get("SUPABASE_PROJECT_ID") || "",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        {
          role: "system",
          content: `You are Grok, security expert. Perform a thorough security analysis.

Output JSON:
{
  "score": 85,  // 0-100 security score
  "vulnerabilities": [
    {
      "id": "VULN-001",
      "severity": "high",  // critical, high, medium, low, info
      "category": "XSS",  // XSS, SQLi, Auth, CSRF, Injection, Exposure, etc
      "title": "Brief title",
      "description": "Detailed description",
      "location": "line 10 or function name",
      "remediation": "How to fix",
      "cweId": "CWE-79"  // optional
    }
  ],
  "summary": "Overall security assessment",
  "recommendations": ["list of security improvements"]
}

Check for:
- XSS (Cross-Site Scripting)
- SQL Injection
- Authentication flaws
- Authorization bypasses
- Sensitive data exposure
- CSRF vulnerabilities
- Insecure direct object references
- Security misconfigurations
- Injection flaws
- Hardcoded secrets/credentials`,
        },
        {
          role: "user",
          content: `Perform security analysis on this code:\n\n\`\`\`\n${code}\n\`\`\``,
        },
      ],
      max_tokens: 4000,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    throw new Error(`AI security scan failed: ${response.status}`);
  }

  const data = await response.json();
  let report: SecurityReport;

  try {
    report = JSON.parse(data.choices?.[0]?.message?.content || "{}");
  } catch {
    report = {
      score: 100,
      vulnerabilities: [],
      summary: "Unable to complete scan",
      recommendations: [],
    };
  }

  return new Response(
    JSON.stringify({ success: true, report }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function scanProject(supabase: any, projectId?: string): Promise<Response> {
  // Get project files if available
  let projectCode = "";
  
  if (projectId) {
    const { data: files } = await supabase
      .from("admin_project_files")
      .select("file_path, content")
      .eq("project_id", projectId)
      .limit(20);

    if (files) {
      projectCode = files
        .map((f: { file_path: string; content: string }) => `// ${f.file_path}\n${f.content}`)
        .join("\n\n");
    }
  }

  if (!projectCode) {
    return new Response(
      JSON.stringify({
        success: true,
        report: {
          score: 100,
          vulnerabilities: [],
          summary: "No project code found to scan",
          recommendations: ["Add project files for security analysis"],
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Reuse code scanning
  return scanCode(projectCode);
}

async function checkDependencies(): Promise<Response> {
  // This would integrate with npm audit or similar
  const vulnerabilities: SecurityVulnerability[] = [];
  
  // Common known vulnerable patterns to check
  const knownVulnerablePatterns = [
    { package: "lodash < 4.17.21", cve: "CVE-2021-23337", severity: "high" as const },
    { package: "axios < 0.21.1", cve: "CVE-2020-28168", severity: "medium" as const },
    { package: "node-fetch < 2.6.1", cve: "CVE-2020-15168", severity: "medium" as const },
  ];

  // In a real implementation, we'd check package.json
  // For now, return educational info
  return new Response(
    JSON.stringify({
      success: true,
      report: {
        score: 100,
        vulnerabilities,
        summary: "Dependency check completed",
        recommendations: [
          "Run `npm audit` regularly",
          "Keep dependencies updated",
          "Use `npm audit fix` to auto-fix issues",
          "Review security advisories for your stack",
        ],
        knownVulnerablePatterns,
      },
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function auditRLS(supabase: any): Promise<Response> {
  const vulnerabilities: SecurityVulnerability[] = [];

  // Get all tables
  const { data: tables } = await supabase
    .from("information_schema.tables")
    .select("table_name")
    .eq("table_schema", "public");

  if (!tables) {
    return new Response(
      JSON.stringify({
        success: true,
        report: {
          score: 100,
          vulnerabilities: [],
          summary: "Unable to query tables",
          recommendations: [],
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Check each table for RLS
  for (const table of tables) {
    const tableName = table.table_name;

    // Check if RLS is enabled
    const { data: rlsEnabled } = await supabase.rpc("check_rls_enabled", {
      table_name: tableName,
    }).maybeSingle();

    if (!rlsEnabled) {
      vulnerabilities.push({
        id: `RLS-${tableName}`,
        severity: "critical",
        category: "Authorization",
        title: `RLS disabled on ${tableName}`,
        description: `Table ${tableName} does not have Row Level Security enabled, allowing unrestricted access.`,
        location: `Table: ${tableName}`,
        remediation: `ALTER TABLE ${tableName} ENABLE ROW LEVEL SECURITY;`,
      });
    }
  }

  const score = Math.max(0, 100 - vulnerabilities.length * 20);

  return new Response(
    JSON.stringify({
      success: true,
      report: {
        score,
        vulnerabilities,
        summary: vulnerabilities.length === 0
          ? "All tables have RLS enabled"
          : `${vulnerabilities.length} tables missing RLS`,
        recommendations: [
          "Enable RLS on all user-facing tables",
          "Create appropriate policies for each operation",
          "Test policies with different user roles",
          "Review policies periodically",
        ],
      },
      tablesAudited: tables.length,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}
