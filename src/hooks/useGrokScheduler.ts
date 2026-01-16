import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface SchedulerResult {
  success: boolean;
  action: string;
  results: {
    evolution?: any;
    digest?: any;
    health?: {
      stats: any;
      topPatterns: any[];
      memoryCategories: Record<string, number>;
      timestamp: string;
    };
    cleanup?: {
      deprecatedPatterns: number;
      cleanedSignals: number;
    };
  };
  executedAt: string;
}

export function useGrokScheduler() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runDailyTasks = async (): Promise<SchedulerResult | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-scheduler', {
        body: { action: 'daily' },
      });
      if (fnError) throw fnError;
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const getHealthStatus = async (): Promise<SchedulerResult | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-scheduler', {
        body: { action: 'health' },
      });
      if (fnError) throw fnError;
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const runCleanup = async (): Promise<SchedulerResult | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-scheduler', {
        body: { action: 'cleanup' },
      });
      if (fnError) throw fnError;
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const runAllTasks = async (): Promise<SchedulerResult | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('grok-scheduler', {
        body: { action: 'all' },
      });
      if (fnError) throw fnError;
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    runDailyTasks,
    getHealthStatus,
    runCleanup,
    runAllTasks,
    isLoading,
    error,
  };
}
