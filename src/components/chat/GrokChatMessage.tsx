import { cn } from "@/lib/utils";
import { Bot, User, Copy, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ActionOptions, parseActionOptions } from "./ActionOptions";
import type { SkillMode } from "./SkillModeSelector";

interface GrokChatMessageProps {
  role: "user" | "assistant";
  content: string;
  persona?: SkillMode;
  isStreaming?: boolean;
  onActionSelect?: (action: string) => void;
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

export function GrokChatMessage({ 
  role, 
  content, 
  persona = "tutorial", 
  isStreaming,
  onActionSelect 
}: GrokChatMessageProps) {
  const [copied, setCopied] = useState(false);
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

  // Simple markdown-like rendering for code blocks
  const renderContent = (text: string) => {
    const parts = text.split(/(```[\s\S]*?```)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith("```") && part.endsWith("```")) {
        const codeContent = part.slice(3, -3);
        const lines = codeContent.split("\n");
        const language = lines[0]?.trim() || "";
        const code = language ? lines.slice(1).join("\n") : codeContent;

        return (
          <div key={index} className="relative my-3 rounded-lg overflow-hidden bg-muted/50 border border-border">
            {language && (
              <div className="flex items-center justify-between px-3 py-1.5 bg-muted/80 border-b border-border">
                <span className="text-xs text-muted-foreground font-mono">{language}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  onClick={() => navigator.clipboard.writeText(code)}
                >
                  <Copy className="w-3 h-3 mr-1" />
                  Copy
                </Button>
              </div>
            )}
            <pre className="p-3 overflow-x-auto text-sm">
              <code className="font-mono text-foreground/90">{code}</code>
            </pre>
          </div>
        );
      }

      // Handle inline code
      const inlineCodeParts = part.split(/(`[^`]+`)/g);
      return (
        <span key={index}>
          {inlineCodeParts.map((inlinePart, inlineIndex) => {
            if (inlinePart.startsWith("`") && inlinePart.endsWith("`")) {
              return (
                <code
                  key={inlineIndex}
                  className="px-1.5 py-0.5 rounded bg-muted/70 text-primary font-mono text-sm"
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
              return boldPart.split("\n").map((line, lineIndex, arr) => (
                <span key={`${inlineIndex}-${boldIndex}-${lineIndex}`}>
                  {line}
                  {lineIndex < arr.length - 1 && <br />}
                </span>
              ));
            });
          })}
        </span>
      );
    });
  };

  return (
    <div className={cn(
      "group flex gap-3 p-4 rounded-xl transition-colors",
      isUser
        ? "bg-muted/30 border border-border/50"
        : PERSONA_COLORS[persona]
    )}>
      {/* Avatar */}
      <div className={cn(
        "flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center",
        isUser ? "bg-primary/20 text-primary" : PERSONA_ICON_COLORS[persona]
      )}>
        {isUser ? (
          <User className="w-5 h-5" />
        ) : (
          <Bot className="w-5 h-5" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium text-foreground">
            {isUser ? "You" : `Grok ${persona === "tutorial" ? "Guide" : persona === "beginner" ? "Mentor" : persona === "pro" ? "Pro" : "Mad Scientist"}`}
          </span>
          {isStreaming && (
            <span className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
            </span>
          )}
        </div>
        <div className="text-foreground/90 leading-relaxed whitespace-pre-wrap break-words">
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

      {/* Copy button */}
      {!isUser && content && !isStreaming && (
        <Button
          variant="ghost"
          size="sm"
          className="opacity-0 group-hover:opacity-100 transition-opacity h-8 px-2"
          onClick={handleCopy}
        >
          {copied ? (
            <Check className="w-4 h-4 text-green-500" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
        </Button>
      )}
    </div>
  );
}
