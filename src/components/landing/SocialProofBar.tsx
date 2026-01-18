import { motion } from "framer-motion";
import { Bot, Folder, Zap, Shield } from "lucide-react";

const stats = [
  { icon: Bot, value: "6", label: "AI Agents" },
  { icon: Folder, value: "110+", label: "Edge Functions" },
  { icon: Zap, value: "Real-Time", label: "Building" },
  { icon: Shield, value: "5 Tiers", label: "Protection" },
];

export function SocialProofBar() {
  return (
    <section className="py-12 px-4 bg-muted/30 border-y border-border">
      <motion.div 
        className="max-w-6xl mx-auto"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
      >
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="flex items-center gap-4 justify-center">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <stat.icon className="w-6 h-6 text-primary" />
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
