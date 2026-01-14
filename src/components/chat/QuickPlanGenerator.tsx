import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Rocket,
  LayoutDashboard,
  ShoppingCart,
  Briefcase,
  Cloud,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface PlanTemplate {
  id: string;
  name: string;
  icon: React.ElementType;
  description: string;
  prompt: string;
}

const PLAN_TEMPLATES: PlanTemplate[] = [
  {
    id: "landing",
    name: "Landing Page",
    icon: Rocket,
    description: "Hero, features, testimonials, pricing, CTA",
    prompt: `Create a detailed blueprint for a landing page. Include:

1. **Hero Section**
   - Headline & value proposition
   - CTA button strategy
   - Visual element (image/illustration/video)

2. **Features Section**
   - 3-6 key features with icons
   - Benefit-focused copy

3. **Social Proof**
   - Testimonials layout
   - Trust indicators (logos, stats)

4. **Pricing** (if applicable)
   - Pricing tiers structure
   - Feature comparison

5. **Final CTA**
   - Urgency/scarcity elements
   - Form or button design

Provide a wireframe outline and suggest copy angles.`,
  },
  {
    id: "dashboard",
    name: "Dashboard",
    icon: LayoutDashboard,
    description: "Widgets, metrics, navigation, tables",
    prompt: `Create a detailed blueprint for a dashboard. Include:

1. **Navigation**
   - Sidebar structure
   - Top bar elements
   - Mobile navigation

2. **Key Metrics**
   - Primary KPI cards
   - Chart types to use
   - Data visualization approach

3. **Data Tables**
   - Column structure
   - Filtering & sorting
   - Pagination approach

4. **Widgets**
   - Activity feeds
   - Quick actions
   - Notifications

5. **User Controls**
   - Settings access
   - Profile area
   - Search functionality

Provide a wireframe outline with suggested data points.`,
  },
  {
    id: "ecommerce",
    name: "E-commerce",
    icon: ShoppingCart,
    description: "Product grid, cart, checkout, account",
    prompt: `Create a detailed blueprint for an e-commerce store. Include:

1. **Homepage**
   - Hero/featured products
   - Category navigation
   - Special offers section

2. **Product Listing**
   - Grid layout
   - Filters & sorting
   - Quick view feature

3. **Product Detail**
   - Image gallery
   - Variants (size, color)
   - Add to cart UX

4. **Cart**
   - Item management
   - Promo codes
   - Shipping calculator

5. **Checkout Flow**
   - Guest vs registered
   - Payment options
   - Order confirmation

Provide a wireframe outline with UX recommendations.`,
  },
  {
    id: "portfolio",
    name: "Portfolio",
    icon: Briefcase,
    description: "Hero, projects, about, contact",
    prompt: `Create a detailed blueprint for a portfolio. Include:

1. **Hero Section**
   - Name & tagline
   - Photo/avatar
   - Quick links

2. **Work/Projects**
   - Grid or list layout
   - Project card design
   - Case study structure

3. **About Section**
   - Bio & story
   - Skills visualization
   - Timeline/experience

4. **Testimonials**
   - Client quotes
   - Company logos

5. **Contact**
   - Form fields
   - Social links
   - Availability status

Provide a wireframe outline with personal branding tips.`,
  },
  {
    id: "saas",
    name: "SaaS App",
    icon: Cloud,
    description: "Pricing, features, auth, onboarding",
    prompt: `Create a detailed blueprint for a SaaS application. Include:

1. **Marketing Site**
   - Feature highlights
   - Pricing comparison
   - FAQ section

2. **Authentication**
   - Sign up flow
   - Login with social
   - Password reset

3. **Onboarding**
   - Welcome flow
   - Profile setup
   - First action guidance

4. **Core App**
   - Main workspace
   - Settings panel
   - Billing/subscription

5. **Help System**
   - Documentation link
   - In-app support
   - Feedback mechanism

Provide a wireframe outline with user journey.`,
  },
];

export interface QuickPlanGeneratorProps {
  onSelectPlan?: (prompt: string) => void;
  onSelectTemplate?: (prompt: string) => void; // Alias for onSelectPlan
  className?: string;
}

export function QuickPlanGenerator({
  onSelectPlan,
  onSelectTemplate,
  className,
}: QuickPlanGeneratorProps) {
  const handleSelect = onSelectPlan || onSelectTemplate || (() => {});
  return (
    <TooltipProvider>
      <Card
        className={cn(
          "border-dashed border-amber-500/30 bg-amber-500/5 p-3",
          className
        )}
      >
        <div className="flex items-center gap-2 mb-2">
          <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
            Quick Plans
          </span>
          <span className="text-[10px] text-muted-foreground">
            Generate a blueprint first
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {PLAN_TEMPLATES.map((template, index) => (
            <motion.div
              key={template.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      "h-auto py-2 px-2 flex flex-col items-center gap-1 w-full",
                      "hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400",
                      "border border-transparent hover:border-amber-500/20"
                    )}
                    onClick={() => handleSelect(template.prompt)}
                  >
                    <template.icon className="w-4 h-4" />
                    <span className="text-[10px] leading-tight text-center">
                      {template.name}
                    </span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-[200px]">
                  <p className="font-medium text-xs">{template.name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {template.description}
                  </p>
                </TooltipContent>
              </Tooltip>
            </motion.div>
          ))}
        </div>
      </Card>
    </TooltipProvider>
  );
}
