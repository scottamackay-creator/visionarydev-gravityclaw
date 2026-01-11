import { useState, useEffect, useMemo } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Copy, 
  Check, 
  Download, 
  Search,
  Code,
  FileCode,
  FileText,
  Palette
} from "lucide-react";
import { cn } from "@/lib/utils";
import hljs from "highlight.js/lib/core";
import html from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import javascript from "highlight.js/lib/languages/javascript";

// Register languages
hljs.registerLanguage('html', html);
hljs.registerLanguage('css', css);
hljs.registerLanguage('javascript', javascript);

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
  const [showLineNumbers, setShowLineNumbers] = useState(true);

  // Extract CSS and JS from HTML if not provided separately
  const { extractedHtml, extractedCss, extractedJs } = useMemo(() => {
    if (!code) return { extractedHtml: '', extractedCss: '', extractedJs: '' };
    
    let html = code;
    let css = cssContent || '';
    let js = jsContent || '';
    
    // Extract inline styles if no separate CSS provided
    if (!cssContent) {
      const styleMatches = code.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
      if (styleMatches) {
        css = styleMatches.map(match => {
          const content = match.replace(/<\/?style[^>]*>/gi, '');
          return content;
        }).join('\n\n');
      }
    }
    
    // Extract inline scripts if no separate JS provided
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
      return hljs.highlight(displayCode, { language }).value;
    } catch {
      return displayCode;
    }
  }, [displayCode, activeSection]);

  const lines = useMemo(() => {
    return displayCode.split('\n');
  }, [displayCode]);

  const filteredLines = useMemo(() => {
    if (!searchQuery.trim()) return lines;
    return lines.filter(line => 
      line.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [lines, searchQuery]);

  const handleCopy = async () => {
    if (displayCode) {
      await navigator.clipboard.writeText(displayCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (!displayCode) return;
    
    const extension = activeSection === 'html' ? 'html' : activeSection === 'css' ? 'css' : 'js';
    const mimeType = activeSection === 'html' ? 'text/html' : activeSection === 'css' ? 'text/css' : 'application/javascript';
    
    const blob = new Blob([displayCode], { type: mimeType });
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
      <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-background">
        <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
          <Code className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No Code Yet</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          Start chatting with Grok to generate code. Your code will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="shrink-0 border-b border-border px-4 py-2 bg-card/50">
        <div className="flex items-center justify-between gap-2">
          {/* Section Tabs */}
          <div className="flex items-center gap-1 bg-muted/50 rounded-lg p-1">
            {sections.map(section => (
              <Button
                key={section.id}
                variant={activeSection === section.id ? "secondary" : "ghost"}
                size="sm"
                className={cn(
                  "h-7 gap-1.5 text-xs",
                  !section.hasContent && "opacity-50"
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
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={handleDownload}
              title="Download"
            >
              <Download className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-2"
              onClick={handleCopy}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-green-500" />
                  <span className="hidden sm:inline">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="mt-2 relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search code..."
            className="h-8 pl-9 text-sm bg-muted/30"
          />
        </div>
      </div>

      {/* Code Content */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-4">
          <pre className="text-sm font-mono leading-relaxed">
            <code 
              className="hljs break-anywhere"
              dangerouslySetInnerHTML={{ __html: highlightedCode }}
            />
          </pre>
        </div>
      </ScrollArea>

      {/* Footer Stats */}
      <div className="shrink-0 border-t border-border px-4 py-2 bg-card/30">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{lines.length} lines</span>
          <span>{displayCode.length.toLocaleString()} characters</span>
        </div>
      </div>
    </div>
  );
}
