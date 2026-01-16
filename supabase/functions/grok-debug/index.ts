import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface DebugRequest {
  action: 'analyze-error' | 'analyze-session' | 'get-context' | 'suggest-fix' | 'trace-issue';
  projectId: string;
  sessionId?: string;
  errorMessage?: string;
  stackTrace?: string;
  consoleLog?: any[];
  networkRequests?: any[];
  userActions?: any[];
}

interface ErrorAnalysis {
  category: string;
  severity: 'critical' | 'error' | 'warning' | 'info';
  summary: string;
  possibleCauses: string[];
  suggestedFixes: string[];
  relatedFiles: string[];
  documentation?: string;
}

interface SessionAnalysis {
  duration: number;
  actions: number;
  errors: number;
  timeline: TimelineEvent[];
  issues: Issue[];
  suggestions: string[];
}

interface TimelineEvent {
  timestamp: number;
  type: 'action' | 'error' | 'network' | 'console';
  description: string;
  data?: any;
}

interface Issue {
  type: string;
  severity: string;
  message: string;
  context?: any;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const request: DebugRequest = await req.json();
    const { action, projectId, sessionId, errorMessage, stackTrace, consoleLog, networkRequests, userActions } = request;

    // Verify project ownership
    const { data: project } = await supabase
      .from("projects")
      .select("id, user_id")
      .eq("id", projectId)
      .single();

    if (!project || project.user_id !== user.id) {
      throw new Error("Project not found or access denied");
    }

    let result: any;

    switch (action) {
      case 'analyze-error':
        result = await analyzeError(supabase, projectId, errorMessage || '', stackTrace);
        break;
      case 'analyze-session':
        result = await analyzeSession(supabase, sessionId, consoleLog, networkRequests, userActions);
        break;
      case 'get-context':
        result = await getDebugContext(supabase, projectId, errorMessage);
        break;
      case 'suggest-fix':
        result = await suggestFix(supabase, projectId, errorMessage || '', stackTrace);
        break;
      case 'trace-issue':
        result = await traceIssue(supabase, projectId, errorMessage || '', consoleLog, networkRequests);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Debug service error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});

async function analyzeError(
  supabase: any,
  projectId: string,
  errorMessage: string,
  stackTrace?: string
): Promise<ErrorAnalysis> {
  // Get project files for context
  const { data: files } = await supabase
    .from("project_files")
    .select("file_path, file_name, content")
    .eq("project_id", projectId);

  // Categorize the error
  const category = categorizeError(errorMessage);
  const severity = determineSeverity(errorMessage, category);
  
  // Parse stack trace for file references
  const relatedFiles: string[] = [];
  if (stackTrace) {
    const fileMatches = stackTrace.match(/(?:at\s+)?[\w./]+\.(tsx?|jsx?|js)(?::\d+:\d+)?/g);
    if (fileMatches) {
      relatedFiles.push(...new Set(fileMatches.map(m => m.replace(/^at\s+/, '').split(':')[0])));
    }
  }

  // Find matching files in project
  const matchedFiles = (files || [])
    .filter((f: any) => relatedFiles.some(rf => f.file_path.includes(rf.split('/').pop() || '')))
    .map((f: any) => f.file_path);

  // Get possible causes and fixes
  const { causes, fixes } = getErrorCausesAndFixes(errorMessage, category);

  return {
    category,
    severity,
    summary: summarizeError(errorMessage),
    possibleCauses: causes,
    suggestedFixes: fixes,
    relatedFiles: matchedFiles,
    documentation: getDocumentationLink(category),
  };
}

async function analyzeSession(
  supabase: any,
  sessionId?: string,
  consoleLog?: any[],
  networkRequests?: any[],
  userActions?: any[]
): Promise<SessionAnalysis> {
  let sessionData: any = null;

  // Get session replay if available
  if (sessionId) {
    const { data } = await supabase
      .from("session_replays")
      .select("*")
      .eq("id", sessionId)
      .single();
    sessionData = data;
  }

  const logs = consoleLog || sessionData?.console_logs || [];
  const requests = networkRequests || sessionData?.network_requests || [];
  const actions = userActions || [];

  // Build timeline
  const timeline: TimelineEvent[] = [];

  for (const log of logs) {
    timeline.push({
      timestamp: log.timestamp || Date.now(),
      type: log.level === 'error' ? 'error' : 'console',
      description: log.message || String(log),
      data: log,
    });
  }

  for (const req of requests) {
    timeline.push({
      timestamp: req.timestamp || Date.now(),
      type: 'network',
      description: `${req.method} ${req.url} - ${req.status}`,
      data: req,
    });
  }

  for (const action of actions) {
    timeline.push({
      timestamp: action.timestamp || Date.now(),
      type: 'action',
      description: action.type || 'User action',
      data: action,
    });
  }

  // Sort by timestamp
  timeline.sort((a, b) => a.timestamp - b.timestamp);

  // Identify issues
  const issues: Issue[] = [];

  // Check for console errors
  const errors = logs.filter((l: any) => l.level === 'error');
  for (const error of errors) {
    issues.push({
      type: 'console-error',
      severity: 'error',
      message: error.message || String(error),
      context: error,
    });
  }

  // Check for failed network requests
  const failedRequests = requests.filter((r: any) => r.status >= 400);
  for (const req of failedRequests) {
    issues.push({
      type: 'network-error',
      severity: req.status >= 500 ? 'error' : 'warning',
      message: `${req.method} ${req.url} failed with status ${req.status}`,
      context: req,
    });
  }

  // Generate suggestions
  const suggestions: string[] = [];
  if (errors.length > 0) {
    suggestions.push('Review the console errors and check the related components');
  }
  if (failedRequests.length > 0) {
    suggestions.push('Check API endpoints and ensure proper error handling');
  }
  if (timeline.length < 5) {
    suggestions.push('Session data is limited. Consider implementing more detailed logging');
  }

  return {
    duration: sessionData?.duration_ms || 0,
    actions: actions.length,
    errors: issues.filter(i => i.severity === 'error').length,
    timeline,
    issues,
    suggestions,
  };
}

async function getDebugContext(
  supabase: any,
  projectId: string,
  errorMessage?: string
): Promise<any> {
  // Get recent session replays
  const { data: replays } = await supabase
    .from("session_replays")
    .select("id, created_at, duration_ms, errors")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(10);

  // Get project context
  const { data: context } = await supabase
    .from("grok_project_context")
    .select("*")
    .eq("project_id", projectId)
    .single();

  // Get recent tool calls
  const { data: toolCalls } = await supabase
    .from("grok_tool_calls")
    .select("tool_name, status, error_message, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(20);

  return {
    recentSessions: replays || [],
    projectContext: context,
    recentToolCalls: toolCalls || [],
    errorPattern: errorMessage ? categorizeError(errorMessage) : null,
  };
}

async function suggestFix(
  supabase: any,
  projectId: string,
  errorMessage: string,
  stackTrace?: string
): Promise<any> {
  const analysis = await analyzeError(supabase, projectId, errorMessage, stackTrace);
  
  // Get file contents for related files
  const fileContents: Record<string, string> = {};
  if (analysis.relatedFiles.length > 0) {
    const { data: files } = await supabase
      .from("project_files")
      .select("file_path, content")
      .eq("project_id", projectId)
      .in("file_path", analysis.relatedFiles);

    for (const file of files || []) {
      if (file.content) {
        fileContents[file.file_path] = file.content.substring(0, 2000);
      }
    }
  }

  // Generate code fix suggestions
  const codeFixes: any[] = [];
  
  if (analysis.category === 'type-error') {
    codeFixes.push({
      type: 'add-type',
      description: 'Add explicit type annotation',
      example: 'const value: Type = ...',
    });
  }

  if (analysis.category === 'null-reference') {
    codeFixes.push({
      type: 'optional-chaining',
      description: 'Use optional chaining',
      example: 'object?.property?.method?.()',
    });
    codeFixes.push({
      type: 'null-check',
      description: 'Add null check',
      example: 'if (value != null) { ... }',
    });
  }

  if (analysis.category === 'react-hook') {
    codeFixes.push({
      type: 'move-hook',
      description: 'Move hook to top level of component',
      example: 'Place useEffect, useState at component start',
    });
  }

  return {
    analysis,
    fileContents,
    codeFixes,
    priority: analysis.severity === 'critical' ? 'immediate' : 'normal',
  };
}

async function traceIssue(
  supabase: any,
  projectId: string,
  errorMessage: string,
  consoleLog?: any[],
  networkRequests?: any[]
): Promise<any> {
  const timeline: any[] = [];
  
  // Add console logs to timeline
  for (const log of consoleLog || []) {
    timeline.push({
      type: 'log',
      level: log.level,
      message: log.message,
      timestamp: log.timestamp,
      isError: log.level === 'error',
    });
  }

  // Add network requests to timeline
  for (const req of networkRequests || []) {
    timeline.push({
      type: 'network',
      method: req.method,
      url: req.url,
      status: req.status,
      timestamp: req.timestamp,
      isError: req.status >= 400,
    });
  }

  // Sort by timestamp
  timeline.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

  // Find the error in the timeline
  const errorIndex = timeline.findIndex(e => 
    e.isError && (e.message?.includes(errorMessage) || errorMessage.includes(e.message || ''))
  );

  // Get events before the error
  const precedingEvents = errorIndex > 0 ? timeline.slice(Math.max(0, errorIndex - 10), errorIndex) : [];
  
  // Identify potential cause
  let likelyCause = 'Unknown';
  if (precedingEvents.some(e => e.type === 'network' && e.isError)) {
    likelyCause = 'Network request failure';
  } else if (precedingEvents.some(e => e.type === 'log' && e.level === 'warn')) {
    likelyCause = 'Warning that escalated to error';
  }

  return {
    errorMessage,
    timeline,
    errorIndex,
    precedingEvents,
    likelyCause,
    recommendation: getRecommendation(likelyCause),
  };
}

// Helper functions
function categorizeError(message: string): string {
  const lower = message.toLowerCase();
  
  if (lower.includes('typeerror') || lower.includes('type error')) return 'type-error';
  if (lower.includes('undefined') || lower.includes('null')) return 'null-reference';
  if (lower.includes('hook') || lower.includes('usestate') || lower.includes('useeffect')) return 'react-hook';
  if (lower.includes('network') || lower.includes('fetch') || lower.includes('cors')) return 'network';
  if (lower.includes('syntax')) return 'syntax';
  if (lower.includes('import') || lower.includes('module')) return 'module';
  if (lower.includes('timeout')) return 'performance';
  if (lower.includes('permission') || lower.includes('unauthorized')) return 'auth';
  
  return 'general';
}

function determineSeverity(message: string, category: string): 'critical' | 'error' | 'warning' | 'info' {
  if (category === 'auth' || message.includes('crash') || message.includes('fatal')) return 'critical';
  if (category === 'type-error' || category === 'null-reference') return 'error';
  if (category === 'performance') return 'warning';
  return 'error';
}

function summarizeError(message: string): string {
  // Truncate and clean up error message
  const clean = message.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
  return clean.length > 200 ? clean.substring(0, 197) + '...' : clean;
}

function getErrorCausesAndFixes(message: string, category: string): { causes: string[]; fixes: string[] } {
  const errorPatterns: Record<string, { causes: string[]; fixes: string[] }> = {
    'type-error': {
      causes: [
        'Accessing property on undefined or null value',
        'Calling a method that doesn\'t exist',
        'Incorrect type passed to function',
      ],
      fixes: [
        'Add null checks before accessing properties',
        'Use optional chaining (?.) operator',
        'Verify the data type before operations',
        'Check if the object is properly initialized',
      ],
    },
    'null-reference': {
      causes: [
        'Variable not initialized',
        'Async data not yet loaded',
        'Object property doesn\'t exist',
      ],
      fixes: [
        'Add loading state for async data',
        'Use default values with ?? operator',
        'Check for null/undefined before use',
        'Verify data shape matches expectations',
      ],
    },
    'react-hook': {
      causes: [
        'Hook called conditionally',
        'Hook called inside loop',
        'Hook order changed between renders',
      ],
      fixes: [
        'Move hooks to top level of component',
        'Ensure hooks are always called in same order',
        'Remove conditional logic around hooks',
        'Use early returns after all hooks are called',
      ],
    },
    'network': {
      causes: [
        'API endpoint not available',
        'CORS policy blocking request',
        'Network timeout',
        'Invalid request payload',
      ],
      fixes: [
        'Check API endpoint URL',
        'Verify CORS configuration',
        'Add proper error handling for fetch',
        'Validate request payload format',
      ],
    },
    'module': {
      causes: [
        'Module not installed',
        'Incorrect import path',
        'Circular dependency',
      ],
      fixes: [
        'Verify package is installed',
        'Check import path spelling',
        'Use correct relative or absolute path',
        'Resolve circular dependencies',
      ],
    },
    'general': {
      causes: ['Unknown cause'],
      fixes: ['Review the error message and stack trace', 'Check related code for issues'],
    },
  };

  return errorPatterns[category] || errorPatterns['general'];
}

function getDocumentationLink(category: string): string {
  const docs: Record<string, string> = {
    'react-hook': 'https://react.dev/warnings/invalid-hook-call-warning',
    'type-error': 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Errors',
    'network': 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch',
    'module': 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules',
  };
  return docs[category] || 'https://docs.lovable.dev/tips-tricks/troubleshooting';
}

function getRecommendation(cause: string): string {
  const recommendations: Record<string, string> = {
    'Network request failure': 'Check the network request that failed before this error. Ensure proper error handling for API calls.',
    'Warning that escalated to error': 'Review the warning messages that appeared before the error. They often indicate the root cause.',
    'Unknown': 'Review the timeline of events to identify patterns leading to the error.',
  };
  return recommendations[cause] || recommendations['Unknown'];
}
