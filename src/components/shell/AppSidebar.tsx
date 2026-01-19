import { Link, useLocation } from "react-router-dom";
import {
  Home,
  LayoutDashboard,
  Store,
  Puzzle,
  Users,
  Shield,
  Settings,
  Crown,
  Sparkles,
  MessageSquare,
  BookOpen,
  HelpCircle,
  ChevronRight,
  Zap,
  Bot,
  ShieldCheck,
  Globe,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { XPProgressBar } from "@/components/dashboard/XPProgressBar";
import { CreditDisplay } from "@/components/credits/CreditDisplay";
import { SubscriptionBadge } from "@/components/ui/subscription-badge";
import { cn } from "@/lib/utils";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useState } from "react";

const mainNavItems = [
  { title: "Dashboard", url: "/dashboard", icon: Home },
  { title: "Sites", url: "/sites", icon: Globe },
  { title: "AI Team", url: "/agents", icon: Bot },
  { title: "Protection", url: "/protection", icon: ShieldCheck },
];

const resourceItems = [
  { title: "Templates", url: "/marketplace", icon: Store },
  { title: "Plugins", url: "/plugins", icon: Puzzle },
  { title: "Community", url: "/community", icon: Users },
  { title: "Tutorials", url: "/tutorials", icon: BookOpen },
];

const adminItems = [
  { title: "Admin Hub", url: "/admin", icon: Shield },
  { title: "Users", url: "/admin/users", icon: Users },
  { title: "Control Room", url: "/admin/control-room", icon: Zap },
  { title: "Settings", url: "/admin/settings", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();
  const { user, profile, subscriptionTier, isLifetime, isAdmin } = useAuth();
  const [adminOpen, setAdminOpen] = useState(false);
  const collapsed = state === "collapsed";

  const isActive = (path: string) => {
    if (path === "/dashboard") return location.pathname === "/" || location.pathname === "/dashboard";
    return location.pathname.startsWith(path);
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      {/* Logo */}
      <SidebarHeader className="p-4">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0 shadow-lg">
            <span className="text-primary-foreground font-bold text-lg">V</span>
          </div>
          {!collapsed && (
            <span className="font-bold text-lg text-sidebar-foreground truncate">
              VisionaryDev
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {/* Quick Actions */}
        {!collapsed && (
          <SidebarGroup>
            <SidebarGroupContent>
              <Link 
                to="/chat"
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                New Project
              </Link>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {collapsed && (
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild tooltip="New Project">
                    <Link to="/chat" className="bg-primary text-primary-foreground hover:bg-primary/90">
                      <Sparkles className="w-4 h-4" />
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        <SidebarSeparator />

        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                  >
                    <Link to={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {/* Resources */}
        <SidebarGroup>
          <SidebarGroupLabel>Resources</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {resourceItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                  >
                    <Link to={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Admin Section - Collapsible */}
        {isAdmin && (
          <>
            <SidebarSeparator />
            <SidebarGroup>
              <Collapsible open={adminOpen} onOpenChange={setAdminOpen}>
                <CollapsibleTrigger asChild>
                  <SidebarGroupLabel className="cursor-pointer hover:bg-sidebar-accent rounded-md px-2 flex items-center justify-between">
                    <span>Admin</span>
                    <ChevronRight className={cn(
                      "w-4 h-4 transition-transform",
                      adminOpen && "rotate-90"
                    )} />
                  </SidebarGroupLabel>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {adminItems.map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            asChild
                            isActive={isActive(item.url)}
                            tooltip={item.title}
                          >
                            <Link to={item.url}>
                              <item.icon className="w-4 h-4" />
                              <span>{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </CollapsibleContent>
              </Collapsible>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="p-3 space-y-3">
        {!collapsed && user && (
          <>
            <div className="px-2">
              <XPProgressBar compact />
            </div>
            <SidebarSeparator />
            <div className="flex items-center justify-between px-2">
              <CreditDisplay compact />
              <Link to="/pricing">
                <Crown className="w-4 h-4 text-amber-500 hover:text-amber-400 transition-colors" />
              </Link>
            </div>
            <SidebarSeparator />
            <div className="flex items-center gap-2 px-2">
              <SubscriptionBadge tier={subscriptionTier} isLifetime={isLifetime} size="sm" />
              <span className="text-xs text-sidebar-foreground/70 truncate">
                {profile?.display_name || user?.email}
              </span>
            </div>
          </>
        )}
        
        {collapsed && user && (
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Account">
                <Link to="/account">
                  <Settings className="w-4 h-4" />
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Help">
                <Link to="/tutorials">
                  <HelpCircle className="w-4 h-4" />
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
