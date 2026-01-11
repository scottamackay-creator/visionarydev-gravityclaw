import { PreviewPanel } from "@/components/chat/PreviewPanel";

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
}: PreviewPanelViewProps) {
  return (
    <div className="h-full w-full min-w-0 overflow-hidden bg-background">
      <PreviewPanel
        code={code}
        onFeedback={onFeedback}
        onPublish={onPublish}
        isPublished={isPublished}
        publishedUrl={publishedUrl}
        publishing={publishing}
        isStreaming={isStreaming}
        onGeneratePreview={onGeneratePreview}
        onError={onError}
      />
    </div>
  );
}
