import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Globe,
  Layout,
  ShoppingBag,
  FileText,
  Megaphone,
  Mail,
  Image,
  Users,
  BookOpen,
  Rocket,
} from "lucide-react";

interface QuickBuildersProps {
  onSelect: (template: QuickTemplate) => void;
}

export interface QuickTemplate {
  id: string;
  name: string;
  description: string;
  icon: typeof Globe;
  html: string;
  css: string;
  js: string;
}

const QUICK_TEMPLATES: QuickTemplate[] = [
  {
    id: "landing",
    name: "Landing Page",
    description: "Hero section with CTA",
    icon: Rocket,
    html: `<header class="hero">
  <nav class="nav">
    <div class="logo">Brand</div>
    <div class="nav-links">
      <a href="#features">Features</a>
      <a href="#pricing">Pricing</a>
      <a href="#contact">Contact</a>
    </div>
  </nav>
  <div class="hero-content">
    <h1>Build Something Amazing</h1>
    <p>The fastest way to create beautiful websites without code.</p>
    <div class="cta-buttons">
      <button class="btn-primary">Get Started Free</button>
      <button class="btn-secondary">Watch Demo</button>
    </div>
  </div>
</header>
<section id="features" class="features">
  <h2>Features</h2>
  <div class="feature-grid">
    <div class="feature-card">
      <h3>Fast</h3>
      <p>Build in minutes, not hours.</p>
    </div>
    <div class="feature-card">
      <h3>Beautiful</h3>
      <p>Stunning designs out of the box.</p>
    </div>
    <div class="feature-card">
      <h3>Powerful</h3>
      <p>Everything you need to succeed.</p>
    </div>
  </div>
</section>`,
    css: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: system-ui, sans-serif; line-height: 1.6; }
.hero { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; min-height: 100vh; padding: 2rem; }
.nav { display: flex; justify-content: space-between; align-items: center; max-width: 1200px; margin: 0 auto; }
.logo { font-size: 1.5rem; font-weight: bold; }
.nav-links { display: flex; gap: 2rem; }
.nav-links a { color: white; text-decoration: none; opacity: 0.9; }
.nav-links a:hover { opacity: 1; }
.hero-content { max-width: 800px; margin: 8rem auto; text-align: center; }
.hero-content h1 { font-size: 3.5rem; margin-bottom: 1rem; }
.hero-content p { font-size: 1.25rem; opacity: 0.9; margin-bottom: 2rem; }
.cta-buttons { display: flex; gap: 1rem; justify-content: center; }
.btn-primary { background: white; color: #667eea; padding: 1rem 2rem; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; }
.btn-secondary { background: transparent; color: white; padding: 1rem 2rem; border: 2px solid white; border-radius: 8px; font-weight: 600; cursor: pointer; }
.features { padding: 5rem 2rem; max-width: 1200px; margin: 0 auto; text-align: center; }
.features h2 { font-size: 2.5rem; margin-bottom: 3rem; }
.feature-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 2rem; }
.feature-card { padding: 2rem; background: #f8f9fa; border-radius: 12px; }
.feature-card h3 { font-size: 1.25rem; margin-bottom: 0.5rem; }`,
    js: `document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    document.querySelector(this.getAttribute('href')).scrollIntoView({
      behavior: 'smooth'
    });
  });
});`,
  },
  {
    id: "portfolio",
    name: "Portfolio",
    description: "Showcase your work",
    icon: Layout,
    html: `<main class="portfolio">
  <header class="portfolio-header">
    <h1>John Doe</h1>
    <p>Designer & Developer</p>
  </header>
  <section class="work">
    <h2>My Work</h2>
    <div class="work-grid">
      <div class="work-item">Project 1</div>
      <div class="work-item">Project 2</div>
      <div class="work-item">Project 3</div>
      <div class="work-item">Project 4</div>
    </div>
  </section>
</main>`,
    css: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: system-ui, sans-serif; background: #0a0a0a; color: white; }
.portfolio { min-height: 100vh; padding: 4rem 2rem; }
.portfolio-header { text-align: center; margin-bottom: 4rem; }
.portfolio-header h1 { font-size: 3rem; }
.portfolio-header p { opacity: 0.7; }
.work { max-width: 1200px; margin: 0 auto; }
.work h2 { margin-bottom: 2rem; }
.work-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.5rem; }
.work-item { aspect-ratio: 16/9; background: linear-gradient(45deg, #333, #444); border-radius: 12px; display: flex; align-items: center; justify-content: center; }`,
    js: ``,
  },
  {
    id: "ecommerce",
    name: "Product Page",
    description: "Sell your products",
    icon: ShoppingBag,
    html: `<main class="product-page">
  <div class="product-image">
    <img src="https://picsum.photos/600/600" alt="Product">
  </div>
  <div class="product-info">
    <h1>Premium Product</h1>
    <p class="price">$99.00</p>
    <p class="description">High-quality product with amazing features.</p>
    <button class="add-to-cart">Add to Cart</button>
  </div>
</main>`,
    css: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: system-ui, sans-serif; }
.product-page { display: grid; grid-template-columns: 1fr 1fr; min-height: 100vh; }
.product-image { background: #f5f5f5; display: flex; align-items: center; justify-content: center; }
.product-image img { max-width: 80%; border-radius: 12px; }
.product-info { padding: 4rem; display: flex; flex-direction: column; justify-content: center; }
.product-info h1 { font-size: 2.5rem; margin-bottom: 1rem; }
.price { font-size: 2rem; color: #667eea; font-weight: bold; margin-bottom: 1rem; }
.description { color: #666; margin-bottom: 2rem; }
.add-to-cart { background: #667eea; color: white; border: none; padding: 1rem 2rem; border-radius: 8px; font-size: 1rem; cursor: pointer; }`,
    js: `document.querySelector('.add-to-cart').addEventListener('click', () => {
  alert('Added to cart!');
});`,
  },
  {
    id: "blog",
    name: "Blog Post",
    description: "Share your thoughts",
    icon: FileText,
    html: `<article class="blog-post">
  <header class="post-header">
    <h1>How to Build Amazing Websites</h1>
    <div class="meta">
      <span>January 13, 2026</span>
      <span>5 min read</span>
    </div>
  </header>
  <div class="post-content">
    <p>Building websites has never been easier. With the right tools and approach, anyone can create stunning web experiences that captivate users.</p>
    <h2>Getting Started</h2>
    <p>Start by defining your goals and understanding your audience. Then, choose the right technologies and design patterns to bring your vision to life.</p>
  </div>
</article>`,
    css: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: Georgia, serif; line-height: 1.8; color: #333; }
.blog-post { max-width: 720px; margin: 0 auto; padding: 4rem 2rem; }
.post-header { margin-bottom: 3rem; text-align: center; }
.post-header h1 { font-size: 2.5rem; margin-bottom: 1rem; }
.meta { color: #888; font-size: 0.9rem; }
.meta span { margin: 0 0.5rem; }
.post-content p { margin-bottom: 1.5rem; }
.post-content h2 { font-size: 1.5rem; margin: 2rem 0 1rem; }`,
    js: ``,
  },
  {
    id: "newsletter",
    name: "Newsletter",
    description: "Collect email signups",
    icon: Mail,
    html: `<main class="newsletter-page">
  <div class="newsletter-box">
    <h1>Stay Updated</h1>
    <p>Get the latest news and updates delivered to your inbox.</p>
    <form class="newsletter-form">
      <input type="email" placeholder="Enter your email" required>
      <button type="submit">Subscribe</button>
    </form>
  </div>
</main>`,
    css: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: system-ui, sans-serif; background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); }
.newsletter-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; }
.newsletter-box { background: white; padding: 3rem; border-radius: 16px; box-shadow: 0 20px 40px rgba(0,0,0,0.1); max-width: 500px; text-align: center; }
.newsletter-box h1 { margin-bottom: 0.5rem; }
.newsletter-box p { color: #666; margin-bottom: 2rem; }
.newsletter-form { display: flex; gap: 0.5rem; }
.newsletter-form input { flex: 1; padding: 1rem; border: 2px solid #eee; border-radius: 8px; font-size: 1rem; }
.newsletter-form button { background: #667eea; color: white; border: none; padding: 1rem 2rem; border-radius: 8px; cursor: pointer; }`,
    js: `document.querySelector('.newsletter-form').addEventListener('submit', (e) => {
  e.preventDefault();
  alert('Thanks for subscribing!');
});`,
  },
  {
    id: "gallery",
    name: "Image Gallery",
    description: "Display your photos",
    icon: Image,
    html: `<main class="gallery">
  <h1>Photo Gallery</h1>
  <div class="gallery-grid">
    <img src="https://picsum.photos/400/300?1" alt="Photo 1">
    <img src="https://picsum.photos/400/300?2" alt="Photo 2">
    <img src="https://picsum.photos/400/300?3" alt="Photo 3">
    <img src="https://picsum.photos/400/300?4" alt="Photo 4">
    <img src="https://picsum.photos/400/300?5" alt="Photo 5">
    <img src="https://picsum.photos/400/300?6" alt="Photo 6">
  </div>
</main>`,
    css: `* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: system-ui, sans-serif; background: #111; color: white; }
.gallery { padding: 4rem 2rem; max-width: 1400px; margin: 0 auto; }
.gallery h1 { text-align: center; margin-bottom: 3rem; }
.gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1rem; }
.gallery-grid img { width: 100%; border-radius: 8px; transition: transform 0.3s; cursor: pointer; }
.gallery-grid img:hover { transform: scale(1.02); }`,
    js: ``,
  },
];

export function QuickBuilders({ onSelect }: QuickBuildersProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Rocket className="w-5 h-5" />
          Quick Builders
        </CardTitle>
        <CardDescription>
          Start with a pre-built template
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {QUICK_TEMPLATES.map((template) => (
            <Button
              key={template.id}
              variant="outline"
              className="h-auto flex-col gap-2 p-4"
              onClick={() => onSelect(template)}
            >
              <template.icon className="w-6 h-6" />
              <div className="text-center">
                <p className="font-medium text-sm">{template.name}</p>
                <p className="text-xs text-muted-foreground">{template.description}</p>
              </div>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
