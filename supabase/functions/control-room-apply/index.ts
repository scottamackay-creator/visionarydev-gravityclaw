import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ApplyChangeRequest {
  changeId: string;
  action: 'stage' | 'deploy' | 'rollback' | 'panic_rollback';
  rollbackCount?: number; // For panic rollback - how many changes to revert
}

interface ValidationResult {
  syntax: { passed: boolean; message?: string };
  security: { passed: boolean; findings: string[] };
  overall: boolean;
}

// Security patterns to check in code changes
const DANGEROUS_PATTERNS = [
  { pattern: /eval\s*\(/gi, name: 'eval() usage' },
  { pattern: /document\.cookie/gi, name: 'Cookie access' },
  { pattern: /innerHTML\s*=/gi, name: 'innerHTML assignment' },
  { pattern: /dangerouslySetInnerHTML/gi, name: 'dangerouslySetInnerHTML' },
  { pattern: /new\s+Function\s*\(/gi, name: 'Dynamic function creation' },
  { pattern: /window\.location\s*=|location\.href\s*=/gi, name: 'Location manipulation' },
  { pattern: /localStorage\.setItem.*password|sessionStorage\.setItem.*password/gi, name: 'Password in storage' },
  { pattern: /<script[^>]*>.*<\/script>/gis, name: 'Embedded script tags' },
  { pattern: /process\.env/gi, name: 'Process env access' },
  { pattern: /require\s*\(\s*['"][^'"]+['"]\s*\)/gi, name: 'Dynamic require' },
];

// Validate code for security issues
function validateSecurity(code: string): { passed: boolean; findings: string[] } {
  const findings: string[] = [];
  
  for (const { pattern, name } of DANGEROUS_PATTERNS) {
    // Reset regex lastIndex
    pattern.lastIndex = 0;
    if (pattern.test(code)) {
      findings.push(name);
    }
  }
  
  return {
    passed: findings.length === 0,
    findings,
  };
}

// Validate syntax (basic checks)
function validateSyntax(code: string): { passed: boolean; message?: string } {
  const issues: string[] = [];
  
  // Check for unmatched brackets
  const openBrackets = (code.match(/\{/g) || []).length;
  const closeBrackets = (code.match(/\}/g) || []).length;
  if (openBrackets !== closeBrackets) {
    issues.push('Unmatched curly braces');
  }
  
  const openParens = (code.match(/\(/g) || []).length;
  const closeParens = (code.match(/\)/g) || []).length;
  if (openParens !== closeParens) {
    issues.push('Unmatched parentheses');
  }
  
  // Check for incomplete imports
  if (code.includes('import ') && !code.includes('from ')) {
    if (!code.includes('import type') && !code.includes('import {')) {
      issues.push('Import statement may be incomplete');
    }
  }
  
  if (issues.length > 0) {
    return { passed: false, message: issues.join('; ') };
  }
  
  return { passed: true };
}

// Full validation pipeline
function validateChange(code: string): ValidationResult {
  const syntax = validateSyntax(code);
  const security = validateSecurity(code);
  
  return {
    syntax,
    security,
    overall: syntax.passed && security.passed,
  };
}

// Create a backup of the change - uses any type to avoid TS issues with Deno
async function createBackup(
  supabase: any,
  changeId: string,
  content: string,
  _adminId: string
) {
  // Store backup in project_versions or a dedicated backup table
  await supabase.from('control_room_changes').update({
    before_content: content,
  }).eq('id', changeId);
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authorization
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify the user is an admin
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check admin role
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .single();

    if (!roleData) {
      return new Response(
        JSON.stringify({ error: "Admin access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const body: ApplyChangeRequest = await req.json();
    const { changeId, action, rollbackCount = 5 } = body;

    // Handle panic rollback - revert multiple changes
    if (action === 'panic_rollback') {
      console.log(`[Control Room] Panic rollback initiated by ${user.id} for last ${rollbackCount} changes`);
      
      // Get last N deployed changes
      const { data: recentChanges, error: fetchError } = await supabase
        .from('control_room_changes')
        .select('*')
        .eq('status', 'deployed')
        .order('deployed_at', { ascending: false })
        .limit(rollbackCount);

      if (fetchError) {
        throw new Error(`Failed to fetch recent changes: ${fetchError.message}`);
      }

      if (!recentChanges || recentChanges.length === 0) {
        return new Response(
          JSON.stringify({ 
            success: true, 
            message: 'No deployed changes to rollback',
            rolledBack: 0 
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const results: { id: string; path: string; status: string }[] = [];

      // Rollback each change
      for (const change of recentChanges) {
        if (change.before_content) {
          // Update status to rolled_back
          await supabase.from('control_room_changes').update({
            status: 'rolled_back',
            rolled_back_at: new Date().toISOString(),
          }).eq('id', change.id);

          results.push({
            id: change.id,
            path: change.component_path,
            status: 'rolled_back',
          });

          console.log(`[Control Room] Rolled back change ${change.id} for ${change.component_path}`);
        } else {
          results.push({
            id: change.id,
            path: change.component_path,
            status: 'skipped_no_backup',
          });
        }
      }

      // Log the panic rollback event
      await supabase.from('security_events').insert({
        event_type: 'mass_change',
        severity: 'high',
        user_id: user.id,
        details: {
          action: 'panic_rollback',
          changes_affected: results.length,
          results,
        },
        recommended_action: 'Review rolled back changes and investigate cause',
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: `Panic rollback completed. Reverted ${results.filter(r => r.status === 'rolled_back').length} changes.`,
          results,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // For other actions, we need a changeId
    if (!changeId) {
      return new Response(
        JSON.stringify({ error: "changeId required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch the change record
    const { data: change, error: changeError } = await supabase
      .from('control_room_changes')
      .select('*')
      .eq('id', changeId)
      .single();

    if (changeError || !change) {
      return new Response(
        JSON.stringify({ error: "Change not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Process based on action
    switch (action) {
      case 'stage': {
        // Validate the code before staging
        if (!change.after_content) {
          return new Response(
            JSON.stringify({ error: "No code changes to stage" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const validation = validateChange(change.after_content);
        
        // Update change with validation results
        await supabase.from('control_room_changes').update({
          status: validation.overall ? 'staged' : 'failed',
          validation_results: validation,
          error_message: validation.overall ? null : 
            `Validation failed: ${validation.syntax.message || ''} ${validation.security.findings.join(', ')}`,
        }).eq('id', changeId);

        return new Response(
          JSON.stringify({
            success: validation.overall,
            validation,
            message: validation.overall ? 'Changes staged successfully' : 'Validation failed',
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case 'deploy': {
        // Verify change is staged
        if (change.status !== 'staged') {
          return new Response(
            JSON.stringify({ error: "Change must be staged before deployment" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Re-validate before deployment
        if (!change.after_content) {
          return new Response(
            JSON.stringify({ error: "No code to deploy" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const validation = validateChange(change.after_content);
        if (!validation.overall) {
          await supabase.from('control_room_changes').update({
            status: 'failed',
            error_message: 'Pre-deployment validation failed',
          }).eq('id', changeId);

          return new Response(
            JSON.stringify({ error: "Pre-deployment validation failed", validation }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Update to deployed
        await supabase.from('control_room_changes').update({
          status: 'deployed',
          deployed_at: new Date().toISOString(),
        }).eq('id', changeId);

        console.log(`[Control Room] Deployed change ${changeId} by ${user.id}`);

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Changes deployed successfully',
            deployedAt: new Date().toISOString(),
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      case 'rollback': {
        // Check if we have backup content
        if (!change.before_content) {
          return new Response(
            JSON.stringify({ error: "No backup content available for rollback" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Update status
        await supabase.from('control_room_changes').update({
          status: 'rolled_back',
          rolled_back_at: new Date().toISOString(),
        }).eq('id', changeId);

        console.log(`[Control Room] Rolled back change ${changeId} by ${user.id}`);

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Change rolled back successfully',
            rolledBackAt: new Date().toISOString(),
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("[Control Room Apply Error]", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Internal server error" 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
