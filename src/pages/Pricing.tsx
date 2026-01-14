import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PricingCards } from "@/components/ecommerce/PricingCards";
import { ArrowLeft, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BackgroundEffects } from "@/components/ui/background-effects";
import { motion } from "framer-motion";

const fadeUpVariant = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } }
};

const Pricing = () => {
  return (
    <div className="min-h-screen bg-background relative">
      <BackgroundEffects variant="subtle" />
      
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">V</span>
            </div>
            <span className="font-bold text-lg text-foreground hidden sm:inline">VisionaryDev.Pro</span>
          </Link>
          
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" asChild className="shrink-0">
              <Link to="/dashboard" className="gap-2">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back to Dashboard</span>
                <span className="sm:hidden">Back</span>
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 relative z-10">
        {/* Hero */}
        <motion.div 
          className="text-center mb-12"
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
        >
          <motion.div 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm mb-4"
            variants={fadeUpVariant}
          >
            <Sparkles className="w-4 h-4" />
            Simple, transparent pricing
          </motion.div>
          <motion.h1 
            className="text-4xl md:text-5xl font-bold text-foreground mb-4"
            variants={fadeUpVariant}
          >
            Choose Your Plan
          </motion.h1>
          <motion.p 
            className="text-xl text-muted-foreground max-w-2xl mx-auto"
            variants={fadeUpVariant}
          >
            Start building AI-powered websites for free. Upgrade when you need more power.
          </motion.p>
        </motion.div>

        {/* Pricing Cards */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          <PricingCards />
        </motion.div>

        {/* FAQ */}
        <motion.div 
          className="mt-16 max-w-3xl mx-auto"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={staggerContainer}
        >
          <motion.h2 
            className="text-2xl font-bold text-center mb-8 text-foreground"
            variants={fadeUpVariant}
          >
            Frequently Asked Questions
          </motion.h2>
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
              <motion.div 
                key={i} 
                className="p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors"
                variants={fadeUpVariant}
              >
                <h3 className="font-semibold text-foreground">{faq.q}</h3>
                <p className="text-muted-foreground mt-1">{faq.a}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8 mt-12 bg-card/50">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <div className="flex justify-center gap-4 mb-4">
            <Link to="/terms" className="hover:text-primary transition-colors">
              Terms of Service
            </Link>
            <Link to="/privacy" className="hover:text-primary transition-colors">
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
