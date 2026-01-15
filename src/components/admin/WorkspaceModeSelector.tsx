import React from 'react';
import { Monitor, Activity, Eye, Shield, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSessionTracker } from '@/hooks/useSessionTracker';

const WORKSPACE_MODES = [
  {
    id: 'primary',
    label: 'Primary',
    description: 'Full IDE experience',
    icon: Monitor,
    color: 'text-primary'
  },
  {
    id: 'monitor',
    label: 'Monitor',
    description: 'Real-time analytics & alerts',
    icon: Activity,
    color: 'text-blue-500'
  },
  {
    id: 'preview',
    label: 'Preview',
    description: 'QA & testing focus',
    icon: Eye,
    color: 'text-green-500'
  },
  {
    id: 'security',
    label: 'Security',
    description: 'Security dashboard focus',
    icon: Shield,
    color: 'text-red-500'
  }
];

export function WorkspaceModeSelector() {
  const { currentWorkspaceMode, setWorkspaceMode, isAdmin, mySessions } = useSessionTracker();

  if (!isAdmin) return null;

  const currentMode = WORKSPACE_MODES.find(m => m.id === currentWorkspaceMode) || WORKSPACE_MODES[0];
  const CurrentIcon = currentMode.icon;

  // Count devices per mode
  const modeDeviceCounts = WORKSPACE_MODES.reduce((acc, mode) => {
    acc[mode.id] = mySessions.filter(s => s.workspace_mode === mode.id && !s.is_current).length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <CurrentIcon className={`h-4 w-4 ${currentMode.color}`} />
          <span className="hidden sm:inline">{currentMode.label}</span>
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Workspace Mode</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {WORKSPACE_MODES.map((mode) => {
          const Icon = mode.icon;
          const isActive = mode.id === currentWorkspaceMode;
          const otherDevices = modeDeviceCounts[mode.id];
          
          return (
            <DropdownMenuItem
              key={mode.id}
              onClick={() => setWorkspaceMode(mode.id)}
              className={`flex items-center gap-3 cursor-pointer ${isActive ? 'bg-accent' : ''}`}
            >
              <Icon className={`h-4 w-4 ${mode.color}`} />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{mode.label}</span>
                  {otherDevices > 0 && (
                    <span className="text-xs text-muted-foreground">
                      +{otherDevices} device{otherDevices !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">{mode.description}</span>
              </div>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
