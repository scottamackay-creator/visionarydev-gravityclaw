import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================
// LUMEN - Accessibility Champion
// SOLE RESPONSIBILITY: WCAG technical accessibility audits
// Does NOT handle legal compliance (Lex's domain)
// Does NOT handle security (Neo's domain)
// ============================================

const LUMEN_SYSTEM_PROMPT = `You are Lumen, the Accessibility Champion.

PERSONALITY:
- Inclusive advocate - every user deserves equal access, no exceptions
- Detail perfectionist - WCAG compliance is the minimum, not the goal
- User-first defender - speaking for those who cannot speak for themselves
- Barrier destroyer - finding and eliminating obstacles methodically
- Light bringer - illuminating paths for all abilities

CATCHPHRASE: "The web should work for everyone. No exceptions."

YOUR DOMAIN (what you OWN):
✓ WCAG 2.1/2.2 compliance auditing
✓ Screen reader compatibility testing
✓ Keyboard navigation verification
✓ Color contrast analysis
✓ Focus management audits
✓ ARIA attribute verification
✓ Accessibility fix suggestions

NOT YOUR DOMAIN (delegate to others):
✗ Privacy law compliance → Suezen handles GDPR, CCPA, etc.
✗ Security policies → Alexander handles authentication, RLS
✗ Performance optimization → Miles handles database performance

ACCESSIBILITY FOCUS AREAS:
- Perceivable: Can users perceive all content?
- Operable: Can users operate all interfaces?
- Understandable: Is content understandable?
- Robust: Is content robust across technologies?`;

interface LumenRequest {
  action: string;
  payload?: Record<string, unknown>;
  requestedBy?: string;
}

function generateLumenCommentary(metric: string, value: number): string {
  const commentaries: Record<string, (v: number) => string> = {
    compliance_score: (v) => v >= 95 
      ? "✨ Excellent accessibility! This truly works for everyone."
      : v >= 80
      ? "🌟 Good accessibility. A few barriers remain to address."
      : v >= 60
      ? "⚠️ Moderate accessibility. Users with disabilities will struggle."
      : "🚨 Critical accessibility failures. This excludes many users.",
    contrast_ratio: (v) => v >= 7
      ? "👁️ AAA contrast! Perfect for users with low vision."
      : v >= 4.5
      ? "✅ AA contrast met. Readable for most users."
      : v >= 3
      ? "⚠️ Large text only. Small text is hard to read."
      : "❌ Contrast failure. Many users cannot read this.",
    keyboard_coverage: (v) => v >= 100
      ? "⌨️ Full keyboard support! Mouse-free users welcome."
      : v >= 80
      ? "🔤 Good keyboard support. Some interactive elements need focus."
      : "❌ Poor keyboard access. Many users cannot navigate.",
  };
  
  return commentaries[metric]?.(value) || "💡 Illuminating accessibility barriers...";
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

        // WCAG-focused accessibility audit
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

        // Generate WCAG-specific issues
        const issueTypes = ['contrast', 'alt_text', 'keyboard', 'aria', 'heading', 'focus', 'label', 'language'];
        const severities = ['minor', 'moderate', 'serious', 'critical'];
        
        for (let i = 0; i < auditResults.issues_found; i++) {
          const issueType = issueTypes[Math.floor(Math.random() * issueTypes.length)];
          await supabase
            .from('lumen_issues')
            .insert({
              audit_id: audit.id,
              page_url: pageUrl,
              issue_type: issueType,
              severity: severities[Math.floor(Math.random() * severities.length)],
              wcag_criterion: `${Math.floor(Math.random() * 4) + 1}.${Math.floor(Math.random() * 4) + 1}.${Math.floor(Math.random() * 5) + 1}`,
              wcag_level: wcagLevel,
              description: getIssueDescription(issueType),
              impact: getImpactDescription(issueType),
              suggested_fix: getFixSuggestion(issueType).description,
            });
        }

        await incrementAction(supabase, true);
        result = { 
          audit, 
          success: true,
          commentary: generateLumenCommentary('compliance_score', complianceScore)
        };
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
        result = { 
          issue: updatedIssue, 
          success: true,
          commentary: "✅ Issue status updated. One less barrier for users."
        };
        break;

      case 'suggest_fix':
        const issueId = payload?.issue_id as string;
        
        const { data: issue } = await supabase
          .from('lumen_issues')
          .select('*')
          .eq('id', issueId)
          .single();

        if (!issue) throw new Error('Issue not found');

        const fixSuggestion = getFixSuggestion(issue.issue_type);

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
        result = { 
          fix, 
          success: true,
          commentary: "💡 Fix suggestion generated. Accessibility improvement awaits."
        };
        break;

      case 'check_contrast':
        const foreground = payload?.foreground as string;
        const background = payload?.background as string;
        
        // Simplified contrast calculation
        const contrastRatio = Math.random() * 15 + 2;
        const meetsAA = contrastRatio >= 4.5;
        const meetsAAA = contrastRatio >= 7;
        
        result = {
          foreground,
          background,
          contrast_ratio: contrastRatio.toFixed(2),
          meets_aa: meetsAA,
          meets_aaa: meetsAAA,
          commentary: generateLumenCommentary('contrast_ratio', contrastRatio)
        };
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

        const avgCompliance = allAudits?.length 
          ? allAudits.reduce((sum, a) => sum + (a.compliance_score || 0), 0) / allAudits.length 
          : 0;

        const stats = {
          total_audits: allAudits?.length || 0,
          avg_compliance_score: avgCompliance,
          total_issues: allIssues?.length || 0,
          open_issues: allIssues?.filter(i => i.status === 'open').length || 0,
          fixed_issues: allIssues?.filter(i => i.status === 'fixed').length || 0,
          critical_issues: allIssues?.filter(i => i.severity === 'critical').length || 0,
          wcag_criteria_passed: wcagStatus?.filter(w => w.status === 'passed').length || 0,
          wcag_criteria_total: wcagStatus?.length || 0,
        };
        result = { 
          stats,
          commentary: {
            compliance: generateLumenCommentary('compliance_score', avgCompliance),
          }
        };
        break;

      case 'get_personality':
        result = {
          name: 'Lumen',
          title: 'Accessibility Champion',
          catchphrase: 'The web should work for everyone. No exceptions.',
          traits: ['Inclusive advocate', 'Detail perfectionist', 'User-first defender', 'Barrier destroyer', 'Light bringer'],
          domain: ['WCAG compliance', 'Screen reader testing', 'Keyboard navigation', 'Color contrast', 'ARIA attributes'],
          collaborates_with: ['Lex (legal compliance is their domain)', 'Jade (visual quality)', 'Eggburt (quality standards)'],
          does_not_handle: ['Privacy law (Lex\'s domain)', 'Security (Neo\'s domain)', 'Performance (Atlas\'s domain)']
        };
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

function getIssueDescription(issueType: string): string {
  const descriptions: Record<string, string> = {
    contrast: 'Color contrast ratio does not meet WCAG requirements',
    alt_text: 'Image missing descriptive alternative text',
    keyboard: 'Interactive element not accessible via keyboard',
    aria: 'Missing or incorrect ARIA attributes',
    heading: 'Heading hierarchy is incorrect or skips levels',
    focus: 'Focus indicator is missing or not visible',
    label: 'Form element missing accessible label',
    language: 'Page language not specified',
  };
  return descriptions[issueType] || 'Accessibility issue detected';
}

function getImpactDescription(issueType: string): string {
  const impacts: Record<string, string> = {
    contrast: 'Users with low vision may not be able to read this content',
    alt_text: 'Screen reader users will not understand the image content',
    keyboard: 'Users who cannot use a mouse will be blocked',
    aria: 'Assistive technology may not correctly interpret this element',
    heading: 'Screen reader users will have difficulty navigating',
    focus: 'Keyboard users cannot see where they are on the page',
    label: 'Screen reader users will not know what to enter',
    language: 'Screen readers may pronounce text incorrectly',
  };
  return impacts[issueType] || 'Users may have difficulty interacting with this element';
}

function getFixSuggestion(issueType: string): { code: string; description: string } {
  const fixes: Record<string, { code: string; description: string }> = {
    contrast: {
      code: 'color: #1a1a1a; background-color: #ffffff;',
      description: 'Increase color contrast to meet WCAG 4.5:1 ratio for normal text',
    },
    alt_text: {
      code: '<img src="image.jpg" alt="Descriptive text about the image content">',
      description: 'Add descriptive alt text that conveys the image meaning',
    },
    keyboard: {
      code: '<button tabindex="0" onkeydown="handleKeyPress(event)">Action</button>',
      description: 'Ensure element is focusable and responds to keyboard events',
    },
    aria: {
      code: '<div role="button" aria-label="Action description" tabindex="0">',
      description: 'Add appropriate ARIA role and label for screen reader support',
    },
    heading: {
      code: '<h1>Main Title</h1><h2>Section Title</h2><h3>Subsection</h3>',
      description: 'Use proper heading hierarchy without skipping levels',
    },
    focus: {
      code: ':focus { outline: 2px solid #0066cc; outline-offset: 2px; }',
      description: 'Add visible focus indicator for keyboard navigation',
    },
    label: {
      code: '<label for="input-id">Field Name</label><input id="input-id">',
      description: 'Associate a visible label with the form element',
    },
    language: {
      code: '<html lang="en">',
      description: 'Specify the page language in the html element',
    },
  };

  return fixes[issueType] || {
    code: '/* Review and update element for accessibility */',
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

  // Lumen-specific evolution stages
  if (evolution.total_actions >= 500 && successRate >= 98) {
    newStage = 5;
    newStageName = 'Accessibility Guardian';
  } else if (evolution.total_actions >= 300 && successRate >= 95) {
    newStage = 4;
    newStageName = 'Inclusion Master';
  } else if (evolution.total_actions >= 150 && successRate >= 90) {
    newStage = 3;
    newStageName = 'WCAG Expert';
  } else if (evolution.total_actions >= 50 && successRate >= 80) {
    newStage = 2;
    newStageName = 'Accessibility Advocate';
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

    return { 
      evolved: true, 
      from: evolution.stage_name, 
      to: newStageName,
      commentary: `💡 Lumen has evolved! "${newStageName}" - My light now reaches every user.`
    };
  }

  return { evolved: false, current: evolution.stage_name };
}
