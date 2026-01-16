import React, { memo } from 'react';
import { Monitor, Smartphone, Tablet, Activity, Eye, Shield, Clock, Wifi, WifiOff, MapPin } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useSessionTracker, ActiveSession } from '@/hooks/useSessionTracker';
import { useDeviceMessaging } from '@/hooks/useDeviceMessaging';
import { DeviceInteractionMenu } from './DeviceInteractionMenu';
import { formatDistanceToNow } from 'date-fns';

const getDeviceIcon = (deviceType: string | null, className: string = "h-8 w-8") => {
  switch (deviceType) {
    case 'mobile':
      return <Smartphone className={className} />;
    case 'tablet':
      return <Tablet className={className} />;
    default:
      return <Monitor className={className} />;
  }
};

const getModeIcon = (mode: string | null) => {
  switch (mode) {
    case 'monitor':
      return <Activity className="h-3 w-3" />;
    case 'preview':
      return <Eye className="h-3 w-3" />;
    case 'security':
      return <Shield className="h-3 w-3" />;
    default:
      return <Monitor className="h-3 w-3" />;
  }
};

const getModeColor = (mode: string | null) => {
  switch (mode) {
    case 'primary':
      return 'border-primary bg-primary/10';
    case 'monitor':
      return 'border-blue-500 bg-blue-500/10';
    case 'preview':
      return 'border-green-500 bg-green-500/10';
    case 'security':
      return 'border-red-500 bg-red-500/10';
    default:
      return 'border-muted bg-muted/10';
  }
};

type ActivityStatus = 'active' | 'idle' | 'stale' | 'reconnecting';

const getActivityStatus = (lastActivity: string): ActivityStatus => {
  const now = Date.now();
  const lastActive = new Date(lastActivity).getTime();
  const diffMs = now - lastActive;
  
  // Active: within 45 seconds (more generous for heartbeat timing)
  if (diffMs < 45 * 1000) return 'active';
  // Idle: 45s to 90s
  if (diffMs < 90 * 1000) return 'idle';
  // Reconnecting: 90s to 3 minutes
  if (diffMs < 3 * 60 * 1000) return 'reconnecting';
  // Stale: older than 3 minutes
  return 'stale';
};

const getStatusDot = (status: ActivityStatus) => {
  switch (status) {
    case 'active':
      return <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />;
    case 'idle':
      return <span className="h-2 w-2 rounded-full bg-yellow-500" />;
    case 'reconnecting':
      return <span className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />;
    case 'stale':
      return <span className="h-2 w-2 rounded-full bg-muted-foreground" />;
  }
};

interface DeviceSlotProps {
  session?: ActiveSession;
  slotNumber: number;
  onPing?: () => void;
  onNavigate?: (route: string) => void;
  onNotify?: (message: string) => void;
  onRequestAttention?: () => void;
  onSignOut?: () => void;
}

const DeviceSlot = memo(function DeviceSlot({ 
  session, 
  slotNumber,
  onPing,
  onNavigate,
  onNotify,
  onRequestAttention,
  onSignOut
}: DeviceSlotProps) {
  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center p-4 rounded-lg border-2 border-dashed border-muted min-h-[160px] device-slot-empty">
        <div className="p-3 rounded-full bg-muted/50 mb-2">
          <Monitor className="h-6 w-6 text-muted-foreground" />
        </div>
        <span className="text-sm text-muted-foreground">Slot {slotNumber}</span>
        <span className="text-xs text-muted-foreground">Available</span>
      </div>
    );
  }

  const activityStatus = getActivityStatus(session.last_activity);
  const lastActive = formatDistanceToNow(new Date(session.last_activity), { addSuffix: true });
  const routeDisplay = session.current_route || '/';

  return (
    <div className={`flex flex-col items-center p-4 rounded-lg border-2 ${getModeColor(session.workspace_mode)} min-h-[160px] relative device-slot-active`}>
      {/* Status indicator */}
      <div className="absolute top-2 right-2 flex items-center gap-1">
        {getStatusDot(activityStatus)}
        {activityStatus === 'active' ? (
          <Wifi className="h-3 w-3 text-green-500" />
        ) : activityStatus === 'reconnecting' ? (
          <Wifi className="h-3 w-3 text-orange-500 animate-pulse" />
        ) : (
          <WifiOff className="h-3 w-3 text-muted-foreground" />
        )}
      </div>

      {/* Current device badge */}
      {session.is_current && (
        <Badge variant="default" className="absolute top-2 left-2 text-[10px] px-1.5">
          This Device
        </Badge>
      )}

      {/* Device icon */}
      <div className="p-3 rounded-full bg-background mb-2 mt-4">
        {getDeviceIcon(session.device_type)}
      </div>

      {/* Device name */}
      <span className="text-sm font-medium text-center line-clamp-1">
        {session.device_name?.split(' on ')[0] || 'Device'}
      </span>
      <span className="text-xs text-muted-foreground text-center line-clamp-1">
        {session.device_name?.split(' on ')[1] || session.device_type}
      </span>

      {/* Current route */}
      <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
        <MapPin className="h-3 w-3" />
        <span className="truncate max-w-[100px]" title={routeDisplay}>
          {routeDisplay}
        </span>
      </div>

      {/* Mode badge */}
      <Badge variant="outline" className="mt-2 gap-1 text-xs">
        {getModeIcon(session.workspace_mode)}
        {session.workspace_mode || 'primary'}
      </Badge>

      {/* Last activity */}
      <span className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
        <Clock className="h-2.5 w-2.5" />
        {lastActive}
      </span>

      {/* Interaction menu */}
      <div className="absolute bottom-2 right-2">
        {onPing && onNavigate && onNotify && onRequestAttention && onSignOut && (
          <DeviceInteractionMenu
            sessionId={session.session_id}
            deviceName={session.device_name || 'Unknown Device'}
            isCurrent={session.is_current}
            onPing={onPing}
            onNavigate={onNavigate}
            onNotify={onNotify}
            onRequestAttention={onRequestAttention}
            onSignOut={onSignOut}
          />
        )}
      </div>
    </div>
  );
});

export function AdminDeviceGrid() {
  const { mySessions, isAdmin, maxSessions, currentSessionId, signOutSession } = useSessionTracker();
  const { sendPing, sendNavigate, sendNotification, requestAttention } = useDeviceMessaging(currentSessionId);

  if (!isAdmin) return null;

  // Create 6 slots (updated from 4), fill with sessions
  const slots = Array.from({ length: Math.max(maxSessions, 6) }, (_, i) => mySessions[i]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Monitor className="h-5 w-5" />
          Your Devices
        </CardTitle>
        <CardDescription>
          {mySessions.length} of {maxSessions} device slots active • Real-time tracking
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {slots.map((session, index) => (
            <DeviceSlot 
              key={session?.id || `empty-${index}`} 
              session={session} 
              slotNumber={index + 1}
              onPing={session ? () => sendPing(session.session_id) : undefined}
              onNavigate={session ? (route) => sendNavigate(session.session_id, route) : undefined}
              onNotify={session ? (msg) => sendNotification(session.session_id, msg) : undefined}
              onRequestAttention={session ? () => requestAttention(session.session_id) : undefined}
              onSignOut={session ? () => signOutSession(session.session_id) : undefined}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
