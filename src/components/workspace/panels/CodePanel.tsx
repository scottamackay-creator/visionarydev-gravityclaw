import { useState, useMemo } from "react";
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
  Copy, 
  Check, 
  Download, 
  Search,
  Code,
  FileCode,
  FileText,
  Palette,
  MoreHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import hljs from "highlight.js/lib/core";
import html from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import javascript from "highlight.js/lib/languages/javascript";
import DOMPurify from "dompurify";

// Register languages
hljs.registerLanguage('html', html);
hljs.registerLanguage('css', css);
hljs.registerLanguage('javascript', javascript);

// Sanitize highlighted code output for safety
const sanitizeHighlightedCode = (html: string): string => {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['span'],
    ALLOWED_ATTR: ['class'],
  });
};

type CodeSection = 'html' | 'css' | 'javascript';

interface CodePanelProps {
  code?: string;
  cssContent?: string;
  jsContent?: string;
}

export function CodePanel({ code, cssContent, jsContent }: CodePanelProps) {
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSection, setActiveSection] = useState<CodeSection>('html');

  // Extract CSS and JS from HTML if not provided separately
  const { extractedHtml, extractedCss, extractedJs } = useMemo(() => {
    if (!code) return { extractedHtml: '', extractedCss: '', extractedJs: '' };
    
    let html = code;
    let css = cssContent || '';
    let js = jsContent || '';
    
    if (!cssContent) {
      const styleMatches = code.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
      if (styleMatches) {
        css = styleMatches.map(match => {
          const content = match.replace(/<\/?style[^>]*>/gi, '');
          return content;
        }).join('\n\n');
      }
    }
    
    if (!jsContent) {
      const scriptMatches = code.match(/<script[^>]*>([\s\S]*?)<\/script>/gi);
      if (scriptMatches) {
        js = scriptMatches
          .filter(match => !match.includes('src='))
          .map(match => {
            const content = match.replace(/<\/?script[^>]*>/gi, '');
            return content;
          }).join('\n\n');
      }
    }
    
    return { extractedHtml: html, extractedCss: css, extractedJs: js };
  }, [code, cssContent, jsContent]);

  const displayCode = useMemo(() => {
    switch (activeSection) {
      case 'html':
        return extractedHtml;
      case 'css':
        return extractedCss;
      case 'javascript':
        return extractedJs;
      default:
        return extractedHtml;
    }
  }, [activeSection, extractedHtml, extractedCss, extractedJs]);

  const highlightedCode = useMemo(() => {
    if (!displayCode) return '';
    
    const language = activeSection === 'html' ? 'html' : activeSection;
    try {
      // Highlight and sanitize the output to prevent XSS
      const highlighted = hljs.highlight(displayCode, { language }).value;
      return sanitizeHighlightedCode(highlighted);
    } catch {
      // Escape plain text if highlighting fails
      return DOMPurify.sanitize(displayCode, { ALLOWED_TAGS: [] });
    }
  }, [displayCode, activeSection]);

  const lines = useMemo(() => {
    return displayCode.split('\n');
  }, [displayCode]);

  const handleCopy = async () => {
    if (displayCode) {
      await navigator.clipboard.writeText(displayCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = (section: CodeSection) => {
    const content = section === 'html' ? extractedHtml : section === 'css' ? extractedCss : extractedJs;
    if (!content) return;
    
    const extension = section === 'html' ? 'html' : section === 'css' ? 'css' : 'js';
    const mimeType = section === 'html' ? 'text/html' : section === 'css' ? 'text/css' : 'application/javascript';
    
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `project.${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const sections: Array<{ id: CodeSection; label: string; icon: typeof Code; hasContent: boolean }> = [
    { id: 'html', label: 'HTML', icon: FileCode, hasContent: !!extractedHtml },
    { id: 'css', label: 'CSS', icon: Palette, hasContent: !!extractedCss },
    { id: 'javascript', label: 'JS', icon: FileText, hasContent: !!extractedJs },
  ];

  if (!code && !cssContent && !jsContent) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-background">
        <div className="w-12 h-12 rounded-xl bg-muted/30 flex items-center justify-center mb-3">
          <Code className="w-6 h-6 text-muted-foreground" />
        </div>
        <h3 className="text-sm font-semibold mb-1">No Code Yet</h3>
        <p className="text-xs text-muted-foreground max-w-xs">
          Start chatting to generate code.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-background min-w-0 overflow-hidden">
      {/* Header - Streamlined */}
      <div className="shrink-0 border-b border-border/50 px-3 py-1.5 bg-card/30">
        <div className="flex items-center justify-between gap-2">
          {/* Section Tabs */}
          <div className="flex items-center gap-0.5 bg-muted/30 rounded-md p-0.5">
            {sections.map(section => (
              <Button
                key={section.id}
                variant={activeSection === section.id ? "secondary" : "ghost"}
                size="sm"
                className={cn(
                  "h-6 gap-1 text-xs px-2",
                  !section.hasContent && "opacity-40"
                )}
                onClick={() => setActiveSection(section.id)}
                disabled={!section.hasContent}
              >
                <section.icon className="w-3 h-3" />
                {section.label}
              </Button>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 text-xs"
              onClick={handleCopy}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-green-500" />
                  <span className="hidden sm:inline">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <MoreHorizontal className="w-3.5 h-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 bg-popover">
                <DropdownMenuItem onClick={() => handleDownload('html')} className="gap-2 text-xs">
                  <Download className="w-3.5 h-3.5" />
                  Download HTML
                </DropdownMenuItem>
                {extractedCss && (
                  <DropdownMenuItem onClick={() => handleDownload('css')} className="gap-2 text-xs">
                    <Download className="w-3.5 h-3.5" />
                    Download CSS
                  </DropdownMenuItem>
                )}
                {extractedJs && (
                  <DropdownMenuItem onClick={() => handleDownload('javascript')} className="gap-2 text-xs">
                    <Download className="w-3.5 h-3.5" />
                    Download JS
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Search */}
        <div className="mt-1.5 relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search code..."
            className="h-7 pl-7 text-xs bg-muted/20 border-0"
          />
        </div>
      </div>

      {/* Code Content */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-3">
          <pre className="text-xs font-mono leading-relaxed">
            <code 
              className="hljs break-anywhere"
              dangerouslySetInnerHTML={{ __html: highlightedCode }}
            />
          </pre>
        </div>
      </ScrollArea>

      {/* Footer Stats */}
      <div className="shrink-0 border-t border-border/50 px-3 py-1 bg-card/20">
        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
          <span>{lines.length} lines</span>
          <span>{displayCode.length.toLocaleString()} chars</span>
        </div>
      </div>
    </div>
  );
}
