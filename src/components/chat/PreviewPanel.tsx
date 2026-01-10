import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { 
  Eye, 
  Code, 
  Sparkles, 
  Copy, 
  Check,
  Maximize2,
  Minimize2
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PreviewPanelProps {
  code?: string;
  className?: string;
}

export function PreviewPanel({ code, className }: PreviewPanelProps) {
  const [activeTab, setActiveTab] = useState<"preview" | "code">("preview");
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleCopy = async () => {
    if (code) {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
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

          <div className="flex items-center gap-2">
            {hasContent && activeTab === "code" && (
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
        <TabsContent value="preview" className="flex-1 m-0 overflow-hidden">
          {hasContent ? (
            <div className="w-full h-full p-4">
              <div className="w-full h-full rounded-lg border border-border bg-card overflow-hidden">
                <iframe
                  srcDoc={code}
                  className="w-full h-full"
                  title="Preview"
                  sandbox="allow-scripts"
                />
              </div>
            </div>
          ) : (
            <EmptyState />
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
    </div>
  );
}

function EmptyState() {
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
