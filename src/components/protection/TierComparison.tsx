import { motion } from 'framer-motion';
import { Check, X, Shield, ShieldCheck, Crown, Gem, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProtectionTier } from '@/hooks/useAlexanderProtection';

interface TierComparisonProps {
  currentTier?: ProtectionTier | null;
  onSelectTier?: (tier: ProtectionTier) => void;
  isLoading?: boolean;
}

const TIERS: {
  key: ProtectionTier;
  name: string;
  price: number;
  priceAnnual: number;
  icon: typeof Shield;
  color: string;
  gradient: string;
  popular?: boolean;
  features: { name: string; included: boolean }[];
}[] = [
  {
    key: 'shield',
    name: 'Shield',
    price: 0,
    priceAnnual: 0,
    icon: Shield,
    color: 'text-slate-400',
    gradient: 'from-slate-600 to-slate-700',
    features: [
      { name: 'Weekly security scans', included: true },
      { name: 'Manual healing actions', included: true },
      { name: 'Basic dashboard', included: true },
      { name: 'Email alerts', included: true },
      { name: 'Bronze badge', included: true },
      { name: 'Auto-healing', included: false },
      { name: 'Real-time monitoring', included: false },
      { name: 'Custom rules', included: false },
      { name: 'Predictive intelligence', included: false },
      { name: 'Priority support', included: false },
    ],
  },
  {
    key: 'guardian',
    name: 'Guardian',
    price: 9.99,
    priceAnnual: 99,
    icon: ShieldCheck,
    color: 'text-blue-400',
    gradient: 'from-blue-600 to-blue-700',
    features: [
      { name: 'Daily security scans', included: true },
      { name: 'Manual healing actions', included: true },
      { name: 'Full dashboard', included: true },
      { name: 'Email & dashboard alerts', included: true },
      { name: 'Silver badge', included: true },
      { name: 'Auto-heal minor issues', included: true },
      { name: 'Real-time monitoring', included: false },
      { name: 'Custom rules', included: false },
      { name: 'Predictive intelligence', included: false },
      { name: 'Priority support', included: true },
    ],
  },
  {
    key: 'sentinel',
    name: 'Sentinel',
    price: 29.99,
    priceAnnual: 299,
    icon: Crown,
    color: 'text-amber-400',
    gradient: 'from-amber-500 to-amber-600',
    popular: true,
    features: [
      { name: 'Real-time scanning', included: true },
      { name: 'All healing actions', included: true },
      { name: 'Advanced dashboard', included: true },
      { name: 'All alert channels', included: true },
      { name: 'Gold badge', included: true },
      { name: 'Full auto-healing', included: true },
      { name: 'Real-time monitoring', included: true },
      { name: 'Custom rules (5)', included: true },
      { name: 'Predictive intelligence', included: true },
      { name: 'Priority support', included: true },
    ],
  },
  {
    key: 'fortress',
    name: 'Fortress',
    price: 99.99,
    priceAnnual: 999,
    icon: Gem,
    color: 'text-purple-400',
    gradient: 'from-purple-500 to-purple-600',
    features: [
      { name: 'Continuous scanning', included: true },
      { name: 'All healing + custom', included: true },
      { name: 'Enterprise dashboard', included: true },
      { name: 'All channels + SMS', included: true },
      { name: 'Platinum badge', included: true },
      { name: 'Full auto-healing', included: true },
      { name: '24/7 monitoring', included: true },
      { name: 'Unlimited rules', included: true },
      { name: 'AI predictions', included: true },
      { name: 'White-glove support', included: true },
    ],
  },
];

export function TierComparison({ currentTier, onSelectTier, isLoading }: TierComparisonProps) {
  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
      {TIERS.map((tier, index) => {
        const Icon = tier.icon;
        const isCurrentTier = currentTier === tier.key;
        const isUpgrade = currentTier && TIERS.findIndex(t => t.key === currentTier) < index;

        return (
          <motion.div
            key={tier.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className={cn(
              'relative h-full transition-all duration-300',
              tier.popular && 'border-primary shadow-lg shadow-primary/20',
              isCurrentTier && 'ring-2 ring-primary'
            )}>
              {tier.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground gap-1">
                    <Sparkles className="w-3 h-3" />
                    Most Popular
                  </Badge>
                </div>
              )}

              {isCurrentTier && (
                <div className="absolute -top-3 right-4">
                  <Badge variant="outline" className="bg-background">
                    Current
                  </Badge>
                </div>
              )}

              <CardHeader className="text-center pb-2">
                <div className={cn(
                  'w-12 h-12 mx-auto mb-2 rounded-full flex items-center justify-center',
                  'bg-gradient-to-br',
                  tier.gradient
                )}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <CardTitle className={cn('text-xl', tier.color)}>
                  {tier.name}
                </CardTitle>
                <CardDescription>
                  <span className="text-3xl font-bold text-foreground">
                    ${tier.price}
                  </span>
                  {tier.price > 0 && (
                    <span className="text-muted-foreground">/mo</span>
                  )}
                </CardDescription>
                {tier.priceAnnual > 0 && (
                  <p className="text-xs text-muted-foreground">
                    or ${tier.priceAnnual}/year (save 17%)
                  </p>
                )}
              </CardHeader>

              <CardContent className="space-y-4">
                <ul className="space-y-2">
                  {tier.features.map((feature, i) => (
                    <li 
                      key={i}
                      className={cn(
                        'flex items-center gap-2 text-sm',
                        !feature.included && 'text-muted-foreground/50'
                      )}
                    >
                      {feature.included ? (
                        <Check className="w-4 h-4 text-green-400 shrink-0" />
                      ) : (
                        <X className="w-4 h-4 text-muted-foreground/30 shrink-0" />
                      )}
                      <span className="truncate">{feature.name}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full"
                  variant={tier.popular ? 'default' : 'outline'}
                  disabled={isLoading || isCurrentTier}
                  onClick={() => onSelectTier?.(tier.key)}
                >
                  {isCurrentTier ? 'Current Plan' : isUpgrade ? 'Upgrade' : tier.price === 0 ? 'Get Started' : 'Select'}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}
