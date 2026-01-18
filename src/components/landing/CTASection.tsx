import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Check } from "lucide-react";
import { motion } from "framer-motion";

const features = [
  "Unlimited AI chats",
  "Custom domains",
  "Analytics dashboard",
  "Priority support",
];

export const CTASection = forwardRef<HTMLElement>((_, ref) => {
  return (
    <section ref={ref} className="py-20 px-4 bg-gradient-to-br from-slate-900 to-slate-800 dark:from-slate-950 dark:to-slate-900">
      <motion.div 
        className="max-w-4xl mx-auto text-center"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
          Ready to Build Something Amazing?
        </h2>
        <p className="text-lg text-slate-300 mb-8 max-w-2xl mx-auto">
          Start building your vision with AI-powered creation tools. Start free, upgrade when you're ready.
        </p>
        
        <div className="flex flex-wrap justify-center gap-4 mb-8">
          {features.map((feature) => (
            <div key={feature} className="flex items-center gap-2 text-slate-300">
              <Check className="w-4 h-4 text-primary" />
              <span>{feature}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/auth">
            <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground text-lg px-8">
              Start Building Free
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
          <Link to="/pricing">
            <Button size="lg" variant="outline" className="text-lg px-8 border-white/20 text-white hover:bg-white/10">
              View Pricing
            </Button>
          </Link>
        </div>
      </motion.div>
    </section>
  );
});

CTASection.displayName = "CTASection";
