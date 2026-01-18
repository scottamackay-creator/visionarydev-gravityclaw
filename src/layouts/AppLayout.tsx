import { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";

interface AppLayoutProps {
  children: ReactNode;
  /** Hide sidebar for simpler layouts */
  hideSidebar?: boolean;
  /** Additional class for main content area */
  className?: string;
  /** Custom header content */
  headerContent?: ReactNode;
}

/**
 * Main application layout for authenticated users.
 * Includes sidebar navigation, header with breadcrumbs, and command palette.
 */
export function AppLayout({ children, hideSidebar, className, headerContent }: AppLayoutProps) {
  return (
    <AppShell hideSidebar={hideSidebar} className={className} headerContent={headerContent}>
      {children}
    </AppShell>
  );
}
