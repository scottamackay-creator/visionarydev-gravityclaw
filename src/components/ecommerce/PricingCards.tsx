import { useState } from "react";
import { CheckoutButton } from "./CheckoutButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Coins, Zap, Crown, Rocket, Sparkles, Gift } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface PricingTier {
  name: string;
  description: string;
  priceIdMonthly: string;
  priceIdAnnual: string;
  priceMonthly: number;
  priceAnnual: number;
  credits: number;
  dailyBonus: number;
  features: string[];
  popular?: boolean;
  icon: React.ElementType;
  gradient: string;
}

const PRICING_TIERS: PricingTier[] = [
  {
    name: "Free",
    description: "Get started with AI website building",
    priceIdMonthly: "",
    priceIdAnnual: "",
    priceMonthly: 0,
    priceAnnual: 0,
    credits: 50,
    dailyBonus: 2,
    features: [
      "3 projects",
      "1 GB storage",
      "Basic templates",
      "Community support",
      "Daily bonus credits",
    ],
    icon: Sparkles,
    gradient: "from-muted to-muted/50",
  },
  {
    name: "Starter",
    description: "Perfect for individuals",
    priceIdMonthly: "price_1SoYc7F2ucekv9XJEA623cHN",
    priceIdAnnual: "price_1SoYc9F2ucekv9XJVgDjL85y",
    priceMonthly: 12,
    priceAnnual: 120,
    credits: 150,
    dailyBonus: 3,
    features: [
      "10 projects",
      "5 GB storage",
      "All free features",
      "Email support",
      "Credit rollover (50)",
    ],
    icon: Zap,
    gradient: "from-blue-500/20 to-cyan-500/20",
  },
  {
    name: "Pro",
    description: "For professionals",
    priceIdMonthly: "price_1SoYcBF2ucekv9XJjGI5PfK2",
    priceIdAnnual: "price_1SoYcCF2ucekv9XJQI13HKHB",
    priceMonthly: 24,
    priceAnnual: 228,
    credits: 500,
    dailyBonus: 5,
    features: [
      "50 projects",
      "50 GB storage",
      "Premium templates",
      "Priority support",
      "Custom branding",
      "Credit rollover (200)",
      "Team members (5)",
    ],
    popular: true,
    icon: Crown,
    gradient: "from-primary/20 to-purple-500/20",
  },
  {
    name: "Enterprise",
    description: "For teams and agencies",
    priceIdMonthly: "price_1SoYcEF2ucekv9XJ8MO600Of",
    priceIdAnnual: "price_1SoYcGF2ucekv9XJYD0fV8PV",
    priceMonthly: 89,
    priceAnnual: 852,
    credits: 2000,
    dailyBonus: 10,
    features: [
      "Unlimited projects",
      "Unlimited storage",
      "All Pro features",
      "API access",
      "Dedicated support",
      "Unlimited credit rollover",
      "Unlimited team members",
      "Custom integrations",
    ],
    icon: Rocket,
    gradient: "from-amber-500/20 to-orange-500/20",
  },
];

const ONE_TIME_PRODUCTS = [
  {
    name: "Template Pack",
    description: "50+ premium templates",
    priceId: "price_1SoYcMF2ucekv9XJT5v0DEe0",
    price: 39,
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

  return (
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
          <Badge variant="secondary" className="ml-2 bg-green-500/10 text-green-600">
            Save 20%
          </Badge>
        </Label>
      </div>

      {/* Subscription Tiers */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
        {PRICING_TIERS.map((tier) => {
          const Icon = tier.icon;
          const price = isAnnual ? Math.round(tier.priceAnnual / 12) : tier.priceMonthly;
          const priceId = isAnnual ? tier.priceIdAnnual : tier.priceIdMonthly;
          
          return (
            <Card
              key={tier.name}
              className={`relative overflow-hidden transition-all hover:scale-[1.02] ${
                tier.popular ? 'border-primary shadow-lg ring-2 ring-primary/20' : ''
              }`}
            >
              {/* Gradient Background */}
              <div className={`absolute inset-0 bg-gradient-to-br ${tier.gradient} opacity-50`} />
              
              {tier.popular && (
                <Badge className="absolute -top-0 right-4 rounded-t-none">
                  Most Popular
                </Badge>
              )}
              
              <CardHeader className="relative pb-2 text-center">
                <div className="mx-auto p-3 rounded-full bg-background/80 backdrop-blur mb-2">
                  <Icon className="w-6 h-6 text-primary" />
                </div>
                <CardTitle className="text-xl">{tier.name}</CardTitle>
                <CardDescription>{tier.description}</CardDescription>
                
                <div className="mt-4">
                  {price === 0 ? (
                    <span className="text-4xl font-bold">Free</span>
                  ) : (
                    <>
                      <span className="text-4xl font-bold">${price}</span>
                      <span className="text-muted-foreground">/mo</span>
                      {isAnnual && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Billed ${tier.priceAnnual}/year
                        </p>
                      )}
                    </>
                  )}
                </div>

                {/* Credits Info */}
                <div className="flex items-center justify-center gap-4 mt-4 text-sm">
                  <div className="flex items-center gap-1">
                    <Coins className="w-4 h-4 text-primary" />
                    <span className="font-medium">{tier.credits}</span>
                    <span className="text-muted-foreground">credits/mo</span>
                  </div>
                </div>
                <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                  <Gift className="w-3 h-3" />
                  <span>+{tier.dailyBonus} daily bonus</span>
                </div>
              </CardHeader>
              
              <CardContent className="relative space-y-4">
                <ul className="space-y-2">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm">
                      <Check className="w-4 h-4 text-primary flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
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
                  >
                    {tier.popular ? "Get Started" : "Subscribe"}
                  </CheckoutButton>
                )}
              </CardContent>
            </Card>
          );
        })}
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

      {/* Competitive Comparison */}
      <div className="mt-12 text-center">
        <Badge variant="outline" className="text-sm">
          💰 5-10% cheaper than Lovable, v0, and Bolt with more features
        </Badge>
      </div>
    </div>
  );
}
