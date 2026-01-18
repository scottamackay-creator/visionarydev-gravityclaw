import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface LumenRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, payload } = await req.json() as LumenRequest;

    let result: Record<string, unknown> = {};

    switch (action) {
      case 'get_evolution':
        const { data: evolution } = await supabase
          .from('lumen_evolution')
          .select('*')
          .single();
        result = { evolution };
        break;

      case 'get_audits':
        const { data: audits } = await supabase
          .from('lumen_audits')
          .select('*')
          .order('audited_at', { ascending: false });
        result = { audits };
        break;

      case 'run_audit':
        const pageUrl = payload?.page_url as string;
        const pageTitle = payload?.page_title as string;
        const wcagLevel = payload?.wcag_level as string || 'AA';

        // Simulate accessibility audit
        const auditResults = {
          total_elements_checked: Math.floor(Math.random() * 500) + 100,
          issues_found: Math.floor(Math.random() * 15),
          warnings_found: Math.floor(Math.random() * 10),
          passed_checks: Math.floor(Math.random() * 80) + 20,
          categories_scores: {
            perceivable: Math.random() * 20 + 80,
            operable: Math.random() * 20 + 80,
            understandable: Math.random() * 20 + 80,
            robust: Math.random() * 20 + 80,
          },
        };

        const complianceScore = (
          auditResults.categories_scores.perceivable +
          auditResults.categories_scores.operable +
          auditResults.categories_scores.understandable +
          auditResults.categories_scores.robust
        ) / 4;

        const { data: audit, error: auditError } = await supabase
          .from('lumen_audits')
          .insert({
            page_url: pageUrl,
            page_title: pageTitle,
            wcag_level: wcagLevel,
            ...auditResults,
            compliance_score: complianceScore,
            audit_duration_ms: Math.floor(Math.random() * 5000) + 1000,
          })
          .select()
          .single();
        
        if (auditError) throw auditError;

        // Generate sample issues
        const issueTypes = ['contrast', 'alt_text', 'keyboard', 'aria', 'heading', 'focus'];
        const severities = ['minor', 'moderate', 'serious', 'critical'];
        
        for (let i = 0; i < auditResults.issues_found; i++) {
          await supabase
            .from('lumen_issues')
            .insert({
              audit_id: audit.id,
              page_url: pageUrl,
              issue_type: issueTypes[Math.floor(Math.random() * issueTypes.length)],
              severity: severities[Math.floor(Math.random() * severities.length)],
              wcag_criterion: `${Math.floor(Math.random() * 4) + 1}.${Math.floor(Math.random() * 4) + 1}.${Math.floor(Math.random() * 5) + 1}`,
              wcag_level: wcagLevel,
              description: 'Accessibility issue detected during audit',
              impact: 'Users may have difficulty interacting with this element',
              suggested_fix: 'Review and update the element to meet WCAG guidelines',
            });
        }

        await incrementAction(supabase, true);
        result = { audit, success: true };
        break;

      case 'get_issues':
        const issueStatus = payload?.status as string;
        
        let issueQuery = supabase
          .from('lumen_issues')
          .select('*')
          .order('created_at', { ascending: false });
        
        if (issueStatus) {
          issueQuery = issueQuery.eq('status', issueStatus);
        }
        
        const { data: issues } = await issueQuery;
        result = { issues };
        break;

      case 'update_issue':
        const { data: updatedIssue, error: issueError } = await supabase
          .from('lumen_issues')
          .update({
            status: payload?.status,
            updated_at: new Date().toISOString(),
            fixed_at: payload?.status === 'fixed' ? new Date().toISOString() : null,
          })
          .eq('id', payload?.id)
          .select()
          .single();
        
        if (issueError) throw issueError;
        await incrementAction(supabase, true);
        result = { issue: updatedIssue, success: true };
        break;

      case 'suggest_fix':
        const issueId = payload?.issue_id as string;
        
        const { data: issue } = await supabase
          .from('lumen_issues')
          .select('*')
          .eq('id', issueId)
          .single();

        if (!issue) throw new Error('Issue not found');

        const fixSuggestion = generateFixSuggestion(issue.issue_type);

        const { data: fix, error: fixError } = await supabase
          .from('lumen_fixes')
          .insert({
            issue_id: issueId,
            fix_type: 'code_suggestion',
            original_code: issue.element_html,
            fixed_code: fixSuggestion.code,
            fix_description: fixSuggestion.description,
          })
          .select()
          .single();
        
        if (fixError) throw fixError;
        await incrementAction(supabase, true);
        result = { fix, success: true };
        break;

      case 'get_wcag_checklist':
        const { data: checklist } = await supabase
          .from('lumen_wcag_checklist')
          .select('*')
          .order('criterion_id', { ascending: true });
        result = { checklist };
        break;

      case 'update_checklist_item':
        const { data: updatedItem, error: checklistError } = await supabase
          .from('lumen_wcag_checklist')
          .update({
            status: payload?.status,
            last_tested_at: new Date().toISOString(),
            test_results: payload?.test_results,
            updated_at: new Date().toISOString(),
          })
          .eq('id', payload?.id)
          .select()
          .single();
        
        if (checklistError) throw checklistError;
        await incrementAction(supabase, true);
        result = { item: updatedItem, success: true };
        break;

      case 'get_stats':
        const { data: allAudits } = await supabase
          .from('lumen_audits')
          .select('compliance_score, issues_found');
        
        const { data: allIssues } = await supabase
          .from('lumen_issues')
          .select('status, severity');

        const { data: wcagStatus } = await supabase
          .from('lumen_wcag_checklist')
          .select('status');

        const stats = {
          total_audits: allAudits?.length || 0,
          avg_compliance_score: allAudits?.length 
            ? allAudits.reduce((sum, a) => sum + (a.compliance_score || 0), 0) / allAudits.length 
            : 0,
          total_issues: allIssues?.length || 0,
          open_issues: allIssues?.filter(i => i.status === 'open').length || 0,
          fixed_issues: allIssues?.filter(i => i.status === 'fixed').length || 0,
          critical_issues: allIssues?.filter(i => i.severity === 'critical').length || 0,
          wcag_criteria_passed: wcagStatus?.filter(w => w.status === 'passed').length || 0,
          wcag_criteria_total: wcagStatus?.length || 0,
        };
        result = { stats };
        break;

      case 'run_evolution_check':
        result = await checkEvolution(supabase);
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Lumen error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function generateFixSuggestion(issueType: string): { code: string; description: string } {
  const fixes: Record<string, { code: string; description: string }> = {
    contrast: {
      code: 'color: #1a1a1a; background-color: #ffffff;',
      description: 'Increase color contrast to meet WCAG 4.5:1 ratio',
    },
    alt_text: {
      code: '<img src="image.jpg" alt="Descriptive text about the image content">',
      description: 'Add descriptive alt text to convey the image meaning',
    },
    keyboard: {
      code: '<button tabindex="0" onkeydown="handleKeyPress(event)">Action</button>',
      description: 'Ensure element is focusable and responds to keyboard events',
    },
    aria: {
      code: '<div role="button" aria-label="Action description" tabindex="0">',
      description: 'Add appropriate ARIA attributes for screen reader support',
    },
    heading: {
      code: '<h1>Main Title</h1><h2>Section Title</h2>',
      description: 'Use proper heading hierarchy without skipping levels',
    },
    focus: {
      code: ':focus { outline: 2px solid #0066cc; outline-offset: 2px; }',
      description: 'Add visible focus indicator for keyboard navigation',
    },
  };

  return fixes[issueType] || {
    code: '/* Review and update element */',
    description: 'Review element for accessibility compliance',
  };
}

async function incrementAction(supabase: any, successful: boolean) {
  const { data: current } = await supabase
    .from('lumen_evolution')
    .select('*')
    .single();

  if (current) {
    await supabase
      .from('lumen_evolution')
      .update({
        total_actions: current.total_actions + 1,
        successful_actions: successful ? current.successful_actions + 1 : current.successful_actions,
        updated_at: new Date().toISOString(),
      })
      .eq('id', current.id);
  }
}

async function checkEvolution(supabase: any) {
  const { data: evolution } = await supabase
    .from('lumen_evolution')
    .select('*')
    .single();

  if (!evolution) return { evolved: false };

  const successRate = evolution.total_actions > 0 
    ? (evolution.successful_actions / evolution.total_actions) * 100 
    : 0;

  let newStage = evolution.evolution_stage;
  let newStageName = evolution.stage_name;

  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Accessibility Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Accessibility Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'Accessibility Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Accessibility Advanced';
  }

  if (newStage !== evolution.evolution_stage) {
    await supabase
      .from('lumen_evolution')
      .update({
        evolution_stage: newStage,
        stage_name: newStageName,
        last_evolution_at: new Date().toISOString(),
      })
      .eq('id', evolution.id);

    return { evolved: true, from: evolution.stage_name, to: newStageName };
  }

  return { evolved: false, current: evolution.stage_name };
}
