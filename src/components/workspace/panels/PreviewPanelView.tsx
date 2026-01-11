import { PreviewPanel } from "@/components/chat/PreviewPanel";
import { DeviceFrame, type DeviceType } from "@/components/preview/DeviceFrame";
import { VisualEditOverlay } from "@/components/visual-editor/VisualEditOverlay";
import { useState, useCallback } from "react";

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
  device = "desktop",
  visualEditMode = false,
  onVisualEdit,
}: PreviewPanelViewProps) {
  const [selectedElement, setSelectedElement] = useState<SelectedElement | null>(null);

  const handleVisualEdit = useCallback((action: string) => {
    if (onVisualEdit) {
      onVisualEdit(action);
    } else if (onFeedback) {
      onFeedback(action);
    }
    setSelectedElement(null);
  }, [onVisualEdit, onFeedback]);

  return (
    <div className="h-full relative">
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