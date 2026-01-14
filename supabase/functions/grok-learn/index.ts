import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface LearningSignal {
  userId: string;
  projectId?: string;
  signalType: 'acceptance' | 'rejection' | 'modification' | 'iteration_count' | 'time_to_accept';
  promptCategory?: string;
  promptComplexity?: 'simple' | 'medium' | 'complex';
  outcomePositive: boolean;
  iterationsNeeded?: number;
  timeToSatisfaction?: number;
  modificationType?: string;
  patternFingerprint?: string;
  patternCategory?: string;
  patternTags?: string[];
  codeGenerated?: string;
}

// Generate a fingerprint for a code pattern (anonymized)
function generatePatternFingerprint(code: string): string {
  // Extract structural elements only, not actual content
  const structuralElements = code
    .replace(/["'][^"']*["']/g, '""') // Remove string contents
    .replace(/\d+/g, 'N') // Replace numbers
    .replace(/\s+/g, ' ') // Normalize whitespace
    .replace(/#[a-fA-F0-9]{3,6}/g, '#XXX') // Remove color values
    .trim();
  
  // Create a simple hash
  let hash = 0;
  for (let i = 0; i < structuralElements.length; i++) {
    const char = structuralElements.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `pattern_${Math.abs(hash).toString(16)}`;
}

// Detect the category of a prompt
function detectPromptCategory(prompt: string): string {
  const lowerPrompt = prompt.toLowerCase();
  
  const categories: Record<string, string[]> = {
    'hero': ['hero', 'banner', 'header section', 'landing'],
    'navigation': ['nav', 'navbar', 'menu', 'navigation'],
    'form': ['form', 'input', 'contact', 'signup', 'login'],
    'card': ['card', 'tile', 'item', 'product card'],
    'pricing': ['pricing', 'plans', 'subscription'],
    'testimonials': ['testimonial', 'review', 'feedback', 'quote'],
    'features': ['feature', 'benefit', 'capability'],
    'footer': ['footer', 'bottom section'],
    'cta': ['cta', 'call to action', 'button section'],
    'gallery': ['gallery', 'portfolio', 'showcase', 'images'],
    'team': ['team', 'about us', 'staff'],
    'faq': ['faq', 'questions', 'accordion'],
  };
  
  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some(kw => lowerPrompt.includes(kw))) {
      return category;
    }
  }
  
  return 'general';
}

// Detect complexity of a request
function detectComplexity(prompt: string): 'simple' | 'medium' | 'complex' {
  const words = prompt.split(/\s+/).length;
  const hasMultipleRequests = /and|also|plus|with|including/i.test(prompt);
  const hasDetailedSpecs = /specific|exactly|must have|requires|custom/i.test(prompt);
  
  if (words > 50 || (hasMultipleRequests && hasDetailedSpecs)) {
    return 'complex';
  }
  if (words > 20 || hasMultipleRequests || hasDetailedSpecs) {
    return 'medium';
  }
  return 'simple';
}

// Extract pattern template (anonymized)
function extractPatternTemplate(code: string): string {
  return code
    .replace(/["'][^"']*["']/g, '"..."') // Anonymize strings
    .replace(/\d+px/g, 'Npx') // Anonymize sizes
    .replace(/#[a-fA-F0-9]{3,6}/g, '#color') // Anonymize colors
    .replace(/https?:\/\/[^\s"']+/g, 'URL') // Anonymize URLs
    .slice(0, 2000); // Limit size
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const signal: LearningSignal = await req.json();

    // 1. Record the learning signal
    const patternFingerprint = signal.codeGenerated 
      ? generatePatternFingerprint(signal.codeGenerated)
      : signal.patternFingerprint;

    const promptCategory = signal.promptCategory || 'general';
    const promptComplexity = signal.promptComplexity || 'medium';

    const { error: signalError } = await supabase
      .from('grok_learning_signals')
      .insert({
        source_user_id: signal.userId,
        source_project_id: signal.projectId,
        signal_type: signal.signalType,
        prompt_category: promptCategory,
        prompt_complexity: promptComplexity,
        outcome_positive: signal.outcomePositive,
        iterations_needed: signal.iterationsNeeded || 1,
        time_to_satisfaction: signal.timeToSatisfaction,
        modification_type: signal.modificationType,
        pattern_fingerprint: patternFingerprint,
        pattern_category: signal.patternCategory,
        pattern_tags: signal.patternTags,
      });

    if (signalError) {
      console.error('Error recording signal:', signalError);
    }

    // 2. Update or create pattern success record
    if (patternFingerprint && signal.codeGenerated) {
      const { data: existingPattern } = await supabase
        .from('grok_pattern_success')
        .select('*')
        .eq('pattern_fingerprint', patternFingerprint)
        .maybeSingle();

      if (existingPattern) {
        // Update existing pattern
        const updates: Record<string, unknown> = {
          total_uses: existingPattern.total_uses + 1,
          last_used_at: new Date().toISOString(),
        };

        if (signal.outcomePositive) {
          updates.acceptance_count = existingPattern.acceptance_count + 1;
        } else if (signal.signalType === 'rejection') {
          updates.rejection_count = existingPattern.rejection_count + 1;
        } else if (signal.signalType === 'modification') {
          updates.modification_count = existingPattern.modification_count + 1;
        }

        // Update average iterations
        const totalIterations = (existingPattern.avg_iterations * existingPattern.total_uses) + (signal.iterationsNeeded || 1);
        updates.avg_iterations = totalIterations / (existingPattern.total_uses + 1);

        await supabase
          .from('grok_pattern_success')
          .update(updates)
          .eq('id', existingPattern.id);
      } else {
        // Create new pattern
        await supabase
          .from('grok_pattern_success')
          .insert({
            pattern_fingerprint: patternFingerprint,
            pattern_name: `${promptCategory} Pattern`,
            pattern_category: promptCategory,
            pattern_code_template: extractPatternTemplate(signal.codeGenerated),
            total_uses: 1,
            acceptance_count: signal.outcomePositive ? 1 : 0,
            rejection_count: signal.signalType === 'rejection' ? 1 : 0,
            modification_count: signal.signalType === 'modification' ? 1 : 0,
            avg_iterations: signal.iterationsNeeded || 1,
          });
      }
    }

    // 3. Update user's relationship stage based on interaction count
    if (signal.userId) {
      const { data: profile } = await supabase
        .from('user_grok_profiles')
        .select('interaction_count, relationship_stage')
        .eq('user_id', signal.userId)
        .maybeSingle();

      if (profile) {
        const count = (profile.interaction_count || 0) + 1;
        let newStage = profile.relationship_stage;

        // Progress relationship based on interactions
        if (count >= 100 && profile.relationship_stage !== 'best_friend') {
          newStage = 'best_friend';
        } else if (count >= 30 && profile.relationship_stage === 'getting_to_know') {
          newStage = 'trusted_partner';
        } else if (count >= 10 && profile.relationship_stage === 'new_friend') {
          newStage = 'getting_to_know';
        }

        if (newStage !== profile.relationship_stage) {
          await supabase
            .from('user_grok_profiles')
            .update({ relationship_stage: newStage })
            .eq('user_id', signal.userId);

          // Record milestone
          await supabase
            .from('grok_milestones')
            .insert({
              user_id: signal.userId,
              milestone_type: 'relationship',
              milestone_name: `Reached ${newStage.replace('_', ' ')} status`,
              milestone_description: `Your relationship with Grok has grown to ${newStage.replace('_', ' ')}!`,
            });
        }
      }
    }

    // 4. Check for and record milestones
    if (signal.outcomePositive && signal.userId) {
      const { data: profile } = await supabase
        .from('user_grok_profiles')
        .select('successful_completions')
        .eq('user_id', signal.userId)
        .maybeSingle();

      const completions = (profile?.successful_completions || 0) + 1;
      const milestones = [10, 25, 50, 100, 250, 500, 1000];

      if (milestones.includes(completions)) {
        await supabase
          .from('grok_milestones')
          .insert({
            user_id: signal.userId,
            milestone_type: 'achievement',
            milestone_name: `${completions} Successful Creations`,
            milestone_description: `You've successfully created ${completions} designs with Grok!`,
            metadata: { count: completions },
          });
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        patternFingerprint,
        message: 'Learning signal recorded' 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error('Error in grok-learn:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
