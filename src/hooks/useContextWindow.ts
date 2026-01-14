import { useState, useCallback, useMemo } from 'react';

interface ContextItem {
  id: string;
  type: 'message' | 'code' | 'file' | 'memory' | 'system';
  content: string;
  tokens: number;
  priority: number;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

interface ContextWindowConfig {
  maxTokens: number;
  reservedTokens: number;
  priorityWeights: {
    message: number;
    code: number;
    file: number;
    memory: number;
    system: number;
  };
}

const DEFAULT_CONFIG: ContextWindowConfig = {
  maxTokens: 128000,
  reservedTokens: 8000, // Reserve for response
  priorityWeights: {
    system: 1.0,
    code: 0.9,
    file: 0.8,
    message: 0.7,
    memory: 0.5
  }
};

// Simple token estimation (roughly 4 chars per token)
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function useContextWindow(config: Partial<ContextWindowConfig> = {}) {
  const fullConfig = { ...DEFAULT_CONFIG, ...config };
  const [contextItems, setContextItems] = useState<ContextItem[]>([]);

  const availableTokens = useMemo(() => 
    fullConfig.maxTokens - fullConfig.reservedTokens,
    [fullConfig.maxTokens, fullConfig.reservedTokens]
  );

  const currentTokenCount = useMemo(() => 
    contextItems.reduce((sum, item) => sum + item.tokens, 0),
    [contextItems]
  );

  const remainingTokens = useMemo(() => 
    Math.max(0, availableTokens - currentTokenCount),
    [availableTokens, currentTokenCount]
  );

  const addContext = useCallback((
    type: ContextItem['type'],
    content: string,
    priority?: number,
    metadata?: Record<string, unknown>
  ): string => {
    const id = `ctx_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    const tokens = estimateTokens(content);
    const basePriority = fullConfig.priorityWeights[type];
    
    const newItem: ContextItem = {
      id,
      type,
      content,
      tokens,
      priority: priority ?? basePriority,
      timestamp: Date.now(),
      metadata
    };

    setContextItems(prev => [...prev, newItem]);
    return id;
  }, [fullConfig.priorityWeights]);

  const removeContext = useCallback((id: string) => {
    setContextItems(prev => prev.filter(item => item.id !== id));
  }, []);

  const updatePriority = useCallback((id: string, priority: number) => {
    setContextItems(prev => prev.map(item => 
      item.id === id ? { ...item, priority } : item
    ));
  }, []);

  const pruneContext = useCallback((targetTokens?: number) => {
    const target = targetTokens ?? availableTokens;
    
    setContextItems(prev => {
      // Sort by priority (lower priority gets pruned first)
      const sorted = [...prev].sort((a, b) => {
        // System messages are never pruned
        if (a.type === 'system') return 1;
        if (b.type === 'system') return -1;
        
        // Calculate effective priority (priority * recency factor)
        const recencyA = 1 - (Date.now() - a.timestamp) / (1000 * 60 * 60); // Decay over 1 hour
        const recencyB = 1 - (Date.now() - b.timestamp) / (1000 * 60 * 60);
        const effectiveA = a.priority * Math.max(0.5, recencyA);
        const effectiveB = b.priority * Math.max(0.5, recencyB);
        
        return effectiveA - effectiveB;
      });

      // Remove lowest priority items until under target
      let currentTotal = sorted.reduce((sum, item) => sum + item.tokens, 0);
      const result: ContextItem[] = [];
      
      for (let i = sorted.length - 1; i >= 0; i--) {
        if (currentTotal <= target) {
          result.unshift(sorted[i]);
        } else {
          currentTotal -= sorted[i].tokens;
          // Keep if it's a system message
          if (sorted[i].type === 'system') {
            result.unshift(sorted[i]);
          }
        }
      }
      
      return result;
    });
  }, [availableTokens]);

  const summarizeOldMessages = useCallback(async (
    messagesToSummarize: ContextItem[]
  ): Promise<string> => {
    // Create a summary of old messages to reduce token usage
    const content = messagesToSummarize.map(m => m.content).join('\n\n');
    
    // Simple summarization (in production, this would call an AI)
    const summary = `[Summary of ${messagesToSummarize.length} previous messages: ` +
      `Discussion covered ${messagesToSummarize.map(m => m.type).filter((v, i, a) => a.indexOf(v) === i).join(', ')} topics. ` +
      `Total context: ~${estimateTokens(content)} tokens compressed to summary.]`;
    
    return summary;
  }, []);

  const optimizeContext = useCallback(async () => {
    // Group messages by type
    const oldMessages = contextItems
      .filter(item => item.type === 'message' && Date.now() - item.timestamp > 1000 * 60 * 10) // Older than 10 min
      .sort((a, b) => a.timestamp - b.timestamp);
    
    if (oldMessages.length > 5) {
      const toSummarize = oldMessages.slice(0, oldMessages.length - 3); // Keep last 3
      const summary = await summarizeOldMessages(toSummarize);
      
      // Remove old messages and add summary
      setContextItems(prev => {
        const idsToRemove = new Set(toSummarize.map(m => m.id));
        const filtered = prev.filter(item => !idsToRemove.has(item.id));
        
        return [
          {
            id: `summary_${Date.now()}`,
            type: 'memory',
            content: summary,
            tokens: estimateTokens(summary),
            priority: 0.6,
            timestamp: Date.now()
          },
          ...filtered
        ];
      });
    }

    // Also prune if over limit
    if (currentTokenCount > availableTokens) {
      pruneContext();
    }
  }, [contextItems, currentTokenCount, availableTokens, summarizeOldMessages, pruneContext]);

  const getOptimizedContext = useCallback((): string => {
    // Sort by priority and recency
    const sorted = [...contextItems].sort((a, b) => {
      if (a.type === 'system') return -1;
      if (b.type === 'system') return 1;
      return b.priority - a.priority;
    });

    return sorted.map(item => item.content).join('\n\n');
  }, [contextItems]);

  const getContextStats = useCallback(() => {
    const byType = contextItems.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] || 0) + item.tokens;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalItems: contextItems.length,
      totalTokens: currentTokenCount,
      availableTokens,
      remainingTokens,
      utilizationPercent: Math.round((currentTokenCount / availableTokens) * 100),
      byType
    };
  }, [contextItems, currentTokenCount, availableTokens, remainingTokens]);

  const clearContext = useCallback((keepSystem = true) => {
    setContextItems(prev => 
      keepSystem ? prev.filter(item => item.type === 'system') : []
    );
  }, []);

  return {
    // State
    contextItems,
    currentTokenCount,
    remainingTokens,
    availableTokens,
    
    // Actions
    addContext,
    removeContext,
    updatePriority,
    pruneContext,
    optimizeContext,
    clearContext,
    
    // Getters
    getOptimizedContext,
    getContextStats,
    
    // Utils
    estimateTokens
  };
}
