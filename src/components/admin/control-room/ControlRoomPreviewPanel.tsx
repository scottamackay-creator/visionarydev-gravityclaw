import { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Code, 
  GitCompare, 
  Radio, 
  RefreshCw,
  MousePointer2,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ValidationResult } from '@/hooks/useChangeValidation';
import { useRealtimeFileSync } from '@/hooks/useRealtimeFileSync';
import { DeviceSelector, DeviceType } from '@/components/preview/DeviceFrame';

interface ControlRoomPreviewPanelProps {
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

type PreviewTab = 'live' | 'diff' | 'code';

const ERROR_CAPTURE_SCRIPT = `
<script>
(function() {
  window.onerror = function(msg, url, line, col, error) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({
        type: 'preview-error',
        error: { message: String(msg), line: line, col: col }
      }, '*');
    }
    return false;
  };
  window.addEventListener('message', function(e) {
    if (e.data?.type === 'enable-visual-edit') {
      document.body.style.cursor = 'crosshair';
      document.addEventListener('click', function handler(evt) {
        evt.preventDefault();
        evt.stopPropagation();
        const el = evt.target;
        const selector = el.id ? '#' + el.id : el.className ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase();
        window.parent.postMessage({
          type: 'element-selected',
          selector: selector,
          tagName: el.tagName,
          text: el.textContent?.substring(0, 50) || ''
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
    <div className="font-mono text-[10px]">
      {diffLines.map((line, idx) => (
        <div key={idx} className="flex">
          <span className="w-8 shrink-0 text-muted-foreground text-right pr-2 select-none border-r border-border">
            {line.lineNum}
          </span>
          <div className="flex-1 pl-2 overflow-x-auto">
            {line.type === 'same' && (
              <div className="text-foreground whitespace-pre">{line.before || ' '}</div>
            )}
            {line.type === 'removed' && (
              <div className="bg-destructive/20 text-destructive whitespace-pre">- {line.before}</div>
            )}
            {line.type === 'added' && (
              <div className="bg-green-500/20 text-green-600 dark:text-green-400 whitespace-pre">+ {line.after}</div>
            )}
            {line.type === 'modified' && (
              <>
                <div className="bg-destructive/20 text-destructive whitespace-pre">- {line.before}</div>
                <div className="bg-green-500/20 text-green-600 dark:text-green-400 whitespace-pre">+ {line.after}</div>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ControlRoomPreviewPanel({
  beforeCode,
  afterCode,
  componentName,
  componentPath,
  validationResult,
  isValidating,
  isStreaming,
  onRealtimeUpdate,
  onVisualEdit,
}: ControlRoomPreviewPanelProps) {
  const [activeTab, setActiveTab] = useState<PreviewTab>('live');
  const [deviceType, setDeviceType] = useState<DeviceType>('desktop');
  const [visualEditMode, setVisualEditMode] = useState(false);
  const [liveCode, setLiveCode] = useState<string | null>(afterCode || beforeCode);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const { isConnected, changeCount, resetChangeCount } = useRealtimeFileSync({
    filePaths: componentPath ? [componentPath] : undefined,
    onFileChange: (change) => {
      if (change.content && change.change_type !== 'DELETE') {
        setLiveCode(change.content);
        onRealtimeUpdate?.(change.content);
      }
    },
  });

  useEffect(() => {
    if (afterCode) {
      setLiveCode(afterCode);
    } else if (beforeCode) {
      setLiveCode(beforeCode);
    }
  }, [afterCode, beforeCode]);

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

  useEffect(() => {
    setPreviewError(null);
  }, [liveCode]);

  const buildPreviewHtml = useCallback((code: string | null): string => {
    if (!code) return '';
    
    const lowerCode = code.toLowerCase();
    if (lowerCode.includes('<!doctype') || lowerCode.includes('<html')) {
      if (code.includes('<head>')) {
        return code.replace('<head>', '<head>' + ERROR_CAPTURE_SCRIPT);
      }
      return ERROR_CAPTURE_SCRIPT + code;
    }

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
  <div class="preview-wrapper">${code}</div>
</body>
</html>`;
  }, [componentName]);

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

  const openInNewTab = () => {
    const html = buildPreviewHtml(liveCode);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const welcomeHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-zinc-950 text-white min-h-screen flex items-center justify-center">
  <div class="text-center p-8">
    <div class="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center mb-4">
      <svg class="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
      </svg>
    </div>
    <h1 class="text-lg font-bold mb-2">Live Preview</h1>
    <p class="text-zinc-400 text-sm">Select a component to preview</p>
  </div>
</body>
</html>`;

  const displayCode = liveCode || welcomeHtml;

  return (
    <div className="h-full flex flex-col bg-card">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-2 py-1.5 border-b border-border bg-muted/30 shrink-0">
        <div className="flex items-center gap-2">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as PreviewTab)}>
            <TabsList className="h-7 bg-background/50">
              <TabsTrigger value="live" className="h-6 px-2 text-[10px] gap-1">
                <Radio className="h-3 w-3" />
                Live
                <span className={cn(
                  "h-1.5 w-1.5 rounded-full transition-opacity",
                  isConnected ? "bg-green-500 animate-pulse opacity-100" : "opacity-0"
                )} />
              </TabsTrigger>
              <TabsTrigger value="diff" className="h-6 px-2 text-[10px] gap-1" disabled={!afterCode || !beforeCode}>
                <GitCompare className="h-3 w-3" />
                Diff
              </TabsTrigger>
              <TabsTrigger value="code" className="h-6 px-2 text-[10px] gap-1">
                <Code className="h-3 w-3" />
                Code
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {isStreaming && (
            <Badge variant="secondary" className="text-[10px] animate-pulse">
              <Loader2 className="h-2.5 w-2.5 mr-1 animate-spin" />
              Generating
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1">
          {activeTab === 'live' && (
            <>
              <DeviceSelector 
                value={deviceType} 
                onChange={setDeviceType}
                className="mr-1"
              />

              <Button
                variant={visualEditMode ? "secondary" : "ghost"}
                size="icon"
                onClick={() => {
                  setVisualEditMode(!visualEditMode);
                  if (!visualEditMode) enableVisualEditInIframe();
                }}
                className={cn("h-6 w-6", visualEditMode && "bg-primary/20 text-primary")}
                title="Click to edit elements"
              >
                <MousePointer2 className="h-3 w-3" />
              </Button>

              <Button variant="ghost" size="icon" onClick={handleRefresh} className="h-6 w-6" title="Refresh">
                <RefreshCw className="h-3 w-3" />
              </Button>

              <Button variant="ghost" size="icon" onClick={openInNewTab} className="h-6 w-6" title="Open in new tab">
                <ExternalLink className="h-3 w-3" />
              </Button>
            </>
          )}

          {changeCount > 0 && (
            <Button variant="ghost" size="sm" onClick={resetChangeCount} className="h-6 text-[10px] gap-1">
              <RefreshCw className="h-2.5 w-2.5" />
              {changeCount}
            </Button>
          )}
        </div>
      </div>

      {/* Preview Error */}
      {previewError && (
        <div className="px-2 py-1 bg-destructive/10 text-destructive text-[10px] border-b border-destructive/20 shrink-0">
          Error: {previewError}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'live' && (
          <div className="h-full flex items-center justify-center bg-zinc-950/50 p-2">
            <div 
              className={cn(
                "h-full w-full transition-all duration-300 rounded overflow-hidden bg-white shadow-lg",
                deviceType === 'mobile' && "max-w-[375px]",
                deviceType === 'tablet' && "max-w-[768px]"
              )}
            >
              <iframe
                key={refreshKey}
                ref={iframeRef}
                srcDoc={buildPreviewHtml(displayCode)}
                className={cn(
                  "w-full h-full border-0",
                  visualEditMode && "cursor-crosshair"
                )}
                sandbox="allow-scripts allow-same-origin"
                title="Preview"
              />
            </div>
          </div>
        )}

        {activeTab === 'diff' && beforeCode && afterCode && (
          <ScrollArea className="h-full">
            <div className="p-2">
              <DiffView before={beforeCode} after={afterCode} />
            </div>
          </ScrollArea>
        )}

        {activeTab === 'code' && (
          <ScrollArea className="h-full">
            <pre className="p-2 text-[10px] font-mono whitespace-pre-wrap">
              {displayCode}
            </pre>
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
