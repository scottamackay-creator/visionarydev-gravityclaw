import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Loader2, ShoppingCart, CreditCard } from "lucide-react";
import { toast } from "sonner";

interface CheckoutButtonProps {
  priceId: string;
  mode?: 'payment' | 'subscription';
  quantity?: number;
  successUrl?: string;
  cancelUrl?: string;
  productId?: string;
  children?: React.ReactNode;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export function CheckoutButton({
  priceId,
  mode = 'payment',
  quantity = 1,
  successUrl,
  cancelUrl,
  productId,
  children,
  variant = "default",
  size = "default",
  className,
}: CheckoutButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: {
          priceId,
          mode,
          quantity,
          successUrl,
          cancelUrl,
          productId,
        },
      });

      if (error) throw error;
      if (!data?.url) throw new Error("No checkout URL returned");

      // Open Stripe checkout in new tab
      window.open(data.url, "_blank");
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error("Failed to start checkout");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleCheckout}
      disabled={loading}
      variant={variant}
      size={size}
      className={className}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin mr-2" />
      ) : mode === 'subscription' ? (
        <CreditCard className="w-4 h-4 mr-2" />
      ) : (
        <ShoppingCart className="w-4 h-4 mr-2" />
      )}
      {children || (mode === 'subscription' ? 'Subscribe' : 'Buy Now')}
    </Button>
  );
}
