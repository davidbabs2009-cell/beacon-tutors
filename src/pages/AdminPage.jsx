import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Filter,
  GraduationCap,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import logoImg from '../assets/logo.png';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  PACKAGE_PLANS,
  TRACK_OPTIONS,
  formatNaira,
} from '../lib/catalog';

const STATUS_OPTIONS = ['Pending Allocation', 'Assigned to Tutor'];

function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  return date.toLocaleString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getFullName(student) {
  return [student.first_name, student.middle_name, student.last_name]
    .filter(Boolean)
    .join(' ');
}

function getTrackCategory(student) {
  if (student.track_category) return student.track_category;
  if (student.track_class?.startsWith('JSS')) return 'JSS';
  if (student.track_class?.startsWith('SS')) return 'SS';
  return 'External Exams';
}

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Data state
  const [students, setStudents] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Filter & Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [packageFilter, setPackageFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [photoModal, setPhotoModal] = useState(null);

  // Listen to Supabase Auth session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session ?? null);
        setAuthLoading(false);
      }
    });

    const { data: subscriptionData } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession ?? null);
      }
    });

    return () => {
      mounted = false;
      subscriptionData?.subscription?.unsubscribe();
    };
  }, []);

  // Fetch registrations
  const fetchRegistrations = useCallback(async () => {
    if (!supabase || !session) return;
    setDataLoading(true);
    setDataError('');
    try {
      const { data, error } = await supabase
        .from('student_registrations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStudents(data || []);
    } catch (err) {
      console.error('Failed to fetch student registrations:', err);
      setDataError(
        err instanceof Error ? err.message : 'Unable to load student registrations.'
      );
    } finally {
      setDataLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      fetchRegistrations();
    } else {
      setStudents([]);
    }
  }, [session, fetchRegistrations]);

  // Login submit
  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginError('');

    if (!email.trim() || !password) {
      setLoginError('Please enter both your admin email and password.');
      return;
    }

    if (!supabase) {
      setLoginError('Supabase is not configured in .env.');
      return;
    }

    setLoggingIn(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setLoginError(error.message || 'Invalid email or password.');
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSelectedStudent(null);
    setPhotoModal(null);
  };

  // Toggle Allocation Status
  const handleStatusChange = async (studentId, nextStatus) => {
    if (!supabase) return;
    setUpdatingId(studentId);
    setDataError('');
    try {
      const { error } = await supabase
        .from('student_registrations')
        .update({ allocation_status: nextStatus })
        .eq('id', studentId);

      if (error) throw error;

      setStudents((prev) =>
        prev.map((row) =>
          row.id === studentId ? { ...row, allocation_status: nextStatus } : row
        )
      );
      setSelectedStudent((prev) =>
        prev && prev.id === studentId ? { ...prev, allocation_status: nextStatus } : prev
      );
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Could not update student allocation status.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Delete Registration + Passport Photo
  const handleDeleteStudent = async (student) => {
    if (!supabase) return;
    const confirmed = window.confirm(
      `Delete registration for ${getFullName(student)} (${student.track_class})? This will permanently remove their record and passport photo.`
    );
    if (!confirmed) return;

    setDeletingId(student.id);
    setDataError('');
    try {
      const { error: deleteError } = await supabase
        .from('student_registrations')
        .delete()
        .eq('id', student.id);

      if (deleteError) throw deleteError;

      if (student.passport_path) {
        await supabase.storage.from('student-passports').remove([student.passport_path]);
      }

      setStudents((prev) => prev.filter((row) => row.id !== student.id));
      if (selectedStudent?.id === student.id) setSelectedStudent(null);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Failed to delete student record.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Summary Stats
  const stats = useMemo(() => {
    let jss = 0;
    let ss = 0;
    let external = 0;
    let assigned = 0;

    for (const s of students) {
      const cat = getTrackCategory(s);
      if (cat === 'JSS') jss += 1;
      else if (cat === 'SS') ss += 1;
      else external += 1;

      if (s.allocation_status === 'Assigned to Tutor') assigned += 1;
    }

    return {
      total: students.length,
      jss,
      ss,
      external,
      assigned,
    };
  }, [students]);

  // Filtered Students
  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return students.filter((student) => {
      if (classFilter !== 'ALL' && student.track_class !== classFilter) return false;
      if (packageFilter !== 'ALL' && student.package_plan !== packageFilter) return false;
      if (statusFilter !== 'ALL' && student.allocation_status !== statusFilter) return false;

      if (!query) return true;

      const searchable = [
        student.first_name,
        student.middle_name,
        student.last_name,
        student.active_email,
        student.student_phone,
        student.guardian_phone,
        student.school_name,
        student.track_class,
        student.package_plan,
        ...(Array.isArray(student.subjects) ? student.subjects : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [students, searchQuery, classFilter, packageFilter, statusFilter]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    classFilter !== 'ALL' ||
    packageFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const clearFilters = () => {
    setSearchQuery('');
    setClassFilter('ALL');
    setPackageFilter('ALL');
    setStatusFilter('ALL');
  };

  // Build rows for Excel / CSV Export
  const buildExportRows = () =>
    filteredStudents.map((s, index) => ({
      '#': index + 1,
      'Registered At': formatDateTime(s.created_at),
      'First Name': s.first_name,
      'Middle Name': s.middle_name || '',
      'Last Name': s.last_name,
      Age: s.age,
      'Track / Class': s.track_class,
      Category: getTrackCategory(s),
      'Package Plan': s.package_plan,
      Subjects: Array.isArray(s.subjects) ? s.subjects.join(', ') : '',
      'Monthly Tuition (NGN)':
        typeof s.monthly_fee_ngn === 'number' ? s.monthly_fee_ngn : 'On Enquiry',
      'School Name': s.school_name,
      'Active Email': s.active_email,
      'Student Phone': s.student_phone || '',
      'Parent / Guardian Phone': s.guardian_phone,
      'Allocation Status': s.allocation_status,
      'Passport Photo URL': s.passport_url,
    }));

  const handleExport = (format) => {
    const rows = buildExportRows();
    if (rows.length === 0) return;

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet['!cols'] = [
      { wch: 5 },
      { wch: 20 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 6 },
      { wch: 14 },
      { wch: 15 },
      { wch: 26 },
      { wch: 32 },
      { wch: 20 },
      { wch: 26 },
      { wch: 26 },
      { wch: 16 },
      { wch: 18 },
      { wch: 20 },
      { wch: 45 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Beacon Students');

    const dateStamp = new Date().toISOString().slice(0, 10);
    if (format === 'csv') {
      XLSX.writeFile(workbook, `beacon-tutors-registrations-${dateStamp}.csv`, {
        bookType: 'csv',
      });
    } else {
      XLSX.writeFile(workbook, `beacon-tutors-registrations-${dateStamp}.xlsx`);
    }
  };

  // Loading auth state
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F8FB]">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-4 shadow-md">
          <Loader2 className="h-5 w-5 animate-spin text-[#1CA3B8]" />
          <span className="text-sm font-semibold text-[#0D1F3C]">
            Checking admin session...
          </span>
        </div>
      </div>
    );
  }

  // LOGIN GATE
  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0D1F3C] px-4 py-12">
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-white shadow-2xl">
          <div className="h-2 w-full bg-gradient-to-r from-[#1CA3B8] via-[#E2B743] to-[#0D1F3C]" />
          <div className="p-8">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-slate-100 bg-white p-1.5 shadow-md">
                <img
                  src={logoImg}
                  alt="Beacon Tutors Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#0D1F3C]/5 px-3 py-1 text-xs font-bold tracking-wider text-[#0D1F3C] uppercase">
                <Lock className="h-3.5 w-3.5 text-[#1CA3B8]" />
                Protected Admin Portal
              </span>
              <h1 className="mt-2 font-heading text-2xl font-black text-[#0D1F3C]">
                Beacon Tutors Admin
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Sign in with your administrator email and password to manage registrations.
              </p>
            </div>

            {loginError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="adminEmail"
                  className="block text-sm font-semibold text-[#0D1F3C]"
                >
                  Admin Email
                </label>
                <input
                  id="adminEmail"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@beacontutors.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-[#0D1F3C] focus:border-[#1CA3B8] focus:ring-2 focus:ring-[#1CA3B8]/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="adminPassword"
                  className="block text-sm font-semibold text-[#0D1F3C]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="adminPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-slate-300 py-3 pr-11 pl-4 text-sm text-[#0D1F3C] focus:border-[#1CA3B8] focus:ring-2 focus:ring-[#1CA3B8]/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-[#0D1F3C]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loggingIn}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D1F3C] px-5 py-3.5 font-heading text-sm font-extrabold text-white shadow-md transition-colors hover:bg-[#1CA3B8] disabled:opacity-70"
              >
                {loggingIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4.5 w-4.5 text-[#E2B743]" />
                    Sign In to Dashboard
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link
                to="/"
                className="text-xs font-semibold text-slate-500 hover:text-[#0D1F3C]"
              >
                ← Return to Beacon Tutors Homepage
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // AUTHENTICATED ADMIN DASHBOARD
  return (
    <div className="min-h-screen bg-[#F4F8FB] text-[#0D1F3C]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-[#0D1F3C] text-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-white p-1"
            >
              <img src={logoImg} alt="Beacon Tutors" className="h-full w-full object-contain" />
            </Link>
            <div>
              <h1 className="font-heading text-base font-extrabold leading-tight sm:text-lg">
                Beacon Tutors Admin
              </h1>
              <p className="text-[11px] text-slate-300">
                Signed in as <span className="font-semibold text-[#E2B743]">{session.user?.email}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/register"
              className="hidden rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 sm:inline-flex"
            >
              + New Student
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Summary Stat Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Registration Statistics">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Total Registrations
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D1F3C] text-[#E2B743]">
                <Users className="h-4.5 w-4.5" />
              </div>
            </div>
            <p className="mt-3 font-heading text-3xl font-black text-[#0D1F3C]">{stats.total}</p>
            <p className="mt-1 text-xs text-slate-500">
              {stats.assigned} assigned to tutor • {stats.total - stats.assigned} pending
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                JSS Students
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1CA3B8]/15 text-[#1CA3B8]">
                <GraduationCap className="h-4.5 w-4.5" />
              </div>
            </div>
            <p className="mt-3 font-heading text-3xl font-black text-[#0D1F3C]">{stats.jss}</p>
            <p className="mt-1 text-xs text-slate-500">JSS 1 – JSS 3 enrollments</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                SS Students
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E2B743]/20 text-[#9A7109]">
                <GraduationCap className="h-4.5 w-4.5" />
              </div>
            </div>
            <p className="mt-3 font-heading text-3xl font-black text-[#0D1F3C]">{stats.ss}</p>
            <p className="mt-1 text-xs text-slate-500">SS 1 – SS 3 enrollments</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                External Exam Students
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
            </div>
            <p className="mt-3 font-heading text-3xl font-black text-[#0D1F3C]">
              {stats.external}
            </p>
            <p className="mt-1 text-xs text-slate-500">SAT, WAEC, UTME &amp; POST UTME</p>
          </div>
        </section>

        {/* Toolbar: Search, Filters & Excel/CSV Export */}
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Box */}
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, phone, school, or subject..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pr-4 pl-10 text-sm text-[#0D1F3C] placeholder:text-slate-400 focus:border-[#1CA3B8] focus:bg-white focus:ring-2 focus:ring-[#1CA3B8]/20 focus:outline-none"
              />
            </div>

            {/* Export & Refresh Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={fetchRegistrations}
                disabled={dataLoading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-[#0D1F3C] hover:bg-slate-50 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>

              <button
                type="button"
                onClick={() => handleExport('xlsx')}
                disabled={filteredStudents.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D1F3C] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#1CA3B8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4 text-[#E2B743]" />
                Export to Excel (.xlsx)
              </button>

              <button
                type="button"
                onClick={() => handleExport('csv')}
                disabled={filteredStudents.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D1F3C]/15 bg-white px-3.5 py-2.5 text-xs font-bold text-[#0D1F3C] transition-colors hover:border-[#1CA3B8] hover:text-[#1CA3B8] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Filter Dropdowns */}
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase">
              <Filter className="h-3.5 w-3.5" />
              Filters:
            </span>

            <select
              aria-label="Filter by Class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D1F3C] focus:border-[#1CA3B8] focus:outline-none"
            >
              <option value="ALL">All Classes / Tracks</option>
              {TRACK_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.value}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Package Plan"
              value={packageFilter}
              onChange={(e) => setPackageFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D1F3C] focus:border-[#1CA3B8] focus:outline-none"
            >
              <option value="ALL">All Package Plans</option>
              {PACKAGE_PLANS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Allocation Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D1F3C] focus:border-[#1CA3B8] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-bold text-[#1CA3B8] hover:text-[#0D1F3C]"
              >
                Clear filters
              </button>
            )}

            <span className="ml-auto text-xs font-medium text-slate-500">
              Showing <strong>{filteredStudents.length}</strong> of <strong>{students.length}</strong>{' '}
              students
            </span>
          </div>
        </section>

        {dataError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-600" />
            <span>{dataError}</span>
          </div>
        )}

        {/* Registrations Data Table */}
        <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          {dataLoading && students.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-[#1CA3B8]" />
              <p className="mt-3 text-sm font-medium">Loading student registrations...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-heading text-base font-bold text-[#0D1F3C]">
                {students.length === 0
                  ? 'No student registrations yet'
                  : 'No registrations match your filters'}
              </h2>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                {students.length === 0
                  ? 'New registrations submitted via /register will appear here in real time.'
                  : 'Try adjusting your search query or resetting the active filters.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 rounded-xl bg-[#0D1F3C] px-4 py-2 text-xs font-bold text-white hover:bg-[#1CA3B8]"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                    <th className="px-4 py-3.5">Student</th>
                    <th className="px-4 py-3.5">Class &amp; Package</th>
                    <th className="px-4 py-3.5">Subjects</th>
                    <th className="px-4 py-3.5">Contacts</th>
                    <th className="px-4 py-3.5">Allocation Status</th>
                    <th className="px-4 py-3.5">Registered</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => {
                    const fullName = getFullName(student);
                    const category = getTrackCategory(student);
                    const isAssigned = student.allocation_status === 'Assigned to Tutor';

                    return (
                      <tr key={student.id} className="transition-colors hover:bg-slate-50/70">
                        {/* Student + Passport Thumbnail */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                setPhotoModal({ url: student.passport_url, name: fullName })
                              }
                              className="group relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 focus:ring-2 focus:ring-[#1CA3B8] focus:outline-none"
                              title="Click to enlarge passport photo"
                            >
                              <img
                                src={student.passport_url}
                                alt={fullName}
                                className="h-full w-full object-cover transition-transform group-hover:scale-110"
                              />
                            </button>
                            <div>
                              <p className="font-bold text-[#0D1F3C]">{fullName}</p>
                              <p className="text-xs text-slate-500">
                                Age {student.age} • {student.school_name}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Class & Package */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                                category === 'JSS'
                                  ? 'bg-[#1CA3B8]/15 text-[#0E7490]'
                                  : category === 'SS'
                                    ? 'bg-[#E2B743]/25 text-[#854D0E]'
                                    : 'bg-indigo-100 text-indigo-800'
                              }`}
                            >
                              {student.track_class}
                            </span>
                            <span className="text-xs font-bold text-[#0D1F3C]">
                              {typeof student.monthly_fee_ngn === 'number'
                                ? `${formatNaira(student.monthly_fee_ngn)}/mo`
                                : 'On Enquiry'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">{student.package_plan}</p>
                        </td>

                        {/* Subjects */}
                        <td className="px-4 py-3.5 max-w-[210px]">
                          <div className="flex flex-wrap gap-1">
                            {(student.subjects || []).map((subj) => (
                              <span
                                key={subj}
                                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                              >
                                {subj}
                              </span>
                            ))}
                          </div>
                        </td>

                        {/* Contacts */}
                        <td className="px-4 py-3.5 text-xs">
                          <p className="font-medium text-[#0D1F3C]">{student.active_email}</p>
                          <p className="mt-0.5 text-slate-600">
                            <span className="font-semibold">Guardian:</span> {student.guardian_phone}
                          </p>
                          {student.student_phone && (
                            <p className="text-slate-500">
                              <span className="font-semibold">Student:</span> {student.student_phone}
                            </p>
                          )}
                        </td>

                        {/* Status Toggle */}
                        <td className="px-4 py-3.5">
                          <div className="inline-flex items-center gap-1.5">
                            <select
                              aria-label={`Allocation status for ${fullName}`}
                              value={student.allocation_status}
                              disabled={updatingId === student.id}
                              onChange={(e) => handleStatusChange(student.id, e.target.value)}
                              className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold focus:outline-none ${
                                isAssigned
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : 'border-amber-200 bg-amber-50 text-amber-800'
                              }`}
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                            {updatingId === student.id && (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1CA3B8]" />
                            )}
                          </div>
                        </td>

                        {/* Date */}
                        <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTime(student.created_at)}
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedStudent(student)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0D1F3C] hover:border-[#1CA3B8] hover:text-[#1CA3B8]"
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === student.id}
                              onClick={() => handleDeleteStudent(student)}
                              className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                              title="Delete registration"
                              aria-label={`Delete ${fullName}`}
                            >
                              {deletingId === student.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* Full-Size Passport Photo Modal */}
      {photoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1F3C]/85 p-4 backdrop-blur-xs"
          onClick={() => setPhotoModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-md overflow-hidden rounded-2xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="font-heading text-sm font-bold text-[#0D1F3C]">{photoModal.name}</p>
              <button
                type="button"
                onClick={() => setPhotoModal(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0D1F3C]"
                aria-label="Close photo"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={photoModal.url}
              alt={photoModal.name}
              className="max-h-[75vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      {/* Student Full Details Modal */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1F3C]/80 p-4 backdrop-blur-xs"
          onClick={() => setSelectedStudent(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#0D1F3C] px-6 py-5 text-white">
              <div className="flex items-center gap-3.5">
                <img
                  src={selectedStudent.passport_url}
                  alt={getFullName(selectedStudent)}
                  className="h-14 w-14 rounded-2xl border-2 border-white/20 object-cover"
                />
                <div>
                  <h2 className="font-heading text-lg font-extrabold">
                    {getFullName(selectedStudent)}
                  </h2>
                  <p className="text-xs text-slate-300">
                    {selectedStudent.track_class} • {selectedStudent.package_plan}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              {/* Allocation Status Control */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0D1F3C]">
                  {selectedStudent.allocation_status === 'Assigned to Tutor' ? (
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                  ) : (
                    <Clock className="h-4.5 w-4.5 text-amber-600" />
                  )}
                  Tutor Allocation Status
                </div>
                <select
                  value={selectedStudent.allocation_status}
                  disabled={updatingId === selectedStudent.id}
                  onChange={(e) => handleStatusChange(selectedStudent.id, e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#0D1F3C] focus:border-[#1CA3B8] focus:outline-none"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold text-slate-500 uppercase">Age</dt>
                  <dd className="mt-0.5 font-semibold text-[#0D1F3C]">
                    {selectedStudent.age} years
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-500 uppercase">
                    Monthly Tuition
                  </dt>
                  <dd className="mt-0.5 font-heading font-extrabold text-[#0D1F3C]">
                    {typeof selectedStudent.monthly_fee_ngn === 'number'
                      ? `${formatNaira(selectedStudent.monthly_fee_ngn)} / month`
                      : 'Available on enquiry'}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold text-slate-500 uppercase">School Name</dt>
                  <dd className="mt-0.5 font-semibold text-[#0D1F3C]">
                    {selectedStudent.school_name}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold text-slate-500 uppercase">
                    Selected Subjects
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {(selectedStudent.subjects || []).map((subj) => (
                      <span
                        key={subj}
                        className="rounded-lg bg-[#1CA3B8]/10 px-2.5 py-1 text-xs font-bold text-[#0D1F3C]"
                      >
                        {subj}
                      </span>
                    ))}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold text-slate-500 uppercase">Active Email</dt>
                  <dd className="mt-0.5">
                    <a
                      href={`mailto:${selectedStudent.active_email}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1CA3B8] hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {selectedStudent.active_email}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-500 uppercase">
                    Parent / Guardian Phone
                  </dt>
                  <dd className="mt-0.5">
                    <a
                      href={`tel:${selectedStudent.guardian_phone}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#0D1F3C] hover:text-[#1CA3B8]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#1CA3B8]" />
                      {selectedStudent.guardian_phone}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-slate-500 uppercase">
                    Student Phone
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#0D1F3C]">
                    {selectedStudent.student_phone || 'Not provided'}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold text-slate-500 uppercase">
                    Registered At
                  </dt>
                  <dd className="mt-0.5 text-slate-600">
                    {formatDateTime(selectedStudent.created_at)}
                  </dd>
                </div>
              </dl>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <a
                  href={selectedStudent.passport_url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-[#0D1F3C] hover:bg-slate-50"
                >
                  Open Passport Photo
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  className="rounded-xl bg-[#0D1F3C] px-5 py-2 text-xs font-bold text-white hover:bg-[#1CA3B8]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
