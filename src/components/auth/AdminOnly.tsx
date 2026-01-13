import { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";

interface AdminOnlyProps {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Component wrapper that only renders children for admin users.
 * Non-admins see nothing (or the optional fallback).
 * Uses the isAdmin flag from AuthContext which is derived from
 * server-side user_roles table data.
 */
export function AdminOnly({ children, fallback = null }: AdminOnlyProps) {
  const { isAdmin, loading } = useAuth();

  // Don't render anything while loading to prevent flash
  if (loading) {
    return null;
  }

  // Only render for verified admins
  if (!isAdmin) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
