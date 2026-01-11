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
  onConsoleLog?: (type: string, message: string) => void;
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
  );
}