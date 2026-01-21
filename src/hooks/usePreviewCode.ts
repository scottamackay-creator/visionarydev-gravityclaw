import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { extractPreviewContent, needsPreviewReprompt, detectApiKeyRequest } from "@/utils/codeBuilder";

interface Message {
  id: string;
  role: string;
  content: string;
}

interface UsePreviewCodeOptions {
  messages: Message[];
  isStreaming: boolean;
  isLoading: boolean;
  initialCode?: string;
  projectId?: string; // Added for localStorage persistence
  onRepromptNeeded?: () => void;
  onApiKeyNeeded?: (service?: string) => void;
}

interface UsePreviewCodeReturn {
  previewCode: string | undefined;
  streamingCode: string | undefined;
  displayCode: string | undefined;
  hasValidPreview: boolean;
  setPreviewCode: (code: string | undefined) => void;
  showRepromptBanner: boolean;
  setShowRepromptBanner: (show: boolean) => void;
  apiKeyNeeded: { needed: boolean; service?: string };
  repromptAttempts: number;
  resetRepromptAttempts: () => void;
}

/**
 * Custom hook to manage preview code extraction and streaming transitions
 * Handles smooth transitions between streaming and final code states
 */
const STORAGE_PREFIX = "lovable_preview_";

function getStorageKey(projectId?: string): string | null {
  return projectId ? `${STORAGE_PREFIX}${projectId}` : null;
}

function loadPersistedCode(projectId?: string): string | undefined {
  const key = getStorageKey(projectId);
  if (!key) return undefined;
  try {
    const stored = localStorage.getItem(key);
    return stored || undefined;
  } catch {
    return undefined;
  }
}

function persistCode(projectId: string | undefined, code: string | undefined): void {
  const key = getStorageKey(projectId);
  if (!key || !code) return;
  try {
    localStorage.setItem(key, code);
  } catch {
    // localStorage full or unavailable
  }
}

export function usePreviewCode({
  messages,
  isStreaming,
  isLoading,
  initialCode,
  projectId,
  onRepromptNeeded,
  onApiKeyNeeded,
}: UsePreviewCodeOptions): UsePreviewCodeReturn {
  // Try to restore from localStorage if no initialCode
  const fallbackCode = useMemo(() => loadPersistedCode(projectId), [projectId]);
  const effectiveInitialCode = initialCode || fallbackCode;

  const [previewCode, setPreviewCode] = useState<string | undefined>(effectiveInitialCode);
  const [streamingCode, setStreamingCode] = useState<string | undefined>();
  const [showRepromptBanner, setShowRepromptBanner] = useState(false);
  const [apiKeyNeeded, setApiKeyNeeded] = useState<{ needed: boolean; service?: string }>({ needed: false });
  const [repromptAttempts, setRepromptAttempts] = useState(0);
  
  // Track last processed message to avoid duplicate processing
  const lastProcessedMessageId = useRef<string | null>(null);
  // Keep previous valid code during streaming to prevent flashes
  const previousValidCode = useRef<string | undefined>(effectiveInitialCode);

  // Update initial code when it changes (e.g., project loaded)
  useEffect(() => {
    if (initialCode && !previewCode) {
      setPreviewCode(initialCode);
      previousValidCode.current = initialCode;
    } else if (!initialCode && !previewCode && fallbackCode) {
      // Restore from localStorage fallback
      setPreviewCode(fallbackCode);
      previousValidCode.current = fallbackCode;
    }
  }, [initialCode, previewCode, fallbackCode]);

  // Persist valid preview code to localStorage
  useEffect(() => {
    if (previewCode && previewCode.length > 100 && projectId) {
      persistCode(projectId, previewCode);
    }
  }, [previewCode, projectId]);

  // Handle streaming code extraction with smooth transitions
  useEffect(() => {
    if (isStreaming && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.role === "assistant") {
        const { hasValidPreview, combinedHtml } = extractPreviewContent(lastMessage.content);
        if (hasValidPreview && combinedHtml) {
          // Only update streaming code if it's different and valid
          setStreamingCode(combinedHtml);
        }
      }
    } else if (!isStreaming && streamingCode) {
      // Streaming ended - transition streaming code to preview code
      setPreviewCode(streamingCode);
      previousValidCode.current = streamingCode;
      setStreamingCode(undefined);
    }
  }, [isStreaming, messages, streamingCode]);

  // Extract final preview code from messages after streaming ends
  useEffect(() => {
    if (isStreaming) return;
    
    // Find the last message with valid preview code
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message.role === "assistant") {
        const { hasValidPreview, combinedHtml } = extractPreviewContent(message.content);
        if (hasValidPreview && combinedHtml) {
          // Only update if different to prevent unnecessary re-renders
          if (combinedHtml !== previewCode) {
            setPreviewCode(combinedHtml);
            previousValidCode.current = combinedHtml;
          }
          return;
        }
      }
    }
  }, [messages, isStreaming, previewCode]);

  // Process completed messages for reprompt/API key detection
  useEffect(() => {
    if (isStreaming || isLoading || messages.length === 0) return;
    
    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== "assistant") return;
    if (lastProcessedMessageId.current === lastMessage.id) return;
    
    lastProcessedMessageId.current = lastMessage.id;
    
    const { hasValidPreview, combinedHtml } = extractPreviewContent(lastMessage.content);
    const apiCheck = detectApiKeyRequest(lastMessage.content);
    
    if (apiCheck.needed) {
      setApiKeyNeeded(apiCheck);
      onApiKeyNeeded?.(apiCheck.service);
    }
    
    if (hasValidPreview && combinedHtml) {
      setRepromptAttempts(0);
      setShowRepromptBanner(false);
      return;
    }
    
    // Check if reprompt is needed
    if (needsPreviewReprompt(lastMessage.content, hasValidPreview)) {
      if (repromptAttempts < 1) {
        setRepromptAttempts(prev => prev + 1);
        onRepromptNeeded?.();
      } else {
        setShowRepromptBanner(true);
      }
    }
  }, [isStreaming, isLoading, messages, repromptAttempts, onRepromptNeeded, onApiKeyNeeded]);

  // Calculate display code with smooth fallback
  const displayCode = useMemo(() => {
    if (isStreaming && streamingCode) {
      return streamingCode;
    }
    if (previewCode) {
      return previewCode;
    }
    // Fall back to previous valid code during transitions
    return previousValidCode.current;
  }, [isStreaming, streamingCode, previewCode]);

  const hasValidPreview = useMemo(() => {
    return Boolean(displayCode && displayCode.length > 100);
  }, [displayCode]);

  const resetRepromptAttempts = useCallback(() => {
    setRepromptAttempts(0);
    setShowRepromptBanner(false);
  }, []);

  return {
    previewCode,
    streamingCode,
    displayCode,
    hasValidPreview,
    setPreviewCode,
    showRepromptBanner,
    setShowRepromptBanner,
    apiKeyNeeded,
    repromptAttempts,
    resetRepromptAttempts,
  };
}
