import { useState, useEffect } from "react";
import { 
  Search, 
  Image, 
  Globe, 
  Shield, 
  Code, 
  Lightbulb,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export interface ToolCall {
  id: string;
  name: string;
  status: "pending" | "running" | "completed" | "failed";
  params?: Record<string, unknown>;
  result?: unknown;
  startedAt?: number;
  completedAt?: number;
}

interface ToolCallIndicatorProps {
  toolCalls: ToolCall[];
  className?: string;
}

const TOOL_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>; label: string; color: string }> = {
  search_web: { icon: Search, label: "Web Search", color: "text-blue-400" },
  generate_image: { icon: Image, label: "Image Generation", color: "text-purple-400" },
  analyze_competitor: { icon: Globe, label: "Competitor Analysis", color: "text-green-400" },
  check_accessibility: { icon: Shield, label: "Accessibility Check", color: "text-amber-400" },
  validate_html: { icon: Code, label: "HTML Validation", color: "text-orange-400" },
  search_solutions: { icon: Lightbulb, label: "Solution Search", color: "text-cyan-400" },
};

function ToolCallItem({ tool }: { tool: ToolCall }) {
  const [expanded, setExpanded] = useState(false);
  const config = TOOL_CONFIG[tool.name] || { 
    icon: Code, 
    label: tool.name, 
    color: "text-muted-foreground" 
  };
  const Icon = config.icon;

  const duration = tool.completedAt && tool.startedAt 
    ? ((tool.completedAt - tool.startedAt) / 1000).toFixed(1)
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="border border-border/50 rounded-lg bg-card/50 backdrop-blur-sm overflow-hidden"
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 p-2.5 text-left hover:bg-accent/30 transition-colors"
      >
        <div className={cn("p-1.5 rounded-md bg-background/50", config.color)}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium">{config.label}</span>
        </div>
        <div className="flex items-center gap-2">
          {tool.status === "running" && (
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          )}
          {tool.status === "completed" && (
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          )}
          {tool.status === "failed" && (
            <span className="text-xs text-destructive">Failed</span>
          )}
          {duration && (
            <span className="text-xs text-muted-foreground">{duration}s</span>
          )}
          {tool.result && (
            expanded ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            )
          )}
        </div>
      </button>

      <AnimatePresence>
        {expanded && tool.result && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-border/50"
          >
            <div className="p-3 text-xs">
              <pre className="bg-background/50 rounded-md p-2 overflow-x-auto">
                {typeof tool.result === "string" 
                  ? tool.result 
                  : JSON.stringify(tool.result, null, 2)}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function ToolCallIndicator({ toolCalls, className }: ToolCallIndicatorProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const activeCount = toolCalls.filter(t => t.status === "running").length;
  const completedCount = toolCalls.filter(t => t.status === "completed").length;

  useEffect(() => {
    // Auto-collapse after all tools complete
    if (activeCount === 0 && completedCount === toolCalls.length && toolCalls.length > 0) {
      const timer = setTimeout(() => setIsCollapsed(true), 2000);
      return () => clearTimeout(timer);
    }
  }, [activeCount, completedCount, toolCalls.length]);

  if (toolCalls.length === 0) return null;

  return (
    <div className={cn("space-y-2", className)}>
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        {isCollapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronDown className="h-4 w-4" />
        )}
        <span className="font-medium">
          Tools Used ({completedCount}/{toolCalls.length})
        </span>
        {activeCount > 0 && (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
        )}
      </button>

      <AnimatePresence>
        {!isCollapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="space-y-1.5 overflow-hidden"
          >
            {toolCalls.map((tool) => (
              <ToolCallItem key={tool.id} tool={tool} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
