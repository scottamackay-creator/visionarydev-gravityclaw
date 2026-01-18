import { PublicLayout } from "@/layouts/PublicLayout";
import { HeroSection } from "@/components/landing/HeroSection";
import { FeatureBento } from "@/components/landing/FeatureBento";
import { SocialProofBar } from "@/components/landing/SocialProofBar";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { CTASection } from "@/components/landing/CTASection";
import { FAQSection } from "@/components/landing/FAQSection";
import { AIAgentsShowcase } from "@/components/landing/AIAgentsShowcase";
import { AlexanderShowcase } from "@/components/landing/AlexanderShowcase";
import { CommunityShowcase } from "@/components/landing/CommunityShowcase";
import { Footer } from "@/components/Footer";

const Landing = () => {
  return (
    <PublicLayout transparentHeader>
      {/* Hero Section */}
      <HeroSection />
      
      {/* Social Proof Bar */}
      <SocialProofBar />
      
      {/* Features Bento Grid */}
      <FeatureBento />
      
      {/* AI Agents Showcase */}
      <AIAgentsShowcase />
      
      {/* Alexander Protection Suite */}
      <AlexanderShowcase />
      
      {/* Community Showcase - Top Projects */}
      <CommunityShowcase />
      
      {/* How It Works */}
      <HowItWorks />
      
      {/* FAQ Section */}
      <FAQSection />
      
      {/* Final CTA */}
      <CTASection />
      
      {/* Footer */}
      <Footer />
    </PublicLayout>
  );
};

export default Landing;
