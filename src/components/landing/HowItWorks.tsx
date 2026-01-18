import { motion } from "framer-motion";

const steps = [
  {
    number: "01",
    title: "Describe Your Vision",
    description: "Tell our AI what you want to build in plain English. Be as detailed or vague as you like.",
  },
  {
    number: "02",
    title: "Watch AI Create",
    description: "See your idea come to life in real-time as our AI generates code, designs, and functionality.",
  },
  {
    number: "03",
    title: "Launch & Grow",
    description: "Deploy with one click. Get analytics, SEO optimization, and growth suggestions built-in.",
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.2 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export function HowItWorks() {
  return (
    <section className="py-20 px-4 bg-muted/50 border-y border-border">
      <motion.div 
        className="max-w-5xl mx-auto"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        variants={containerVariants}
      >
        <motion.div className="text-center mb-16" variants={itemVariants}>
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            How It Works
          </h2>
          <p className="text-lg text-muted-foreground">
            Three simple steps to bring your ideas to life
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8 md:gap-12">
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              variants={itemVariants}
              className="relative text-center"
            >
              {/* Connector line */}
              {index < steps.length - 1 && (
                <div className="hidden md:block absolute top-12 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-primary/50 to-transparent" />
              )}
              
              <div className="relative inline-block mb-6">
                <div className="text-6xl font-bold text-gradient">{step.number}</div>
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">{step.title}</h3>
              <p className="text-muted-foreground">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
