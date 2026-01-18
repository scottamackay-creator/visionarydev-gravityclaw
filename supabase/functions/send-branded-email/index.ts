import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type EmailType = 'welcome' | 'password_reset' | 'subscription_upgrade' | 'credits_low' | 'daily_bonus';

interface EmailRequest {
  type: EmailType;
  to: string;
  data: Record<string, string>;
}

const getEmailTemplate = (type: EmailType, data: Record<string, string>): { subject: string; html: string } => {
  const brandColor = "#8B5CF6";
  const headerStyle = `background: linear-gradient(135deg, ${brandColor} 0%, #EC4899 100%); padding: 40px 20px; text-align: center;`;
  const containerStyle = `max-width: 600px; margin: 0 auto; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);`;
  const buttonStyle = `display: inline-block; background: ${brandColor}; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0;`;
  const footerStyle = `padding: 30px 20px; text-align: center; color: #666; font-size: 14px; background: #f9fafb;`;

  const header = `
    <div style="${headerStyle}">
      <div style="width: 60px; height: 60px; background: white; border-radius: 12px; margin: 0 auto 15px; display: flex; align-items: center; justify-content: center;">
        <span style="font-size: 32px; font-weight: bold; color: ${brandColor};">V</span>
      </div>
      <h1 style="color: white; margin: 0; font-size: 28px;">VisionaryDev.Pro</h1>
    </div>
  `;

  const footer = `
    <div style="${footerStyle}">
      <p style="margin: 0 0 10px;">© ${new Date().getFullYear()} VisionaryDev.Pro. All rights reserved.</p>
      <p style="margin: 0; font-size: 12px; color: #999;">
        <a href="https://visionarydev.lovable.app/terms" style="color: #666; text-decoration: none;">Terms</a> · 
        <a href="https://visionarydev.lovable.app/privacy" style="color: #666; text-decoration: none;">Privacy</a> · 
        <a href="mailto:support@visionarydev.pro?subject=Unsubscribe" style="color: #666; text-decoration: none;">Unsubscribe</a>
      </p>
    </div>
  `;

  switch (type) {
    case 'welcome':
      return {
        subject: "Welcome to VisionaryDev.Pro! 🚀",
        html: `
          <div style="${containerStyle}">
            ${header}
            <div style="padding: 40px 30px;">
              <h2 style="color: #1a1a1a; margin: 0 0 20px;">Welcome, ${data.name || 'Creator'}! 👋</h2>
              <p style="color: #4a4a4a; line-height: 1.6; font-size: 16px;">
                You've just joined the next generation of AI-powered web development. 
                With VisionaryDev.Pro, you can build stunning websites just by describing what you want.
              </p>
              <p style="color: #4a4a4a; line-height: 1.6; font-size: 16px;">
                <strong>Here's what you can do:</strong>
              </p>
              <ul style="color: #4a4a4a; line-height: 1.8; font-size: 16px;">
                <li>🎨 Create beautiful websites with AI</li>
                <li>⚡ Launch in minutes, not weeks</li>
                <li>🔧 Edit with natural language commands</li>
                <li>📱 Mobile-ready designs automatically</li>
              </ul>
              <a href="${data.dashboardUrl || '#'}" style="${buttonStyle}">
                Start Building →
              </a>
              <p style="color: #666; font-size: 14px; margin-top: 30px;">
                You've received <strong>50 bonus credits</strong> to get started!
              </p>
            </div>
            ${footer}
          </div>
        `
      };

    case 'password_reset':
      return {
        subject: "Reset Your VisionaryDev.Pro Password",
        html: `
          <div style="${containerStyle}">
            ${header}
            <div style="padding: 40px 30px;">
              <h2 style="color: #1a1a1a; margin: 0 0 20px;">Password Reset Request</h2>
              <p style="color: #4a4a4a; line-height: 1.6; font-size: 16px;">
                We received a request to reset your password. Click the button below to create a new password.
              </p>
              <a href="${data.resetUrl || '#'}" style="${buttonStyle}">
                Reset Password
              </a>
              <p style="color: #666; font-size: 14px; margin-top: 30px;">
                This link will expire in 1 hour. If you didn't request this, you can safely ignore this email.
              </p>
              <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin-top: 20px; border-radius: 4px;">
                <p style="color: #92400e; margin: 0; font-size: 14px;">
                  <strong>Security tip:</strong> Never share your password or this link with anyone.
                </p>
              </div>
            </div>
            ${footer}
          </div>
        `
      };

    case 'subscription_upgrade':
      return {
        subject: `You're now a ${data.tier} member! 🎉`,
        html: `
          <div style="${containerStyle}">
            ${header}
            <div style="padding: 40px 30px;">
              <h2 style="color: #1a1a1a; margin: 0 0 20px;">Congratulations! 🎉</h2>
              <p style="color: #4a4a4a; line-height: 1.6; font-size: 16px;">
                You've upgraded to <strong>${data.tier}</strong>! Thank you for believing in VisionaryDev.Pro.
              </p>
              <div style="background: linear-gradient(135deg, ${brandColor}15 0%, #EC489915 100%); padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p style="color: #1a1a1a; margin: 0; font-size: 18px; font-weight: 600;">
                  Your new benefits include:
                </p>
                <ul style="color: #4a4a4a; line-height: 1.8; font-size: 16px; margin-bottom: 0;">
                  <li>✨ ${data.monthlyCredits || '5,000'} monthly credits</li>
                  <li>🚀 Priority AI processing</li>
                  <li>💬 Unlimited chat history</li>
                  <li>📦 Advanced export options</li>
                </ul>
              </div>
              <a href="${data.dashboardUrl || '#'}" style="${buttonStyle}">
                Start Creating →
              </a>
            </div>
            ${footer}
          </div>
        `
      };

    case 'credits_low':
      return {
        subject: "Your credits are running low ⚡",
        html: `
          <div style="${containerStyle}">
            ${header}
            <div style="padding: 40px 30px;">
              <h2 style="color: #1a1a1a; margin: 0 0 20px;">Credits Running Low</h2>
              <p style="color: #4a4a4a; line-height: 1.6; font-size: 16px;">
                You have <strong>${data.remainingCredits || '0'} credits</strong> remaining. 
                Top up now to keep building without interruption.
              </p>
              <div style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 4px;">
                <p style="color: #991b1b; margin: 0; font-size: 14px;">
                  Don't let your creativity stop! Get more credits to continue building.
                </p>
              </div>
              <a href="${data.pricingUrl || '#'}" style="${buttonStyle}">
                Get More Credits →
              </a>
              <p style="color: #666; font-size: 14px; margin-top: 20px;">
                💡 <strong>Tip:</strong> Upgrade to Pro for more monthly credits and priority processing.
              </p>
            </div>
            ${footer}
          </div>
        `
      };

    case 'daily_bonus':
      return {
        subject: "Your daily bonus is waiting! 🎁",
        html: `
          <div style="${containerStyle}">
            ${header}
            <div style="padding: 40px 30px;">
              <h2 style="color: #1a1a1a; margin: 0 0 20px;">Daily Bonus Available! 🎁</h2>
              <p style="color: #4a4a4a; line-height: 1.6; font-size: 16px;">
                Your daily bonus of <strong>${data.bonusAmount || '10'} credits</strong> is ready to claim!
              </p>
              <div style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); padding: 30px; border-radius: 12px; margin: 20px 0; text-align: center;">
                <p style="font-size: 48px; margin: 0;">🎁</p>
                <p style="color: #92400e; font-size: 24px; font-weight: bold; margin: 10px 0;">
                  +${data.bonusAmount || '10'} Credits
                </p>
              </div>
              <a href="${data.dashboardUrl || '#'}" style="${buttonStyle}">
                Claim Your Bonus →
              </a>
              <p style="color: #666; font-size: 14px; margin-top: 20px;">
                Log in daily to keep your streak going! 🔥
              </p>
            </div>
            ${footer}
          </div>
        `
      };

    default:
      return {
        subject: "Message from VisionaryDev.Pro",
        html: `
          <div style="${containerStyle}">
            ${header}
            <div style="padding: 40px 30px;">
              <p style="color: #4a4a4a; line-height: 1.6; font-size: 16px;">
                ${data.message || 'Thank you for using VisionaryDev.Pro!'}
              </p>
            </div>
            ${footer}
          </div>
        `
      };
  }
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, to, data }: EmailRequest = await req.json();

    if (!type || !to) {
      throw new Error("Missing required fields: type and to");
    }

    const template = getEmailTemplate(type, data || {});

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "VisionaryDev.Pro <noreply@resend.dev>",
        to: [to],
        subject: template.subject,
        html: template.html,
      }),
    });

    const result = await emailResponse.json();

    if (!emailResponse.ok) {
      throw new Error(result.message || "Failed to send email");
    }

    console.log("Branded email sent:", { type, to, response: result });

    return new Response(JSON.stringify({ success: true, ...result }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending branded email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
