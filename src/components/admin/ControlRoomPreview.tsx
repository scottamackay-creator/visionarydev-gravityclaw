import { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Eye, 
  Code, 
  GitCompare, 
  Check, 
  X, 
  AlertTriangle, 
  Radio, 
  RefreshCw,
  Smartphone,
  Tablet,
  Monitor,
  MousePointer2,
  Maximize2,
  Minimize2,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ValidationResult } from '@/hooks/useChangeValidation';
import { useRealtimeFileSync } from '@/hooks/useRealtimeFileSync';
import { DeviceFrame, DeviceSelector, DeviceType } from '@/components/preview/DeviceFrame';

interface ControlRoomPreviewProps {
  beforeCode: string | null;
  afterCode: string | null;
  componentName: string | null;
  componentPath?: string;
  validationResult: ValidationResult | null;
  isValidating?: boolean;
  isStreaming?: boolean;
  onRealtimeUpdate?: (content: string) => void;
  onVisualEdit?: (selector: string, description: string) => void;
}

type PreviewTab = 'live' | 'diff' | 'code' | 'validation';
type PreviewMode = 'app' | 'code';

// Map component paths to app routes
const getRouteFromPath = (componentPath: string): string => {
  const pathMap: Record<string, string> = {
    'src/pages/Dashboard.tsx': '/dashboard',
    'src/pages/ChatBuilder.tsx': '/chat',
    'src/pages/Auth.tsx': '/auth',
    'src/pages/Landing.tsx': '/',
    'src/pages/Pricing.tsx': '/pricing',
    'src/pages/Account.tsx': '/account',
    'src/pages/Editor.tsx': '/editor',
    'src/pages/Marketplace.tsx': '/marketplace',
    'src/pages/admin/AdminDashboard.tsx': '/admin',
    'src/pages/admin/ControlRoom.tsx': '/admin/control-room',
    'src/pages/admin/SecurityDashboard.tsx': '/admin/security',
    'src/pages/admin/UserManagement.tsx': '/admin/users',
    'src/pages/admin/DevLab.tsx': '/admin/dev-lab',
  };
  return pathMap[componentPath] || '/';
};

// Error capture script for iframe
const ERROR_CAPTURE_SCRIPT = `
<script>
(function() {
  window.onerror = function(msg, url, line, col, error) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({
        type: 'preview-error',
        error: { message: String(msg), line: line, col: col, stack: error?.stack }
      }, '*');
    }
    return false;
  };
  window.addEventListener('unhandledrejection', function(event) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({
        type: 'preview-error',
        error: { message: 'Unhandled Promise Rejection: ' + event.reason }
      }, '*');
    }
  });
  // Element click handler for visual editing
  window.addEventListener('message', function(e) {
    if (e.data?.type === 'enable-visual-edit') {
      document.body.style.cursor = 'crosshair';
      document.addEventListener('click', function handler(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        const el = evt.target;
        const selector = el.id ? '#' + el.id : 
                        el.className ? '.' + el.className.split(' ')[0] : 
                        el.tagName.toLowerCase();
        const text = el.textContent?.substring(0, 50) || '';
        window.parent.postMessage({
          type: 'element-selected',
          selector: selector,
          tagName: el.tagName,
          text: text,
          rect: el.getBoundingClientRect()
        }, '*');
        document.body.style.cursor = 'default';
        document.removeEventListener('click', handler);
      }, { once: true, capture: true });
    }
  });
})();
</script>`;

function DiffView({ before, after }: { before: string; after: string }) {
  const beforeLines = before.split('\n');
  const afterLines = after.split('\n');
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
        <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
        <div>Validating changes...</div>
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

export function ControlRoomPreview({
  beforeCode,
  afterCode,
  componentName,
  componentPath,
  validationResult,
  isValidating,
  isStreaming,
  onRealtimeUpdate,
  onVisualEdit,
}: ControlRoomPreviewProps) {
  const [activeTab, setActiveTab] = useState<PreviewTab>('live');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('app');
  const [deviceType, setDeviceType] = useState<DeviceType>('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [visualEditMode, setVisualEditMode] = useState(false);
  const [liveCode, setLiveCode] = useState<string | null>(afterCode || beforeCode);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Get the live app URL for the selected component
  const liveAppUrl = componentPath 
    ? `${window.location.origin}${getRouteFromPath(componentPath)}`
    : window.location.origin;

  const { isConnected, changeCount, resetChangeCount } = useRealtimeFileSync({
    filePaths: componentPath ? [componentPath] : undefined,
    onFileChange: (change) => {
      if (change.content && change.change_type !== 'DELETE') {
        setLiveCode(change.content);
        onRealtimeUpdate?.(change.content);
      }
    },
  });

  // Update live code when afterCode changes
  useEffect(() => {
    if (afterCode) {
      setLiveCode(afterCode);
    } else if (beforeCode) {
      setLiveCode(beforeCode);
    }
  }, [afterCode, beforeCode]);

  // Listen for messages from iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'preview-error') {
        setPreviewError(event.data.error.message);
      } else if (event.data?.type === 'element-selected' && onVisualEdit) {
        onVisualEdit(event.data.selector, `Edit ${event.data.tagName}: "${event.data.text}"`);
        setVisualEditMode(false);
      }
    };
    
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onVisualEdit]);

  // Clear error when code changes
  useEffect(() => {
    setPreviewError(null);
  }, [liveCode]);

  // Build complete HTML for preview
  const buildPreviewHtml = useCallback((code: string | null): string => {
    if (!code) return '';
    
    // Check if it's already complete HTML
    const lowerCode = code.toLowerCase();
    if (lowerCode.includes('<!doctype') || lowerCode.includes('<html')) {
      // Inject error capture script
      if (code.includes('<head>')) {
        return code.replace('<head>', '<head>' + ERROR_CAPTURE_SCRIPT);
      }
      return ERROR_CAPTURE_SCRIPT + code;
    }

    // Wrap code in complete HTML structure
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview - ${componentName || 'Component'}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  ${ERROR_CAPTURE_SCRIPT}
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: system-ui, -apple-system, sans-serif;
      background: #0a0a0a;
      color: #fafafa;
      min-height: 100vh;
      padding: 1rem;
    }
  </style>
</head>
<body>
  <div class="preview-wrapper">
    ${code}
  </div>
</body>
</html>`;
  }, [componentName]);

  // Enable visual edit mode in iframe
  const enableVisualEditInIframe = useCallback(() => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ type: 'enable-visual-edit' }, '*');
    }
  }, []);

  useEffect(() => {
    if (visualEditMode) {
      enableVisualEditInIframe();
    }
  }, [visualEditMode, enableVisualEditInIframe]);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
    setPreviewError(null);
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      containerRef.current?.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
    setIsFullscreen(!isFullscreen);
  };

  const openInNewTab = () => {
    const html = buildPreviewHtml(liveCode);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Generate a welcome preview when no code is available
  const welcomeHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Control Room Preview</title>
  <script src="https://cdn.tailwindcss.com"></script>
  ${ERROR_CAPTURE_SCRIPT}
</head>
<body class="bg-zinc-950 text-white min-h-screen flex items-center justify-center">
  <div class="text-center p-8 max-w-lg">
    <div class="mb-6">
      <div class="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center mb-4">
        <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
        </svg>
      </div>
      <h1 class="text-2xl font-bold mb-2">Live Preview Ready</h1>
      <p class="text-zinc-400">Select a component from the left panel, then use the chat to make modifications.</p>
    </div>
    <div class="grid grid-cols-3 gap-3 text-xs">
      <div class="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
        <div class="text-violet-400 font-medium mb-1">1. Select</div>
        <div class="text-zinc-500">Pick a component</div>
      </div>
      <div class="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
        <div class="text-fuchsia-400 font-medium mb-1">2. Chat</div>
        <div class="text-zinc-500">Describe changes</div>
      </div>
      <div class="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
        <div class="text-pink-400 font-medium mb-1">3. Deploy</div>
        <div class="text-zinc-500">Push to live</div>
      </div>
    </div>
  </div>
</body>
</html>`;

  // Use welcome HTML if no code available
  const displayCode = liveCode || welcomeHtml;

  return (
    <div 
      ref={containerRef}
      className={cn(
        "h-full flex flex-col bg-card",
        isFullscreen && "fixed inset-0 z-50"
      )}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2">
          {/* Tab selector */}
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as PreviewTab)}>
            <TabsList className="h-7 bg-background/50">
              <TabsTrigger value="live" className="h-6 px-2 text-xs gap-1">
                <Radio className="h-3 w-3" />
                Live
                <span className={cn(
                  "h-1.5 w-1.5 rounded-full transition-opacity",
                  isConnected ? "bg-green-500 animate-pulse opacity-100" : "opacity-0"
                )} />
              </TabsTrigger>
              <TabsTrigger value="diff" className="h-6 px-2 text-xs gap-1">
                <GitCompare className="h-3 w-3" />
                Diff
              </TabsTrigger>
              <TabsTrigger value="code" className="h-6 px-2 text-xs gap-1">
                <Code className="h-3 w-3" />
                Code
              </TabsTrigger>
              <TabsTrigger value="validation" className="h-6 px-2 text-xs gap-1">
                <Check className="h-3 w-3" />
                Validate
                {validationResult && !validationResult.overall && (
                  <span className="h-1.5 w-1.5 bg-destructive rounded-full" />
                )}
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Streaming indicator */}
          {isStreaming && (
            <Badge variant="secondary" className="text-xs animate-pulse">
              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              Generating...
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1">
          {/* Device selector - only for live preview */}
          {activeTab === 'live' && (
            <>
              <DeviceSelector 
                value={deviceType} 
                onChange={setDeviceType}
                className="mr-2"
              />

              {/* Visual edit toggle */}
              <Button
                variant={visualEditMode ? "secondary" : "ghost"}
                size="icon"
                onClick={() => {
                  setVisualEditMode(!visualEditMode);
                  if (!visualEditMode) {
                    enableVisualEditInIframe();
                  }
                }}
                className={cn("h-7 w-7", visualEditMode && "bg-primary/20 text-primary")}
                title="Click to edit elements"
              >
                <MousePointer2 className="h-3.5 w-3.5" />
              </Button>

              {/* Refresh */}
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRefresh}
                className="h-7 w-7"
                title="Refresh preview"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>

              {/* Open in new tab */}
              <Button
                variant="ghost"
                size="icon"
                onClick={openInNewTab}
                className="h-7 w-7"
                title="Open in new tab"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </>
          )}

          {/* Change count */}
          {changeCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={resetChangeCount}
              className="h-7 text-xs gap-1"
            >
              <RefreshCw className="h-3 w-3" />
              {changeCount}
            </Button>
          )}

          {/* Fullscreen */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleFullscreen}
            className="h-7 w-7"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>

      {/* Content area */}
      <div className="flex-1 overflow-hidden">
        {/* Live Preview */}
        {activeTab === 'live' && (
          <div className="h-full flex flex-col bg-zinc-950/50">
            {/* Mode toggle bar */}
            <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border/50 bg-background/30">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Preview:</span>
              <div className="flex items-center gap-1 bg-background/50 rounded p-0.5">
                <Button
                  variant={previewMode === 'app' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setPreviewMode('app')}
                  className="h-5 px-2 text-[10px]"
                >
                  Live App
                </Button>
                <Button
                  variant={previewMode === 'code' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setPreviewMode('code')}
                  className="h-5 px-2 text-[10px]"
                >
                  Code Render
                </Button>
              </div>
              {previewMode === 'app' && (
                <span className="text-[10px] text-muted-foreground ml-auto truncate max-w-[200px]">
                  {componentPath ? getRouteFromPath(componentPath) : '/'}
                </span>
              )}
            </div>
            
            {/* Preview content */}
            <div className="flex-1 flex items-center justify-center p-4 overflow-auto">
              <DeviceFrame device={deviceType} showFrame={deviceType !== 'desktop'}>
                <div className="relative w-full h-full">
                  {previewError && (
                    <div className="absolute top-0 left-0 right-0 bg-destructive/90 text-destructive-foreground text-xs p-2 z-10">
                      <AlertTriangle className="h-3 w-3 inline mr-1" />
                      {previewError}
                    </div>
                  )}
                  {visualEditMode && (
                    <div className="absolute top-0 left-0 right-0 bg-primary/90 text-primary-foreground text-xs p-1.5 z-10 text-center">
                      <MousePointer2 className="h-3 w-3 inline mr-1" />
                      Click any element to edit
                    </div>
                  )}
                  {previewMode === 'app' ? (
                    <iframe
                      ref={iframeRef}
                      key={`app-${refreshKey}`}
                      src={liveAppUrl}
                      className="w-full h-full border-0 bg-background"
                      title="Live App Preview"
                    />
                  ) : (
                    <iframe
                      ref={iframeRef}
                      key={`code-${refreshKey}`}
                      srcDoc={buildPreviewHtml(displayCode)}
                      className="w-full h-full border-0 bg-white"
                      title="Code Preview"
                      sandbox="allow-scripts allow-same-origin"
                    />
                  )}
                </div>
              </DeviceFrame>
            </div>
          </div>
        )}

        {/* Diff View */}
        {activeTab === 'diff' && (
          <ScrollArea className="h-full">
            {beforeCode && afterCode ? (
              <div className="p-4">
                <DiffView before={beforeCode} after={afterCode} />
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
                <p>Make changes to see the diff</p>
              </div>
            )}
          </ScrollArea>
        )}

        {/* Code View */}
        {activeTab === 'code' && (
          <ScrollArea className="h-full">
            <pre className="p-4 font-mono text-xs whitespace-pre-wrap">
              {displayCode}
            </pre>
          </ScrollArea>
        )}

        {/* Validation */}
        {activeTab === 'validation' && (
          <ScrollArea className="h-full">
            <ValidationPanel result={validationResult} isValidating={isValidating} />
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
