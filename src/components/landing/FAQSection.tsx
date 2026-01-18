import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "Do I need coding experience?",
    answer: "Not at all! VisionaryDev.Pro is designed for everyone. Simply describe what you want in plain English, and our AI handles all the technical complexity.",
  },
  {
    question: "How fast can I build a website?",
    answer: "Most users launch their first site within 10-15 minutes. Our AI-powered chat interface and smart templates dramatically accelerate the creation process.",
  },
  {
    question: "Can I use my own domain?",
    answer: "Absolutely! Connect any custom domain with SSL included. We also provide free subdomains if you're just getting started.",
  },
  {
    question: "What happens if something breaks?",
    answer: "Our self-healing AI monitors your site 24/7 and automatically fixes common issues. You'll also have access to version history and one-click rollbacks.",
  },
  {
    question: "Is there a free plan?",
    answer: "Yes! Start free with generous limits. Upgrade anytime to unlock more features, custom domains, and priority AI processing.",
  },
];

export function FAQSection() {
  return (
    <section className="py-20 px-4 bg-background">
      <motion.div 
        className="max-w-3xl mx-auto"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
      >
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            Frequently Asked Questions
          </h2>
        </div>

        <Accordion type="single" collapsible className="space-y-4">
          {faqs.map((faq, index) => (
            <AccordionItem 
              key={index} 
              value={`item-${index}`}
              className="bg-card border border-border rounded-lg px-6 data-[state=open]:border-primary/50"
            >
              <AccordionTrigger className="text-left font-medium text-foreground hover:no-underline py-4">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground pb-4">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </motion.div>
    </section>
  );
}
