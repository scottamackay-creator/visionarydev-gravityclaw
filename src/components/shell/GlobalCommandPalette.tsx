import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Home,
  LayoutDashboard,
  Bot,
  ShieldCheck,
  Store,
  Puzzle,
  Users,
  BookOpen,
  Settings,
  Shield,
  Zap,
  Crown,
  MessageSquare,
  Plus,
  Search,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface GlobalCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const navigationCommands = [
  { title: "Home", icon: Home, path: "/", keywords: ["landing", "start"] },
  { title: "Dashboard", icon: LayoutDashboard, path: "/dashboard", keywords: ["projects", "overview"] },
  { title: "New Project", icon: Plus, path: "/chat", keywords: ["create", "build", "start"] },
  { title: "AI Team", icon: Bot, path: "/agents", keywords: ["agents", "ai", "assistants"] },
  { title: "Protection", icon: ShieldCheck, path: "/protection", keywords: ["security", "alexander"] },
  { title: "Templates", icon: Store, path: "/marketplace", keywords: ["marketplace", "themes"] },
  { title: "Plugins", icon: Puzzle, path: "/plugins", keywords: ["extensions", "addons"] },
  { title: "Community", icon: Users, path: "/community", keywords: ["forum", "discuss"] },
  { title: "Tutorials", icon: BookOpen, path: "/tutorials", keywords: ["learn", "help", "guide"] },
  { title: "Pricing", icon: Crown, path: "/pricing", keywords: ["plans", "upgrade", "subscription"] },
  { title: "Account", icon: Settings, path: "/account", keywords: ["profile", "settings"] },
];

const adminCommands = [
  { title: "Admin Hub", icon: Shield, path: "/admin", keywords: ["admin", "management"] },
  { title: "User Management", icon: Users, path: "/admin/users", keywords: ["users", "accounts"] },
  { title: "Control Room", icon: Zap, path: "/admin/control-room", keywords: ["control", "operations"] },
  { title: "System Settings", icon: Settings, path: "/admin/settings", keywords: ["config", "system"] },
];

export function GlobalCommandPalette({ open, onOpenChange }: GlobalCommandPaletteProps) {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [search, setSearch] = useState("");

  // Global keyboard shortcut
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || e.key === "/") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  const handleSelect = (path: string) => {
    navigate(path);
    onOpenChange(false);
    setSearch("");
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput 
        placeholder="Search pages, commands..." 
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        
        <CommandGroup heading="Navigation">
          {navigationCommands.map((cmd) => (
            <CommandItem
              key={cmd.path}
              value={`${cmd.title} ${cmd.keywords.join(" ")}`}
              onSelect={() => handleSelect(cmd.path)}
              className="flex items-center gap-3 cursor-pointer"
            >
              <cmd.icon className="w-4 h-4 text-muted-foreground" />
              <span>{cmd.title}</span>
            </CommandItem>
          ))}
        </CommandGroup>

        {isAdmin && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Admin">
              {adminCommands.map((cmd) => (
                <CommandItem
                  key={cmd.path}
                  value={`${cmd.title} ${cmd.keywords.join(" ")}`}
                  onSelect={() => handleSelect(cmd.path)}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <cmd.icon className="w-4 h-4 text-muted-foreground" />
                  <span>{cmd.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        <CommandSeparator />
        <CommandGroup heading="Quick Actions">
          <CommandItem
            value="new project create build"
            onSelect={() => handleSelect("/chat")}
            className="flex items-center gap-3 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-muted-foreground" />
            <span>Create New Project</span>
            <kbd className="ml-auto text-xs text-muted-foreground">⌘N</kbd>
          </CommandItem>
          <CommandItem
            value="search find"
            onSelect={() => {}}
            className="flex items-center gap-3 cursor-pointer"
          >
            <Search className="w-4 h-4 text-muted-foreground" />
            <span>Search Projects</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
