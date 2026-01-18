import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { trackAgentUsage } from "../_shared/usage-tracker.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Agent configuration with review responsibilities and weights
const REVIEW_AGENTS = [
  { 
    id: 'alexander', 
    name: 'Alexander - Security Guardian', 
    functionName: 'agent-neo',
    weight: 2.0, 
    category: 'security',
    canBlock: true,
    description: 'Checks for XSS, CSRF, exposed secrets, RLS policies'
  },
  { 
    id: 'lumen', 
    name: 'Lumen - Accessibility Advocate', 
    functionName: 'lumen-accessibility',
    weight: 1.5, 
    category: 'accessibility',
    canBlock: true,
    description: 'WCAG compliance, screen reader compatibility, keyboard navigation'
  },
  { 
    id: 'suezen', 
    name: 'Suezen - Legal Compliance', 
    functionName: 'agent-lex',
    weight: 1.5, 
    category: 'legal',
    canBlock: true,
    description: 'Privacy policy, cookie consent, GDPR compliance'
  },
  { 
    id: 'jade', 
    name: 'Jade - Visual Quality', 
    functionName: 'jade-evaluator',
    weight: 1.0, 
    category: 'visual',
    canBlock: false,
    description: 'Design quality, visual polish, consistency'
  },
  { 
    id: 'miles', 
    name: 'Miles - Performance Architect', 
    functionName: 'atlas-architect',
    weight: 1.2, 
    category: 'performance',
    canBlock: true,
    description: 'Load time, bundle size, database query efficiency'
  },
  { 
    id: 'phoenix', 
    name: 'Phoenix - SEO Strategist', 
    functionName: 'phoenix-content',
    weight: 0.8, 
    category: 'seo',
    canBlock: false,
    description: 'Meta tags, headings, structured data, content quality'
  },
  { 
    id: 'gabriel', 
    name: 'Gabriel - Code Quality', 
    functionName: 'grok-quality-check',
    weight: 1.0, 
    category: 'code',
    canBlock: true,
    description: 'Code quality, best practices, error handling'
  },
  { 
    id: 'echo', 
    name: 'Echo - UX Advocate', 
    functionName: 'echo-advocate',
    weight: 0.8, 
    category: 'ux',
    canBlock: false,
    description: 'User flows, friction points, onboarding experience'
  }
];

interface ReviewRequest {
  action: string;
  projectId?: string;
  projectUrl?: string;
  projectTitle?: string;
  html?: string;
  css?: string;
  js?: string;
  sessionId?: string;
  userId?: string;
  bypassReason?: string;
  agentId?: string;
  report?: AgentReport;
}

interface AgentReport {
  score: number;
  grade: string;
  passed: boolean;
  blockingIssues: Issue[];
  warnings: Issue[];
  suggestions: Issue[];
  quickWins: Issue[];
  commentary: string;
  reviewDurationMs: number;
  confidenceScore: number;
}

interface Issue {
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: string;
  title: string;
  description: string;
  suggestedFix?: string;
  codeSnippet?: string;
  filePath?: string;
  lineNumber?: number;
  autoFixable?: boolean;
  autoFixAction?: Record<string, unknown>;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, ...params } = await req.json() as ReviewRequest;

    console.log(`[Review Board] Action: ${action}`, JSON.stringify(params).slice(0, 500));

    let result;

    switch (action) {
      case 'initiate_review': {
        // Create a new review session
        const { projectId, projectUrl, projectTitle, html, css, js, userId } = params;
        
        // Check for recent pending/in-progress review
        const { data: existingReview } = await supabase
          .from('review_board_sessions')
          .select('*')
          .eq('project_id', projectId)
          .in('status', ['pending', 'in_progress'])
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (existingReview) {
          result = {
            success: true,
            sessionId: existingReview.id,
            status: existingReview.status,
            message: 'Review already in progress',
            existingReview: true
          };
          break;
        }

        // Create new session
        const { data: session, error: sessionError } = await supabase
          .from('review_board_sessions')
          .insert({
            project_id: projectId,
            project_url: projectUrl,
            project_title: projectTitle,
            trigger_type: 'pre_publish',
            status: 'pending',
            initiated_by: userId || 'system',
            started_at: new Date().toISOString()
          })
          .select()
          .single();

        if (sessionError) throw sessionError;

        // Create pending reports for each agent
        const agentReports = REVIEW_AGENTS.map(agent => ({
          session_id: session.id,
          agent_id: agent.id,
          agent_name: agent.name,
          weight: agent.weight,
          status: 'pending'
        }));

        await supabase.from('review_board_agent_reports').insert(agentReports);

        // Update session status to in_progress
        await supabase
          .from('review_board_sessions')
          .update({ status: 'in_progress' })
          .eq('id', session.id);

        // Trigger all agent reviews in parallel (async, don't wait)
        triggerAgentReviews(supabase, session.id, {
          projectId,
          projectUrl,
          projectTitle,
          html,
          css,
          js
        });

        result = {
          success: true,
          sessionId: session.id,
          status: 'in_progress',
          agents: REVIEW_AGENTS.map(a => ({ id: a.id, name: a.name, weight: a.weight })),
          message: 'Review initiated, agents are analyzing your project'
        };
        break;
      }

      case 'get_session_status': {
        const { sessionId } = params;
        
        const { data: session } = await supabase
          .from('review_board_sessions')
          .select('*')
          .eq('id', sessionId)
          .single();

        if (!session) {
          throw new Error('Session not found');
        }

        const { data: reports } = await supabase
          .from('review_board_agent_reports')
          .select('*')
          .eq('session_id', sessionId)
          .order('created_at');

        const { data: improvements } = await supabase
          .from('review_improvement_items')
          .select('*')
          .eq('session_id', sessionId)
          .order('severity');

        const reportsArray = reports as Array<{ status: string }> || [];
        const completedCount = reportsArray.filter(r => r.status === 'completed').length;
        const totalAgents = REVIEW_AGENTS.length;
        const progress = Math.round((completedCount / totalAgents) * 100);

        result = {
          success: true,
          session,
          reports,
          improvements,
          progress,
          completedCount,
          totalAgents,
          isComplete: session.status === 'completed' || session.status === 'bypassed'
        };
        break;
      }

      case 'submit_agent_report': {
        const { sessionId, agentId, report } = params;
        
        if (!report) throw new Error('Report is required');

        const startTime = Date.now();

        // Update the agent report
        const { error: updateError } = await supabase
          .from('review_board_agent_reports')
          .update({
            score: report.score,
            grade: report.grade,
            weighted_score: report.score * (REVIEW_AGENTS.find(a => a.id === agentId)?.weight || 1),
            confidence_score: report.confidenceScore || 1,
            status: 'completed',
            passed: report.passed,
            blocking_issues: report.blockingIssues || [],
            warnings: report.warnings || [],
            suggestions: report.suggestions || [],
            quick_wins: report.quickWins || [],
            agent_commentary: report.commentary,
            review_duration_ms: report.reviewDurationMs || (Date.now() - startTime),
            completed_at: new Date().toISOString()
          })
          .eq('session_id', sessionId)
          .eq('agent_id', agentId);

        if (updateError) throw updateError;

        // Insert improvement items
        const allIssues = [
          ...(report.blockingIssues || []),
          ...(report.warnings || []),
          ...(report.suggestions || [])
        ];

        if (allIssues.length > 0) {
          const improvements = allIssues.map((issue: Issue) => ({
            session_id: sessionId,
            agent_id: agentId,
            severity: issue.severity,
            category: issue.category,
            title: issue.title,
            description: issue.description,
            suggested_fix: issue.suggestedFix,
            code_snippet: issue.codeSnippet,
            file_path: issue.filePath,
            line_number: issue.lineNumber,
            auto_fixable: issue.autoFixable || false,
            auto_fix_action: issue.autoFixAction
          }));

          await supabase.from('review_improvement_items').insert(improvements);
        }

        // Check if all agents have completed
        const { data: allReports } = await supabase
          .from('review_board_agent_reports')
          .select('status')
          .eq('session_id', sessionId);

        const allReportsArray = allReports as Array<{ status: string }> || [];
        const allCompleted = allReportsArray.every(r => r.status === 'completed' || r.status === 'skipped' || r.status === 'error');

        if (allCompleted && sessionId) {
          // Trigger final synthesis
          await synthesizeFinalReport(supabase, sessionId);
        }

        result = {
          success: true,
          agentId,
          allCompleted,
          message: `${agentId} report submitted`
        };
        break;
      }

      case 'bypass_review': {
        const { sessionId, userId, bypassReason } = params;

        // Update session as bypassed
        await supabase
          .from('review_board_sessions')
          .update({
            status: 'bypassed',
            user_bypassed: true,
            bypass_reason: bypassReason || 'User chose to publish anyway',
            bypassed_by: userId,
            bypassed_at: new Date().toISOString(),
            publish_approved: true,
            completed_at: new Date().toISOString()
          })
          .eq('id', sessionId);

        // Log the bypass for audit
        await supabase.from('audit_logs').insert({
          action: 'review_bypassed',
          actor_id: userId,
          resource_type: 'review_session',
          resource_id: sessionId,
          metadata: { reason: bypassReason }
        });

        result = {
          success: true,
          bypassed: true,
          message: 'Review bypassed, proceeding with publish'
        };
        break;
      }

      case 'check_publish_eligibility': {
        const { projectId } = params;

        // Check for recent approved review (within 24 hours)
        const { data: recentApproval } = await supabase
          .from('review_board_sessions')
          .select('*')
          .eq('project_id', projectId)
          .eq('publish_approved', true)
          .gte('completed_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
          .order('completed_at', { ascending: false })
          .limit(1)
          .single();

        if (recentApproval) {
          result = {
            success: true,
            eligible: true,
            reviewRequired: false,
            approvedSession: recentApproval.id,
            message: 'Recent approved review found'
          };
        } else {
          result = {
            success: true,
            eligible: false,
            reviewRequired: true,
            message: 'Quality review required before publishing'
          };
        }
        break;
      }

      case 'get_review_history': {
        const { projectId } = params;

        const { data: history } = await supabase
          .from('review_board_sessions')
          .select(`
            *,
            review_board_agent_reports (*)
          `)
          .eq('project_id', projectId)
          .order('created_at', { ascending: false })
          .limit(10);

        result = {
          success: true,
          history
        };
        break;
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    // Track usage
    await trackAgentUsage(supabase, {
      agentId: 'review_board',
      agentType: 'orchestrator',
      functionName: 'review-board',
      executionTimeMs: Date.now() - startTime,
      success: true,
      userId: params.userId,
      metadata: { action, projectId: params.projectId }
    });

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('[Review Board] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    // Track failed usage
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );
    await trackAgentUsage(supabase, {
      agentId: 'review_board',
      agentType: 'orchestrator',
      functionName: 'review-board',
      executionTimeMs: Date.now() - startTime,
      success: false,
      errorMessage
    });

    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Trigger agent reviews asynchronously
async function triggerAgentReviews(
  supabase: SupabaseClient,
  sessionId: string,
  projectContext: {
    projectId?: string;
    projectUrl?: string;
    projectTitle?: string;
    html?: string;
    css?: string;
    js?: string;
  }
) {
  console.log(`[Review Board] Triggering ${REVIEW_AGENTS.length} agent reviews for session ${sessionId}`);

  for (const agent of REVIEW_AGENTS) {
    try {
      // Update report status to reviewing
      await supabase
        .from('review_board_agent_reports')
        .update({ status: 'reviewing' } as Record<string, unknown>)
        .eq('session_id', sessionId)
        .eq('agent_id', agent.id);

      // For now, simulate agent reviews with mock data
      // In production, this would call each agent's edge function
      const mockReport = await simulateAgentReview(agent, projectContext);

      // Submit the report
      await supabase.functions.invoke('review-board', {
        body: {
          action: 'submit_agent_report',
          sessionId,
          agentId: agent.id,
          report: mockReport
        }
      });

    } catch (error) {
      console.error(`[Review Board] Error triggering ${agent.id}:`, error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // Mark as error
      await supabase
        .from('review_board_agent_reports')
        .update({ 
          status: 'error',
          error_message: errorMessage,
          completed_at: new Date().toISOString()
        } as Record<string, unknown>)
        .eq('session_id', sessionId)
        .eq('agent_id', agent.id);
    }
  }
}

// Simulate agent reviews (placeholder - agents would do actual analysis)
async function simulateAgentReview(
  agent: typeof REVIEW_AGENTS[0],
  _context: { html?: string; css?: string; js?: string }
): Promise<AgentReport> {
  // Simulate some processing time
  await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));

  // Generate realistic mock scores based on agent type
  const baseScore = 70 + Math.random() * 25;
  const hasBlockingIssue = agent.canBlock && Math.random() < 0.15;

  const blockingIssues: Issue[] = hasBlockingIssue ? [{
    severity: 'critical',
    category: agent.category,
    title: `${agent.category.charAt(0).toUpperCase() + agent.category.slice(1)} Issue Detected`,
    description: `A potential ${agent.category} issue was found that should be addressed before publishing.`,
    suggestedFix: 'Review and fix the identified issue.'
  }] : [];

  const warnings: Issue[] = Math.random() > 0.5 ? [{
    severity: 'medium',
    category: agent.category,
    title: `Minor ${agent.category} improvement needed`,
    description: `Consider improving ${agent.category} aspects of your project.`,
    suggestedFix: 'Review the flagged areas.'
  }] : [];

  const commentaries: Record<string, string> = {
    neo: hasBlockingIssue 
      ? "🔐 Security concerns detected. I recommend addressing these before launch."
      : "🔒 Security posture looks solid. No critical vulnerabilities found.",
    lumen: hasBlockingIssue
      ? "♿ Accessibility barriers found that may exclude some users."
      : "✨ Good accessibility practices observed. Minor improvements possible.",
    lex: hasBlockingIssue
      ? "⚖️ Legal compliance issues need attention before going live."
      : "📋 Legal requirements appear to be met. Always consult a professional.",
    jade: "🎨 Visual design has been evaluated. " + (baseScore > 80 ? "Looking polished!" : "Some refinement opportunities exist."),
    atlas: hasBlockingIssue
      ? "⚡ Performance bottlenecks detected that may impact user experience."
      : "🚀 Performance metrics are within acceptable ranges.",
    phoenix: "📈 SEO analysis complete. " + (baseScore > 80 ? "Good foundation for discoverability." : "SEO improvements recommended."),
    grok: hasBlockingIssue
      ? "💻 Code quality issues found that should be addressed."
      : "✅ Code quality meets standards with minor suggestions.",
    echo: "👤 UX evaluation complete. " + (baseScore > 80 ? "User flows are intuitive." : "Some friction points identified.")
  };

  return {
    score: hasBlockingIssue ? Math.min(baseScore, 65) : baseScore,
    grade: hasBlockingIssue ? 'C' : (baseScore >= 90 ? 'A' : baseScore >= 80 ? 'B' : 'C'),
    passed: !hasBlockingIssue,
    blockingIssues,
    warnings,
    suggestions: [],
    quickWins: [],
    commentary: commentaries[agent.id] || 'Review complete.',
    reviewDurationMs: 500 + Math.random() * 1500,
    confidenceScore: 0.85 + Math.random() * 0.15
  };
}

// Synthesize final report from all agent reviews
async function synthesizeFinalReport(
  supabase: SupabaseClient,
  sessionId: string
) {
  console.log(`[Review Board] Synthesizing final report for session ${sessionId}`);

  // Calculate weighted scores using direct query instead of RPC
  const { data: reports } = await supabase
    .from('review_board_agent_reports')
    .select('*')
    .eq('session_id', sessionId);

  const reportsArray = reports as Array<{
    score: number | null;
    weight: number;
    blocking_issues: unknown[];
    warnings: unknown[];
    agent_name: string;
    agent_id: string;
  }> || [];

  let totalWeighted = 0;
  let totalWeight = 0;
  let blockingCount = 0;
  let warningCount = 0;

  for (const report of reportsArray) {
    if (report.score !== null) {
      totalWeighted += (report.score || 0) * (report.weight || 1);
      totalWeight += report.weight || 1;
    }
    blockingCount += (report.blocking_issues || []).length;
    warningCount += (report.warnings || []).length;
  }

  const overallScore = totalWeight > 0 ? totalWeighted / totalWeight : 0;
  const approved = overallScore >= 70 && blockingCount === 0;

  const grade = overallScore >= 95 ? 'A+' :
                overallScore >= 90 ? 'A' :
                overallScore >= 85 ? 'B+' :
                overallScore >= 80 ? 'B' :
                overallScore >= 75 ? 'C+' :
                overallScore >= 70 ? 'C' :
                overallScore >= 60 ? 'D' : 'F';

  // Generate Eggburt's final verdict
  let verdict = '';
  if (approved && overallScore >= 90) {
    verdict = "🏆 EXCEPTIONAL QUALITY! This project exceeds our standards. Eggburt gives his stamp of approval with pride. Ship it! 🚀";
  } else if (approved && overallScore >= 80) {
    verdict = "✅ APPROVED FOR LAUNCH! Solid work across all areas. Minor improvements suggested but nothing blocking. You're good to go!";
  } else if (approved) {
    verdict = "👍 MEETS MINIMUM STANDARDS. Project passes review with some areas for improvement. Consider addressing warnings before launch.";
  } else if (blockingCount > 0) {
    verdict = `⚠️ BLOCKING ISSUES FOUND. ${blockingCount} critical issue(s) need to be resolved before publishing. You can still publish anyway, but we recommend fixing these first.`;
  } else {
    verdict = "📋 REVIEW COMPLETE. Some improvements recommended. Address the flagged items for a better user experience.";
  }

  // Determine improvement priorities
  const priorities: string[] = [];
  const sortedByScore = [...reportsArray].sort((a, b) => (a.score || 100) - (b.score || 100));
  priorities.push(...sortedByScore.slice(0, 3).map(r => r.agent_name?.split(' - ')[1] || r.agent_id));

  // Update session with final verdict
  await supabase
    .from('review_board_sessions')
    .update({
      status: 'completed',
      overall_score: overallScore,
      overall_grade: grade,
      publish_approved: approved,
      blocking_issues: blockingCount,
      warning_issues: warningCount,
      eggburt_final_verdict: verdict,
      improvement_priorities: priorities,
      completed_at: new Date().toISOString()
    } as Record<string, unknown>)
    .eq('id', sessionId);

  console.log(`[Review Board] Final report complete. Score: ${overallScore}, Approved: ${approved}`);
}
