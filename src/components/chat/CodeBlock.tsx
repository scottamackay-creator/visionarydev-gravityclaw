import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, ChevronDown, ChevronUp, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import DOMPurify from "dompurify";
import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import json from "highlight.js/lib/languages/json";
import bash from "highlight.js/lib/languages/bash";
import markdown from "highlight.js/lib/languages/markdown";
import sql from "highlight.js/lib/languages/sql";
import python from "highlight.js/lib/languages/python";

// Register common languages once (module scope)
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("html", xml);
hljs.registerLanguage("css", css);
hljs.registerLanguage("json", json);
hljs.registerLanguage("bash", bash);
hljs.registerLanguage("shell", bash);
hljs.registerLanguage("markdown", markdown);
hljs.registerLanguage("sql", sql);
hljs.registerLanguage("python", python);

const LANGUAGE_ALIASES: Record<string, string> = {
  js: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  html: "xml",
  xml: "xml",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  md: "markdown",
};

function normalizeLanguage(language?: string) {
  const raw = (language ?? "").trim().toLowerCase();
  if (!raw) return undefined;
  return LANGUAGE_ALIASES[raw] ?? raw;
}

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

  const displayCode = shouldCollapse && !expanded ? lines.slice(0, maxCollapsedLines).join("\n") : code;

  const hiddenLines = lineCount - maxCollapsedLines;
  const normalizedLanguage = normalizeLanguage(language);

  // Sanitize highlighted code output for safety - only allow span tags with class attributes
  const sanitizeHighlightedCode = (html: string): string => {
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['span'],
      ALLOWED_ATTR: ['class'],
    });
  };

  const highlightedHtml = useMemo(() => {
    try {
      let html: string;
      if (normalizedLanguage && hljs.getLanguage(normalizedLanguage)) {
        html = hljs.highlight(displayCode, { language: normalizedLanguage }).value;
      } else {
        html = hljs.highlightAuto(displayCode).value;
      }
      // Apply DOMPurify sanitization as a secondary safety layer
      return sanitizeHighlightedCode(html);
    } catch {
      // Fallback: render plain text (escaped by React)
      return undefined;
    }
  }, [displayCode, normalizedLanguage]);

  return (
    <div className="relative my-3 w-full max-w-full min-w-0 overflow-hidden rounded-lg border border-border bg-muted/50 group/code">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-2 sm:px-3 py-1.5 bg-muted/80 border-b border-border">
        <div className="flex items-center gap-2 min-w-0 overflow-hidden">
          {language && (
            <span className="text-xs text-muted-foreground font-mono truncate max-w-[80px] sm:max-w-none">{language}</span>
          )}
          <span className="text-xs text-muted-foreground/60 shrink-0 hidden sm:inline">
            {lineCount} {lineCount === 1 ? "line" : "lines"}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs gap-1 opacity-70 hover:opacity-100 shrink-0"
          onClick={handleCopy}
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-green-500" />
              <span className="text-green-500 hidden sm:inline">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span className="hidden sm:inline">Copy</span>
            </>
          )}
        </Button>
      </div>

      {/* Code Content - horizontal scroll inside, never breaks parent width */}
      <div
        className={cn(
          "overflow-y-auto w-full max-w-full",
          shouldCollapse && !expanded ? "max-h-[250px]" : "max-h-[400px]"
        )}
      >
        <pre className="p-2 sm:p-3 text-xs sm:text-sm w-full overflow-x-auto">
          {highlightedHtml ? (
            <code
              className={cn(
                "hljs font-mono text-foreground/90 whitespace-pre block",
                normalizedLanguage ? `language-${normalizedLanguage}` : undefined
              )}
              /*
                SECURITY NOTE: highlight.js escapes all HTML special characters
                (<, >, &, ", ') in the source code before wrapping with <span> tags.
                The only HTML it produces is <span class="hljs-...">escaped_content</span>.
                This is safe because the actual code content is always escaped.
              */
              dangerouslySetInnerHTML={{ __html: highlightedHtml }}
            />
          ) : (
            <code className="font-mono text-foreground/90 whitespace-pre block">{displayCode}</code>
          )}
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
