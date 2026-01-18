import { Button } from "@/components/ui/button";
import { 
  Layout, 
  Palette, 
  Mail, 
  ShoppingCart, 
  Image, 
  FileText, 
  Menu,
  User
} from "lucide-react";

interface QuickActionChipsProps {
  onAction: (prompt: string) => void;
  className?: string;
}

const quickActions = [
  { icon: Layout, label: "Add navbar", prompt: "Add a modern navigation bar with logo and menu links" },
  { icon: Palette, label: "Change colors", prompt: "Update the color scheme to be more vibrant and modern" },
  { icon: Mail, label: "Contact form", prompt: "Add a contact form with name, email, and message fields" },
  { icon: ShoppingCart, label: "Pricing table", prompt: "Add a pricing table with 3 tiers: Basic, Pro, and Enterprise" },
  { icon: Image, label: "Hero section", prompt: "Add a hero section with headline, subtext, and CTA button" },
  { icon: FileText, label: "Footer", prompt: "Add a footer with links, social icons, and copyright" },
  { icon: User, label: "Testimonials", prompt: "Add a testimonials section with customer reviews" },
];

export function QuickActionChips({ onAction, className }: QuickActionChipsProps) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {quickActions.map((action) => (
        <Button
          key={action.label}
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs bg-muted/50 hover:bg-muted border-border/50"
          onClick={() => onAction(action.prompt)}
        >
          <action.icon className="w-3.5 h-3.5" />
          {action.label}
        </Button>
      ))}
    </div>
  );
}
