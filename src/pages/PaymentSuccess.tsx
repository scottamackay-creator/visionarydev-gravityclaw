import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, ArrowRight, Loader2, Package, CreditCard, Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

interface SessionDetails {
  mode: 'payment' | 'subscription';
  amountTotal: number;
  currency: string;
  customerEmail: string;
  productName?: string;
}

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [loading, setLoading] = useState(true);
  const [sessionDetails, setSessionDetails] = useState<SessionDetails | null>(null);

  useEffect(() => {
    const verifyPayment = async () => {
      if (!sessionId) {
        setLoading(false);
        return;
      }

      try {
        // Call edge function to verify and get session details
        const { data, error } = await supabase.functions.invoke('verify-payment', {
          body: { sessionId }
        });

        if (!error && data) {
          setSessionDetails(data);
        }
      } catch (err) {
        console.error('Error verifying payment:', err);
      } finally {
        setLoading(false);
      }
    };

    verifyPayment();
  }, [sessionId]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          {loading ? (
            <Loader2 className="w-16 h-16 mx-auto animate-spin text-primary" />
          ) : (
            <div className="w-16 h-16 mx-auto rounded-full bg-green-500/10 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-10 h-10 text-green-500" />
            </div>
          )}
          <CardTitle className="text-2xl">
            {loading ? "Verifying Payment..." : "Payment Successful!"}
          </CardTitle>
          <CardDescription>
            {loading 
              ? "Please wait while we confirm your payment"
              : "Thank you for your purchase. Your order has been processed."
            }
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {!loading && sessionDetails && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-lg bg-muted">
                {sessionDetails.mode === 'subscription' ? (
                  <CreditCard className="w-8 h-8 text-primary" />
                ) : (
                  <Coins className="w-8 h-8 text-yellow-500" />
                )}
                <div>
                  <p className="font-medium">
                    {sessionDetails.mode === 'subscription' ? 'Subscription Activated' : 'Credits Added'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    ${(sessionDetails.amountTotal / 100).toFixed(2)} {sessionDetails.currency.toUpperCase()}
                  </p>
                </div>
              </div>

              {sessionDetails.customerEmail && (
                <p className="text-sm text-center text-muted-foreground">
                  Confirmation sent to: {sessionDetails.customerEmail}
                </p>
              )}
            </div>
          )}

          {!loading && !sessionDetails && (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-muted">
              <Package className="w-8 h-8 text-primary" />
              <div>
                <p className="font-medium">Order Completed</p>
                <p className="text-sm text-muted-foreground">
                  Your purchase has been processed successfully
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <Button asChild className="w-full">
              <Link to="/dashboard" className="gap-2">
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
            <Button variant="outline" asChild className="w-full">
              <Link to="/account?tab=credits">
                View Account
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSuccess;
