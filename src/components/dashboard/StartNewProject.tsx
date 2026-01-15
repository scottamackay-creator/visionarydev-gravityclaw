import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { 
  Rocket, 
  Sparkles, 
  Palette, 
  ShoppingBag, 
  FileText, 
  Users,
  Briefcase,
  Camera,
  Music,
  Utensils,
  Loader2,
  ArrowRight,
  LayoutTemplate
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TemplateMarketplace } from "@/components/templates/TemplateMarketplace";
import type { Template } from "@/data/starterTemplates";

interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  color: string;
  prompt: string;
}

const templates: ProjectTemplate[] = [
  {
    id: "landing",
    name: "Landing Page",
    description: "Modern marketing page",
    icon: Rocket,
    color: "text-blue-500",
    prompt: "Create a modern, conversion-focused landing page with hero section, features, and CTA"
  },
  {
    id: "portfolio",
    name: "Portfolio",
    description: "Showcase your work",
    icon: Palette,
    color: "text-purple-500",
    prompt: "Create a sleek portfolio website to showcase creative work with gallery and about section"
  },
  {
    id: "ecommerce",
    name: "E-Commerce",
    description: "Online store",
    icon: ShoppingBag,
    color: "text-green-500",
    prompt: "Create an e-commerce product page with product grid, cart, and checkout flow"
  },
  {
    id: "blog",
    name: "Blog",
    description: "Content platform",
    icon: FileText,
    color: "text-amber-500",
    prompt: "Create a clean blog layout with featured posts, categories, and reading experience"
  },
  {
    id: "saas",
    name: "SaaS",
    description: "Software product",
    icon: Briefcase,
    color: "text-cyan-500",
    prompt: "Create a SaaS landing page with pricing tiers, features comparison, and testimonials"
  },
  {
    id: "community",
    name: "Community",
    description: "Social platform",
    icon: Users,
    color: "text-pink-500",
    prompt: "Create a community platform with user profiles, feed, and engagement features"
  },
  {
    id: "photography",
    name: "Photography",
    description: "Photo gallery",
    icon: Camera,
    color: "text-rose-500",
    prompt: "Create a photography portfolio with masonry gallery and lightbox viewing"
  },
  {
    id: "music",
    name: "Music",
    description: "Artist page",
    icon: Music,
    color: "text-violet-500",
    prompt: "Create a music artist page with album showcase, tour dates, and media player"
  },
  {
    id: "restaurant",
    name: "Restaurant",
    description: "Food & dining",
    icon: Utensils,
    color: "text-orange-500",
    prompt: "Create a restaurant website with menu, reservations, and location info"
  }
];

export function StartNewProject() {
  const navigate = useNavigate();
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [showMarketplace, setShowMarketplace] = useState(false);

  const handleTemplateSelect = async (template: Template) => {
    setIsCreating(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        toast.error("Please sign in to create a project");
        return;
      }

      const { data: project, error } = await supabase
        .from("projects")
        .insert({
          title: template.name,
          description: template.description,
          user_id: userData.user.id,
          html_content: template.htmlContent,
          project_context: template.description,
        })
        .select()
        .single();

      if (error) throw error;

      toast.success("Project created from template!");
      navigate(`/chat/${project.id}`);
    } catch (error) {
      console.error("Error creating project:", error);
      toast.error("Failed to create project");
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateProject = async () => {
    if (!projectName.trim()) {
      toast.error("Please enter a project name");
      return;
    }

    setIsCreating(true);

    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        toast.error("Please sign in to create a project");
        return;
      }

      const template = templates.find(t => t.id === selectedTemplate);
      const description = projectDescription || template?.description || "New project";
      
      // Generate rich context even if user provided minimal description
      const projectContext = template?.prompt 
        || projectDescription 
        || `I want to build a ${projectName}. Help me create something professional, modern, and visually appealing with clean design and good UX.`;

      const { data: project, error } = await supabase
        .from("projects")
        .insert({
          title: projectName,
          description,
          user_id: userData.user.id,
          project_context: projectContext,
        })
        .select()
        .single();

      if (error) throw error;

      toast.success("Project created! Let's build something amazing.");
      navigate(`/chat/${project.id}`);
    } catch (error) {
      console.error("Error creating project:", error);
      toast.error("Failed to create project");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Card className="border-border/50 bg-gradient-to-br from-background to-muted/20">
      <CardContent className="p-4 sm:p-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm mb-3">
              <Sparkles className="w-4 h-4" />
              AI-Powered Builder
            </div>
            <h2 className="text-xl sm:text-2xl font-bold mb-2">Start a New Project</h2>
            <p className="text-sm text-muted-foreground">
              Choose a template or describe what you want to build
            </p>
          </div>

          {/* Project Name Input */}
          <div className="space-y-2">
            <Input
              placeholder="Project name..."
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="text-lg h-12"
            />
            <Textarea
              placeholder="Describe your project (optional)..."
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              className="resize-none"
              rows={2}
            />
          </div>

          {/* Template Grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-muted-foreground">Quick Start Templates</p>
              <Button 
                variant="ghost" 
                size="sm" 
                className="gap-1.5 text-xs"
                onClick={() => setShowMarketplace(true)}
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                Browse All
              </Button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
              {templates.map((template) => {
                const Icon = template.icon;
                const isSelected = selectedTemplate === template.id;
                
                return (
                  <button
                    key={template.id}
                    onClick={() => setSelectedTemplate(isSelected ? null : template.id)}
                    className={cn(
                      "flex flex-col items-center gap-1 p-3 rounded-lg border transition-all",
                      isSelected
                        ? "border-primary bg-primary/10 shadow-sm"
                        : "border-border/50 hover:border-primary/50 hover:bg-muted/50"
                    )}
                  >
                    <Icon className={cn("w-5 h-5", template.color)} />
                    <span className="text-xs font-medium truncate w-full text-center">
                      {template.name}
                    </span>
                  </button>
                );
              })}
            </div>
            {selectedTemplate && (
              <div className="mt-3 p-3 rounded-lg bg-muted/50 border border-border/50">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">
                    {templates.find(t => t.id === selectedTemplate)?.name}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {templates.find(t => t.id === selectedTemplate)?.description}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Create Button */}
          <Button
            onClick={handleCreateProject}
            disabled={isCreating || !projectName.trim()}
            className="w-full h-12 text-base gap-2 bg-gradient-to-r from-primary to-secondary"
          >
            {isCreating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                Start Building
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </Button>
        </div>
      </CardContent>

      {/* Template Marketplace Modal */}
      <TemplateMarketplace
        open={showMarketplace}
        onOpenChange={setShowMarketplace}
        onSelectTemplate={handleTemplateSelect}
      />
    </Card>
  );
}
