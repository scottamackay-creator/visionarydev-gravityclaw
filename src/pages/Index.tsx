import { Navbar } from "@/components/layout/Navbar";
import { Hero } from "@/components/landing/Hero";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Hero />
        
        {/* Placeholder sections for smooth scroll targets */}
        <section id="features" className="min-h-screen flex items-center justify-center bg-background">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-4xl font-bold text-foreground mb-4">Features</h2>
            <p className="text-muted-foreground">Coming in Phase 2...</p>
          </div>
        </section>

        <section id="templates" className="min-h-screen flex items-center justify-center bg-muted/30">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-4xl font-bold text-foreground mb-4">Templates</h2>
            <p className="text-muted-foreground">Coming in Phase 2...</p>
          </div>
        </section>

        <section id="pricing" className="min-h-screen flex items-center justify-center bg-background">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-4xl font-bold text-foreground mb-4">Pricing</h2>
            <p className="text-muted-foreground">Coming soon...</p>
          </div>
        </section>

        <section id="dashboard" className="min-h-screen flex items-center justify-center bg-muted/30">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-4xl font-bold text-foreground mb-4">Dashboard</h2>
            <p className="text-muted-foreground">Coming in Phase 4...</p>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Index;
