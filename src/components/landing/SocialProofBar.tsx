import { motion } from "framer-motion";
import { Users, Folder, Zap, Star } from "lucide-react";

const stats = [
  { icon: Users, value: "5,000+", label: "Active Users" },
  { icon: Folder, value: "10,000+", label: "Projects Created" },
  { icon: Zap, value: "<5 min", label: "Avg. Build Time" },
  { icon: Star, value: "4.9/5", label: "User Rating" },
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
