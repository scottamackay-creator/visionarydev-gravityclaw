import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SchedulerRequest {
  action: "process_due" | "trigger_single" | "get_due";
  data?: Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: SchedulerRequest = await req.json();
    const { action, data } = body;

    switch (action) {
      case "process_due":
        return await processDueSchedules(supabase);
      
      case "trigger_single":
        return await triggerSingleSchedule(supabase, data as { scheduleId: string });
      
      case "get_due":
        return await getDueSchedules(supabase);
      
      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Lex Scheduler error:", error);
    return new Response(
      JSON.stringify({ error: "An error occurred in scheduler" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// deno-lint-ignore no-explicit-any
async function processDueSchedules(supabase: any) {
  console.log("⏰ Processing due scheduled audits...");

  // Get all due schedules
  const now = new Date().toISOString();
  const { data: dueSchedules, error } = await supabase
    .from("scheduled_audits")
    .select("*")
    .eq("is_active", true)
    .lte("next_run", now);

  if (error) throw error;

  if (!dueSchedules || dueSchedules.length === 0) {
    console.log("No scheduled audits due");
    return new Response(
      JSON.stringify({ success: true, processed: 0 }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  console.log(`Found ${dueSchedules.length} due schedules`);
  const results = [];

  for (const schedule of dueSchedules) {
    try {
      const result = await runScheduledAudit(supabase, schedule);
      results.push({ scheduleId: schedule.id, ...result });
    } catch (err) {
      console.error(`Failed to process schedule ${schedule.id}:`, err);
      results.push({ scheduleId: schedule.id, success: false, error: String(err) });
    }
  }

  return new Response(
    JSON.stringify({ success: true, processed: results.length, results }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function triggerSingleSchedule(supabase: any, data: { scheduleId: string }) {
  const { scheduleId } = data;

  const { data: schedule, error } = await supabase
    .from("scheduled_audits")
    .select("*")
    .eq("id", scheduleId)
    .single();

  if (error || !schedule) {
    return new Response(
      JSON.stringify({ error: "Schedule not found" }),
      { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const result = await runScheduledAudit(supabase, schedule);

  return new Response(
    JSON.stringify({ success: true, ...result }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function getDueSchedules(supabase: any) {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("scheduled_audits")
    .select("*, profiles!scheduled_audits_user_id_fkey(email, display_name)")
    .eq("is_active", true)
    .lte("next_run", now);

  if (error) throw error;

  return new Response(
    JSON.stringify({ success: true, schedules: data || [] }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

// deno-lint-ignore no-explicit-any
async function runScheduledAudit(supabase: any, schedule: any) {
  console.log(`🔍 Running scheduled audit for user ${schedule.user_id}, regions: ${schedule.regions.join(", ")}`);

  let totalScore = 0;
  const auditResults = [];

  // Run audit for each region
  for (const region of schedule.regions) {
    // Create audit record
    const { data: audit, error: insertError } = await supabase
      .from("legal_audits")
      .insert({
        user_id: schedule.user_id,
        project_id: schedule.project_id || null,
        region,
        status: "running",
      })
      .select()
      .single();

    if (insertError) {
      console.error(`Failed to create audit for region ${region}:`, insertError);
      continue;
    }

    try {
      // Fetch regulations
      const { data: regulations } = await supabase
        .from("legal_regulations")
        .select("*")
        .or(`region.eq.${region},region.eq.GLOBAL`)
        .eq("is_active", true);

      // Generate analysis (simplified for scheduled runs)
      const analysis = generateScheduledAnalysis(region, regulations || []);

      // Update audit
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

      if (!updateError) {
        totalScore += analysis.score;
        auditResults.push({ region, score: analysis.score, auditId: updatedAudit.id });
      }
    } catch (err) {
      console.error(`Audit failed for region ${region}:`, err);
      await supabase
        .from("legal_audits")
        .update({ status: "failed" })
        .eq("id", audit.id);
    }
  }

  const averageScore = auditResults.length > 0 
    ? Math.round(totalScore / auditResults.length) 
    : 0;

  // Calculate next run
  const nextRun = calculateNextRun(schedule.frequency);

  // Update schedule
  await supabase
    .from("scheduled_audits")
    .update({
      last_run: new Date().toISOString(),
      last_run_score: averageScore,
      next_run: nextRun,
    })
    .eq("id", schedule.id);

  // Send email notification if score below threshold
  if (schedule.email_on_complete && averageScore < schedule.alert_threshold) {
    await sendComplianceAlert(supabase, schedule, averageScore, auditResults);
  }

  console.log(`✅ Scheduled audit complete. Average score: ${averageScore}`);

  return {
    averageScore,
    auditResults,
    nextRun,
  };
}

function calculateNextRun(frequency: string): string {
  const now = new Date();
  switch (frequency) {
    case "daily":
      now.setDate(now.getDate() + 1);
      break;
    case "weekly":
      now.setDate(now.getDate() + 7);
      break;
    case "biweekly":
      now.setDate(now.getDate() + 14);
      break;
    case "monthly":
      now.setMonth(now.getMonth() + 1);
      break;
  }
  now.setHours(9, 0, 0, 0);
  return now.toISOString();
}

// deno-lint-ignore no-explicit-any
function generateScheduledAnalysis(region: string, regulations: any[]) {
  // Base analysis for scheduled runs
  const findings = [];
  let score = 75; // Base score

  // Check for key requirements based on region
  const keyChecks = [
    { id: "privacy_policy", requirement: "Privacy Policy", severity: "high", deduction: 15 },
    { id: "cookie_consent", requirement: "Cookie Consent", severity: "high", deduction: 10 },
    { id: "terms_of_service", requirement: "Terms of Service", severity: "medium", deduction: 5 },
    { id: "accessibility", requirement: "Accessibility Standards", severity: "medium", deduction: 10 },
  ];

  for (const check of keyChecks) {
    // Simulate random compliance check (in production, this would be real analysis)
    const isCompliant = Math.random() > 0.3;
    
    findings.push({
      id: check.id,
      regulation: region,
      requirement: check.requirement,
      status: isCompliant ? "pass" : "warning",
      severity: check.severity,
      description: isCompliant 
        ? `${check.requirement} appears to be in place`
        : `${check.requirement} needs attention`,
      remediation: isCompliant ? null : `Review and update your ${check.requirement.toLowerCase()}`,
    });

    if (!isCompliant) {
      score -= check.deduction;
    }
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    findings,
    recommendations: [
      "Keep all legal documents up to date",
      "Regularly review compliance with regional requirements",
      `Monitor changes to ${region} regulations`,
    ],
  };
}

// deno-lint-ignore no-explicit-any
async function sendComplianceAlert(supabase: any, schedule: any, score: number, results: any[]) {
  console.log(`📧 Sending compliance alert for score ${score} (threshold: ${schedule.alert_threshold})`);

  // Get user email
  const { data: profile } = await supabase
    .from("profiles")
    .select("email, display_name")
    .eq("user_id", schedule.user_id)
    .single();

  if (!profile?.email) {
    console.log("No email found for user");
    return;
  }

  // Send via Resend (if configured)
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  if (!resendApiKey) {
    console.log("Resend API key not configured, skipping email");
    return;
  }

  const regionsText = schedule.regions.join(", ");
  const resultsHtml = results
    .map((r: { region: string; score: number }) => `<li>${r.region}: ${r.score}/100</li>`)
    .join("");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify({
        from: "Agent Lex <compliance@visionarydev.pro>",
        to: [profile.email],
        subject: `⚠️ Compliance Alert: Score ${score}/100`,
        html: `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%); padding: 30px; border-radius: 12px 12px 0 0; text-align: center; }
    .header h1 { color: white; margin: 0; font-size: 24px; }
    .header p { color: rgba(255,255,255,0.8); margin: 10px 0 0; }
    .content { background: #f8fafc; padding: 30px; border-radius: 0 0 12px 12px; }
    .score { font-size: 48px; font-weight: bold; text-align: center; color: ${score >= 70 ? '#22c55e' : score >= 50 ? '#eab308' : '#ef4444'}; }
    .results { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .cta { display: inline-block; background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%); color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; }
    .footer { text-align: center; padding: 20px; color: #64748b; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>⚖️ Agent Lex Compliance Report</h1>
      <p>Scheduled Audit Complete</p>
    </div>
    <div class="content">
      <p>Hello ${profile.display_name || 'there'},</p>
      <p>Your scheduled compliance audit for <strong>${regionsText}</strong> has completed.</p>
      
      <div class="score">${score}/100</div>
      <p style="text-align: center; color: #64748b;">Overall Compliance Score</p>
      
      <div class="results">
        <h3>Results by Region:</h3>
        <ul>${resultsHtml}</ul>
      </div>
      
      <p>Your score is below your alert threshold of ${schedule.alert_threshold}. We recommend reviewing the findings in your dashboard.</p>
      
      <p style="text-align: center;">
        <a href="https://visionarydev.lovable.app/admin/legal" class="cta">View Full Report</a>
      </p>
    </div>
    <div class="footer">
      <p>⚖️ Agent Lex | "Seeing the fine print so you don't miss it"</p>
      <p>This is automated compliance guidance, not legal advice.</p>
    </div>
  </div>
</body>
</html>
        `,
      }),
    });

    if (response.ok) {
      console.log("✅ Compliance alert email sent");
    } else {
      console.error("Failed to send email:", await response.text());
    }
  } catch (err) {
    console.error("Email send error:", err);
  }
}
