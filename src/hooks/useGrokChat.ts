import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { SkillMode } from "@/components/chat/SkillModeSelector";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
}

export interface ChatSession {
  id: string;
  title: string;
  persona: SkillMode;
  createdAt: Date;
  updatedAt: Date;
}

interface UseGrokChatOptions {
  onError?: (error: Error) => void;
}

export function useGrokChat(options: UseGrokChatOptions = {}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Load user's chat sessions
  const loadSessions = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("chat_sessions")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) throw error;

      setSessions(
        (data || []).map((s) => ({
          id: s.id,
          title: s.title || "New Chat",
          persona: s.persona as SkillMode,
          createdAt: new Date(s.created_at),
          updatedAt: new Date(s.updated_at),
        }))
      );
    } catch (error) {
      console.error("Failed to load sessions:", error);
    }
  }, []);

  // Load messages for a session
  const loadSession = useCallback(async (sessionId: string) => {
    try {
      const { data: sessionData, error: sessionError } = await supabase
        .from("chat_sessions")
        .select("*")
        .eq("id", sessionId)
        .single();

      if (sessionError) throw sessionError;

      const { data: messagesData, error: messagesError } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });

      if (messagesError) throw messagesError;

      setCurrentSession({
        id: sessionData.id,
        title: sessionData.title || "New Chat",
        persona: sessionData.persona as SkillMode,
        createdAt: new Date(sessionData.created_at),
        updatedAt: new Date(sessionData.updated_at),
      });

      setMessages(
        (messagesData || [])
          .filter((m) => m.role !== "system")
          .map((m) => ({
            id: m.id,
            role: m.role as "user" | "assistant",
            content: m.content,
            createdAt: new Date(m.created_at),
          }))
      );
    } catch (error) {
      console.error("Failed to load session:", error);
      toast.error("Failed to load chat session");
    }
  }, []);

  // Create a new session - now accepts projectId for project isolation
  const createSession = useCallback(async (persona: SkillMode, projectId?: string): Promise<string | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("chat_sessions")
        .insert({
          user_id: user.id,
          persona,
          title: "New Chat",
          project_id: projectId || null, // Link to project for isolation
        })
        .select()
        .single();

      if (error) throw error;

      const newSession: ChatSession = {
        id: data.id,
        title: data.title || "New Chat",
        persona: data.persona as SkillMode,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at),
      };

      setCurrentSession(newSession);
      setSessions((prev) => [newSession, ...prev]);
      setMessages([]);

      return data.id;
    } catch (error) {
      console.error("Failed to create session:", error);
      toast.error("Failed to create new chat");
      return null;
    }
  }, []);

  // Send a message to Grok with optional model selection
  const sendMessage = useCallback(async (content: string, persona: SkillMode, model?: string) => {
    if (!content.trim()) return;

    // Ensure we have a session
    let sessionId = currentSession?.id;
    if (!sessionId || currentSession?.persona !== persona) {
      sessionId = await createSession(persona);
      if (!sessionId) return;
    }

    // Add user message
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      createdAt: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);

    // Save user message to database
    await supabase.from("chat_messages").insert({
      session_id: sessionId,
      role: "user",
      content,
    });

    // Prepare assistant message placeholder
    const assistantMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      createdAt: new Date(),
    };
    setMessages((prev) => [...prev, assistantMessage]);

    setIsLoading(true);
    setIsStreaming(true);

    try {
      // Get auth token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Not authenticated");
      }

      // Prepare messages for API
      const apiMessages = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      apiMessages.push({ role: "user", content });

      // Create abort controller
      abortControllerRef.current = new AbortController();

      // Call the edge function
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/grok-chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({
            messages: apiMessages,
            persona,
            sessionId,
            model: model || undefined, // Pass selected model to edge function
          }),
          signal: abortControllerRef.current.signal,
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to get response");
      }

      // Stream the response
      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                fullContent += parsed.content;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMessage.id
                      ? { ...m, content: fullContent }
                      : m
                  )
                );
              }
            } catch {
              // Skip invalid JSON
            }
          }
        }
      }

      // Update session title if it's the first message
      if (messages.length === 0) {
        const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
        await supabase
          .from("chat_sessions")
          .update({ title, updated_at: new Date().toISOString() })
          .eq("id", sessionId);
        
        setCurrentSession((prev) => prev ? { ...prev, title } : prev);
        setSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? { ...s, title } : s))
        );
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        console.log("Request aborted");
      } else {
        console.error("Grok chat error:", error);
        const errorMessage = error instanceof Error ? error.message : "Something went wrong";
        toast.error(errorMessage);
        options.onError?.(error as Error);

        // Update the assistant message with error
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessage.id
              ? { ...m, content: "Grok is pondering... Please try again." }
              : m
          )
        );
      }
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [messages, currentSession, createSession, options]);

  // Stop streaming
  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  // Clear current chat
  const clearChat = useCallback(() => {
    setMessages([]);
    setCurrentSession(null);
  }, []);

  // Delete a session
  const deleteSession = useCallback(async (sessionId: string) => {
    try {
      const { error } = await supabase
        .from("chat_sessions")
        .delete()
        .eq("id", sessionId);

      if (error) throw error;

      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (currentSession?.id === sessionId) {
        clearChat();
      }
      toast.success("Chat deleted");
    } catch (error) {
      console.error("Failed to delete session:", error);
      toast.error("Failed to delete chat");
    }
  }, [currentSession, clearChat]);

  return {
    messages,
    isLoading,
    isStreaming,
    currentSession,
    sessions,
    sendMessage,
    stopStreaming,
    loadSessions,
    loadSession,
    createSession,
    clearChat,
    deleteSession,
  };
}
