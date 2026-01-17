import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface AgentEvolution {
  agent_id: string;
  parent_agent_id: string | null;
  lineage_id: string;
  generation: number;
  evolution_stage: string;
  knowledge_snapshot: Record<string, unknown>;
  evolution_goals: Record<string, unknown>;
  tests_completed: number;
  bugs_confirmed: number;
  false_positive_rate: number;
  accuracy_score: number;
  knowledge_score: number;
  specializations: string[];
  mentor_agent_id: string | null;
  evolved_at: string;
  moderator_graduation_at: string | null;
}

export interface EvolutionStatus {
  agent_id: string;
  current_stage: string;
  next_stage: string | null;
  generation: number;
  lineage_id: string;
  readiness_score: number;
  ready_to_evolve: boolean;
  progress: Record<string, { current: number; required: number; met: boolean }>;
  metrics: {
    tests_completed: number;
    bugs_confirmed: number;
    accuracy_score: number;
    false_positive_rate: number;
    knowledge_score: number;
    specializations: string[];
    knowledge_items: number;
  };
  evolution_goals: Record<string, unknown>;
}

export interface AgentLineage {
  lineage_id: string;
  agents: AgentEvolution[];
  total_generations: number;
  graduations: {
    agent_id: string;
    from_stage: string;
    to_stage: string;
    created_at: string;
  }[];
  knowledge: {
    total: number;
    promoted: number;
    deprecated: number;
  };
}

export interface AgentWithEvolution {
  id: string;
  name: string;
  persona: string;
  avatar_emoji: string;
  is_active: boolean;
  evolution: AgentEvolution | null;
}

export const STAGE_LABELS: Record<string, { label: string; color: string; icon: string }> = {
  tester_novice: { label: "Novice Tester", color: "bg-gray-500", icon: "🌱" },
  tester_advanced: { label: "Advanced Tester", color: "bg-blue-500", icon: "📈" },
  tester_expert: { label: "Expert Tester", color: "bg-purple-500", icon: "⭐" },
  moderator_candidate: { label: "Moderator Candidate", color: "bg-amber-500", icon: "🎯" },
  moderator_active: { label: "Active Moderator", color: "bg-green-500", icon: "🛡️" },
  moderator_senior: { label: "Senior Moderator", color: "bg-indigo-500", icon: "👑" },
  guardian_elite: { label: "Guardian Elite", color: "bg-gradient-to-r from-yellow-400 to-amber-600", icon: "🏆" },
};

export function useAgentEvolution() {
  const [loading, setLoading] = useState(false);
  const [agents, setAgents] = useState<AgentWithEvolution[]>([]);
  const [stageCounts, setStageCounts] = useState<Record<string, number>>({});

  const fetchAllAgents = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("synthetic-evolution", {
        body: { action: "get_all_agents" },
      });

      if (error) throw error;

      setAgents(data.agents || []);
      setStageCounts(data.stage_counts || {});
      return data;
    } catch (error) {
      console.error("Error fetching agents:", error);
      toast.error("Failed to fetch agents");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const checkEvolutionStatus = useCallback(async (agentId: string): Promise<EvolutionStatus | null> => {
    try {
      const { data, error } = await supabase.functions.invoke("synthetic-evolution", {
        body: { action: "check_status", agentId },
      });

      if (error) throw error;
      return data as EvolutionStatus;
    } catch (error) {
      console.error("Error checking evolution status:", error);
      toast.error("Failed to check evolution status");
      return null;
    }
  }, []);

  const triggerEvolution = useCallback(async (agentId: string, force = false) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("synthetic-evolution", {
        body: { action: "trigger_evolution", agentId, data: { force } },
      });

      if (error) throw error;

      if (data.success) {
        toast.success(`Agent evolved to ${STAGE_LABELS[data.new_stage]?.label || data.new_stage}!`);
        await fetchAllAgents();
      } else {
        toast.error(data.reason || "Evolution failed");
      }

      return data;
    } catch (error) {
      console.error("Error triggering evolution:", error);
      toast.error("Failed to trigger evolution");
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchAllAgents]);

  const graduateToModerator = useCallback(async (agentId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("synthetic-evolution", {
        body: { action: "graduate_to_moderator", agentId },
      });

      if (error) throw error;

      if (data.success) {
        toast.success("🎓 Agent graduated to Moderator!", {
          description: `Successor spawned: Gen ${data.successor?.generation}`,
        });
        await fetchAllAgents();
      } else {
        toast.error(data.error || "Graduation failed");
      }

      return data;
    } catch (error) {
      console.error("Error graduating agent:", error);
      toast.error("Failed to graduate agent");
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchAllAgents]);

  const spawnSuccessor = useCallback(async (agentId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("synthetic-evolution", {
        body: { action: "spawn_successor", agentId },
      });

      if (error) throw error;

      if (data.success) {
        toast.success("Successor spawned!", {
          description: `New agent: ${data.successor_id} (Gen ${data.generation})`,
        });
        await fetchAllAgents();
      }

      return data;
    } catch (error) {
      console.error("Error spawning successor:", error);
      toast.error("Failed to spawn successor");
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchAllAgents]);

  const getLineage = useCallback(async (agentId: string): Promise<AgentLineage | null> => {
    try {
      const { data, error } = await supabase.functions.invoke("synthetic-evolution", {
        body: { action: "get_lineage", agentId },
      });

      if (error) throw error;
      return data as AgentLineage;
    } catch (error) {
      console.error("Error fetching lineage:", error);
      toast.error("Failed to fetch lineage");
      return null;
    }
  }, []);

  const transferKnowledge = useCallback(async (fromAgentId: string, toAgentId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("synthetic-evolution", {
        body: { 
          action: "transfer_knowledge", 
          agentId: fromAgentId, 
          data: { targetAgentId: toAgentId } 
        },
      });

      if (error) throw error;

      if (data.success) {
        toast.success(`Transferred ${data.transferred_items} knowledge items`);
      }

      return data;
    } catch (error) {
      console.error("Error transferring knowledge:", error);
      toast.error("Failed to transfer knowledge");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const setEvolutionGoals = useCallback(async (agentId: string, goals: Record<string, unknown>) => {
    try {
      const { data, error } = await supabase.functions.invoke("synthetic-evolution", {
        body: { action: "set_goals", agentId, data: { goals } },
      });

      if (error) throw error;

      if (data.success) {
        toast.success("Evolution goals updated");
        await fetchAllAgents();
      }

      return data;
    } catch (error) {
      console.error("Error setting goals:", error);
      toast.error("Failed to set goals");
      return null;
    }
  }, [fetchAllAgents]);

  const recordLearning = useCallback(async (
    agentId: string, 
    signalType: string, 
    outcomePositive: boolean,
    patternCategory?: string,
    patternFingerprint?: string,
    context?: Record<string, unknown>
  ) => {
    try {
      const { data, error } = await supabase.functions.invoke("synthetic-evolution", {
        body: { 
          action: "record_learning", 
          agentId, 
          data: { signalType, outcomePositive, patternCategory, patternFingerprint, context } 
        },
      });

      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error recording learning:", error);
      return null;
    }
  }, []);

  const runEvolutionCycle = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("synthetic-evolution", {
        body: { action: "run_evolution_cycle" },
      });

      if (error) throw error;

      toast.success(`Evolution cycle complete`, {
        description: `${data.evolved} of ${data.checked} agents evolved`,
      });

      await fetchAllAgents();
      return data;
    } catch (error) {
      console.error("Error running evolution cycle:", error);
      toast.error("Failed to run evolution cycle");
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchAllAgents]);

  return {
    loading,
    agents,
    stageCounts,
    fetchAllAgents,
    checkEvolutionStatus,
    triggerEvolution,
    graduateToModerator,
    spawnSuccessor,
    getLineage,
    transferKnowledge,
    setEvolutionGoals,
    recordLearning,
    runEvolutionCycle,
  };
}
