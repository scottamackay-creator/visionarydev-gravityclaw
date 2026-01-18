import { motion } from 'framer-motion';
import { 
  Shield, 
  ShieldAlert, 
  ShieldCheck, 
  Settings, 
  Wrench,
  Scan,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';

interface ProtectionEvent {
  id: string;
  event_type: string;
  severity: string;
  title: string;
  description: string;
  healing_status: string | null;
  created_at: string;
}

interface ThreatTimelineProps {
  events: ProtectionEvent[];
  maxHeight?: string;
}

const EVENT_CONFIG = {
  threat_detected: { icon: ShieldAlert, color: 'text-red-400', bg: 'bg-red-500/20' },
  threat_blocked: { icon: Shield, color: 'text-amber-400', bg: 'bg-amber-500/20' },
  healing_executed: { icon: Wrench, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  scan_completed: { icon: Scan, color: 'text-green-400', bg: 'bg-green-500/20' },
  config_changed: { icon: Settings, color: 'text-purple-400', bg: 'bg-purple-500/20' },
  subscription_changed: { icon: ShieldCheck, color: 'text-cyan-400', bg: 'bg-cyan-500/20' },
};

const SEVERITY_BADGE = {
  critical: 'bg-red-500/20 text-red-400 border-red-500/30',
  high: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  low: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  info: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
};

const HEALING_STATUS_ICON = {
  success: { icon: CheckCircle, color: 'text-green-400' },
  failed: { icon: XCircle, color: 'text-red-400' },
  running: { icon: Clock, color: 'text-blue-400' },
  pending: { icon: Clock, color: 'text-amber-400' },
};

export function ThreatTimeline({ events, maxHeight = '400px' }: ThreatTimelineProps) {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <Shield className="w-12 h-12 mb-4 opacity-50" />
        <p>No protection events yet</p>
        <p className="text-sm">Run a scan to start monitoring</p>
      </div>
    );
  }

  return (
    <ScrollArea style={{ maxHeight }} className="pr-4">
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-5 top-0 bottom-0 w-px bg-border" />
        
        <div className="space-y-4">
          {events.map((event, index) => {
            const config = EVENT_CONFIG[event.event_type as keyof typeof EVENT_CONFIG] || EVENT_CONFIG.scan_completed;
            const Icon = config.icon;
            const healingStatus = event.healing_status ? HEALING_STATUS_ICON[event.healing_status as keyof typeof HEALING_STATUS_ICON] : null;
            const HealingIcon = healingStatus?.icon;

            return (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="relative flex gap-4 pl-2"
              >
                {/* Icon node */}
                <div className={cn(
                  'relative z-10 flex items-center justify-center w-8 h-8 rounded-full border',
                  config.bg,
                  'border-border'
                )}>
                  <Icon className={cn('w-4 h-4', config.color)} />
                </div>

                {/* Content */}
                <div className="flex-1 pb-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-medium text-foreground">{event.title}</h4>
                      <p className="text-sm text-muted-foreground">{event.description}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {event.severity && (
                        <Badge 
                          variant="outline" 
                          className={cn('text-xs', SEVERITY_BADGE[event.severity as keyof typeof SEVERITY_BADGE])}
                        >
                          {event.severity}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}
                      </span>
                    </div>
                  </div>

                  {/* Healing status indicator */}
                  {healingStatus && HealingIcon && (
                    <div className="flex items-center gap-1 mt-2">
                      <HealingIcon className={cn('w-3 h-3', healingStatus.color)} />
                      <span className={cn('text-xs', healingStatus.color)}>
                        Healing {event.healing_status}
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </ScrollArea>
  );
}
