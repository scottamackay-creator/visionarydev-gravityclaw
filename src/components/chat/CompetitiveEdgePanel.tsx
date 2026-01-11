import { useState } from "react";
import { 
  ChevronDown, 
  ChevronUp, 
  ExternalLink, 
  Lightbulb, 
  Palette, 
  Zap,
  DollarSign,
  Star
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ResearchBrief } from "@/hooks/useGrokResearch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface CompetitiveEdgePanelProps {
  brief: ResearchBrief;
  className?: string;
  onFeatureClick?: (feature: string) => void;
  onAPIClick?: (api: { name: string; purpose: string }) => void;
}

export function CompetitiveEdgePanel({
  brief,
  className,
  onFeatureClick,
  onAPIClick,
}: CompetitiveEdgePanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<"competitors" | "features" | "apis">("competitors");

  const tabs = [
    { id: "competitors" as const, label: "Research", icon: ExternalLink },
    { id: "features" as const, label: "Features", icon: Lightbulb },
    { id: "apis" as const, label: "APIs", icon: Zap },
  ];

  return (
    <div
      className={cn(
        "rounded-xl border border-white/10 bg-gradient-to-br from-violet-500/5 to-fuchsia-500/5 overflow-hidden transition-all duration-300",
        isExpanded ? "max-h-[500px]" : "max-h-16",
        className
      )}
    >
      {/* Header - Always visible */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-4 py-4 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20">
            <Star className="w-4 h-4 text-violet-400" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-semibold text-foreground">Competitive Edge</h3>
            <p className="text-xs text-muted-foreground">
              Analyzed {brief.competitors.length} top {brief.category} sites
            </p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-5 h-5 text-muted-foreground" />
        )}
      </button>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-4">
          {/* Summary */}
          <p className="text-sm text-muted-foreground leading-relaxed border-l-2 border-violet-500/50 pl-3">
            {brief.summary}
          </p>

          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-muted/50 rounded-lg">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium transition-colors",
                  activeTab === tab.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <ScrollArea className="h-[280px]">
            {activeTab === "competitors" && (
              <div className="space-y-3">
                {brief.competitors.map((competitor, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg bg-muted/30 border border-white/5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm">{competitor.name}</span>
                      <a
                        href={competitor.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                      >
                        Visit <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {competitor.designPatterns.slice(0, 4).map((pattern, j) => (
                        <Badge
                          key={j}
                          variant="secondary"
                          className="text-[10px] bg-violet-500/10 text-violet-400 border-violet-500/20"
                        >
                          {pattern}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Design Trends */}
                <div className="pt-3 border-t border-white/5">
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                    <Palette className="w-3.5 h-3.5" />
                    2025 Design Trends
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {brief.designTrends.map((trend, i) => (
                      <Badge
                        key={i}
                        variant="outline"
                        className="text-[10px]"
                      >
                        {trend}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "features" && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground mb-3">
                  Click any feature to ask Grok to add it:
                </p>
                {brief.recommendedFeatures.map((feature, i) => (
                  <Button
                    key={i}
                    variant="ghost"
                    className="w-full justify-start h-auto py-2 px-3 text-left text-sm hover:bg-violet-500/10"
                    onClick={() => onFeatureClick?.(feature)}
                  >
                    <Lightbulb className="w-4 h-4 mr-2 text-amber-400 flex-shrink-0" />
                    <span className="line-clamp-2">{feature}</span>
                  </Button>
                ))}

                {/* Unique Differentiators */}
                <div className="pt-3 mt-3 border-t border-white/5">
                  <h4 className="text-xs font-semibold text-muted-foreground mb-2">
                    ⭐ Your Unique Edge (Grok's Ideas)
                  </h4>
                  {brief.uniqueDifferentiators.map((diff, i) => (
                    <Button
                      key={i}
                      variant="ghost"
                      className="w-full justify-start h-auto py-2 px-3 text-left text-sm hover:bg-fuchsia-500/10"
                      onClick={() => onFeatureClick?.(diff)}
                    >
                      <Star className="w-4 h-4 mr-2 text-fuchsia-400 flex-shrink-0" />
                      <span className="line-clamp-2">{diff}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "apis" && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground mb-3">
                  Recommended integrations for your project:
                </p>
                {brief.suggestedAPIs.map((api, i) => (
                  <button
                    key={i}
                    onClick={() => onAPIClick?.(api)}
                    className="w-full p-3 rounded-lg bg-muted/30 border border-white/5 hover:bg-muted/50 transition-colors text-left space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-400" />
                        {api.name}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px]",
                          api.difficulty === "easy" && "border-emerald-500/50 text-emerald-400",
                          api.difficulty === "medium" && "border-amber-500/50 text-amber-400",
                          api.difficulty === "hard" && "border-red-500/50 text-red-400"
                        )}
                      >
                        {api.difficulty}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{api.purpose}</p>
                    <div className="flex items-center gap-1 text-xs text-emerald-400">
                      <DollarSign className="w-3 h-3" />
                      {api.cost}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
