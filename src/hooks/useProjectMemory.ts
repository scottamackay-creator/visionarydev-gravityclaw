import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Json } from "@/integrations/supabase/types";

export interface KeyDecision {
  decision: string;
  reason: string;
  timestamp: string;
}

export interface Milestone {
  name: string;
  completed_at: string;
  description: string;
}

export interface GrokProjectMemory {
  id: string;
  project_id: string;
  project_vision: string | null;
  current_phase: string;
  key_decisions: KeyDecision[];
  established_styles: Record<string, unknown>;
  component_inventory: string[];
  rejected_approaches: string[];
  feedback_patterns: Record<string, unknown>;
  communication_notes: string | null;
  milestones: Milestone[];
  next_steps: string[];
  blockers: string[];
  conversation_summary: string | null;
  last_summarized_at: string | null;
  total_message_count: number;
  created_at: string;
  updated_at: string;
}

export type MemoryEntryType = 
  | 'observation' 
  | 'decision' 
  | 'user_feedback' 
  | 'milestone' 
  | 'issue' 
  | 'idea' 
  | 'design_choice' 
  | 'rejection';

export interface MemoryEntry {
  id: string;
  project_id: string;
  entry_type: MemoryEntryType;
  content: string;
  importance: number;
  metadata: Record<string, unknown>;
  created_at: string;
}

interface UseProjectMemoryOptions {
  projectId?: string;
  autoLoad?: boolean;
}

export function useProjectMemory(options: UseProjectMemoryOptions = {}) {
  const { projectId, autoLoad = true } = options;
  const { user } = useAuth();
  
  const [memory, setMemory] = useState<GrokProjectMemory | null>(null);
  const [entries, setEntries] = useState<MemoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Load project memory
  const loadMemory = useCallback(async (pid: string) => {
    if (!user) return null;
    
    setLoading(true);
    setError(null);
    
    try {
      // Try to get existing memory
      const { data: existingMemory, error: memoryError } = await supabase
        .from("grok_project_memory")
        .select("*")
        .eq("project_id", pid)
        .maybeSingle();

      if (memoryError && memoryError.code !== 'PGRST116') {
        throw memoryError;
      }

      if (existingMemory) {
        const keyDecisions = Array.isArray(existingMemory.key_decisions) 
          ? (existingMemory.key_decisions as unknown as KeyDecision[])
          : [];
        const milestones = Array.isArray(existingMemory.milestones)
          ? (existingMemory.milestones as unknown as Milestone[])
          : [];
        const componentInventory = Array.isArray(existingMemory.component_inventory)
          ? (existingMemory.component_inventory as unknown as string[])
          : [];
        const rejectedApproaches = Array.isArray(existingMemory.rejected_approaches)
          ? (existingMemory.rejected_approaches as unknown as string[])
          : [];

        const formattedMemory: GrokProjectMemory = {
          id: existingMemory.id,
          project_id: existingMemory.project_id,
          project_vision: existingMemory.project_vision,
          current_phase: existingMemory.current_phase || 'initial',
          key_decisions: keyDecisions,
          established_styles: (existingMemory.established_styles as Record<string, unknown>) || {},
          component_inventory: componentInventory,
          rejected_approaches: rejectedApproaches,
          feedback_patterns: (existingMemory.feedback_patterns as Record<string, unknown>) || {},
          communication_notes: existingMemory.communication_notes,
          milestones: milestones,
          next_steps: existingMemory.next_steps || [],
          blockers: existingMemory.blockers || [],
          conversation_summary: existingMemory.conversation_summary,
          last_summarized_at: existingMemory.last_summarized_at,
          total_message_count: existingMemory.total_message_count || 0,
          created_at: existingMemory.created_at || new Date().toISOString(),
          updated_at: existingMemory.updated_at || new Date().toISOString(),
        };
        setMemory(formattedMemory);
      } else {
        // Create new memory for this project
        const { data: newMemory, error: createError } = await supabase
          .from("grok_project_memory")
          .insert({
            project_id: pid,
            user_id: user.id,
            current_phase: 'initial',
          })
          .select()
          .single();

        if (createError) throw createError;

        const formattedMemory: GrokProjectMemory = {
          id: newMemory.id,
          project_id: newMemory.project_id,
          project_vision: null,
          current_phase: 'initial',
          key_decisions: [],
          established_styles: {},
          component_inventory: [],
          rejected_approaches: [],
          feedback_patterns: {},
          communication_notes: null,
          milestones: [],
          next_steps: [],
          blockers: [],
          conversation_summary: null,
          last_summarized_at: null,
          total_message_count: 0,
          created_at: newMemory.created_at,
          updated_at: newMemory.updated_at,
        };
        setMemory(formattedMemory);
      }

      // Load recent memory entries
      const { data: recentEntries, error: entriesError } = await supabase
        .from("grok_memory_entries")
        .select("*")
        .eq("project_id", pid)
        .order("created_at", { ascending: false })
        .limit(50);

      if (entriesError) throw entriesError;

      setEntries((recentEntries || []).map(e => ({
        id: e.id,
        project_id: e.project_id,
        entry_type: e.entry_type as MemoryEntryType,
        content: e.content,
        importance: e.importance || 5,
        metadata: (e.metadata as Record<string, unknown>) || {},
        created_at: e.created_at,
      })));

      return memory;
    } catch (err) {
      console.error("Failed to load project memory:", err);
      setError(err as Error);
      return null;
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Add a memory entry
  const addEntry = useCallback(async (
    entryType: MemoryEntryType,
    content: string,
    importance: number = 5,
    metadata: Record<string, unknown> = {}
  ) => {
    if (!projectId || !user) return null;

    try {
      const { data, error } = await supabase
        .from("grok_memory_entries")
        .insert({
          project_id: projectId,
          user_id: user.id,
          entry_type: entryType,
          content,
          importance,
          metadata: metadata as Json,
        })
        .select()
        .single();

      if (error) throw error;

      const newEntry: MemoryEntry = {
        id: data.id,
        project_id: data.project_id,
        entry_type: data.entry_type as MemoryEntryType,
        content: data.content,
        importance: data.importance || 5,
        metadata: (data.metadata as Record<string, unknown>) || {},
        created_at: data.created_at,
      };

      setEntries(prev => [newEntry, ...prev]);
      return newEntry;
    } catch (err) {
      console.error("Failed to add memory entry:", err);
      return null;
    }
  }, [projectId, user]);

  // Update project vision
  const updateVision = useCallback(async (vision: string) => {
    if (!projectId || !memory) return false;

    try {
      const { error } = await supabase
        .from("grok_project_memory")
        .update({ 
          project_vision: vision,
          updated_at: new Date().toISOString(),
        })
        .eq("id", memory.id);

      if (error) throw error;

      setMemory(prev => prev ? { ...prev, project_vision: vision } : null);
      return true;
    } catch (err) {
      console.error("Failed to update vision:", err);
      return false;
    }
  }, [projectId, memory]);

  // Update current phase
  const updatePhase = useCallback(async (phase: string) => {
    if (!projectId || !memory) return false;

    try {
      const { error } = await supabase
        .from("grok_project_memory")
        .update({ 
          current_phase: phase,
          updated_at: new Date().toISOString(),
        })
        .eq("id", memory.id);

      if (error) throw error;

      setMemory(prev => prev ? { ...prev, current_phase: phase } : null);
      
      // Also add a milestone entry
      await addEntry('milestone', `Phase changed to: ${phase}`, 7);
      
      return true;
    } catch (err) {
      console.error("Failed to update phase:", err);
      return false;
    }
  }, [projectId, memory, addEntry]);

  // Add a key decision
  const addDecision = useCallback(async (decision: string, reason: string) => {
    if (!projectId || !memory) return false;

    const newDecision: KeyDecision = {
      decision,
      reason,
      timestamp: new Date().toISOString(),
    };

    const updatedDecisions = [...memory.key_decisions, newDecision];

    try {
      const { error } = await supabase
        .from("grok_project_memory")
        .update({ 
          key_decisions: updatedDecisions as unknown as Json,
          updated_at: new Date().toISOString(),
        })
        .eq("id", memory.id);

      if (error) throw error;

      setMemory(prev => prev ? { ...prev, key_decisions: updatedDecisions } : null);
      
      // Also add as a memory entry
      await addEntry('decision', `${decision}: ${reason}`, 8);
      
      return true;
    } catch (err) {
      console.error("Failed to add decision:", err);
      return false;
    }
  }, [projectId, memory, addEntry]);

  // Record a rejection (something user didn't like)
  const addRejection = useCallback(async (approach: string) => {
    if (!projectId || !memory) return false;

    const updatedRejections = [...memory.rejected_approaches, approach];

    try {
      const { error } = await supabase
        .from("grok_project_memory")
        .update({ 
          rejected_approaches: updatedRejections,
          updated_at: new Date().toISOString(),
        })
        .eq("id", memory.id);

      if (error) throw error;

      setMemory(prev => prev ? { ...prev, rejected_approaches: updatedRejections } : null);
      
      // Also add as a memory entry
      await addEntry('rejection', approach, 9);
      
      return true;
    } catch (err) {
      console.error("Failed to add rejection:", err);
      return false;
    }
  }, [projectId, memory, addEntry]);

  // Update established styles
  const updateStyles = useCallback(async (styles: Record<string, unknown>) => {
    if (!projectId || !memory) return false;

    const mergedStyles = { ...memory.established_styles, ...styles };

    try {
      const { error } = await supabase
        .from("grok_project_memory")
        .update({ 
          established_styles: mergedStyles as unknown as Json,
          updated_at: new Date().toISOString(),
        })
        .eq("id", memory.id);

      if (error) throw error;

      setMemory(prev => prev ? { ...prev, established_styles: mergedStyles } : null);
      
      // Add design choice entry
      const styleNames = Object.keys(styles).join(', ');
      await addEntry('design_choice', `Updated styles: ${styleNames}`, 6);
      
      return true;
    } catch (err) {
      console.error("Failed to update styles:", err);
      return false;
    }
  }, [projectId, memory, addEntry]);

  // Update next steps
  const updateNextSteps = useCallback(async (steps: string[]) => {
    if (!projectId || !memory) return false;

    try {
      const { error } = await supabase
        .from("grok_project_memory")
        .update({ 
          next_steps: steps,
          updated_at: new Date().toISOString(),
        })
        .eq("id", memory.id);

      if (error) throw error;

      setMemory(prev => prev ? { ...prev, next_steps: steps } : null);
      return true;
    } catch (err) {
      console.error("Failed to update next steps:", err);
      return false;
    }
  }, [projectId, memory]);

  // Update conversation summary
  const updateSummary = useCallback(async (summary: string, messageCount: number) => {
    if (!projectId || !memory) return false;

    try {
      const { error } = await supabase
        .from("grok_project_memory")
        .update({ 
          conversation_summary: summary,
          last_summarized_at: new Date().toISOString(),
          total_message_count: messageCount,
          updated_at: new Date().toISOString(),
        })
        .eq("id", memory.id);

      if (error) throw error;

      setMemory(prev => prev ? { 
        ...prev, 
        conversation_summary: summary,
        last_summarized_at: new Date().toISOString(),
        total_message_count: messageCount,
      } : null);
      return true;
    } catch (err) {
      console.error("Failed to update summary:", err);
      return false;
    }
  }, [projectId, memory]);

  // Increment message count
  const incrementMessageCount = useCallback(async () => {
    if (!projectId || !memory) return;

    const newCount = memory.total_message_count + 1;

    try {
      await supabase
        .from("grok_project_memory")
        .update({ 
          total_message_count: newCount,
          updated_at: new Date().toISOString(),
        })
        .eq("id", memory.id);

      setMemory(prev => prev ? { ...prev, total_message_count: newCount } : null);
    } catch (err) {
      console.error("Failed to increment message count:", err);
    }
  }, [projectId, memory]);

  // Get memory context for AI prompt
  const getMemoryContext = useCallback(() => {
    if (!memory) return "";

    const recentEntries = entries
      .filter(e => e.importance >= 6)
      .slice(0, 10);

    let context = `
═══════════════════════════════════════════════════════════════════════════════
PROJECT MEMORY CONTEXT
═══════════════════════════════════════════════════════════════════════════════

`;

    if (memory.project_vision) {
      context += `VISION: ${memory.project_vision}\n`;
    }

    context += `PHASE: ${memory.current_phase}\n`;

    if (Object.keys(memory.established_styles).length > 0) {
      context += `\nESTABLISHED DESIGN:\n${JSON.stringify(memory.established_styles, null, 2)}\n`;
    }

    if (memory.key_decisions.length > 0) {
      context += `\nKEY DECISIONS MADE:\n`;
      memory.key_decisions.slice(-10).forEach(d => {
        context += `- ${d.decision}: ${d.reason}\n`;
      });
    }

    if (memory.rejected_approaches.length > 0) {
      context += `\nWHAT THE USER DIDN'T LIKE (AVOID THESE):\n`;
      memory.rejected_approaches.forEach(r => {
        context += `- ${r}\n`;
      });
    }

    if (memory.conversation_summary) {
      context += `\nCONVERSATION SUMMARY:\n${memory.conversation_summary}\n`;
    }

    if (recentEntries.length > 0) {
      context += `\nRECENT IMPORTANT NOTES:\n`;
      recentEntries.forEach(e => {
        context += `[${e.entry_type.toUpperCase()}] ${e.content}\n`;
      });
    }

    if (memory.next_steps.length > 0) {
      context += `\nSUGGESTED NEXT STEPS:\n`;
      memory.next_steps.forEach((step, i) => {
        context += `${i + 1}. ${step}\n`;
      });
    }

    context += `
Use this memory to:
- Never repeat rejected approaches
- Stay consistent with established design
- Continue from where you left off
- Proactively suggest next steps from the list above
`;

    return context;
  }, [memory, entries]);

  // Auto-load when projectId changes
  useEffect(() => {
    if (projectId && autoLoad) {
      loadMemory(projectId);
    }
  }, [projectId, autoLoad, loadMemory]);

  return {
    memory,
    entries,
    loading,
    error,
    
    // Actions
    loadMemory,
    addEntry,
    updateVision,
    updatePhase,
    addDecision,
    addRejection,
    updateStyles,
    updateNextSteps,
    updateSummary,
    incrementMessageCount,
    
    // Context generation
    getMemoryContext,
  };
}
