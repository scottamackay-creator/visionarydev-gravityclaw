import { useState, useRef, useCallback, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Eye, 
  Code, 
  Sparkles, 
  Copy, 
  Check,
  Maximize2,
  Minimize2,
  Bug,
  RefreshCw,
  X,
  Smartphone,
  Tablet,
  Monitor,
  Cloud,
  Download,
  ExternalLink,
  Loader2,
  Wand2,
  Shield,
  MoreHorizontal,
  ArrowUp,
  MousePointer2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PreviewActionOverlay } from "./PreviewActionOverlay";
import { PreviewInteractionLayer } from "./PreviewInteractionLayer";
import { PrePublishChecklist } from "@/components/publish/PrePublishChecklist";

type DeviceSize = "mobile" | "tablet" | "desktop";

const DEVICE_SIZES: Record<DeviceSize, { width: string; label: string }> = {
  mobile: { width: "375px", label: "Mobile" },
  tablet: { width: "768px", label: "Tablet" },
  desktop: { width: "100%", label: "Desktop" },
};

interface PreviewPanelProps {
  code?: string;
  className?: string;
  onFeedback?: (message: string) => void;
  onPublish?: () => void;
  isPublished?: boolean;
  publishedUrl?: string | null;
  publishing?: boolean;
  isStreaming?: boolean;
  onGeneratePreview?: () => void;
  onError?: (message: string, stack?: string) => void;
  onElementSelected?: (selector: string, description: string) => void;
}

export function PreviewPanel({ 
  code, 
  className, 
  onFeedback,
  onPublish,
  isPublished,
  publishedUrl,
  publishing,
  isStreaming,
  onGeneratePreview,
  onError,
  onElementSelected
}: PreviewPanelProps) {
  const [activeTab, setActiveTab] = useState<"preview" | "code">("preview");
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showBugReport, setShowBugReport] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [deviceSize, setDeviceSize] = useState<DeviceSize>("desktop");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showActionOverlay, setShowActionOverlay] = useState(false);
  const [showPrePublishChecklist, setShowPrePublishChecklist] = useState(false);
  const [editModeEnabled, setEditModeEnabled] = useState(false);
  const [iframeError, setIframeError] = useState<{ message: string; line?: number } | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Listen for error and console messages from iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'preview-error') {
        const { error } = event.data;
        setIframeError({ message: error.message, line: error.line });
        if (onError) {
          onError(error.message, error.stack);
        }
      } else if (event.data?.type === 'preview-console') {
        // Console logs can be captured here if needed
        // Currently just passed through the iframe's console
      }
    };
    
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onError]);

  // Clear error when code changes
  useEffect(() => {
    setIframeError(null);
  }, [code]);

  // Handle element selection from preview
  const handleElementSelected = useCallback((selector: string, description: string) => {
    if (onElementSelected) {
      onElementSelected(selector, description);
    } else if (onFeedback) {
      onFeedback(`/edit ${selector} - ${description}`);
    }
    setEditModeEnabled(false);
  }, [onElementSelected, onFeedback]);

  const handleCopy = async () => {
    if (code) {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleSendFeedback = (prefix: string) => {
    if (feedbackText.trim() && onFeedback) {
      onFeedback(`${prefix}: ${feedbackText.trim()}`);
      setFeedbackText("");
      setShowBugReport(false);
    }
  };

  const handleDownload = () => {
    if (!code) return;
    
    const blob = new Blob([code], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "project.html";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Ensure the HTML is complete for proper iframe rendering
  // Also injects error capture script for better error handling
  const ensureCompleteHtml = useCallback((html: string): string => {
    if (!html.trim()) return "";
    
    const lowerHtml = html.toLowerCase();
    
    // Error capture script to catch JS errors in the preview
    const errorCaptureScript = `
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
  // Console log capture
  const originalConsole = { log: console.log, warn: console.warn, error: console.error, info: console.info };
  ['log', 'warn', 'error', 'info'].forEach(function(level) {
    console[level] = function() {
      originalConsole[level].apply(console, arguments);
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          type: 'preview-console',
          level: level,
          args: Array.from(arguments).map(function(a) { 
            try { return typeof a === 'object' ? JSON.stringify(a) : String(a); } 
            catch(e) { return String(a); }
          })
        }, '*');
      }
    };
  });
})();
</script>`;
    
    if (lowerHtml.includes("<!doctype") || lowerHtml.includes("<html")) {
      // Inject error capture script after <head> or at the start
      if (html.includes('<head>')) {
        return html.replace('<head>', '<head>' + errorCaptureScript);
      } else if (html.includes('<html')) {
        return html.replace(/<html[^>]*>/, '$&' + errorCaptureScript);
      }
      return errorCaptureScript + html;
    }
    
    if (html.includes("<")) {
      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview</title>
  ${errorCaptureScript}
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { 
      height: 100%;
      overflow: auto;
    }
    body { 
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      padding: 20px;
      min-height: 100%;
    }
  </style>
</head>
<body>
  ${html}
  <!-- VisionaryDev Badge -->
  <div id="vd-badge" style="position:fixed;bottom:8px;right:8px;font-size:10px;opacity:0.6;z-index:9999;text-align:right;font-family:system-ui,-apple-system,sans-serif;color:#666;transition:opacity 0.2s;">
    <div>© ${new Date().getFullYear()} Your Site</div>
    <a href="https://visionarydev.pro" target="_blank" rel="noopener noreferrer" style="color:#666;text-decoration:none;">Built with VisionaryDev.pro</a>
  </div>
  <style>#vd-badge:hover{opacity:1!important;}#vd-badge a:hover{text-decoration:underline;}</style>
</body>
</html>`;
    }
    
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview</title>
  ${errorCaptureScript}
  <style>
    html, body { 
      height: 100%;
      overflow: auto;
    }
    body { 
      font-family: system-ui, -apple-system, sans-serif;
      padding: 20px;
      white-space: pre-wrap;
      min-height: 100%;
    }
  </style>
</head>
<body>
  ${html}
  <!-- VisionaryDev Badge -->
  <div id="vd-badge" style="position:fixed;bottom:8px;right:8px;font-size:10px;opacity:0.6;z-index:9999;text-align:right;font-family:system-ui,-apple-system,sans-serif;color:#666;transition:opacity 0.2s;">
    <div>© ${new Date().getFullYear()} Your Site</div>
    <a href="https://visionarydev.pro" target="_blank" rel="noopener noreferrer" style="color:#666;text-decoration:none;">Built with VisionaryDev.pro</a>
  </div>
  <style>#vd-badge:hover{opacity:1!important;}#vd-badge a:hover{text-decoration:underline;}</style>
</body>
</html>`;
  }, []);

  const hasContent = !!code;

  return (
    <div className={cn(
      "flex flex-col h-full bg-background",
      isFullscreen && "fixed inset-0 z-50",
      className
    )}>
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "preview" | "code")} className="flex flex-col h-full">
        {/* Tab Header - Streamlined */}
        <div className="flex items-center justify-between px-2 py-1 border-b border-border/50 bg-card/30 shrink-0">
          <TabsList className="h-6 bg-muted/30">
            <TabsTrigger value="preview" className="gap-1 text-[10px] h-5 px-1.5">
              <Eye className="w-3 h-3" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="code" className="gap-1 text-[10px] h-5 px-1.5">
              <Code className="w-3 h-3" />
              Code
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-1">
            {hasContent && activeTab === "preview" && (
              <>
                {/* Device Size Dropdown */}
                <Select value={deviceSize} onValueChange={(v) => setDeviceSize(v as DeviceSize)}>
                  <SelectTrigger className="h-5 w-5 p-0 bg-transparent border-0 [&>svg:last-child]:hidden">
                    {deviceSize === "mobile" && <Smartphone className="w-3 h-3" />}
                    {deviceSize === "tablet" && <Tablet className="w-3 h-3" />}
                    {deviceSize === "desktop" && <Monitor className="w-3 h-3" />}
                  </SelectTrigger>
                  <SelectContent className="bg-popover">
                    <SelectItem value="mobile" className="text-xs">
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-3 h-3" />
                        Mobile
                      </div>
                    </SelectItem>
                    <SelectItem value="tablet" className="text-xs">
                      <div className="flex items-center gap-2">
                        <Tablet className="w-3 h-3" />
                        Tablet
                      </div>
                    </SelectItem>
                    <SelectItem value="desktop" className="text-xs">
                      <div className="flex items-center gap-2">
                        <Monitor className="w-3 h-3" />
                        Desktop
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>

                {/* Refresh */}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleRefresh}
                  className="h-5 w-5 p-0"
                >
                  <RefreshCw className="w-3 h-3" />
                </Button>

                {/* Modify */}
                <Button
                  variant={showActionOverlay ? "secondary" : "ghost"}
                  size="icon"
                  onClick={() => setShowActionOverlay(!showActionOverlay)}
                  className="h-5 w-5 p-0"
                  title="Modify"
                >
                  <Wand2 className="w-3 h-3" />
                </Button>

                {/* Click-to-Edit Toggle */}
                <Button
                  variant={editModeEnabled ? "secondary" : "ghost"}
                  size="icon"
                  onClick={() => setEditModeEnabled(!editModeEnabled)}
                  className={cn(
                    "h-5 w-5 p-0",
                    editModeEnabled && "bg-primary/20 text-primary"
                  )}
                  title="Click elements to edit"
                >
                  <MousePointer2 className="w-3 h-3" />
                </Button>

                {/* Publish/Live */}
                {onPublish && (
                  isPublished ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => publishedUrl && window.open(publishedUrl, "_blank")}
                      className="h-5 w-5 p-0 text-green-600"
                      title="View Live"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={onPublish}
                      disabled={publishing}
                      className="h-5 w-5 p-0"
                      title="Publish"
                    >
                      {publishing ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Cloud className="w-3 h-3" />
                      )}
                    </Button>
                  )
                )}

                {/* More Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-5 w-5 p-0">
                      <MoreHorizontal className="w-3 h-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 bg-popover">
                    <DropdownMenuItem 
                      onClick={() => setShowBugReport(!showBugReport)}
                      className="gap-2 text-xs"
                    >
                      <Bug className="w-3.5 h-3.5" />
                      Report Bug
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => onFeedback?.("I'd like to upgrade this feature")}
                      className="gap-2 text-xs"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      Request Upgrade
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleDownload} className="gap-2 text-xs">
                      <Download className="w-3.5 h-3.5" />
                      Download HTML
                    </DropdownMenuItem>
                    {onPublish && !isPublished && (
                      <DropdownMenuItem 
                        onClick={() => setShowPrePublishChecklist(true)}
                        className="gap-2 text-xs"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        Pre-Publish Check
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={() => setIsFullscreen(!isFullscreen)}
                      className="gap-2 text-xs"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                      {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}

            {hasContent && activeTab === "code" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                className="h-7 gap-1.5 text-xs"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </Button>
            )}

            {isFullscreen && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsFullscreen(false)}
                className="h-5 w-5 p-0"
              >
                <Minimize2 className="w-3 h-3" />
              </Button>
            )}
          </div>
        </div>

        {/* Tab Content */}
        <TabsContent value="preview" className="flex-1 m-0 overflow-hidden relative">
          {hasContent ? (
            <div className="w-full h-full p-1 relative">
              {/* Streaming Indicator */}
              {isStreaming && (
                <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5 bg-primary/90 text-primary-foreground px-2 py-0.5 rounded-full text-[10px] shadow-lg">
                  <div className="w-1 h-1 bg-white rounded-full animate-pulse" />
                  Updating...
                </div>
              )}

              {/* Bug Report Panel */}
              {showBugReport && (
                <div className="absolute top-3 left-3 right-3 z-10 rounded-lg border bg-destructive/5 border-destructive/20 p-3 shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Bug className="w-4 h-4 text-destructive" />
                      <span className="font-medium text-sm">Report a Bug</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => setShowBugReport(false)}
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  
                  <div className="flex gap-2">
                    <Input
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="Describe what's not working..."
                      className="flex-1 h-8 text-sm"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleSendFeedback("🐛 Bug Report");
                        }
                      }}
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSendFeedback("🐛 Bug Report")}
                      disabled={!feedbackText.trim()}
                      className="h-8"
                    >
                      Send
                    </Button>
                  </div>
                </div>
              )}

              {/* Preview Action Overlay */}
              <PreviewActionOverlay
                isVisible={showActionOverlay}
                onAction={(prompt) => {
                  if (onFeedback) onFeedback(prompt);
                  setShowActionOverlay(false);
                }}
                onClose={() => setShowActionOverlay(false)}
                isLoading={isStreaming}
              />

              {/* Click-to-Edit Interaction Layer */}
              <PreviewInteractionLayer
                enabled={editModeEnabled}
                onElementSelected={(selector, description, action) => {
                  handleElementSelected(selector, `${action}: ${description}`);
                }}
                onToggle={() => setEditModeEnabled(!editModeEnabled)}
                iframeRef={iframeRef}
              />

              {/* Preview Frame */}
              <div 
                className={cn(
                  "h-full rounded-lg border border-border/50 bg-white overflow-hidden mx-auto transition-all duration-200",
                  deviceSize !== "desktop" && "shadow-md",
                  isStreaming && "ring-2 ring-primary/20"
                )}
                style={{ 
                  width: DEVICE_SIZES[deviceSize].width,
                  maxWidth: "100%"
                }}
              >
                {/* Error overlay */}
                {iframeError && (
                  <div className="absolute inset-0 bg-destructive/10 backdrop-blur-sm z-10 flex items-center justify-center p-4">
                    <div className="bg-background border border-destructive/30 rounded-lg p-4 max-w-md shadow-lg">
                      <div className="flex items-center gap-2 text-destructive mb-2">
                        <Bug className="w-4 h-4" />
                        <span className="font-medium text-sm">Preview Error</span>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">{iframeError.message}</p>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setIframeError(null)}
                          className="text-xs h-7"
                        >
                          Dismiss
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            if (onFeedback) {
                              onFeedback(`Fix this error: ${iframeError.message}`);
                            }
                            setIframeError(null);
                          }}
                          className="text-xs h-7"
                        >
                          Auto-Fix
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
                
                <iframe
                  key={refreshKey}
                  ref={iframeRef}
                  srcDoc={ensureCompleteHtml(code || "")}
                  className="w-full h-full"
                  title="Preview"
                  sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
                  style={{ backgroundColor: 'white' }}
                  onLoad={() => {
                    // Iframe loaded successfully
                    setIframeError(null);
                  }}
                  onError={() => {
                    setIframeError({ message: 'Failed to load preview' });
                  }}
                />
              </div>
            </div>
          ) : (
            <EmptyState onGeneratePreview={onGeneratePreview} />
          )}
        </TabsContent>

        <TabsContent value="code" className="flex-1 m-0 overflow-hidden">
          {hasContent ? (
            <ScrollArea className="h-full">
              <pre className="p-4 text-sm font-mono text-foreground/80 whitespace-pre-wrap break-words">
                <code>{code}</code>
              </pre>
            </ScrollArea>
          ) : (
            <EmptyState />
          )}
        </TabsContent>
      </Tabs>

      {/* Pre-Publish Checklist Modal */}
      <PrePublishChecklist
        open={showPrePublishChecklist}
        onOpenChange={setShowPrePublishChecklist}
        htmlContent={code || ''}
        onFix={(prompt) => {
          if (onFeedback) onFeedback(prompt);
          setShowPrePublishChecklist(false);
        }}
        onPublish={() => {
          setShowPrePublishChecklist(false);
          if (onPublish) onPublish();
        }}
        publishing={publishing}
      />
    </div>
  );
}

function EmptyState({ onGeneratePreview }: { onGeneratePreview?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-6">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10 flex items-center justify-center mb-4 animate-pulse">
        <Sparkles className="w-8 h-8 text-primary/50" />
      </div>
      <h3 className="text-lg font-semibold mb-1.5 text-foreground/80">
        Your Creation Awaits
      </h3>
      <p className="text-sm text-muted-foreground max-w-xs mb-4">
        Start a conversation with the AI to generate code.
      </p>

      {onGeneratePreview && (
        <Button 
          onClick={onGeneratePreview}
          className="mb-4 gap-2"
          size="sm"
        >
          <Sparkles className="w-4 h-4" />
          Generate Preview
        </Button>
      )}
      
      <div className="bg-muted/20 rounded-lg p-3 max-w-sm text-left">
        <p className="text-xs font-medium text-foreground/70 mb-1.5">💡 Try asking:</p>
        <ul className="text-xs text-muted-foreground space-y-0.5">
          <li>"Build a modern landing page"</li>
          <li>"Create a pricing card with 3 tiers"</li>
          <li>"Design a login form"</li>
        </ul>
      </div>
    </div>
  );
}
