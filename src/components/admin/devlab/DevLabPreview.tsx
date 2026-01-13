import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Smartphone,
  Tablet,
  Monitor,
  RefreshCw,
  Maximize2,
  ExternalLink,
  Code,
  Eye,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DevLabPreviewProps {
  html: string;
  css: string;
  js: string;
  title?: string;
}

type DeviceMode = "desktop" | "tablet" | "mobile";

const DEVICE_SIZES: Record<DeviceMode, { width: string; height: string }> = {
  desktop: { width: "100%", height: "100%" },
  tablet: { width: "768px", height: "1024px" },
  mobile: { width: "375px", height: "667px" },
};

export function DevLabPreview({ html, css, js, title = "Preview" }: DevLabPreviewProps) {
  const [deviceMode, setDeviceMode] = useState<DeviceMode>("desktop");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Build the complete HTML document
  const buildDocument = () => {
    const hasHtmlTag = html.toLowerCase().includes("<html");
    
    if (hasHtmlTag) {
      // Inject CSS and JS into existing HTML
      let doc = html;
      if (css && !doc.includes(css)) {
        doc = doc.replace("</head>", `<style>${css}</style></head>`);
      }
      if (js && !doc.includes(js)) {
        doc = doc.replace("</body>", `<script>${js}</script></body>`);
      }
      return doc;
    }

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>${css}</style>
</head>
<body>
  ${html}
  <script>${js}</script>
</body>
</html>`;
  };

  const refreshPreview = () => {
    if (iframeRef.current) {
      const doc = buildDocument();
      iframeRef.current.srcdoc = doc;
    }
  };

  useEffect(() => {
    refreshPreview();
  }, [html, css, js]);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;

    if (!isFullscreen) {
      await containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const openInNewTab = () => {
    const doc = buildDocument();
    const blob = new Blob([doc], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  };

  const deviceConfig = DEVICE_SIZES[deviceMode];

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex flex-col h-full bg-card rounded-lg border overflow-hidden",
        isFullscreen && "fixed inset-0 z-50 rounded-none"
      )}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between p-3 border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {title}
          </Badge>
        </div>

        <div className="flex items-center gap-1">
          {/* Device Selector */}
          <div className="flex items-center bg-muted rounded-lg p-0.5">
            <Button
              variant={deviceMode === "mobile" ? "secondary" : "ghost"}
              size="icon"
              className="h-7 w-7"
              onClick={() => setDeviceMode("mobile")}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant={deviceMode === "tablet" ? "secondary" : "ghost"}
              size="icon"
              className="h-7 w-7"
              onClick={() => setDeviceMode("tablet")}
            >
              <Tablet className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant={deviceMode === "desktop" ? "secondary" : "ghost"}
              size="icon"
              className="h-7 w-7"
              onClick={() => setDeviceMode("desktop")}
            >
              <Monitor className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="w-px h-5 bg-border mx-1" />

          {/* Actions */}
          <Button
            variant={showCode ? "secondary" : "ghost"}
            size="icon"
            className="h-7 w-7"
            onClick={() => setShowCode(!showCode)}
          >
            {showCode ? <Eye className="w-3.5 h-3.5" /> : <Code className="w-3.5 h-3.5" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={refreshPreview}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={openInNewTab}
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={toggleFullscreen}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Preview Area */}
      <div className="flex-1 bg-[#1a1a1a] p-4 overflow-auto flex items-start justify-center">
        {showCode ? (
          <div className="w-full h-full grid grid-cols-3 gap-4">
            <div className="bg-card rounded-lg border overflow-hidden">
              <div className="px-3 py-2 border-b bg-muted/30 text-xs font-medium">
                HTML
              </div>
              <pre className="p-3 text-xs overflow-auto h-full">
                <code>{html}</code>
              </pre>
            </div>
            <div className="bg-card rounded-lg border overflow-hidden">
              <div className="px-3 py-2 border-b bg-muted/30 text-xs font-medium">
                CSS
              </div>
              <pre className="p-3 text-xs overflow-auto h-full">
                <code>{css}</code>
              </pre>
            </div>
            <div className="bg-card rounded-lg border overflow-hidden">
              <div className="px-3 py-2 border-b bg-muted/30 text-xs font-medium">
                JavaScript
              </div>
              <pre className="p-3 text-xs overflow-auto h-full">
                <code>{js}</code>
              </pre>
            </div>
          </div>
        ) : (
          <div
            className={cn(
              "bg-white rounded-lg shadow-2xl overflow-hidden transition-all duration-300",
              deviceMode !== "desktop" && "ring-8 ring-black/80"
            )}
            style={{
              width: deviceConfig.width,
              height: deviceMode === "desktop" ? "calc(100% - 2rem)" : deviceConfig.height,
              maxWidth: "100%",
              maxHeight: "100%",
            }}
          >
            <iframe
              ref={iframeRef}
              title="Preview"
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-same-origin allow-forms"
            />
          </div>
        )}
      </div>
    </div>
  );
}
