import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Bot, Globe, Shield, Trophy, Zap, Sparkles } from "lucide-react";

const features = [
  {
    icon: Bot,
    title: "AI-Powered Chat",
    description: "Describe what you want, and watch as AI helps build it in real-time.",
    size: "large",
  },
  {
    icon: Globe,
    title: "Smart Design",
    description: "Clone sites with 100% fidelity or transform with AI.",
    size: "small",
  },
  {
    icon: Shield,
    title: "Self-Healing",
    description: "AI monitors and fixes issues automatically.",
    size: "small",
  },
  {
    icon: Trophy,
    title: "Gamified Experience",
    description: "Earn XP, unlock achievements, and level up as you build.",
    size: "medium",
  },
  {
    icon: Zap,
    title: "Lightning Fast",
    description: "From idea to deployed site in minutes.",
    size: "small",
  },
  {
    icon: Sparkles,
    title: "Smart Templates",
    description: "AI-curated templates that adapt to your goals.",
    size: "small",
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export function FeatureBento() {
  return (
    <section className="py-20 px-4 bg-background">
      <motion.div 
        className="max-w-6xl mx-auto"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={containerVariants}
      >
        <motion.div className="text-center mb-12" variants={itemVariants}>
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            Everything You Need to Build
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Powerful features that make creating websites and apps a breeze
          </p>
        </motion.div>

        {/* Bento Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 auto-rows-[180px]">
          {features.map((feature, index) => {
            const sizeClasses = {
              large: "col-span-2 row-span-2",
              medium: "col-span-2 row-span-1",
              small: "col-span-1 row-span-1",
            };
            
            return (
              <motion.div
                key={feature.title}
                variants={itemVariants}
                className={sizeClasses[feature.size as keyof typeof sizeClasses]}
              >
                <Card className="h-full bg-card border border-border hover:border-primary/50 transition-all group overflow-hidden">
                  <CardContent className="p-6 h-full flex flex-col justify-between">
                    <div>
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                        <feature.icon className="w-6 h-6 text-primary" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                    </div>
                    <p className="text-muted-foreground text-sm">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
