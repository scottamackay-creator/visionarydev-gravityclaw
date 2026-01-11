import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Check, 
  X, 
  AlertTriangle, 
  Shield, 
  Zap, 
  Search, 
  Accessibility,
  Globe,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ChecklistItem {
  id: string;
  category: 'seo' | 'security' | 'performance' | 'accessibility';
  title: string;
  description: string;
  status: 'pass' | 'fail' | 'warning' | 'pending';
  suggestion?: string;
}

interface PrePublishChecklistProps {
  htmlContent: string;
  onPublish: () => void;
  publishing?: boolean;
}

const CATEGORY_ICONS = {
  seo: <Search className="w-4 h-4" />,
  security: <Shield className="w-4 h-4" />,
  performance: <Zap className="w-4 h-4" />,
  accessibility: <Accessibility className="w-4 h-4" />,
};

const CATEGORY_LABELS = {
  seo: 'SEO',
  security: 'Security',
  performance: 'Performance',
  accessibility: 'Accessibility',
};

export function PrePublishChecklist({ 
  htmlContent, 
  onPublish, 
  publishing 
}: PrePublishChecklistProps) {
  const [checks, setChecks] = useState<ChecklistItem[]>([]);
  const [analyzing, setAnalyzing] = useState(true);

  useEffect(() => {
    analyzeContent(htmlContent);
  }, [htmlContent]);

  const analyzeContent = async (content: string) => {
    setAnalyzing(true);
    
    // Simulate analysis delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const results: ChecklistItem[] = [];

    // SEO Checks
    const hasTitle = /<title[^>]*>(.+?)<\/title>/i.test(content);
    results.push({
      id: 'seo-title',
      category: 'seo',
      title: 'Page Title',
      description: 'Page has a title tag',
      status: hasTitle ? 'pass' : 'fail',
      suggestion: hasTitle ? undefined : 'Add a <title> tag with descriptive content'
    });

    const hasMetaDesc = /<meta[^>]*name=["']description["'][^>]*>/i.test(content);
    results.push({
      id: 'seo-meta-desc',
      category: 'seo',
      title: 'Meta Description',
      description: 'Page has a meta description',
      status: hasMetaDesc ? 'pass' : 'warning',
      suggestion: hasMetaDesc ? undefined : 'Add a meta description for better SEO'
    });

    const hasViewport = /<meta[^>]*name=["']viewport["'][^>]*>/i.test(content);
    results.push({
      id: 'seo-viewport',
      category: 'seo',
      title: 'Viewport Meta',
      description: 'Page is mobile responsive',
      status: hasViewport ? 'pass' : 'fail',
      suggestion: hasViewport ? undefined : 'Add viewport meta for mobile compatibility'
    });

    // Security Checks
    const hasEval = /\beval\s*\(/i.test(content);
    results.push({
      id: 'sec-eval',
      category: 'security',
      title: 'No eval()',
      description: 'Code does not use eval()',
      status: hasEval ? 'fail' : 'pass',
      suggestion: hasEval ? 'Remove eval() calls - they are a security risk' : undefined
    });

    const hasInlineEvents = /\son\w+\s*=\s*["']/i.test(content);
    results.push({
      id: 'sec-inline-events',
      category: 'security',
      title: 'Inline Event Handlers',
      description: 'Minimize inline event handlers',
      status: hasInlineEvents ? 'warning' : 'pass',
      suggestion: hasInlineEvents ? 'Consider moving event handlers to script tags' : undefined
    });

    // Performance Checks
    const hasLargeInlineStyles = (content.match(/style=["'][^"']{200,}["']/gi) || []).length > 0;
    results.push({
      id: 'perf-inline-styles',
      category: 'performance',
      title: 'Inline Styles',
      description: 'No excessive inline styles',
      status: hasLargeInlineStyles ? 'warning' : 'pass',
      suggestion: hasLargeInlineStyles ? 'Move large styles to a <style> tag' : undefined
    });

    const imageCount = (content.match(/<img/gi) || []).length;
    const hasLazyImages = /<img[^>]*loading=["']lazy["']/gi.test(content);
    results.push({
      id: 'perf-lazy-images',
      category: 'performance',
      title: 'Lazy Loading',
      description: 'Images use lazy loading',
      status: imageCount === 0 ? 'pass' : hasLazyImages ? 'pass' : 'warning',
      suggestion: imageCount > 0 && !hasLazyImages ? 'Add loading="lazy" to images' : undefined
    });

    // Accessibility Checks
    const imagesWithoutAlt = (content.match(/<img(?![^>]*alt=)[^>]*>/gi) || []).length;
    results.push({
      id: 'a11y-alt-text',
      category: 'accessibility',
      title: 'Image Alt Text',
      description: 'All images have alt attributes',
      status: imagesWithoutAlt > 0 ? 'fail' : 'pass',
      suggestion: imagesWithoutAlt > 0 ? `Add alt text to ${imagesWithoutAlt} image(s)` : undefined
    });

    const hasLang = /<html[^>]*lang=["'][^"']+["']/i.test(content);
    results.push({
      id: 'a11y-lang',
      category: 'accessibility',
      title: 'Language Attribute',
      description: 'HTML has lang attribute',
      status: hasLang ? 'pass' : 'warning',
      suggestion: hasLang ? undefined : 'Add lang attribute to <html> tag'
    });

    setChecks(results);
    setAnalyzing(false);
  };

  const passCount = checks.filter(c => c.status === 'pass').length;
  const failCount = checks.filter(c => c.status === 'fail').length;
  const warnCount = checks.filter(c => c.status === 'warning').length;
  const score = checks.length > 0 ? Math.round((passCount / checks.length) * 100) : 0;

  const canPublish = failCount === 0;

  const groupedChecks = checks.reduce((acc, check) => {
    if (!acc[check.category]) acc[check.category] = [];
    acc[check.category].push(check);
    return acc;
  }, {} as Record<string, ChecklistItem[]>);

  if (analyzing) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
          <p className="text-sm text-muted-foreground">Analyzing your project...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Globe className="w-5 h-5" />
            Pre-Publish Checklist
          </CardTitle>
          <Badge variant={score >= 80 ? "default" : score >= 50 ? "secondary" : "destructive"}>
            Score: {score}%
          </Badge>
        </div>
        <Progress value={score} className="h-2 mt-2" />
        <div className="flex gap-4 mt-2 text-xs">
          <span className="flex items-center gap-1 text-green-600">
            <Check className="w-3 h-3" /> {passCount} passed
          </span>
          <span className="flex items-center gap-1 text-yellow-600">
            <AlertTriangle className="w-3 h-3" /> {warnCount} warnings
          </span>
          <span className="flex items-center gap-1 text-red-600">
            <X className="w-3 h-3" /> {failCount} failed
          </span>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <ScrollArea className="h-64">
          <div className="space-y-4">
            {Object.entries(groupedChecks).map(([category, items]) => (
              <div key={category}>
                <h4 className="text-sm font-medium flex items-center gap-2 mb-2">
                  {CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS]}
                  {CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS]}
                </h4>
                <div className="space-y-1.5 pl-6">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-start gap-2 p-2 rounded-md text-sm",
                        item.status === 'pass' && "bg-green-500/10",
                        item.status === 'warning' && "bg-yellow-500/10",
                        item.status === 'fail' && "bg-red-500/10"
                      )}
                    >
                      {item.status === 'pass' && <Check className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />}
                      {item.status === 'warning' && <AlertTriangle className="w-4 h-4 text-yellow-600 shrink-0 mt-0.5" />}
                      {item.status === 'fail' && <X className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">{item.title}</p>
                        {item.suggestion && (
                          <p className="text-xs text-muted-foreground">{item.suggestion}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
          <Button
            onClick={onPublish}
            disabled={!canPublish || publishing}
            className="gap-2"
          >
            {publishing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <Globe className="w-4 h-4" />
                Publish
              </>
            )}
          </Button>
        </div>
        
        {!canPublish && (
          <p className="text-xs text-red-600 text-center mt-2">
            Please fix all failed checks before publishing
          </p>
        )}
      </CardContent>
    </Card>
  );
}
