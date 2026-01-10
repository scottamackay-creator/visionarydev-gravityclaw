import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Shield, 
  AlertTriangle, 
  User, 
  Globe, 
  CheckCircle,
  Clock,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { useState } from "react";
import { SecurityEvent } from "@/hooks/useSecurityEvents";
import { formatDistanceToNow } from "date-fns";

interface SecurityEventCardProps {
  event: SecurityEvent;
  onResolve: (id: string) => void;
}

const severityConfig = {
  critical: {
    color: "bg-red-500/20 text-red-400 border-red-500/50",
    icon: AlertTriangle,
    glow: "shadow-red-500/20",
  },
  high: {
    color: "bg-orange-500/20 text-orange-400 border-orange-500/50",
    icon: AlertTriangle,
    glow: "shadow-orange-500/20",
  },
  medium: {
    color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/50",
    icon: Shield,
    glow: "shadow-yellow-500/20",
  },
  low: {
    color: "bg-green-500/20 text-green-400 border-green-500/50",
    icon: Shield,
    glow: "shadow-green-500/20",
  },
};

const eventTypeLabels: Record<string, string> = {
  brute_force: "Brute Force Attack",
  mass_change: "Mass Data Change",
  access_violation: "Access Violation",
  suspicious_pattern: "Suspicious Pattern",
  scan_result: "Scan Result",
  auth_anomaly: "Auth Anomaly",
  rls_violation: "RLS Violation",
};

export function SecurityEventCard({ event, onResolve }: SecurityEventCardProps) {
  const [expanded, setExpanded] = useState(false);
  const config = severityConfig[event.severity as keyof typeof severityConfig] || severityConfig.low;
  const SeverityIcon = config.icon;

  return (
    <Card className={`border-border/50 bg-card/50 backdrop-blur-sm transition-all hover:border-primary/30 ${event.resolved ? 'opacity-60' : ''}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${config.color}`}>
              <SeverityIcon className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-base font-medium text-foreground">
                {eventTypeLabels[event.event_type] || event.event_type}
              </CardTitle>
              <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                <Clock className="w-3 h-3" />
                {formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={config.color}>
              {event.severity.toUpperCase()}
            </Badge>
            {event.resolved && (
              <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/50">
                <CheckCircle className="w-3 h-3 mr-1" />
                Resolved
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="space-y-3">
          {/* Target info */}
          <div className="flex items-center gap-4 text-sm">
            {event.user_id && (
              <div className="flex items-center gap-1 text-muted-foreground">
                <User className="w-3 h-3" />
                <span className="font-mono text-xs">{event.user_id.slice(0, 8)}...</span>
              </div>
            )}
            {event.source_ip && (
              <div className="flex items-center gap-1 text-muted-foreground">
                <Globe className="w-3 h-3" />
                <span className="font-mono text-xs">{event.source_ip}</span>
              </div>
            )}
          </div>

          {/* Grok Analysis */}
          {event.grok_analysis && (
            <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
              <p className="text-sm text-foreground/80 whitespace-pre-wrap line-clamp-3">
                {event.grok_analysis}
              </p>
            </div>
          )}

          {/* Expandable details */}
          {expanded && event.details && Object.keys(event.details).length > 0 && (
            <div className="p-3 rounded-lg bg-muted/50 font-mono text-xs">
              <pre className="overflow-x-auto">
                {JSON.stringify(event.details, null, 2)}
              </pre>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(!expanded)}
              className="text-muted-foreground"
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-4 h-4 mr-1" />
                  Less Details
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 mr-1" />
                  More Details
                </>
              )}
            </Button>
            {!event.resolved && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onResolve(event.id)}
                className="border-green-500/50 text-green-400 hover:bg-green-500/10"
              >
                <CheckCircle className="w-4 h-4 mr-1" />
                Resolve
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
