import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
    apiVersion: "2025-08-27.basil",
  });

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  try {
    const body = await req.text();
    
    // SECURITY: Webhook signature verification is MANDATORY
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    if (!webhookSecret) {
      console.error("STRIPE_WEBHOOK_SECRET is not configured");
      return new Response(
        JSON.stringify({ error: "Webhook secret not configured" }), 
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
      );
    }
    
    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      console.error("Missing stripe-signature header");
      return new Response(
        JSON.stringify({ error: "Missing signature" }), 
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }
    
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err);
      return new Response(
        JSON.stringify({ error: "Invalid signature" }), 
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    console.log("Processing verified webhook event:", event.type);

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.user_id;
        
        // Create order record
        await supabaseAdmin.from("store_orders").insert({
          user_id: userId || null,
          customer_email: session.customer_email || session.customer_details?.email || '',
          stripe_session_id: session.id,
          stripe_payment_intent: typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id,
          stripe_subscription_id: typeof session.subscription === 'string' ? session.subscription : session.subscription?.id,
          status: 'paid',
          total_cents: session.amount_total || 0,
          currency: session.currency || 'usd',
          items: session.metadata,
        });

        // Handle one-time payment (credit packs)
        if (session.mode === 'payment' && userId) {
          // Get line items to find the price ID
          const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 1 });
          const priceId = lineItems.data[0]?.price?.id;
          
          if (priceId) {
            // Look up credits from credit_packs table
            const { data: pack } = await supabaseAdmin
              .from("credit_packs")
              .select("credits, name")
              .eq("stripe_price_id", priceId)
              .single();
            
            if (pack) {
              // Add credits to user's balance
              const { error: rpcError } = await supabaseAdmin.rpc('add_credits', {
                p_user_id: userId,
                p_amount: pack.credits,
                p_description: `Purchased ${pack.name}`,
                p_type: 'purchase'
              });
              
              if (rpcError) {
                console.error("Error adding credits:", rpcError);
              } else {
                console.log(`Added ${pack.credits} credits to user ${userId}`);
              }
            }
          }
        }

        // Handle subscription
        if (session.mode === 'subscription' && userId) {
          // Determine tier from price
          const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 1 });
          const priceId = lineItems.data[0]?.price?.id;
          
          let tier = 'starter';
          if (priceId?.includes('pro') || priceId === 'price_1SoYcBF2ucekv9XJjGI5PfK2' || priceId === 'price_1SoYcCF2ucekv9XJQI13HKHB') {
            tier = 'pro';
          } else if (priceId?.includes('enterprise') || priceId === 'price_1SoYcEF2ucekv9XJ8MO600Of' || priceId === 'price_1SoYcGF2ucekv9XJYD0fV8PV') {
            tier = 'enterprise';
          }
          
          await supabaseAdmin.from("profiles").update({
            subscription_tier: tier,
            subscription_expires_at: null, // Handled by subscription events
          }).eq('user_id', userId);
        }
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = typeof subscription.customer === 'string' 
          ? subscription.customer 
          : subscription.customer.id;

        // Get customer email
        const customer = await stripe.customers.retrieve(customerId);
        if (customer.deleted) break;

        // Find user by email
        const { data: profiles } = await supabaseAdmin
          .from("profiles")
          .select("user_id")
          .eq("user_id", subscription.metadata?.user_id);

        if (profiles && profiles.length > 0) {
          const tier = subscription.status === 'active' ? 'pro' : 'free';
          const expiresAt = subscription.current_period_end 
            ? new Date(subscription.current_period_end * 1000).toISOString() 
            : null;

          await supabaseAdmin.from("profiles").update({
            subscription_tier: tier,
            subscription_expires_at: expiresAt,
          }).eq('user_id', profiles[0].user_id);
        }
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        console.log("Invoice paid:", invoice.id);
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        console.log("Invoice payment failed:", invoice.id);
        break;
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error: unknown) {
    console.error("Webhook error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
