import React from 'react';
import { Monitor, Smartphone, Tablet, Activity, Eye, Shield, Clock, Wifi, WifiOff } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useSessionTracker, ActiveSession } from '@/hooks/useSessionTracker';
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

function DeviceSlot({ session, slotNumber }: { session?: ActiveSession; slotNumber: number }) {
  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center p-4 rounded-lg border-2 border-dashed border-muted min-h-[140px]">
        <div className="p-3 rounded-full bg-muted/50 mb-2">
          <Monitor className="h-6 w-6 text-muted-foreground" />
        </div>
        <span className="text-sm text-muted-foreground">Slot {slotNumber}</span>
        <span className="text-xs text-muted-foreground">Available</span>
      </div>
    );
  }

  const isRecent = new Date(session.last_activity).getTime() > Date.now() - 5 * 60 * 1000; // 5 min
  const lastActive = formatDistanceToNow(new Date(session.last_activity), { addSuffix: true });

  return (
    <div className={`flex flex-col items-center p-4 rounded-lg border-2 ${getModeColor(session.workspace_mode)} min-h-[140px] relative`}>
      {/* Connection indicator */}
      <div className="absolute top-2 right-2">
        {isRecent ? (
          <Wifi className="h-4 w-4 text-green-500" />
        ) : (
          <WifiOff className="h-4 w-4 text-muted-foreground" />
        )}
      </div>

      {/* Current device badge */}
      {session.is_current && (
        <Badge variant="default" className="absolute top-2 left-2 text-[10px] px-1.5">
          Current
        </Badge>
      )}

      {/* Device icon */}
      <div className="p-3 rounded-full bg-background mb-2">
        {getDeviceIcon(session.device_type)}
      </div>

      {/* Device name */}
      <span className="text-sm font-medium text-center line-clamp-1">
        {session.device_name?.split(' on ')[0] || 'Device'}
      </span>
      <span className="text-xs text-muted-foreground text-center line-clamp-1">
        {session.device_name?.split(' on ')[1] || session.device_type}
      </span>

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
    </div>
  );
}

export function AdminDeviceGrid() {
  const { mySessions, isAdmin, maxSessions } = useSessionTracker();

  if (!isAdmin) return null;

  // Create 4 slots, fill with sessions
  const slots = Array.from({ length: maxSessions }, (_, i) => mySessions[i]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Monitor className="h-5 w-5" />
          Your Devices
        </CardTitle>
        <CardDescription>
          {mySessions.length} of {maxSessions} device slots active
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {slots.map((session, index) => (
            <DeviceSlot 
              key={session?.id || `empty-${index}`} 
              session={session} 
              slotNumber={index + 1} 
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
