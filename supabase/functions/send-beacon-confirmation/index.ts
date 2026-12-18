import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatNaira(amount: number | null | undefined): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return 'Available on enquiry (our team will share tailored pricing)';
  }
  return `₦${amount.toLocaleString('en-NG')} / month`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();
    const registrationId = typeof body?.registrationId === 'string' ? body.registrationId.trim() : '';

    if (!registrationId) {
      return new Response(JSON.stringify({ sent: false, error: 'Missing registrationId' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ sent: false, reason: 'Supabase server credentials unavailable' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify registration exists in Postgres to prevent open email relay abuse
    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: student, error: lookupError } = await adminClient
      .from('student_registrations')
      .select(
        'id, first_name, middle_name, last_name, track_class, package_plan, subjects, monthly_fee_ngn, school_name, active_email'
      )
      .eq('id', registrationId)
      .single();

    if (lookupError || !student) {
      return new Response(
        JSON.stringify({ sent: false, error: 'Registration record not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    if (!resendApiKey) {
      return new Response(
        JSON.stringify({
          sent: false,
          reason: 'RESEND_API_KEY is not configured in Supabase Edge Function Secrets.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const fullName = [student.first_name, student.middle_name, student.last_name]
      .filter(Boolean)
      .join(' ');
    const subjectsList = Array.isArray(student.subjects) ? student.subjects.join(', ') : '';
    const tuitionText = formatNaira(student.monthly_fee_ngn);
    const fromAddress = Deno.env.get('RESEND_FROM_EMAIL') || 'Beacon Tutors <onboarding@resend.dev>';
    const replyTo = Deno.env.get('BEACON_REPLY_TO_EMAIL') || undefined;

    const html = `
      <!DOCTYPE html>
      <html>
        <body style="margin:0;padding:0;background-color:#F4F8FB;font-family:Inter,Arial,sans-serif;color:#0D1F3C;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2ECF3;">
                  <tr>
                    <td style="background:#0D1F3C;padding:28px 32px;border-bottom:4px solid #1CA3B8;">
                      <p style="margin:0;color:#E2B743;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">Beacon Tutors Online Tutorials</p>
                      <h1 style="margin:8px 0 0;color:#FFFFFF;font-size:24px;line-height:1.3;">Thank you for registering with Beacon Tutors!</h1>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:28px 32px;">
                      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">
                        Dear <strong>${escapeHtml(fullName)}</strong> (and Parent/Guardian),
                      </p>
                      <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155;">
                        We have received your registration for <strong>Beacon Tutors Online Tutorials</strong>. Here is a summary of your enrollment details:
                      </p>

                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FBFD;border:1px solid #DCEAF2;border-radius:12px;padding:16px;margin-bottom:24px;">
                        <tr>
                          <td style="padding:8px 12px;font-size:13px;color:#64748B;width:40%;">Student Name</td>
                          <td style="padding:8px 12px;font-size:14px;font-weight:600;color:#0D1F3C;">${escapeHtml(fullName)}</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;font-size:13px;color:#64748B;">Track / Class</td>
                          <td style="padding:8px 12px;font-size:14px;font-weight:600;color:#0D1F3C;">${escapeHtml(student.track_class)}</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;font-size:13px;color:#64748B;">Package Plan</td>
                          <td style="padding:8px 12px;font-size:14px;font-weight:600;color:#1CA3B8;">${escapeHtml(student.package_plan)}</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;font-size:13px;color:#64748B;">Selected Subjects</td>
                          <td style="padding:8px 12px;font-size:14px;font-weight:600;color:#0D1F3C;">${escapeHtml(subjectsList)}</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;font-size:13px;color:#64748B;">Monthly Tuition</td>
                          <td style="padding:8px 12px;font-size:14px;font-weight:600;color:#0D1F3C;">${escapeHtml(tuitionText)}</td>
                        </tr>
                        <tr>
                          <td style="padding:8px 12px;font-size:13px;color:#64748B;">School</td>
                          <td style="padding:8px 12px;font-size:14px;font-weight:600;color:#0D1F3C;">${escapeHtml(student.school_name)}</td>
                        </tr>
                      </table>

                      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
                        <strong>What happens next?</strong> Our academic coordination team will review your registration and reach out shortly with your matched tutor assignment and live class schedule.
                      </p>

                      <div style="background:#0D1F3C;color:#FFFFFF;border-radius:10px;padding:16px 20px;margin-top:20px;">
                        <p style="margin:0 0 4px;font-size:13px;color:#E2B743;font-weight:600;">Need urgent assistance or have questions?</p>
                        <p style="margin:0;font-size:15px;font-weight:700;">Call or WhatsApp: 07047568100 &nbsp;|&nbsp; 08021002168</p>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td style="background:#F8FAFC;padding:16px 32px;text-align:center;font-size:12px;color:#64748B;border-top:1px solid #E2E8F0;">
                      © ${new Date().getFullYear()} Beacon Tutors Online Tutorials. All rights reserved.
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    const resendPayload: Record<string, unknown> = {
      from: fromAddress,
      to: [student.active_email],
      subject: 'Thank you for registering with Beacon Tutors!',
      html,
    };
    if (replyTo) resendPayload.reply_to = replyTo;

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(resendPayload),
    });

    const resendData = await resendRes.json();
    if (!resendRes.ok) {
      return new Response(
        JSON.stringify({ sent: false, error: resendData?.message || 'Resend API request failed' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ sent: true, provider: 'resend', emailId: resendData?.id || null }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ sent: false, error: err instanceof Error ? err.message : 'Unexpected error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
