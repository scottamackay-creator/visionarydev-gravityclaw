import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Shield, 
  ArrowRight, 
  Zap, 
  Lock, 
  Activity, 
  CheckCircle,
  Sparkles,
  RefreshCw,
  Eye,
  AlertTriangle
} from "lucide-react";
import { motion } from "framer-motion";

const tiers = [
  {
    name: "Shield",
    price: "Free",
    description: "Basic protection for getting started",
    features: ["Weekly security scans", "Basic threat detection", "Manual healing actions"],
    gradient: "from-slate-400 to-slate-500",
    popular: false
  },
  {
    name: "Guardian",
    price: "$9.99",
    period: "/mo",
    description: "Enhanced protection for growing projects",
    features: ["Daily security scans", "Auto-heal minor issues", "Email alerts", "Bronze badge"],
    gradient: "from-blue-400 to-blue-600",
    popular: false
  },
  {
    name: "Sentinel",
    price: "$29.99",
    period: "/mo",
    description: "Real-time protection for serious builders",
    features: ["Real-time monitoring", "Predictive intelligence", "Priority healing", "Gold badge", "API access"],
    gradient: "from-green-400 to-emerald-500",
    popular: true
  },
  {
    name: "Fortress",
    price: "$99.99",
    period: "/mo",
    description: "Enterprise-grade protection",
    features: ["Dedicated monitoring", "24/7 SLA", "Custom rules", "Platinum badge", "White-glove support"],
    gradient: "from-purple-500 to-pink-500",
    popular: false
  }
];

const features = [
  {
    icon: Shield,
    title: "Self-Healing Tech",
    description: "Issues are detected and fixed automatically before they impact your users"
  },
  {
    icon: Activity,
    title: "Real-Time Monitoring",
    description: "24/7 surveillance of your application's security posture and health metrics"
  },
  {
    icon: RefreshCw,
    title: "Curated Updates",
    description: "New protection patterns pushed automatically from our security research team"
  },
  {
    icon: Eye,
    title: "Predictive Intelligence",
    description: "ML-powered threat prediction warns you before vulnerabilities are exploited"
  }
];

const stats = [
  { value: "99.9%", label: "Uptime Protected" },
  { value: "10K+", label: "Threats Blocked" },
  { value: "<50ms", label: "Response Time" },
  { value: "500+", label: "Protected Sites" }
];

const fadeUpVariant = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } }
};

export function AlexanderShowcase() {
  return (
    <section className="py-20 px-4 bg-gradient-to-b from-background via-green-500/5 to-background overflow-hidden">
      <motion.div
        className="max-w-7xl mx-auto"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={staggerContainer}
      >
        {/* Header */}
        <motion.div className="text-center mb-16" variants={fadeUpVariant}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-500/10 border border-green-500/30 mb-6">
            <Shield className="w-4 h-4 text-green-500" />
            <span className="text-sm font-medium text-foreground">Alexander Protection Suite</span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4">
            Self-Healing Security for the{" "}
            <span className="bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
              Modern Web
            </span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Keep your apps safe with AI-powered sentinel technology. 
            Real-time threat detection, automatic healing, and curated protection updates.
          </p>
        </motion.div>

        {/* Stats */}
        <motion.div 
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16"
          variants={fadeUpVariant}
        >
          {stats.map((stat) => (
            <div key={stat.label} className="text-center p-4 rounded-lg bg-card/50 border border-border">
              <p className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
                {stat.value}
              </p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Features Grid */}
        <motion.div 
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16"
          variants={fadeUpVariant}
        >
          {features.map((feature) => (
            <Card key={feature.title} className="bg-card/50 border-green-500/20 hover:border-green-500/50 transition-all">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-green-500" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </motion.div>

        {/* Pricing Tiers */}
        <motion.div variants={fadeUpVariant}>
          <h3 className="text-2xl font-bold text-foreground text-center mb-8">
            Choose Your Protection Level
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {tiers.map((tier) => (
              <Card 
                key={tier.name} 
                className={`relative overflow-hidden transition-all hover:shadow-xl ${
                  tier.popular 
                    ? "border-2 border-green-500 scale-105" 
                    : "border-border hover:border-green-500/50"
                }`}
              >
                {tier.popular && (
                  <div className="absolute top-0 right-0 bg-green-500 text-white text-xs px-3 py-1 rounded-bl-lg font-medium">
                    Most Popular
                  </div>
                )}
                <div className={`h-2 bg-gradient-to-r ${tier.gradient}`} />
                <CardContent className="p-6">
                  <h4 className="font-bold text-lg text-foreground mb-1">{tier.name}</h4>
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-3xl font-bold text-foreground">{tier.price}</span>
                    {tier.period && <span className="text-muted-foreground">{tier.period}</span>}
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">{tier.description}</p>
                  <ul className="space-y-2 mb-6">
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-sm text-foreground">
                        <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button 
                    className={`w-full ${
                      tier.popular 
                        ? "bg-green-500 hover:bg-green-600" 
                        : "bg-muted hover:bg-muted/80"
                    }`}
                    variant={tier.popular ? "default" : "secondary"}
                    asChild
                  >
                    <Link to="/protection">
                      {tier.name === "Shield" ? "Start Free" : "Get Started"}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div 
          className="text-center mt-16"
          variants={fadeUpVariant}
        >
          <div className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30 mb-6">
            <Sparkles className="w-5 h-5 text-green-500" />
            <span className="text-foreground font-medium">
              Join 500+ sites already protected by Alexander
            </span>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" className="bg-green-500 hover:bg-green-600" asChild>
              <Link to="/protection">
                Activate Protection
                <Shield className="w-5 h-5 ml-2" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/agents">
                Learn More
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
