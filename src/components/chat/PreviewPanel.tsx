import { useState, useRef, useCallback } from "react";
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
  const iframeRef = useRef<HTMLIFrameElement>(null);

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
  const ensureCompleteHtml = (html: string): string => {
    if (!html.trim()) return "";
    
    const lowerHtml = html.toLowerCase();
    if (lowerHtml.includes("<!doctype") || lowerHtml.includes("<html")) {
      return html;
    }
    
    if (html.includes("<")) {
      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      padding: 20px;
    }
  </style>
</head>
<body>
  ${html}
</body>
</html>`;
    }
    
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview</title>
  <style>
    body { 
      font-family: system-ui, -apple-system, sans-serif;
      padding: 20px;
      white-space: pre-wrap;
    }
  </style>
</head>
<body>${html}</body>
</html>`;
  };

  const hasContent = !!code;

  return (
    <div className={cn(
      "flex flex-col h-full bg-background",
      isFullscreen && "fixed inset-0 z-50",
      className
    )}>
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "preview" | "code")} className="flex flex-col h-full">
        {/* Tab Header - Streamlined */}
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/50 bg-card/30 shrink-0">
          <TabsList className="h-8 bg-muted/30">
            <TabsTrigger value="preview" className="gap-1.5 text-xs h-7 px-2">
              <Eye className="w-3.5 h-3.5" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="code" className="gap-1.5 text-xs h-7 px-2">
              <Code className="w-3.5 h-3.5" />
              Code
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-1">
            {hasContent && activeTab === "preview" && (
              <>
                {/* Device Size Dropdown */}
                <Select value={deviceSize} onValueChange={(v) => setDeviceSize(v as DeviceSize)}>
                  <SelectTrigger className="h-7 w-24 text-xs bg-transparent border-0 gap-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover">
                    <SelectItem value="mobile" className="text-xs">
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-3.5 h-3.5" />
                        Mobile
                      </div>
                    </SelectItem>
                    <SelectItem value="tablet" className="text-xs">
                      <div className="flex items-center gap-2">
                        <Tablet className="w-3.5 h-3.5" />
                        Tablet
                      </div>
                    </SelectItem>
                    <SelectItem value="desktop" className="text-xs">
                      <div className="flex items-center gap-2">
                        <Monitor className="w-3.5 h-3.5" />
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
                  className="h-7 w-7"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </Button>

                {/* Modify */}
                <Button
                  variant={showActionOverlay ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setShowActionOverlay(!showActionOverlay)}
                  className="h-7 gap-1.5 text-xs px-2"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Modify</span>
                </Button>

                {/* Click-to-Edit Toggle */}
                <Button
                  variant={editModeEnabled ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setEditModeEnabled(!editModeEnabled)}
                  className={cn(
                    "h-7 gap-1.5 text-xs px-2",
                    editModeEnabled && "bg-primary/20 text-primary"
                  )}
                  title="Click elements to edit"
                >
                  <MousePointer2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Select</span>
                </Button>

                {/* Publish/Live */}
                {onPublish && (
                  isPublished ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => publishedUrl && window.open(publishedUrl, "_blank")}
                      className="h-7 gap-1.5 text-xs text-green-600 px-2"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Live</span>
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={onPublish}
                      disabled={publishing}
                      className="h-7 gap-1.5 text-xs px-2"
                    >
                      {publishing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Cloud className="w-3.5 h-3.5" />
                      )}
                      <span className="hidden sm:inline">Publish</span>
                    </Button>
                  )
                )}

                {/* More Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <MoreHorizontal className="w-3.5 h-3.5" />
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
                className="h-7 w-7"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Tab Content */}
        <TabsContent value="preview" className="flex-1 m-0 overflow-hidden relative">
          {hasContent ? (
            <div className="w-full h-full p-3 relative">
              {/* Streaming Indicator */}
              {isStreaming && (
                <div className="absolute top-5 right-5 z-10 flex items-center gap-2 bg-primary/90 text-primary-foreground px-2.5 py-1 rounded-full text-xs shadow-lg">
                  <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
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
                <iframe
                  key={refreshKey}
                  ref={iframeRef}
                  srcDoc={ensureCompleteHtml(code || "")}
                  className="w-full h-full"
                  title="Preview"
                  sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
                  style={{ backgroundColor: 'white' }}
                  onLoad={() => {
                    if (iframeRef.current && onError) {
                      try {
                        const iframeWindow = iframeRef.current.contentWindow;
                        if (iframeWindow) {
                          iframeWindow.onerror = (message) => {
                            onError(String(message));
                            return false;
                          };
                        }
                      } catch (e) {
                        // Cross-origin restrictions
                      }
                    }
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
