import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Brain, Shield, Sparkles, Scale, ArrowRight, Bot, DollarSign, Megaphone } from "lucide-react";
import { motion } from "framer-motion";

const agents = [
  {
    id: "gabriel",
    name: "Gabriel",
    role: "App Builder",
    icon: Brain,
    gradient: "from-purple-500 to-pink-500",
    description: "Transforms ideas into code",
  },
  {
    id: "alexander",
    name: "Alexander",
    role: "Security Guardian",
    icon: Shield,
    gradient: "from-green-400 to-emerald-500",
    description: "Protects your applications",
  },
  {
    id: "aura",
    name: "Aura",
    role: "Creative Genius",
    icon: Sparkles,
    gradient: "from-pink-500 to-orange-400",
    description: "Generates stunning visuals",
  },
  {
    id: "suezen",
    name: "Suezen",
    role: "Legal Advisor",
    icon: Scale,
    gradient: "from-blue-500 to-cyan-500",
    description: "Ensures compliance",
  },
  {
    id: "sterling",
    name: "Sterling",
    role: "Revenue Strategist",
    icon: DollarSign,
    gradient: "from-yellow-400 to-amber-500",
    description: "Optimizes monetization",
  },
  {
    id: "madison",
    name: "Madison",
    role: "Ad Architect",
    icon: Megaphone,
    gradient: "from-orange-400 to-rose-500",
    description: "Creates smart ad strategies",
  },
];

const fadeUpVariant = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } }
};

export function AIAgentsShowcase() {
  return (
    <section className="py-20 px-4 bg-gradient-to-b from-muted/30 to-background">
      <motion.div 
        className="max-w-6xl mx-auto"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={staggerContainer}
      >
        <motion.div className="text-center mb-12" variants={fadeUpVariant}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <Bot className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Powered by AI Agents</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            Meet Your AI Dream Team
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Six specialized AI agents working together to build, secure, design, monetize, and ensure compliance.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {agents.map((agent) => (
            <motion.div key={agent.id} variants={fadeUpVariant}>
              <Card className="h-full bg-card/50 backdrop-blur-sm border border-border hover:border-primary/50 transition-all group hover:shadow-lg">
                <CardContent className="p-6 text-center">
                  <div className={`w-16 h-16 mx-auto rounded-xl bg-gradient-to-br ${agent.gradient} p-0.5 mb-4 group-hover:scale-110 transition-transform duration-300`}>
                    <div className="w-full h-full rounded-xl bg-card flex items-center justify-center">
                      <agent.icon className="w-8 h-8 text-foreground" />
                    </div>
                  </div>
                  <h3 className="font-bold text-lg text-foreground mb-1">{agent.name}</h3>
                  <p className={`text-sm bg-gradient-to-r ${agent.gradient} bg-clip-text text-transparent font-medium mb-2`}>
                    {agent.role}
                  </p>
                  <p className="text-sm text-muted-foreground">{agent.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.div className="text-center" variants={fadeUpVariant}>
          <Link to="/agents">
            <Button variant="outline" size="lg" className="gap-2">
              Meet the Full Team
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </motion.div>
      </motion.div>
    </section>
  );
}
