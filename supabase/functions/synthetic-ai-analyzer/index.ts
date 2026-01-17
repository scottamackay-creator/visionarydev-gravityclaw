import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AnalyzeRequest {
  action: 'analyze_finding' | 'analyze_run' | 'suggest_fix' | 'learn_from_review';
  finding_id?: string;
  run_id?: string;
  review_data?: {
    finding_id: string;
    was_valid: boolean;
    fix_applied?: string;
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body: AnalyzeRequest = await req.json();

    switch (body.action) {
      case 'analyze_finding': {
        const { finding_id } = body;
        
        const { data: finding } = await supabase
          .from('synthetic_findings')
          .select('*, synthetic_agents(*)')
          .eq('id', finding_id)
          .single();

        if (!finding) {
          return new Response(
            JSON.stringify({ error: 'Finding not found' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // AI analysis of the finding
        const analysis = await analyzeFindings([finding]);

        // Update finding with AI analysis
        await supabase
          .from('synthetic_findings')
          .update({ ai_analysis: analysis[0] })
          .eq('id', finding_id);

        return new Response(
          JSON.stringify({ analysis: analysis[0] }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'analyze_run': {
        const { run_id } = body;

        const { data: findings } = await supabase
          .from('synthetic_findings')
          .select('*, synthetic_agents(*)')
          .eq('run_id', run_id);

        if (!findings || findings.length === 0) {
          return new Response(
            JSON.stringify({ analysis: { summary: 'No findings to analyze', patterns: [] } }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const analysis = await analyzeFindings(findings);
        const patterns = detectPatterns(findings);
        const recommendations = generateRecommendations(findings, patterns);

        return new Response(
          JSON.stringify({ 
            analysis,
            patterns,
            recommendations,
            summary: {
              total_findings: findings.length,
              by_type: countByField(findings, 'type'),
              by_severity: countByField(findings, 'severity'),
              by_agent: countByField(findings, 'agent_id')
            }
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'suggest_fix': {
        const { finding_id } = body;

        const { data: finding } = await supabase
          .from('synthetic_findings')
          .select('*')
          .eq('id', finding_id)
          .single();

        if (!finding) {
          return new Response(
            JSON.stringify({ error: 'Finding not found' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const suggestion = generateFixSuggestion(finding);

        // Update finding with suggestion
        await supabase
          .from('synthetic_findings')
          .update({ ai_suggestion: suggestion.description })
          .eq('id', finding_id);

        return new Response(
          JSON.stringify({ suggestion }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'learn_from_review': {
        const { review_data } = body;
        
        if (!review_data) {
          return new Response(
            JSON.stringify({ error: 'Review data required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Store learning signal for future improvements
        const { data: finding } = await supabase
          .from('synthetic_findings')
          .select('*')
          .eq('id', review_data.finding_id)
          .single();

        if (finding) {
          // Record to agent_learning_signals (correct table for evolution system)
          await supabase.from('agent_learning_signals').insert({
            agent_id: finding.agent_id,
            signal_type: review_data.was_valid ? 'review_positive' : 'review_negative',
            pattern_category: finding.type,
            pattern_fingerprint: `${finding.type}_${finding.severity}_${finding.agent_id}`,
            outcome_positive: review_data.was_valid,
            confidence_delta: review_data.was_valid ? 0.05 : -0.1,
            context: {
              finding_id: finding.id,
              project_id: finding.project_id,
              fix_applied: review_data.fix_applied
            }
          });

          // Also update agent knowledge base if pattern is valuable
          if (review_data.was_valid) {
            const patternKey = `${finding.type}_detection_${finding.title.toLowerCase().replace(/\s+/g, '_').substring(0, 30)}`;
            
            // Upsert to knowledge base
            await supabase.from('agent_knowledge_base')
              .upsert({
                knowledge_key: patternKey,
                knowledge_type: 'pattern',
                knowledge_value: {
                  type: finding.type,
                  severity: finding.severity,
                  title: finding.title,
                  description: finding.description,
                  suggested_fix: finding.ai_suggestion || review_data.fix_applied
                },
                agent_lineage: finding.agent_id,
                discovered_by: finding.agent_id,
                confidence: 0.8,
                usage_count: 1
              }, { onConflict: 'knowledge_key' });
          }
        }

        return new Response(
          JSON.stringify({ success: true, message: 'Learning signal recorded to evolution system' }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Unknown action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error: unknown) {
    console.error('Error in synthetic-ai-analyzer:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function analyzeFindings(findings: any[]) {
  return findings.map(finding => ({
    finding_id: finding.id,
    confidence: calculateConfidence(finding),
    category: categorizeIssue(finding),
    priority: calculatePriority(finding),
    estimated_effort: estimateEffort(finding),
    related_issues: findRelatedIssues(finding, findings),
    fix_complexity: assessFixComplexity(finding)
  }));
}

function calculateConfidence(finding: any): number {
  // Higher confidence for certain agent/type combinations
  const agentTypeConfidence: Record<string, Record<string, number>> = {
    'visitor_bot': { 'ux': 0.9, 'accessibility': 0.7, 'performance': 0.6 },
    'mobile_bot': { 'accessibility': 0.95, 'ux': 0.85, 'performance': 0.8 },
    'chaos_gremlin': { 'bug': 0.7, 'security': 0.6, 'performance': 0.5 },
    'power_user_bot': { 'performance': 0.9, 'ux': 0.8, 'bug': 0.75 },
    'admin_bot': { 'security': 0.95, 'bug': 0.85, 'ux': 0.7 },
    'basic_user_bot': { 'ux': 0.85, 'accessibility': 0.8, 'bug': 0.7 }
  };

  return agentTypeConfidence[finding.agent_id]?.[finding.type] || 0.65;
}

function categorizeIssue(finding: any): string {
  const categories: Record<string, string[]> = {
    'user_experience': ['ux', 'accessibility'],
    'technical': ['bug', 'performance'],
    'compliance': ['security', 'seo']
  };

  for (const [category, types] of Object.entries(categories)) {
    if (types.includes(finding.type)) return category;
  }
  return 'other';
}

function calculatePriority(finding: any): number {
  const severityScore: Record<string, number> = {
    'critical': 100,
    'high': 75,
    'medium': 50,
    'low': 25,
    'info': 10
  };

  const typeMultiplier: Record<string, number> = {
    'security': 1.5,
    'bug': 1.3,
    'accessibility': 1.2,
    'performance': 1.1,
    'ux': 1.0,
    'seo': 0.9
  };

  const base = severityScore[finding.severity] || 50;
  const multiplier = typeMultiplier[finding.type] || 1.0;

  return Math.round(base * multiplier);
}

function estimateEffort(finding: any): string {
  const severityEffort: Record<string, string> = {
    'critical': '2-4 hours',
    'high': '1-2 hours',
    'medium': '30 mins - 1 hour',
    'low': '15-30 mins',
    'info': '5-15 mins'
  };

  return severityEffort[finding.severity] || '1 hour';
}

function findRelatedIssues(finding: any, allFindings: any[]): string[] {
  return allFindings
    .filter(f => f.id !== finding.id && (f.type === finding.type || f.page_url === finding.page_url))
    .map(f => f.id)
    .slice(0, 3);
}

function assessFixComplexity(finding: any): 'simple' | 'moderate' | 'complex' {
  if (finding.severity === 'low' || finding.severity === 'info') return 'simple';
  if (finding.severity === 'critical' || finding.type === 'security') return 'complex';
  return 'moderate';
}

function detectPatterns(findings: any[]): any[] {
  const patterns: any[] = [];

  // Group by type
  const byType = groupBy(findings, 'type');
  for (const [type, items] of Object.entries(byType)) {
    if (items.length >= 2) {
      patterns.push({
        pattern: 'recurring_type',
        type,
        count: items.length,
        message: `Multiple ${type} issues detected (${items.length})`
      });
    }
  }

  // Check for agent agreement
  const byTitle = groupBy(findings, 'title');
  for (const [title, items] of Object.entries(byTitle)) {
    if (items.length >= 2) {
      const agents = [...new Set(items.map((i: any) => i.agent_id))];
      if (agents.length >= 2) {
        patterns.push({
          pattern: 'agent_agreement',
          title,
          agents,
          message: `Multiple agents (${agents.join(', ')}) found the same issue`
        });
      }
    }
  }

  return patterns;
}

function generateRecommendations(findings: any[], patterns: any[]): string[] {
  const recommendations: string[] = [];

  // Priority recommendations
  const critical = findings.filter(f => f.severity === 'critical');
  if (critical.length > 0) {
    recommendations.push(`⚠️ Address ${critical.length} critical issue(s) before launch`);
  }

  // Pattern-based recommendations
  const uxIssues = findings.filter(f => f.type === 'ux');
  if (uxIssues.length >= 3) {
    recommendations.push('🎨 Consider a UX review - multiple user experience issues detected');
  }

  const a11yIssues = findings.filter(f => f.type === 'accessibility');
  if (a11yIssues.length >= 2) {
    recommendations.push('♿ Run a full accessibility audit to catch additional issues');
  }

  const perfIssues = findings.filter(f => f.type === 'performance');
  if (perfIssues.length >= 2) {
    recommendations.push('⚡ Consider performance optimization - multiple performance issues found');
  }

  if (patterns.some(p => p.pattern === 'agent_agreement')) {
    recommendations.push('🎯 High-confidence issues: Multiple agents agree on certain problems');
  }

  if (recommendations.length === 0) {
    recommendations.push('✅ Project looks good! Address any minor issues before launch.');
  }

  return recommendations;
}

function generateFixSuggestion(finding: any): { description: string; code_example?: string } {
  const suggestions: Record<string, { description: string; code_example?: string }> = {
    'accessibility': {
      description: 'Ensure proper ARIA labels, color contrast, and keyboard navigation.',
      code_example: '<button aria-label="Close dialog" className="focus:ring-2 focus:ring-primary">'
    },
    'performance': {
      description: 'Consider lazy loading, code splitting, and image optimization.',
      code_example: 'const Component = lazy(() => import("./Component"))'
    },
    'ux': {
      description: 'Improve user flow with clearer CTAs and feedback.',
      code_example: '<Button onClick={handleAction} disabled={loading}>{loading ? "Loading..." : "Submit"}</Button>'
    },
    'security': {
      description: 'Review authentication, authorization, and input validation.',
      code_example: 'const sanitizedInput = DOMPurify.sanitize(userInput);'
    },
    'bug': {
      description: 'Add error boundaries, null checks, and proper error handling.',
      code_example: 'try { await action(); } catch (e) { toast.error("Something went wrong"); }'
    },
    'seo': {
      description: 'Add meta tags, structured data, and semantic HTML.',
      code_example: '<Helmet><title>Page Title</title><meta name="description" content="..." /></Helmet>'
    }
  };

  return suggestions[finding.type] || { description: finding.ai_suggestion || 'Review and address this issue.' };
}

function countByField(items: any[], field: string): Record<string, number> {
  return items.reduce((acc, item) => {
    const key = item[field];
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function groupBy(items: any[], field: string): Record<string, any[]> {
  return items.reduce((acc, item) => {
    const key = item[field];
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
}
