import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export interface DashboardMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: Date;
}

interface UseDashboardChatOptions {
  onError?: (error: Error) => void;
}

// Keywords that suggest the user wants to build something
const PROJECT_INTENT_KEYWORDS = [
  "build", "create", "make", "design", "develop", "want to", "need a", 
  "website", "app", "page", "dashboard", "portfolio", "landing",
  "help me build", "can you make", "i want", "i need"
];

export function useDashboardChat(options: UseDashboardChatOptions = {}) {
  const [messages, setMessages] = useState<DashboardMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [projectIntent, setProjectIntent] = useState(false);
  const [suggestedTitle, setSuggestedTitle] = useState<string>("");
  const abortControllerRef = useRef<AbortController | null>(null);
  const navigate = useNavigate();

  // Detect if the user's message suggests they want to build a project
  const detectProjectIntent = useCallback((content: string): boolean => {
    const lowerContent = content.toLowerCase();
    return PROJECT_INTENT_KEYWORDS.some(keyword => lowerContent.includes(keyword));
  }, []);

  // Create a dashboard chat session
  const createDashboardSession = useCallback(async (): Promise<string | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("chat_sessions")
        .insert({
          user_id: user.id,
          persona: "helper",
          title: "Dashboard Chat",
          session_type: "dashboard",
        })
        .select()
        .single();

      if (error) throw error;
      return data.id;
    } catch (error) {
      console.error("Failed to create dashboard session:", error);
      return null;
    }
  }, []);

  // Send a message to the helper AI
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return;

    // Ensure we have a session
    let currentSessionId = sessionId;
    if (!currentSessionId) {
      currentSessionId = await createDashboardSession();
      if (!currentSessionId) {
        toast.error("Failed to start chat");
        return;
      }
      setSessionId(currentSessionId);
    }

    // Add user message
    const userMessage: DashboardMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      createdAt: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);

    // Save user message to database
    await supabase.from("chat_messages").insert({
      session_id: currentSessionId,
      role: "user",
      content,
    });

    // Check for project intent
    if (detectProjectIntent(content)) {
      setProjectIntent(true);
      // Generate a suggested title from the message
      const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
      setSuggestedTitle(title);
    }

    // Prepare assistant message placeholder
    const assistantMessage: DashboardMessage = {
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

      // Call the edge function with helper persona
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
            persona: "helper",
            sessionId: currentSessionId,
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
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        console.log("Request aborted");
      } else {
        console.error("Dashboard chat error:", error);
        const errorMessage = error instanceof Error ? error.message : "Something went wrong";
        toast.error(errorMessage);
        options.onError?.(error as Error);

        // Update the assistant message with error
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessage.id
              ? { ...m, content: "I'm having trouble responding. Please try again." }
              : m
          )
        );
      }
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [messages, sessionId, createDashboardSession, detectProjectIntent, options]);

  // Start a project with the current chat context
  const startProject = useCallback(async (title: string): Promise<string | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Store the conversation as initial context
      const initialContext = messages.map((m) => ({
        role: m.role,
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      }));

      // Create the project with initial context
      const { data, error } = await supabase
        .from("projects")
        .insert({
          user_id: user.id,
          title,
          description: messages.find(m => m.role === "user")?.content || "",
          initial_context: initialContext,
        })
        .select()
        .single();

      if (error) throw error;

      // Link the dashboard chat session to the project if we have one
      if (sessionId) {
        await supabase
          .from("chat_sessions")
          .update({ 
            project_id: data.id,
            session_type: "project" 
          })
          .eq("id", sessionId);
      }

      toast.success("Project created! Let's start building.");
      navigate(`/chat/${data.id}`);
      return data.id;
    } catch (error) {
      console.error("Failed to create project:", error);
      toast.error("Failed to create project");
      return null;
    }
  }, [messages, sessionId, navigate]);

  // Stop streaming
  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  // Clear chat
  const clearChat = useCallback(() => {
    setMessages([]);
    setSessionId(null);
    setProjectIntent(false);
    setSuggestedTitle("");
  }, []);

  return {
    messages,
    isLoading,
    isStreaming,
    projectIntent,
    suggestedTitle,
    sendMessage,
    startProject,
    stopStreaming,
    clearChat,
    setSuggestedTitle,
  };
}
