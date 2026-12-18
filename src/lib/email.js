import { supabase } from './supabase';
import { formatNaira } from './catalog';

/**
 * Triggers the automatic "Thank you for registering with Beacon Tutors!" confirmation email.
 * Priority order:
 * 1) Google Apps Script Web App (`VITE_GOOGLE_APPS_SCRIPT_URL`) — sends directly from Gmail + logs to Google Sheets.
 * 2) Supabase Edge Function (`send-beacon-confirmation`) powered by Resend.
 * 3) EmailJS REST API (`VITE_EMAILJS_*`) fallback.
 */
export async function sendRegistrationConfirmationEmail(registration) {
  // 1. Primary: Google Apps Script (Gmail + Google Sheets Sync)
  const appsScriptUrl = import.meta.env.VITE_GOOGLE_APPS_SCRIPT_URL?.trim();
  if (appsScriptUrl) {
    try {
      await fetch(appsScriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          ...registration,
          created_at: new Date().toISOString(),
        }),
      });
      return { sent: true, provider: 'gmail-apps-script' };
    } catch (err) {
      console.warn('Google Apps Script email/sheets request failed, checking fallback:', err);
    }
  }

  // 2. Supabase Edge Function (Resend)
  if (supabase && registration?.id) {
    try {
      const { data, error } = await supabase.functions.invoke('send-beacon-confirmation', {
        body: { registrationId: registration.id },
      });
      if (!error && data?.sent) {
        return { sent: true, provider: 'resend' };
      }
    } catch (err) {
      console.warn('Resend Edge Function email attempt failed, checking fallback:', err);
    }
  }

  // 3. Fallback: EmailJS REST API
  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

  if (serviceId && templateId && publicKey) {
    try {
      const fullName = [
        registration.first_name,
        registration.middle_name,
        registration.last_name,
      ]
        .filter(Boolean)
        .join(' ');

      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: serviceId,
          template_id: templateId,
          user_id: publicKey,
          template_params: {
            to_email: registration.active_email,
            student_name: fullName,
            first_name: registration.first_name,
            track_class: registration.track_class,
            package_plan: registration.package_plan,
            subjects: Array.isArray(registration.subjects)
              ? registration.subjects.join(', ')
              : '',
            monthly_tuition:
              typeof registration.monthly_fee_ngn === 'number'
                ? `${formatNaira(registration.monthly_fee_ngn)} / month`
                : 'Available on enquiry',
            school_name: registration.school_name,
            enquiry_phones: '07047568100, 08021002168',
          },
        }),
      });

      if (response.ok) {
        return { sent: true, provider: 'emailjs' };
      }
    } catch (err) {
      console.warn('EmailJS fallback failed:', err);
    }
  }

  return {
    sent: false,
    provider: null,
    reason: 'Email provider not yet configured',
  };
}
