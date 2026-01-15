import React from 'react';
import { AlertTriangle, X, Monitor, Smartphone, Tablet, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSessionTracker, ActiveSession } from '@/hooks/useSessionTracker';

const getDeviceIcon = (deviceType: string | null) => {
  switch (deviceType) {
    case 'mobile':
      return <Smartphone className="h-4 w-4" />;
    case 'tablet':
      return <Tablet className="h-4 w-4" />;
    default:
      return <Monitor className="h-4 w-4" />;
  }
};

export function ConcurrentSessionWarning() {
  const { 
    showWarning, 
    mySessions, 
    maxSessions, 
    isAdmin,
    signOutOtherSessions, 
    dismissWarning 
  } = useSessionTracker();

  // Don't show for admins (they can have up to 4 devices)
  if (!showWarning || isAdmin) return null;

  const otherSessions = mySessions.filter(s => !s.is_current);

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-warning/90 text-warning-foreground px-4 py-3 shadow-lg animate-in slide-in-from-top duration-300">
      <div className="container mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 flex-shrink-0" />
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
            <span className="font-medium">
              Session limit exceeded ({mySessions.length}/{maxSessions})
            </span>
            <span className="text-sm opacity-90">
              You're logged in on {otherSessions.length} other device{otherSessions.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Show other devices */}
          <div className="hidden md:flex items-center gap-2 mr-2">
            {otherSessions.slice(0, 2).map((session) => (
              <div 
                key={session.id} 
                className="flex items-center gap-1 text-xs bg-background/20 px-2 py-1 rounded"
              >
                {getDeviceIcon(session.device_type)}
                <span className="max-w-[100px] truncate">{session.device_name}</span>
              </div>
            ))}
            {otherSessions.length > 2 && (
              <span className="text-xs">+{otherSessions.length - 2} more</span>
            )}
          </div>
          
          <Button
            variant="secondary"
            size="sm"
            onClick={signOutOtherSessions}
            className="flex items-center gap-1"
          >
            <LogOut className="h-3 w-3" />
            <span className="hidden sm:inline">Sign out others</span>
          </Button>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={dismissWarning}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
