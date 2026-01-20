import { useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShowcaseBadge } from "./ShowcaseBadge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ExternalLink, Eye, ThumbsUp, Sparkles, Play } from "lucide-react";
import { motion } from "framer-motion";
import { useShowcase, ShowcaseProject } from "@/hooks/useShowcase";
import { cn } from "@/lib/utils";

interface ShowcaseCardProps {
  showcase: ShowcaseProject;
  variant?: 'default' | 'featured' | 'compact';
  onView?: () => void;
}

// Lightweight placeholder for iframe content
const IframePlaceholder = ({ 
  onClick, 
  title 
}: { 
  onClick: () => void; 
  title?: string;
}) => (
  <div 
    className="w-full h-full flex flex-col items-center justify-center bg-muted/50 cursor-pointer group/preview"
    onClick={onClick}
  >
    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-2 group-hover/preview:bg-primary/20 transition-colors">
      <Play className="w-6 h-6 text-primary ml-0.5" />
    </div>
    <span className="text-xs text-muted-foreground">Click to preview</span>
  </div>
);

export const ShowcaseCard = ({ showcase, variant = 'default', onView }: ShowcaseCardProps) => {
  const { upvoteShowcase, incrementViewCount } = useShowcase();
  const [upvotes, setUpvotes] = useState(showcase.upvotes);
  const [hasUpvoted, setHasUpvoted] = useState(false);
  const [showIframe, setShowIframe] = useState(false);

  const handleUpvote = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasUpvoted) return;
    
    const success = await upvoteShowcase(showcase.id);
    if (success) {
      setUpvotes(prev => prev + 1);
      setHasUpvoted(true);
    }
  };

  const handleViewLive = useCallback(() => {
    incrementViewCount(showcase.id);
    onView?.();
    if (showcase.project?.published_url) {
      window.open(showcase.project.published_url, '_blank');
    }
  }, [showcase.id, showcase.project?.published_url, incrementViewCount, onView]);

  const handleLoadIframe = useCallback(() => {
    setShowIframe(true);
  }, []);

  // Render preview content - image, placeholder, or iframe
  const renderPreview = (isCompact: boolean = false) => {
    const iconSize = isCompact ? "w-8 h-8" : "w-12 h-12";
    
    if (showcase.preview_image_url) {
      return (
        <img
          src={showcase.preview_image_url}
          alt={showcase.project?.title || 'Project preview'}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
      );
    }
    
    if (showcase.project?.html_content) {
      // Only render iframe if user has clicked to load it
      if (showIframe) {
        return (
          <iframe
            srcDoc={showcase.project.html_content}
            className="w-full h-full pointer-events-none scale-[0.5] origin-top-left"
            style={{ width: "200%", height: "200%" }}
            title={showcase.project?.title}
            loading="lazy"
          />
        );
      }
      
      // Show placeholder with click-to-load
      return (
        <IframePlaceholder 
          onClick={handleLoadIframe} 
          title={showcase.project?.title} 
        />
      );
    }
    
    return (
      <div className="w-full h-full flex items-center justify-center">
        <Sparkles className={cn(iconSize, "text-muted-foreground/30")} />
      </div>
    );
  };

  if (variant === 'compact') {
    return (
      <Card className="overflow-hidden hover:border-primary/50 transition-colors group cursor-pointer" onClick={handleViewLive}>
        <div className="aspect-video bg-muted relative overflow-hidden">
          {renderPreview(true)}
          <div className="absolute top-2 right-2">
            <ShowcaseBadge tier={showcase.tier} size="sm" showLabel={false} animate={false} />
          </div>
        </div>
        <CardContent className="p-3">
          <h3 className="font-medium text-sm truncate group-hover:text-primary transition-colors">
            {showcase.project?.title || 'Untitled Project'}
          </h3>
          <div className="flex items-center justify-between mt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <ThumbsUp className="w-3 h-3" />
              {upvotes}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {showcase.view_count}
            </span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className={cn(
        "overflow-hidden hover:border-primary/50 transition-all group",
        variant === 'featured' && "ring-2 ring-primary/20 shadow-lg"
      )}>
        {/* Preview */}
        <div className={cn(
          "bg-muted relative overflow-hidden",
          variant === 'featured' ? 'aspect-[16/10]' : 'aspect-video'
        )}>
          {renderPreview(false)}
          
          {/* Overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
            <Button
              size="sm"
              onClick={handleViewLive}
              className="gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              View Live
            </Button>
          </div>

          {/* Badge */}
          <div className="absolute top-3 right-3">
            <ShowcaseBadge tier={showcase.tier} size="sm" animate={false} />
          </div>

          {/* Featured indicator */}
          {showcase.is_featured && (
            <div className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full font-medium">
              Featured
            </div>
          )}
        </div>

        {/* Content */}
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="font-semibold text-lg truncate group-hover:text-primary transition-colors">
              {showcase.project?.title || 'Untitled Project'}
            </h3>
            <span className="text-sm font-medium text-primary">
              {showcase.score}%
            </span>
          </div>

          {showcase.project?.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
              {showcase.project.description}
            </p>
          )}

          {/* Builder info */}
          {showcase.show_builder_name && showcase.builder_display_name && (
            <div className="flex items-center gap-2 mb-3">
              <Avatar className="w-6 h-6">
                <AvatarFallback className="text-xs">
                  {showcase.builder_display_name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm text-muted-foreground">
                by {showcase.builder_display_name}
              </span>
            </div>
          )}

          {/* Stats */}
          <div className="flex items-center gap-4 pt-3 border-t border-border">
            <button
              onClick={handleUpvote}
              className={cn(
                "flex items-center gap-1.5 text-sm transition-colors",
                hasUpvoted ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ThumbsUp className={cn("w-4 h-4", hasUpvoted && "fill-current")} />
              {upvotes}
            </button>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Eye className="w-4 h-4" />
              {showcase.view_count}
            </div>
            {showcase.category && (
              <span className="ml-auto text-xs bg-muted px-2 py-1 rounded-full text-muted-foreground">
                {showcase.category}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};
