import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Coins, Zap, Rocket, Star, TrendingUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { CREDIT_PACKS } from "@/hooks/useSubscriptionLimits";

const PACK_ICONS = {
  "Boost Pack": Zap,
  "Plus Pack": Star,
  "Power Pack": Rocket,
  "Unlimited Pack": TrendingUp,
};

const PACK_COLORS = {
  "Boost Pack": "border-muted",
  "Plus Pack": "border-blue-500/50",
  "Power Pack": "border-primary/50 shadow-primary/20 shadow-lg",
  "Unlimited Pack": "border-amber-500/50",
};

export function CreditTopUp() {
  const [loading, setLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const handlePurchase = async (pack: typeof CREDIT_PACKS[number]) => {
    setLoading(pack.name);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: {
          priceId: pack.priceId,
          mode: "payment",
          successUrl: `${window.location.origin}/dashboard?credits_purchased=true`,
          cancelUrl: `${window.location.origin}/dashboard`,
        },
      });

      if (error) throw error;

      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to start checkout. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(null);
    }
  };

  const calculatePerCredit = (credits: number, price: number) => {
    return (price / credits).toFixed(3);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Credit Top-Up Packs</h3>
          <p className="text-sm text-muted-foreground">
            Purchase additional credits for AI features
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {CREDIT_PACKS.map((pack) => {
          const Icon = PACK_ICONS[pack.name as keyof typeof PACK_ICONS] || Coins;
          const colorClass = PACK_COLORS[pack.name as keyof typeof PACK_COLORS] || "border-muted";
          const isBestValue = pack.name === "Power Pack";

          return (
            <Card 
              key={pack.name} 
              className={`relative transition-all hover:scale-105 ${colorClass} ${
                isBestValue ? 'ring-2 ring-primary' : ''
              }`}
            >
              {isBestValue && (
                <Badge className="absolute -top-2 left-1/2 -translate-x-1/2 bg-primary">
                  Best Value
                </Badge>
              )}
              <CardHeader className="pb-2 text-center">
                <div className={`mx-auto p-3 rounded-full ${
                  isBestValue ? 'bg-primary/10' : 'bg-muted'
                }`}>
                  <Icon className={`w-6 h-6 ${isBestValue ? 'text-primary' : ''}`} />
                </div>
                <CardTitle className="text-lg">{pack.name}</CardTitle>
                <CardDescription>
                  {pack.credits.toLocaleString()} credits
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-center">
                <div>
                  <span className="text-2xl font-bold">
                    ${pack.price}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  ${calculatePerCredit(pack.credits, pack.price)} per credit
                </p>
                <Button
                  className="w-full"
                  variant={isBestValue ? "default" : "outline"}
                  size="sm"
                  onClick={() => handlePurchase(pack)}
                  disabled={loading === pack.name}
                >
                  {loading === pack.name ? "Processing..." : "Buy Now"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Credits never expire and can be used for any AI feature.
      </p>
    </div>
  );
}
