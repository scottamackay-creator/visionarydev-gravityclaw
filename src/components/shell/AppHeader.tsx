import { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Bell, 
  LogOut,
  Command,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { GlobalCommandPalette } from "./GlobalCommandPalette";
import { useState } from "react";

interface AppHeaderProps {
  children?: ReactNode;
}

// Breadcrumb path mapping
const pathNames: Record<string, string> = {
  "/": "Home",
  "/dashboard": "Dashboard",
  "/chat": "Builder",
  "/agents": "AI Team",
  "/protection": "Protection",
  "/marketplace": "Templates",
  "/plugins": "Plugins",
  "/community": "Community",
  "/tutorials": "Tutorials",
  "/account": "Account",
  "/pricing": "Pricing",
  "/admin": "Admin",
  "/admin/users": "Users",
  "/admin/settings": "Settings",
  "/admin/control-room": "Control Room",
};

export function AppHeader({ children }: AppHeaderProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [commandOpen, setCommandOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  // Generate breadcrumb
  const pathSegments = location.pathname.split("/").filter(Boolean);
  const breadcrumbs = pathSegments.map((segment, index) => {
    const path = "/" + pathSegments.slice(0, index + 1).join("/");
    return {
      label: pathNames[path] || segment.charAt(0).toUpperCase() + segment.slice(1),
      path,
    };
  });

  return (
    <>
      <header className="sticky top-0 z-40 h-14 bg-background/80 backdrop-blur-md border-b border-border flex items-center gap-4 px-4">
        <SidebarTrigger className="shrink-0" />
        
        {/* Breadcrumb */}
        <nav className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link to="/dashboard" className="hover:text-foreground transition-colors">
            Dashboard
          </Link>
          {breadcrumbs.map((crumb, i) => (
            <div key={crumb.path} className="flex items-center gap-1.5">
              <span>/</span>
              {i === breadcrumbs.length - 1 ? (
                <span className="text-foreground font-medium">{crumb.label}</span>
              ) : (
                <Link to={crumb.path} className="hover:text-foreground transition-colors">
                  {crumb.label}
                </Link>
              )}
            </div>
          ))}
        </nav>

        {/* Custom header content */}
        {children && <div className="flex-1">{children}</div>}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right side actions */}
        <div className="flex items-center gap-2">
          {/* Search / Command Palette Trigger */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCommandOpen(true)}
            className="hidden sm:flex items-center gap-2 text-muted-foreground h-9 px-3"
          >
            <Search className="w-4 h-4" />
            <span className="text-sm">Search...</span>
            <kbd className="hidden md:inline-flex h-5 items-center gap-1 rounded border bg-muted px-1.5 text-xs text-muted-foreground">
              <Command className="w-3 h-3" />K
            </kbd>
          </Button>

          {/* Mobile search */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCommandOpen(true)}
            className="sm:hidden h-9 w-9"
          >
            <Search className="w-4 h-4" />
          </Button>

          {/* Notifications */}
          <Button variant="ghost" size="icon" className="h-9 w-9 relative">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />
          </Button>

          <LanguageSwitcher />
          <ThemeToggle />

          {/* Sign out */}
          {user && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleSignOut}
              className="h-9 w-9"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          )}
        </div>
      </header>

      <GlobalCommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  );
}
