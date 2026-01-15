import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Shield, Bug, Crown, Star } from "lucide-react";
import { MODERATOR_TIERS, type ModeratorTier } from "@/hooks/useRoleProgression";

interface RoleBadgeProps {
  role: 'admin' | 'moderator' | 'tester' | 'user';
  tierLevel?: number;
  tier?: number; // Alias for tierLevel for convenience
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
  animate?: boolean;
}

const roleConfig = {
  admin: {
    icon: Crown,
    label: "Admin",
    baseColor: "bg-red-500/20 text-red-400 border-red-500/30",
    glowColor: "shadow-red-500/30",
  },
  moderator: {
    icon: Shield,
    label: "Guardian",
    baseColor: "bg-primary/20 text-primary border-primary/30",
    glowColor: "shadow-primary/30",
  },
  tester: {
    icon: Bug,
    label: "Pioneer",
    baseColor: "bg-green-500/20 text-green-400 border-green-500/30",
    glowColor: "shadow-green-500/30",
  },
  user: {
    icon: Star,
    label: "Member",
    baseColor: "bg-muted text-muted-foreground border-border",
    glowColor: "",
  },
};

const tierColors: Record<number, string> = {
  1: "text-amber-600", // Bronze
  2: "text-gray-400", // Silver
  3: "text-yellow-500", // Gold
  4: "text-purple-500", // Diamond/Elite
};

const sizeConfig = {
  sm: {
    badge: "h-5 px-1.5 text-xs",
    icon: "w-3 h-3",
    gap: "gap-1",
  },
  md: {
    badge: "h-6 px-2 text-sm",
    icon: "w-4 h-4",
    gap: "gap-1.5",
  },
  lg: {
    badge: "h-8 px-3 text-base",
    icon: "w-5 h-5",
    gap: "gap-2",
  },
};

export function RoleBadge({ 
  role, 
  tierLevel,
  tier,
  size = 'md', 
  showLabel = true,
  className,
  animate = false,
}: RoleBadgeProps) {
  // Support both tierLevel and tier props
  const effectiveTierLevel = tierLevel ?? tier ?? 1;
  const config = roleConfig[role];
  const sizes = sizeConfig[size];
  const Icon = config.icon;
  
  // Get tier info for moderators
  const tierInfo = role === 'moderator' 
    ? MODERATOR_TIERS.find(t => t.level === effectiveTierLevel) || MODERATOR_TIERS[0]
    : null;

  const tierColor = role === 'moderator' ? tierColors[effectiveTierLevel] || tierColors[1] : '';

  return (
    <Badge 
      variant="outline"
      className={cn(
        "inline-flex items-center border font-medium",
        sizes.badge,
        sizes.gap,
        config.baseColor,
        animate && role !== 'user' && "shadow-lg animate-pulse",
        animate && config.glowColor,
        className
      )}
    >
      <Icon className={cn(sizes.icon, tierColor)} />
      {showLabel && (
        <span className={tierColor}>
          {role === 'moderator' && tierInfo ? tierInfo.name : config.label}
        </span>
      )}
    </Badge>
  );
}

// Multi-role display for users with multiple roles
interface RoleBadgesProps {
  roles: Array<{ role: 'admin' | 'moderator' | 'tester' | 'user'; tierLevel?: number }>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function RoleBadges({ roles, size = 'sm', className }: RoleBadgesProps) {
  // Sort by priority: admin > moderator > tester > user
  const priorityOrder = { admin: 0, moderator: 1, tester: 2, user: 3 };
  const sortedRoles = [...roles].sort((a, b) => priorityOrder[a.role] - priorityOrder[b.role]);

  // Only show the highest priority role if multiple
  const primaryRole = sortedRoles[0];
  if (!primaryRole) return null;

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <RoleBadge 
        role={primaryRole.role} 
        tierLevel={primaryRole.tierLevel}
        size={size}
        showLabel={size !== 'sm'}
      />
      {sortedRoles.length > 1 && (
        <span className="text-xs text-muted-foreground">
          +{sortedRoles.length - 1}
        </span>
      )}
    </div>
  );
}
