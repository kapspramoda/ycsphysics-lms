export const ADMIN_TRANSLATIONS = {
  si: {
    shell: {
      portalTitle: 'Admin Portal',
      adminConsole: 'Admin Console',
      checkingAuth: 'ආරක්ෂිතව පද්ධතියට පිවිසෙමින් පවතී...',
      collapseMenu: 'Menu හකුළන්න',
      logout: 'Logout',
      searchPlaceholder: 'සොයන්න...',
      switchLangTitle: 'භාෂාව මාරු කරන්න (English / සිංහල)',
      lightMode: 'Light mode',
      darkMode: 'Dark mode',
      confirmTitle: 'තහවුරු කරන්න',
      confirmBtn: 'තහවුරු කරන්න',
      cancelBtn: 'අවලංගු කරන්න',
      logoutConfirmTitle: 'පද්ධතියෙන් ඉවත් වන්නද?',
      logoutConfirmMsg: 'ඔබගේ වත්මන් Admin සැසිය ආරක්ෂිතව අවසන් කරනු ඇත.',
      logoutConfirmBtn: 'Logout වන්න',
      palettePlaceholder: 'පිටුවක් හෝ සිසුවෙක් (නම, ID, WhatsApp අංකය) සොයන්න...',
      palettePages: 'පිටු (Pages)',
      paletteStudents: 'සිසුන්',
      paletteSearching: '(සොයමින්...)',
      paletteNoStudents: 'ගැළපෙන සිසුන් සොයාගත නොහැක.',
      paletteEmpty: 'කිසිවක් සොයාගත නොහැක.',
      nav: {
        home: 'මුල් තිරය',
        homeSub: 'Dashboard & Analytics',
        students: 'සිසුන් කළමනාකරණය',
        studentsSub: 'Students & IDs',
        classes: 'පන්ති කළමනාකරණය',
        classesSub: 'Batches & Centers',
        attendance: 'පැමිණීම',
        attendanceSub: 'Attendance Tracker',
        videos: 'වීඩියෝ පාඩම්',
        videosSub: 'Lessons & Papers',
        videosOnlySub: 'Video Lessons',
        tutes: 'නිබන්ධන',
        tutesSub: 'PDFs & Marking',
        questions: 'MCQ ප්‍රශ්න පත්‍ර',
        questionsSub: 'Online Exams',
        marks: 'ලකුණු ඇතුළත් කිරීම',
        marksSub: 'Marks & Ranks',
      },
    },
  },
  en: {
    shell: {
      portalTitle: 'Admin Portal',
      adminConsole: 'Admin Console',
      checkingAuth: 'Signing in securely...',
      collapseMenu: 'Collapse Menu',
      logout: 'Logout',
      searchPlaceholder: 'Search...',
      switchLangTitle: 'Switch Language (English / සිංහල)',
      lightMode: 'Light mode',
      darkMode: 'Dark mode',
      confirmTitle: 'Confirm Action',
      confirmBtn: 'Confirm',
      cancelBtn: 'Cancel',
      logoutConfirmTitle: 'Sign out of Admin Console?',
      logoutConfirmMsg: 'Your current admin session will be securely ended.',
      logoutConfirmBtn: 'Logout',
      palettePlaceholder: 'Search a page or student (name, ID, WhatsApp)...',
      palettePages: 'Pages',
      paletteStudents: 'Students',
      paletteSearching: '(Searching...)',
      paletteNoStudents: 'No matching students found.',
      paletteEmpty: 'Nothing found.',
      nav: {
        home: 'Dashboard',
        homeSub: 'Dashboard & Analytics',
        students: 'Students',
        studentsSub: 'Students & IDs',
        classes: 'Classes',
        classesSub: 'Batches & Centers',
        attendance: 'Attendance',
        attendanceSub: 'Attendance Tracker',
        videos: 'Video Lessons',
        videosSub: 'Lessons & Papers',
        videosOnlySub: 'Video Lessons',
        tutes: 'Tutorials',
        tutesSub: 'PDFs & Marking',
        questions: 'MCQ Papers',
        questionsSub: 'Online Exams',
        marks: 'Marks & Results',
        marksSub: 'Marks & Ranks',
      },
    },
  },
};

export function getAdminText(lang, key, fallback = '') {
  const dict = ADMIN_TRANSLATIONS[lang === 'en' ? 'en' : 'si'] || ADMIN_TRANSLATIONS.si;
  const parts = String(key || '').split('.');
  let current = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return fallback || key;
    }
  }
  return typeof current === 'string' ? current : fallback || key;
}