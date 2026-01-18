import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShowcaseCard } from "@/components/showcase/ShowcaseCard";
import { useShowcase, ShowcaseProject } from "@/hooks/useShowcase";
import { motion } from "framer-motion";
import { ArrowRight, Trophy, Sparkles } from "lucide-react";

const fadeUpVariant = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } }
};

export const CommunityShowcase = () => {
  const { fetchShowcases, showcases, loading } = useShowcase();
  const [eliteShowcases, setEliteShowcases] = useState<ShowcaseProject[]>([]);
  const [otherShowcases, setOtherShowcases] = useState<ShowcaseProject[]>([]);

  useEffect(() => {
    fetchShowcases({ limit: 9 });
  }, []);

  useEffect(() => {
    // Split into elite (featured carousel) and others
    const elite = showcases.filter(s => s.tier === 'elite' || s.is_featured).slice(0, 3);
    const others = showcases.filter(s => !elite.includes(s)).slice(0, 6);
    setEliteShowcases(elite);
    setOtherShowcases(others);
  }, [showcases]);

  // Don't render if no showcases
  if (!loading && showcases.length === 0) {
    return null;
  }

  return (
    <section className="py-20 px-4 bg-muted/30 border-y border-border">
      <motion.div
        className="max-w-6xl mx-auto"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={staggerContainer}
      >
        {/* Header */}
        <motion.div className="text-center mb-12" variants={fadeUpVariant}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-4">
            <Trophy className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">Community Showcase</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            Built by Our Community
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Explore amazing projects created by builders like you. Get inspired and start creating your own masterpiece.
          </p>
        </motion.div>

        {/* Loading state */}
        {loading && (
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-video bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        )}

        {/* Elite Showcases - Featured Row */}
        {eliteShowcases.length > 0 && (
          <motion.div variants={fadeUpVariant} className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-yellow-500" />
              <h3 className="text-lg font-semibold text-foreground">Elite Projects</h3>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {eliteShowcases.map((showcase) => (
                <ShowcaseCard key={showcase.id} showcase={showcase} variant="featured" />
              ))}
            </div>
          </motion.div>
        )}

        {/* Other Showcases Grid */}
        {otherShowcases.length > 0 && (
          <motion.div variants={fadeUpVariant}>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {otherShowcases.map((showcase) => (
                <ShowcaseCard key={showcase.id} showcase={showcase} variant="compact" />
              ))}
            </div>
          </motion.div>
        )}

        {/* CTA */}
        <motion.div variants={fadeUpVariant} className="text-center mt-12">
          <Link to="/showcase">
            <Button size="lg" variant="outline" className="gap-2">
              View All Projects
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </motion.div>
      </motion.div>
    </section>
  );
};
