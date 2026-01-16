import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface TestCase {
  name: string;
  type: 'unit' | 'integration' | 'e2e';
  code: string;
  description: string;
}

interface TestResult {
  tests: TestCase[];
  setupCode?: string;
  mockCode?: string;
  summary: string;
}

interface CoverageAnalysis {
  estimatedCoverage: number;
  criticalPaths: string[];
  untestedAreas: string[];
  testPriorities: Array<{
    area: string;
    priority: 'high' | 'medium' | 'low';
    reason: string;
  }>;
}

type TestFramework = 'vitest' | 'jest';

export function useGrokTesting() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [tests, setTests] = useState<TestResult | null>(null);
  const [coverage, setCoverage] = useState<CoverageAnalysis | null>(null);

  const generateUnitTests = useCallback(async (
    code: string,
    componentName = 'Component',
    framework: TestFramework = 'vitest'
  ): Promise<TestResult | null> => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-testing', {
        body: {
          action: 'generate_unit',
          code,
          componentName,
          framework,
        },
      });

      if (error) throw error;

      const result: TestResult = {
        tests: data.tests || [],
        setupCode: data.setupCode,
        mockCode: data.mockCode,
        summary: data.summary,
      };

      setTests(result);
      toast.success(`Generated ${result.tests.length} unit tests`);

      return result;
    } catch (error) {
      console.error('Unit test generation failed:', error);
      toast.error('Failed to generate unit tests');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const generateIntegrationTests = useCallback(async (
    code: string,
    componentName = 'Component',
    framework: TestFramework = 'vitest'
  ): Promise<TestResult | null> => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-testing', {
        body: {
          action: 'generate_integration',
          code,
          componentName,
          framework,
        },
      });

      if (error) throw error;

      const result: TestResult = {
        tests: data.tests || [],
        setupCode: data.setupCode,
        mockCode: data.mockCode,
        summary: data.summary,
      };

      setTests(result);
      toast.success(`Generated ${result.tests.length} integration tests`);

      return result;
    } catch (error) {
      console.error('Integration test generation failed:', error);
      toast.error('Failed to generate integration tests');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const analyzeCoverage = useCallback(async (
    code: string,
    componentName = 'Component'
  ): Promise<CoverageAnalysis | null> => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('grok-testing', {
        body: {
          action: 'analyze_coverage',
          code,
          componentName,
        },
      });

      if (error) throw error;

      setCoverage(data.analysis);
      toast.success('Coverage analysis complete');

      return data.analysis;
    } catch (error) {
      console.error('Coverage analysis failed:', error);
      toast.error('Failed to analyze coverage');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const combineTestFiles = useCallback((result: TestResult): string => {
    const parts: string[] = [];
    
    if (result.setupCode) {
      parts.push(result.setupCode);
    }
    
    if (result.mockCode) {
      parts.push(result.mockCode);
    }
    
    result.tests.forEach(test => {
      parts.push(`// ${test.description}\n${test.code}`);
    });
    
    return parts.join('\n\n');
  }, []);

  const downloadTests = useCallback((result: TestResult, filename = 'tests.test.tsx') => {
    const content = combineTestFiles(result);
    const blob = new Blob([content], { type: 'text/typescript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Tests downloaded!');
  }, [combineTestFiles]);

  return {
    isGenerating,
    tests,
    coverage,
    generateUnitTests,
    generateIntegrationTests,
    analyzeCoverage,
    combineTestFiles,
    downloadTests,
  };
}
