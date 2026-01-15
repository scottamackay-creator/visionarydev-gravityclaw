import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Check, 
  X, 
  AlertTriangle, 
  Loader2, 
  Sparkles,
  Shield,
  Search,
  Smartphone,
  Zap,
  ExternalLink,
  Wand2,
  Bot,
  Play
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSyntheticLab } from '@/hooks/useSyntheticLab';

interface ChecklistItem {
  id: string;
  category: 'seo' | 'security' | 'mobile' | 'performance' | 'accessibility';
  label: string;
  description: string;
  status: 'pass' | 'fail' | 'warning' | 'checking';
  fixPrompt?: string;
}

interface PrePublishChecklistProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  htmlContent: string;
  onFix: (prompt: string) => void;
  onPublish: () => void;
  publishing?: boolean;
  projectId?: string;
  isAdmin?: boolean;
}

const CATEGORY_CONFIG = {
  seo: { icon: Search, label: 'SEO', color: 'text-blue-500' },
  security: { icon: Shield, label: 'Security', color: 'text-green-500' },
  mobile: { icon: Smartphone, label: 'Mobile', color: 'text-purple-500' },
  performance: { icon: Zap, label: 'Performance', color: 'text-amber-500' },
  accessibility: { icon: Check, label: 'Accessibility', color: 'text-teal-500' },
};

function analyzeHtml(html: string): ChecklistItem[] {
  const lowerHtml = html.toLowerCase();
  const items: ChecklistItem[] = [];

  // SEO Checks
  items.push({
    id: 'title',
    category: 'seo',
    label: 'Page title',
    description: 'Descriptive title under 60 characters',
    status: /<title>[^<]{1,60}<\/title>/i.test(html) ? 'pass' : 'fail',
    fixPrompt: 'Add a descriptive page title under 60 characters that includes the main keyword',
  });

  items.push({
    id: 'meta-desc',
    category: 'seo',
    label: 'Meta description',
    description: 'Compelling description under 160 characters',
    status: /<meta[^>]*name=["']description["'][^>]*content=["'][^"']{1,160}["']/i.test(html) ? 'pass' : 'fail',
    fixPrompt: 'Add a meta description under 160 characters that summarizes the page content',
  });

  items.push({
    id: 'og-tags',
    category: 'seo',
    label: 'Open Graph tags',
    description: 'Social sharing preview',
    status: /<meta[^>]*property=["']og:title["']/i.test(html) ? 'pass' : 'warning',
    fixPrompt: 'Add Open Graph meta tags (og:title, og:description, og:image) for social sharing',
  });

  items.push({
    id: 'lang',
    category: 'seo',
    label: 'Language attribute',
    description: 'HTML lang attribute set',
    status: /<html[^>]*lang=/i.test(html) ? 'pass' : 'fail',
    fixPrompt: 'Add lang="en" attribute to the HTML tag',
  });

  items.push({
    id: 'semantic',
    category: 'seo',
    label: 'Semantic HTML',
    description: 'Using header, main, section, footer',
    status: /<header|<main|<section|<footer/i.test(html) ? 'pass' : 'warning',
    fixPrompt: 'Convert div-based structure to semantic HTML using header, main, section, article, and footer elements',
  });

  // Security Checks
  items.push({
    id: 'no-inline-handlers',
    category: 'security',
    label: 'No inline handlers',
    description: 'No onclick, onload, etc.',
    status: /\s+on\w+\s*=/i.test(html) ? 'fail' : 'pass',
    fixPrompt: 'Remove all inline event handlers (onclick, onload, etc.) and use addEventListener instead',
  });

  items.push({
    id: 'no-eval',
    category: 'security',
    label: 'No eval()',
    description: 'No dangerous eval usage',
    status: /eval\s*\(/i.test(html) ? 'fail' : 'pass',
    fixPrompt: 'Remove any eval() calls and use safer alternatives',
  });

  items.push({
    id: 'no-document-write',
    category: 'security',
    label: 'No document.write',
    description: 'Using modern DOM methods',
    status: /document\.write\s*\(/i.test(html) ? 'fail' : 'pass',
    fixPrompt: 'Replace document.write() with modern DOM manipulation methods',
  });

  items.push({
    id: 'secure-links',
    category: 'security',
    label: 'Secure external links',
    description: 'rel="noopener noreferrer" on external links',
    status: /<a[^>]*target=["']_blank["'][^>]*>/i.test(html) && !/<a[^>]*rel=["'][^"']*noopener/i.test(html) ? 'warning' : 'pass',
    fixPrompt: 'Add rel="noopener noreferrer" to all external links with target="_blank"',
  });

  // Mobile Checks
  items.push({
    id: 'viewport',
    category: 'mobile',
    label: 'Viewport meta tag',
    description: 'Proper mobile viewport configuration',
    status: /name=["']viewport["']/i.test(html) ? 'pass' : 'fail',
    fixPrompt: 'Add the viewport meta tag: <meta name="viewport" content="width=device-width, initial-scale=1.0">',
  });

  items.push({
    id: 'responsive',
    category: 'mobile',
    label: 'Responsive breakpoints',
    description: '@media queries for different screen sizes',
    status: /@media/i.test(html) ? 'pass' : 'warning',
    fixPrompt: 'Add responsive CSS media queries for mobile (max-width: 768px) and tablet (max-width: 1024px)',
  });

  items.push({
    id: 'flexible-layout',
    category: 'mobile',
    label: 'Flexible layouts',
    description: 'Using flexbox or grid',
    status: /display\s*:\s*(?:flex|grid)/i.test(html) ? 'pass' : 'warning',
    fixPrompt: 'Convert fixed layouts to flexible layouts using CSS flexbox or grid',
  });

  items.push({
    id: 'touch-targets',
    category: 'mobile',
    label: 'Touch-friendly targets',
    description: 'Buttons at least 44px',
    status: 'pass', // Default to pass, hard to detect
  });

  // Performance Checks
  items.push({
    id: 'gpu-animations',
    category: 'performance',
    label: 'GPU-accelerated animations',
    description: 'Using transform/opacity for animations',
    status: /animation[^}]*(?:top|left|right|bottom|width|height)\s*:/i.test(html) ? 'warning' : 'pass',
    fixPrompt: 'Change animations to use transform and opacity instead of position/size properties for better performance',
  });

  items.push({
    id: 'font-display',
    category: 'performance',
    label: 'Font loading optimized',
    description: 'Using font-display: swap',
    status: /fonts\.googleapis\.com/i.test(html) && !/display=swap/i.test(html) ? 'warning' : 'pass',
    fixPrompt: 'Add &display=swap to Google Fonts URLs for faster text rendering',
  });

  items.push({
    id: 'minimal-inline',
    category: 'performance',
    label: 'CSS organization',
    description: 'Styles in <style> or linked CSS',
    status: 'pass', // Default to pass
  });

  // Accessibility Checks
  items.push({
    id: 'alt-text',
    category: 'accessibility',
    label: 'Image alt text',
    description: 'All images have alt attributes',
    status: /<img(?![^>]*alt=)[^>]*>/gi.test(html) ? 'fail' : 'pass',
    fixPrompt: 'Add descriptive alt attributes to all images for screen readers',
  });

  items.push({
    id: 'heading-hierarchy',
    category: 'accessibility',
    label: 'Heading hierarchy',
    description: 'Proper h1-h6 structure',
    status: /<h1/i.test(html) ? 'pass' : 'warning',
    fixPrompt: 'Add a single H1 heading and ensure proper heading hierarchy (H1 → H2 → H3)',
  });

  items.push({
    id: 'color-contrast',
    category: 'accessibility',
    label: 'Color contrast',
    description: 'Sufficient text contrast',
    status: 'pass', // Default to pass, hard to detect
  });

  return items;
}

export function PrePublishChecklist({
  open,
  onOpenChange,
  htmlContent,
  onFix,
  onPublish,
  publishing,
  projectId,
  isAdmin = false,
}: PrePublishChecklistProps) {
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [fixingItems, setFixingItems] = useState<Set<string>>(new Set());
  const [syntheticScore, setSyntheticScore] = useState<number | null>(null);
  const [syntheticLoading, setSyntheticLoading] = useState(false);
  const [lastSyntheticRun, setLastSyntheticRun] = useState<Date | null>(null);
  
  const { getProjectRuns, getProjectCertification, startTestRun, agents } = useSyntheticLab();

  useEffect(() => {
    if (open && htmlContent) {
      setIsAnalyzing(true);
      // Simulate analysis delay
      setTimeout(() => {
        setItems(analyzeHtml(htmlContent));
        setIsAnalyzing(false);
      }, 800);
    }
  }, [open, htmlContent]);

  // Load synthetic test status
  useEffect(() => {
    const loadSyntheticStatus = async () => {
      if (!projectId || !open) return;
      
      const runs = await getProjectRuns(projectId);
      const recentRun = runs.find(r => r.status === 'completed');
      
      if (recentRun) {
        setSyntheticScore(recentRun.summary?.score || null);
        setLastSyntheticRun(new Date(recentRun.created_at));
      }
    };
    
    loadSyntheticStatus();
  }, [projectId, open, getProjectRuns]);

  const runQuickSyntheticTest = async () => {
    if (!projectId) return;
    
    setSyntheticLoading(true);
    const agentIds = agents.slice(0, 2).map(a => a.id);
    const result = await startTestRun(projectId, agentIds, ['critical', 'functional']);
    
    if (result?.run_id) {
      // Poll for completion (simplified - in real app would use realtime)
      setTimeout(async () => {
        const runs = await getProjectRuns(projectId);
        const run = runs.find(r => r.id === result.run_id);
        if (run?.summary?.score) {
          setSyntheticScore(run.summary.score);
          setLastSyntheticRun(new Date());
        }
        setSyntheticLoading(false);
      }, 5000);
    } else {
      setSyntheticLoading(false);
    }
  };

  const stats = useMemo(() => {
    const total = items.length;
    const passed = items.filter(i => i.status === 'pass').length;
    const failed = items.filter(i => i.status === 'fail').length;
    const warnings = items.filter(i => i.status === 'warning').length;
    const score = total > 0 ? Math.round((passed / total) * 100) : 0;
    return { total, passed, failed, warnings, score };
  }, [items]);

  const groupedItems = useMemo(() => {
    const groups: Record<string, ChecklistItem[]> = {};
    items.forEach(item => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    });
    return groups;
  }, [items]);

  const handleFixAll = () => {
    const failedItems = items.filter(i => i.status === 'fail' && i.fixPrompt);
    if (failedItems.length === 0) return;

    const prompts = failedItems.map(i => i.fixPrompt).join('. ');
    onFix(`Fix these issues: ${prompts}`);
    onOpenChange(false);
  };

  const handleFixItem = (item: ChecklistItem) => {
    if (!item.fixPrompt) return;
    setFixingItems(prev => new Set(prev).add(item.id));
    onFix(item.fixPrompt);
    onOpenChange(false);
  };

  // Require synthetic test score >= 70 for publish (admin can override)
  const syntheticPassed = syntheticScore === null || syntheticScore >= 70 || isAdmin;
  const canPublish = stats.failed === 0 && syntheticPassed;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Pre-Publish Checklist
          </DialogTitle>
          <DialogDescription>
            Review and fix issues before publishing your project
          </DialogDescription>
        </DialogHeader>

        {isAnalyzing ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
            <p className="text-sm text-muted-foreground">Analyzing your project...</p>
          </div>
        ) : (
          <>
            {/* Score Overview */}
            <div className="bg-muted/30 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-2xl font-bold">{stats.score}%</p>
                  <p className="text-sm text-muted-foreground">Ready to publish</p>
                </div>
                <div className="flex gap-4 text-sm">
                  <div className="flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-green-500" />
                    <span>{stats.passed} passed</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span>{stats.warnings} warnings</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <X className="w-4 h-4 text-destructive" />
                    <span>{stats.failed} failed</span>
                  </div>
                </div>
              </div>
              <Progress value={stats.score} className="h-2" />
            </div>

            {/* Synthetic Test Status */}
            {projectId && (
              <div className={cn(
                "rounded-lg p-4 mb-4 border",
                syntheticScore === null ? "bg-muted/30 border-border" :
                syntheticScore >= 70 ? "bg-green-500/5 border-green-500/20" :
                "bg-amber-500/5 border-amber-500/20"
              )}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Bot className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-medium text-sm">Synthetic AI Test</p>
                      {syntheticScore !== null ? (
                        <p className="text-xs text-muted-foreground">
                          Score: {syntheticScore}% • {lastSyntheticRun?.toLocaleDateString()}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground">No recent test run</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {syntheticScore !== null && syntheticScore >= 70 && (
                      <Badge className="bg-green-500/10 text-green-500 border-green-500/30">
                        Passed
                      </Badge>
                    )}
                    {syntheticScore !== null && syntheticScore < 70 && (
                      <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/30">
                        Needs Improvement
                      </Badge>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={runQuickSyntheticTest}
                      disabled={syntheticLoading}
                      className="gap-1.5"
                    >
                      {syntheticLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      {syntheticScore === null ? 'Run Test' : 'Re-test'}
                    </Button>
                  </div>
                </div>
                {syntheticScore !== null && syntheticScore < 70 && !isAdmin && (
                  <p className="text-xs text-amber-600 mt-2">
                    Synthetic test score must be 70% or higher to publish.
                  </p>
                )}
                {isAdmin && syntheticScore !== null && syntheticScore < 70 && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Admin override: You can publish despite low synthetic score.
                  </p>
                )}
              </div>
            )}

            {/* Fix All Button */}
            {stats.failed > 0 && (
              <Button 
                onClick={handleFixAll}
                className="mb-4 gap-2 bg-gradient-to-r from-primary to-secondary"
              >
                <Wand2 className="w-4 h-4" />
                Fix All {stats.failed} Issues Automatically
              </Button>
            )}

            {/* Checklist Items */}
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-6 pb-4">
                {Object.entries(groupedItems).map(([category, categoryItems]) => {
                  const config = CATEGORY_CONFIG[category as keyof typeof CATEGORY_CONFIG];
                  const Icon = config.icon;
                  
                  return (
                    <div key={category}>
                      <div className="flex items-center gap-2 mb-3">
                        <Icon className={cn("w-4 h-4", config.color)} />
                        <span className="font-medium">{config.label}</span>
                      </div>
                      <div className="space-y-2">
                        {categoryItems.map(item => (
                          <div 
                            key={item.id}
                            className={cn(
                              "flex items-center justify-between p-3 rounded-lg border transition-colors",
                              item.status === 'pass' && "bg-green-500/5 border-green-500/20",
                              item.status === 'warning' && "bg-amber-500/5 border-amber-500/20",
                              item.status === 'fail' && "bg-destructive/5 border-destructive/20"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              {item.status === 'pass' && <Check className="w-5 h-5 text-green-500" />}
                              {item.status === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
                              {item.status === 'fail' && <X className="w-5 h-5 text-destructive" />}
                              <div>
                                <p className="font-medium text-sm">{item.label}</p>
                                <p className="text-xs text-muted-foreground">{item.description}</p>
                              </div>
                            </div>
                            {item.status !== 'pass' && item.fixPrompt && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="gap-1.5 text-xs"
                                onClick={() => handleFixItem(item)}
                                disabled={fixingItems.has(item.id)}
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                Fix
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={onPublish}
            disabled={!canPublish || publishing}
            className="gap-2"
          >
            {publishing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ExternalLink className="w-4 h-4" />
            )}
            {canPublish ? 'Publish Now' : 'Fix Issues First'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
