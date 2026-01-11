import { useState, useRef, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Eye, 
  Code, 
  Sparkles, 
  Copy, 
  Check,
  Maximize2,
  Minimize2,
  Bug,
  ArrowUp,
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
  Shield
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PreviewActionOverlay } from "./PreviewActionOverlay";
import { PrePublishChecklist } from "@/components/publish/PrePublishChecklist";

type DeviceSize = "mobile" | "tablet" | "desktop";

const DEVICE_SIZES: Record<DeviceSize, { width: string; icon: typeof Smartphone }> = {
  mobile: { width: "375px", icon: Smartphone },
  tablet: { width: "768px", icon: Tablet },
  desktop: { width: "100%", icon: Monitor },
};

const QUICK_FIXES = [
  "Fix this button",
  "Add more spacing",
  "Change colors",
  "Make it responsive",
];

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
  onError
}: PreviewPanelProps) {
  const [activeTab, setActiveTab] = useState<"preview" | "code">("preview");
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showBugReport, setShowBugReport] = useState(false);
  const [showUpgradeRequest, setShowUpgradeRequest] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [deviceSize, setDeviceSize] = useState<DeviceSize>("desktop");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showActionOverlay, setShowActionOverlay] = useState(false);
  const [showPrePublishChecklist, setShowPrePublishChecklist] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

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
      setShowUpgradeRequest(false);
    }
  };

  const handleQuickFix = (fix: string) => {
    if (onFeedback) {
      onFeedback(`Quick fix: ${fix}`);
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
    
    // Check if it's already a complete HTML document
    const lowerHtml = html.toLowerCase();
    if (lowerHtml.includes("<!doctype") || lowerHtml.includes("<html")) {
      return html;
    }
    
    // Check if it looks like a snippet (has tags)
    if (html.includes("<")) {
      // Wrap in a basic HTML structure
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
    
    // Plain text - wrap it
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
        {/* Tab Header */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-card/50 shrink-0">
          <TabsList className="h-9 bg-muted/50">
            <TabsTrigger value="preview" className="gap-2 text-sm">
              <Eye className="w-4 h-4" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="code" className="gap-2 text-sm">
              <Code className="w-4 h-4" />
              Code
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-1">
            {/* Device Size Toggles */}
            {hasContent && activeTab === "preview" && (
              <div className="flex items-center gap-1 mr-2 border-r border-border pr-2">
                {(Object.entries(DEVICE_SIZES) as [DeviceSize, typeof DEVICE_SIZES.mobile][]).map(([size, config]) => (
                  <Button
                    key={size}
                    variant={deviceSize === size ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setDeviceSize(size)}
                    className="h-8 w-8 p-0"
                    title={size.charAt(0).toUpperCase() + size.slice(1)}
                  >
                    <config.icon className="w-4 h-4" />
                  </Button>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            {hasContent && activeTab === "preview" && (
              <>
                {/* Quick Modify Toggle */}
                <Button
                  variant={showActionOverlay ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setShowActionOverlay(!showActionOverlay)}
                  className="h-8 gap-2"
                  title="Quick Modifications"
                >
                  <Wand2 className="w-4 h-4" />
                  <span className="hidden md:inline">Modify</span>
                </Button>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRefresh}
                  className="h-8 w-8 p-0"
                  title="Refresh Preview"
                >
                  <RefreshCw className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowBugReport(!showBugReport);
                    setShowUpgradeRequest(false);
                  }}
                  className={cn("h-8 w-8 p-0", showBugReport && "bg-destructive/10 text-destructive")}
                  title="Report Bug"
                >
                  <Bug className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowUpgradeRequest(!showUpgradeRequest);
                    setShowBugReport(false);
                  }}
                  className={cn("h-8 w-8 p-0", showUpgradeRequest && "bg-primary/10 text-primary")}
                  title="Request Upgrade"
                >
                  <ArrowUp className="w-4 h-4" />
                </Button>
                
                {/* Download Button */}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDownload}
                  className="h-8 w-8 p-0"
                  title="Download HTML"
                >
                  <Download className="w-4 h-4" />
                </Button>

                {/* Publish Button (if callback provided) */}
                {onPublish && (
                  <>
                    {isPublished ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => publishedUrl && window.open(publishedUrl, "_blank")}
                        className="h-8 gap-2 text-green-600"
                        title="View Published Site"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span className="hidden md:inline">Live</span>
                      </Button>
                    ) : (
                      <>
                        {/* Pre-Publish Check Button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowPrePublishChecklist(true)}
                          className="h-8 gap-2"
                          title="Pre-Publish Checklist"
                        >
                          <Shield className="w-4 h-4" />
                          <span className="hidden md:inline">Check</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={onPublish}
                          disabled={publishing}
                          className="h-8 gap-2"
                          title="Publish to Web"
                        >
                          {publishing ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Cloud className="w-4 h-4" />
                          )}
                          <span className="hidden md:inline">Publish</span>
                        </Button>
                      </>
                    )}
                  </>
                )}
              </>
            )}

            {hasContent && activeTab === "code" && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDownload}
                  className="h-8 gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopy}
                  className="h-8 gap-2"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-green-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy
                    </>
                  )}
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="h-8 w-8 p-0"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Tab Content */}
        <TabsContent value="preview" className="flex-1 m-0 overflow-hidden relative">
          {hasContent ? (
            <div className="w-full h-full p-4 relative">
              {/* Streaming Indicator */}
              {isStreaming && (
                <div className="absolute top-6 right-6 z-10 flex items-center gap-2 bg-primary/90 text-primary-foreground px-3 py-1.5 rounded-full text-xs shadow-lg">
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  Updating live...
                </div>
              )}

              {/* Feedback Panel */}
              {(showBugReport || showUpgradeRequest) && (
                <div className={cn(
                  "absolute top-4 left-4 right-4 z-10 rounded-lg border p-4 shadow-lg",
                  showBugReport ? "bg-destructive/5 border-destructive/20" : "bg-primary/5 border-primary/20"
                )}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {showBugReport ? (
                        <>
                          <Bug className="w-4 h-4 text-destructive" />
                          <span className="font-medium text-sm">Report a Bug</span>
                        </>
                      ) : (
                        <>
                          <ArrowUp className="w-4 h-4 text-primary" />
                          <span className="font-medium text-sm">Request an Upgrade</span>
                        </>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={() => {
                        setShowBugReport(false);
                        setShowUpgradeRequest(false);
                      }}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="flex gap-2 mb-3">
                    <Input
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder={showBugReport ? "Describe what's not working..." : "What would you like to improve?"}
                      className="flex-1 h-9 text-sm"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleSendFeedback(showBugReport ? "🐛 Bug Report" : "⬆️ Upgrade Request");
                        }
                      }}
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSendFeedback(showBugReport ? "🐛 Bug Report" : "⬆️ Upgrade Request")}
                      disabled={!feedbackText.trim()}
                      className="h-9"
                    >
                      Send
                    </Button>
                  </div>

                  {/* Quick Fixes */}
                  <div className="flex flex-wrap gap-2">
                    {QUICK_FIXES.map((fix) => (
                      <Button
                        key={fix}
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => handleQuickFix(fix)}
                      >
                        {fix}
                      </Button>
                    ))}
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

              {/* Preview Frame */}
              <div 
                className={cn(
                  "h-full rounded-lg border border-border bg-white overflow-hidden mx-auto transition-all duration-300",
                  deviceSize !== "desktop" && "shadow-lg",
                  isStreaming && "ring-2 ring-primary/30 ring-offset-2"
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
                    // Setup error listeners on iframe load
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
    <div className="flex flex-col items-center justify-center h-full text-center p-8">
      <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10 flex items-center justify-center mb-6 animate-pulse">
        <Sparkles className="w-12 h-12 text-primary/50" />
      </div>
      <h3 className="text-xl font-semibold mb-2 text-foreground/80">
        Your Creation Awaits
      </h3>
      <p className="text-muted-foreground max-w-sm mb-6">
        Start a conversation with the AI to generate code. 
        Your preview will appear here in real-time.
      </p>

      {/* Generate Preview Button */}
      {onGeneratePreview && (
        <Button 
          onClick={onGeneratePreview}
          className="mb-6 gap-2"
          variant="default"
        >
          <Sparkles className="w-4 h-4" />
          Generate Preview
        </Button>
      )}
      
      {/* Helpful prompts */}
      <div className="bg-muted/30 rounded-lg p-4 max-w-md text-left">
        <p className="text-sm font-medium text-foreground/80 mb-2">💡 Try asking:</p>
        <ul className="text-sm text-muted-foreground space-y-1">
          <li>"Build a modern landing page with a hero section"</li>
          <li>"Create a pricing card with 3 tiers"</li>
          <li>"Design a login form with dark mode"</li>
        </ul>
      </div>

      <div className="mt-8 grid grid-cols-3 gap-4 text-xs text-muted-foreground">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-muted/50 flex items-center justify-center">
            <Code className="w-5 h-5" />
          </div>
          <span>HTML/CSS</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-muted/50 flex items-center justify-center">
            <Eye className="w-5 h-5" />
          </div>
          <span>Live Preview</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-muted/50 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <span>AI Generated</span>
        </div>
      </div>
    </div>
  );
}
