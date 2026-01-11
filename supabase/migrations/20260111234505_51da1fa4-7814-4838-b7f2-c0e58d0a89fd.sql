-- Fix RLS policies for store_orders to be more restrictive
-- Drop permissive policies
DROP POLICY IF EXISTS "Anyone can create orders" ON public.store_orders;
DROP POLICY IF EXISTS "Service role can update orders" ON public.store_orders;

-- Create more restrictive policies
-- Orders can be created by authenticated users OR by the system (service role handles guest checkouts)
CREATE POLICY "Authenticated users can create orders" ON public.store_orders
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL OR
    auth.role() = 'service_role'
  );

-- Only service role (webhooks) can update order status
CREATE POLICY "Only service role can update orders" ON public.store_orders
  FOR UPDATE USING (auth.role() = 'service_role');