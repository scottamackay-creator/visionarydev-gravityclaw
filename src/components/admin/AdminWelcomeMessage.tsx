import { motion } from "framer-motion";
import { 
  Sparkles, 
  Database, 
  Shield, 
  Bell, 
  RefreshCw,
  Heart,
  Zap,
  Coffee,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { WelcomeMessage, SiteHealthSummary } from "@/hooks/useAdminWelcome";
import { SecurityStats } from "@/hooks/useSecurityEvents";

interface AdminWelcomeMessageProps {
  message: WelcomeMessage;
  onDismiss?: () => void;
  onRefresh?: () => void;
  className?: string;
}

function HealthBadge({ status }: { status: 'healthy' | 'warning' | 'error' }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-xs",
        status === 'healthy' && "border-green-500/50 text-green-600 bg-green-500/10",
        status === 'warning' && "border-yellow-500/50 text-yellow-600 bg-yellow-500/10",
        status === 'error' && "border-red-500/50 text-red-600 bg-red-500/10"
      )}
    >
      {status === 'healthy' && '✓ Healthy'}
      {status === 'warning' && '⚠ Warning'}
      {status === 'error' && '✕ Error'}
    </Badge>
  );
}

function StatusCard({ health }: { health: SiteHealthSummary }) {
  return (
    <div className="grid grid-cols-3 gap-2 text-xs">
      <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-muted/50">
        <Database className="w-4 h-4 text-muted-foreground" />
        <span className="font-medium">{health.database.latency}ms</span>
        <HealthBadge status={health.database.status} />
      </div>
      <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-muted/50">
        <Shield className="w-4 h-4 text-muted-foreground" />
        <span className="font-medium">{health.auth.latency}ms</span>
        <HealthBadge status={health.auth.status} />
      </div>
      <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-muted/50">
        <Zap className="w-4 h-4 text-muted-foreground" />
        <span className="font-medium">{health.storage.latency}ms</span>
        <HealthBadge status={health.storage.status} />
      </div>
    </div>
  );
}

function SecurityCard({ stats }: { stats: SecurityStats }) {
  const total = stats.events24h || 0;
  const critical = stats.severityCounts?.critical || 0;
  const high = stats.severityCounts?.high || 0;
  
  return (
    <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
      <Shield className={cn(
        "w-5 h-5",
        critical > 0 ? "text-red-500" : high > 0 ? "text-yellow-500" : "text-green-500"
      )} />
      <div className="flex-1">
        <p className="text-sm font-medium">
          {total === 0 ? 'All clear!' : `${total} event${total !== 1 ? 's' : ''} (24h)`}
        </p>
        {(critical > 0 || high > 0) && (
          <p className="text-xs text-muted-foreground">
            {critical > 0 && <span className="text-red-500">{critical} critical</span>}
            {critical > 0 && high > 0 && ', '}
            {high > 0 && <span className="text-yellow-500">{high} high</span>}
          </p>
        )}
      </div>
    </div>
  );
}

function LoadingStatusCard() {
  return (
    <div className="grid grid-cols-3 gap-2 text-xs">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col items-center gap-1 p-2 rounded-lg bg-muted/50">
          <Skeleton className="w-4 h-4 rounded" />
          <Skeleton className="w-8 h-4" />
          <Skeleton className="w-12 h-4" />
        </div>
      ))}
    </div>
  );
}

export function AdminWelcomeMessage({ 
  message, 
  onDismiss, 
  onRefresh,
  className 
}: AdminWelcomeMessageProps) {
  const isLoading = message.loading;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: -10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.98 }}
      className={cn(
        "relative overflow-hidden rounded-xl",
        "bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5",
        "border border-primary/20",
        className
      )}
    >
      {/* Decorative background */}
      <div className="absolute inset-0 bg-grid-white/5 [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]" />
      
      <div className="relative p-4 space-y-4">
        {/* Header with avatar */}
        <div className="flex items-start gap-3">
          <motion.div 
            className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center shrink-0"
            animate={isLoading ? { 
              boxShadow: [
                "0 0 0 0 rgba(var(--primary), 0.4)",
                "0 0 0 8px rgba(var(--primary), 0)",
              ]
            } : {}}
            transition={isLoading ? { repeat: Infinity, duration: 1.5 } : {}}
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 text-primary-foreground animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            )}
          </motion.div>
          <div className="flex-1 min-w-0">
            <p className="text-base font-medium text-foreground leading-relaxed whitespace-pre-line">
              {message.greeting}
            </p>
          </div>
          {onRefresh && !isLoading && (
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 h-8 w-8"
              onClick={onRefresh}
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Health Status Card - Show skeleton while loading */}
        {isLoading ? (
          <LoadingStatusCard />
        ) : message.healthData ? (
          <StatusCard health={message.healthData} />
        ) : null}

        {/* Security Card - Show skeleton while loading */}
        {isLoading ? (
          <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
            <Skeleton className="w-5 h-5 rounded" />
            <div className="flex-1 space-y-1">
              <Skeleton className="w-24 h-4" />
              <Skeleton className="w-16 h-3" />
            </div>
          </div>
        ) : message.securityData ? (
          <SecurityCard stats={message.securityData} />
        ) : null}

        {/* Observations */}
        {!isLoading && message.observations.length > 0 && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
            <Bell className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm">
              {message.observations.length} update{message.observations.length !== 1 ? 's' : ''} while you were away
            </span>
          </div>
        )}

        {/* Humor element */}
        {!isLoading && message.humorElement && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/30 border border-border/50">
            <Coffee className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-sm text-muted-foreground italic">
              {message.humorElement}
            </p>
          </div>
        )}

        {/* Conversation starter */}
        <div className="flex items-center gap-2 pt-2">
          <Heart className="w-4 h-4 text-primary" />
          <p className="text-sm font-medium text-foreground">
            {message.conversationStarter}
          </p>
        </div>

        {/* Dismiss button - only when not loading */}
        {onDismiss && !isLoading && (
          <div className="flex justify-end pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onDismiss}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Dismiss greeting
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
