import { Link } from 'react-router-dom';
import { Phone, MessageCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import logoImg from '../assets/logo.png';
import { ENQUIRY_PHONES } from '../lib/catalog';

export default function Footer() {
  return (
    <footer id="contact" className="border-t-4 border-[#E2B743] bg-[#0D1F3C] text-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <div className="flex h-13 w-13 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-sm">
                <img
                  src={logoImg}
                  alt="Beacon Tutors Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h3 className="font-heading text-xl font-extrabold text-white">
                  Beacon Tutors
                </h3>
                <p className="text-xs font-semibold tracking-wider text-[#1CA3B8] uppercase">
                  Online Tutorials Platform
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              Guiding JSS 1–3, SS 1–3, and External Exam students toward academic excellence
              through live online classes, vetted tutors, and structured progress tracking.
            </p>
            <div className="mt-6">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1CA3B8] px-5 py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-[#E2B743] hover:text-[#0D1F3C]"
              >
                Register Now
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3">
            <h4 className="font-heading text-sm font-bold tracking-wider text-[#E2B743] uppercase">
              Quick Links
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
              <li>
                <a href="/#programs" className="transition-colors hover:text-white">
                  Programs &amp; Subjects
                </a>
              </li>
              <li>
                <a href="/#pricing" className="transition-colors hover:text-white">
                  Monthly Tuition &amp; Combos
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="transition-colors hover:text-white">
                  How It Works
                </a>
              </li>
              <li>
                <Link to="/register" className="transition-colors hover:text-white">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 text-slate-400 transition-colors hover:text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Enquiry Contacts */}
          <div className="md:col-span-4">
            <h4 className="font-heading text-sm font-bold tracking-wider text-[#E2B743] uppercase">
              Enquiries &amp; Support
            </h4>
            <p className="mt-4 text-sm text-slate-300">
              For class enquiries, External Exam pricing (SAT, WAEC, UTME, POST UTME), or
              urgent follow-up, call or WhatsApp our team:
            </p>
            <div className="mt-4 space-y-3">
              {ENQUIRY_PHONES.map((phone) => (
                <div
                  key={phone.display}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                >
                  <a
                    href={`tel:${phone.tel}`}
                    className="flex items-center gap-2.5 font-heading text-base font-bold text-white hover:text-[#E2B743]"
                  >
                    <Phone className="h-4 w-4 text-[#1CA3B8]" />
                    {phone.display}
                  </a>
                  <a
                    href={`https://wa.me/${phone.wa}?text=${encodeURIComponent(
                      'Hello Beacon Tutors, I would like to make an enquiry about your online tutorials.'
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1CA3B8]/20 px-3 py-1.5 text-xs font-semibold text-[#5EEAD4] transition-colors hover:bg-[#1CA3B8] hover:text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Beacon Tutors Online Tutorials. All rights reserved.</p>
          <p>Live Classes • Vetted Tutors • Structured Progress Tracking</p>
        </div>
      </div>
    </footer>
  );
}
