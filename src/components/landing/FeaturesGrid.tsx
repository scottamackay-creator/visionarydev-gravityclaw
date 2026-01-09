import { MessageSquare, Layout, Gauge, Users, Palette, Plug } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: MessageSquare,
    title: "AI Chat Builder",
    description: "Build with natural language. Voice input support and real-time previews as you create.",
  },
  {
    icon: Layout,
    title: "Creator Templates",
    description: "Drag-and-drop templates with auto-save. Start fast, customize endlessly.",
  },
  {
    icon: Gauge,
    title: "Ergonomic Dashboard",
    description: "Focus mode, progress trackers, and eye-friendly design for long sessions.",
  },
  {
    icon: Users,
    title: "Collaboration Hub",
    description: "Real-time co-editing, team invites, and seamless project sharing.",
  },
  {
    icon: Palette,
    title: "Stunning Visuals Toolkit",
    description: "Asset library, gradients, animations, and professional design elements.",
  },
  {
    icon: Plug,
    title: "Advanced Integrations",
    description: "Connect Stripe, Vercel, analytics, and your favorite tools instantly.",
  },
];

export const FeaturesGrid = () => {
  return (
    <section id="features" className="py-24 bg-background relative overflow-hidden">
      {/* Subtle background decoration */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-secondary/10 rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4 animate-fade-up">
            Everything You Need to <span className="text-gradient">Create</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto animate-fade-up-delay">
            Powerful tools designed for creators who want to build without limits.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card
              key={feature.title}
              className="group relative bg-card/50 backdrop-blur-sm border-border/50 hover:border-secondary/50 transition-all duration-300 hover:glow-secondary overflow-hidden"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Hover gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-br from-secondary/0 to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              
              <CardContent className="p-6 relative z-10">
                <div className="w-12 h-12 rounded-lg bg-secondary/10 flex items-center justify-center mb-4 group-hover:bg-secondary/20 transition-colors duration-300">
                  <feature.icon className="w-6 h-6 text-secondary" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2 group-hover:text-secondary transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
