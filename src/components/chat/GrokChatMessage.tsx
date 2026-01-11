import { cn } from "@/lib/utils";
import { Bot, User, Copy, Check, RotateCcw, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ActionOptions, parseActionOptions } from "./ActionOptions";
import { CodeBlock } from "./CodeBlock";
import type { SkillMode } from "./SkillModeSelector";

interface GrokChatMessageProps {
  role: "user" | "assistant";
  content: string;
  persona?: SkillMode;
  isStreaming?: boolean;
  onActionSelect?: (action: string) => void;
  timestamp?: string;
  onRetry?: () => void;
}

const PERSONA_COLORS: Record<SkillMode, string> = {
  tutorial: "border-emerald-500/30 bg-emerald-500/5",
  beginner: "border-blue-500/30 bg-blue-500/5",
  pro: "border-orange-500/30 bg-orange-500/5",
  mad: "border-purple-500/30 bg-purple-500/5",
};

const PERSONA_ICON_COLORS: Record<SkillMode, string> = {
  tutorial: "bg-emerald-500/20 text-emerald-400",
  beginner: "bg-blue-500/20 text-blue-400",
  pro: "bg-orange-500/20 text-orange-400",
  mad: "bg-purple-500/20 text-purple-400",
};

const MAX_TEXT_LENGTH = 800;

export function GrokChatMessage({ 
  role, 
  content, 
  persona = "tutorial", 
  isStreaming,
  onActionSelect,
  timestamp,
  onRetry
}: GrokChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const [textExpanded, setTextExpanded] = useState(false);
  const isUser = role === "user";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Parse action options from assistant messages
  const { cleanContent, options } = isUser || isStreaming 
    ? { cleanContent: content, options: [] }
    : parseActionOptions(content);

  // Render content with code blocks
  const renderContent = (text: string) => {
    const parts = text.split(/(```[\s\S]*?```)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const codeContent = part.slice(3, -3);
        const lines = codeContent.split("\n");
        const language = lines[0]?.trim() || "";
        const code = language ? lines.slice(1).join("\n") : codeContent;

        return (
          <CodeBlock 
            key={index} 
            code={code} 
            language={language || undefined}
            maxCollapsedLines={15}
          />
        );
      }

      // Handle inline code and text formatting
      const inlineCodeParts = part.split(/(`[^`]+`)/g);
      
      // Check if this text segment is long and should be collapsible
      const plainText = part.replace(/`[^`]+`/g, "").replace(/\*\*[^*]+\*\*/g, "");
      const isLongText = plainText.length > MAX_TEXT_LENGTH && !isStreaming;
      const shouldTruncate = isLongText && !textExpanded;
      
      return (
        <span key={index}>
          {inlineCodeParts.map((inlinePart, inlineIndex) => {
            if (inlinePart.startsWith("`") && inlinePart.endsWith("`")) {
              return (
              <code
                  key={inlineIndex}
                  className="px-1.5 py-0.5 rounded bg-muted/70 text-primary font-mono text-sm break-all max-w-full inline-block"
                >
                  {inlinePart.slice(1, -1)}
                </code>
              );
            }
            // Handle bold text
            const boldParts = inlinePart.split(/(\*\*[^*]+\*\*)/g);
            return boldParts.map((boldPart, boldIndex) => {
              if (boldPart.startsWith("**") && boldPart.endsWith("**")) {
                return (
                  <strong key={`${inlineIndex}-${boldIndex}`} className="font-semibold">
                    {boldPart.slice(2, -2)}
                  </strong>
                );
              }
              // Handle line breaks
              const lineContent = boldPart.split("\n").map((line, lineIndex, arr) => (
                <span key={`${inlineIndex}-${boldIndex}-${lineIndex}`}>
                  {shouldTruncate && lineIndex > 5 ? null : line}
                  {lineIndex < arr.length - 1 && !shouldTruncate && <br />}
                </span>
              ));
              return lineContent;
            });
          })}
          
          {/* Show expand/collapse for long text */}
          {isLongText && (
            <button
              onClick={() => setTextExpanded(!textExpanded)}
              className="inline-flex items-center gap-1 ml-1 text-xs text-primary hover:underline"
            >
              {textExpanded ? (
                <>
                  <ChevronUp className="w-3 h-3" />
                  Show less
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3" />
                  Read more
                </>
              )}
            </button>
          )}
        </span>
      );
    });
  };

  return (
    <div className={cn(
      "group flex gap-3 p-3 sm:p-4 rounded-xl transition-colors max-w-full min-w-0 overflow-hidden",
      isUser
        ? "bg-muted/30 border border-border/50"
        : PERSONA_COLORS[persona]
    )}>
      {/* Avatar */}
      <div className={cn(
        "flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center",
        isUser ? "bg-primary/20 text-primary" : PERSONA_ICON_COLORS[persona]
      )}>
        {isUser ? (
          <User className="w-4 h-4 sm:w-5 sm:h-5" />
        ) : (
          <Bot className="w-4 h-4 sm:w-5 sm:h-5" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 max-w-full overflow-hidden">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium text-foreground">
            {isUser ? "You" : `Grok ${persona === "tutorial" ? "Guide" : persona === "beginner" ? "Mentor" : persona === "pro" ? "Pro" : "Mad Scientist"}`}
          </span>
          {timestamp && (
            <span className="text-xs text-muted-foreground/60">
              {timestamp}
            </span>
          )}
          {isStreaming && (
            <span className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
            </span>
          )}
        </div>
        <div className="text-foreground/90 leading-relaxed break-words overflow-hidden" style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
          {renderContent(cleanContent)}
          {isStreaming && content && (
            <span className="inline-block w-2 h-4 ml-0.5 bg-primary/80 animate-pulse" />
          )}
        </div>

        {/* Action Options */}
        {!isUser && !isStreaming && options.length > 0 && onActionSelect && (
          <ActionOptions 
            options={options} 
            onSelect={onActionSelect} 
          />
        )}
      </div>

      {/* Action buttons - visible on hover */}
      {!isStreaming && content && (
        <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={handleCopy}
            title="Copy message"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </Button>
          {!isUser && onRetry && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={onRetry}
              title="Regenerate response"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
