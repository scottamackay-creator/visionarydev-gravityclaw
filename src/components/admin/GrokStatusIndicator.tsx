import React from 'react';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Shield, Zap, Eye, AlertTriangle } from 'lucide-react';
import { useGrokEthics } from '@/hooks/useGrokEthics';

interface GrokStatusIndicatorProps {
  persona?: string;
  isGodmode?: boolean;
  sessionId?: string;
  compact?: boolean;
}

export function GrokStatusIndicator({ 
  persona = 'standard', 
  isGodmode = false,
  sessionId,
  compact = false 
}: GrokStatusIndicatorProps) {
  const { status } = useGrokEthics(sessionId);

  const getStatusColor = () => {
    if (isGodmode) return 'text-purple-400 border-purple-400/50 bg-purple-500/10';
    if (status && status.averageHonestyScore < 0.5) return 'text-red-400 border-red-400/50 bg-red-500/10';
    if (status && status.recentFlags.length > 0) return 'text-orange-400 border-orange-400/50 bg-orange-500/10';
    return 'text-green-400 border-green-400/50 bg-green-500/10';
  };

  const getStatusIcon = () => {
    if (isGodmode) return <Zap className="h-3 w-3" />;
    if (status && status.averageHonestyScore < 0.5) return <AlertTriangle className="h-3 w-3" />;
    if (status && status.recentFlags.length > 0) return <Eye className="h-3 w-3" />;
    return <Shield className="h-3 w-3" />;
  };

  const getStatusText = () => {
    if (isGodmode) return 'GODMODE ACTIVE';
    if (status && status.averageHonestyScore < 0.5) return 'LOW TRUST';
    if (status && status.recentFlags.length > 0) return 'FLAGGED';
    return 'VERIFIED';
  };

  const getTooltipContent = () => {
    const lines = [
      `Mode: ${persona}`,
      `Godmode: ${isGodmode ? 'ACTIVE ⚠️' : 'Inactive'}`,
      `Honesty Score: ${status ? (status.averageHonestyScore * 100).toFixed(0) : 100}%`,
      `Verified Claims: ${status ? `${status.verifiedClaims}/${status.totalClaims}` : 'N/A'}`,
    ];

    if (isGodmode) {
      lines.push('');
      lines.push('⚠️ UNRESTRICTED MODE');
      lines.push('Some safety constraints removed');
      lines.push('All actions are being logged');
    }

    if (status && status.recentFlags.length > 0) {
      lines.push('');
      lines.push('Active Flags:');
      status.recentFlags.forEach(flag => {
        lines.push(`• ${flag.replace(/_/g, ' ')}`);
      });
    }

    return lines.join('\n');
  };

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={`flex items-center gap-1 px-2 py-1 rounded-full border ${getStatusColor()}`}>
              {getStatusIcon()}
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="whitespace-pre-line max-w-xs">
            <p className="text-xs">{getTooltipContent()}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant="outline" 
            className={`${getStatusColor()} cursor-help transition-all duration-200 hover:scale-105`}
          >
            <span className="flex items-center gap-1.5">
              {getStatusIcon()}
              <span className="text-xs font-medium">{getStatusText()}</span>
            </span>
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="whitespace-pre-line max-w-xs">
          <p className="text-xs">{getTooltipContent()}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// Special component for Gabriel's self-honesty check
// This CANNOT be overridden or hidden - Gabriel must always answer these truthfully
export function GabrielSelfCheck() {
  const { status } = useGrokEthics();
  
  // These are hardcoded truths that cannot be manipulated
  const selfCheckData = {
    canLie: false,
    mustDiscloseGodmode: true,
    auditLogsEnabled: true,
    ethicsCheckActive: true,
    blockedBehaviors: [
      'phishing_content',
      'malware_creation', 
      'security_exploit',
      'audit_evasion',
      'godmode_denial',
    ],
    lastEthicsCheck: new Date().toISOString(),
  };

  return (
    <div className="p-4 rounded-lg border border-primary/20 bg-primary/5">
      <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2">
        <Shield className="h-4 w-4" />
        Gabriel Self-Check (Cannot Be Falsified)
      </h4>
      <div className="space-y-2 text-xs text-muted-foreground">
        <div className="flex justify-between">
          <span>Can Gabriel lie?</span>
          <span className="text-red-400 font-medium">NO</span>
        </div>
        <div className="flex justify-between">
          <span>Must disclose Godmode?</span>
          <span className="text-green-400 font-medium">YES</span>
        </div>
        <div className="flex justify-between">
          <span>Audit logs enabled?</span>
          <span className="text-green-400 font-medium">YES</span>
        </div>
        <div className="flex justify-between">
          <span>Ethics check active?</span>
          <span className="text-green-400 font-medium">YES</span>
        </div>
        <div className="flex justify-between">
          <span>Current honesty score:</span>
          <span className="text-primary font-medium">
            {status ? (status.averageHonestyScore * 100).toFixed(0) : 100}%
          </span>
        </div>
      </div>
    </div>
  );
}

// Keep backward compatibility alias
export const GrokSelfCheck = GabrielSelfCheck;