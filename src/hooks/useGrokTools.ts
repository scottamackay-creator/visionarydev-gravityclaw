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

  // ========== SEARCH & WEB ==========
  
  const searchWeb = useCallback(async (query: string) => invokeTool('search_web', { query }), [invokeTool]);
  const perplexitySearch = useCallback(async (query: string, focus?: string) => invokeTool('perplexity_search', { query, focus }), [invokeTool]);
  const scrapeWebsite = useCallback(async (url: string, format?: string) => invokeTool('firecrawl_scrape', { url, format }), [invokeTool]);

  // ========== IMAGE GENERATION ==========
  
  const generateImage = useCallback(async (prompt: string, style?: string) => invokeTool('generate_image', { prompt, style }), [invokeTool]);
  const editImage = useCallback(async (imageUrl: string, instruction: string) => invokeTool('edit_image', { imageUrl, instruction }), [invokeTool]);

  // ========== PAYMENT PROCESSING ==========
  
  const createCheckout = useCallback(async (priceId: string, mode?: 'payment' | 'subscription', successUrl?: string, cancelUrl?: string) => 
    invokeTool('create_checkout', { priceId, mode, successUrl, cancelUrl }), [invokeTool]);
  const listProducts = useCallback(async () => invokeTool('list_products', {}), [invokeTool]);
  const verifyPayment = useCallback(async (sessionId: string) => invokeTool('verify_payment', { sessionId }), [invokeTool]);

  // ========== EMAIL SENDING ==========
  
  const sendEmail = useCallback(async (to: string, subject: string, html: string, from?: string) => 
    invokeTool('send_email', { to, subject, html, from }), [invokeTool]);
  const sendBrandedEmail = useCallback(async (type: string, to: string, data?: Record<string, any>) => 
    invokeTool('send_branded_email', { type, to, data }), [invokeTool]);
  const sendWelcomeEmail = useCallback(async (email: string, name: string) => 
    sendBrandedEmail('welcome', email, { name }), [sendBrandedEmail]);

  // ========== DATABASE ACCESS ==========
  
  const queryDatabase = useCallback(async (table: string, select?: string, filters?: Record<string, any>, limit?: number) => 
    invokeTool('query_database', { table, select, filters, limit }), [invokeTool]);
  const insertRecord = useCallback(async (table: string, data: Record<string, any>) => 
    invokeTool('insert_record', { table, data }), [invokeTool]);
  const updateRecord = useCallback(async (table: string, id: string, data: Record<string, any>) => 
    invokeTool('update_record', { table, id, data }), [invokeTool]);
  const deleteRecord = useCallback(async (table: string, id: string) => 
    invokeTool('delete_record', { table, id }), [invokeTool]);

  const subscribeToTable = useCallback((table: string, callback: (payload: any) => void) => {
    const channelName = `grok-${table}`;
    if (realtimeChannels.current[channelName]) return realtimeChannels.current[channelName];
    const channel = supabase.channel(channelName)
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

  // ========== EXTERNAL API ==========
  
  const callExternalApi = useCallback(async (service: string, endpoint: string, method?: string, body?: any) => 
    invokeTool('call_external_api', { service, endpoint, method, body }), [invokeTool]);

  // ========== AURA VOICE INTEGRATION ==========
  
  const speakResponse = useCallback(async (text: string, voiceId?: string) => 
    invokeTool('speak_response', { text, voiceId }), [invokeTool]);
  const generateSoundEffect = useCallback(async (prompt: string, duration?: number) => 
    invokeTool('generate_sound_effect', { prompt, duration }), [invokeTool]);
  const generateMusic = useCallback(async (mood: string, duration?: number) => 
    invokeTool('generate_music', { mood, duration }), [invokeTool]);

  // ========== SEO TOOLKIT ==========
  
  const analyzeSeo = useCallback(async (html: string) => invokeTool('analyze_seo', { html }), [invokeTool]);
  const generateSitemap = useCallback(async (pages: { slug: string; title: string }[], baseUrl: string) => 
    invokeTool('generate_sitemap', { pages, baseUrl }), [invokeTool]);
  const generateRobotsTxt = useCallback(async (baseUrl: string, disallowPaths?: string[]) => 
    invokeTool('generate_robots_txt', { baseUrl, disallowPaths }), [invokeTool]);
  const generateSchemaMarkup = useCallback(async (type: string, data: Record<string, any>) => 
    invokeTool('generate_schema_markup', { type, data }), [invokeTool]);

  // ========== ACCESSIBILITY (WCAG) ==========
  
  const fullAccessibilityAudit = useCallback(async (html: string, css?: string, autoFix?: boolean) => 
    invokeTool('full_accessibility_audit', { html, css, autoFix }), [invokeTool]);
  const checkColorContrast = useCallback(async (foreground: string, background: string) => 
    invokeTool('check_color_contrast', { foreground, background }), [invokeTool]);
  const generateAriaLabels = useCallback(async (html: string) => 
    invokeTool('generate_aria_labels', { html }), [invokeTool]);

  // ========== PERFORMANCE ==========
  
  const analyzePerformance = useCallback(async (html: string, css?: string, js?: string) => 
    invokeTool('analyze_performance', { html, css, js }), [invokeTool]);
  const analyzeBundle = useCallback(async (dependencies: string[]) => 
    invokeTool('analyze_bundle', { dependencies }), [invokeTool]);

  // ========== A/B TESTING ==========
  
  const createAbVariant = useCallback(async (html: string, variantType: string) => 
    invokeTool('create_ab_variant', { html, variantType }), [invokeTool]);

  // ========== LEGAL & COMPLIANCE ==========
  
  const generateLegalDocs = useCallback(async (type: string, companyName?: string, websiteUrl?: string, email?: string) => 
    invokeTool('generate_legal_docs', { type, companyName, websiteUrl, email }), [invokeTool]);
  const generatePrivacyPolicy = useCallback(async (features: string[], companyName?: string) => 
    invokeTool('generate_privacy_policy', { features, companyName }), [invokeTool]);
  const generateCookieBanner = useCallback(async (companyName?: string) => 
    invokeTool('generate_cookie_banner', { companyName }), [invokeTool]);

  // ========== SCAFFOLDING & TEMPLATES ==========
  
  const scaffoldFeature = useCallback(async (featureType: string, name: string, options?: Record<string, any>) => 
    invokeTool('scaffold_feature', { featureType, name, options }), [invokeTool]);
  const applyTemplate = useCallback(async (template: string, config?: Record<string, any>) => 
    invokeTool('apply_template', { template, config }), [invokeTool]);

  // ========== DEPLOYMENT ==========
  
  const deployPreview = useCallback(async () => invokeTool('deploy_preview', {}), [invokeTool]);
  const deployProduction = useCallback(async () => invokeTool('deploy_production', {}), [invokeTool]);

  // ========== MULTI-AGENT ORCHESTRATION ==========
  
  const delegateToAgent = useCallback(async (agent: string, task: string, context?: Record<string, any>) => 
    invokeTool('delegate_to_agent', { agent, task, context }), [invokeTool]);
  const runQualityPipeline = useCallback(async (html: string, css?: string, js?: string, checks?: string[]) => 
    invokeTool('run_quality_pipeline', { html, css, js, checks }), [invokeTool]);

  // ========== DESIGN SYSTEM ==========
  
  const validateDesignTokens = useCallback(async (css: string) => 
    invokeTool('validate_design_tokens', { css }), [invokeTool]);

  // ========== VERSIONING ==========
  
  const suggestVersionBump = useCallback(async (changes: string[]) => 
    invokeTool('suggest_version_bump', { changes }), [invokeTool]);
  const createChangelog = useCallback(async (changes: { type: string; message: string }[], version: string) => 
    invokeTool('create_changelog', { changes, version }), [invokeTool]);

  // ========== ANALYSIS TOOLS ==========
  
  const analyzeCompetitor = useCallback(async (url: string) => invokeTool('analyze_competitor', { url }), [invokeTool]);
  const checkAccessibility = useCallback(async (html: string) => invokeTool('check_accessibility', { html }), [invokeTool]);
  const validateHtml = useCallback(async (html: string) => invokeTool('validate_html', { html }), [invokeTool]);
  const optimizeImages = useCallback(async (imageUrls: string[]) => invokeTool('optimize_images', { imageUrls }), [invokeTool]);
  const searchSolutions = useCallback(async (query: string) => invokeTool('search_solutions', { query }), [invokeTool]);
  const listTools = useCallback(async () => invokeTool('list_tools', {}), [invokeTool]);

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
    
    // Search & Web
    searchWeb,
    perplexitySearch,
    scrapeWebsite,
    
    // Image Generation
    generateImage,
    editImage,
    
    // Payment Processing
    createCheckout,
    listProducts,
    verifyPayment,
    
    // Email Sending
    sendEmail,
    sendBrandedEmail,
    sendWelcomeEmail,
    
    // Database Access
    queryDatabase,
    insertRecord,
    updateRecord,
    deleteRecord,
    subscribeToTable,
    unsubscribeFromTable,
    
    // External API
    callExternalApi,
    
    // Aura Voice Integration
    speakResponse,
    generateSoundEffect,
    generateMusic,
    
    // SEO Toolkit
    analyzeSeo,
    generateSitemap,
    generateRobotsTxt,
    generateSchemaMarkup,
    
    // Accessibility (WCAG)
    fullAccessibilityAudit,
    checkColorContrast,
    generateAriaLabels,
    
    // Performance
    analyzePerformance,
    analyzeBundle,
    
    // A/B Testing
    createAbVariant,
    
    // Legal & Compliance
    generateLegalDocs,
    generatePrivacyPolicy,
    generateCookieBanner,
    
    // Scaffolding & Templates
    scaffoldFeature,
    applyTemplate,
    
    // Deployment
    deployPreview,
    deployProduction,
    
    // Multi-Agent Orchestration
    delegateToAgent,
    runQualityPipeline,
    
    // Design System
    validateDesignTokens,
    
    // Versioning
    suggestVersionBump,
    createChangelog,
    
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
