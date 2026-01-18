import { useState } from "react";
import { CheckoutButton } from "./CheckoutButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Coins, Zap, Crown, Sparkles, Gift, Building, Users, Rocket } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { STRIPE_PRICES, CREDIT_PACKS } from "@/hooks/useSubscriptionLimits";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface PricingTier {
  name: string;
  description: string;
  tagline: string;
  priceIdMonthly: string | null;
  priceIdAnnual: string | null;
  priceMonthly: number;
  priceAnnual: number;
  credits: number;
  dailyBonus: number;
  rollover: number | string;
  features: string[];
  popular?: boolean;
  bestForTeams?: boolean;
  icon: React.ElementType;
  gradient: string;
}

const PRICING_TIERS: PricingTier[] = [
  {
    name: "Free",
    priceMonthly: 0,
    priceAnnual: 0,
    description: "Build your first project free",
    tagline: "No credit card required",
    credits: 75,
    dailyBonus: 3,
    rollover: 0,
    features: [
      "3 projects",
      "1 hosted site",
      "10GB bandwidth/mo",
      "Basic AI chat",
      "Community templates",
      "1GB storage",
      "Standard CDN",
      "VisionaryDev branding"
    ],
    icon: Sparkles,
    gradient: "from-slate-500/10 to-slate-600/10",
    popular: false,
    priceIdMonthly: null,
    priceIdAnnual: null
  },
  {
    name: "Starter",
    priceMonthly: 19,
    priceAnnual: 182,
    description: "Everything you need to launch",
    tagline: "Launch your first app",
    credits: 200,
    dailyBonus: 4,
    rollover: 75,
    features: [
      "10 projects",
      "5 hosted sites",
      "100GB bandwidth/mo",
      "3 custom domains",
      "Advanced AI personas",
      "All templates",
      "5GB storage",
      "Weekly backups",
      "Email support"
    ],
    icon: Zap,
    gradient: "from-blue-500/10 to-cyan-500/10",
    popular: false,
    priceIdMonthly: STRIPE_PRICES.starter_monthly,
    priceIdAnnual: STRIPE_PRICES.starter_annual
  },
  {
    name: "Pro",
    priceMonthly: 29,
    priceAnnual: 278,
    description: "For serious creators",
    tagline: "Ship weekly with confidence",
    credits: 400,
    dailyBonus: 5,
    rollover: 150,
    features: [
      "50 projects",
      "25 hosted sites",
      "500GB bandwidth/mo",
      "10 custom domains",
      "Priority CDN",
      "99.5% SLA",
      "All AI personas",
      "25GB storage",
      "Daily backups",
      "3 team members",
      "Credit rollover"
    ],
    icon: Crown,
    gradient: "from-primary/10 to-secondary/10",
    popular: true,
    priceIdMonthly: STRIPE_PRICES.pro_monthly,
    priceIdAnnual: STRIPE_PRICES.pro_annual
  },
  {
    name: "Business",
    priceMonthly: 59,
    priceAnnual: 566,
    description: "Scale your team",
    tagline: "Shared resources & API access",
    credits: 1000,
    dailyBonus: 8,
    rollover: 500,
    features: [
      "100 projects",
      "50 hosted sites",
      "2TB bandwidth/mo",
      "50 custom domains",
      "Priority CDN",
      "99.9% SLA",
      "Hourly backups",
      "2M edge function calls",
      "100GB storage",
      "API access",
      "10 team members",
      "Shared credit pool"
    ],
    icon: Users,
    gradient: "from-emerald-500/10 to-teal-500/10",
    popular: false,
    bestForTeams: true,
    priceIdMonthly: STRIPE_PRICES.business_monthly,
    priceIdAnnual: STRIPE_PRICES.business_annual
  },
  {
    name: "Enterprise",
    priceMonthly: 99,
    priceAnnual: 950,
    description: "Unlimited power",
    tagline: "For unlimited ambition",
    credits: 2500,
    dailyBonus: 15,
    rollover: "∞",
    features: [
      "Unlimited projects",
      "Unlimited hosted sites",
      "Unlimited bandwidth",
      "Unlimited domains",
      "Dedicated CDN edge",
      "99.99% SLA",
      "Continuous backups",
      "Unlimited storage",
      "SSO/SAML",
      "Dedicated support",
      "White-label option",
      "Unlimited team"
    ],
    icon: Building,
    gradient: "from-purple-500/10 to-pink-500/10",
    popular: false,
    priceIdMonthly: STRIPE_PRICES.enterprise_monthly,
    priceIdAnnual: STRIPE_PRICES.enterprise_annual
  },
];

const ONE_TIME_PRODUCTS = [
  {
    name: "Template Pack",
    description: "50+ premium templates",
    priceId: "price_1SoYcMF2ucekv9XJT5v0DEe0",
    price: 43,
    features: [
      "50+ premium templates",
      "All categories included",
      "Lifetime access",
      "Free updates",
      "Commercial license",
    ],
  },
];

export function PricingCards() {
  const [isAnnual, setIsAnnual] = useState(false);

  const calculateSavings = (monthly: number, annual: number) => {
    if (monthly === 0) return 0;
    const monthlyTotal = monthly * 12;
    return Math.round(((monthlyTotal - annual) / monthlyTotal) * 100);
  };

  return (
    <TooltipProvider>
      <div className="space-y-8">
        {/* Billing Toggle */}
        <div className="flex items-center justify-center gap-4">
          <Label htmlFor="billing-toggle" className={!isAnnual ? "font-semibold" : "text-muted-foreground"}>
            Monthly
          </Label>
          <Switch
            id="billing-toggle"
            checked={isAnnual}
            onCheckedChange={setIsAnnual}
          />
          <Label htmlFor="billing-toggle" className={isAnnual ? "font-semibold" : "text-muted-foreground"}>
            Annual
            <Badge variant="secondary" className="ml-2 bg-green-500/10 text-green-600 dark:text-green-400">
              Save 20%
            </Badge>
          </Label>
        </div>

        {/* Subscription Tiers */}
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4 max-w-7xl mx-auto">
          {PRICING_TIERS.map((tier) => {
            const Icon = tier.icon;
            const price = isAnnual ? Math.round(tier.priceAnnual / 12) : tier.priceMonthly;
            const priceId = isAnnual ? tier.priceIdAnnual : tier.priceIdMonthly;
            const savings = calculateSavings(tier.priceMonthly, tier.priceAnnual);
            
            return (
              <Card
                key={tier.name}
                className={`relative overflow-hidden transition-all hover:scale-[1.02] ${
                  tier.popular ? 'border-primary shadow-lg ring-2 ring-primary/20' : ''
                } ${tier.bestForTeams ? 'border-emerald-500/50' : ''}`}
              >
                {/* Gradient Background */}
                <div className={`absolute inset-0 bg-gradient-to-br ${tier.gradient} opacity-50`} />
                
                {tier.popular && (
                  <Badge className="absolute -top-0 right-4 rounded-t-none bg-primary">
                    Most Popular
                  </Badge>
                )}
                
                {tier.bestForTeams && !tier.popular && (
                  <Badge className="absolute -top-0 right-4 rounded-t-none bg-emerald-600">
                    Best for Teams
                  </Badge>
                )}
                
                <CardHeader className="relative pb-2 text-center">
                  <div className="mx-auto p-3 rounded-full bg-background/80 backdrop-blur mb-2">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">{tier.name}</CardTitle>
                  <CardDescription className="text-xs">{tier.tagline}</CardDescription>
                  
                  <div className="mt-4">
                    {price === 0 ? (
                      <span className="text-3xl font-bold">Free</span>
                    ) : (
                      <>
                        <span className="text-3xl font-bold">${price}</span>
                        <span className="text-muted-foreground">/mo</span>
                        {isAnnual && savings > 0 && (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                            Save ${(tier.priceMonthly * 12) - tier.priceAnnual}/year
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {/* Credits Info */}
                  <div className="mt-4 space-y-1">
                    <div className="flex items-center justify-center gap-1">
                      <Coins className="w-4 h-4 text-primary" />
                      <span className="font-semibold">{tier.credits}</span>
                      <span className="text-xs text-muted-foreground">credits/mo</span>
                    </div>
                    <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                      <Gift className="w-3 h-3" />
                      <span>+{tier.dailyBonus}/day</span>
                      {tier.rollover !== 0 && (
                        <Tooltip>
                          <TooltipTrigger>
                            <span className="ml-1 text-primary cursor-help">• {tier.rollover} rollover</span>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Unused credits roll over up to {tier.rollover}</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="relative space-y-4">
                  <ul className="space-y-1.5">
                    {tier.features.slice(0, 6).map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-xs">
                        <Check className="w-3 h-3 text-primary flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                    {tier.features.length > 6 && (
                      <Tooltip>
                        <TooltipTrigger className="text-xs text-primary hover:underline cursor-pointer">
                          +{tier.features.length - 6} more features
                        </TooltipTrigger>
                        <TooltipContent>
                          <ul className="space-y-1">
                            {tier.features.slice(6).map((feature) => (
                              <li key={feature} className="flex items-center gap-2 text-xs">
                                <Check className="w-3 h-3 text-primary flex-shrink-0" />
                                {feature}
                              </li>
                            ))}
                          </ul>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </ul>
                  
                  {price === 0 ? (
                    <div className="w-full py-2 text-center text-sm text-muted-foreground">
                      Current Plan
                    </div>
                  ) : (
                    <CheckoutButton
                      priceId={priceId}
                      mode="subscription"
                      variant={tier.popular ? "default" : "outline"}
                      className="w-full"
                      size="sm"
                    >
                      {tier.popular ? "Get Started" : "Subscribe"}
                    </CheckoutButton>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Credit Packs Section */}
        <div className="mt-12">
          <h3 className="text-xl font-semibold text-center mb-2">Credit Top-Up Packs</h3>
          <p className="text-sm text-muted-foreground text-center mb-6">
            Need more credits? Purchase packs anytime.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {CREDIT_PACKS.map((pack) => {
              const perCredit = (pack.price / pack.credits).toFixed(3);
              const isBestValue = pack.name === "Power Pack";
              
              return (
                <Card 
                  key={pack.name} 
                  className={`relative overflow-hidden transition-all hover:scale-105 ${
                    isBestValue ? 'border-primary ring-2 ring-primary/20' : ''
                  }`}
                >
                  {isBestValue && (
                    <Badge className="absolute -top-0 left-1/2 -translate-x-1/2 rounded-t-none bg-primary text-xs">
                      Best Value
                    </Badge>
                  )}
                  <CardHeader className="pb-2 text-center pt-6">
                    <div className={`mx-auto p-2 rounded-full ${isBestValue ? 'bg-primary/10' : 'bg-muted'}`}>
                      <Rocket className={`w-5 h-5 ${isBestValue ? 'text-primary' : 'text-muted-foreground'}`} />
                    </div>
                    <CardTitle className="text-base">{pack.name}</CardTitle>
                    <CardDescription className="text-xs">{pack.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Coins className="w-4 h-4 text-primary" />
                      <span className="font-semibold">{pack.credits.toLocaleString()}</span>
                    </div>
                    <div className="text-2xl font-bold">${pack.price}</div>
                    <p className="text-xs text-muted-foreground">${perCredit}/credit</p>
                    <CheckoutButton
                      priceId={pack.priceId}
                      mode="payment"
                      variant={isBestValue ? "default" : "outline"}
                      className="w-full"
                      size="sm"
                    >
                      Buy Now
                    </CheckoutButton>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* One-time Products */}
        <div className="mt-12">
          <h3 className="text-xl font-semibold text-center mb-6">One-Time Purchases</h3>
          <div className="grid md:grid-cols-1 max-w-md mx-auto gap-6">
            {ONE_TIME_PRODUCTS.map((product) => (
              <Card key={product.name} className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 opacity-50" />
                <CardHeader className="relative text-center">
                  <CardTitle>{product.name}</CardTitle>
                  <CardDescription>{product.description}</CardDescription>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">${product.price}</span>
                    <span className="text-muted-foreground"> one-time</span>
                  </div>
                </CardHeader>
                <CardContent className="relative space-y-4">
                  <ul className="space-y-2">
                    {product.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-sm">
                        <Check className="w-4 h-4 text-primary flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <CheckoutButton
                    priceId={product.priceId}
                    mode="payment"
                    variant="outline"
                    className="w-full"
                  >
                    Buy Now
                  </CheckoutButton>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Value Proposition */}
        <div className="mt-12 text-center space-y-2">
          <Badge variant="outline" className="text-sm">
            💡 All plans include 14-day money-back guarantee
          </Badge>
          <p className="text-xs text-muted-foreground">
            Prices aligned with industry standards as of 2025. Enterprise contact for custom pricing.
          </p>
        </div>
      </div>
    </TooltipProvider>
  );
}
