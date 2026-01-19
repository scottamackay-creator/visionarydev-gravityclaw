import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Play, Bot, Sparkles, ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import { DemoVideoModal } from "@/components/modals/DemoVideoModal";

export function HeroSection() {
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  return (
    <section className="relative min-h-screen pt-24 pb-20 px-4 overflow-hidden bg-landing-gradient">
      {/* Background gradient orbs - GPU accelerated */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div 
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-gentle-pulse" 
          style={{ willChange: 'transform, opacity', backfaceVisibility: 'hidden' }}
        />
        <div 
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-gentle-float"
          style={{ willChange: 'transform', backfaceVisibility: 'hidden' }}
        />
      </div>
      
      <div className="relative z-10 max-w-6xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 items-center min-h-[80vh]">
          {/* Left: Copy + CTA */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="text-left"
          >
            {/* Badge */}
            <motion.div 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm text-foreground font-medium">AI-Powered Creation Platform</span>
            </motion.div>
            
            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
              <span className="text-foreground">Build </span>
              <span className="text-gradient-stunning">Stunning </span>
              <span className="text-foreground">Apps at </span>
              <br className="hidden sm:block" />
              <span className="text-gradient-hero">Warp Speed</span>
            </h1>
            
            {/* Subtitle */}
            <p className="text-lg sm:text-xl text-muted-foreground max-w-lg mb-8">
              Transform your ideas into reality with AI. No coding required. 
              Just describe what you want, and watch the magic happen.
            </p>
            
            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/auth">
                <Button size="lg" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground glow-primary text-lg px-8">
                  Start Creating Free
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Button 
                size="lg" 
                variant="outline" 
                className="w-full sm:w-auto text-lg px-8"
                onClick={() => setDemoModalOpen(true)}
              >
                <Play className="w-5 h-5 mr-2" />
                Watch Demo
              </Button>
            </div>

            {/* Feature Stats */}
            <div className="flex items-center gap-6 mt-8 pt-8 border-t border-border/50">
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">6</div>
                <div className="text-sm text-muted-foreground">AI Agents</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">110+</div>
                <div className="text-sm text-muted-foreground">Functions</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">Real-Time</div>
                <div className="text-sm text-muted-foreground">Building</div>
              </div>
            </div>
          </motion.div>

          {/* Right: Live Demo */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 rounded-2xl blur-2xl" />
              
              {/* Chat Mockup */}
              <div className="relative bg-card rounded-xl shadow-2xl overflow-hidden border border-border">
                {/* Window chrome */}
                <div className="flex items-center gap-2 px-4 py-3 bg-muted border-b border-border">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400" />
                    <div className="w-3 h-3 rounded-full bg-yellow-400" />
                    <div className="w-3 h-3 rounded-full bg-green-400" />
                  </div>
                  <span className="text-sm text-muted-foreground">VisionaryDev.Pro Chat</span>
                </div>
                
                {/* Chat content */}
                <div className="p-6 space-y-4 min-h-[300px]">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                    <div className="bg-muted rounded-lg px-4 py-3 max-w-md">
                      <p className="text-sm text-foreground">Welcome! What would you like to create today?</p>
                    </div>
                  </div>
                  <div className="flex gap-3 justify-end">
                    <div className="bg-primary rounded-lg px-4 py-3 max-w-md">
                      <p className="text-sm text-primary-foreground">Build me a modern SaaS landing page with pricing</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                    <div className="bg-muted rounded-lg px-4 py-3 max-w-md">
                      <p className="text-sm text-foreground">Creating your landing page now... ✨</p>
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
      </div>

      {/* Scroll indicator - GPU accelerated */}
      <motion.div 
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
        animate={{ y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
        style={{ willChange: 'transform', backfaceVisibility: 'hidden' }}
      >
        <ChevronDown className="w-6 h-6 text-muted-foreground" />
      </motion.div>

      <DemoVideoModal open={demoModalOpen} onOpenChange={setDemoModalOpen} />
    </section>
  );
}
