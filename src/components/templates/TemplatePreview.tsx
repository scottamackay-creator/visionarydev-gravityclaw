import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Download, 
  Star, 
  Crown, 
  Smartphone, 
  Tablet, 
  Monitor,
  ExternalLink
} from "lucide-react";
import { type Template } from "@/data/starterTemplates";
import { useState } from "react";
import { DeviceFrame, type DeviceType } from "@/components/preview/DeviceFrame";
import { cn } from "@/lib/utils";

interface TemplatePreviewProps {
  template: Template | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUse: () => void;
}

export function TemplatePreview({ 
  template, 
  open, 
  onOpenChange, 
  onUse 
}: TemplatePreviewProps) {
  const [device, setDevice] = useState<DeviceType>("desktop");

  if (!template) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[85vh] p-0 overflow-hidden">
        <DialogHeader className="p-4 border-b border-border/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div>
                <DialogTitle className="flex items-center gap-2">
                  {template.name}
                  {template.isFeatured && (
                    <Badge className="bg-amber-500/90 text-white gap-1 text-[10px]">
                      <Star className="w-3 h-3" />
                      Featured
                    </Badge>
                  )}
                  {template.isPremium && (
                    <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white gap-1 text-[10px]">
                      <Crown className="w-3 h-3" />
                      Premium
                    </Badge>
                  )}
                </DialogTitle>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {template.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Device Selector */}
              <div className="flex items-center gap-1 p-1 rounded-lg bg-muted/50">
                <button
                  onClick={() => setDevice("mobile")}
                  className={cn(
                    "p-1.5 rounded-md transition-colors",
                    device === "mobile" 
                      ? "bg-background text-foreground shadow-sm" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDevice("tablet")}
                  className={cn(
                    "p-1.5 rounded-md transition-colors",
                    device === "tablet" 
                      ? "bg-background text-foreground shadow-sm" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Tablet className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDevice("desktop")}
                  className={cn(
                    "p-1.5 rounded-md transition-colors",
                    device === "desktop" 
                      ? "bg-background text-foreground shadow-sm" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Monitor className="w-4 h-4" />
                </button>
              </div>

              <Button onClick={onUse} className="gap-2">
                <Download className="w-4 h-4" />
                Use Template
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Preview Area */}
        <div className="flex-1 p-4 bg-muted/30 overflow-auto">
          <DeviceFrame device={device} showFrame={device !== "desktop"}>
            <iframe
              srcDoc={template.htmlContent}
              className="w-full h-full"
              title={`Preview of ${template.name}`}
              sandbox="allow-scripts"
              style={{ backgroundColor: "white" }}
            />
          </DeviceFrame>
        </div>

        {/* Footer Info */}
        <div className="p-4 border-t border-border/50 flex items-center justify-between bg-card/50">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <Badge variant="secondary">{template.category}</Badge>
            {template.usesCount !== undefined && (
              <span>{template.usesCount.toLocaleString()} projects use this template</span>
            )}
          </div>
          <Button variant="ghost" size="sm" className="gap-1.5">
            <ExternalLink className="w-3.5 h-3.5" />
            Open in new tab
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
