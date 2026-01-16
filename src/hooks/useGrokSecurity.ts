import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface SecurityVulnerability {
  id: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: string;
  title: string;
  description: string;
  location?: string;
  remediation: string;
  cweId?: string;
}

interface SecurityReport {
  score: number;
  vulnerabilities: SecurityVulnerability[];
  summary: string;
  recommendations: string[];
}

export function useGrokSecurity() {
  const [isScanning, setIsScanning] = useState(false);
  const [report, setReport] = useState<SecurityReport | null>(null);

  const scanCode = useCallback(async (code: string): Promise<SecurityReport | null> => {
    setIsScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-security', {
        body: {
          action: 'scan_code',
          code,
        },
      });

      if (error) throw error;

      setReport(data.report);
      
      const vulnCount = data.report.vulnerabilities?.length || 0;
      const score = data.report.score || 100;
      
      if (vulnCount > 0) {
        toast.warning(`Security Score: ${score}/100`, {
          description: `Found ${vulnCount} vulnerabilities`,
        });
      } else {
        toast.success(`Security Score: ${score}/100`, {
          description: 'No vulnerabilities found!',
        });
      }

      return data.report;
    } catch (error) {
      console.error('Security scan failed:', error);
      toast.error('Security scan failed');
      return null;
    } finally {
      setIsScanning(false);
    }
  }, []);

  const scanProject = useCallback(async (projectId?: string): Promise<SecurityReport | null> => {
    setIsScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-security', {
        body: {
          action: 'scan_project',
          projectId,
        },
      });

      if (error) throw error;

      setReport(data.report);
      toast.success('Project security scan complete');

      return data.report;
    } catch (error) {
      console.error('Project scan failed:', error);
      toast.error('Project scan failed');
      return null;
    } finally {
      setIsScanning(false);
    }
  }, []);

  const checkDependencies = useCallback(async (): Promise<SecurityReport | null> => {
    setIsScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-security', {
        body: {
          action: 'check_dependencies',
        },
      });

      if (error) throw error;

      setReport(data.report);
      toast.success('Dependency check complete');

      return data.report;
    } catch (error) {
      console.error('Dependency check failed:', error);
      toast.error('Dependency check failed');
      return null;
    } finally {
      setIsScanning(false);
    }
  }, []);

  const auditRLS = useCallback(async (): Promise<SecurityReport | null> => {
    setIsScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-security', {
        body: {
          action: 'audit_rls',
        },
      });

      if (error) throw error;

      setReport(data.report);
      
      const vulnCount = data.report.vulnerabilities?.length || 0;
      if (vulnCount > 0) {
        toast.warning(`RLS Audit: ${vulnCount} issues found`, {
          description: 'Some tables may be vulnerable',
        });
      } else {
        toast.success('RLS Audit passed!', {
          description: 'All tables properly secured',
        });
      }

      return data.report;
    } catch (error) {
      console.error('RLS audit failed:', error);
      toast.error('RLS audit failed');
      return null;
    } finally {
      setIsScanning(false);
    }
  }, []);

  const getVulnerabilitiesBySeverity = useCallback((vulnerabilities: SecurityVulnerability[]) => {
    const priority = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
    return [...vulnerabilities].sort((a, b) => priority[a.severity] - priority[b.severity]);
  }, []);

  const getCriticalCount = useCallback((vulnerabilities: SecurityVulnerability[]) => {
    return vulnerabilities.filter(v => v.severity === 'critical' || v.severity === 'high').length;
  }, []);

  return {
    isScanning,
    report,
    scanCode,
    scanProject,
    checkDependencies,
    auditRLS,
    getVulnerabilitiesBySeverity,
    getCriticalCount,
  };
}
