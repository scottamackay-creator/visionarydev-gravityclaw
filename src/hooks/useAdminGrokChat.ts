import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useGrokChat, ChatMessage, ChatSession } from "./useGrokChat";
import type { SkillMode } from "@/components/chat/SkillModeSelector";

export interface SearchResult {
  sessionId: string;
  sessionTitle: string;
  messageId: string;
  content: string;
  role: string;
  createdAt: Date;
  relevance: number;
}

export interface SessionStats {
  totalSessions: number;
  totalMessages: number;
  pinnedCount: number;
  tagCounts: Record<string, number>;
}

export interface AdminChatSession extends ChatSession {
  tags: string[];
  isPinned: boolean;
  isAdminSession: boolean;
}

export function useAdminGrokChat(options: { onError?: (error: Error) => void } = {}) {
  const grokChat = useGrokChat(options);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [pinnedSessions, setPinnedSessions] = useState<AdminChatSession[]>([]);
  const [sessionStats, setSessionStats] = useState<SessionStats | null>(null);

  // Search chat history using full-text search
  const searchHistory = useCallback(async (query: string, limit = 50): Promise<SearchResult[]> => {
    if (!query.trim()) {
      setSearchResults([]);
      return [];
    }

    setIsSearching(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase.rpc("search_chat_history", {
        p_user_id: user.id,
        p_query: query,
        p_limit: limit,
      });

      if (error) throw error;

      const results: SearchResult[] = (data || []).map((r: any) => ({
        sessionId: r.session_id,
        sessionTitle: r.session_title || "Untitled",
        messageId: r.message_id,
        content: r.content,
        role: r.role,
        createdAt: new Date(r.created_at),
        relevance: r.relevance,
      }));

      setSearchResults(results);
      return results;
    } catch (error) {
      console.error("Search failed:", error);
      toast.error("Search failed");
      return [];
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Get pinned sessions
  const loadPinnedSessions = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("chat_sessions")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_pinned", true)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      setPinnedSessions(
        (data || []).map((s) => ({
          id: s.id,
          title: s.title || "New Chat",
          persona: s.persona as SkillMode,
          createdAt: new Date(s.created_at),
          updatedAt: new Date(s.updated_at),
          tags: s.tags || [],
          isPinned: s.is_pinned || false,
          isAdminSession: s.is_admin_session || false,
        }))
      );
    } catch (error) {
      console.error("Failed to load pinned sessions:", error);
    }
  }, []);

  // Toggle pin status for a session
  const togglePinSession = useCallback(async (sessionId: string) => {
    try {
      const { data: current, error: fetchError } = await supabase
        .from("chat_sessions")
        .select("is_pinned")
        .eq("id", sessionId)
        .single();

      if (fetchError) throw fetchError;

      const newPinned = !current.is_pinned;
      const { error } = await supabase
        .from("chat_sessions")
        .update({ is_pinned: newPinned })
        .eq("id", sessionId);

      if (error) throw error;

      toast.success(newPinned ? "Session pinned" : "Session unpinned");
      await loadPinnedSessions();
      return newPinned;
    } catch (error) {
      console.error("Failed to toggle pin:", error);
      toast.error("Failed to update pin status");
      return null;
    }
  }, [loadPinnedSessions]);

  // Add tag to a session
  const addTagToSession = useCallback(async (sessionId: string, tag: string) => {
    try {
      const { data: current, error: fetchError } = await supabase
        .from("chat_sessions")
        .select("tags")
        .eq("id", sessionId)
        .single();

      if (fetchError) throw fetchError;

      const currentTags: string[] = current.tags || [];
      if (currentTags.includes(tag)) {
        toast.info("Tag already exists");
        return currentTags;
      }

      const newTags = [...currentTags, tag];
      const { error } = await supabase
        .from("chat_sessions")
        .update({ tags: newTags })
        .eq("id", sessionId);

      if (error) throw error;

      toast.success(`Tag "${tag}" added`);
      return newTags;
    } catch (error) {
      console.error("Failed to add tag:", error);
      toast.error("Failed to add tag");
      return null;
    }
  }, []);

  // Remove tag from a session
  const removeTagFromSession = useCallback(async (sessionId: string, tag: string) => {
    try {
      const { data: current, error: fetchError } = await supabase
        .from("chat_sessions")
        .select("tags")
        .eq("id", sessionId)
        .single();

      if (fetchError) throw fetchError;

      const currentTags: string[] = current.tags || [];
      const newTags = currentTags.filter(t => t !== tag);
      
      const { error } = await supabase
        .from("chat_sessions")
        .update({ tags: newTags })
        .eq("id", sessionId);

      if (error) throw error;

      toast.success(`Tag "${tag}" removed`);
      return newTags;
    } catch (error) {
      console.error("Failed to remove tag:", error);
      toast.error("Failed to remove tag");
      return null;
    }
  }, []);

  // Export message to Grok memory
  const exportToMemory = useCallback(async (content: string, category: string = "admin_insight") => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("grok_memory").insert({
        key: `admin_chat_${Date.now()}`,
        value: { content, exportedAt: new Date().toISOString() },
        category,
        importance: 8,
        source: "admin_chat",
      });

      if (error) throw error;

      toast.success("Saved to Grok memory");
    } catch (error) {
      console.error("Failed to export to memory:", error);
      toast.error("Failed to save to memory");
    }
  }, []);

  // Get session stats
  const loadSessionStats = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: sessions, error: sessionsError } = await supabase
        .from("chat_sessions")
        .select("id, tags, is_pinned")
        .eq("user_id", user.id);

      if (sessionsError) throw sessionsError;

      const { count: messageCount, error: messagesError } = await supabase
        .from("chat_messages")
        .select("*", { count: "exact", head: true })
        .in("session_id", (sessions || []).map(s => s.id));

      if (messagesError) throw messagesError;

      const tagCounts: Record<string, number> = {};
      (sessions || []).forEach(s => {
        (s.tags || []).forEach((tag: string) => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      });

      setSessionStats({
        totalSessions: sessions?.length || 0,
        totalMessages: messageCount || 0,
        pinnedCount: sessions?.filter(s => s.is_pinned).length || 0,
        tagCounts,
      });
    } catch (error) {
      console.error("Failed to load stats:", error);
    }
  }, []);

  // Create admin session with special flag
  const createAdminSession = useCallback(async (persona: SkillMode = "pro"): Promise<string | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("chat_sessions")
        .insert({
          user_id: user.id,
          persona,
          title: "Admin Chat",
          is_admin_session: true,
        })
        .select()
        .single();

      if (error) throw error;

      return data.id;
    } catch (error) {
      console.error("Failed to create admin session:", error);
      toast.error("Failed to create admin chat");
      return null;
    }
  }, []);

  // Load admin sessions only
  const loadAdminSessions = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("chat_sessions")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_admin_session", true)
        .order("updated_at", { ascending: false });

      if (error) throw error;

      return (data || []).map((s) => ({
        id: s.id,
        title: s.title || "Admin Chat",
        persona: s.persona as SkillMode,
        createdAt: new Date(s.created_at),
        updatedAt: new Date(s.updated_at),
        tags: s.tags || [],
        isPinned: s.is_pinned || false,
        isAdminSession: s.is_admin_session || false,
      }));
    } catch (error) {
      console.error("Failed to load admin sessions:", error);
      return [];
    }
  }, []);

  return {
    // Base Grok chat functionality
    ...grokChat,
    
    // Admin-specific functionality
    searchHistory,
    searchResults,
    isSearching,
    
    // Pinned sessions
    pinnedSessions,
    loadPinnedSessions,
    togglePinSession,
    
    // Tags
    addTagToSession,
    removeTagFromSession,
    
    // Memory export
    exportToMemory,
    
    // Stats
    sessionStats,
    loadSessionStats,
    
    // Admin sessions
    createAdminSession,
    loadAdminSessions,
  };
}
