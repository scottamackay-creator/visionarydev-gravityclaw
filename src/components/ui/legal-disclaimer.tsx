import React from 'react';
import { cn } from '@/lib/utils';
import { Info } from 'lucide-react';
import { ETHICS_MANIFEST } from '@/constants/ethics-manifest';

type DisclaimerType = 'clone' | 'ai' | 'content' | 'competitive' | 'self-healing';

interface LegalDisclaimerProps {
  type: DisclaimerType;
  className?: string;
  showIcon?: boolean;
  variant?: 'inline' | 'block';
}

const DISCLAIMERS: Record<DisclaimerType, string> = {
  clone: "Your own sites: 100% fidelity. External sites: 25%+ transformation for legal compliance.",
  ai: ETHICS_MANIFEST.AI_CONTENT.DISCLAIMER,
  content: ETHICS_MANIFEST.USER_RESPONSIBILITY.CONTENT,
  competitive: ETHICS_MANIFEST.COMPETITIVE.DISCLAIMER,
  'self-healing': ETHICS_MANIFEST.SELF_HEALING.DISCLAIMER,
};

export function LegalDisclaimer({ 
  type, 
  className,
  showIcon = false,
  variant = 'inline'
}: LegalDisclaimerProps) {
  const disclaimer = DISCLAIMERS[type];
  
  if (variant === 'block') {
    return (
      <div className={cn(
        "flex items-start gap-2 p-3 rounded-md bg-muted/50 border border-border/50",
        className
      )}>
        {showIcon && <Info className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />}
        <p className="text-xs text-muted-foreground">{disclaimer}</p>
      </div>
    );
  }
  
  return (
    <span className={cn("text-xs text-muted-foreground", className)}>
      {showIcon && <Info className="w-3 h-3 inline mr-1" />}
      {disclaimer}
    </span>
  );
}

// Tooltip-style disclaimer for feature cards
export function FeatureDisclaimer({ 
  children, 
  type 
}: { 
  children: React.ReactNode; 
  type: DisclaimerType;
}) {
  return (
    <div className="group relative">
      {children}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-popover border border-border rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 w-64">
        <p className="text-xs text-muted-foreground">{DISCLAIMERS[type]}</p>
      </div>
    </div>
  );
}
