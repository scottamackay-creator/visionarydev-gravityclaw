import { useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface RouteTrackerProps {
  children: React.ReactNode;
}

export function RouteTracker({ children }: RouteTrackerProps) {
  const location = useLocation();
  const { user } = useAuth();
  const lastRouteRef = useRef<string>('');
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const updateRoute = useCallback(async (route: string) => {
    if (!user) return;
    
    const sessionId = sessionStorage.getItem('session_fingerprint');
    if (!sessionId) return;

    try {
      await supabase
        .from('active_sessions')
        .update({ 
          current_route: route,
          last_activity: new Date().toISOString()
        })
        .eq('session_id', sessionId);
    } catch (err) {
      console.error('Error updating route:', err);
    }
  }, [user]);

  useEffect(() => {
    const currentRoute = location.pathname;
    
    // Skip if route hasn't changed
    if (currentRoute === lastRouteRef.current) return;
    
    lastRouteRef.current = currentRoute;

    // Debounce route updates to prevent rapid-fire updates
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      updateRoute(currentRoute);
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [location.pathname, updateRoute]);

  return <>{children}</>;
}
