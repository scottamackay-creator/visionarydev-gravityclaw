import { useEffect, useState } from 'react';
import { EmergencyLogin } from '@/components/admin/EmergencyLogin';
import { IsolatedControlRoom } from '@/components/admin/IsolatedControlRoom';
import { useEmergencyAuth } from '@/hooks/useEmergencyAuth';

/**
 * SecretVault - Isolated Admin Environment
 * 
 * This is a standalone admin portal that operates independently of the main app.
 * It provides emergency access to the Control Room even if the main site crashes.
 * 
 * Features:
 * - Passphrase-based authentication (no email/password)
 * - Session stored in sessionStorage (cleared on tab close)
 * - Minimal dependencies to reduce crash risk
 * - Direct database and edge function access
 */
export default function SecretVault() {
  const {
    isAuthenticated,
    adminId,
    expiresAt,
    error,
    loading,
    authenticate,
    validateSession,
    logout,
  } = useEmergencyAuth();

  const [initialized, setInitialized] = useState(false);

  // Check for existing valid session on mount
  useEffect(() => {
    const hasSession = validateSession();
    setInitialized(true);
    
    // Log access attempt (doesn't require auth)
    console.log('[SecretVault] Access attempt at', new Date().toISOString());
  }, [validateSession]);

  // Don't render until we've checked for existing session
  if (!initialized) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Show login if not authenticated
  if (!isAuthenticated || !adminId) {
    return (
      <EmergencyLogin
        onAuthenticate={authenticate}
        loading={loading}
        error={error}
      />
    );
  }

  // Show isolated control room
  return (
    <IsolatedControlRoom
      onLogout={logout}
      adminId={adminId}
      expiresAt={expiresAt}
    />
  );
}
