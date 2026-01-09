import { Navbar } from "@/components/layout/Navbar";
import { Hero } from "@/components/landing/Hero";
import { FeaturesGrid } from "@/components/landing/FeaturesGrid";
import { TemplatesShowcase } from "@/components/landing/TemplatesShowcase";
import { AIChatDemo } from "@/components/landing/AIChatDemo";
import { PricingSection } from "@/components/landing/PricingSection";
import { Footer } from "@/components/landing/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Hero />
        <FeaturesGrid />
        <TemplatesShowcase />
        <AIChatDemo />
        <PricingSection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
