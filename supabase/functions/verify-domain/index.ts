import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function checkDNSRecords(domain: string, verificationToken: string): Promise<{
  aRecordValid: boolean;
  txtRecordValid: boolean;
}> {
  try {
    // Check A record using DNS over HTTPS
    const aResponse = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${domain}&type=A`,
      { headers: { 'Accept': 'application/dns-json' } }
    );
    const aData = await aResponse.json();
    const aRecordValid = aData.Answer?.some(
      (record: any) => record.data === '185.158.133.1'
    ) ?? false;

    // Check TXT record for verification
    const txtResponse = await fetch(
      `https://cloudflare-dns.com/dns-query?name=_lovable.${domain}&type=TXT`,
      { headers: { 'Accept': 'application/dns-json' } }
    );
    const txtData = await txtResponse.json();
    const txtRecordValid = txtData.Answer?.some(
      (record: any) => record.data?.includes(verificationToken)
    ) ?? false;

    return { aRecordValid, txtRecordValid };
  } catch (error) {
    console.error('DNS check error:', error);
    return { aRecordValid: false, txtRecordValid: false };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { domainId } = await req.json();

    if (!domainId) {
      return new Response(
        JSON.stringify({ error: 'Domain ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get domain record
    const { data: domain, error: fetchError } = await supabase
      .from('project_domains')
      .select('*')
      .eq('id', domainId)
      .single();

    if (fetchError || !domain) {
      return new Response(
        JSON.stringify({ error: 'Domain not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify DNS records
    const { aRecordValid, txtRecordValid } = await checkDNSRecords(
      domain.domain,
      domain.verification_token || ''
    );

    const verified = aRecordValid && txtRecordValid;

    // Update domain record
    await supabase
      .from('project_domains')
      .update({
        verified,
        dns_configured: aRecordValid,
        ssl_status: verified ? 'provisioning' : 'pending',
        updated_at: new Date().toISOString(),
      })
      .eq('id', domainId);

    // If verified, simulate SSL provisioning (in real app, would use Let's Encrypt)
    if (verified) {
      setTimeout(async () => {
        await supabase
          .from('project_domains')
          .update({ ssl_status: 'active' })
          .eq('id', domainId);
      }, 5000);
    }

    return new Response(
      JSON.stringify({
        success: true,
        verified,
        aRecordValid,
        txtRecordValid,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Domain verification error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to verify domain' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
