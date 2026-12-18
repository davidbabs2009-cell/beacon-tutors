import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { sendRegistrationConfirmationEmail } from '../lib/email';
import {
  ENQUIRY_PHONES,
  PACKAGE_PLANS,
  TRACK_OPTIONS,
  formatNaira,
  getMonthlyFeeNgn,
  getSubjectsForTrack,
  isExternalExamTrack,
  isStudentPhoneRequired,
} from '../lib/catalog';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png'];

const AGE_OPTIONS = Array.from({ length: 28 }, (_, i) => i + 8); // Ages 8 to 35

const INITIAL_FORM = {
  firstName: '',
  middleName: '',
  lastName: '',
  age: '',
  trackClass: '',
  packagePlan: '',
  subjects: [],
  schoolName: '',
  activeEmail: '',
  studentPhone: '',
  guardianPhone: '',
};

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidPhone(phone) {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState(INITIAL_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitStep, setSubmitStep] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [emailStatus, setEmailStatus] = useState(null);
  const fileInputRef = useRef(null);

  // Pre-fill track & package plan if user navigated from Landing Page pricing/program cards
  useEffect(() => {
    const queryTrack = searchParams.get('track');
    const queryPlan = searchParams.get('plan');

    if (!queryTrack && !queryPlan) return;

    const validTrack = TRACK_OPTIONS.some((t) => t.value === queryTrack) ? queryTrack : '';
    const validPlan = PACKAGE_PLANS.some((p) => p.value === queryPlan) ? queryPlan : '';

    setForm((prev) => {
      const nextTrack = validTrack || prev.trackClass;
      let nextPlan = validPlan || prev.packagePlan;
      if (nextTrack && isExternalExamTrack(nextTrack)) {
        nextPlan = 'External Exam Package';
      } else if (nextTrack && nextPlan === 'External Exam Package') {
        nextPlan = '1 Subject';
      }
      return {
        ...prev,
        trackClass: nextTrack,
        packagePlan: nextPlan,
      };
    });
  }, [searchParams]);

  // Revoke object URL on unmount or photo change
  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const availableSubjects = useMemo(
    () => getSubjectsForTrack(form.trackClass),
    [form.trackClass]
  );

  const externalTrack = isExternalExamTrack(form.trackClass);
  const studentPhoneMandatory = isStudentPhoneRequired(form.trackClass);

  const allowedPackages = useMemo(() => {
    if (!form.trackClass) return PACKAGE_PLANS;
    if (externalTrack) {
      return PACKAGE_PLANS.filter((p) => p.forExternal);
    }
    return PACKAGE_PLANS.filter((p) => !p.forExternal);
  }, [form.trackClass, externalTrack]);

  const selectedPlanMeta = useMemo(
    () => PACKAGE_PLANS.find((p) => p.value === form.packagePlan) || null,
    [form.packagePlan]
  );

  const estimatedFee = useMemo(
    () => getMonthlyFeeNgn(form.trackClass, form.packagePlan),
    [form.trackClass, form.packagePlan]
  );

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleFieldChange = (field, value) => {
    setSubmitError('');
    clearFieldError(field);

    if (field === 'trackClass') {
      const nextSubjectsList = getSubjectsForTrack(value);
      const nextIsExternal = isExternalExamTrack(value);

      setForm((prev) => {
        let nextPlan = prev.packagePlan;
        if (nextIsExternal) {
          nextPlan = 'External Exam Package';
        } else if (prev.packagePlan === 'External Exam Package') {
          nextPlan = '';
        }

        // Keep only subjects that still exist in the newly selected track
        const retainedSubjects = prev.subjects.filter((s) =>
          nextSubjectsList.includes(s)
        );

        return {
          ...prev,
          trackClass: value,
          packagePlan: nextPlan,
          subjects: retainedSubjects,
        };
      });
      clearFieldError('packagePlan');
      clearFieldError('subjects');
      clearFieldError('studentPhone');
      return;
    }

    if (field === 'packagePlan') {
      const planMeta = PACKAGE_PLANS.find((p) => p.value === value);
      setForm((prev) => {
        let nextSubjects = prev.subjects;
        if (planMeta?.requiredCount && nextSubjects.length > planMeta.requiredCount) {
          nextSubjects = nextSubjects.slice(0, planMeta.requiredCount);
        }
        return {
          ...prev,
          packagePlan: value,
          subjects: nextSubjects,
        };
      });
      clearFieldError('subjects');
      return;
    }

    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubjectToggle = (subject) => {
    clearFieldError('subjects');
    setForm((prev) => {
      const exists = prev.subjects.includes(subject);
      if (exists) {
        return {
          ...prev,
          subjects: prev.subjects.filter((item) => item !== subject),
        };
      }

      // If plan has a specific required count (e.g., 1 Subject), enforce gracefully
      const maxAllowed = selectedPlanMeta?.requiredCount || null;
      if (maxAllowed === 1) {
        return { ...prev, subjects: [subject] };
      }
      if (maxAllowed && prev.subjects.length >= maxAllowed) {
        return prev;
      }

      return { ...prev, subjects: [...prev.subjects, subject] };
    });
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    clearFieldError('photo');
    setSubmitError('');

    if (!file) return;

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        photo: 'Please upload a JPG or PNG image file only.',
      }));
      event.target.value = '';
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setErrors((prev) => ({
        ...prev,
        photo: 'Passport photo must be 2MB or smaller. Please compress or choose a smaller photo.',
      }));
      event.target.value = '';
      return;
    }

    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleRemovePhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(null);
    setPhotoPreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!form.firstName.trim()) nextErrors.firstName = 'First name is required.';
    if (!form.lastName.trim()) nextErrors.lastName = 'Last name is required.';

    const parsedAge = Number(form.age);
    if (!form.age || Number.isNaN(parsedAge) || parsedAge < 5 || parsedAge > 45) {
      nextErrors.age = 'Please select or enter a valid student age.';
    }

    if (!form.trackClass) nextErrors.trackClass = 'Please select a Track / Class.';
    if (!form.packagePlan) nextErrors.packagePlan = 'Please select a Package Plan.';

    if (form.subjects.length === 0) {
      nextErrors.subjects = 'Please select at least one subject.';
    } else if (
      selectedPlanMeta?.requiredCount &&
      form.subjects.length !== selectedPlanMeta.requiredCount
    ) {
      nextErrors.subjects = `Your selected "${selectedPlanMeta.label}" plan requires exactly ${selectedPlanMeta.requiredCount} ${
        selectedPlanMeta.requiredCount === 1 ? 'subject' : 'subjects'
      } (${form.subjects.length} selected).`;
    }

    if (!form.schoolName.trim()) nextErrors.schoolName = 'School name is required.';

    if (!form.activeEmail.trim()) {
      nextErrors.activeEmail = 'Active email address is required.';
    } else if (!isValidEmail(form.activeEmail)) {
      nextErrors.activeEmail = 'Please enter a valid email address.';
    }

    if (studentPhoneMandatory) {
      if (!form.studentPhone.trim()) {
        nextErrors.studentPhone =
          'Student phone number is required for Senior Secondary and External Exam tracks.';
      } else if (!isValidPhone(form.studentPhone)) {
        nextErrors.studentPhone = 'Please enter a valid student phone number (10–15 digits).';
      }
    } else if (form.studentPhone.trim() && !isValidPhone(form.studentPhone)) {
      nextErrors.studentPhone = 'Please enter a valid phone number (10–15 digits).';
    }

    if (!form.guardianPhone.trim()) {
      nextErrors.guardianPhone = 'Parent / Guardian phone number is required.';
    } else if (!isValidPhone(form.guardianPhone)) {
      nextErrors.guardianPhone =
        'Please enter a valid Parent / Guardian phone number (10–15 digits).';
    }

    if (!photoFile) {
      nextErrors.photo = 'Please upload a passport photograph (JPG or PNG, max 2MB).';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    if (!validateForm()) {
      const firstErrorEl = document.querySelector('[data-field-error="true"]');
      if (firstErrorEl) {
        firstErrorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setSubmitError(
        'Database connection is not configured yet. Please check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.'
      );
      return;
    }

    setSubmitting(true);
    try {
      // 1. Upload Passport Photo to Supabase Storage
      setSubmitStep('Uploading passport photograph...');
      const extension = photoFile.type === 'image/png' ? 'png' : 'jpg';
      const registrationId = crypto.randomUUID();
      const passportPath = `passports/${registrationId}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from('student-passports')
        .upload(passportPath, photoFile, {
          contentType: photoFile.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(`Photo upload failed: ${uploadError.message}`);
      }

      const { data: publicUrlData } = supabase.storage
        .from('student-passports')
        .getPublicUrl(passportPath);

      const passportUrl = publicUrlData?.publicUrl;
      if (!passportUrl) {
        throw new Error('Could not generate passport photograph URL.');
      }

      // 2. Save Student Registration to Postgres (no .select() so anon RLS stays strictly write-only)
      setSubmitStep('Saving student registration...');
      const record = {
        id: registrationId,
        first_name: form.firstName.trim(),
        middle_name: form.middleName.trim() || null,
        last_name: form.lastName.trim(),
        age: Number(form.age),
        track_class: form.trackClass,
        package_plan: form.packagePlan,
        subjects: form.subjects,
        monthly_fee_ngn: estimatedFee,
        school_name: form.schoolName.trim(),
        active_email: form.activeEmail.trim().toLowerCase(),
        student_phone: form.studentPhone.trim() || null,
        guardian_phone: form.guardianPhone.trim(),
        passport_url: passportUrl,
        passport_path: passportPath,
        allocation_status: 'Pending Allocation',
      };

      const { error: insertError } = await supabase
        .from('student_registrations')
        .insert(record);

      if (insertError) {
        throw new Error(`Could not save registration: ${insertError.message}`);
      }

      // 3. Trigger automated confirmation email (Resend Edge Function -> EmailJS fallback)
      setSubmitStep('Sending confirmation email...');
      const emailResult = await sendRegistrationConfirmationEmail(record);

      setEmailStatus(emailResult);
      setSubmittedRecord(record);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Registration error:', err);
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while submitting your registration. Please try again.'
      );
    } finally {
      setSubmitting(false);
      setSubmitStep('');
    }
  };

  const handleResetForNewStudent = () => {
    handleRemovePhoto();
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitError('');
    setSubmittedRecord(null);
    setEmailStatus(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // SUCCESS SCREEN
  if (submittedRecord) {
    const fullName = [
      submittedRecord.first_name,
      submittedRecord.middle_name,
      submittedRecord.last_name,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div className="min-h-screen flex flex-col bg-[#F4F8FB] text-[#0D1F3C]">
        <Navbar />
        <main className="flex-1 px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-[#0D1F3C]/10">
              {/* Top Navy Banner */}
              <div className="border-b-4 border-[#1CA3B8] bg-[#0D1F3C] px-6 py-8 text-center text-white sm:px-10">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#1CA3B8]/20 ring-4 ring-[#1CA3B8]/30">
                  <CheckCircle2 className="h-9 w-9 text-[#5EEAD4]" />
                </div>
                <p className="mt-4 text-xs font-bold tracking-widest text-[#E2B743] uppercase">
                  Registration Confirmed
                </p>
                <h1 className="mt-2 font-heading text-2xl font-black sm:text-3xl">
                  Thank you for registering with Beacon Tutors!
                </h1>
                <p className="mt-2 text-sm text-slate-300">
                  Your enrollment has been received. Our academic team will reach out shortly with
                  your tutor assignment and live class schedule.
                </p>
              </div>

              <div className="p-6 sm:p-10">
                {/* Email Notification Badge */}
                <div
                  className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${
                    emailStatus?.sent
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-sky-200 bg-sky-50 text-[#0D1F3C]'
                  }`}
                >
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#1CA3B8]" />
                  <div>
                    <p className="font-semibold">
                      {emailStatus?.sent
                        ? `Confirmation email sent to ${submittedRecord.active_email}`
                        : `Registration saved for ${submittedRecord.active_email}`}
                    </p>
                    <p className="mt-0.5 text-xs opacity-80">
                      {emailStatus?.sent
                        ? 'Please check your inbox (and spam folder) for your full registration summary.'
                        : 'Our team has your details on file and will contact you shortly via email and phone.'}
                    </p>
                  </div>
                </div>

                {/* Student Summary Card */}
                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                  <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    <img
                      src={submittedRecord.passport_url}
                      alt={fullName}
                      className="h-20 w-20 rounded-2xl border-2 border-white object-cover shadow-md"
                    />
                    <div>
                      <p className="text-xs font-bold tracking-wider text-[#1CA3B8] uppercase">
                        Enrolled Student
                      </p>
                      <h2 className="font-heading text-xl font-extrabold text-[#0D1F3C]">
                        {fullName}
                      </h2>
                      <p className="text-sm text-slate-600">{submittedRecord.school_name}</p>
                    </div>
                  </div>

                  <dl className="mt-5 grid gap-3 border-t border-slate-200 pt-5 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-semibold text-slate-500 uppercase">
                        Track / Class
                      </dt>
                      <dd className="mt-0.5 font-bold text-[#0D1F3C]">
                        {submittedRecord.track_class}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500 uppercase">
                        Package Plan
                      </dt>
                      <dd className="mt-0.5 font-bold text-[#1CA3B8]">
                        {submittedRecord.package_plan}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-semibold text-slate-500 uppercase">
                        Selected Subjects
                      </dt>
                      <dd className="mt-1.5 flex flex-wrap gap-1.5">
                        {submittedRecord.subjects.map((subj) => (
                          <span
                            key={subj}
                            className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#0D1F3C] ring-1 ring-slate-200"
                          >
                            {subj}
                          </span>
                        ))}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500 uppercase">
                        Monthly Tuition
                      </dt>
                      <dd className="mt-0.5 font-heading font-extrabold text-[#0D1F3C]">
                        {typeof submittedRecord.monthly_fee_ngn === 'number'
                          ? `${formatNaira(submittedRecord.monthly_fee_ngn)} / month`
                          : 'Available on enquiry'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500 uppercase">
                        Guardian Phone
                      </dt>
                      <dd className="mt-0.5 font-semibold text-[#0D1F3C]">
                        {submittedRecord.guardian_phone}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Urgent Follow-up Enquiry Numbers */}
                <div className="mt-6 rounded-2xl bg-[#0D1F3C] p-5 text-white">
                  <p className="text-xs font-bold tracking-wider text-[#E2B743] uppercase">
                    Urgent Follow-Up &amp; Enquiries
                  </p>
                  <p className="mt-1 text-sm text-slate-300">
                    Need immediate assistance with tutor allocation or External Exam pricing? Call
                    or message us directly:
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {ENQUIRY_PHONES.map((phone) => (
                      <div
                        key={phone.display}
                        className="flex items-center justify-between rounded-xl bg-white/10 px-4 py-3"
                      >
                        <a
                          href={`tel:${phone.tel}`}
                          className="flex items-center gap-2 font-heading text-sm font-bold text-white hover:text-[#E2B743]"
                        >
                          <Phone className="h-4 w-4 text-[#1CA3B8]" />
                          {phone.display}
                        </a>
                        <a
                          href={`https://wa.me/${phone.wa}?text=${encodeURIComponent(
                            `Hello Beacon Tutors, I just registered ${fullName} (${submittedRecord.track_class}) and would like to follow up.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1CA3B8] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#E2B743] hover:text-[#0D1F3C]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleResetForNewStudent}
                    className="flex-1 rounded-xl border-2 border-[#0D1F3C]/15 bg-white px-5 py-3 text-sm font-bold text-[#0D1F3C] transition-colors hover:border-[#1CA3B8] hover:text-[#1CA3B8]"
                  >
                    Register Another Student
                  </button>
                  <Link
                    to="/"
                    className="flex-1 inline-flex items-center justify-center rounded-xl bg-[#0D1F3C] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1CA3B8]"
                  >
                    Back to Home
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // REGISTRATION FORM VIEW
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FB] text-[#0D1F3C]">
      <Navbar />

      <main className="flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          {/* Header */}
          <div className="mb-8">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-[#0D1F3C]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
            <h1 className="mt-3 font-heading text-3xl font-black tracking-tight text-[#0D1F3C] sm:text-4xl">
              Student Registration
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
              Complete the form below to enroll your child in Beacon Tutors Online Tutorials.
              Fields marked with <span className="font-bold text-rose-600">*</span> are required.
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">Could not submit registration</p>
                <p className="mt-0.5 text-rose-800">{submitError}</p>
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-[#0D1F3C]/5"
          >
            {/* Top accent bar */}
            <div className="h-2 w-full bg-gradient-to-r from-[#0D1F3C] via-[#1CA3B8] to-[#E2B743]" />

            <div className="space-y-8 p-6 sm:p-10">
              {/* SECTION 1: STUDENT DETAILS */}
              <div>
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0D1F3C] font-heading text-xs font-extrabold text-[#E2B743]">
                    1
                  </span>
                  <h2 className="font-heading text-lg font-extrabold text-[#0D1F3C]">
                    Student Information
                  </h2>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-3">
                  {/* First Name */}
                  <div data-field-error={Boolean(errors.firstName)}>
                    <label
                      htmlFor="firstName"
                      className="block text-sm font-semibold text-[#0D1F3C]"
                    >
                      First Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      autoComplete="given-name"
                      value={form.firstName}
                      onChange={(e) => handleFieldChange('firstName', e.target.value)}
                      placeholder="e.g. Chinedu"
                      className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0D1F3C] placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                        errors.firstName
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:border-[#1CA3B8] focus:ring-[#1CA3B8]/20'
                      }`}
                    />
                    {errors.firstName && (
                      <p className="mt-1 text-xs font-medium text-rose-600">{errors.firstName}</p>
                    )}
                  </div>

                  {/* Middle Name */}
                  <div>
                    <label
                      htmlFor="middleName"
                      className="block text-sm font-semibold text-[#0D1F3C]"
                    >
                      Middle Name <span className="text-xs font-normal text-slate-400">(Optional)</span>
                    </label>
                    <input
                      id="middleName"
                      type="text"
                      autoComplete="additional-name"
                      value={form.middleName}
                      onChange={(e) => handleFieldChange('middleName', e.target.value)}
                      placeholder="e.g. David"
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-[#0D1F3C] placeholder:text-slate-400 focus:border-[#1CA3B8] focus:ring-2 focus:ring-[#1CA3B8]/20 focus:outline-none"
                    />
                  </div>

                  {/* Last Name */}
                  <div data-field-error={Boolean(errors.lastName)}>
                    <label
                      htmlFor="lastName"
                      className="block text-sm font-semibold text-[#0D1F3C]"
                    >
                      Last Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      autoComplete="family-name"
                      value={form.lastName}
                      onChange={(e) => handleFieldChange('lastName', e.target.value)}
                      placeholder="e.g. Okafor"
                      className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0D1F3C] placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                        errors.lastName
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:border-[#1CA3B8] focus:ring-[#1CA3B8]/20'
                      }`}
                    />
                    {errors.lastName && (
                      <p className="mt-1 text-xs font-medium text-rose-600">{errors.lastName}</p>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-3">
                  {/* Age */}
                  <div data-field-error={Boolean(errors.age)}>
                    <label
                      htmlFor="age"
                      className="block text-sm font-semibold text-[#0D1F3C]"
                    >
                      Age <span className="text-rose-600">*</span>
                    </label>
                    <select
                      id="age"
                      value={form.age}
                      onChange={(e) => handleFieldChange('age', e.target.value)}
                      className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0D1F3C] focus:ring-2 focus:outline-none ${
                        errors.age
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:border-[#1CA3B8] focus:ring-[#1CA3B8]/20'
                      }`}
                    >
                      <option value="">Select age</option>
                      {AGE_OPTIONS.map((age) => (
                        <option key={age} value={age}>
                          {age} years
                        </option>
                      ))}
                    </select>
                    {errors.age && (
                      <p className="mt-1 text-xs font-medium text-rose-600">{errors.age}</p>
                    )}
                  </div>

                  {/* School Name */}
                  <div className="sm:col-span-2" data-field-error={Boolean(errors.schoolName)}>
                    <label
                      htmlFor="schoolName"
                      className="block text-sm font-semibold text-[#0D1F3C]"
                    >
                      School Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="schoolName"
                      type="text"
                      value={form.schoolName}
                      onChange={(e) => handleFieldChange('schoolName', e.target.value)}
                      placeholder="e.g. Greensprings School, Lagos"
                      className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0D1F3C] placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                        errors.schoolName
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:border-[#1CA3B8] focus:ring-[#1CA3B8]/20'
                      }`}
                    />
                    {errors.schoolName && (
                      <p className="mt-1 text-xs font-medium text-rose-600">{errors.schoolName}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION 2: PROGRAM, PACKAGE & SUBJECTS */}
              <div>
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0D1F3C] font-heading text-xs font-extrabold text-[#E2B743]">
                    2
                  </span>
                  <h2 className="font-heading text-lg font-extrabold text-[#0D1F3C]">
                    Track, Package &amp; Subjects
                  </h2>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  {/* Track / Class */}
                  <div data-field-error={Boolean(errors.trackClass)}>
                    <label
                      htmlFor="trackClass"
                      className="block text-sm font-semibold text-[#0D1F3C]"
                    >
                      Track / Class <span className="text-rose-600">*</span>
                    </label>
                    <select
                      id="trackClass"
                      value={form.trackClass}
                      onChange={(e) => handleFieldChange('trackClass', e.target.value)}
                      className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0D1F3C] focus:ring-2 focus:outline-none ${
                        errors.trackClass
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:border-[#1CA3B8] focus:ring-[#1CA3B8]/20'
                      }`}
                    >
                      <option value="">Select class or exam track</option>
                      <optgroup label="Junior Secondary">
                        {TRACK_OPTIONS.filter((t) => t.category === 'JSS').map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Senior Secondary">
                        {TRACK_OPTIONS.filter((t) => t.category === 'SS').map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="External Exams">
                        {TRACK_OPTIONS.filter((t) => t.category === 'External Exams').map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                    {errors.trackClass && (
                      <p className="mt-1 text-xs font-medium text-rose-600">{errors.trackClass}</p>
                    )}
                  </div>

                  {/* Package Plan */}
                  <div data-field-error={Boolean(errors.packagePlan)}>
                    <label
                      htmlFor="packagePlan"
                      className="block text-sm font-semibold text-[#0D1F3C]"
                    >
                      Package Plan <span className="text-rose-600">*</span>
                    </label>
                    <select
                      id="packagePlan"
                      value={form.packagePlan}
                      onChange={(e) => handleFieldChange('packagePlan', e.target.value)}
                      className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0D1F3C] focus:ring-2 focus:outline-none ${
                        errors.packagePlan
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:border-[#1CA3B8] focus:ring-[#1CA3B8]/20'
                      }`}
                    >
                      <option value="">Select a package plan</option>
                      {allowedPackages.map((plan) => {
                        const fee = getMonthlyFeeNgn(form.trackClass, plan.value);
                        return (
                          <option key={plan.value} value={plan.value}>
                            {plan.label}
                            {typeof fee === 'number' ? ` — ${formatNaira(fee)}/mo` : ''}
                          </option>
                        );
                      })}
                    </select>
                    {errors.packagePlan && (
                      <p className="mt-1 text-xs font-medium text-rose-600">{errors.packagePlan}</p>
                    )}
                  </div>
                </div>

                {/* Live Plan & Monthly Fee Summary Strip */}
                {form.trackClass && form.packagePlan && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1CA3B8]/30 bg-[#1CA3B8]/[0.06] px-4 py-3.5">
                    <div className="flex items-center gap-2.5 text-sm">
                      <Sparkles className="h-4.5 w-4.5 text-[#1CA3B8]" />
                      <span>
                        <strong className="text-[#0D1F3C]">{form.trackClass}</strong> •{' '}
                        <span className="font-semibold text-[#1CA3B8]">{form.packagePlan}</span>
                      </span>
                    </div>
                    <div className="font-heading text-sm font-extrabold text-[#0D1F3C]">
                      {typeof estimatedFee === 'number'
                        ? `${formatNaira(estimatedFee)} / month`
                        : 'External Exam pricing available on enquiry'}
                    </div>
                  </div>
                )}

                {/* Dynamic Subjects Checkboxes */}
                <div className="mt-5" data-field-error={Boolean(errors.subjects)}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-sm font-semibold text-[#0D1F3C]">
                      Subjects Needed <span className="text-rose-600">*</span>
                    </label>
                    {selectedPlanMeta?.requiredCount && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          form.subjects.length === selectedPlanMeta.requiredCount
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {form.subjects.length} / {selectedPlanMeta.requiredCount} selected
                      </span>
                    )}
                  </div>

                  {!form.trackClass ? (
                    <div className="mt-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                      Select a <strong>Track / Class</strong> above to view available subjects.
                    </div>
                  ) : (
                    <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                      {availableSubjects.map((subject) => {
                        const checked = form.subjects.includes(subject);
                        const atLimit =
                          Boolean(selectedPlanMeta?.requiredCount) &&
                          selectedPlanMeta.requiredCount > 1 &&
                          form.subjects.length >= selectedPlanMeta.requiredCount &&
                          !checked;

                        return (
                          <label
                            key={subject}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-medium transition-all select-none ${
                              checked
                                ? 'border-[#1CA3B8] bg-[#1CA3B8]/10 text-[#0D1F3C] shadow-2xs'
                                : atLimit
                                  ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#1CA3B8]/60'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={atLimit}
                              onChange={() => handleSubjectToggle(subject)}
                              className="h-4 w-4 rounded border-slate-300 accent-[#1CA3B8]"
                            />
                            <span>{subject}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {errors.subjects && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.subjects}</p>
                  )}
                </div>
              </div>

              {/* SECTION 3: CONTACT DETAILS */}
              <div>
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0D1F3C] font-heading text-xs font-extrabold text-[#E2B743]">
                    3
                  </span>
                  <h2 className="font-heading text-lg font-extrabold text-[#0D1F3C]">
                    Contact Details
                  </h2>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  {/* Active Email */}
                  <div className="sm:col-span-2" data-field-error={Boolean(errors.activeEmail)}>
                    <label
                      htmlFor="activeEmail"
                      className="block text-sm font-semibold text-[#0D1F3C]"
                    >
                      Active Email (Student or Parent) <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="activeEmail"
                      type="email"
                      autoComplete="email"
                      value={form.activeEmail}
                      onChange={(e) => handleFieldChange('activeEmail', e.target.value)}
                      placeholder="e.g. parent.okafor@gmail.com"
                      className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0D1F3C] placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                        errors.activeEmail
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:border-[#1CA3B8] focus:ring-[#1CA3B8]/20'
                      }`}
                    />
                    <p className="mt-1 text-xs text-slate-500">
                      Your instant registration confirmation and class schedule details will be sent
                      here.
                    </p>
                    {errors.activeEmail && (
                      <p className="mt-1 text-xs font-medium text-rose-600">{errors.activeEmail}</p>
                    )}
                  </div>

                  {/* Student Phone Number */}
                  <div data-field-error={Boolean(errors.studentPhone)}>
                    <label
                      htmlFor="studentPhone"
                      className="block text-sm font-semibold text-[#0D1F3C]"
                    >
                      Student Phone Number{' '}
                      {studentPhoneMandatory ? (
                        <span className="text-rose-600">*</span>
                      ) : (
                        <span className="text-xs font-normal text-slate-400">
                          (Optional for JSS)
                        </span>
                      )}
                    </label>
                    <input
                      id="studentPhone"
                      type="tel"
                      autoComplete="tel"
                      value={form.studentPhone}
                      onChange={(e) => handleFieldChange('studentPhone', e.target.value)}
                      placeholder="e.g. 0803 123 4567"
                      className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0D1F3C] placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                        errors.studentPhone
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:border-[#1CA3B8] focus:ring-[#1CA3B8]/20'
                      }`}
                    />
                    {errors.studentPhone && (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        {errors.studentPhone}
                      </p>
                    )}
                  </div>

                  {/* Parent / Guardian Phone Number */}
                  <div data-field-error={Boolean(errors.guardianPhone)}>
                    <label
                      htmlFor="guardianPhone"
                      className="block text-sm font-semibold text-[#0D1F3C]"
                    >
                      Parent / Guardian Phone Number <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="guardianPhone"
                      type="tel"
                      value={form.guardianPhone}
                      onChange={(e) => handleFieldChange('guardianPhone', e.target.value)}
                      placeholder="e.g. 0802 100 2168"
                      className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0D1F3C] placeholder:text-slate-400 focus:ring-2 focus:outline-none ${
                        errors.guardianPhone
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:border-[#1CA3B8] focus:ring-[#1CA3B8]/20'
                      }`}
                    />
                    {errors.guardianPhone && (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        {errors.guardianPhone}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* SECTION 4: PASSPORT PHOTOGRAPH */}
              <div data-field-error={Boolean(errors.photo)}>
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0D1F3C] font-heading text-xs font-extrabold text-[#E2B743]">
                    4
                  </span>
                  <h2 className="font-heading text-lg font-extrabold text-[#0D1F3C]">
                    Passport Photograph / Student Photo <span className="text-rose-600">*</span>
                  </h2>
                </div>

                <div className="mt-5">
                  {!photoPreview ? (
                    <label
                      htmlFor="passportUpload"
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
                        errors.photo
                          ? 'border-rose-400 bg-rose-50/50 hover:bg-rose-50'
                          : 'border-slate-300 bg-slate-50/70 hover:border-[#1CA3B8] hover:bg-[#1CA3B8]/5'
                      }`}
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D1F3C] text-[#E2B743] shadow-xs">
                        <Upload className="h-5 w-5" />
                      </div>
                      <p className="mt-3 text-sm font-bold text-[#0D1F3C]">
                        Click to upload student passport photo
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        JPG or PNG format • Maximum file size 2MB
                      </p>
                    </label>
                  ) : (
                    <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-4">
                        <img
                          src={photoPreview}
                          alt="Student passport preview"
                          className="h-24 w-24 rounded-2xl border-2 border-white object-cover shadow-md"
                        />
                        <div>
                          <p className="text-sm font-bold text-[#0D1F3C]">{photoFile?.name}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {photoFile ? `${(photoFile.size / 1024).toFixed(0)} KB` : ''} • Ready to
                            upload
                          </p>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#1CA3B8] hover:text-[#0D1F3C]"
                          >
                            <Camera className="h-3.5 w-3.5" />
                            Change photo
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    id="passportUpload"
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />

                  {errors.photo && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.photo}</p>
                  )}
                </div>
              </div>

              {/* SUBMIT AREA */}
              <div className="border-t border-slate-100 pt-6">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#0D1F3C] px-6 py-4 font-heading text-base font-extrabold text-white shadow-lg shadow-[#0D1F3C]/15 transition-all hover:bg-[#1CA3B8] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin text-[#E2B743]" />
                      <span>{submitStep || 'Submitting registration...'}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-[#E2B743]" />
                      <span>Complete Student Registration</span>
                    </>
                  )}
                </button>
                <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-[#1CA3B8]" />
                  Your information is securely stored and used solely for Beacon Tutors enrollment
                  and tutor allocation.
                </p>
              </div>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}
