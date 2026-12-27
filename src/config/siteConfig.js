// src/config/siteConfig.js
// ⚠️ අවවාදය: මෙම ෆයිල් එක Browser එකට යන නිසා Passwords, MONGODB_URI, හෝ API Secrets මෙහි දාන්න එපා!
// ඒ සියල්ල .env.local ෆයිල් එකේ පමණක් තබන්න.

export const THEME_PRESETS = {
  indigo: {
    primaryBg: 'bg-indigo-600 hover:bg-indigo-700',
    primaryText: 'text-indigo-600 dark:text-indigo-400',
    primarySoftBg: 'bg-indigo-50 dark:bg-indigo-500/15',
    primaryBorder: 'border-indigo-200 dark:border-indigo-500/30',
    ringFocus: 'focus:ring-indigo-500/30 focus:border-indigo-500',
    activeNav: 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30',
    gradient: 'from-indigo-600 to-violet-600',
    accentHex: '#4f46e5',
  },
  blue: {
    primaryBg: 'bg-blue-600 hover:bg-blue-700',
    primaryText: 'text-blue-600 dark:text-blue-400',
    primarySoftBg: 'bg-blue-50 dark:bg-blue-500/15',
    primaryBorder: 'border-blue-200 dark:border-blue-500/30',
    ringFocus: 'focus:ring-blue-500/30 focus:border-blue-500',
    activeNav: 'bg-blue-600 text-white shadow-sm shadow-blue-600/30',
    gradient: 'from-blue-600 to-cyan-600',
    accentHex: '#2563eb',
  },
  purple: {
    primaryBg: 'bg-purple-600 hover:bg-purple-700',
    primaryText: 'text-purple-600 dark:text-purple-400',
    primarySoftBg: 'bg-purple-50 dark:bg-purple-500/15',
    primaryBorder: 'border-purple-200 dark:border-purple-500/30',
    ringFocus: 'focus:ring-purple-500/30 focus:border-purple-500',
    activeNav: 'bg-purple-600 text-white shadow-sm shadow-purple-600/30',
    gradient: 'from-purple-600 to-fuchsia-600',
    accentHex: '#9333ea',
  },
  emerald: {
    primaryBg: 'bg-emerald-600 hover:bg-emerald-700',
    primaryText: 'text-emerald-600 dark:text-emerald-400',
    primarySoftBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    primaryBorder: 'border-emerald-200 dark:border-emerald-500/30',
    ringFocus: 'focus:ring-emerald-500/30 focus:border-emerald-500',
    activeNav: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30',
    gradient: 'from-emerald-600 to-teal-600',
    accentHex: '#059669',
  },
  rose: {
    primaryBg: 'bg-rose-600 hover:bg-rose-700',
    primaryText: 'text-rose-600 dark:text-rose-400',
    primarySoftBg: 'bg-rose-50 dark:bg-rose-500/15',
    primaryBorder: 'border-rose-200 dark:border-rose-500/30',
    ringFocus: 'focus:ring-rose-500/30 focus:border-rose-500',
    activeNav: 'bg-rose-600 text-white shadow-sm shadow-rose-600/30',
    gradient: 'from-rose-600 to-orange-500',
    accentHex: '#e11d48',
  },
};

export const siteConfig = {
  // === 1. Brand & Teacher Details ===
  brandName: 'YCS Physics',            // උදා: 'Pramoda Chemistry' හෝ 'Saman O/L Maths'
  brandShortCode: 'YS',                // Logo නැති තැන පෙන්වන අකුරු 2
  brandName: 'YCS Physics',
  brandShortCode: 'YS',
  brandLogo: '', // උදා: '/logo.png' හෝ Image URL එකක් (හිස් නම් brandShortCode පෙන්වයි)
  subjectName: 'Physics',              // 'Physics' | 'Chemistry' | 'Mathematics' | 'Science' | 'ICT'
  teacherName: 'Yashen Sananayake',
  tagline: 'Advanced Level Physics Learning Management System',
  logoPath: '/logo.png',               // public/logo.png
  siteUrl: 'https://ycsphysics.lk',
  sessionCookieName: 'esip_lms_ycs_session', // හැම client site එකකටම වෙනස් නමක් දෙන්න

  // === 2. Theme ===
  theme: {
    accent: 'indigo',                  // 'indigo' | 'blue' | 'purple' | 'emerald' | 'rose'
    defaultMode: 'dark',               // 'dark' | 'light'
  },

  // === 3. Exam Level ('AL' | 'OL' | 'BOTH') ===
  level: 'AL',

  labels: {
    cohort: 'A/L වර්ෂය',               // O/L නම්: 'ශ්‍රේණිය (Grade)'
    cohortShort: 'A/L',                // O/L නම්: 'Grade'
    paperDiscussions: 'Paper Discussions',
    tutes: 'නිබන්ධන',
    markingSchemes: 'Marking Schemes',
  },

  teacherProfile: {
    image: '/teacher.jpg', // public/teacher.jpg
    nameSi: 'යශේන් සේනානායක',
    nameEn: 'Yshen Sananayake',
    qualification: 'BSc (Hons) Engineering (UG) — University of Moratuwa',
    bioSi:
      'මතුගම ආනන්ද ශාස්ත්‍රාලයෙන් උසස් පෙළ හදාරා මොරටුව විශ්වවිද්‍යාලයේ ඉංජිනේරු පීඨයේ දැනට ඉගෙනුම ලබන, වසර ගණනක ඉගැන්වීමේ අත්දැකීම් සහිත දක්ෂ තරුණ ගුරුවරයෙකි. භෞතික විද්‍යාව සරලව හා තර්කානුකූලව සිසුන්ට අවබෝධ කරවමින් විශිෂ්ට ප්‍රතිඵල කරා යොමු කරයි.',
    bioEn:
      'An alumnus of Ananda Sastralaya, Mathugama and currently an undergraduate at the Faculty of Engineering, University of Moratuwa. A dedicated young lecturer with years of teaching experience, guiding A/L students to top results through clear and logical Physics instruction.',
    highlightsSi: [
      'මතුගම ආනන්ද ශාස්ත්‍රාලයේ ආදි ශිෂ්‍ය',
      'මොරටුව විශ්වවිද්‍යාලයේ ඉංජිනේරු පීඨය',
      'වසර ගණනක ඉගැන්වීමේ අත්දැකීම්',
    ],
    highlightsEn: [
      'Alumnus of Ananda Sastralaya, Mathugama',
      'Faculty of Engineering, University of Moratuwa',
      'Years of Proven Teaching Experience',
    ],
  },

  // Database එකේ තවම පන්ති add කර නැති විට පෙන්වන default අගයන්
  defaultCohorts: ['2026', '2027', '2028', '2029'],
  // O/L නම් ඉහත line එක වෙනුවට:
  // defaultCohorts: ['Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11'],

  defaultClassTypes: [
    { value: 'Theory', label: 'Theory' },
    { value: 'Revision', label: 'Revision' },
    { value: 'Paper', label: 'Paper Class' },
  ],

  defaultTuteCategories: [
    { value: 'Theory', label: 'සිද්ධාන්ත (Theory)' },
    { value: 'Revision', label: 'පුනරීක්ෂණ (Revision)' },
    { value: 'Marking', label: 'Marking Scheme' },
  ],

  defaultCenters: [
    { name: 'මතුගම', code: '01', aliases: ['matugama', 'mathugama'] },
    { name: 'කළුතර', code: '02', aliases: ['kalutara'] },
    { name: 'ඕමත්ත', code: '03', aliases: ['omaththa', 'omatta'] },
    { name: 'Online', code: '04', aliases: ['ඔන්ලයින්'] },
  ],

  // === 4. Student ID & Registration Settings ===
  studentId: {
    enabled: true,
    requireNic: true,                  // O/L පන්ති සඳහා false කරන්න
    showNicField: true,                // O/L පන්ති සඳහා false කරන්න
    fallbackSource: 'PHONE_LAST4',     // NIC නැති විට අවසන් ඉලක්කම් 4 ගන්නේ: 'PHONE_LAST4' | 'ZERO'
    // A/L අවුරුදු වලට ඉලක්කම් 2 එකතුව ('YEAR_SUM': 2027 -> 09), O/L Grade වලට 'GRADE_NUM': Grade 10 -> 10
    cohortCodeMode: 'YEAR_SUM',        // 'YEAR_SUM' | 'GRADE_NUM'
  },

  // === 5. Feature Toggles (true/false මාරු කළාම Menu සහ Modules hide/show වේ) ===
  features: {
    enableAttendance: true,
    enableVideos: true,
    enablePaperDiscussions: true,
    enableTutes: true,
    enableMarkingSchemes: true,
    enableOnlineExams: true,
    enableMarks: true,
    enableNotifications: true,
    enableInstituteField: true,
    enableMediumField: false,          // O/L English/Sinhala medium තියෙනවා නම් true කරන්න
    enableLanguageToggle: true,
    enableSnowEffect: true, // දවස් 4කින් පස්සේ මේක false කළ ගමන් හිම වැටෙන එකයි ❄️ button එකයි දෙකම ඉබේම අයින් වෙනවා
  },

  // === 6. Contact & Social Links ===
  contact: {
    phoneDisplay: '071 462 0408',
    phoneRaw: '071462040',
    whatsappNumber: '94714620408',     // 94 සමඟ
    email: '',
    facebookUrl: '',
    youtubeUrl: '',
    tiktokUrl: '',
  },

  // === 7. Developer Footer (හැම client කෙනෙක්ටම නොවෙනස්ව පවතී) ===
  developer: {
    label: 'Designed and developed by',
    name: 'esip.lk',
    url: 'https://esip.lk',
  },

  // === 8. Excel Export Filename ===
  exportFilePrefix: 'YCSPhysics',
};

export const activeTheme = THEME_PRESETS[siteConfig.theme.accent] || THEME_PRESETS.indigo;