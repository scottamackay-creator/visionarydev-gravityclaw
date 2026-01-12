import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Coins, Zap, Crown, Rocket } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface CreditPack {
  id: string;
  name: string;
  credits: number;
  price_cents: number;
  stripe_price_id: string | null;
}

const PACK_ICONS = {
  "Small Pack": Coins,
  "Medium Pack": Zap,
  "Large Pack": Crown,
  "Mega Pack": Rocket,
};

const PACK_COLORS = {
  "Small Pack": "border-muted",
  "Medium Pack": "border-blue-500/50",
  "Large Pack": "border-purple-500/50",
  "Mega Pack": "border-amber-500/50 shadow-amber-500/20 shadow-lg",
};

export function CreditTopUp() {
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [loading, setLoading] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchPacks();
  }, []);

  const fetchPacks = async () => {
    const { data, error } = await supabase
      .from("credit_packs")
      .select("*")
      .eq("is_active", true)
      .order("credits", { ascending: true });

    if (!error && data) {
      setPacks(data);
    }
  };

  const handlePurchase = async (pack: CreditPack) => {
    if (!pack.stripe_price_id) {
      toast({
        title: "Coming Soon",
        description: "Credit packs will be available for purchase soon!",
      });
      return;
    }

    setLoading(pack.id);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: {
          priceId: pack.stripe_price_id,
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

  const calculatePerCredit = (credits: number, priceCents: number) => {
    return (priceCents / credits / 100).toFixed(3);
  };

  const getBestValue = () => {
    if (packs.length === 0) return null;
    let best = packs[0];
    let bestRate = packs[0].price_cents / packs[0].credits;
    
    for (const pack of packs) {
      const rate = pack.price_cents / pack.credits;
      if (rate < bestRate) {
        bestRate = rate;
        best = pack;
      }
    }
    return best.id;
  };

  const bestValueId = getBestValue();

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
        {packs.map((pack) => {
          const Icon = PACK_ICONS[pack.name as keyof typeof PACK_ICONS] || Coins;
          const colorClass = PACK_COLORS[pack.name as keyof typeof PACK_COLORS] || "border-muted";
          const isBestValue = pack.id === bestValueId;

          return (
            <Card 
              key={pack.id} 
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
                    ${(pack.price_cents / 100).toFixed(0)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  ${calculatePerCredit(pack.credits, pack.price_cents)} per credit
                </p>
                <Button
                  className="w-full"
                  variant={isBestValue ? "default" : "outline"}
                  size="sm"
                  onClick={() => handlePurchase(pack)}
                  disabled={loading === pack.id}
                >
                  {loading === pack.id ? "Processing..." : "Buy Now"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
