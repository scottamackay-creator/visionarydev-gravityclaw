import { Navbar } from "@/components/layout/Navbar";
import { Hero } from "@/components/landing/Hero";
import { FeaturesGrid } from "@/components/landing/FeaturesGrid";
import { TemplatesShowcase } from "@/components/landing/TemplatesShowcase";
import { AIChatDemo } from "@/components/landing/AIChatDemo";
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

        {/* Placeholder sections for smooth scroll targets */}
        <section id="pricing" className="py-24 flex items-center justify-center bg-muted/30">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-4xl font-bold text-foreground mb-4">Pricing</h2>
            <p className="text-muted-foreground">Coming soon...</p>
          </div>
        </section>

        <section id="dashboard" className="py-24 flex items-center justify-center bg-background">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-4xl font-bold text-foreground mb-4">Dashboard</h2>
            <p className="text-muted-foreground">Coming in Phase 4...</p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
