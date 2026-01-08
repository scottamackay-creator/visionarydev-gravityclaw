import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ParticleBackground } from "./ParticleBackground";

export function Hero() {
  const scrollToFeatures = () => {
    const element = document.querySelector("#features");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-hero-gradient"
    >
      {/* Particle Animation */}
      <ParticleBackground />

      {/* Gradient Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-secondary/20 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: "2s" }} />

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-4xl mx-auto">
          {/* Badge */}
          <div className="animate-fade-up mb-6">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium backdrop-blur-sm">
              <Sparkles className="w-4 h-4" />
              AI-Powered Creation Platform
            </span>
          </div>

          {/* Main Headline */}
          <h1 className="animate-fade-up-delay text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-white mb-6">
            Unleash Your Vision:{" "}
            <span className="text-gradient bg-gradient-to-r from-primary via-secondary to-primary bg-[length:200%_auto] animate-shimmer">
              AI-Powered Creation
            </span>{" "}
            at Warp Speed
          </h1>

          {/* Subheadline */}
          <p className="animate-fade-up-delay-2 text-lg sm:text-xl text-white/70 max-w-2xl mx-auto mb-10 leading-relaxed">
            Build stunning apps, websites, and tools with just your imagination.
            Our creator-friendly platform is designed for long hours of inspired work
            with eye-friendly themes and calming aesthetics.
          </p>

          {/* CTA Buttons */}
          <div className="animate-fade-up-delay-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              className="text-lg px-8 py-6 bg-primary hover:bg-primary/90 glow-primary transition-all hover:scale-105"
              onClick={scrollToFeatures}
            >
              Start Building Now
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="text-lg px-8 py-6 border-white/20 bg-white/5 text-white hover:bg-white/10 backdrop-blur-sm"
            >
              Watch Demo
            </Button>
          </div>

          {/* Trust indicators */}
          <div className="animate-fade-up-delay-2 mt-16 pt-8 border-t border-white/10">
            <p className="text-white/50 text-sm mb-4">Trusted by creators worldwide</p>
            <div className="flex flex-wrap items-center justify-center gap-8 opacity-60">
              {["10K+ Projects", "99.9% Uptime", "24/7 Support", "SOC2 Compliant"].map((item) => (
                <span key={item} className="text-white/70 font-medium text-sm">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
}
