/**
 * Beacon Tutors Online Tutorials — Automatic Gmail Confirmation + Live Google Sheets Sync
 *
 * SETUP (2 minutes):
 * 1. Open https://sheets.new while signed into the Gmail account you want emails sent from.
 * 2. Name the sheet "Beacon Tutors Registrations".
 * 3. Click Extensions -> Apps Script, delete any starter code, and paste this entire file.
 * 4. Click Save (Ctrl+S), then click Deploy -> New deployment.
 *    - Click the gear icon next to "Select type" -> choose "Web app"
 *    - Execute as: "Me (your@gmail.com)"
 *    - Who has access: "Anyone"
 *    - Click Deploy -> Authorize access -> Allow permissions
 * 5. Copy the Web app URL (ends with /exec) and paste it into VITE_GOOGLE_APPS_SCRIPT_URL
 *    in beacon-tutors/.env (and your Vercel Environment Variables).
 */

const SEND_CONFIRMATION_EMAIL = true;
const SENDER_NAME = 'Beacon Tutors Online Tutorials';
const ENQUIRY_PHONES = '07047568100, 08021002168';

const HEADERS = [
  'Timestamp',
  'First Name',
  'Middle Name',
  'Last Name',
  'Age',
  'Track / Class',
  'Package Plan',
  'Subjects',
  'Monthly Tuition',
  'School Name',
  'Active Email',
  'Student Phone',
  'Parent / Guardian Phone',
  'Passport Photo URL',
];

function ensureHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#0D1F3C');
    headerRange.setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
}

function escapeHtml_(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTuition_(monthlyFeeNgn) {
  if (typeof monthlyFeeNgn === 'number' && !isNaN(monthlyFeeNgn)) {
    return '₦' + monthlyFeeNgn.toLocaleString('en-NG') + ' / month';
  }
  return 'Available on enquiry (our team will share tailored pricing)';
}

function sendBeaconConfirmationEmail_(data) {
  if (!SEND_CONFIRMATION_EMAIL || !data.active_email) return;

  const fullName = [data.first_name, data.middle_name, data.last_name]
    .filter(Boolean)
    .join(' ');
  const subjectsText = Array.isArray(data.subjects)
    ? data.subjects.join(', ')
    : String(data.subjects || '');
  const tuitionText = formatTuition_(data.monthly_fee_ngn);

  const safeName = escapeHtml_(fullName);
  const safeClass = escapeHtml_(data.track_class);
  const safePlan = escapeHtml_(data.package_plan);
  const safeSubjects = escapeHtml_(subjectsText);
  const safeTuition = escapeHtml_(tuitionText);
  const safeSchool = escapeHtml_(data.school_name);

  const subject = 'Thank you for registering with Beacon Tutors!';

  const plainBody =
    'Thank you for registering with Beacon Tutors!\n\n' +
    'Dear ' +
    fullName +
    ' (and Parent/Guardian),\n\n' +
    'We have received your registration for Beacon Tutors Online Tutorials. Here is a summary of your enrollment:\n\n' +
    'Student Name: ' +
    fullName +
    '\nTrack / Class: ' +
    (data.track_class || '') +
    '\nPackage Plan: ' +
    (data.package_plan || '') +
    '\nSelected Subjects: ' +
    subjectsText +
    '\nMonthly Tuition: ' +
    tuitionText +
    '\nSchool: ' +
    (data.school_name || '') +
    '\n\nWhat happens next?\n' +
    'Our academic team will reach out shortly with your matched tutor assignment and live class schedule.\n\n' +
    'For urgent enquiries, call or WhatsApp: ' +
    ENQUIRY_PHONES +
    '\n\nWarm regards,\nBeacon Tutors Online Tutorials';

  const htmlBody =
    '<div style="margin:0;padding:24px 12px;background-color:#F4F8FB;font-family:Arial,Helvetica,sans-serif;color:#0D1F3C;">' +
    '<div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #DCEAF2;">' +
    '<div style="background:#0D1F3C;padding:28px 28px;border-bottom:4px solid #1CA3B8;">' +
    '<p style="margin:0;color:#E2B743;font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;">Beacon Tutors Online Tutorials</p>' +
    '<h1 style="margin:8px 0 0;color:#FFFFFF;font-size:23px;line-height:1.3;">Thank you for registering with Beacon Tutors!</h1>' +
    '</div>' +
    '<div style="padding:26px 28px;">' +
    '<p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Dear <strong>' +
    safeName +
    '</strong> (and Parent/Guardian),</p>' +
    '<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155;">We have received your registration for <strong>Beacon Tutors Online Tutorials</strong>. Here is a summary of your enrollment details:</p>' +
    '<table width="100%" cellspacing="0" cellpadding="0" style="background:#F8FBFD;border:1px solid #DCEAF2;border-radius:12px;padding:14px;margin-bottom:22px;">' +
    '<tr><td style="padding:7px 10px;font-size:13px;color:#64748B;width:38%;">Student Name</td><td style="padding:7px 10px;font-size:14px;font-weight:700;color:#0D1F3C;">' +
    safeName +
    '</td></tr>' +
    '<tr><td style="padding:7px 10px;font-size:13px;color:#64748B;">Track / Class</td><td style="padding:7px 10px;font-size:14px;font-weight:700;color:#0D1F3C;">' +
    safeClass +
    '</td></tr>' +
    '<tr><td style="padding:7px 10px;font-size:13px;color:#64748B;">Package Plan</td><td style="padding:7px 10px;font-size:14px;font-weight:700;color:#1CA3B8;">' +
    safePlan +
    '</td></tr>' +
    '<tr><td style="padding:7px 10px;font-size:13px;color:#64748B;">Selected Subjects</td><td style="padding:7px 10px;font-size:14px;font-weight:700;color:#0D1F3C;">' +
    safeSubjects +
    '</td></tr>' +
    '<tr><td style="padding:7px 10px;font-size:13px;color:#64748B;">Monthly Tuition</td><td style="padding:7px 10px;font-size:14px;font-weight:700;color:#0D1F3C;">' +
    safeTuition +
    '</td></tr>' +
    '<tr><td style="padding:7px 10px;font-size:13px;color:#64748B;">School</td><td style="padding:7px 10px;font-size:14px;font-weight:700;color:#0D1F3C;">' +
    safeSchool +
    '</td></tr>' +
    '</table>' +
    '<p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#334155;"><strong>What happens next?</strong> Our academic coordination team will reach out shortly with your matched tutor assignment and live class schedule.</p>' +
    '<div style="background:#0D1F3C;color:#FFFFFF;border-radius:10px;padding:16px 20px;">' +
    '<p style="margin:0 0 4px;font-size:12px;color:#E2B743;font-weight:700;text-transform:uppercase;">Urgent Enquiries &amp; Follow-Up</p>' +
    '<p style="margin:0;font-size:15px;font-weight:700;">Call or WhatsApp: ' +
    ENQUIRY_PHONES +
    '</p>' +
    '</div>' +
    '</div>' +
    '<div style="background:#F8FAFC;padding:14px 28px;text-align:center;font-size:12px;color:#64748B;border-top:1px solid #E2E8F0;">© ' +
    new Date().getFullYear() +
    ' Beacon Tutors Online Tutorials. All rights reserved.</div>' +
    '</div></div>';

  MailApp.sendEmail({
    to: data.active_email,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody,
    name: SENDER_NAME,
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    ensureHeaders_(sheet);

    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(rawBody);
    const timestamp = data.created_at ? new Date(data.created_at) : new Date();
    const subjectsText = Array.isArray(data.subjects)
      ? data.subjects.join(', ')
      : String(data.subjects || '');

    sheet.appendRow([
      timestamp,
      data.first_name || '',
      data.middle_name || '',
      data.last_name || '',
      data.age || '',
      data.track_class || '',
      data.package_plan || '',
      subjectsText,
      formatTuition_(data.monthly_fee_ngn),
      data.school_name || '',
      data.active_email || '',
      data.student_phone || '',
      data.guardian_phone || '',
      data.passport_url || '',
    ]);

    sendBeaconConfirmationEmail_(data);

    return ContentService.createTextOutput(
      JSON.stringify({ status: 'ok', message: 'Logged to Google Sheet and sent Gmail confirmation.' })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ status: 'error', message: err.message })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({
      status: 'ok',
      service: 'Beacon Tutors Gmail Confirmation & Google Sheets Sync',
    })
  ).setMimeType(ContentService.MimeType.JSON);
}
