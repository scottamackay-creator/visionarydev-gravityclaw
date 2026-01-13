import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, Download, Star, Crown } from "lucide-react";
import { type Template } from "@/data/starterTemplates";
import { cn } from "@/lib/utils";
import DOMPurify from "dompurify";

interface TemplateCardProps {
  template: Template;
  onPreview: () => void;
  onUse: () => void;
}

export function TemplateCard({ template, onPreview, onUse }: TemplateCardProps) {
  return (
    <div className="group relative rounded-xl border border-border/50 bg-card overflow-hidden hover:border-primary/50 transition-all hover:shadow-lg">
      {/* Thumbnail */}
      <div className="relative aspect-[4/3] bg-muted/30 overflow-hidden">
        {template.thumbnailUrl ? (
          <img
            src={template.thumbnailUrl}
            alt={template.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div 
              className="text-4xl font-bold text-muted-foreground/20"
            >
              {/* Use safe text content instead of dangerouslySetInnerHTML */}
              {template.name.charAt(0).toUpperCase()}
            </div>
          </div>
        )}

        {/* Overlay Actions */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button size="sm" variant="secondary" onClick={onPreview} className="gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            Preview
          </Button>
          <Button size="sm" onClick={onUse} className="gap-1.5">
            <Download className="w-3.5 h-3.5" />
            Use
          </Button>
        </div>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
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
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-medium text-sm text-foreground truncate">
              {template.name}
            </h3>
            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
              {template.description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
          <Badge variant="secondary" className="text-[10px]">
            {template.category}
          </Badge>
          {template.usesCount !== undefined && (
            <span className="text-[10px] text-muted-foreground">
              {template.usesCount.toLocaleString()} uses
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
