import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const Terms = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">V</span>
            </div>
            <span className="font-bold text-lg text-foreground">VisionaryDev.Pro</span>
          </Link>
          
          <Button variant="ghost" asChild>
            <Link to="/" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back
            </Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-4xl font-bold text-foreground mb-8">Terms of Service</h1>
        
        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-6">
          <p className="text-muted-foreground">
            Last updated: {new Date().toLocaleDateString()}
          </p>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground">
              By accessing and using VisionaryDev.Pro ("the Service"), you accept and agree to be bound by the terms
              and provision of this agreement. If you do not agree to abide by the above, please do not use this service.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">2. Use License</h2>
            <p className="text-muted-foreground">
              Permission is granted to temporarily use VisionaryDev.Pro for personal and commercial purposes,
              subject to the following restrictions:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>You must not use the service for any illegal purpose</li>
              <li>You must not attempt to reverse engineer or exploit the platform</li>
              <li>You must not use automated systems to abuse the service</li>
              <li>You must not redistribute generated content that infringes on others' copyrights</li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">3. User Accounts</h2>
            <p className="text-muted-foreground">
              When you create an account with us, you must provide accurate and complete information.
              You are responsible for safeguarding your password and for all activities under your account.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">4. Credits and Payments</h2>
            <p className="text-muted-foreground">
              Credits are consumed when using AI features. Unused credits may expire according to your plan terms.
              Subscription fees are billed in advance and are non-refundable except as required by law.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">5. Content Ownership</h2>
            <p className="text-muted-foreground">
              You retain ownership of content you create using VisionaryDev.Pro. However, you grant us a license
              to host and display your content as necessary to provide the service. We do not claim ownership
              of your generated websites or code.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">5.1 AI-Generated and Design Inspiration Content</h2>
            <p className="text-muted-foreground">
              When using our AI generation or design inspiration ("cloning") features:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>External websites are automatically transformed to achieve a minimum of 25% originality for legal compliance</li>
              <li>You may only use full-fidelity reproduction on sites you own or have documented written permission to reproduce</li>
              <li>AI-generated content should be reviewed before commercial use to ensure accuracy and appropriateness</li>
              <li>We do not guarantee legal compliance in all jurisdictions - consult legal counsel for commercial deployments</li>
              <li>You are responsible for ensuring your use of design inspiration features does not infringe on third-party intellectual property rights</li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">6. Prohibited Uses</h2>
            <p className="text-muted-foreground">
              You may not use VisionaryDev.Pro to:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>Create content that is illegal, harmful, or offensive</li>
              <li>Impersonate others or misrepresent your affiliation</li>
              <li>Distribute malware or engage in phishing</li>
              <li>Violate intellectual property rights</li>
              <li>Overwhelm or disrupt our infrastructure</li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">7. Limitation of Liability</h2>
            <p className="text-muted-foreground">
              VisionaryDev.Pro shall not be liable for any indirect, incidental, special, consequential, or punitive
              damages resulting from your use of or inability to use the service.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">8. Changes to Terms</h2>
            <p className="text-muted-foreground">
              We reserve the right to modify these terms at any time. We will notify users of significant changes
              via email or through the service.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground">9. Contact</h2>
            <p className="text-muted-foreground">
              If you have any questions about these Terms, please contact us through the platform.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
};

export default Terms;
