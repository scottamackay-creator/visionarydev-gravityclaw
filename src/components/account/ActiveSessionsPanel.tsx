import React from 'react';
import { Monitor, Smartphone, Tablet, LogOut, RefreshCw, Clock, MapPin, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessionTracker, ActiveSession } from '@/hooks/useSessionTracker';
import { formatDistanceToNow } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const getDeviceIcon = (deviceType: string | null) => {
  switch (deviceType) {
    case 'mobile':
      return <Smartphone className="h-5 w-5" />;
    case 'tablet':
      return <Tablet className="h-5 w-5" />;
    default:
      return <Monitor className="h-5 w-5" />;
  }
};

const getWorkspaceModeColor = (mode: string | null) => {
  switch (mode) {
    case 'primary':
      return 'bg-primary/20 text-primary';
    case 'monitor':
      return 'bg-blue-500/20 text-blue-500';
    case 'preview':
      return 'bg-green-500/20 text-green-500';
    case 'security':
      return 'bg-red-500/20 text-red-500';
    default:
      return 'bg-muted text-muted-foreground';
  }
};

function SessionCard({ session, onSignOut }: { session: ActiveSession; onSignOut: () => void }) {
  const lastActive = formatDistanceToNow(new Date(session.last_activity), { addSuffix: true });

  return (
    <div className={`flex items-center justify-between p-4 rounded-lg border ${
      session.is_current ? 'border-primary bg-primary/5' : 'border-border bg-card'
    }`}>
      <div className="flex items-center gap-4">
        <div className={`p-2 rounded-lg ${session.is_current ? 'bg-primary/20' : 'bg-muted'}`}>
          {getDeviceIcon(session.device_type)}
        </div>
        
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="font-medium">{session.device_name || 'Unknown Device'}</span>
            {session.is_current && (
              <Badge variant="default" className="text-xs">This device</Badge>
            )}
            {session.workspace_mode && (
              <Badge className={`text-xs ${getWorkspaceModeColor(session.workspace_mode)}`}>
                {session.workspace_mode}
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {lastActive}
            </span>
            {session.ip_address && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {session.ip_address}
              </span>
            )}
          </div>
        </div>
      </div>
      
      {!session.is_current && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
              <LogOut className="h-4 w-4 mr-1" />
              Sign out
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Sign out this device?</AlertDialogTitle>
              <AlertDialogDescription>
                This will sign out {session.device_name || 'this device'}. Any unsaved work on that device will be lost.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onSignOut}>Sign out</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

export function ActiveSessionsPanel() {
  const {
    mySessions,
    sessionCount,
    maxSessions,
    isAdmin,
    loading,
    signOutSession,
    signOutOtherSessions,
    signOutEverywhere,
    refreshSessions
  } = useSessionTracker();

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-60" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  const otherSessionsCount = mySessions.filter(s => !s.is_current).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Active Sessions
            </CardTitle>
            <CardDescription>
              {sessionCount} of {maxSessions} sessions active
              {isAdmin && ' (Admin: 4 device limit)'}
            </CardDescription>
          </div>
          <Button variant="ghost" size="icon" onClick={refreshSessions}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Session list */}
        <div className="space-y-3">
          {mySessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              onSignOut={() => signOutSession(session.session_id)}
            />
          ))}
        </div>

        {/* Actions */}
        {otherSessionsCount > 0 && (
          <div className="flex flex-col sm:flex-row gap-2 pt-4 border-t">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="flex-1">
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign out other devices ({otherSessionsCount})
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Sign out all other devices?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will sign out all {otherSessionsCount} other device{otherSessionsCount !== 1 ? 's' : ''}. 
                    Any unsaved work on those devices will be lost.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={signOutOtherSessions}>
                    Sign out all others
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="flex-1">
                  Sign out everywhere
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Sign out everywhere?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will sign you out from all devices including this one. 
                    You will need to sign in again.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={signOutEverywhere} className="bg-destructive hover:bg-destructive/90">
                    Sign out everywhere
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}

        {sessionCount === 1 && (
          <p className="text-sm text-muted-foreground text-center py-2">
            This is your only active session
          </p>
        )}
      </CardContent>
    </Card>
  );
}
