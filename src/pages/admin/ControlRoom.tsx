import { useState, useCallback, useEffect } from "react";
import { LovableWorkspace } from "@/components/workspace/LovableWorkspace";
import { PanicButton } from "@/components/admin/PanicButton";
import { useGrokChat } from "@/hooks/useGrokChat";
import { Terminal, Shield, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getPublishedUrl } from "@/lib/canonicalUrl";

// The published site URL (for external link)
const PUBLISHED_URL = getPublishedUrl();

// Get same-origin preview URL to avoid iframe security restrictions
const getPreviewUrl = (key: number) => {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/?v=${key}`;
};

export default function ControlRoom() {
  const [previewKey, setPreviewKey] = useState(0);
  const [siteLoaded, setSiteLoaded] = useState(false);

  const {
    messages,
    isLoading,
    isStreaming,
    sendMessage,
    clearChat,
  } = useGrokChat({
    onError: (error) => console.error("Control Room chat error:", error),
  });

  // Refresh the site preview
  const handleRefreshPreview = useCallback(() => {
    setPreviewKey((prev) => prev + 1);
    setSiteLoaded(false);
    toast.info("Refreshing preview...");
  }, []);

  // Handle preview load complete
  const handlePreviewLoad = useCallback(() => {
    setSiteLoaded(true);
  }, []);

  // Fallback timeout in case onLoad doesn't fire for cross-origin iframe
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!siteLoaded) {
        setSiteLoaded(true);
      }
    }, 5000);
    
    return () => clearTimeout(timeout);
  }, [previewKey, siteLoaded]);

  // Open the published site in a new tab
  const handleOpenExternal = useCallback(() => {
    window.open(PUBLISHED_URL, "_blank");
  }, []);

  // Handle chat messages - these will instruct Gabriel to make site changes
  const handleSendMessage = async (content: string) => {
    // Add context about the Control Room purpose
    const contextMessage = `[CONTROL ROOM - SITE EDITOR]
You are editing the live VisionaryDev site. The user wants to make the following changes:

${content}

Please provide the code changes needed. Remember:
1. Be precise about which files/components to modify
2. Provide complete code blocks
3. Consider the impact on the live site`;

    await sendMessage(contextMessage, "pro");
  };

  // Handle panic button - reset everything
  const handlePanicComplete = () => {
    clearChat();
    handleRefreshPreview();
    toast.success("All changes reverted, preview refreshed");
  };

  return (
    <LovableWorkspace
      title="Site Builder"
      backTo="/admin"
      titleIcon={<Terminal className="w-4 h-4 text-primary" />}
      messages={messages}
      isLoading={isLoading}
      isStreaming={isStreaming}
      onSendMessage={handleSendMessage}
      inputPlaceholder="Describe changes to the site..."
      emptyStateTitle="Control Room"
      emptyStateDescription="Make changes to the live VisionaryDev site. Your preview shows the current site."
      quickPrompts={[
        "Update the hero section",
        "Change the color scheme",
        "Add a new section",
        "Improve the footer",
      ]}
      previewUrl={getPreviewUrl(previewKey)}
      onRefreshPreview={handleRefreshPreview}
      onOpenExternal={handleOpenExternal}
      onPreviewLoad={handlePreviewLoad}
      isPublished={true}
      publishedUrl={PUBLISHED_URL}
      statusIndicator={isLoading ? "loading" : isStreaming ? "loading" : siteLoaded ? "success" : "idle"}
      statusLabel={
        isStreaming
          ? "Building..."
          : isLoading
          ? "Thinking..."
          : !siteLoaded
          ? "Loading site..."
          : undefined
      }
      headerActions={
        <>
          {/* Status indicator */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Shield className="w-3 h-3" />
            <span className="hidden sm:inline">Protected</span>
          </div>

          {/* Panic Button */}
          <PanicButton onPanicComplete={handlePanicComplete} />
        </>
      }
    >
      {/* Site load indicator */}
      {!siteLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading site preview...</p>
          </div>
        </div>
      )}
    </LovableWorkspace>
  );
}
