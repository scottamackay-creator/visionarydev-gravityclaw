import { PreviewPanel } from "@/components/chat/PreviewPanel";
import { DeviceFrame, type DeviceType } from "@/components/preview/DeviceFrame";
import { VisualEditOverlay } from "@/components/visual-editor/VisualEditOverlay";
import { useState, useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface PreviewPanelViewProps {
  code?: string;
  isStreaming?: boolean;
  isPublished?: boolean;
  publishedUrl?: string | null;
  publishing?: boolean;
  onFeedback?: (message: string) => void;
  onPublish?: () => void;
  onGeneratePreview?: () => void;
  onError?: (message: string, stack?: string) => void;
  onConsoleLog?: (type: string, message: string) => void;
  device?: DeviceType;
  visualEditMode?: boolean;
  onVisualEdit?: (action: string) => void;
}

interface SelectedElement {
  selector: string;
  tagName: string;
  textContent: string;
  styles: {
    color: string;
    backgroundColor: string;
    fontSize: string;
    fontWeight: string;
  };
  rect: DOMRect;
}

export function PreviewPanelView({
  code,
  isStreaming,
  isPublished,
  publishedUrl,
  publishing,
  onFeedback,
  onPublish,
  onGeneratePreview,
  onError,
  onConsoleLog,
  device = "desktop",
  visualEditMode = false,
  onVisualEdit,
}: PreviewPanelViewProps) {
  const [selectedElement, setSelectedElement] = useState<SelectedElement | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const previousCode = useRef<string | undefined>(code);

  // Smooth transition when code changes
  useEffect(() => {
    if (code !== previousCode.current && previousCode.current) {
      setIsTransitioning(true);
      const timer = setTimeout(() => setIsTransitioning(false), 150);
      previousCode.current = code;
      return () => clearTimeout(timer);
    }
    previousCode.current = code;
  }, [code]);

  // Listen for console messages from iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'preview-console' && onConsoleLog) {
        const { level, args } = event.data;
        onConsoleLog(level, args.join(' '));
      }
    };
    
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onConsoleLog]);

  const handleVisualEdit = useCallback((action: string) => {
    if (onVisualEdit) {
      onVisualEdit(action);
    } else if (onFeedback) {
      onFeedback(action);
    }
    setSelectedElement(null);
  }, [onVisualEdit, onFeedback]);

  return (
    <div className={cn(
      "h-full relative transition-opacity duration-150",
      isTransitioning && "opacity-90"
    )}>
      <DeviceFrame device={device} showFrame={device !== "desktop"}>
        <PreviewPanel
          code={code}
          isStreaming={isStreaming}
          isPublished={isPublished}
          publishedUrl={publishedUrl}
          publishing={publishing}
          onFeedback={onFeedback}
          onPublish={onPublish}
          onGeneratePreview={onGeneratePreview}
          onError={onError}
          className="h-full"
        />
      </DeviceFrame>

      {/* Visual Edit Overlay */}
      <VisualEditOverlay
        isActive={visualEditMode && !!selectedElement}
        selectedElement={selectedElement}
        onClose={() => setSelectedElement(null)}
        onEdit={handleVisualEdit}
      />
    </div>
  );
}