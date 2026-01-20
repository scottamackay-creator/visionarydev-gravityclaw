import { useState, useEffect } from 'react';
import { useAutoScroll } from '@/hooks/useAutoScroll';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Minimize2, Maximize2, Code, FileCode, Palette, Braces } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import DOMPurify from 'dompurify';
import type { CodeLanguage } from '@/hooks/useStreamingCodePreview';

// Register languages
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('css', css);

interface LiveCodePreviewProps {
  isActive: boolean;
  currentLanguage: CodeLanguage;
  htmlCode: string;
  cssCode: string;
  jsCode: string;
  totalLines: number;
  newLines: string[];
  progress: number;
  onClose: () => void;
  onMinimize?: () => void;
  className?: string;
}

type TabType = 'html' | 'css' | 'js';

const TAB_CONFIG: Record<TabType, { icon: typeof Code; label: string; color: string }> = {
  html: { icon: FileCode, label: 'HTML', color: 'text-orange-500' },
  css: { icon: Palette, label: 'CSS', color: 'text-pink-500' },
  js: { icon: Braces, label: 'JS', color: 'text-yellow-500' },
};

export function LiveCodePreview({
  isActive,
  currentLanguage,
  htmlCode,
  cssCode,
  jsCode,
  totalLines,
  newLines,
  progress,
  onClose,
  onMinimize,
  className,
}: LiveCodePreviewProps) {
  const [activeTab, setActiveTab] = useState<TabType>('html');
  const [isMinimized, setIsMinimized] = useState(false);

  // Unified auto-scroll
  const { scrollRef, scrollToBottom } = useAutoScroll({
    behavior: 'instant',
    isStreaming: isActive,
  });

  // Auto-switch to the tab being edited
  useEffect(() => {
    if (currentLanguage === 'html' && htmlCode) {
      setActiveTab('html');
    } else if (currentLanguage === 'css' && cssCode) {
      setActiveTab('css');
    } else if ((currentLanguage === 'js' || currentLanguage === 'tsx' || currentLanguage === 'json') && jsCode) {
      setActiveTab('js');
    }
  }, [currentLanguage, htmlCode, cssCode, jsCode]);

  // Auto-scroll when code changes
  useEffect(() => {
    scrollToBottom();
  }, [htmlCode, cssCode, jsCode, scrollToBottom]);

  const getCodeForTab = (tab: TabType): string => {
    switch (tab) {
      case 'html': return htmlCode;
      case 'css': return cssCode;
      case 'js': return jsCode;
    }
  };

  const getHljsLang = (tab: TabType): string => {
    switch (tab) {
      case 'html': return 'xml';
      case 'css': return 'css';
      case 'js': return 'javascript';
    }
  };

  // Sanitize highlighted code output for safety - only allow span tags with class attributes
  const sanitizeHighlightedCode = (html: string): string => {
    return DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['span'],
      ALLOWED_ATTR: ['class'],
    });
  };

  const highlightCode = (code: string, tab: TabType): string => {
    if (!code) return '';
    try {
      const highlighted = hljs.highlight(code, { language: getHljsLang(tab) }).value;
      // Apply DOMPurify sanitization as a secondary safety layer
      return sanitizeHighlightedCode(highlighted);
    } catch {
      return DOMPurify.sanitize(code);
    }
  };

  const hasCode = (tab: TabType): boolean => {
    const code = getCodeForTab(tab);
    return code.length > 0;
  };

  const currentCode = getCodeForTab(activeTab);
  const lines = currentCode.split('\n');

  if (!isActive && !currentCode) return null;

  const handleMinimize = () => {
    setIsMinimized(!isMinimized);
    onMinimize?.();
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20, height: 0 }}
        animate={{ 
          opacity: 1, 
          y: 0, 
          height: isMinimized ? 48 : 'auto',
        }}
        exit={{ opacity: 0, y: -20, height: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={cn(
          "border-b border-border bg-card/95 backdrop-blur-sm overflow-hidden",
          className
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-border/50 bg-muted/30">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              <span className="text-xs font-medium text-primary">Live Preview</span>
            </div>
            
            {/* Tabs */}
            <div className="flex gap-0.5 ml-3">
              {(Object.keys(TAB_CONFIG) as TabType[]).map(tab => {
                const config = TAB_CONFIG[tab];
                const Icon = config.icon;
                const isActive = activeTab === tab;
                const hasContent = hasCode(tab);
                
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    disabled={!hasContent}
                    className={cn(
                      "px-2 py-1 text-[10px] font-medium rounded transition-all flex items-center gap-1",
                      isActive 
                        ? "bg-primary/20 text-primary" 
                        : hasContent 
                          ? "text-muted-foreground hover:text-foreground hover:bg-muted" 
                          : "text-muted-foreground/40 cursor-not-allowed"
                    )}
                  >
                    <Icon className={cn("h-3 w-3", isActive && config.color)} />
                    {config.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleMinimize}
              className="h-6 w-6"
            >
              {isMinimized ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={onClose}
              className="h-6 w-6"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Code Content */}
        {!isMinimized && (
          <div className="relative">
            <ScrollArea className="h-[200px]" ref={scrollRef}>
              <div className="p-3 font-mono text-xs">
                <div className="flex">
                  {/* Line numbers */}
                  <div className="pr-3 text-muted-foreground/50 select-none text-right min-w-[2.5rem] border-r border-border/30 mr-3">
                    {lines.map((_, i) => (
                      <div key={i} className="leading-5">
                        {i + 1}
                      </div>
                    ))}
                  </div>
                  
                  {/* Code */}
                  <div className="flex-1 overflow-x-auto">
                    {lines.map((line, i) => {
                      const isNewLine = newLines.includes(line) && i >= lines.length - 3;
                      
                      return (
                        <motion.div
                          key={i}
                          initial={isNewLine ? { opacity: 0, backgroundColor: 'hsl(var(--primary) / 0.2)' } : undefined}
                          animate={{ opacity: 1, backgroundColor: 'transparent' }}
                          transition={{ duration: 0.5 }}
                          className={cn(
                            "leading-5 whitespace-pre",
                            isNewLine && "animate-code-glow"
                          )}
                          dangerouslySetInnerHTML={{
                            __html: highlightCode(line, activeTab) || '&nbsp;'
                          }}
                        />
                      );
                    })}
                    
                    {/* Typing cursor */}
                    {isActive && (
                      <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-0.5" />
                    )}
                  </div>
                </div>
              </div>
            </ScrollArea>

            {/* Footer status */}
            <div className="absolute bottom-0 left-0 right-0 px-3 py-1.5 bg-gradient-to-t from-card to-transparent">
              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1">
                    <Code className="h-3 w-3" />
                    {totalLines} lines
                  </span>
                  {currentLanguage && (
                    <span className={cn(
                      "px-1.5 py-0.5 rounded text-[9px] font-medium",
                      currentLanguage === 'html' && "bg-orange-500/20 text-orange-500",
                      currentLanguage === 'css' && "bg-pink-500/20 text-pink-500",
                      (currentLanguage === 'js' || currentLanguage === 'tsx') && "bg-yellow-500/20 text-yellow-500"
                    )}>
                      Writing {currentLanguage.toUpperCase()}
                    </span>
                  )}
                </div>
                
                {/* Progress bar */}
                <div className="flex items-center gap-2">
                  <div className="w-20 h-1 bg-muted rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-primary"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <span>{progress}%</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
