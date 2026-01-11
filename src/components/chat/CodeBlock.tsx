import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, ChevronDown, ChevronUp, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CodeBlockProps {
  code: string;
  language?: string;
  maxCollapsedLines?: number;
}

export function CodeBlock({ code, language, maxCollapsedLines = 15 }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  
  const lines = code.split("\n");
  const lineCount = lines.length;
  const shouldCollapse = lineCount > maxCollapsedLines;
  
  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  const displayCode = shouldCollapse && !expanded 
    ? lines.slice(0, maxCollapsedLines).join("\n")
    : code;
  
  const hiddenLines = lineCount - maxCollapsedLines;

  return (
    <div className="relative my-3 rounded-lg overflow-hidden bg-muted/50 border border-border group/code">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-muted/80 border-b border-border">
        <div className="flex items-center gap-2">
          {language && (
            <span className="text-xs text-muted-foreground font-mono">{language}</span>
          )}
          <span className="text-xs text-muted-foreground/60">
            {lineCount} {lineCount === 1 ? "line" : "lines"}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs gap-1 opacity-70 hover:opacity-100"
          onClick={handleCopy}
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-green-500" />
              <span className="text-green-500">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              Copy
            </>
          )}
        </Button>
      </div>
      
      {/* Code Content */}
      <div className={cn(
        "overflow-y-auto",
        shouldCollapse && !expanded ? "max-h-[250px]" : "max-h-[400px]"
      )}>
        <pre className="p-3 text-sm overflow-x-auto">
          <code className="font-mono text-foreground/90 whitespace-pre">{displayCode}</code>
        </pre>
      </div>
      
      {/* Expand/Collapse Footer */}
      {shouldCollapse && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground bg-muted/50 hover:bg-muted/80 border-t border-border transition-colors"
        >
          {expanded ? (
            <>
              <ChevronUp className="w-3 h-3" />
              Collapse code
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              Show {hiddenLines} more {hiddenLines === 1 ? "line" : "lines"}
            </>
          )}
        </button>
      )}
    </div>
  );
}
