import { PreviewPanel } from "@/components/chat/PreviewPanel";
import { DeviceFrame, type DeviceType } from "@/components/preview/DeviceFrame";
import { VisualEditOverlay } from "@/components/visual-editor/VisualEditOverlay";
import { CommentThread, type Comment } from "@/components/collaboration/CommentThread";
import { useState, useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { MessageCircle, X } from "lucide-react";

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
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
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

  const handleAddComment = useCallback((content: string, parentId?: string) => {
    const newComment: Comment = {
      id: Date.now().toString(),
      userId: 'current-user',
      userName: 'You',
      content,
      createdAt: new Date().toISOString(),
      parentId,
    };
    setComments(prev => [...prev, newComment]);
  }, []);

  const handleResolveComment = useCallback((commentId: string) => {
    setComments(prev => prev.map(c => 
      c.id === commentId ? { ...c, resolved: true } : c
    ));
  }, []);

  const handleDeleteComment = useCallback((commentId: string) => {
    setComments(prev => prev.filter(c => c.id !== commentId && c.parentId !== commentId));
  }, []);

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

      {/* Comments Toggle Button */}
      <Button
        variant={showComments ? "secondary" : "ghost"}
        size="icon"
        className="absolute top-2 right-2 z-10 h-8 w-8"
        onClick={() => setShowComments(!showComments)}
        aria-label={showComments ? "Hide comments" : "Show comments"}
      >
        {showComments ? <X className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}
      </Button>

      {/* Comments Panel */}
      {showComments && (
        <div className="absolute top-12 right-2 z-10 w-80 max-h-[60%] overflow-hidden rounded-lg border border-border bg-card shadow-lg">
          <CommentThread
            comments={comments}
            onAddComment={handleAddComment}
            onResolve={handleResolveComment}
            onDelete={handleDeleteComment}
            currentUserId="current-user"
          />
        </div>
      )}
    </div>
  );
}