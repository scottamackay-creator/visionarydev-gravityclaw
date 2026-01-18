import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Folder, Plus, Zap, Sparkles, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

interface EmptyDashboardProps {
  onCreateProject: () => void;
}

const quickStarters = [
  { label: "Landing Page", emoji: "🚀" },
  { label: "Portfolio", emoji: "💼" },
  { label: "Blog", emoji: "📝" },
  { label: "E-commerce", emoji: "🛒" },
];

export function EmptyDashboard({ onCreateProject }: EmptyDashboardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="border-border/50 border-dashed relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-secondary/5 to-primary/5 pointer-events-none" />
        
        <CardContent className="flex flex-col items-center justify-center py-16 relative">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
            <Folder className="w-10 h-10 text-primary" />
          </div>
          
          <h3 className="text-2xl font-bold text-foreground mb-2">Welcome to VisionaryDev!</h3>
          <p className="text-muted-foreground text-center max-w-md mb-8">
            Create your first AI-powered project. Just describe what you want to build, and our AI will help you create it.
          </p>

          {/* Quick starters */}
          <div className="flex flex-wrap gap-2 justify-center mb-8">
            {quickStarters.map((starter) => (
              <Button
                key={starter.label}
                variant="outline"
                size="sm"
                onClick={onCreateProject}
                className="gap-2"
              >
                <span>{starter.emoji}</span>
                {starter.label}
              </Button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <Button 
              onClick={onCreateProject}
              size="lg"
              className="gap-2 bg-gradient-to-r from-primary to-secondary"
            >
              <Plus className="w-5 h-5" />
              Create Your First Project
            </Button>
            <Button 
              variant="outline"
              size="lg"
              asChild
              className="gap-2"
            >
              <Link to="/tutorials">
                <Zap className="w-5 h-5" />
                Watch Tutorial
              </Link>
            </Button>
          </div>

          <Link 
            to="/marketplace" 
            className="mt-6 text-sm text-muted-foreground hover:text-primary flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Or browse templates
            <ArrowRight className="w-3 h-3" />
          </Link>
        </CardContent>
      </Card>
    </motion.div>
  );
}
