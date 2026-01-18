import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Coins, Plus, ChevronDown, Zap, Rocket, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CREDIT_PACKS } from "@/hooks/useSubscriptionLimits";

interface QuickTopUpButtonProps {
  compact?: boolean;
}

const PACK_ICONS = {
  "Boost Pack": Zap,
  "Plus Pack": Star,
  "Power Pack": Rocket,
  "Unlimited Pack": Coins,
};

export function QuickTopUpButton({ compact = false }: QuickTopUpButtonProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);

  const handleQuickBuy = async (pack: typeof CREDIT_PACKS[number]) => {
    setLoading(pack.name);
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session) {
        toast.error("Please sign in to purchase credits");
        navigate("/auth");
        return;
      }

      // Call create-checkout edge function
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: {
          priceId: pack.priceId,
          mode: 'payment',
          quantity: 1,
        }
      });

      if (error) throw error;

      if (data?.url) {
        window.open(data.url, '_blank');
        toast.success("Checkout opened in new tab");
      }
    } catch (error) {
      console.error("Purchase error:", error);
      toast.error("Failed to start purchase");
    } finally {
      setLoading(null);
    }
  };

  if (compact) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" className="h-8 w-8">
            <Plus className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {CREDIT_PACKS.map((pack) => {
            const Icon = PACK_ICONS[pack.name as keyof typeof PACK_ICONS] || Coins;
            return (
              <DropdownMenuItem
                key={pack.name}
                onClick={() => handleQuickBuy(pack)}
                disabled={loading === pack.name}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-primary" />
                  <span>+{pack.credits}</span>
                </div>
                <span className="text-muted-foreground">${pack.price}</span>
              </DropdownMenuItem>
            );
          })}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate("/account?tab=credits")}>
            View All Packs →
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Coins className="h-4 w-4 text-primary" />
          <span className="hidden sm:inline">Top Up</span>
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          Quick Purchase
        </div>
        {CREDIT_PACKS.map((pack) => {
          const Icon = PACK_ICONS[pack.name as keyof typeof PACK_ICONS] || Coins;
          const isBestValue = pack.name === "Power Pack";
          
          return (
            <DropdownMenuItem
              key={pack.name}
              onClick={() => handleQuickBuy(pack)}
              disabled={loading === pack.name}
              className="cursor-pointer flex items-center gap-2"
            >
              <Icon className={`h-4 w-4 ${isBestValue ? 'text-primary' : 'text-muted-foreground'}`} />
              <span className="flex-1">+{pack.credits} credits</span>
              <span className="text-muted-foreground">${pack.price}</span>
              {isBestValue && (
                <Badge variant="secondary" className="text-[10px] px-1 py-0 bg-primary/10 text-primary">
                  Best
                </Badge>
              )}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          onClick={() => navigate("/account?tab=credits")}
          className="cursor-pointer"
        >
          View All Packs →
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
