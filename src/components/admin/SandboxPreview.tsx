import { useState } from 'react';
import { Code, Eye, GitCompare, Check, X, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ValidationResult } from '@/hooks/useChangeValidation';

interface SandboxPreviewProps {
  beforeCode: string | null;
  afterCode: string | null;
  componentName: string | null;
  validationResult: ValidationResult | null;
  isValidating?: boolean;
}

function DiffView({ before, after }: { before: string; after: string }) {
  const beforeLines = before.split('\n');
  const afterLines = after.split('\n');

  // Simple line-by-line diff
  const maxLines = Math.max(beforeLines.length, afterLines.length);
  const diffLines: { type: 'same' | 'removed' | 'added' | 'modified'; before?: string; after?: string; lineNum: number }[] = [];

  for (let i = 0; i < maxLines; i++) {
    const beforeLine = beforeLines[i];
    const afterLine = afterLines[i];

    if (beforeLine === afterLine) {
      diffLines.push({ type: 'same', before: beforeLine, lineNum: i + 1 });
    } else if (beforeLine === undefined) {
      diffLines.push({ type: 'added', after: afterLine, lineNum: i + 1 });
    } else if (afterLine === undefined) {
      diffLines.push({ type: 'removed', before: beforeLine, lineNum: i + 1 });
    } else {
      diffLines.push({ type: 'modified', before: beforeLine, after: afterLine, lineNum: i + 1 });
    }
  }

  return (
    <div className="font-mono text-xs">
      {diffLines.map((line, idx) => (
        <div key={idx} className="flex">
          <span className="w-10 shrink-0 text-muted-foreground text-right pr-2 select-none border-r border-border">
            {line.lineNum}
          </span>
          <div className="flex-1 pl-2">
            {line.type === 'same' && (
              <div className="text-foreground">{line.before || ' '}</div>
            )}
            {line.type === 'removed' && (
              <div className="bg-destructive/20 text-destructive">- {line.before}</div>
            )}
            {line.type === 'added' && (
              <div className="bg-green-500/20 text-green-600 dark:text-green-400">+ {line.after}</div>
            )}
            {line.type === 'modified' && (
              <>
                <div className="bg-destructive/20 text-destructive">- {line.before}</div>
                <div className="bg-green-500/20 text-green-600 dark:text-green-400">+ {line.after}</div>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function ValidationPanel({ result, isValidating }: { result: ValidationResult | null; isValidating?: boolean }) {
  if (isValidating) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        <div className="animate-pulse">Validating changes...</div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        No validation results yet
      </div>
    );
  }

  const checks = [
    { name: 'Syntax Check', passed: result.syntax.passed, message: result.syntax.message },
    { name: 'Security Check', passed: result.security.passed, findings: result.security.findings },
    { name: 'Dependency Check', passed: result.dependencies.passed, affected: result.dependencies.affected },
  ];

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center gap-2 mb-4">
        <span className="font-medium">Validation Results</span>
        {result.overall ? (
          <Badge className="bg-green-500">All Passed</Badge>
        ) : (
          <Badge variant="destructive">Issues Found</Badge>
        )}
      </div>

      {checks.map((check, idx) => (
        <div
          key={idx}
          className={cn(
            'p-3 rounded-lg border',
            check.passed ? 'border-green-500/30 bg-green-500/5' : 'border-destructive/30 bg-destructive/5'
          )}
        >
          <div className="flex items-center gap-2">
            {check.passed ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <X className="h-4 w-4 text-destructive" />
            )}
            <span className="font-medium">{check.name}</span>
          </div>
          {check.message && (
            <p className="text-sm text-muted-foreground mt-1">{check.message}</p>
          )}
          {check.findings && check.findings.length > 0 && (
            <div className="mt-2 space-y-1">
              {check.findings.map((finding, i) => (
                <div key={i} className="text-sm text-destructive flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  {finding}
                </div>
              ))}
            </div>
          )}
          {check.affected && check.affected.length > 0 && (
            <div className="mt-2">
              <p className="text-xs text-muted-foreground mb-1">Affected components:</p>
              <div className="flex flex-wrap gap-1">
                {check.affected.map((path, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    {path.split('/').pop()}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function SandboxPreview({
  beforeCode,
  afterCode,
  componentName,
  validationResult,
  isValidating,
}: SandboxPreviewProps) {
  const [activeTab, setActiveTab] = useState<string>('diff');

  if (!beforeCode && !afterCode) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        <div className="text-center space-y-2">
          <Eye className="h-12 w-12 mx-auto opacity-50" />
          <p>Select a component and make changes to preview</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="border-b border-border px-3">
          <TabsList className="h-10">
            <TabsTrigger value="diff" className="gap-2">
              <GitCompare className="h-4 w-4" />
              Diff
            </TabsTrigger>
            <TabsTrigger value="before" className="gap-2">
              <Code className="h-4 w-4" />
              Before
            </TabsTrigger>
            <TabsTrigger value="after" className="gap-2">
              <Code className="h-4 w-4" />
              After
            </TabsTrigger>
            <TabsTrigger value="validation" className="gap-2">
              <Check className="h-4 w-4" />
              Validation
              {validationResult && !validationResult.overall && (
                <span className="h-2 w-2 bg-destructive rounded-full" />
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="diff" className="flex-1 m-0">
          <ScrollArea className="h-full">
            {beforeCode && afterCode && (
              <div className="p-4">
                <DiffView before={beforeCode} after={afterCode} />
              </div>
            )}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="before" className="flex-1 m-0">
          <ScrollArea className="h-full">
            <pre className="p-4 font-mono text-xs">{beforeCode}</pre>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="after" className="flex-1 m-0">
          <ScrollArea className="h-full">
            <pre className="p-4 font-mono text-xs">{afterCode}</pre>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="validation" className="flex-1 m-0">
          <ScrollArea className="h-full">
            <ValidationPanel result={validationResult} isValidating={isValidating} />
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}
