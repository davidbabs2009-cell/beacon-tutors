import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  LineChart,
  MessageCircle,
  Phone,
  Sparkles,
  UserCheck,
  Video,
  X,
  ZoomIn,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import programsFlyer from '../assets/programs-flyer.jpg';
import pricingFlyer from '../assets/pricing-flyer.jpg';
import {
  ENQUIRY_PHONES,
  PRICING_ROWS,
  PROGRAMS_LIST,
  formatNaira,
} from '../lib/catalog';

const VALUE_PILLARS = [
  {
    icon: Video,
    title: 'Live Interactive Classes',
    desc: 'Engaging real-time online lessons students can attend from home.',
  },
  {
    icon: UserCheck,
    title: 'Vetted Subject Tutors',
    desc: 'Experienced educators matched to your child’s class and learning pace.',
  },
  {
    icon: LineChart,
    title: 'Structured Tracking',
    desc: 'Consistent assessments, exam drills, and clear academic milestones.',
  },
];

const STEPS = [
  {
    number: '01',
    icon: ClipboardCheck,
    title: 'Register Online',
    desc: 'Pick your student’s class, preferred package plan, and subjects in under two minutes.',
  },
  {
    number: '02',
    icon: UserCheck,
    title: 'Get Matched with a Tutor',
    desc: 'Our academic team reviews your enrollment and assigns a vetted tutor with a clear timetable.',
  },
  {
    number: '03',
    icon: Video,
    title: 'Start Live Classes',
    desc: 'Begin structured live online tutorials with regular progress check-ins and exam readiness.',
  },
];

export default function LandingPage() {
  const [activeFlyer, setActiveFlyer] = useState('programs');
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const currentFlyerSrc = activeFlyer === 'programs' ? programsFlyer : pricingFlyer;
  const currentFlyerAlt =
    activeFlyer === 'programs'
      ? 'Beacon Tutors Online Tutorials Programs Flyer'
      : 'Beacon Tutors Monthly Tuition and Packages Flyer';

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0D1F3C]">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="beacon-hero-bg relative overflow-hidden border-b border-slate-100">
          {/* Subtle geometric ribbon accents inspired by Beacon Tutors flyers */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#1CA3B8]/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#E2B743]/15 blur-3xl"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              {/* Left Copy */}
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#1CA3B8]/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D1F3C] shadow-xs">
                  <span className="h-2 w-2 rounded-full bg-[#E2B743]" />
                  <span>Beacon Tutors Online Tutorials</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-[#1CA3B8]">JSS, SS &amp; External Exams</span>
                </div>

                <h1 className="mt-5 font-heading text-3xl font-black tracking-tight text-[#0D1F3C] sm:text-5xl sm:leading-[1.12]">
                  A Comprehensive{' '}
                  <span className="text-[#1CA3B8]">Online Tutorials</span>{' '}
                  Platform Built for Results.
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  Give your child structured academic guidance from home with{' '}
                  <strong className="font-semibold text-[#0D1F3C]">live classes</strong>,{' '}
                  <strong className="font-semibold text-[#0D1F3C]">vetted tutors</strong>, and{' '}
                  <strong className="font-semibold text-[#0D1F3C]">consistent progress tracking</strong>{' '}
                  across Junior Secondary, Senior Secondary, and External Exams.
                </p>

                {/* Primary & Secondary CTAs */}
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D1F3C] px-7 py-4 text-base font-bold text-white shadow-md shadow-[#0D1F3C]/15 transition-all hover:bg-[#1CA3B8] focus:ring-2 focus:ring-[#1CA3B8] focus:ring-offset-2 focus:outline-none"
                  >
                    Register a Student
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                  <a
                    href="#pricing"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#0D1F3C]/15 bg-white px-7 py-4 text-base font-bold text-[#0D1F3C] transition-all hover:border-[#1CA3B8] hover:text-[#1CA3B8]"
                  >
                    View Pricing
                  </a>
                </div>

                {/* Value Pillars */}
                <div className="mt-10 grid gap-4 sm:grid-cols-3">
                  {VALUE_PILLARS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-2xs"
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0D1F3C] text-[#E2B743]">
                          <Icon className="h-4.5 w-4.5" />
                        </div>
                        <h2 className="mt-3 font-heading text-sm font-bold text-[#0D1F3C]">
                          {item.title}
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {item.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Visual: Official Brand Flyers Showcase */}
              <div className="lg:col-span-5">
                <div className="mx-auto max-w-sm rounded-3xl border border-slate-200 bg-white p-3.5 shadow-xl shadow-[#0D1F3C]/10">
                  {/* Switcher Tabs */}
                  <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setActiveFlyer('programs')}
                      className={`rounded-lg px-3 py-2 text-xs font-bold transition-all ${
                        activeFlyer === 'programs'
                          ? 'bg-[#0D1F3C] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#0D1F3C]'
                      }`}
                    >
                      Programs Flyer
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveFlyer('pricing')}
                      className={`rounded-lg px-3 py-2 text-xs font-bold transition-all ${
                        activeFlyer === 'pricing'
                          ? 'bg-[#0D1F3C] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#0D1F3C]'
                      }`}
                    >
                      Tuition Flyer
                    </button>
                  </div>

                  {/* Flyer Preview */}
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="group relative block w-full overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 focus:ring-2 focus:ring-[#1CA3B8] focus:outline-none"
                    aria-label="Open full-size flyer preview"
                  >
                    <img
                      src={currentFlyerSrc}
                      alt={currentFlyerAlt}
                      className="max-h-[440px] w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-[#0D1F3C]/90 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
                      <ZoomIn className="h-3.5 w-3.5 text-[#E2B743]" />
                      View Full Flyer
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PROGRAMS & SUBJECTS SECTION */}
        <section id="programs" className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1CA3B8]/10 px-3.5 py-1 text-xs font-bold tracking-wider text-[#1CA3B8] uppercase">
                <BookOpen className="h-3.5 w-3.5" />
                Programs &amp; Subjects
              </span>
              <h2 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-[#0D1F3C] sm:text-4xl">
                Focused Tracks for Every Stage
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Choose the academic track that matches your student’s current class or upcoming
                examination.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {PROGRAMS_LIST.map((program, idx) => {
                const isHighlighted = idx === 1;
                return (
                  <div
                    key={program.id}
                    className={`flex flex-col justify-between rounded-3xl border p-7 transition-all hover:-translate-y-1 hover:shadow-lg ${
                      isHighlighted
                        ? 'border-[#0D1F3C] bg-[#0D1F3C] text-white shadow-lg shadow-[#0D1F3C]/15'
                        : 'border-slate-200 bg-white text-[#0D1F3C] shadow-xs'
                    }`}
                  >
                    <div>
                      {/* Flyer-inspired teal/gold ribbon pill */}
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-lg px-3 py-1 font-heading text-xs font-extrabold tracking-wide uppercase ${
                            isHighlighted
                              ? 'bg-[#1CA3B8] text-white'
                              : 'bg-[#0D1F3C] text-[#E2B743]'
                          }`}
                        >
                          {program.badge}
                        </span>
                        <GraduationCap
                          className={`h-5 w-5 ${
                            isHighlighted ? 'text-[#E2B743]' : 'text-[#1CA3B8]'
                          }`}
                        />
                      </div>

                      <h3 className="mt-5 font-heading text-2xl font-extrabold">
                        {program.title}
                      </h3>
                      <p
                        className={`mt-2 text-sm leading-relaxed ${
                          isHighlighted ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {program.tagline}
                      </p>

                      {/* Subjects Pills */}
                      <div className="mt-6">
                        <p
                          className={`text-xs font-bold tracking-wider uppercase ${
                            isHighlighted ? 'text-[#E2B743]' : 'text-slate-500'
                          }`}
                        >
                          Subjects Offered
                        </p>
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {program.subjects.map((subject) => (
                            <li
                              key={subject}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                isHighlighted
                                  ? 'bg-white/10 text-white'
                                  : 'bg-slate-100 text-[#0D1F3C]'
                              }`}
                            >
                              <CheckCircle2
                                className={`h-3.5 w-3.5 ${
                                  isHighlighted ? 'text-[#5EEAD4]' : 'text-[#1CA3B8]'
                                }`}
                              />
                              {subject}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div
                      className={`mt-8 flex items-center justify-between border-t pt-5 ${
                        isHighlighted ? 'border-white/15' : 'border-slate-100'
                      }`}
                    >
                      <span
                        className={`text-sm font-bold ${
                          isHighlighted ? 'text-[#E2B743]' : 'text-[#0D1F3C]'
                        }`}
                      >
                        {program.startingPrice}
                      </span>
                      <Link
                        to={`/register?track=${encodeURIComponent(program.defaultTrack)}`}
                        className={`inline-flex items-center gap-1.5 text-sm font-bold transition-colors ${
                          isHighlighted
                            ? 'text-[#5EEAD4] hover:text-white'
                            : 'text-[#1CA3B8] hover:text-[#0D1F3C]'
                        }`}
                      >
                        Enroll
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* MONTHLY TUITION & COMBO PRICING TABLE */}
        <section id="pricing" className="border-y border-slate-200/70 bg-[#F4F8FB] py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
              <div>
                <div className="beacon-stripe-accent inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold tracking-wider text-white uppercase shadow-xs">
                  <Sparkles className="h-3.5 w-3.5 text-[#E2B743]" />
                  Monthly Tuition &amp; Packages
                </div>
                <h2 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-[#0D1F3C] sm:text-4xl">
                  Transparent Monthly Plans with Combo Savings
                </h2>
                <p className="mt-2 max-w-2xl text-base text-slate-600">
                  Start with a single subject or save more every month with our discounted 3-subject
                  and 4-subject combos.
                </p>
              </div>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1CA3B8] px-5 py-3 text-sm font-bold text-white shadow-xs transition-all hover:bg-[#0D1F3C]"
              >
                Register a Student
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Scannable Pricing Table matching the official flyer */}
            <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md shadow-[#0D1F3C]/5">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#0D1F3C] text-white">
                      <th className="px-6 py-4 font-heading text-xs font-extrabold tracking-wider uppercase">
                        Class
                      </th>
                      <th className="px-6 py-4 font-heading text-xs font-extrabold tracking-wider uppercase">
                        1 Subject
                      </th>
                      <th className="px-6 py-4 font-heading text-xs font-extrabold tracking-wider uppercase">
                        <span>3-Subject Combo</span>
                        <span className="mt-0.5 block text-[11px] font-bold text-[#E2B743]">
                          (Discount)
                        </span>
                      </th>
                      <th className="px-6 py-4 font-heading text-xs font-extrabold tracking-wider uppercase">
                        <span>4-Subject Combo</span>
                        <span className="mt-0.5 block text-[11px] font-bold text-[#E2B743]">
                          (Discount)
                        </span>
                      </th>
                      <th className="px-6 py-4 text-right font-heading text-xs font-extrabold tracking-wider uppercase">
                        Get Started
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80 text-sm sm:text-base">
                    {PRICING_ROWS.map((row, idx) => {
                      const threeSavings = row.oneSubject * 3 - row.threeCombo;
                      const fourSavings = row.oneSubject * 4 - row.fourCombo;

                      return (
                        <tr
                          key={row.track}
                          className={`transition-colors hover:bg-[#1CA3B8]/5 ${
                            idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'
                          }`}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`inline-flex h-2.5 w-2.5 rounded-full ${
                                  row.category === 'JSS' ? 'bg-[#1CA3B8]' : 'bg-[#E2B743]'
                                }`}
                              />
                              <span className="font-heading text-base font-extrabold text-[#0D1F3C]">
                                {row.track}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <Link
                              to={`/register?track=${encodeURIComponent(row.track)}&plan=${encodeURIComponent('1 Subject')}`}
                              className="font-heading font-bold text-[#0D1F3C] hover:text-[#1CA3B8]"
                            >
                              {formatNaira(row.oneSubject)}
                            </Link>
                            <span className="block text-xs text-slate-500">per month</span>
                          </td>
                          <td className="px-6 py-4">
                            <Link
                              to={`/register?track=${encodeURIComponent(row.track)}&plan=${encodeURIComponent('3-Subject Combo (Discount)')}`}
                              className="font-heading font-bold text-[#0D1F3C] hover:text-[#1CA3B8]"
                            >
                              {formatNaira(row.threeCombo)}
                            </Link>
                            {threeSavings > 0 && (
                              <span className="mt-0.5 inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Save {formatNaira(threeSavings)}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <Link
                              to={`/register?track=${encodeURIComponent(row.track)}&plan=${encodeURIComponent('4-Subject Combo (Discount)')}`}
                              className="font-heading font-bold text-[#0D1F3C] hover:text-[#1CA3B8]"
                            >
                              {formatNaira(row.fourCombo)}
                            </Link>
                            {fourSavings > 0 && (
                              <span className="mt-0.5 inline-block rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                Save {formatNaira(fourSavings)}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Link
                              to={`/register?track=${encodeURIComponent(row.track)}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#0D1F3C]/15 bg-white px-3.5 py-2 text-xs font-bold text-[#0D1F3C] transition-all hover:border-[#1CA3B8] hover:bg-[#1CA3B8] hover:text-white"
                            >
                              Select
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* External Exams Pricing Note */}
              <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-200 bg-[#0D1F3C]/[0.03] px-6 py-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E2B743]/20 text-[#0D1F3C]">
                    <GraduationCap className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0D1F3C]">
                      External Exam pricing for SAT, WAEC, UTME, and Post-UTME available on enquiry.
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Register online to get a tailored study plan, or message us directly on{' '}
                      {ENQUIRY_PHONES.map((phone, i) => (
                        <span key={phone.display}>
                          <a
                            href={`tel:${phone.tel}`}
                            className="font-semibold text-[#0D1F3C] underline decoration-[#1CA3B8] underline-offset-2 hover:text-[#1CA3B8]"
                          >
                            {phone.display}
                          </a>
                          {i === 0 ? ' or ' : '.'}
                        </span>
                      ))}
                    </p>
                  </div>
                </div>
                <Link
                  to="/register?track=WAEC&plan=External%20Exam%20Package"
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#0D1F3C] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#1CA3B8]"
                >
                  External Exam Registration
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS (3 SIMPLE STEPS) */}
        <section id="how-it-works" className="bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E2B743]/15 px-3.5 py-1 text-xs font-bold tracking-wider text-[#9A7109] uppercase">
                How It Works
              </span>
              <h2 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-[#0D1F3C] sm:text-4xl">
                Start Learning in 3 Simple Steps
              </h2>
              <p className="mt-3 text-base text-slate-600">
                From sign-up to your first live session, onboarding is smooth and parent-friendly.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.number}
                    className="relative rounded-3xl border border-slate-200 bg-white p-7 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D1F3C] text-white shadow-sm">
                        <Icon className="h-5 w-5 text-[#E2B743]" />
                      </div>
                      <span className="font-heading text-3xl font-black text-[#1CA3B8]/25">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="mt-5 font-heading text-xl font-extrabold text-[#0D1F3C]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Bottom Conversion Banner */}
            <div className="mt-14 overflow-hidden rounded-3xl bg-[#0D1F3C] p-8 text-white shadow-xl sm:p-10">
              <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-xl">
                  <span className="text-xs font-bold tracking-wider text-[#E2B743] uppercase">
                    Ready to get started?
                  </span>
                  <h3 className="mt-2 font-heading text-2xl font-extrabold sm:text-3xl">
                    Enroll Your Student with Beacon Tutors Today
                  </h3>
                  <p className="mt-2 text-sm text-slate-300 sm:text-base">
                    Complete our quick online form and receive instant confirmation by email while
                    our team matches your student with the right tutor.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1CA3B8] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#E2B743] hover:text-[#0D1F3C]"
                  >
                    Register a Student
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href={`https://wa.me/${ENQUIRY_PHONES[0].wa}?text=${encodeURIComponent(
                      'Hello Beacon Tutors, I would like to enquire about registering a student.'
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
                  >
                    <MessageCircle className="h-4 w-4 text-[#E2B743]" />
                    Chat on WhatsApp
                  </a>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Phone className="h-3.5 w-3.5 text-[#1CA3B8]" />
                  Enquiries:
                </span>
                {ENQUIRY_PHONES.map((phone) => (
                  <a
                    key={phone.display}
                    href={`tel:${phone.tel}`}
                    className="font-heading font-bold text-[#E2B743] hover:underline"
                  >
                    {phone.display}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* Flyer Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1F3C]/85 p-4 backdrop-blur-xs"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Full-size Beacon Tutors flyer"
        >
          <div
            className="relative max-h-[92vh] max-w-xl overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#0D1F3C] text-white shadow-md hover:bg-[#1CA3B8]"
              aria-label="Close flyer preview"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={currentFlyerSrc}
              alt={currentFlyerAlt}
              className="max-h-[86vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
