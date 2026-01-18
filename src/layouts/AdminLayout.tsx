import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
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
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Users,
  Settings,
  Zap,
  Shield,
  Bot,
  Activity,
  FileText,
  AlertTriangle,
  Code,
  FlaskConical,
  Palette,
  Scale,
  Heart,
  ChevronLeft,
  Bug,
  UserCheck,
  Sparkles,
  Database,
  Bell,
  ShieldCheck,
  Cloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AdminLayoutProps {
  children: ReactNode;
}

// Admin navigation categories
const adminCategories = [
  {
    label: "Overview",
    items: [
      { title: "Dashboard", url: "/admin", icon: LayoutDashboard },
      { title: "System Monitor", url: "/admin/system", icon: Activity },
      { title: "Alerts", url: "/admin/alerts", icon: Bell },
    ],
  },
  {
    label: "Users & Security",
    items: [
      { title: "User Management", url: "/admin/users", icon: Users },
      { title: "Role Management", url: "/admin/roles", icon: UserCheck },
      { title: "Security Center", url: "/admin/security", icon: Shield },
      { title: "Audit Logs", url: "/admin/audit", icon: FileText },
    ],
  },
  {
    label: "AI Agents",
    items: [
      { title: "Commander", url: "/admin/commander", icon: Zap },
      { title: "Review Board", url: "/admin/review-board", icon: CheckSquare },
      { title: "Sage", url: "/admin/sage", icon: Bot },
      { title: "Echo", url: "/admin/echo", icon: MessageSquare },
      { title: "Phoenix", url: "/admin/phoenix", icon: Sparkles },
      { title: "Aura Studio", url: "/admin/aura", icon: Palette },
      { title: "Alexander", url: "/admin/alexander-curator", icon: ShieldCheck },
    ],
  },
  {
    label: "Development",
    items: [
      { title: "Control Room", url: "/admin/control-room", icon: Code },
      { title: "Dev Lab", url: "/admin/dev-lab", icon: FlaskConical },
      { title: "Synthetic Lab", url: "/admin/synthetics", icon: Database },
      { title: "Bug Review", url: "/admin/bugs", icon: Bug },
    ],
  },
  {
    label: "Content & Legal",
    items: [
      { title: "Legal Lab", url: "/admin/legal", icon: Scale },
      { title: "Compliance", url: "/admin/compliance", icon: FileText },
    ],
  },
  {
    label: "System",
    items: [
      { title: "Cloudflare", url: "/admin/cloudflare", icon: Cloud },
      { title: "Ecosystem Health", url: "/admin/ecosystem", icon: Heart },
      { title: "Agent Evolution", url: "/admin/evolution", icon: Activity },
      { title: "Settings", url: "/admin/settings", icon: Settings },
      { title: "Redemption Codes", url: "/admin/redemption-codes", icon: Gift },
    ],
  },
];

// Missing icons import
import { CheckSquare, MessageSquare, Gift } from "lucide-react";

function AdminSidebarContent() {
  const { state } = useSidebar();
  const location = useLocation();
  const collapsed = state === "collapsed";

  const isActive = (path: string) => location.pathname === path;

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="p-4">
        <Link to="/admin" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-destructive to-destructive/70 flex items-center justify-center shrink-0 shadow-lg">
            <Shield className="w-5 h-5 text-destructive-foreground" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-sm text-sidebar-foreground">Admin Hub</span>
              <span className="text-xs text-sidebar-foreground/60">Command Center</span>
            </div>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <ScrollArea className="flex-1">
          {adminCategories.map((category, idx) => (
            <SidebarGroup key={category.label}>
              <SidebarGroupLabel className="text-xs uppercase tracking-wider">
                {category.label}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {category.items.map((item) => (
                    <SidebarMenuItem key={item.url}>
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
              {idx < adminCategories.length - 1 && <SidebarSeparator className="my-2" />}
            </SidebarGroup>
          ))}
        </ScrollArea>
      </SidebarContent>

      <SidebarFooter className="p-3">
        <Link to="/dashboard">
          <Button variant="outline" size="sm" className="w-full gap-2">
            <ChevronLeft className="w-4 h-4" />
            {!collapsed && "Back to App"}
          </Button>
        </Link>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen flex w-full bg-background">
        <AdminSidebarContent />
        <div className="flex-1 flex flex-col min-w-0">
          {/* Admin Header */}
          <header className="sticky top-0 z-40 h-14 bg-background/80 backdrop-blur-md border-b border-border flex items-center gap-4 px-4">
            <SidebarTrigger className="shrink-0" />
            <div className="flex items-center gap-2 text-sm">
              <Shield className="w-4 h-4 text-destructive" />
              <span className="font-medium text-foreground">Admin Mode</span>
            </div>
            <div className="flex-1" />
            <Link to="/dashboard">
              <Button variant="ghost" size="sm" className="gap-2">
                <ChevronLeft className="w-4 h-4" />
                Exit Admin
              </Button>
            </Link>
          </header>
          
          {/* Main Content */}
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
