import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Lightbulb,
  Search,
  Users,
  Settings,
  Layout,
  Rocket,
  Puzzle,
  Bug,
  Palette,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMode } from "@/components/chat/ChatModeToggle";

interface QuickAction {
  id: string;
  label: string;
  icon: React.ElementType;
  prompt: string;
  description: string;
}

const CHAT_MODE_ACTIONS: QuickAction[] = [
  {
    id: "brainstorm",
    label: "Brainstorm",
    icon: Lightbulb,
    prompt: "Help me brainstorm features for this project. What would make it stand out?",
    description: "Generate feature ideas",
  },
  {
    id: "competitive",
    label: "Analyze",
    icon: Search,
    prompt: "What do competitors in this space do well? What can we do better?",
    description: "Competitive analysis",
  },
  {
    id: "personas",
    label: "Personas",
    icon: Users,
    prompt: "Create user personas for this project. Who are we building for?",
    description: "Define target users",
  },
  {
    id: "techstack",
    label: "Tech Stack",
    icon: Settings,
    prompt: "What's the best tech stack for this project? Consider scalability and maintainability.",
    description: "Architecture advice",
  },
  {
    id: "wireframe",
    label: "Wireframe",
    icon: Layout,
    prompt: "Create a wireframe outline for the main screens. Describe the layout and key elements.",
    description: "Layout planning",
  },
];

const CREATE_MODE_ACTIONS: QuickAction[] = [
  {
    id: "landing",
    label: "Landing",
    icon: Rocket,
    prompt: "/build a stunning landing page with hero, features, testimonials, and CTA sections",
    description: "Build landing page",
  },
  {
    id: "component",
    label: "Component",
    icon: Puzzle,
    prompt: "/component ",
    description: "Create a component",
  },
  {
    id: "fix",
    label: "Fix Bug",
    icon: Bug,
    prompt: "/fix ",
    description: "Debug an issue",
  },
  {
    id: "improve",
    label: "Improve",
    icon: Palette,
    prompt: "/improve the styling to be more modern and polished",
    description: "Enhance design",
  },
  {
    id: "animate",
    label: "Animate",
    icon: Sparkles,
    prompt: "/animate add smooth micro-interactions and hover effects",
    description: "Add animations",
  },
];

export interface ModeSpecificActionsProps {
  mode: ChatMode;
  onSelectAction?: (prompt: string) => void;
  onActionSelect?: (prompt: string) => void; // Alias for onSelectAction
  className?: string;
}

export function ModeSpecificActions({
  mode,
  onSelectAction,
  onActionSelect,
  className,
}: ModeSpecificActionsProps) {
  const actions = mode === "chat" ? CHAT_MODE_ACTIONS : CREATE_MODE_ACTIONS;
  const handleSelect = onSelectAction || onActionSelect || (() => {});
  const accentColor = mode === "chat" ? "amber" : "primary";

  return (
    <TooltipProvider>
      <div className={cn("flex items-center gap-1 overflow-x-auto px-3 py-1.5 border-b border-border/30", className)}>
        {actions.map((action) => (
          <Tooltip key={action.id}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "h-7 px-2 gap-1.5 shrink-0 text-xs",
                  mode === "chat"
                    ? "hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400"
                    : "hover:bg-primary/10 hover:text-primary"
                )}
                onClick={() => handleSelect(action.prompt)}
              >
                <action.icon className="w-3 h-3" />
                <span className="hidden sm:inline">{action.label}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              <p>{action.description}</p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
