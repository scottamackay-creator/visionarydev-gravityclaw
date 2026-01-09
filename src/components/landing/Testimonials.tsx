import { Star, Quote } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";

const testimonials = [
  {
    id: 1,
    name: "Sarah Chen",
    role: "Indie Developer",
    avatar: "",
    content: "VisionaryDev has completely transformed how I build projects. What used to take me weeks now takes hours. The AI assistant is incredibly intuitive.",
    rating: 5,
  },
  {
    id: 2,
    name: "Marcus Johnson",
    role: "Startup Founder",
    avatar: "",
    content: "We launched our MVP in just 2 days using VisionaryDev. The templates are production-ready and the customization options are endless.",
    rating: 5,
  },
  {
    id: 3,
    name: "Emily Rodriguez",
    role: "Freelance Designer",
    avatar: "",
    content: "The visual editor is a game-changer. I can prototype ideas instantly and hand off clean code to my clients. Absolutely worth every penny.",
    rating: 5,
  },
  {
    id: 4,
    name: "David Kim",
    role: "Product Manager",
    avatar: "",
    content: "Our team's productivity increased 3x after switching to VisionaryDev. The collaboration features are seamless and the learning curve is minimal.",
    rating: 5,
  },
  {
    id: 5,
    name: "Lisa Thompson",
    role: "Agency Owner",
    avatar: "",
    content: "I've tried dozens of no-code tools. VisionaryDev is the only one that doesn't feel limiting. It grows with your ambitions.",
    rating: 5,
  },
  {
    id: 6,
    name: "Alex Petrov",
    role: "Tech Lead",
    avatar: "",
    content: "The AI-powered suggestions are surprisingly accurate. It understands context and generates exactly what I need. Truly impressive technology.",
    rating: 5,
  },
];

export const Testimonials = () => {
  return (
    <section className="py-24 bg-muted/30 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0">
        <div className="absolute top-1/3 left-0 w-80 h-80 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-0 w-80 h-80 bg-secondary/5 rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Loved by <span className="text-gradient">Creators</span> Worldwide
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Join thousands of developers, designers, and entrepreneurs building amazing things.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <Card
              key={testimonial.id}
              className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/30 transition-all duration-300 group"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardContent className="p-6">
                {/* Quote icon */}
                <Quote className="w-8 h-8 text-primary/20 mb-4" />

                {/* Rating */}
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: testimonial.rating }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 fill-secondary text-secondary"
                    />
                  ))}
                </div>

                {/* Content */}
                <p className="text-foreground/80 mb-6 leading-relaxed">
                  "{testimonial.content}"
                </p>

                {/* Author */}
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 border-2 border-primary/20">
                    <AvatarImage src={testimonial.avatar} />
                    <AvatarFallback className="bg-gradient-to-br from-primary to-secondary text-primary-foreground text-sm">
                      {testimonial.name.split(" ").map((n) => n[0]).join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-foreground text-sm">
                      {testimonial.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {testimonial.role}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Stats */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: "10,000+", label: "Active Users" },
            { value: "50,000+", label: "Projects Created" },
            { value: "99.9%", label: "Uptime" },
            { value: "4.9/5", label: "User Rating" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-3xl md:text-4xl font-bold text-gradient mb-2">
                {stat.value}
              </p>
              <p className="text-muted-foreground text-sm">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
