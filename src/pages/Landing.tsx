import { lazy, Suspense } from "react";
import { PublicLayout } from "@/layouts/PublicLayout";
import { HeroSection } from "@/components/landing/HeroSection";
import { Footer } from "@/components/Footer";

// Lazy load below-fold sections for better initial page load
const SocialProofBar = lazy(() => 
  import("@/components/landing/SocialProofBar").then(m => ({ default: m.SocialProofBar }))
);
const FeatureBento = lazy(() => 
  import("@/components/landing/FeatureBento").then(m => ({ default: m.FeatureBento }))
);
const AIAgentsShowcase = lazy(() => 
  import("@/components/landing/AIAgentsShowcase").then(m => ({ default: m.AIAgentsShowcase }))
);
const AlexanderShowcase = lazy(() => 
  import("@/components/landing/AlexanderShowcase").then(m => ({ default: m.AlexanderShowcase }))
);
const CommunityShowcase = lazy(() => 
  import("@/components/landing/CommunityShowcase").then(m => ({ default: m.CommunityShowcase }))
);
const HowItWorks = lazy(() => 
  import("@/components/landing/HowItWorks").then(m => ({ default: m.HowItWorks }))
);
const FAQSection = lazy(() => 
  import("@/components/landing/FAQSection").then(m => ({ default: m.FAQSection }))
);
const CTASection = lazy(() => 
  import("@/components/landing/CTASection").then(m => ({ default: m.CTASection }))
);

// Lightweight loading skeleton for sections
const SectionSkeleton = ({ height = "h-64" }: { height?: string }) => (
  <div className={`${height} bg-muted/30 animate-pulse`} />
);

const Landing = () => {
  return (
    <PublicLayout transparentHeader>
      {/* Hero Section - eager loaded for LCP */}
      <HeroSection />
      
      {/* Lazy loaded sections with suspense boundaries */}
      <Suspense fallback={<SectionSkeleton height="h-16" />}>
        <SocialProofBar />
      </Suspense>
      
      <Suspense fallback={<SectionSkeleton height="h-96" />}>
        <FeatureBento />
      </Suspense>
      
      <Suspense fallback={<SectionSkeleton height="h-[500px]" />}>
        <AIAgentsShowcase />
      </Suspense>
      
      <Suspense fallback={<SectionSkeleton height="h-[400px]" />}>
        <AlexanderShowcase />
      </Suspense>
      
      <Suspense fallback={<SectionSkeleton height="h-[600px]" />}>
        <CommunityShowcase />
      </Suspense>
      
      <Suspense fallback={<SectionSkeleton height="h-80" />}>
        <HowItWorks />
      </Suspense>
      
      <Suspense fallback={<SectionSkeleton height="h-96" />}>
        <FAQSection />
      </Suspense>
      
      <Suspense fallback={<SectionSkeleton height="h-64" />}>
        <CTASection />
      </Suspense>
      
      {/* Footer */}
      <Footer />
    </PublicLayout>
  );
};

export default Landing;
