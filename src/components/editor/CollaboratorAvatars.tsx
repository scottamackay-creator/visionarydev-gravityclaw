import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface Collaborator {
  id: string;
  email: string;
  displayName: string;
  color: string;
  activeFile?: string;
  lastSeen: string;
}

interface CollaboratorAvatarsProps {
  collaborators: Collaborator[];
  maxVisible?: number;
  className?: string;
}

export function CollaboratorAvatars({ 
  collaborators, 
  maxVisible = 4,
  className 
}: CollaboratorAvatarsProps) {
  if (collaborators.length === 0) return null;

  const visibleCollaborators = collaborators.slice(0, maxVisible);
  const remainingCount = collaborators.length - maxVisible;

  return (
    <TooltipProvider>
      <div className={cn("flex items-center -space-x-2", className)}>
        {visibleCollaborators.map((collaborator) => (
          <Tooltip key={collaborator.id}>
            <TooltipTrigger asChild>
              <Avatar 
                className="h-7 w-7 border-2 border-background cursor-pointer transition-transform hover:scale-110 hover:z-10"
                style={{ borderColor: collaborator.color }}
              >
                <AvatarFallback 
                  className="text-[10px] font-medium text-white"
                  style={{ backgroundColor: collaborator.color }}
                >
                  {collaborator.displayName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              <div className="flex flex-col gap-0.5">
                <span className="font-medium">{collaborator.displayName}</span>
                {collaborator.activeFile && (
                  <span className="text-muted-foreground">
                    Editing: {collaborator.activeFile.split('/').pop()}
                  </span>
                )}
              </div>
            </TooltipContent>
          </Tooltip>
        ))}
        
        {remainingCount > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Avatar className="h-7 w-7 border-2 border-background bg-muted cursor-pointer">
                <AvatarFallback className="text-[10px] font-medium">
                  +{remainingCount}
                </AvatarFallback>
              </Avatar>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              <div className="flex flex-col gap-0.5">
                {collaborators.slice(maxVisible).map((c) => (
                  <span key={c.id}>{c.displayName}</span>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  );
}
