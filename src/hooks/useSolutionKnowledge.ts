import { useCallback, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Solution {
  id: string;
  problem_category: string;
  problem_description: string;
  solution_code: string | null;
  solution_explanation: string;
  affected_files: string[] | null;
  success_count: number;
  failure_count: number;
  relevance_score: number;
}

export interface SolutionAttempt {
  id: string;
  solution_id: string;
  worked: boolean | null;
  feedback: string | null;
  attempted_at: string;
}

interface UseSolutionKnowledgeOptions {
  projectId?: string;
}

export function useSolutionKnowledge(options: UseSolutionKnowledgeOptions = {}) {
  const [isSearching, setIsSearching] = useState(false);
  const [pendingAttempt, setPendingAttempt] = useState<SolutionAttempt | null>(null);

  /**
   * Search for solutions matching a problem description
   */
  const searchSolutions = useCallback(async (
    query: string, 
    category?: string,
    limit = 3
  ): Promise<Solution[]> => {
    if (!query.trim()) return [];
    
    setIsSearching(true);
    try {
      const { data, error } = await supabase.rpc("search_solutions", {
        search_query: query,
        category_filter: category || null,
        result_limit: limit,
      });

      if (error) {
        console.error("Solution search error:", error);
        return [];
      }

      return (data || []) as Solution[];
    } catch (error) {
      console.error("Solution search failed:", error);
      return [];
    } finally {
      setIsSearching(false);
    }
  }, []);

  /**
   * Record that a solution was attempted
   */
  const recordAttempt = useCallback(async (solutionId: string): Promise<string | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from("solution_attempts")
        .insert({
          solution_id: solutionId,
          user_id: user.id,
          project_id: options.projectId || null,
        })
        .select("id, solution_id, worked, feedback, attempted_at")
        .single();

      if (error) {
        console.error("Failed to record attempt:", error);
        return null;
      }

      setPendingAttempt(data as SolutionAttempt);
      return data.id;
    } catch (error) {
      console.error("Record attempt failed:", error);
      return null;
    }
  }, [options.projectId]);

  /**
   * Record the outcome of a solution attempt
   */
  const recordOutcome = useCallback(async (
    attemptId: string,
    worked: boolean,
    feedback?: string
  ): Promise<boolean> => {
    try {
      const { error } = await supabase.rpc("record_solution_outcome", {
        p_attempt_id: attemptId,
        p_worked: worked,
        p_feedback: feedback || null,
      });

      if (error) {
        console.error("Failed to record outcome:", error);
        return false;
      }

      setPendingAttempt(null);
      return true;
    } catch (error) {
      console.error("Record outcome failed:", error);
      return false;
    }
  }, []);

  /**
   * Get success rate for a solution
   */
  const getSuccessRate = useCallback((solution: Solution): number => {
    const total = solution.success_count + solution.failure_count;
    if (total === 0) return 0;
    return Math.round((solution.success_count / total) * 100);
  }, []);

  /**
   * Clear pending attempt (e.g., user dismissed feedback dialog)
   */
  const clearPendingAttempt = useCallback(() => {
    setPendingAttempt(null);
  }, []);

  return {
    searchSolutions,
    recordAttempt,
    recordOutcome,
    getSuccessRate,
    clearPendingAttempt,
    isSearching,
    pendingAttempt,
  };
}
