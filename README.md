# Beacon Tutors — Online Tutorials Web App

Official web application for **Beacon Tutors Online Tutorials**, built with **React.js**, **Tailwind CSS**, and **Supabase**.

## Three Core Views

1. **Landing Page (`/`)**: Branded hero with interactive official Programs & Tuition flyers, Programs & Subjects grid (`JSS 1–3`, `SS 1–3`, `External Exams`), scannable Monthly Tuition & Combo Pricing Table, 3-step *How It Works* guide, and enquiry footer (`07047568100`, `08021002168`).
2. **Student Registration (`/register`)**: Mobile-friendly validated form with dynamic track-based subjects, package pricing calculation, instant passport photograph preview (JPG/PNG up to 2MB), Supabase Storage upload, PostgreSQL insert, automated confirmation email, and Success Screen.
3. **Protected Admin Dashboard (`/admin`)**: Supabase Auth email/password login, live summary cards (*Total Registrations*, *JSS Students*, *SS Students*, *External Exam Students*), search & multi-filter table, passport thumbnail preview, tutor allocation status toggle (`Pending Allocation` / `Assigned to Tutor`), delete action, and one-click **Export to Excel (`.xlsx`)** & **Export CSV**.

---

## Quick Start

```bash
cd beacon-tutors
npm install
npm run dev
```

Your live Supabase project (`rqdmrxqbwgmedrngoomu`) is already provisioned and configured in `.env`:
- `public.student_registrations` table with strict Row Level Security (public `INSERT`, authenticated admin-only `SELECT`/`UPDATE`/`DELETE`)
- Public `student-passports` Storage bucket (2MB max, JPG/PNG only)
- Deployed `send-beacon-confirmation` Edge Function

---

## 1. Creating Your Admin Login (`/admin`)

1. Open your [Supabase Dashboard → Authentication → Users](https://supabase.com/dashboard/project/rqdmrxqbwgmedrngoomu/auth/users).
2. Click **Add user → Create new user**.
3. Enter your admin **Email** and a strong **Password**, keep **Auto Confirm User** checked, and click **Create user**.
4. Visit `/admin` in the app and sign in with those credentials.

> **Security Tip:** Disable public sign-ups under **Authentication → Sign In / Providers → Email** so only administrators you manually add can access `/admin`.

---

## 2. Enabling Automatic Confirmation Emails

### Option A: Gmail via Google Apps Script + Live Google Sheets Sync (Recommended — Free, No Custom Domain Needed)
1. Open [sheets.new](https://sheets.new) while signed into the Gmail account you want Beacon Tutors emails sent from, and name it **Beacon Tutors Registrations**.
2. Click **Extensions → Apps Script**, delete any placeholder code, and paste the entire contents of [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
3. Click **Deploy → New deployment → Select type: Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - Click **Deploy**, authorize permissions, and copy the **Web app URL** (ends in `/exec`).
4. Paste the URL into `VITE_GOOGLE_APPS_SCRIPT_URL` in `.env` (and in Vercel Environment Variables).

### Option B: Resend via Supabase Edge Function (Best with a Custom Domain)
1. Create an account at [resend.com](https://resend.com), verify your domain, and create an API key.
2. Add `RESEND_API_KEY` and `RESEND_FROM_EMAIL` (e.g. `Beacon Tutors <hello@yourdomain.com>`) in [Supabase Dashboard → Edge Functions → Secrets](https://supabase.com/dashboard/project/rqdmrxqbwgmedrngoomu/functions/secrets).

### Option C: EmailJS Fallback
1. Create a template at [emailjs.com](https://www.emailjs.com/) using variables: `{{to_email}}`, `{{student_name}}`, `{{first_name}}`, `{{track_class}}`, `{{package_plan}}`, `{{subjects}}`, `{{monthly_tuition}}`, `{{school_name}}`, `{{enquiry_phones}}`.
2. Fill in `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, and `VITE_EMAILJS_PUBLIC_KEY` in `.env`.

---

## 3. Deploying to Vercel

`vercel.json` is pre-configured for SPA routing (`/`, `/register`, `/admin`).
1. Import the `beacon-tutors` folder/repo into Vercel (Framework: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
2. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (plus optional `VITE_EMAILJS_*` vars).
3. Deploy!
