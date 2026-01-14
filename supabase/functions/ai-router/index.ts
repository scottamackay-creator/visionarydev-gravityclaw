import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RouteRequest {
  task: string;
  content: string;
  context?: {
    projectType?: string;
    complexity?: 'low' | 'medium' | 'high';
    hasImages?: boolean;
    requiresReasoning?: boolean;
    isRealtime?: boolean;
  };
}

// Model routing based on task characteristics
const MODEL_ROUTING: Record<string, { model: string; priority: number; capabilities: string[] }> = {
  'code-generation': {
    model: 'openai/gpt-5',
    priority: 1,
    capabilities: ['code', 'reasoning', 'long-context']
  },
  'design-analysis': {
    model: 'google/gemini-2.5-pro',
    priority: 1,
    capabilities: ['vision', 'multimodal', 'design']
  },
  'quick-edits': {
    model: 'google/gemini-2.5-flash-lite',
    priority: 2,
    capabilities: ['fast', 'simple-tasks']
  },
  'image-generation': {
    model: 'google/gemini-3-pro-image-preview',
    priority: 1,
    capabilities: ['image-gen', 'creative']
  },
  'complex-reasoning': {
    model: 'openai/gpt-5.2',
    priority: 1,
    capabilities: ['reasoning', 'analysis', 'problem-solving']
  },
  'real-time-chat': {
    model: 'google/gemini-3-flash-preview',
    priority: 1,
    capabilities: ['fast', 'conversational', 'streaming']
  },
  'multimodal-analysis': {
    model: 'google/gemini-2.5-pro',
    priority: 1,
    capabilities: ['vision', 'text', 'reasoning']
  },
  'summarization': {
    model: 'google/gemini-2.5-flash',
    priority: 2,
    capabilities: ['fast', 'summarization', 'extraction']
  },
  'classification': {
    model: 'google/gemini-2.5-flash-lite',
    priority: 3,
    capabilities: ['classification', 'fast', 'simple']
  }
};

// Task detection patterns
const TASK_PATTERNS: { pattern: RegExp; task: string }[] = [
  { pattern: /generate.*image|create.*image|draw|illustrate/i, task: 'image-generation' },
  { pattern: /analyze.*design|review.*ui|check.*layout/i, task: 'design-analysis' },
  { pattern: /write.*code|implement|create.*function|build.*component/i, task: 'code-generation' },
  { pattern: /fix.*bug|debug|error|issue/i, task: 'code-generation' },
  { pattern: /change.*color|update.*text|modify.*style|quick.*edit/i, task: 'quick-edits' },
  { pattern: /explain|why|how.*work|understand/i, task: 'complex-reasoning' },
  { pattern: /summarize|tldr|brief|overview/i, task: 'summarization' },
  { pattern: /classify|categorize|label|tag/i, task: 'classification' },
  { pattern: /chat|talk|discuss|conversation/i, task: 'real-time-chat' },
];

function detectTask(content: string, context?: RouteRequest['context']): string {
  // Check context hints first
  if (context?.hasImages) {
    return 'multimodal-analysis';
  }
  if (context?.isRealtime) {
    return 'real-time-chat';
  }
  if (context?.requiresReasoning) {
    return 'complex-reasoning';
  }

  // Pattern matching
  for (const { pattern, task } of TASK_PATTERNS) {
    if (pattern.test(content)) {
      return task;
    }
  }

  // Default based on complexity
  if (context?.complexity === 'high') {
    return 'complex-reasoning';
  }
  if (context?.complexity === 'low') {
    return 'quick-edits';
  }

  return 'code-generation'; // Default for app builder
}

function selectModel(task: string, context?: RouteRequest['context']): {
  model: string;
  reasoning: string;
  alternatives: string[];
} {
  const route = MODEL_ROUTING[task] || MODEL_ROUTING['code-generation'];
  
  // Get alternatives based on capabilities
  const alternatives = Object.entries(MODEL_ROUTING)
    .filter(([t, r]) => 
      t !== task && 
      r.capabilities.some(c => route.capabilities.includes(c))
    )
    .map(([_, r]) => r.model)
    .slice(0, 2);

  const reasoning = `Selected ${route.model} for ${task} task. ` +
    `Capabilities: ${route.capabilities.join(', ')}. ` +
    `Priority level: ${route.priority}.`;

  return {
    model: route.model,
    reasoning,
    alternatives
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { task, content, context } = await req.json() as RouteRequest;

    // Auto-detect task if not provided
    const detectedTask = task || detectTask(content, context);
    
    // Select optimal model
    const selection = selectModel(detectedTask, context);

    // Calculate estimated cost/performance
    const estimates = {
      latency: detectedTask.includes('quick') || detectedTask.includes('real-time') ? 'low' : 'medium',
      cost: MODEL_ROUTING[detectedTask]?.priority === 3 ? 'low' : 
            MODEL_ROUTING[detectedTask]?.priority === 2 ? 'medium' : 'high',
      quality: MODEL_ROUTING[detectedTask]?.priority === 1 ? 'highest' : 
               MODEL_ROUTING[detectedTask]?.priority === 2 ? 'high' : 'good'
    };

    return new Response(
      JSON.stringify({
        success: true,
        routing: {
          detectedTask,
          selectedModel: selection.model,
          reasoning: selection.reasoning,
          alternatives: selection.alternatives,
          estimates
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('AI Router error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage,
        fallbackModel: 'google/gemini-2.5-flash'
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
