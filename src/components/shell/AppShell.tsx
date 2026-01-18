import { ReactNode } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: ReactNode;
  /** Hide sidebar for public pages */
  hideSidebar?: boolean;
  /** Custom header content */
  headerContent?: ReactNode;
  /** Additional class for main content */
  className?: string;
}

export function AppShell({ 
  children, 
  hideSidebar = false, 
  headerContent,
  className 
}: AppShellProps) {
  if (hideSidebar) {
    return (
      <div className="min-h-screen bg-background flex flex-col w-full">
        {headerContent && (
          <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
            {headerContent}
          </header>
        )}
        <main className={cn("flex-1", className)}>
          {children}
        </main>
      </div>
    );
  }

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <AppHeader>{headerContent}</AppHeader>
          <main className={cn("flex-1 overflow-auto", className)}>
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
