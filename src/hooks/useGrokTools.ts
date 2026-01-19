import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ToolCallResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

export function useGrokTools(projectId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const realtimeChannels = useRef<Record<string, any>>({});

  const invokeFunction = useCallback(async <T = any>(
    functionName: string,
    payload: any
  ): Promise<ToolCallResult<T>> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return { success: false, error: 'Not authenticated' };

    try {
      const response = await supabase.functions.invoke(functionName, {
        body: { ...payload, projectId },
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (response.error) {
        return { success: false, error: response.error.message };
      }

      return response.data;
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
    }
  }, [projectId]);

  // Helper to invoke grok-tools
  const invokeTool = useCallback(async <T = any>(tool: string, params: Record<string, any>): Promise<ToolCallResult<T>> => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction<T>('grok-tools', { tool, params });
      if (!result.success) throw new Error(result.error);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Tool invocation failed'));
      return { success: false, error: err instanceof Error ? err.message : 'Failed' };
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  // ========== CONTEXT BUILDER ==========
  
  const buildContext = useCallback(async (depth: 'shallow' | 'deep' | 'full' = 'deep') => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-context-builder', { action: 'build', depth });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to build context'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const getRelevantContext = useCallback(async (forFile?: string, forTask?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-context-builder', { action: 'relevant', forFile, forTask });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get relevant context'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  // ========== REACT GENERATOR ==========
  
  const generateComponent = useCallback(async (
    name: string,
    specification: string,
    options?: { targetPath?: string; useTailwind?: boolean; useShadcn?: boolean }
  ) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-react-generator', { action: 'component', name, specification, ...options });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate component'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const generateHook = useCallback(async (name: string, specification: string, targetPath?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-react-generator', { action: 'hook', name, specification, targetPath });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate hook'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const generateForm = useCallback(async (name: string, specification: string, targetPath?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-react-generator', { action: 'form', name, specification, targetPath });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to generate form'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  // ========== DEPENDENCIES ==========
  
  const listDependencies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-dependencies', { action: 'list' });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to list dependencies'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const addDependency = useCallback(async (packages: string[], isDev = false) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-dependencies', { action: 'add', packages, isDev });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to add dependency'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const removeDependency = useCallback(async (packages: string[]) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-dependencies', { action: 'remove', packages });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to remove dependency'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const searchPackages = useCallback(async (query: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-dependencies', { action: 'search', query });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to search packages'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  // ========== TYPESCRIPT ==========
  
  const getDiagnostics = useCallback(async (file?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-typescript', { action: 'diagnostics', file });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get diagnostics'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const getHoverInfo = useCallback(async (file: string, line: number, character: number) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-typescript', { action: 'hover', file, position: { line, character } });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to get hover info'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const findDefinition = useCallback(async (file: string, line: number, character: number) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-typescript', { action: 'definition', file, position: { line, character } });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to find definition'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const findReferences = useCallback(async (file: string, line: number, character: number) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-typescript', { action: 'references', file, position: { line, character } });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to find references'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  // ========== DEBUG ==========
  
  const analyzeError = useCallback(async (errorMessage: string, stackTrace?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-debug', { action: 'analyze-error', errorMessage, stackTrace });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to analyze error'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  const suggestFix = useCallback(async (errorMessage: string, stackTrace?: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await invokeFunction('grok-debug', { action: 'suggest-fix', errorMessage, stackTrace });
      if (!result.success) throw new Error(result.error);
      return result.data;
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to suggest fix'));
      return null;
    } finally {
      setLoading(false);
    }
  }, [invokeFunction]);

  // ========== NEW: SEARCH & WEB ==========
  
  const searchWeb = useCallback(async (query: string) => {
    return invokeTool('search_web', { query });
  }, [invokeTool]);

  const perplexitySearch = useCallback(async (query: string, focus?: string) => {
    return invokeTool('perplexity_search', { query, focus });
  }, [invokeTool]);

  const scrapeWebsite = useCallback(async (url: string, format?: string) => {
    return invokeTool('firecrawl_scrape', { url, format });
  }, [invokeTool]);

  // ========== NEW: IMAGE GENERATION ==========
  
  const generateImage = useCallback(async (prompt: string, style?: string) => {
    return invokeTool('generate_image', { prompt, style });
  }, [invokeTool]);

  const editImage = useCallback(async (imageUrl: string, instruction: string) => {
    return invokeTool('edit_image', { imageUrl, instruction });
  }, [invokeTool]);

  // ========== NEW: PAYMENT PROCESSING ==========
  
  const createCheckout = useCallback(async (priceId: string, mode?: 'payment' | 'subscription', successUrl?: string, cancelUrl?: string) => {
    return invokeTool('create_checkout', { priceId, mode, successUrl, cancelUrl });
  }, [invokeTool]);

  const listProducts = useCallback(async () => {
    return invokeTool('list_products', {});
  }, [invokeTool]);

  const verifyPayment = useCallback(async (sessionId: string) => {
    return invokeTool('verify_payment', { sessionId });
  }, [invokeTool]);

  // ========== NEW: EMAIL SENDING ==========
  
  const sendEmail = useCallback(async (to: string, subject: string, html: string, from?: string) => {
    return invokeTool('send_email', { to, subject, html, from });
  }, [invokeTool]);

  const sendBrandedEmail = useCallback(async (type: string, to: string, data?: Record<string, any>) => {
    return invokeTool('send_branded_email', { type, to, data });
  }, [invokeTool]);

  const sendWelcomeEmail = useCallback(async (email: string, name: string) => {
    return sendBrandedEmail('welcome', email, { name });
  }, [sendBrandedEmail]);

  // ========== NEW: DATABASE ACCESS ==========
  
  const queryDatabase = useCallback(async (table: string, select?: string, filters?: Record<string, any>, limit?: number) => {
    return invokeTool('query_database', { table, select, filters, limit });
  }, [invokeTool]);

  const insertRecord = useCallback(async (table: string, data: Record<string, any>) => {
    return invokeTool('insert_record', { table, data });
  }, [invokeTool]);

  const updateRecord = useCallback(async (table: string, id: string, data: Record<string, any>) => {
    return invokeTool('update_record', { table, id, data });
  }, [invokeTool]);

  const deleteRecord = useCallback(async (table: string, id: string) => {
    return invokeTool('delete_record', { table, id });
  }, [invokeTool]);

  // Realtime subscription (client-side)
  const subscribeToTable = useCallback((table: string, callback: (payload: any) => void) => {
    const channelName = `grok-${table}`;
    
    if (realtimeChannels.current[channelName]) {
      return realtimeChannels.current[channelName];
    }

    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table }, callback)
      .subscribe();

    realtimeChannels.current[channelName] = channel;
    return channel;
  }, []);

  const unsubscribeFromTable = useCallback((table: string) => {
    const channelName = `grok-${table}`;
    if (realtimeChannels.current[channelName]) {
      supabase.removeChannel(realtimeChannels.current[channelName]);
      delete realtimeChannels.current[channelName];
    }
  }, []);

  // ========== NEW: EXTERNAL API ==========
  
  const callExternalApi = useCallback(async (service: string, endpoint: string, method?: string, body?: any) => {
    return invokeTool('call_external_api', { service, endpoint, method, body });
  }, [invokeTool]);

  // ========== NEW: AURA VOICE INTEGRATION ==========
  
  const speakResponse = useCallback(async (text: string, voiceId?: string) => {
    return invokeTool('speak_response', { text, voiceId });
  }, [invokeTool]);

  const generateSoundEffect = useCallback(async (prompt: string, duration?: number) => {
    return invokeTool('generate_sound_effect', { prompt, duration });
  }, [invokeTool]);

  const generateMusic = useCallback(async (mood: string, duration?: number) => {
    return invokeTool('generate_music', { mood, duration });
  }, [invokeTool]);

  // ========== ANALYSIS TOOLS ==========
  
  const analyzeCompetitor = useCallback(async (url: string) => {
    return invokeTool('analyze_competitor', { url });
  }, [invokeTool]);

  const checkAccessibility = useCallback(async (html: string) => {
    return invokeTool('check_accessibility', { html });
  }, [invokeTool]);

  const validateHtml = useCallback(async (html: string) => {
    return invokeTool('validate_html', { html });
  }, [invokeTool]);

  const optimizeImages = useCallback(async (imageUrls: string[]) => {
    return invokeTool('optimize_images', { imageUrls });
  }, [invokeTool]);

  const searchSolutions = useCallback(async (query: string) => {
    return invokeTool('search_solutions', { query });
  }, [invokeTool]);

  const listTools = useCallback(async () => {
    return invokeTool('list_tools', {});
  }, [invokeTool]);

  return {
    // Context
    buildContext,
    getRelevantContext,
    // React Generator
    generateComponent,
    generateHook,
    generateForm,
    // Dependencies
    listDependencies,
    addDependency,
    removeDependency,
    searchPackages,
    // TypeScript
    getDiagnostics,
    getHoverInfo,
    findDefinition,
    findReferences,
    // Debug
    analyzeError,
    suggestFix,
    
    // NEW: Search & Web
    searchWeb,
    perplexitySearch,
    scrapeWebsite,
    
    // NEW: Image Generation
    generateImage,
    editImage,
    
    // NEW: Payment Processing
    createCheckout,
    listProducts,
    verifyPayment,
    
    // NEW: Email Sending
    sendEmail,
    sendBrandedEmail,
    sendWelcomeEmail,
    
    // NEW: Database Access
    queryDatabase,
    insertRecord,
    updateRecord,
    deleteRecord,
    subscribeToTable,
    unsubscribeFromTable,
    
    // NEW: External API
    callExternalApi,
    
    // NEW: Aura Voice Integration
    speakResponse,
    generateSoundEffect,
    generateMusic,
    
    // Analysis Tools
    analyzeCompetitor,
    checkAccessibility,
    validateHtml,
    optimizeImages,
    searchSolutions,
    listTools,
    
    // State
    loading,
    error,
  };
}
