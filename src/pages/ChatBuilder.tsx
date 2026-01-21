import { useEffect, useCallback, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { LovableWorkspace } from "@/components/workspace/LovableWorkspace";
import { Button } from "@/components/ui/button";
import { useProjectGrokChat } from "@/hooks/useProjectGrokChat";
import { usePreviewCode } from "@/hooks/usePreviewCode";
import { PublishSuccessModal } from "@/components/publish/PublishSuccessModal";
import { Loader2, Cloud, Globe } from "lucide-react";
import { toast } from "sonner";
import type { SkillMode } from "@/components/chat/SkillModeSelector";

export default function ChatBuilder() {
  const { projectId } = useParams<{ projectId?: string }>();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [skillMode] = useState<SkillMode>("beginner");
  const [showPublishSuccess, setShowPublishSuccess] = useState(false);
  const [isFirstPublish, setIsFirstPublish] = useState(false);

  const {
    project,
    loadingProject,
    publishing,
    createProject,
    saveProject,
    updateProjectTitle,
    publishProject,
    messages,
    isLoading,
    isStreaming,
    sendMessage,
  } = useProjectGrokChat({ projectId });

  // Preview code hook
  const handleRepromptNeeded = useCallback(() => {
    sendMessage("Please output the complete HTML in a single ```html code block.", skillMode);
  }, [sendMessage, skillMode]);

  const handleApiKeyNeeded = useCallback((service?: string) => {
    toast.info(`This feature requires a ${service || "API"} key.`);
  }, []);

  const {
    previewCode,
    displayCode,
    setShowRepromptBanner,
    resetRepromptAttempts,
  } = usePreviewCode({
    messages,
    isStreaming,
    isLoading,
    initialCode: project?.html_content || undefined,
    projectId: project?.id || projectId, // Pass projectId for localStorage persistence
    onRepromptNeeded: handleRepromptNeeded,
    onApiKeyNeeded: handleApiKeyNeeded,
  });

  // Auth redirect
  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  // Auto-save preview code
  useEffect(() => {
    if (previewCode && project?.id) {
      const timeoutId = setTimeout(() => saveProject(previewCode), 2000);
      return () => clearTimeout(timeoutId);
    }
  }, [previewCode, project?.id, saveProject]);

  const handleSend = async (content: string) => {
    if (!project) {
      const title = content.slice(0, 50) + (content.length > 50 ? "..." : "");
      const newProjectId = await createProject(title, content);
      if (newProjectId) {
        navigate(`/chat/${newProjectId}`, { replace: true });
      }
    }
    sendMessage(content, skillMode);
  };

  const handlePublish = async () => {
    if (!previewCode) {
      toast.error("Nothing to publish");
      return;
    }

    const wasPublishedBefore = project?.is_published || project?.published_url;
    const url = await publishProject(previewCode);
    if (url) {
      navigator.clipboard.writeText(url);
      setIsFirstPublish(!wasPublishedBefore);
      setShowPublishSuccess(true);
    }
  };

  const handleTitleChange = (title: string) => {
    updateProjectTitle(title);
  };

  const handleRefreshPreview = () => {
    setShowRepromptBanner(false);
    resetRepromptAttempts();
    sendMessage("Generate a complete visual HTML preview. Output ONLY the ```html code block first.", skillMode);
  };

  const openPreviewExternal = () => {
    if (displayCode) {
      const blob = new Blob([displayCode], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
    }
  };

  if (loading || loadingProject) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <>
      <LovableWorkspace
        title={project?.title || "New Project"}
        backTo="/dashboard"
        onTitleChange={project ? handleTitleChange : undefined}
        messages={messages}
        isLoading={isLoading}
        isStreaming={isStreaming}
        onSendMessage={handleSend}
        inputPlaceholder="Ask Gabriel to help you build..."
        emptyStateTitle="What would you like to build?"
        emptyStateDescription="Describe your idea and Gabriel will help you create it."
        previewCode={displayCode}
        onRefreshPreview={handleRefreshPreview}
        onOpenExternal={openPreviewExternal}
        isPublished={project?.is_published}
        publishedUrl={project?.published_url || undefined}
        statusIndicator={isLoading ? "loading" : isStreaming ? "loading" : "success"}
        statusLabel={isStreaming ? "Building..." : isLoading ? "Thinking..." : undefined}
        headerActions={
          <Button
            variant={project?.is_published ? "outline" : "default"}
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handlePublish}
            disabled={publishing || !previewCode}
          >
            {publishing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : project?.is_published ? (
              <Cloud className="w-3.5 h-3.5" />
            ) : (
              <Globe className="w-3.5 h-3.5" />
            )}
            {project?.is_published ? "Update" : "Publish"}
          </Button>
        }
      />

      <PublishSuccessModal
        open={showPublishSuccess}
        onOpenChange={setShowPublishSuccess}
        publishedUrl={project?.published_url || ""}
        projectTitle={project?.title || ""}
        isFirstPublish={isFirstPublish}
      />
    </>
  );
}
