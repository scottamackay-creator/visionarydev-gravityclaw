import { CheckoutButton } from "./CheckoutButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check } from "lucide-react";

interface PricingTier {
  name: string;
  description: string;
  priceId: string;
  price: string;
  interval?: string;
  features: string[];
  popular?: boolean;
  mode: 'payment' | 'subscription';
}

const PRICING_TIERS: PricingTier[] = [
  {
    name: "Pro Plan",
    description: "Perfect for professionals",
    priceId: "price_1SoYIZF2ucekv9XJoL1KhmIc",
    price: "$29",
    interval: "/month",
    features: [
      "Unlimited projects",
      "Advanced AI features",
      "Priority support",
      "Custom domains",
      "Remove branding",
    ],
    mode: 'subscription',
    popular: true,
  },
  {
    name: "Enterprise",
    description: "For teams and agencies",
    priceId: "price_1SoYIbF2ucekv9XJp9kRuHpX",
    price: "$99",
    interval: "/month",
    features: [
      "Everything in Pro",
      "Team collaboration",
      "White-label options",
      "API access",
      "Dedicated support",
      "Custom integrations",
    ],
    mode: 'subscription',
  },
  {
    name: "Template Pack",
    description: "50+ premium templates",
    priceId: "price_1SoYIcF2ucekv9XJTkF7qQQo",
    price: "$49",
    features: [
      "50+ premium templates",
      "All categories included",
      "Lifetime access",
      "Free updates",
      "Commercial license",
    ],
    mode: 'payment',
  },
];

export function PricingCards() {
  return (
    <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
      {PRICING_TIERS.map((tier) => (
        <Card
          key={tier.name}
          className={`relative ${tier.popular ? 'border-primary shadow-lg scale-105' : ''}`}
        >
          {tier.popular && (
            <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">
              Most Popular
            </Badge>
          )}
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-xl">{tier.name}</CardTitle>
            <CardDescription>{tier.description}</CardDescription>
            <div className="mt-4">
              <span className="text-4xl font-bold">{tier.price}</span>
              {tier.interval && (
                <span className="text-muted-foreground">{tier.interval}</span>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-2">
              {tier.features.map((feature) => (
                <li key={feature} className="flex items-center gap-2 text-sm">
                  <Check className="w-4 h-4 text-primary flex-shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
            <CheckoutButton
              priceId={tier.priceId}
              mode={tier.mode}
              variant={tier.popular ? "default" : "outline"}
              className="w-full"
            >
              {tier.mode === 'subscription' ? 'Subscribe' : 'Buy Now'}
            </CheckoutButton>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
