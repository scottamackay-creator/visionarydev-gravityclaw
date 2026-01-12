import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Coins, Plus, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface QuickTopUpButtonProps {
  compact?: boolean;
}

// Real Stripe Price IDs from credit_packs table
const QUICK_PACKS = [
  { name: "Small Pack", credits: 100, price: "$5.50", priceId: "price_1SoYcHF2ucekv9XJT5wgJXO2" },
  { name: "Medium Pack", credits: 500, price: "$22", priceId: "price_1SoYcIF2ucekv9XJekRf2S8F" },
  { name: "Large Pack", credits: 1500, price: "$55", priceId: "price_1SoYcJF2ucekv9XJKoyc32vG" },
  { name: "Mega Pack", credits: 5000, price: "$165", priceId: "price_1SoYcLF2ucekv9XJyypbMvKa", popular: true },
];

export function QuickTopUpButton({ compact = false }: QuickTopUpButtonProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);

  const handleQuickBuy = async (pack: typeof QUICK_PACKS[0]) => {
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
        <DropdownMenuContent align="end" className="w-48">
          {QUICK_PACKS.map((pack) => (
            <DropdownMenuItem
              key={pack.name}
              onClick={() => handleQuickBuy(pack)}
              disabled={loading === pack.name}
            >
              <Coins className="h-4 w-4 mr-2 text-yellow-500" />
              +{pack.credits} credits ({pack.price})
            </DropdownMenuItem>
          ))}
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
          <Coins className="h-4 w-4 text-yellow-500" />
          <span className="hidden sm:inline">Top Up</span>
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          Quick Purchase
        </div>
        {QUICK_PACKS.map((pack) => (
          <DropdownMenuItem
            key={pack.name}
            onClick={() => handleQuickBuy(pack)}
            disabled={loading === pack.name}
            className="cursor-pointer"
          >
            <Coins className="h-4 w-4 mr-2 text-yellow-500" />
            <span className="flex-1">+{pack.credits} credits</span>
            <span className="text-muted-foreground">{pack.price}</span>
          </DropdownMenuItem>
        ))}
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
