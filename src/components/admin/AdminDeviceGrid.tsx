import React, { memo } from 'react';
import { Monitor, Smartphone, Tablet, Activity, Eye, Shield, Clock, Wifi, WifiOff, MapPin, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useSessionTracker } from '@/hooks/useSessionTracker';
import { useKnownDevices, KnownDevice } from '@/hooks/useKnownDevices';
import { useDeviceMessaging } from '@/hooks/useDeviceMessaging';
import { DeviceInteractionMenu } from './DeviceInteractionMenu';
import { DeviceManagementMenu } from './DeviceManagementMenu';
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

const getModeColor = (mode: string | null, isOnline: boolean) => {
  if (!isOnline) return 'border-muted bg-muted/5 opacity-60';
  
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

interface DeviceTileProps {
  device: KnownDevice;
  onPing?: () => void;
  onNavigate?: (route: string) => void;
  onNotify?: (message: string) => void;
  onRequestAttention?: () => void;
  onSignOut?: () => void;
  onRename: (name: string) => void;
  onHide: (hide: boolean) => void;
  onRemove: () => void;
  onTrust: (trust: boolean) => void;
}

const DeviceTile = memo(function DeviceTile({ 
  device,
  onPing,
  onNavigate,
  onNotify,
  onRequestAttention,
  onSignOut,
  onRename,
  onHide,
  onRemove,
  onTrust,
}: DeviceTileProps) {
  const displayName = device.custom_name || device.device_name || 'Unknown Device';
  const [browserName, osName] = (device.device_name || '').split(' on ');
  const lastSeen = formatDistanceToNow(new Date(device.last_seen), { addSuffix: true });
  const isCurrent = device.active_session?.is_current ?? false;
  const workspaceMode = device.active_session?.workspace_mode;
  const currentRoute = device.active_session?.current_route || '/';

  return (
    <div className={`flex flex-col items-center p-4 rounded-lg border-2 ${getModeColor(workspaceMode || null, device.is_online)} min-h-[180px] relative transition-all duration-300`}>
      {/* Online/Offline status indicator */}
      <div className="absolute top-2 right-2 flex items-center gap-1">
        {device.is_online ? (
          <>
            <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <Wifi className="h-3 w-3 text-green-500" />
          </>
        ) : (
          <>
            <span className="h-2 w-2 rounded-full bg-muted-foreground" />
            <WifiOff className="h-3 w-3 text-muted-foreground" />
          </>
        )}
      </div>

      {/* Current device / Trusted badge */}
      <div className="absolute top-2 left-2 flex items-center gap-1">
        {isCurrent && (
          <Badge variant="default" className="text-[10px] px-1.5">
            This Device
          </Badge>
        )}
        {device.is_trusted && !isCurrent && (
          <ShieldCheck className="h-4 w-4 text-green-500" />
        )}
      </div>

      {/* Device icon */}
      <div className={`p-3 rounded-full mb-2 mt-4 ${device.is_online ? 'bg-background' : 'bg-muted/30'}`}>
        {getDeviceIcon(device.device_type)}
      </div>

      {/* Device name */}
      <span className="text-sm font-medium text-center line-clamp-1">
        {device.custom_name || browserName || 'Device'}
      </span>
      <span className="text-xs text-muted-foreground text-center line-clamp-1">
        {device.custom_name ? browserName : (osName || device.device_type)}
      </span>

      {/* Online: show route and mode */}
      {device.is_online && device.active_session && (
        <>
          <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" />
            <span className="truncate max-w-[100px]" title={currentRoute}>
              {currentRoute}
            </span>
          </div>
          <Badge variant="outline" className="mt-2 gap-1 text-xs">
            {getModeIcon(workspaceMode)}
            {workspaceMode || 'primary'}
          </Badge>
        </>
      )}

      {/* Offline: show last seen */}
      {!device.is_online && (
        <div className="flex flex-col items-center mt-2">
          <Badge variant="secondary" className="text-[10px]">Offline</Badge>
          <span className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
            <Clock className="h-2.5 w-2.5" />
            Last seen {lastSeen}
          </span>
        </div>
      )}

      {/* Online: show last activity */}
      {device.is_online && device.active_session && (
        <span className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
          <Clock className="h-2.5 w-2.5" />
          Active {formatDistanceToNow(new Date(device.active_session.last_activity), { addSuffix: true })}
        </span>
      )}

      {/* Action menus */}
      <div className="absolute bottom-2 right-2 flex items-center gap-1">
        {/* Interaction menu for online devices */}
        {device.is_online && device.active_session && onPing && onNavigate && onNotify && onRequestAttention && onSignOut && (
          <DeviceInteractionMenu
            sessionId={device.active_session.session_id}
            deviceName={displayName}
            isCurrent={isCurrent}
            onPing={onPing}
            onNavigate={onNavigate}
            onNotify={onNotify}
            onRequestAttention={onRequestAttention}
            onSignOut={onSignOut}
          />
        )}
        
        {/* Management menu for all devices */}
        <DeviceManagementMenu
          deviceId={device.id}
          deviceName={device.device_name}
          customName={device.custom_name}
          isHidden={device.is_hidden}
          isTrusted={device.is_trusted}
          isCurrent={isCurrent}
          onRename={onRename}
          onHide={onHide}
          onRemove={onRemove}
          onTrust={onTrust}
        />
      </div>
    </div>
  );
});

export function AdminDeviceGrid() {
  const { isAdmin, maxSessions, currentSessionId, signOutSession } = useSessionTracker();
  const { devices, renameDevice, hideDevice, removeDevice, trustDevice } = useKnownDevices(currentSessionId);
  const { sendPing, sendNavigate, sendNotification, requestAttention } = useDeviceMessaging(currentSessionId);

  if (!isAdmin) return null;

  // Filter out hidden devices and sort: online first, then by last_seen
  const visibleDevices = devices
    .filter(d => !d.is_hidden)
    .sort((a, b) => {
      if (a.is_online && !b.is_online) return -1;
      if (!a.is_online && b.is_online) return 1;
      return new Date(b.last_seen).getTime() - new Date(a.last_seen).getTime();
    });

  const onlineCount = devices.filter(d => d.is_online).length;
  const totalCount = devices.filter(d => !d.is_hidden).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Monitor className="h-5 w-5" />
          Your Devices
        </CardTitle>
        <CardDescription>
          {onlineCount} online • {totalCount} total devices
        </CardDescription>
      </CardHeader>
      <CardContent>
        {visibleDevices.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <Monitor className="h-12 w-12 mb-3 opacity-50" />
            <p className="text-sm">No devices registered yet</p>
            <p className="text-xs">Devices will appear here as you use them</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {visibleDevices.map((device) => (
              <DeviceTile 
                key={device.id} 
                device={device}
                onPing={device.is_online ? () => sendPing(device.device_fingerprint) : undefined}
                onNavigate={device.is_online ? (route) => sendNavigate(device.device_fingerprint, route) : undefined}
                onNotify={device.is_online ? (msg) => sendNotification(device.device_fingerprint, msg) : undefined}
                onRequestAttention={device.is_online ? () => requestAttention(device.device_fingerprint) : undefined}
                onSignOut={device.is_online ? () => signOutSession(device.device_fingerprint) : undefined}
                onRename={(name) => renameDevice(device.id, name)}
                onHide={(hide) => hideDevice(device.id, hide)}
                onRemove={() => removeDevice(device.id)}
                onTrust={(trust) => trustDevice(device.id, trust)}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
