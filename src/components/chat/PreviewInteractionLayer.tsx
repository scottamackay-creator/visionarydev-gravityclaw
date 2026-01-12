import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { 
  MousePointer2, 
  Edit3, 
  Copy, 
  Trash2, 
  Move, 
  Palette,
  Type,
  Layout,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectedElement {
  selector: string;
  tagName: string;
  classes: string;
  text: string;
  computedStyles?: Record<string, string>;
}

interface PreviewInteractionLayerProps {
  onElementSelected: (selector: string, description: string, action: string) => void;
  enabled: boolean;
  onToggle: () => void;
  iframeRef?: React.RefObject<HTMLIFrameElement>;
}

export function PreviewInteractionLayer({
  onElementSelected,
  enabled,
  onToggle,
  iframeRef,
}: PreviewInteractionLayerProps) {
  const [selectedElement, setSelectedElement] = useState<SelectedElement | null>(null);
  const [isHovering, setIsHovering] = useState(false);

  // Handle messages from the iframe
  const handleMessage = useCallback((event: MessageEvent) => {
    if (event.data.type === 'element-selected') {
      const { selector, tagName, classes, text, computedStyles } = event.data;
      setSelectedElement({
        selector,
        tagName,
        classes,
        text: text?.slice(0, 100) || '',
        computedStyles,
      });
    } else if (event.data.type === 'element-hover') {
      setIsHovering(event.data.hovering);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleMessage]);

  // Inject the selection script into the iframe
  useEffect(() => {
    if (!enabled || !iframeRef?.current) return;

    const iframe = iframeRef.current;
    const injectScript = () => {
      try {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (!doc) return;

        // Check if script already injected
        if (doc.getElementById('grok-ultra-selector')) return;

        const script = doc.createElement('script');
        script.id = 'grok-ultra-selector';
        script.textContent = `
          (function() {
            window.GROK_EDIT_MODE = true;
            let lastHighlight = null;
            
            function generateSelector(el) {
              if (el.id) return '#' + el.id;
              
              let path = [];
              while (el && el.nodeType === Node.ELEMENT_NODE) {
                let selector = el.tagName.toLowerCase();
                if (el.className && typeof el.className === 'string') {
                  const classes = el.className.trim().split(/\\s+/).filter(c => c);
                  if (classes.length > 0) {
                    selector += '.' + classes.slice(0, 2).join('.');
                  }
                }
                path.unshift(selector);
                if (path.length >= 3) break;
                el = el.parentElement;
              }
              return path.join(' > ');
            }
            
            function highlightElement(el) {
              if (lastHighlight) {
                lastHighlight.style.outline = '';
                lastHighlight.style.outlineOffset = '';
              }
              el.style.outline = '2px solid #667eea';
              el.style.outlineOffset = '2px';
              lastHighlight = el;
            }
            
            document.addEventListener('mouseover', (e) => {
              if (!window.GROK_EDIT_MODE) return;
              highlightElement(e.target);
              window.parent.postMessage({ type: 'element-hover', hovering: true }, '*');
            });
            
            document.addEventListener('mouseout', (e) => {
              window.parent.postMessage({ type: 'element-hover', hovering: false }, '*');
            });
            
            document.addEventListener('click', (e) => {
              if (!window.GROK_EDIT_MODE) return;
              e.preventDefault();
              e.stopPropagation();
              
              const el = e.target;
              const selector = generateSelector(el);
              const styles = getComputedStyle(el);
              
              window.parent.postMessage({
                type: 'element-selected',
                selector,
                tagName: el.tagName.toLowerCase(),
                classes: el.className,
                text: el.textContent?.trim(),
                computedStyles: {
                  color: styles.color,
                  backgroundColor: styles.backgroundColor,
                  fontSize: styles.fontSize,
                  fontWeight: styles.fontWeight,
                  padding: styles.padding,
                  margin: styles.margin,
                }
              }, '*');
            }, true);
          })();
        `;
        doc.body.appendChild(script);

        // Add visual indicator
        const indicator = doc.createElement('div');
        indicator.id = 'grok-edit-indicator';
        indicator.style.cssText = `
          position: fixed;
          top: 8px;
          right: 8px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 6px 12px;
          border-radius: 20px;
          font-family: Inter, sans-serif;
          font-size: 12px;
          font-weight: 500;
          z-index: 99999;
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
          display: flex;
          align-items: center;
          gap: 6px;
        `;
        indicator.textContent = '✨ Click to Edit';
        doc.body.appendChild(indicator);
      } catch (error) {
        console.error('Failed to inject selection script:', error);
      }
    };

    // Wait for iframe to load
    iframe.addEventListener('load', injectScript);
    injectScript(); // Try immediately too

    return () => {
      iframe.removeEventListener('load', injectScript);
      // Clean up
      try {
        const doc = iframe.contentDocument || iframe.contentWindow?.document;
        if (doc) {
          doc.getElementById('grok-ultra-selector')?.remove();
          doc.getElementById('grok-edit-indicator')?.remove();
        }
      } catch (e) {
        // Cross-origin, can't clean up
      }
    };
  }, [enabled, iframeRef]);

  const handleAction = (action: string) => {
    if (!selectedElement) return;

    const description = `${selectedElement.tagName}${selectedElement.classes ? `.${selectedElement.classes.split(' ')[0]}` : ''} "${selectedElement.text.slice(0, 50)}"`;
    
    onElementSelected(selectedElement.selector, description, action);
    setSelectedElement(null);
  };

  const getElementDescription = () => {
    if (!selectedElement) return '';
    const parts = [selectedElement.tagName];
    if (selectedElement.classes) {
      parts.push(`.${selectedElement.classes.split(' ')[0]}`);
    }
    return parts.join('');
  };

  return (
    <div className="relative">
      {/* Toggle button */}
      <Button
        variant={enabled ? "default" : "outline"}
        size="sm"
        onClick={onToggle}
        className={cn(
          "gap-2 transition-all",
          enabled && "bg-gradient-to-r from-primary to-secondary"
        )}
      >
        <MousePointer2 className="w-4 h-4" />
        {enabled ? "Exit Edit Mode" : "Click to Edit"}
      </Button>

      {/* Floating selection panel */}
      {enabled && selectedElement && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4">
          <div className="bg-card border border-border rounded-xl shadow-2xl p-4 min-w-[300px]">
            <div className="flex items-center justify-between mb-3">
              <Badge variant="outline" className="font-mono text-xs">
                {getElementDescription()}
              </Badge>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setSelectedElement(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {selectedElement.text && (
              <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                "{selectedElement.text}"
              </p>
            )}

            <div className="grid grid-cols-4 gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-col h-auto py-2 gap-1"
                onClick={() => handleAction('edit')}
              >
                <Edit3 className="w-4 h-4" />
                <span className="text-xs">Edit</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-col h-auto py-2 gap-1"
                onClick={() => handleAction('style')}
              >
                <Palette className="w-4 h-4" />
                <span className="text-xs">Style</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-col h-auto py-2 gap-1"
                onClick={() => handleAction('content')}
              >
                <Type className="w-4 h-4" />
                <span className="text-xs">Text</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-col h-auto py-2 gap-1"
                onClick={() => handleAction('layout')}
              >
                <Layout className="w-4 h-4" />
                <span className="text-xs">Layout</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-col h-auto py-2 gap-1"
                onClick={() => handleAction('duplicate')}
              >
                <Copy className="w-4 h-4" />
                <span className="text-xs">Clone</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-col h-auto py-2 gap-1"
                onClick={() => handleAction('move')}
              >
                <Move className="w-4 h-4" />
                <span className="text-xs">Move</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-col h-auto py-2 gap-1"
                onClick={() => handleAction('improve')}
              >
                <Sparkles className="w-4 h-4" />
                <span className="text-xs">Improve</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-col h-auto py-2 gap-1 text-destructive hover:text-destructive"
                onClick={() => handleAction('remove')}
              >
                <Trash2 className="w-4 h-4" />
                <span className="text-xs">Delete</span>
              </Button>
            </div>

            <div className="mt-3 pt-3 border-t border-border">
              <p className="text-xs text-muted-foreground text-center">
                Click an action or describe your changes
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Hover indicator */}
      {enabled && isHovering && !selectedElement && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
          <Badge variant="secondary" className="animate-pulse">
            Click any element to edit
          </Badge>
        </div>
      )}
    </div>
  );
}
