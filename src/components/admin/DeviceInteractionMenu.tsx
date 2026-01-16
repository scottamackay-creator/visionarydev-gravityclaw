import React, { useState } from 'react';
import { 
  MoreVertical, 
  Bell, 
  Navigation, 
  LogOut, 
  Zap,
  Send
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface DeviceInteractionMenuProps {
  sessionId: string;
  deviceName: string;
  isCurrent: boolean;
  onPing: () => void;
  onNavigate: (route: string) => void;
  onNotify: (message: string) => void;
  onRequestAttention: () => void;
  onSignOut: () => void;
}

const COMMON_ROUTES = [
  { value: '/dashboard', label: 'Dashboard' },
  { value: '/admin', label: 'Admin Home' },
  { value: '/admin/security', label: 'Security' },
  { value: '/admin/control-room', label: 'Control Room' },
  { value: '/admin/users', label: 'User Management' },
  { value: '/chat', label: 'Chat Builder' },
  { value: '/account', label: 'Account' },
];

export function DeviceInteractionMenu({
  sessionId,
  deviceName,
  isCurrent,
  onPing,
  onNavigate,
  onNotify,
  onRequestAttention,
  onSignOut,
}: DeviceInteractionMenuProps) {
  const [navigateDialogOpen, setNavigateDialogOpen] = useState(false);
  const [notifyDialogOpen, setNotifyDialogOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState('');
  const [customRoute, setCustomRoute] = useState('');
  const [notifyMessage, setNotifyMessage] = useState('');

  const handleNavigate = () => {
    const route = selectedRoute === 'custom' ? customRoute : selectedRoute;
    if (route) {
      onNavigate(route);
      setNavigateDialogOpen(false);
      setSelectedRoute('');
      setCustomRoute('');
    }
  };

  const handleNotify = () => {
    if (notifyMessage) {
      onNotify(notifyMessage);
      setNotifyDialogOpen(false);
      setNotifyMessage('');
    }
  };

  if (isCurrent) {
    return (
      <span className="text-xs text-muted-foreground italic">This device</span>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-7 w-7">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel className="text-xs truncate">
            {deviceName}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          <DropdownMenuItem onClick={onPing}>
            <Zap className="h-4 w-4 mr-2" />
            Ping Device
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={() => setNavigateDialogOpen(true)}>
            <Navigation className="h-4 w-4 mr-2" />
            Navigate To...
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={() => setNotifyDialogOpen(true)}>
            <Bell className="h-4 w-4 mr-2" />
            Send Notification
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={onRequestAttention}>
            <Send className="h-4 w-4 mr-2" />
            Request Attention
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem 
            onClick={onSignOut}
            className="text-destructive focus:text-destructive"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out Device
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Navigate Dialog */}
      <Dialog open={navigateDialogOpen} onOpenChange={setNavigateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Navigate Device</DialogTitle>
            <DialogDescription>
              Send this device to a specific page
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Select Route</Label>
              <Select value={selectedRoute} onValueChange={setSelectedRoute}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a route..." />
                </SelectTrigger>
                <SelectContent>
                  {COMMON_ROUTES.map(route => (
                    <SelectItem key={route.value} value={route.value}>
                      {route.label}
                    </SelectItem>
                  ))}
                  <SelectItem value="custom">Custom route...</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {selectedRoute === 'custom' && (
              <div className="space-y-2">
                <Label>Custom Route</Label>
                <Input
                  placeholder="/path/to/page"
                  value={customRoute}
                  onChange={(e) => setCustomRoute(e.target.value)}
                />
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setNavigateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleNavigate} disabled={!selectedRoute || (selectedRoute === 'custom' && !customRoute)}>
              Navigate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Notify Dialog */}
      <Dialog open={notifyDialogOpen} onOpenChange={setNotifyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Notification</DialogTitle>
            <DialogDescription>
              Send a toast notification to this device
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Message</Label>
              <Input
                placeholder="Your message..."
                value={notifyMessage}
                onChange={(e) => setNotifyMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleNotify()}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setNotifyDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleNotify} disabled={!notifyMessage}>
              Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
