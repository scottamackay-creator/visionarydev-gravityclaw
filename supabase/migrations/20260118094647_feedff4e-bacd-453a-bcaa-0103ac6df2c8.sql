-- Fix Eggburt Quality Tables RLS Policies to use proper admin checks
-- These policies incorrectly use USING(true) which allows any authenticated user access

-- Fix eggburt_evolution policy
DROP POLICY IF EXISTS "Admins can manage eggburt_evolution" ON public.eggburt_evolution;
CREATE POLICY "Admins can manage eggburt_evolution" ON public.eggburt_evolution
  FOR ALL 
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Fix eggburt_agent_reviews policy
DROP POLICY IF EXISTS "Admins can manage eggburt_agent_reviews" ON public.eggburt_agent_reviews;
CREATE POLICY "Admins can manage eggburt_agent_reviews" ON public.eggburt_agent_reviews
  FOR ALL 
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Fix eggburt_competitive_benchmarks policy
DROP POLICY IF EXISTS "Admins can manage eggburt_competitive_benchmarks" ON public.eggburt_competitive_benchmarks;
CREATE POLICY "Admins can manage eggburt_competitive_benchmarks" ON public.eggburt_competitive_benchmarks
  FOR ALL 
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Fix eggburt_quality_standards policy
DROP POLICY IF EXISTS "Admins can manage eggburt_quality_standards" ON public.eggburt_quality_standards;
CREATE POLICY "Admins can manage eggburt_quality_standards" ON public.eggburt_quality_standards
  FOR ALL 
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Fix combined_quality_reviews policy
DROP POLICY IF EXISTS "Admins can manage combined_quality_reviews" ON public.combined_quality_reviews;
CREATE POLICY "Admins can manage combined_quality_reviews" ON public.combined_quality_reviews
  FOR ALL 
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Fix store_orders INSERT policy - require authentication and user_id match
DROP POLICY IF EXISTS "Anyone can create orders" ON public.store_orders;
CREATE POLICY "Authenticated users can create their own orders" ON public.store_orders
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Also add policy for service role to create orders (for Stripe webhooks)
DROP POLICY IF EXISTS "Service role can create orders" ON public.store_orders;
CREATE POLICY "Service role can create orders" ON public.store_orders
  FOR INSERT
  TO service_role
  WITH CHECK (true);