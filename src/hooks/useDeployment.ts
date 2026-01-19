import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface DeploymentResult {
  success: boolean;
  url?: string;
  deploymentId?: string;
  error?: string;
  checks?: {
    seo: boolean;
    accessibility: boolean;
    performance: boolean;
  };
}

interface PreDeployCheckResult {
  success: boolean;
  passed: boolean;
  overallScore: number;
  results: {
    agent: string;
    success: boolean;
    score?: number;
  }[];
  recommendations: string[];
  canDeploy: boolean;
}

interface RollbackResult {
  success: boolean;
  previousVersion?: string;
  currentVersion?: string;
  error?: string;
}

export function useDeployment() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [lastDeployment, setLastDeployment] = useState<DeploymentResult | null>(null);

  const invokeDeployment = useCallback(async <T>(
    functionName: string,
    payload: Record<string, any>
  ): Promise<T | null> => {
    setLoading(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Authentication required for deployment');

      const response = await supabase.functions.invoke(functionName, {
        body: payload,
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (response.error) throw response.error;
      return response.data as T;
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Deployment failed');
      setError(error);
      console.error('[useDeployment] Error:', error);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Deploy to preview environment
   * Returns preview URL for testing
   */
  const deployPreview = useCallback(async (): Promise<DeploymentResult | null> => {
    const result = await invokeDeployment<DeploymentResult>('site-deploy', { target: 'preview' });
    if (result) setLastDeployment(result);
    return result;
  }, [invokeDeployment]);

  /**
   * Deploy to production
   * Runs pre-deployment quality checks first
   */
  const deployProduction = useCallback(async (
    skipChecks = false
  ): Promise<DeploymentResult | null> => {
    if (!skipChecks) {
      // Run pre-deployment checks via orchestrator
      const checks = await invokeDeployment<any>('gabriel-orchestrator', {
        action: 'deploy',
        options: { minScore: 80 },
      });

      if (!checks?.canDeploy) {
        return {
          success: false,
          error: 'Pre-deployment checks failed. Fix issues before deploying.',
          checks: checks?.checks,
        };
      }
    }

    const result = await invokeDeployment<DeploymentResult>('site-deploy', { target: 'production' });
    if (result) setLastDeployment(result);
    return result;
  }, [invokeDeployment]);

  /**
   * Run pre-deployment quality checks without deploying
   */
  const runPreDeployChecks = useCallback(async (
    html?: string,
    css?: string,
    js?: string
  ): Promise<PreDeployCheckResult | null> => {
    return invokeDeployment<PreDeployCheckResult>('gabriel-orchestrator', {
      action: 'analyze',
      code: { html, css, js },
      options: {
        minScore: 80,
        checks: ['seo', 'accessibility', 'performance'],
      },
    });
  }, [invokeDeployment]);

  /**
   * Rollback to a previous deployment
   */
  const rollback = useCallback(async (versionId?: string): Promise<RollbackResult | null> => {
    return invokeDeployment<RollbackResult>('site-deploy', {
      action: 'rollback',
      versionId,
    });
  }, [invokeDeployment]);

  /**
   * Get deployment status
   */
  const getDeploymentStatus = useCallback(async (deploymentId: string): Promise<any> => {
    return invokeDeployment('site-deploy', {
      action: 'status',
      deploymentId,
    });
  }, [invokeDeployment]);

  /**
   * Cancel an in-progress deployment
   */
  const cancelDeployment = useCallback(async (deploymentId: string): Promise<{ success: boolean }> => {
    const result = await invokeDeployment<{ success: boolean }>('site-deploy', {
      action: 'cancel',
      deploymentId,
    });
    return result || { success: false };
  }, [invokeDeployment]);

  /**
   * Quick deploy - skip all checks (use with caution)
   */
  const quickDeploy = useCallback(async (
    target: 'preview' | 'production' = 'preview'
  ): Promise<DeploymentResult | null> => {
    const result = await invokeDeployment<DeploymentResult>('site-deploy', {
      target,
      skipChecks: true,
    });
    if (result) setLastDeployment(result);
    return result;
  }, [invokeDeployment]);

  return {
    // Core deployment functions
    deployPreview,
    deployProduction,
    rollback,
    
    // Quality checks
    runPreDeployChecks,
    
    // Status management
    getDeploymentStatus,
    cancelDeployment,
    
    // Quick operations
    quickDeploy,
    
    // State
    loading,
    error,
    lastDeployment,
  };
}
