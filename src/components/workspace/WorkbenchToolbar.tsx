import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Sparkles,
  Cloud,
  Loader2,
  MoreHorizontal,
  Eye,
  Settings,
  History,
  Users,
  Smartphone,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DeviceSelector, type DeviceType } from "@/components/preview/DeviceFrame";
import { CollaboratorAvatars } from "@/components/editor/CollaboratorAvatars";

interface WorkbenchToolbarProps {
  projectTitle: string;
  editingTitle: boolean;
  saving: boolean;
  publishing: boolean;
  isPublished?: boolean;
  collaborators: any[];
  isConnected: boolean;
  previewDevice: DeviceType;
  onTitleChange: (title: string) => void;
  onTitleEdit: (editing: boolean) => void;
  onSaveTitle: () => void;
  onDeviceChange: (device: DeviceType) => void;
  onPublish: () => void;
  onSettingsOpen: () => void;
  onHistoryOpen: () => void;
  onExportOpen: () => void;
}

export function WorkbenchToolbar({
  projectTitle,
  editingTitle,
  saving,
  publishing,
  isPublished,
  collaborators,
  isConnected,
  previewDevice,
  onTitleChange,
  onTitleEdit,
  onSaveTitle,
  onDeviceChange,
  onPublish,
  onSettingsOpen,
  onHistoryOpen,
  onExportOpen,
}: WorkbenchToolbarProps) {
  return (
    <header className="flex items-center justify-between h-12 px-3 border-b border-border/50 bg-card/30 backdrop-blur-sm shrink-0 gap-2">
      <div className="flex items-center gap-2 min-w-0 flex-shrink">
        {/* Back button */}
        <Button variant="ghost" size="icon" asChild className="shrink-0 h-8 w-8">
          <Link to="/dashboard"><ArrowLeft className="w-4 h-4" /></Link>
        </Button>
        
        {/* Project title */}
        {editingTitle ? (
          <Input
            value={projectTitle}
            onChange={(e) => onTitleChange(e.target.value)}
            className="h-8 w-32 sm:w-48 text-sm"
            onBlur={onSaveTitle}
            onKeyDown={(e) => e.key === "Enter" && onSaveTitle()}
            autoFocus
          />
        ) : (
          <button
            onClick={() => onTitleEdit(true)}
            className="flex items-center gap-1.5 hover:bg-muted/30 px-2 py-1 rounded transition-colors min-w-0"
          >
            <Sparkles className="w-4 h-4 text-primary shrink-0" />
            <span className="font-medium text-sm truncate max-w-[160px]">
              {projectTitle || "New Project"}
            </span>
          </button>
        )}

        {/* Save indicator */}
        {saving && (
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" />
            Saving...
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Collaborators */}
        {collaborators.length > 0 && (
          <div className="hidden sm:flex items-center gap-2 pr-2 border-r border-border/50">
            <CollaboratorAvatars collaborators={collaborators} />
            {isConnected && (
              <span className="text-[10px] text-green-500 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Live
              </span>
            )}
          </div>
        )}

        {/* Device Preview */}
        <DeviceSelector 
          value={previewDevice} 
          onChange={onDeviceChange}
          className="hidden md:flex"
        />

        {/* Publish button */}
        <Button
          onClick={onPublish}
          disabled={publishing}
          size="sm"
          className="gap-1.5 bg-primary hover:bg-primary/90"
        >
          {publishing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Cloud className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">
            {isPublished ? "Update" : "Publish"}
          </span>
        </Button>

        {/* More menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 bg-popover">
            <DropdownMenuItem onClick={onSettingsOpen}>
              <Settings className="w-4 h-4 mr-2" />
              Project Settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onHistoryOpen}>
              <History className="w-4 h-4 mr-2" />
              Version History
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onExportOpen}>
              <Smartphone className="w-4 h-4 mr-2" />
              Export to Mobile
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
