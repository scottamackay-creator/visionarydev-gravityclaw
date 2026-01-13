import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PricingCards } from "@/components/ecommerce/PricingCards";
import { ArrowLeft, Sparkles } from "lucide-react";

const Pricing = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">V</span>
            </div>
            <span className="font-bold text-lg text-foreground hidden sm:inline">VisionaryDev.Pro</span>
          </Link>
          
          <Button variant="ghost" asChild className="shrink-0">
            <Link to="/dashboard" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back to Dashboard</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        {/* Hero */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm mb-4">
            <Sparkles className="w-4 h-4" />
            Simple, transparent pricing
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Choose Your Plan
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Start building AI-powered websites for free. Upgrade when you need more power.
          </p>
        </div>

        {/* Pricing Cards */}
        <PricingCards />

        {/* FAQ */}
        <div className="mt-16 max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {[
              {
                q: "What are credits?",
                a: "Credits are used for AI operations like generating code, cloning websites, and creating images. Different actions cost different amounts of credits.",
              },
              {
                q: "Can I change plans anytime?",
                a: "Yes! You can upgrade or downgrade your plan at any time. Changes take effect immediately.",
              },
              {
                q: "What happens if I run out of credits?",
                a: "You can purchase additional credit packs or wait for your monthly credits to reset. Daily bonuses also help replenish your credits.",
              },
              {
                q: "Is there a free trial?",
                a: "Yes! Our Free plan gives you 50 credits per month plus daily bonuses. No credit card required.",
              },
            ].map((faq, i) => (
              <div key={i} className="p-4 rounded-lg border bg-card">
                <h3 className="font-semibold text-foreground">{faq.q}</h3>
                <p className="text-muted-foreground mt-1">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8 mt-12">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <div className="flex justify-center gap-4 mb-4">
            <Link to="/terms" className="hover:text-foreground transition-colors">
              Terms of Service
            </Link>
            <Link to="/privacy" className="hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
          </div>
          <p>© {new Date().getFullYear()} VisionaryDev.Pro. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Pricing;
