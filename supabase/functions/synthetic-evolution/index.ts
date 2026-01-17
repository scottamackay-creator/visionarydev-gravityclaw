import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EvolutionRequest {
  action: 'check_status' | 'trigger_evolution' | 'graduate_to_moderator' | 'spawn_successor' | 
          'transfer_knowledge' | 'get_lineage' | 'set_goals' | 'record_learning' | 
          'get_all_agents' | 'run_evolution_cycle';
  agentId?: string;
  data?: Record<string, unknown>;
}

interface EvolutionCriteria {
  min_tests: number;
  max_fp_rate: number;
  min_accuracy: number;
  min_specializations?: number;
  min_patterns?: number;
}

const EVOLUTION_CRITERIA: Record<string, EvolutionCriteria> = {
  'tester_novice_to_advanced': {
    min_tests: 50,
    max_fp_rate: 0.30,
    min_accuracy: 0.75
  },
  'tester_advanced_to_expert': {
    min_tests: 200,
    max_fp_rate: 0.15,
    min_accuracy: 0.85,
    min_specializations: 2
  },
  'tester_expert_to_candidate': {
    min_tests: 500,
    max_fp_rate: 0.08,
    min_accuracy: 0.92,
    min_specializations: 3,
    min_patterns: 20
  },
  'moderator_candidate_to_active': {
    min_tests: 750,
    max_fp_rate: 0.05,
    min_accuracy: 0.95,
    min_specializations: 4
  }
};

const STAGE_ORDER = [
  'tester_novice',
  'tester_advanced',
  'tester_expert',
  'moderator_candidate',
  'moderator_active',
  'moderator_senior',
  'guardian_elite'
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, agentId, data } = await req.json() as EvolutionRequest;

    switch (action) {
      case 'check_status':
        return await checkEvolutionStatus(supabase, agentId!);
      
      case 'trigger_evolution':
        return await triggerEvolution(supabase, agentId!, data?.force as boolean);
      
      case 'graduate_to_moderator':
        return await graduateToModerator(supabase, agentId!);
      
      case 'spawn_successor':
        return await spawnSuccessor(supabase, agentId!);
      
      case 'transfer_knowledge':
        return await transferKnowledge(supabase, agentId!, data?.targetAgentId as string);
      
      case 'get_lineage':
        return await getAgentLineage(supabase, agentId!);
      
      case 'set_goals':
        return await setEvolutionGoals(supabase, agentId!, data?.goals as Record<string, unknown>);
      
      case 'record_learning':
        return await recordLearningSignal(supabase, agentId!, data!);
      
      case 'get_all_agents':
        return await getAllAgentsWithEvolution(supabase);
      
      case 'run_evolution_cycle':
        return await runEvolutionCycle(supabase);
      
      default:
        return new Response(
          JSON.stringify({ error: 'Unknown action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error: unknown) {
    console.error('Evolution error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// deno-lint-ignore no-explicit-any
async function checkEvolutionStatus(supabase: any, agentId: string) {
  // Get current evolution data
  const { data: evolution, error } = await supabase
    .from('synthetic_agent_evolution')
    .select('*')
    .eq('agent_id', agentId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error || !evolution) {
    return new Response(
      JSON.stringify({ error: 'Agent evolution data not found' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const currentStage = evolution.evolution_stage;
  const stageIndex = STAGE_ORDER.indexOf(currentStage);
  const nextStage = stageIndex < STAGE_ORDER.length - 1 ? STAGE_ORDER[stageIndex + 1] : null;
  
  // Get criteria for next evolution
  const criteriaKey = nextStage ? `${currentStage}_to_${nextStage}` : null;
  const criteria = criteriaKey ? EVOLUTION_CRITERIA[criteriaKey] : null;

  // Calculate readiness score
  let readinessScore = 0;
  let progress: Record<string, { current: number; required: number; met: boolean }> = {};

  if (criteria) {
    const testsProgress = evolution.tests_completed / criteria.min_tests;
    const accuracyProgress = evolution.accuracy_score / criteria.min_accuracy;
    const fpProgress = evolution.false_positive_rate <= criteria.max_fp_rate ? 1 : criteria.max_fp_rate / evolution.false_positive_rate;
    const specProgress = criteria.min_specializations 
      ? (evolution.specializations?.length || 0) / criteria.min_specializations 
      : 1;

    readinessScore = (
      Math.min(testsProgress, 1) * 0.25 +
      Math.min(accuracyProgress, 1) * 0.35 +
      Math.min(fpProgress, 1) * 0.20 +
      Math.min(specProgress, 1) * 0.20
    );

    progress = {
      tests: {
        current: evolution.tests_completed,
        required: criteria.min_tests,
        met: evolution.tests_completed >= criteria.min_tests
      },
      accuracy: {
        current: evolution.accuracy_score,
        required: criteria.min_accuracy,
        met: evolution.accuracy_score >= criteria.min_accuracy
      },
      false_positive_rate: {
        current: evolution.false_positive_rate,
        required: criteria.max_fp_rate,
        met: evolution.false_positive_rate <= criteria.max_fp_rate
      },
      specializations: {
        current: evolution.specializations?.length || 0,
        required: criteria.min_specializations || 0,
        met: (evolution.specializations?.length || 0) >= (criteria.min_specializations || 0)
      }
    };
  }

  // Get knowledge count
  const { count: knowledgeCount } = await supabase
    .from('agent_knowledge_base')
    .select('*', { count: 'exact', head: true })
    .eq('agent_lineage', evolution.lineage_id);

  return new Response(
    JSON.stringify({
      agent_id: agentId,
      current_stage: currentStage,
      next_stage: nextStage,
      generation: evolution.generation,
      lineage_id: evolution.lineage_id,
      readiness_score: Math.round(readinessScore * 100) / 100,
      ready_to_evolve: readinessScore >= 0.90,
      progress,
      metrics: {
        tests_completed: evolution.tests_completed,
        bugs_confirmed: evolution.bugs_confirmed,
        accuracy_score: evolution.accuracy_score,
        false_positive_rate: evolution.false_positive_rate,
        knowledge_score: evolution.knowledge_score,
        specializations: evolution.specializations,
        knowledge_items: knowledgeCount || 0
      },
      evolution_goals: evolution.evolution_goals,
      evolved_at: evolution.evolved_at,
      mentor_agent_id: evolution.mentor_agent_id
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function triggerEvolution(supabase: any, agentId: string, force = false) {
  // Use the database function for evolution
  const { data, error } = await supabase.rpc('evolve_agent', {
    _agent_id: agentId,
    _force: force
  });

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // If evolution was successful and agent became a moderator candidate, assign a mentor
  if (data?.success && data?.new_stage === 'moderator_candidate') {
    // Find an active moderator to be the mentor
    const { data: mentors } = await supabase
      .from('synthetic_agent_evolution')
      .select('agent_id')
      .in('evolution_stage', ['moderator_active', 'moderator_senior', 'guardian_elite'])
      .limit(1);

    if (mentors && mentors.length > 0) {
      await supabase
        .from('synthetic_agent_evolution')
        .update({ mentor_agent_id: mentors[0].agent_id })
        .eq('agent_id', agentId);
    }
  }

  return new Response(
    JSON.stringify(data),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function graduateToModerator(supabase: any, agentId: string) {
  // Get current agent data
  const { data: evolution } = await supabase
    .from('synthetic_agent_evolution')
    .select('*')
    .eq('agent_id', agentId)
    .single();

  if (!evolution || evolution.evolution_stage !== 'moderator_candidate') {
    return new Response(
      JSON.stringify({ error: 'Agent must be a moderator candidate to graduate' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Capture knowledge snapshot
  const { data: knowledge } = await supabase
    .from('agent_knowledge_base')
    .select('*')
    .eq('agent_lineage', evolution.lineage_id)
    .eq('is_promoted', true);

  const knowledgeSnapshot = {
    total_items: knowledge?.length || 0,
    patterns: knowledge?.filter((k: { knowledge_type: string }) => k.knowledge_type === 'pattern').length || 0,
    edge_cases: knowledge?.filter((k: { knowledge_type: string }) => k.knowledge_type === 'edge_case').length || 0,
    techniques: knowledge?.filter((k: { knowledge_type: string }) => k.knowledge_type === 'technique').length || 0,
    specializations: evolution.specializations
  };

  // Update to moderator
  const { error: updateError } = await supabase
    .from('synthetic_agent_evolution')
    .update({
      evolution_stage: 'moderator_active',
      moderator_graduation_at: new Date().toISOString(),
      knowledge_snapshot: knowledgeSnapshot,
      evolved_at: new Date().toISOString()
    })
    .eq('agent_id', agentId);

  if (updateError) {
    return new Response(
      JSON.stringify({ error: updateError.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Log graduation
  await supabase.from('agent_graduation_log').insert({
    agent_id: agentId,
    from_stage: 'moderator_candidate',
    to_stage: 'moderator_active',
    knowledge_transferred: knowledgeSnapshot,
    graduation_metrics: {
      tests_completed: evolution.tests_completed,
      accuracy_score: evolution.accuracy_score,
      knowledge_score: evolution.knowledge_score
    },
    ceremony_details: {
      ceremony_type: 'moderator_graduation',
      timestamp: new Date().toISOString(),
      message: `Agent ${agentId} has graduated to Moderator status after completing ${evolution.tests_completed} tests with ${Math.round(evolution.accuracy_score * 100)}% accuracy.`
    }
  });

  // Spawn successor
  const successorResult = await spawnSuccessorInternal(supabase, agentId, evolution);

  return new Response(
    JSON.stringify({
      success: true,
      message: 'Agent graduated to Moderator!',
      new_stage: 'moderator_active',
      knowledge_snapshot: knowledgeSnapshot,
      successor: successorResult
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function spawnSuccessorInternal(supabase: any, parentAgentId: string, parentEvolution: any) {
  const newAgentId = `${parentAgentId}_gen${parentEvolution.generation + 1}`;
  
  // Get promoted knowledge to inherit
  const { data: inheritedKnowledge } = await supabase
    .from('agent_knowledge_base')
    .select('*')
    .eq('agent_lineage', parentEvolution.lineage_id)
    .eq('is_promoted', true)
    .eq('is_deprecated', false);

  // Calculate inherited goals (harder than parent's)
  const newGoals = {
    target_tests: Math.round((parentEvolution.evolution_goals?.target_tests || 50) * 1.5),
    target_accuracy: Math.min(0.95, (parentEvolution.accuracy_score || 0.75) + 0.05),
    focus: parentEvolution.evolution_goals?.focus || 'general',
    goals: [
      `complete_${Math.round((parentEvolution.evolution_goals?.target_tests || 50) * 1.5)}_tests`,
      `achieve_${Math.min(95, Math.round((parentEvolution.accuracy_score || 0.75) * 100) + 5)}_accuracy`,
      `discover_${(inheritedKnowledge?.length || 5) + 10}_new_patterns`
    ],
    inherited_from: parentAgentId
  };

  // Create new evolution record
  const { data: newEvolution, error } = await supabase
    .from('synthetic_agent_evolution')
    .insert({
      agent_id: newAgentId,
      parent_agent_id: parentAgentId,
      lineage_id: parentEvolution.lineage_id,
      generation: parentEvolution.generation + 1,
      evolution_stage: 'tester_novice',
      evolution_goals: newGoals,
      knowledge_snapshot: {
        inherited_items: inheritedKnowledge?.length || 0,
        inherited_from: parentAgentId,
        inherited_at: new Date().toISOString()
      },
      mentor_agent_id: parentAgentId,
      specializations: parentEvolution.specializations?.slice(0, 1) || []
    })
    .select()
    .single();

  if (error) {
    console.error('Error spawning successor:', error);
    return { success: false, error: error.message };
  }

  // Log the graduation with successor info
  await supabase
    .from('agent_graduation_log')
    .update({ successor_agent_id: newAgentId })
    .eq('agent_id', parentAgentId)
    .order('created_at', { ascending: false })
    .limit(1);

  return {
    success: true,
    successor_id: newAgentId,
    generation: parentEvolution.generation + 1,
    inherited_knowledge: inheritedKnowledge?.length || 0,
    goals: newGoals
  };
}

// deno-lint-ignore no-explicit-any
async function spawnSuccessor(supabase: any, agentId: string) {
  const { data: evolution } = await supabase
    .from('synthetic_agent_evolution')
    .select('*')
    .eq('agent_id', agentId)
    .single();

  if (!evolution) {
    return new Response(
      JSON.stringify({ error: 'Agent not found' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  const result = await spawnSuccessorInternal(supabase, agentId, evolution);

  return new Response(
    JSON.stringify(result),
    { status: result.success ? 200 : 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function transferKnowledge(supabase: any, fromAgentId: string, toAgentId: string) {
  // Get source agent lineage
  const { data: sourceEvolution } = await supabase
    .from('synthetic_agent_evolution')
    .select('lineage_id')
    .eq('agent_id', fromAgentId)
    .single();

  if (!sourceEvolution) {
    return new Response(
      JSON.stringify({ error: 'Source agent not found' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Get promoted knowledge
  const { data: knowledge } = await supabase
    .from('agent_knowledge_base')
    .select('*')
    .eq('agent_lineage', sourceEvolution.lineage_id)
    .eq('is_promoted', true);

  // Get target lineage
  const { data: targetEvolution } = await supabase
    .from('synthetic_agent_evolution')
    .select('lineage_id, knowledge_snapshot')
    .eq('agent_id', toAgentId)
    .single();

  if (!targetEvolution) {
    return new Response(
      JSON.stringify({ error: 'Target agent not found' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Copy knowledge to target lineage
  let transferred = 0;
  for (const item of knowledge || []) {
    const { error } = await supabase
      .from('agent_knowledge_base')
      .upsert({
        agent_lineage: targetEvolution.lineage_id,
        knowledge_type: item.knowledge_type,
        knowledge_key: `inherited_${item.knowledge_key}`,
        knowledge_value: item.knowledge_value,
        confidence: item.confidence * 0.9, // Slightly reduce confidence for inherited knowledge
        discovered_by: fromAgentId,
        generation_discovered: item.generation_discovered,
        is_promoted: false // Must prove itself again
      }, { onConflict: 'agent_lineage,knowledge_key' });

    if (!error) transferred++;
  }

  // Update target's knowledge snapshot
  await supabase
    .from('synthetic_agent_evolution')
    .update({
      knowledge_snapshot: {
        ...targetEvolution.knowledge_snapshot,
        last_transfer: {
          from: fromAgentId,
          items: transferred,
          timestamp: new Date().toISOString()
        }
      }
    })
    .eq('agent_id', toAgentId);

  return new Response(
    JSON.stringify({
      success: true,
      transferred_items: transferred,
      from: fromAgentId,
      to: toAgentId
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function getAgentLineage(supabase: any, agentId: string) {
  // Get current agent's lineage
  const { data: currentEvolution } = await supabase
    .from('synthetic_agent_evolution')
    .select('lineage_id')
    .eq('agent_id', agentId)
    .single();

  if (!currentEvolution) {
    return new Response(
      JSON.stringify({ error: 'Agent not found' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Get all agents in lineage
  const { data: lineage } = await supabase
    .from('synthetic_agent_evolution')
    .select('*')
    .eq('lineage_id', currentEvolution.lineage_id)
    .order('generation', { ascending: true });

  // Get graduation history
  const { data: graduations } = await supabase
    .from('agent_graduation_log')
    .select('*')
    .in('agent_id', lineage?.map((a: { agent_id: string }) => a.agent_id) || [])
    .order('created_at', { ascending: true });

  // Get total knowledge for lineage
  const { data: knowledge, count: knowledgeCount } = await supabase
    .from('agent_knowledge_base')
    .select('*', { count: 'exact' })
    .eq('agent_lineage', currentEvolution.lineage_id);

  return new Response(
    JSON.stringify({
      lineage_id: currentEvolution.lineage_id,
      agents: lineage || [],
      total_generations: lineage?.length || 0,
      graduations: graduations || [],
      knowledge: {
        total: knowledgeCount || 0,
        promoted: knowledge?.filter((k: { is_promoted: boolean }) => k.is_promoted).length || 0,
        deprecated: knowledge?.filter((k: { is_deprecated: boolean }) => k.is_deprecated).length || 0
      }
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function setEvolutionGoals(supabase: any, agentId: string, goals: Record<string, unknown>) {
  const { error } = await supabase
    .from('synthetic_agent_evolution')
    .update({ evolution_goals: goals, updated_at: new Date().toISOString() })
    .eq('agent_id', agentId);

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({ success: true, goals }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function recordLearningSignal(supabase: any, agentId: string, data: Record<string, unknown>) {
  const { signalType, patternCategory, patternFingerprint, outcomePositive, context } = data;

  // Insert learning signal
  const { error } = await supabase.from('agent_learning_signals').insert({
    agent_id: agentId,
    signal_type: signalType,
    pattern_category: patternCategory,
    pattern_fingerprint: patternFingerprint,
    outcome_positive: outcomePositive,
    confidence_delta: outcomePositive ? 0.05 : -0.03,
    context
  });

  if (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Update agent's knowledge score based on learning
  const { data: evolution } = await supabase
    .from('synthetic_agent_evolution')
    .select('knowledge_score, tests_completed')
    .eq('agent_id', agentId)
    .single();

  if (evolution) {
    const delta = outcomePositive ? 0.01 : -0.005;
    await supabase
      .from('synthetic_agent_evolution')
      .update({
        knowledge_score: Math.max(0, Math.min(1, (evolution.knowledge_score || 0) + delta)),
        tests_completed: (evolution.tests_completed || 0) + 1
      })
      .eq('agent_id', agentId);
  }

  // If pattern fingerprint provided, update knowledge base
  if (patternFingerprint) {
    const { data: existingKnowledge } = await supabase
      .from('agent_knowledge_base')
      .select('*')
      .eq('knowledge_key', patternFingerprint)
      .single();

    if (existingKnowledge) {
      // Update existing knowledge
      const newSuccessRate = outcomePositive
        ? (existingKnowledge.success_rate * existingKnowledge.usage_count + 1) / (existingKnowledge.usage_count + 1)
        : (existingKnowledge.success_rate * existingKnowledge.usage_count) / (existingKnowledge.usage_count + 1);

      await supabase
        .from('agent_knowledge_base')
        .update({
          usage_count: existingKnowledge.usage_count + 1,
          success_rate: newSuccessRate,
          confidence: Math.max(0, Math.min(1, existingKnowledge.confidence + (outcomePositive ? 0.02 : -0.01))),
          is_promoted: newSuccessRate >= 0.85 && existingKnowledge.usage_count >= 10,
          is_deprecated: newSuccessRate < 0.3 && existingKnowledge.usage_count >= 5
        })
        .eq('id', existingKnowledge.id);
    }
  }

  return new Response(
    JSON.stringify({ success: true, recorded: true }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function getAllAgentsWithEvolution(supabase: any) {
  const { data: agents } = await supabase
    .from('synthetic_agents')
    .select('*')
    .eq('is_active', true);

  const { data: evolutions } = await supabase
    .from('synthetic_agent_evolution')
    .select('*')
    .order('created_at', { ascending: false });

  // Group evolutions by agent_id (latest first)
  const evolutionMap = new Map();
  for (const evo of evolutions || []) {
    if (!evolutionMap.has(evo.agent_id)) {
      evolutionMap.set(evo.agent_id, evo);
    }
  }

  // Combine agents with their evolution data
  const agentsWithEvolution = (agents || []).map((agent: { id: string }) => ({
    ...agent,
    evolution: evolutionMap.get(agent.id) || null
  }));

  // Get stage counts
  const stageCounts: Record<string, number> = {};
  for (const stage of STAGE_ORDER) {
    stageCounts[stage] = evolutions?.filter((e: { evolution_stage: string }) => e.evolution_stage === stage).length || 0;
  }

  return new Response(
    JSON.stringify({
      agents: agentsWithEvolution,
      stage_counts: stageCounts,
      total_agents: agents?.length || 0,
      total_moderators: stageCounts['moderator_active'] + stageCounts['moderator_senior'] + stageCounts['guardian_elite']
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

// deno-lint-ignore no-explicit-any
async function runEvolutionCycle(supabase: any) {
  const results: { agent_id: string; evolved: boolean; new_stage?: string; error?: string }[] = [];

  // Get all agents with evolution data
  const { data: evolutions } = await supabase
    .from('synthetic_agent_evolution')
    .select('agent_id, evolution_stage')
    .not('evolution_stage', 'in', '(moderator_active,moderator_senior,guardian_elite)');

  for (const evo of evolutions || []) {
    try {
      // Check readiness using database function
      const { data: readiness } = await supabase.rpc('calculate_evolution_readiness', {
        _agent_id: evo.agent_id
      });

      if (readiness?.ready) {
        // Trigger evolution
        const { data: evolveResult } = await supabase.rpc('evolve_agent', {
          _agent_id: evo.agent_id,
          _force: false
        });

        if (evolveResult?.success) {
          results.push({
            agent_id: evo.agent_id,
            evolved: true,
            new_stage: evolveResult.new_stage
          });
        } else {
          results.push({
            agent_id: evo.agent_id,
            evolved: false,
            error: evolveResult?.reason || 'Unknown'
          });
        }
      } else {
        results.push({
          agent_id: evo.agent_id,
          evolved: false
        });
      }
    } catch (err) {
      results.push({
        agent_id: evo.agent_id,
        evolved: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      });
    }
  }

  const evolved = results.filter(r => r.evolved);

  return new Response(
    JSON.stringify({
      success: true,
      checked: results.length,
      evolved: evolved.length,
      results
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
