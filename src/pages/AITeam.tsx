import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Brain, 
  Shield, 
  Sparkles, 
  Scale, 
  ArrowRight, 
  Bot,
  Zap,
  Lock,
  Palette,
  FileText,
  Code,
  Eye,
  Globe,
  CheckCircle,
  DollarSign,
  Megaphone,
  TrendingUp,
  Store,
  Target,
  BarChart3
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { motion } from "framer-motion";

const agents = [
  {
    id: "gabriel",
    name: "Agent Gabriel",
    role: "Supreme App Builder",
    tagline: "From thought to code in seconds",
    description: "The mastermind behind VisionaryDev. Gabriel understands your vision and transforms it into production-ready code with lightning speed.",
    icon: Brain,
    gradient: "from-purple-500 via-pink-500 to-rose-500",
    bgGlow: "bg-purple-500/20",
    borderColor: "border-purple-500/50",
    textColor: "text-purple-500",
    capabilities: [
      { icon: Code, text: "Full-stack code generation" },
      { icon: Bot, text: "Natural language understanding" },
      { icon: Zap, text: "Real-time collaboration" },
      { icon: Eye, text: "Design-to-code vision" },
    ],
    link: "/chat",
    linkText: "Start Building",
  },
  {
    id: "alexander",
    name: "Agent Alexander",
    role: "Security Guardian & Protection Suite",
    tagline: "Self-healing sentinel technology for the modern web",
    description: "The ever-vigilant sentinel. Alexander powers the Protection Suite—continuously monitoring, detecting threats in real-time, and automatically healing your applications before issues impact users.",
    icon: Shield,
    gradient: "from-green-400 via-emerald-500 to-teal-500",
    bgGlow: "bg-green-500/20",
    borderColor: "border-green-500/50",
    textColor: "text-green-500",
    capabilities: [
      { icon: Lock, text: "Self-healing protection" },
      { icon: Shield, text: "Real-time threat detection" },
      { icon: Eye, text: "Predictive intelligence" },
      { icon: CheckCircle, text: "Curated healing actions" },
    ],
    link: "/protection",
    linkText: "Activate Protection",
    adminOnly: false,
    featured: true,
  },
  {
    id: "aura",
    name: "Agent Aura",
    role: "Creative Genius",
    tagline: "Bringing your imagination to life",
    description: "The artist of the team. Aura generates stunning images, designs, and creative assets that make your projects visually captivating.",
    icon: Sparkles,
    gradient: "from-purple-500 via-pink-500 to-orange-400",
    bgGlow: "bg-pink-500/20",
    borderColor: "border-pink-500/50",
    textColor: "text-pink-500",
    capabilities: [
      { icon: Palette, text: "AI image generation" },
      { icon: Sparkles, text: "Brand-aware styling" },
      { icon: Eye, text: "Design suggestions" },
      { icon: Zap, text: "Instant asset creation" },
    ],
    link: "/admin/aura",
    linkText: "Open Aura Studio",
    adminOnly: true,
  },
  {
    id: "suezen",
    name: "Agent Suezen",
    role: "Legal Compliance Advisor",
    tagline: "Seeing the fine print so you don't miss it",
    description: "The meticulous legal expert. Suezen ensures your projects comply with regional privacy laws, accessibility standards, and digital regulations.",
    icon: Scale,
    gradient: "from-blue-500 via-cyan-500 to-teal-500",
    bgGlow: "bg-blue-500/20",
    borderColor: "border-blue-500/50",
    textColor: "text-blue-500",
    capabilities: [
      { icon: Globe, text: "Multi-region compliance" },
      { icon: FileText, text: "Policy generation" },
      { icon: Scale, text: "GDPR, CCPA, ADA audits" },
      { icon: CheckCircle, text: "Actionable remediation" },
    ],
    link: "/admin/legal",
    linkText: "Open Legal Lab",
    adminOnly: true,
  },
  {
    id: "sterling",
    name: "Agent Sterling",
    role: "Revenue Strategist",
    tagline: "Let's turn your vision into revenue",
    description: "The monetization mastermind. Sterling helps you build profitable business models, optimize pricing, and create checkout flows that convert.",
    icon: DollarSign,
    gradient: "from-yellow-400 via-amber-500 to-orange-500",
    bgGlow: "bg-yellow-500/20",
    borderColor: "border-yellow-500/50",
    textColor: "text-yellow-500",
    capabilities: [
      { icon: TrendingUp, text: "Pricing optimization" },
      { icon: Store, text: "Store & checkout setup" },
      { icon: BarChart3, text: "Revenue analytics" },
      { icon: DollarSign, text: "Market insights" },
    ],
    link: "/admin/revenue",
    linkText: "Open Revenue Lab",
    adminOnly: true,
  },
  {
    id: "madison",
    name: "Agent Madison",
    role: "Advertising Architect",
    tagline: "Ads that users actually appreciate",
    description: "The UX-conscious ad expert. Madison creates advertising strategies that generate revenue without compromising user experience.",
    icon: Megaphone,
    gradient: "from-orange-400 via-rose-500 to-pink-500",
    bgGlow: "bg-orange-500/20",
    borderColor: "border-orange-500/50",
    textColor: "text-orange-500",
    capabilities: [
      { icon: Target, text: "Strategic ad placement" },
      { icon: Eye, text: "UX impact analysis" },
      { icon: Megaphone, text: "Campaign optimization" },
      { icon: BarChart3, text: "Performance tracking" },
    ],
    link: "/admin/advertising",
    linkText: "Open Ad Studio",
    adminOnly: true,
  },
];

const fadeUpVariant = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.15 } }
};

export default function AITeam() {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/60 dark:bg-background/80 backdrop-blur-lg border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-lg">V</span>
              </div>
              <span className="font-bold text-xl text-foreground">VisionaryDev.Pro</span>
            </Link>
            <div className="flex items-center gap-3">
              <Link to="/marketplace">
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex">Templates</Button>
              </Link>
              <Link to="/pricing">
                <Button variant="ghost" size="sm">Pricing</Button>
              </Link>
              <LanguageSwitcher />
              <ThemeToggle />
              {user ? (
                <Link to="/dashboard">
                  <Button size="sm" className="bg-primary hover:bg-primary/90">
                    Dashboard
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              ) : (
                <Link to="/auth">
                  <Button size="sm" className="bg-primary hover:bg-primary/90">
                    Get Started
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-16 px-4 relative overflow-hidden">
        {/* Background gradient orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
          <div className="absolute top-40 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-20 left-1/3 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl" />
        </div>

        <motion.div 
          className="max-w-5xl mx-auto text-center relative z-10"
          initial="hidden"
          animate="visible"
          variants={staggerContainer}
        >
          <motion.div variants={fadeUpVariant}>
            <Badge variant="outline" className="mb-6 px-4 py-2 text-sm border-primary/50 bg-primary/5">
              <Bot className="w-4 h-4 mr-2 inline" />
              Meet Your AI Dream Team
            </Badge>
          </motion.div>

          <motion.h1 
            className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6"
            variants={fadeUpVariant}
          >
            <span className="text-foreground">Six Agents.</span>{" "}
            <span className="bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 bg-clip-text text-transparent">
              One Vision.
            </span>
          </motion.h1>

          <motion.p 
            className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-8"
            variants={fadeUpVariant}
          >
            Our specialized AI agents work together seamlessly to help you build, 
            secure, design, and comply—all from a single platform.
          </motion.p>

          <motion.div variants={fadeUpVariant} className="flex flex-wrap items-center justify-center gap-4">
            <Link to={user ? "/dashboard" : "/"}>
              <Button variant="outline" size="lg" className="gap-2">
                <ArrowRight className="w-5 h-5 rotate-180" />
                {user ? "Go to Dashboard" : "Back to Home"}
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-lg px-8">
                Start Building Free
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* Agents Grid */}
      <section className="py-16 px-4">
        <motion.div 
          className="max-w-7xl mx-auto"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
        >
          <div className="grid lg:grid-cols-2 gap-8">
            {agents.map((agent) => (
              <motion.div key={agent.id} variants={fadeUpVariant}>
                <Card className={`h-full bg-card/50 backdrop-blur-sm border-2 ${agent.borderColor} hover:shadow-xl transition-all duration-300 overflow-hidden group`}>
                  {/* Gradient header bar */}
                  <div className={`h-2 bg-gradient-to-r ${agent.gradient}`} />
                  
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`w-14 h-14 rounded-xl ${agent.bgGlow} border ${agent.borderColor} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                          <agent.icon className={`w-7 h-7 ${agent.textColor}`} />
                        </div>
                        <div>
                          <CardTitle className="text-xl flex items-center gap-2">
                            {agent.name}
                            {agent.adminOnly && (
                              <Badge variant="secondary" className="text-xs">Admin</Badge>
                            )}
                          </CardTitle>
                          <CardDescription className={`${agent.textColor} font-medium`}>
                            {agent.role}
                          </CardDescription>
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <p className="text-sm italic text-muted-foreground">
                      "{agent.tagline}"
                    </p>
                    <p className="text-muted-foreground">
                      {agent.description}
                    </p>

                    {/* Capabilities */}
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      {agent.capabilities.map((cap, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <cap.icon className={`w-4 h-4 ${agent.textColor}`} />
                          <span>{cap.text}</span>
                        </div>
                      ))}
                    </div>

                    {/* CTA */}
                    <div className="pt-4">
                      <Button 
                        asChild 
                        variant="outline" 
                        className={`w-full border-2 ${agent.borderColor} ${agent.textColor} hover:bg-${agent.id === 'grok' ? 'purple' : agent.id === 'neo' ? 'green' : agent.id === 'aura' ? 'pink' : 'blue'}-500/10`}
                      >
                        <Link to={agent.link}>
                          {agent.linkText}
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* How They Work Together */}
      <section className="py-16 px-4 bg-muted/30">
        <motion.div 
          className="max-w-4xl mx-auto text-center"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUpVariant}
        >
          <h2 className="text-3xl font-bold text-foreground mb-6">
            Stronger Together
          </h2>
          <p className="text-lg text-muted-foreground mb-12 max-w-2xl mx-auto">
            Our agents communicate and collaborate behind the scenes. When Gabriel builds your app, 
            Alexander checks for vulnerabilities, Aura enhances the visuals, and Suezen ensures compliance—all automatically.
          </p>

          {/* Visual connection diagram */}
          <div className="relative py-8">
            <div className="flex justify-center items-center gap-4 flex-wrap">
              {agents.map((agent, index) => (
                <div key={agent.id} className="flex items-center gap-4">
                  <div className={`w-16 h-16 rounded-full ${agent.bgGlow} border-2 ${agent.borderColor} flex items-center justify-center`}>
                    <agent.icon className={`w-8 h-8 ${agent.textColor}`} />
                  </div>
                  {index < agents.length - 1 && (
                    <div className="hidden sm:block w-12 h-0.5 bg-gradient-to-r from-muted-foreground/50 to-muted-foreground/20" />
                  )}
                </div>
              ))}
            </div>
          </div>

          <Link to="/auth">
            <Button size="lg" className="mt-8 bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 text-white hover:opacity-90">
              Experience the Team
              <Sparkles className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </motion.div>
      </section>

      <Footer />
    </div>
  );
}
