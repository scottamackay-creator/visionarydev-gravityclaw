import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface LegalRequest {
  type: 'gdpr' | 'ccpa' | 'cookies' | 'privacy' | 'terms';
  companyName?: string;
  websiteUrl?: string;
  email?: string;
}

const LEGAL_TEMPLATES: Record<string, { component: string; description: string }> = {
  cookies: {
    description: 'GDPR-compliant cookie consent banner',
    component: `<!-- Cookie Consent Banner -->
<div id="cookie-banner" class="fixed bottom-0 left-0 right-0 bg-gray-900 text-white p-4 z-50 transform translate-y-0 transition-transform duration-300">
  <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
    <div class="flex-1">
      <p class="text-sm">
        We use cookies to enhance your browsing experience, serve personalized content, and analyze our traffic. 
        By clicking "Accept All", you consent to our use of cookies.
        <a href="/privacy" class="underline hover:text-gray-300 ml-1">Learn more</a>
      </p>
    </div>
    <div class="flex gap-3">
      <button onclick="handleCookieConsent('essential')" class="px-4 py-2 text-sm border border-white/30 rounded-lg hover:bg-white/10 transition">
        Essential Only
      </button>
      <button onclick="handleCookieConsent('all')" class="px-4 py-2 text-sm bg-white text-gray-900 rounded-lg hover:bg-gray-100 transition font-medium">
        Accept All
      </button>
    </div>
  </div>
</div>

<script>
function handleCookieConsent(level) {
  localStorage.setItem('cookie-consent', level);
  localStorage.setItem('cookie-consent-date', new Date().toISOString());
  document.getElementById('cookie-banner').style.transform = 'translateY(100%)';
  
  if (level === 'all') {
    // Initialize analytics, marketing cookies, etc.
    console.log('Full cookie consent granted');
  }
}

// Check if consent already given
if (localStorage.getItem('cookie-consent')) {
  document.getElementById('cookie-banner').style.display = 'none';
}
</script>`
  },
  
  gdpr: {
    description: 'GDPR compliance notice and data request form',
    component: `<!-- GDPR Data Rights Section -->
<section class="py-16 bg-gray-50">
  <div class="max-w-4xl mx-auto px-6">
    <h2 class="text-3xl font-bold text-gray-900 mb-8">Your Data Rights (GDPR)</h2>
    
    <div class="grid gap-6 md:grid-cols-2">
      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 class="font-semibold text-lg mb-2">Right to Access</h3>
        <p class="text-gray-600 text-sm">Request a copy of all personal data we hold about you.</p>
      </div>
      
      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 class="font-semibold text-lg mb-2">Right to Rectification</h3>
        <p class="text-gray-600 text-sm">Request correction of inaccurate personal data.</p>
      </div>
      
      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 class="font-semibold text-lg mb-2">Right to Erasure</h3>
        <p class="text-gray-600 text-sm">Request deletion of your personal data ("right to be forgotten").</p>
      </div>
      
      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h3 class="font-semibold text-lg mb-2">Right to Portability</h3>
        <p class="text-gray-600 text-sm">Receive your data in a structured, machine-readable format.</p>
      </div>
    </div>
    
    <div class="mt-8 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
      <h3 class="font-semibold text-lg mb-4">Submit a Data Request</h3>
      <form class="space-y-4">
        <div class="grid gap-4 md:grid-cols-2">
          <input type="email" placeholder="Your email" required class="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          <select required class="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
            <option value="">Select request type</option>
            <option value="access">Access my data</option>
            <option value="rectify">Correct my data</option>
            <option value="delete">Delete my data</option>
            <option value="export">Export my data</option>
          </select>
        </div>
        <textarea placeholder="Additional details..." rows="3" class="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
        <button type="submit" class="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium">
          Submit Request
        </button>
      </form>
      <p class="text-xs text-gray-500 mt-4">We will respond to your request within 30 days as required by GDPR.</p>
    </div>
  </div>
</section>`
  },
  
  ccpa: {
    description: 'CCPA (California Consumer Privacy Act) compliance section',
    component: `<!-- CCPA Rights Section -->
<section class="py-16 bg-white">
  <div class="max-w-4xl mx-auto px-6">
    <h2 class="text-3xl font-bold text-gray-900 mb-4">California Privacy Rights (CCPA)</h2>
    <p class="text-gray-600 mb-8">If you are a California resident, you have additional rights regarding your personal information.</p>
    
    <div class="space-y-6">
      <div class="border-l-4 border-blue-500 pl-4">
        <h3 class="font-semibold text-lg">Right to Know</h3>
        <p class="text-gray-600 text-sm mt-1">You can request disclosure of the categories and specific pieces of personal information we've collected about you.</p>
      </div>
      
      <div class="border-l-4 border-blue-500 pl-4">
        <h3 class="font-semibold text-lg">Right to Delete</h3>
        <p class="text-gray-600 text-sm mt-1">You can request that we delete any personal information we have collected from you.</p>
      </div>
      
      <div class="border-l-4 border-blue-500 pl-4">
        <h3 class="font-semibold text-lg">Right to Opt-Out</h3>
        <p class="text-gray-600 text-sm mt-1">You can opt out of the "sale" of your personal information to third parties.</p>
      </div>
      
      <div class="border-l-4 border-blue-500 pl-4">
        <h3 class="font-semibold text-lg">Right to Non-Discrimination</h3>
        <p class="text-gray-600 text-sm mt-1">We will not discriminate against you for exercising any of your CCPA rights.</p>
      </div>
    </div>
    
    <div class="mt-8 p-6 bg-gray-50 rounded-xl">
      <p class="font-medium mb-4">Do Not Sell My Personal Information</p>
      <button class="px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition font-medium">
        Opt Out of Sale
      </button>
      <p class="text-xs text-gray-500 mt-3">To make a verifiable request, please contact us at privacy@visionarydev.pro</p>
    </div>
  </div>
</section>`
  },
  
  privacy: {
    description: 'Privacy Policy page template',
    component: `<!-- Privacy Policy Page -->
<article class="py-16">
  <div class="max-w-3xl mx-auto px-6 prose prose-gray">
    <h1 class="text-4xl font-bold mb-2">Privacy Policy</h1>
    <p class="text-gray-500 mb-8">Last updated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">1. Information We Collect</h2>
      <p>We collect information you provide directly, including:</p>
      <ul class="list-disc pl-6 space-y-2">
        <li>Contact information (name, email, phone number)</li>
        <li>Account credentials</li>
        <li>Payment information</li>
        <li>Communications you send to us</li>
      </ul>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">2. How We Use Your Information</h2>
      <p>We use collected information to:</p>
      <ul class="list-disc pl-6 space-y-2">
        <li>Provide and improve our services</li>
        <li>Process transactions</li>
        <li>Send important updates and marketing communications</li>
        <li>Comply with legal obligations</li>
      </ul>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">3. Information Sharing</h2>
      <p>We do not sell your personal information. We may share data with:</p>
      <ul class="list-disc pl-6 space-y-2">
        <li>Service providers who assist our operations</li>
        <li>Legal authorities when required by law</li>
        <li>Business partners with your consent</li>
      </ul>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">4. Data Security</h2>
      <p>We implement industry-standard security measures including encryption, access controls, and regular security audits to protect your information.</p>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">5. Your Rights</h2>
      <p>Depending on your location, you may have rights to access, correct, delete, or port your data. Contact us to exercise these rights.</p>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">6. Contact Us</h2>
      <p>For privacy-related inquiries:</p>
      <p class="mt-2">Email: <a href="mailto:privacy@visionarydev.pro" class="text-blue-600 hover:underline">privacy@visionarydev.pro</a></p>
    </section>
  </div>
</article>`
  },
  
  terms: {
    description: 'Terms of Service page template',
    component: `<!-- Terms of Service Page -->
<article class="py-16">
  <div class="max-w-3xl mx-auto px-6 prose prose-gray">
    <h1 class="text-4xl font-bold mb-2">Terms of Service</h1>
    <p class="text-gray-500 mb-8">Last updated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
      <p>By accessing or using our services, you agree to be bound by these Terms of Service and all applicable laws and regulations.</p>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">2. Use License</h2>
      <p>Permission is granted to temporarily access our services for personal, non-commercial use. This license does not include:</p>
      <ul class="list-disc pl-6 space-y-2">
        <li>Modifying or copying materials</li>
        <li>Using materials for commercial purposes</li>
        <li>Attempting to reverse engineer any software</li>
        <li>Removing any copyright or proprietary notations</li>
      </ul>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">3. User Accounts</h2>
      <p>You are responsible for maintaining the confidentiality of your account and password. You agree to accept responsibility for all activities that occur under your account.</p>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">4. Prohibited Activities</h2>
      <p>You agree not to:</p>
      <ul class="list-disc pl-6 space-y-2">
        <li>Use the service for unlawful purposes</li>
        <li>Harass, abuse, or harm others</li>
        <li>Interfere with the service's operation</li>
        <li>Upload malicious code or content</li>
      </ul>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">5. Limitation of Liability</h2>
      <p>In no event shall we be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the service.</p>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">6. Changes to Terms</h2>
      <p>We reserve the right to modify these terms at any time. Continued use of the service after changes constitutes acceptance of the new terms.</p>
    </section>
    
    <section class="mb-8">
      <h2 class="text-2xl font-semibold mb-4">7. Contact</h2>
      <p>Questions about these terms? Contact us at <a href="mailto:legal@visionarydev.pro" class="text-blue-600 hover:underline">legal@visionarydev.pro</a></p>
    </section>
  </div>
</article>`
  }
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, companyName, websiteUrl, email } = await req.json() as LegalRequest;

    if (!type || !LEGAL_TEMPLATES[type]) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid legal type. Must be one of: gdpr, ccpa, cookies, privacy, terms',
          availableTypes: Object.keys(LEGAL_TEMPLATES)
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const template = LEGAL_TEMPLATES[type];
    
    // Replace placeholders with actual values
    let component = template.component;
    if (companyName) {
      component = component.replace(/\[COMPANY_NAME\]/g, companyName);
    }
    if (websiteUrl) {
      component = component.replace(/example\.com/g, websiteUrl);
    }
    if (email) {
      component = component.replace(/privacy@example\.com/g, email);
      component = component.replace(/legal@example\.com/g, email);
    }

    return new Response(
      JSON.stringify({
        success: true,
        type,
        description: template.description,
        html: component,
        customizable: ['companyName', 'websiteUrl', 'email'],
        disclaimer: 'This is a template and should be reviewed by legal counsel before use.'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Legal generator error:', errorMessage);
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
