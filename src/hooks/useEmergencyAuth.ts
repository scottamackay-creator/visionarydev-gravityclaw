import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * SECURITY NOTE: Emergency auth tokens in sessionStorage
 * 
 * This hook stores emergency session tokens in sessionStorage for convenience.
 * While sessionStorage clears on tab close (more secure than localStorage),
 * tokens could be stolen if XSS vulnerabilities exist.
 * 
 * Mitigations in place:
 * 1. Tokens have short expiration times (set server-side)
 * 2. sessionStorage clears when tab closes
 * 3. Server validates token on every sensitive operation
 * 4. Token is validated against IP binding server-side
 * 5. Tokens are single-use by default
 * 
 * For maximum security, prefer regular Supabase auth over emergency auth.
 */

interface EmergencyAuthState {
  isAuthenticated: boolean;
  adminId: string | null;
  expiresAt: Date | null;
  error: string | null;
}

interface EmergencySession {
  adminId: string;
  token: string;
  expiresAt: Date;
}

export function useEmergencyAuth() {
  const [state, setState] = useState<EmergencyAuthState>({
    isAuthenticated: false,
    adminId: null,
    expiresAt: null,
    error: null,
  });
  const [loading, setLoading] = useState(false);

  const authenticate = useCallback(async (passphrase: string): Promise<boolean> => {
    setLoading(true);
    setState(prev => ({ ...prev, error: null }));

    try {
      const response = await supabase.functions.invoke('emergency-auth', {
        body: { passphrase },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      const data = response.data as { success: boolean; adminId?: string; token?: string; expiresAt?: string; error?: string };

      if (!data.success) {
        throw new Error(data.error || 'Authentication failed');
      }

      const session: EmergencySession = {
        adminId: data.adminId!,
        token: data.token!,
        expiresAt: new Date(data.expiresAt!),
      };

      // Store in sessionStorage (more secure than localStorage, clears on tab close)
      sessionStorage.setItem('emergency_session', JSON.stringify(session));

      setState({
        isAuthenticated: true,
        adminId: session.adminId,
        expiresAt: session.expiresAt,
        error: null,
      });

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      setState(prev => ({ ...prev, error: message }));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const validateSession = useCallback((): boolean => {
    try {
      const stored = sessionStorage.getItem('emergency_session');
      if (!stored) return false;

      const session: EmergencySession = JSON.parse(stored);
      const expiresAt = new Date(session.expiresAt);

      if (expiresAt < new Date()) {
        sessionStorage.removeItem('emergency_session');
        setState({
          isAuthenticated: false,
          adminId: null,
          expiresAt: null,
          error: 'Session expired',
        });
        return false;
      }

      setState({
        isAuthenticated: true,
        adminId: session.adminId,
        expiresAt,
        error: null,
      });

      return true;
    } catch {
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem('emergency_session');
    setState({
      isAuthenticated: false,
      adminId: null,
      expiresAt: null,
      error: null,
    });
  }, []);

  const getSessionToken = useCallback((): string | null => {
    try {
      const stored = sessionStorage.getItem('emergency_session');
      if (!stored) return null;
      const session: EmergencySession = JSON.parse(stored);
      return session.token;
    } catch {
      return null;
    }
  }, []);

  return {
    ...state,
    loading,
    authenticate,
    validateSession,
    logout,
    getSessionToken,
  };
}
