export const ENQUIRY_PHONES = [
  { display: '07047568100', tel: '+2347047568100', wa: '2347047568100' },
  { display: '08021002168', tel: '+2348021002168', wa: '2348021002168' },
];

export const TRACK_OPTIONS = [
  { value: 'JSS 1', label: 'JSS 1', category: 'JSS' },
  { value: 'JSS 2', label: 'JSS 2', category: 'JSS' },
  { value: 'JSS 3', label: 'JSS 3', category: 'JSS' },
  { value: 'SS 1', label: 'SS 1', category: 'SS' },
  { value: 'SS 2', label: 'SS 2', category: 'SS' },
  { value: 'SS 3', label: 'SS 3', category: 'SS' },
  { value: 'WAEC', label: 'WAEC (External Exam)', category: 'External Exams' },
  { value: 'UTME', label: 'UTME / JAMB (External Exam)', category: 'External Exams' },
  { value: 'POST UTME', label: 'POST UTME (External Exam)', category: 'External Exams' },
  { value: 'SAT', label: 'SAT (External Exam)', category: 'External Exams' },
];

export const PACKAGE_PLANS = [
  {
    value: '1 Subject',
    label: '1 Subject',
    requiredCount: 1,
    isCombo: false,
    forExternal: false,
  },
  {
    value: '3-Subject Combo (Discount)',
    label: '3-Subject Combo (Discount)',
    requiredCount: 3,
    isCombo: true,
    forExternal: false,
  },
  {
    value: '4-Subject Combo (Discount)',
    label: '4-Subject Combo (Discount)',
    requiredCount: 4,
    isCombo: true,
    forExternal: false,
  },
  {
    value: 'External Exam Package',
    label: 'External Exam Package',
    requiredCount: null,
    isCombo: false,
    forExternal: true,
  },
];

export const PROGRAMS_LIST = [
  {
    id: 'jss',
    badge: 'JSS 1 – JSS 3',
    title: 'Junior Secondary',
    tagline: 'Strong academic foundation & confident classroom mastery',
    subjects: ['Maths', 'English', 'Basic Science', 'Basic Tech'],
    startingPrice: 'From ₦10,000 / month',
    defaultTrack: 'JSS 1',
  },
  {
    id: 'ss',
    badge: 'SS 1 – SS 3',
    title: 'Senior Secondary',
    tagline: 'In-depth science & core mastery for top termly performance',
    subjects: ['Maths', 'Physics', 'Chemistry', 'Biology', 'English'],
    startingPrice: 'From ₦15,000 / month',
    defaultTrack: 'SS 1',
  },
  {
    id: 'external',
    badge: 'Exam Prep',
    title: 'External Exams',
    tagline: 'Targeted coaching, timed drills, and past-question strategy',
    subjects: ['SAT', 'WAEC', 'UTME', 'POST UTME'],
    startingPrice: 'Pricing on enquiry',
    defaultTrack: 'WAEC',
  },
];

export const PRICING_ROWS = [
  { track: 'JSS 1', category: 'JSS', oneSubject: 10000, threeCombo: 25000, fourCombo: 35000 },
  { track: 'JSS 2', category: 'JSS', oneSubject: 12000, threeCombo: 30000, fourCombo: 42000 },
  { track: 'JSS 3', category: 'JSS', oneSubject: 14000, threeCombo: 40000, fourCombo: 50000 },
  { track: 'SS 1', category: 'SS', oneSubject: 15000, threeCombo: 42000, fourCombo: 55000 },
  { track: 'SS 2', category: 'SS', oneSubject: 18000, threeCombo: 50000, fourCombo: 65000 },
  { track: 'SS 3', category: 'SS', oneSubject: 20000, threeCombo: 55000, fourCombo: 70000 },
];

export const SUBJECTS_BY_TRACK = {
  'JSS 1': ['Maths', 'English', 'Basic Science', 'Basic Tech'],
  'JSS 2': ['Maths', 'English', 'Basic Science', 'Basic Tech'],
  'JSS 3': ['Maths', 'English', 'Basic Science', 'Basic Tech'],
  'SS 1': ['Maths', 'Physics', 'Chemistry', 'Biology', 'English'],
  'SS 2': ['Maths', 'Physics', 'Chemistry', 'Biology', 'English'],
  'SS 3': ['Maths', 'Physics', 'Chemistry', 'Biology', 'English'],
  WAEC: ['Maths', 'English', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Government', 'Literature-in-English'],
  UTME: ['Maths', 'English', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Government', 'Literature-in-English'],
  'POST UTME': ['Maths', 'English', 'Physics', 'Chemistry', 'Biology', 'General Paper'],
  SAT: ['SAT Math', 'SAT Reading & Writing'],
};

export function isExternalExamTrack(track) {
  return ['WAEC', 'UTME', 'POST UTME', 'SAT'].includes(track);
}

export function isStudentPhoneRequired(track) {
  return Boolean(track && !track.startsWith('JSS'));
}

export function getSubjectsForTrack(track) {
  return SUBJECTS_BY_TRACK[track] || [];
}

export function getMonthlyFeeNgn(track, packagePlan) {
  if (!track || !packagePlan || isExternalExamTrack(track) || packagePlan === 'External Exam Package') {
    return null;
  }
  const row = PRICING_ROWS.find((item) => item.track === track);
  if (!row) return null;
  if (packagePlan === '1 Subject') return row.oneSubject;
  if (packagePlan === '3-Subject Combo (Discount)') return row.threeCombo;
  if (packagePlan === '4-Subject Combo (Discount)') return row.fourCombo;
  return null;
}

export function formatNaira(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) {
    return 'Available on enquiry';
  }
  return `₦${amount.toLocaleString('en-NG')}`;
}
