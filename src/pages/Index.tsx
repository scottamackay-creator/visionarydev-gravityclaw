import { Navbar } from "@/components/layout/Navbar";
import { Hero } from "@/components/landing/Hero";
import { FeaturesGrid } from "@/components/landing/FeaturesGrid";
import { TemplatesShowcase } from "@/components/landing/TemplatesShowcase";
import { AIChatDemo } from "@/components/landing/AIChatDemo";
import { Testimonials } from "@/components/landing/Testimonials";
import { PricingSection } from "@/components/landing/PricingSection";
import { Footer } from "@/components/landing/Footer";
import { ScrollReveal } from "@/components/ui/scroll-reveal";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Hero />
        <ScrollReveal>
          <FeaturesGrid />
        </ScrollReveal>
        <ScrollReveal animation="fade-up" delay={100}>
          <TemplatesShowcase />
        </ScrollReveal>
        <ScrollReveal animation="scale">
          <AIChatDemo />
        </ScrollReveal>
        <ScrollReveal animation="fade-up">
          <Testimonials />
        </ScrollReveal>
        <ScrollReveal animation="fade-up" delay={100}>
          <PricingSection />
        </ScrollReveal>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
