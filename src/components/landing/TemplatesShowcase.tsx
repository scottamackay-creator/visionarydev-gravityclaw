import { useState } from "react";
import { ArrowRight, Sparkles, ShoppingCart, FileText, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const categories = ["All", "AI Apps", "Portfolios", "E-commerce", "Blogs"];

const templates = [
  {
    id: 1,
    title: "AI Chat Assistant",
    category: "AI Apps",
    description: "Full-featured chatbot with memory and context awareness.",
    icon: Sparkles,
    badge: "Popular",
    difficulty: "Beginner",
  },
  {
    id: 2,
    title: "Creator Portfolio",
    category: "Portfolios",
    description: "Showcase your work with stunning animations and galleries.",
    icon: Briefcase,
    badge: null,
    difficulty: "Beginner",
  },
  {
    id: 3,
    title: "Modern E-commerce",
    category: "E-commerce",
    description: "Complete store with cart, checkout, and payment integration.",
    icon: ShoppingCart,
    badge: "New",
    difficulty: "Advanced",
  },
  {
    id: 4,
    title: "Minimalist Blog",
    category: "Blogs",
    description: "Clean, readable blog with markdown support and SEO optimization.",
    icon: FileText,
    badge: null,
    difficulty: "Beginner",
  },
  {
    id: 5,
    title: "AI Image Generator",
    category: "AI Apps",
    description: "Generate stunning images with AI-powered prompts and styles.",
    icon: Sparkles,
    badge: "Pro",
    difficulty: "Advanced",
  },
  {
    id: 6,
    title: "Agency Landing",
    category: "Portfolios",
    description: "Professional agency site with services, team, and contact forms.",
    icon: Briefcase,
    badge: null,
    difficulty: "Beginner",
  },
];

export const TemplatesShowcase = () => {
  const [activeCategory, setActiveCategory] = useState("All");

  const filteredTemplates =
    activeCategory === "All"
      ? templates
      : templates.filter((t) => t.category === activeCategory);

  return (
    <section id="templates" className="py-24 bg-muted/30 relative overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Start with a <span className="text-gradient">Template</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Choose from professionally designed templates and customize to your needs.
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap justify-center gap-2 mb-12">
          {categories.map((category) => (
            <Button
              key={category}
              variant={activeCategory === category ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveCategory(category)}
              className={
                activeCategory === category
                  ? "bg-primary hover:bg-primary/90"
                  : "border-border hover:border-primary hover:text-primary"
              }
            >
              {category}
            </Button>
          ))}
        </div>

        {/* Templates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((template) => (
            <div
              key={template.id}
              className="group relative bg-card rounded-xl border border-border/50 overflow-hidden hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5"
            >
              {/* Preview area */}
              <div className="aspect-video bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center relative overflow-hidden">
                <template.icon className="w-16 h-16 text-muted-foreground/30 group-hover:text-primary/50 transition-colors duration-300 group-hover:scale-110 transform" />
                
                {/* Hover overlay */}
                <div className="absolute inset-0 bg-primary/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <Button variant="secondary" size="sm" className="gap-2">
                    Preview <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>

                {/* Badge */}
                {template.badge && (
                  <Badge
                    className="absolute top-3 right-3"
                    variant={template.badge === "Popular" ? "default" : "secondary"}
                  >
                    {template.badge}
                  </Badge>
                )}
              </div>

              {/* Content */}
              <div className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                    {template.title}
                  </h3>
                  <Badge variant="outline" className="text-xs">
                    {template.difficulty}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  {template.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{template.category}</span>
                  <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80 p-0 h-auto">
                    Use Template →
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* View All Button */}
        <div className="text-center mt-12">
          <Button variant="outline" size="lg" className="gap-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground">
            Browse All Templates <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </section>
  );
};
