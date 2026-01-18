import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Zap, 
  Sparkles, 
  Shield, 
  Trophy, 
  Globe, 
  Bot, 
  ArrowRight,
  Check,
  ChevronDown,
  Play
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { AIAgentsShowcase } from "@/components/landing/AIAgentsShowcase";
import { AlexanderShowcase } from "@/components/landing/AlexanderShowcase";
import { CommunityShowcase } from "@/components/landing/CommunityShowcase";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BackgroundEffects } from "@/components/ui/background-effects";
import { DemoVideoModal } from "@/components/modals/DemoVideoModal";
import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const features = [
  {
    icon: Bot,
    title: "AI-Powered Chat",
    description: "Describe what you want, and watch as AI helps build it in real-time with intelligent suggestions."
  },
  {
    icon: Globe,
    title: "Smart Design Inspiration",
    description: "Clone your own sites with 100% fidelity, or learn from any website with AI-powered 25%+ originality transformation."
  },
  {
    icon: Shield,
    title: "Self-Healing Platform",
    description: "Our AI monitors your site and typically fixes common issues within minutes, keeping your projects running smoothly."
  },
  {
    icon: Trophy,
    title: "Gamified Experience",
    description: "Earn XP, unlock achievements, and level up as you build. Make creating fun and rewarding."
  },
  {
    icon: Zap,
    title: "Lightning Fast",
    description: "From idea to deployed site in minutes. No coding required, no complex setups."
  },
  {
    icon: Sparkles,
    title: "Smart Templates",
    description: "Start with AI-curated templates that adapt to your industry and goals."
  }
];

const steps = [
  {
    number: "01",
    title: "Describe Your Vision",
    description: "Tell our AI what you want to build in plain English. Be as detailed or vague as you like."
  },
  {
    number: "02",
    title: "Watch AI Create",
    description: "See your idea come to life in real-time as our AI generates code, designs, and functionality."
  },
  {
    number: "03",
    title: "Launch & Grow",
    description: "Deploy with one click. Get analytics, SEO optimization, and growth suggestions built-in."
  }
];

const faqs = [
  {
    question: "Do I need coding experience?",
    answer: "Not at all! VisionaryDev.Pro is designed for everyone. Simply describe what you want in plain English, and our AI handles all the technical complexity. Of course, if you know code, you can dive into the details anytime."
  },
  {
    question: "How fast can I build a website?",
    answer: "Most users launch their first site within 10-15 minutes. Our AI-powered chat interface and smart templates dramatically accelerate the creation process."
  },
  {
    question: "Can I use my own domain?",
    answer: "Absolutely! Connect any custom domain with SSL included. We also provide free subdomains if you're just getting started."
  },
  {
    question: "What happens if something breaks?",
    answer: "Our self-healing AI monitors your site 24/7 and automatically fixes common issues. You'll also have access to version history and one-click rollbacks."
  },
  {
    question: "Is there a free plan?",
    answer: "Yes! Start free with generous limits. Upgrade anytime to unlock more features, custom domains, and priority AI processing."
  }
];

// Animation variants for scroll effects
const fadeUpVariant = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } }
};

const Landing = () => {
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation - Transparent on hero */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/60 dark:bg-background/80 backdrop-blur-lg border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-lg">V</span>
              </div>
              <span className="font-bold text-xl text-foreground">VisionaryDev.Pro</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-hide max-w-[calc(100vw-180px)] sm:max-w-none">
              <Link to="/agents" className="shrink-0">
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex">AI Team</Button>
              </Link>
              <Link to="/marketplace" className="shrink-0">
                <Button variant="ghost" size="sm" className="hidden sm:inline-flex">Templates</Button>
              </Link>
              <Link to="/pricing" className="shrink-0">
                <Button variant="ghost" size="sm">Pricing</Button>
              </Link>
              <div className="shrink-0">
                <LanguageSwitcher />
              </div>
              <div className="shrink-0">
                <ThemeToggle />
              </div>
              <Link to="/auth" className="shrink-0">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link to="/auth" className="shrink-0">
                <Button size="sm" className="bg-primary hover:bg-primary/90">
                  Get Started
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen pt-32 pb-20 px-4 overflow-hidden bg-landing-gradient">
        {/* Background Effects */}
        <BackgroundEffects variant="hero" />
        
        <div className="relative z-10 max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {/* Glass badge */}
            <motion.div 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 dark:bg-white/10 border border-white/30 dark:border-white/20 mb-6 backdrop-blur-sm"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Sparkles className="w-4 h-4 text-white dark:text-primary" />
              <span className="text-sm text-white dark:text-foreground font-medium">AI-Powered Creation Platform</span>
            </motion.div>
            
            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              <span className="text-slate-900 dark:text-foreground">Build </span>
              <span className="text-gradient-stunning">Stunning </span>
              <span className="text-slate-900 dark:text-foreground">Apps at </span>
              <span className="text-gradient-hero whitespace-nowrap">Warp Speed</span>
            </h1>
            
            {/* Subtitle */}
            <p className="text-lg sm:text-xl text-slate-700 dark:text-muted-foreground max-w-2xl mx-auto mb-8">
              Transform your ideas into reality with AI. No coding required. 
              Just describe what you want, and watch the magic happen.
            </p>
            
            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/auth">
                <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground glow-primary text-lg px-8">
                  Start Creating Free
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Button 
                size="lg" 
                variant="outline" 
                className="bg-white/80 dark:bg-card/80 hover:bg-white dark:hover:bg-card border-white/50 dark:border-border text-slate-700 dark:text-foreground text-lg px-8 backdrop-blur-sm"
                onClick={() => setDemoModalOpen(true)}
              >
                <Play className="w-5 h-5 mr-2" />
                Watch Demo
              </Button>
            </div>
          </motion.div>

          {/* Hero Visual - Chat Mockup */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-16"
          >
            <div className="relative mx-auto max-w-4xl">
              <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 rounded-2xl blur-2xl" />
              
              {/* Cream/off-white chat mockup matching reference */}
              <div className="relative bg-[#f8f6f0] dark:bg-card rounded-xl shadow-2xl overflow-hidden border border-[#e5e2da] dark:border-border">
                {/* Window chrome */}
                <div className="flex items-center gap-2 px-4 py-3 bg-[#f0ede5] dark:bg-muted border-b border-[#e5e2da] dark:border-border">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400" />
                    <div className="w-3 h-3 rounded-full bg-yellow-400" />
                    <div className="w-3 h-3 rounded-full bg-green-400" />
                  </div>
                  <span className="text-sm text-slate-600 dark:text-muted-foreground">VisionaryDev.Pro Chat</span>
                </div>
                
                {/* Chat content */}
                <div className="p-6 space-y-4">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                    <div className="bg-white dark:bg-muted rounded-lg px-4 py-3 max-w-md shadow-sm">
                      <p className="text-sm text-slate-700 dark:text-foreground">Welcome! What would you like to create today?</p>
                    </div>
                  </div>
                  <div className="flex gap-3 justify-end">
                    <div className="bg-primary rounded-lg px-4 py-3 max-w-md shadow-sm">
                      <p className="text-sm text-primary-foreground">Build me a modern SaaS landing page with pricing</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                    <div className="bg-white dark:bg-muted rounded-lg px-4 py-3 max-w-md shadow-sm">
                      <p className="text-sm text-slate-700 dark:text-foreground">Creating your landing page now... ✨</p>
                      <div className="flex gap-1 mt-2">
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0ms" }} />
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "150ms" }} />
                        <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div 
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          <ChevronDown className="w-6 h-6 text-white/70 dark:text-muted-foreground" />
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-4 bg-background">
        <motion.div 
          className="max-w-6xl mx-auto"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
        >
          <motion.div className="text-center mb-12" variants={fadeUpVariant}>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Everything You Need to Build
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Powerful features that make creating websites and apps a breeze
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => (
              <motion.div
                key={feature.title}
                variants={fadeUpVariant}
              >
                <Card className="h-full bg-card border border-border shadow-md hover:shadow-lg hover:border-primary/50 transition-all group">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-lg bg-primary/15 flex items-center justify-center mb-4 group-hover:bg-primary/25 transition-colors">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* AI Agents Showcase */}
      <AIAgentsShowcase />

      {/* Alexander Protection Suite */}
      <AlexanderShowcase />

      {/* Community Showcase - Top Projects */}
      <CommunityShowcase />

      {/* How It Works */}
      <section className="py-20 px-4 bg-muted/50 border-y border-border">
        <motion.div 
          className="max-w-5xl mx-auto"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={staggerContainer}
        >
          <motion.div className="text-center mb-12" variants={fadeUpVariant}>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              How It Works
            </h2>
            <p className="text-lg text-muted-foreground">
              Three simple steps to bring your ideas to life
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((step) => (
              <motion.div
                key={step.number}
                variants={fadeUpVariant}
                className="text-center"
              >
                <div className="text-6xl font-bold text-gradient mb-4">{step.number}</div>
                <h3 className="text-xl font-semibold text-foreground mb-2">{step.title}</h3>
                <p className="text-muted-foreground">{step.description}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Pricing CTA */}
      <section className="py-20 px-4 bg-gradient-to-br from-slate-900 to-slate-800 dark:from-slate-950 dark:to-slate-900">
        <motion.div 
          className="max-w-4xl mx-auto text-center"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUpVariant}
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-lg text-slate-300 mb-8 max-w-2xl mx-auto">
            Start free, upgrade when you're ready. No hidden fees, cancel anytime.
          </p>
          
          <div className="flex flex-wrap justify-center gap-4 mb-8">
            {["Unlimited AI chats", "Custom domains", "Analytics dashboard", "Priority support"].map((feature) => (
              <div key={feature} className="flex items-center gap-2 text-slate-300">
                <Check className="w-4 h-4 text-primary" />
                <span>{feature}</span>
              </div>
            ))}
          </div>

          <Link to="/pricing">
            <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground text-lg px-8">
              View Pricing Plans
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </motion.div>
      </section>

      {/* FAQ */}
      <section className="py-20 px-4 bg-background">
        <motion.div 
          className="max-w-3xl mx-auto"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={staggerContainer}
        >
          <motion.div className="text-center mb-12" variants={fadeUpVariant}>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Frequently Asked Questions
            </h2>
          </motion.div>

          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <motion.div key={index} variants={fadeUpVariant}>
                <AccordionItem value={`item-${index}`} className="bg-card border border-border rounded-lg px-6">
                  <AccordionTrigger className="text-left text-foreground hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              </motion.div>
            ))}
          </Accordion>
        </motion.div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-4 bg-gradient-to-r from-primary to-secondary">
        <motion.div 
          className="max-w-4xl mx-auto text-center"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUpVariant}
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-primary-foreground mb-4">
            Ready to Build Something Amazing?
          </h2>
          <p className="text-lg text-primary-foreground/90 mb-8 max-w-2xl mx-auto">
            Join thousands of creators who are building the future with VisionaryDev.Pro.
          </p>
          <Link to="/auth">
            <Button size="lg" className="bg-white text-primary hover:bg-white/90 text-lg px-10">
              Get Started Free
              <Sparkles className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </motion.div>
      </section>

      <Footer />
      
      {/* Demo Modal */}
      <DemoVideoModal open={demoModalOpen} onOpenChange={setDemoModalOpen} />
    </div>
  );
};

export default Landing;
