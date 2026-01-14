import { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";

interface AdminOnlyProps {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Component wrapper that only renders children for admin users.
 * Non-admins see nothing (or the optional fallback).
 * 
 * SECURITY NOTE: This is a UX-only check to hide admin UI elements.
 * It is NOT a security boundary. All actual security enforcement happens:
 * 1. Via RLS policies using the has_role() SECURITY DEFINER function
 * 2. Via edge function authentication checks
 * 3. Via AdminRoute component which uses server-verified admin status
 * 
 * Users could modify client code to see admin UI, but they cannot
 * perform any admin actions because all mutations are protected server-side.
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
