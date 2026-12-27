"use client";
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  Users,
  CalendarDays,
  PlaySquare,
  BookOpen,
  KeyRound,
  Megaphone,
  Trash2,
  CheckCircle2,
  XCircle,
  Copy,
  MessageCircle,
  ArrowUpRight,
  Send,
  CheckSquare,
  FileQuestion,
  BarChart3,
  RefreshCw,
  UserCheck,
  Layers,
  X,
} from 'lucide-react';
import { useAdminUI } from '@/components/admin/AdminShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const CHART_PALETTE = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
  '#8b5cf6',
  '#14b8a6',
];

const TEXT = {
  si: {
    welcome: 'ආයුබෝවන්',
    subtitle: 'පද්ධතියේ සාරාංශය සහ ඉක්මන් ක්‍රියාමාර්ග',
    refresh: 'යාවත්කාලීන කරන්න',
    refreshedToast: 'දත්ත යාවත්කාලීන කරන ලදී.',
    loadErrToast: 'දත්ත ලබාගැනීමේදී දෝෂයක් මතු විය.',
    activeStudents: 'සක්‍රිය සිසුන්',
    totalLabel: 'මුළු',
    inactiveLabel: 'අක්‍රිය',
    activeClasses: 'ක්‍රියාත්මක පන්ති',
    centersLabel: 'මධ්‍යස්ථාන',
    videosTutes: 'වීඩියෝ / නිබන්ධන',
    videosLabel: 'වීඩියෝ',
    tutesLabel: siteConfig.labels?.tutes || 'නිබන්ධන',
    pwRequests: 'මුරපද ඉල්ලීම්',
    approvalNeeded: 'අනුමැතිය අවශ්‍යයි',
    allClear: 'සියල්ල සකස් කර ඇත',
    cohortsLabel: 'කණ්ඩායම්',
    cohortName: siteConfig.labels?.cohort || 'A/L වර්ෂය',
    editorTasks: 'Editor කාර්යයන්',
    editorTasksSub: 'පැමිණීම සහ ලකුණු',
    pwSectionTitle: 'මුරපද වෙනස් කිරීමේ ඉල්ලීම්',
    pwSectionSub: 'Approve කළ විට එක් වරක් පමණක් පෙන්වන තාවකාලික මුරපදයක් සෑදේ.',
    studentFallback: 'සිසුවා',
    rejectTitle: 'ඉල්ලීම ප්‍රතික්ෂේප කරන්නද?',
    rejectBtn: 'ප්‍රතික්ෂේප කරන්න',
    tempPwCreated: 'තාවකාලික මුරපදය සකස් කරන ලදී!',
    pwRejected: 'මුරපද ඉල්ලීම ප්‍රතික්ෂේප කරන ලදී.',
    copySuccess: 'තාවකාලික මුරපදය copy කරගත්තා.',
    copyFail: 'Copy කිරීම අසාර්ථක විය. අතින් copy කරගන්න.',
    studentsByCohort: `${siteConfig.labels?.cohort || 'A/L වර්ෂය'} අනුව සිසුන්`,
    studentsByCohortSub: 'දැනට ලියාපදිංචි වී සිටින සිසුන්ගේ බෙදී යාම',
    noStudentData: 'තවම සිසුන්ගේ දත්ත නොමැත.',
    studentsCountLabel: 'සිසුන් ගණන',
    studentsByCenter: 'මධ්‍යස්ථාන අනුව සිසුන්',
    studentsByCenterSub: 'සක්‍රිය මධ්‍යස්ථාන සහ Online සිසුන්ගේ අනුපාතය',
    noCenterData: 'තවම මධ්‍යස්ථාන දත්ත නොමැත.',
    notiTitle: 'සිසුන්ට පණිවිඩ යැවීම',
    notiSub: 'තෝරාගත් කණ්ඩායමට හෝ සියලුම සිසුන්ට නිවේදන පළ කරන්න.',
    notiPlaceholder: 'ඔබගේ නිවේදනය මෙහි ටයිප් කරන්න...',
    allStudentsOpt: 'සියලුම සිසුන්ට',
    cohortOptSuffix: 'සිසුන්ට',
    posting: 'පළ කරමින්...',
    postBtn: 'පණිවිඩය පළ කරන්න',
    postedNotis: 'දැනට පළ කර ඇති පණිවිඩ',
    allStudentsBadge: 'සියලුම සිසුන්',
    deleteNotiTitle: 'පණිවිඩය ඉවත් කරන්නද?',
    deleteNotiMsg: 'මෙම පණිවිඩය සිසුන්ගේ තිරයෙන් ස්ථිරවම ඉවත් වේ.',
    deleteBtn: 'ඉවත් කරන්න',
    notiPublished: 'පණිවිඩය සාර්ථකව පළ කළා!',
    notiDeleted: 'පණිවිඩය සාර්ථකව ඉවත් කරන ලදී.',
    quickActionsTitle: 'ඉක්මන් ප්‍රවේශය (Quick Actions)',
    quickActionsSub: 'පද්ධතියේ ප්‍රධාන කළමනාකරණ අංශ',
    qaStudents: 'සිසුන්',
    qaStudentsDesc: 'ලියාපදිංචිය සහ IDs',
    qaClasses: 'පන්ති',
    qaClassesDesc: 'කාලසටහන් සහ මධ්‍යස්ථාන',
    qaAttendance: 'පැමිණීම',
    qaAttendanceDesc: 'දෛනික Attendance',
    qaVideos: 'වීඩියෝ',
    qaVideosDesc: 'පාඩම් සහ Discussions',
    qaTutes: siteConfig.labels?.tutes || 'නිබන්ධන',
    qaTutesDesc: 'PDF සහ Marking',
    qaQuestions: 'ප්‍රශ්න පත්‍ර',
    qaQuestionsDesc: 'Online MCQ විභාග',
    qaMarks: 'ලකුණු',
    qaMarksDesc: 'ප්‍රතිඵල යාවත්කාලීන කිරීම',
    tempPwTitle: 'තාවකාලික මුරපදය සූදානම්',
    tempPwSub: 'ආරක්ෂාව සඳහා මෙම මුරපදය පෙන්වන්නේ එක් වරක් පමණි.',
    sendWhatsapp: 'WhatsApp හරහා යවන්න',
    close: 'වසන්න',
  },
  en: {
    welcome: 'Welcome',
    subtitle: 'System overview and quick actions',
    refresh: 'Refresh',
    refreshedToast: 'Dashboard data refreshed.',
    loadErrToast: 'Failed to load dashboard data.',
    activeStudents: 'Active Students',
    totalLabel: 'Total',
    inactiveLabel: 'Inactive',
    activeClasses: 'Active Classes',
    centersLabel: 'Centers',
    videosTutes: 'Videos / Tutorials',
    videosLabel: 'Videos',
    tutesLabel: siteConfig.labels?.tutesEn || 'Tutorials',
    pwRequests: 'Password Requests',
    approvalNeeded: 'Approval required',
    allClear: 'All caught up',
    cohortsLabel: 'Batches',
    cohortName: siteConfig.labels?.cohortEn || 'A/L Year / Batch',
    editorTasks: 'Editor Tools',
    editorTasksSub: 'Attendance & Marks',
    pwSectionTitle: 'Password Reset Requests',
    pwSectionSub: 'Approving generates a one-time temporary password.',
    studentFallback: 'Student',
    rejectTitle: 'Reject this request?',
    rejectBtn: 'Reject',
    tempPwCreated: 'Temporary password generated!',
    pwRejected: 'Password reset request rejected.',
    copySuccess: 'Temporary password copied.',
    copyFail: 'Failed to copy. Please copy manually.',
    studentsByCohort: `Students by ${siteConfig.labels?.cohortEn || 'Batch'}`,
    studentsByCohortSub: 'Distribution of registered students',
    noStudentData: 'No student data yet.',
    studentsCountLabel: 'Students',
    studentsByCenter: 'Students by Center',
    studentsByCenterSub: 'Ratio of physical centers and online students',
    noCenterData: 'No center data yet.',
    notiTitle: 'Student Announcements',
    notiSub: 'Publish announcements to a specific batch or all students.',
    notiPlaceholder: 'Type your announcement here...',
    allStudentsOpt: 'All Students',
    cohortOptSuffix: 'Students',
    posting: 'Publishing...',
    postBtn: 'Publish Notice',
    postedNotis: 'Published Notices',
    allStudentsBadge: 'All Students',
    deleteNotiTitle: 'Delete announcement?',
    deleteNotiMsg: 'This notice will be permanently removed from student dashboards.',
    deleteBtn: 'Delete',
    notiPublished: 'Announcement published!',
    notiDeleted: 'Announcement deleted.',
    quickActionsTitle: 'Quick Actions',
    quickActionsSub: 'Core management modules',
    qaStudents: 'Students',
    qaStudentsDesc: 'Registration & IDs',
    qaClasses: 'Classes',
    qaClassesDesc: 'Schedules & Centers',
    qaAttendance: 'Attendance',
    qaAttendanceDesc: 'Daily Tracker',
    qaVideos: 'Videos',
    qaVideosDesc: 'Lessons & Discussions',
    qaTutes: siteConfig.labels?.tutesEn || 'Tutorials',
    qaTutesDesc: 'PDFs & Marking',
    qaQuestions: 'MCQ Papers',
    qaQuestionsDesc: 'Online MCQ Exams',
    qaMarks: 'Marks',
    qaMarksDesc: 'Results & Leaderboards',
    tempPwTitle: 'Temporary Password Ready',
    tempPwSub: 'For security, this password is shown only once.',
    sendWhatsapp: 'Send via WhatsApp',
    close: 'Close',
  },
};

function formatWhatsAppPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `94${digits.slice(1)}`;
  return digits;
}

function formatDateTime(dateValue) {
  if (!dateValue) return '';
  try {
    return new Date(dateValue).toLocaleString('en-LK', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function AdminDashboard() {
  const router = useRouter();
  const { adminRole, isDarkMode, toast, confirmAction, refreshBatches, lang } = useAdminUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];
  const isAdmin = adminRole === 'Admin';

  const [loadingData, setLoadingData] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [videosCount, setVideosCount] = useState(0);
  const [tutesCount, setTutesCount] = useState(0);
  const [pwRequests, setPwRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Notification Composer
  const [notiMessage, setNotiMessage] = useState('');
  const [notiGroup, setNotiGroup] = useState('All');
  const [notiLoading, setNotiLoading] = useState(false);

  // Password Reset Modal (One-time temp password display)
  const [tempPwModal, setTempPwModal] = useState(null);
  const [pwActionId, setPwActionId] = useState(null);

  const loadDashboardData = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoadingData(true);

      try {
        const requests = [
          fetch('/api/users?year=All', { cache: 'no-store' }),
          fetch('/api/classes', { cache: 'no-store' }),
        ];

        if (isAdmin) {
          requests.push(
            fetch('/api/forgot-password', { cache: 'no-store' }),
            fetch('/api/notifications?year=All', { cache: 'no-store' }),
            siteConfig.features.enableVideos
              ? fetch('/api/videos?admin=true', { cache: 'no-store' })
              : Promise.resolve(null),
            siteConfig.features.enableTutes
              ? fetch('/api/tutes?admin=true', { cache: 'no-store' })
              : Promise.resolve(null)
          );
        }

        const results = await Promise.allSettled(requests);

        if (results[0]?.status === 'fulfilled' && results[0].value?.ok) {
          const data = await results[0].value.json().catch(() => ({}));
          setStudents(Array.isArray(data.users) ? data.users : []);
        }

        if (results[1]?.status === 'fulfilled' && results[1].value?.ok) {
          const data = await results[1].value.json().catch(() => ({}));
          setClasses(Array.isArray(data.classes) ? data.classes : []);
        }

        if (isAdmin) {
          if (results[2]?.status === 'fulfilled' && results[2].value?.ok) {
            const data = await results[2].value.json().catch(() => ({}));
            setPwRequests(Array.isArray(data.requests) ? data.requests : []);
          }
          if (results[3]?.status === 'fulfilled' && results[3].value?.ok) {
            const data = await results[3].value.json().catch(() => ({}));
            setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
          }
          if (results[4]?.status === 'fulfilled' && results[4].value?.ok) {
            const data = await results[4].value.json().catch(() => ({}));
            setVideosCount(Array.isArray(data.videos) ? data.videos.length : 0);
          }
          if (results[5]?.status === 'fulfilled' && results[5].value?.ok) {
            const data = await results[5].value.json().catch(() => ({}));
            setTutesCount(Array.isArray(data.tutes) ? data.tutes.length : 0);
          }
        }

        if (isManual) {
          refreshBatches();
          toast(L.refreshedToast, 'success');
        }
      } catch (error) {
        console.error('Dashboard load error:', error);
        toast(L.loadErrToast, 'error');
      } finally {
        setLoadingData(false);
        setRefreshing(false);
      }
    },
    [isAdmin, refreshBatches, toast, L.refreshedToast, L.loadErrToast]
  );

  useEffect(() => {
    loadDashboardData(false);
  }, [loadDashboardData]);

  // Derived Statistics
  const stats = useMemo(() => {
    const activeStudents = students.filter((s) => s.status !== 'Inactive').length;
    const inactiveStudents = students.length - activeStudents;

    const byCohort = {};
    const byCenter = {};
    students.forEach((s) => {
      const cohort = String(s.alYear || 'Other').trim() || 'Other';
      const center = String(s.center || 'Online').trim() || 'Online';
      byCohort[cohort] = (byCohort[cohort] || 0) + 1;
      byCenter[center] = (byCenter[center] || 0) + 1;
    });

    const uniqueCentersCount = new Set([
      ...Object.keys(byCenter),
      ...classes.map((c) => String(c.center || '').trim()).filter(Boolean),
    ]).size;

    const cohorts = [
      ...new Set([
        ...(siteConfig.defaultCohorts || []),
        ...classes.map((c) => String(c.alYear || '').trim()).filter(Boolean),
        ...Object.keys(byCohort).filter((k) => k !== 'Other'),
      ]),
    ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    return {
      totalStudents: students.length,
      activeStudents,
      inactiveStudents,
      activeClasses: classes.length,
      uniqueCentersCount,
      byCohort,
      byCenter,
      cohorts,
    };
  }, [students, classes]);

  // Charts Data & Theme Options
  const tickColor = isDarkMode ? '#94a3b8' : '#64748b';
  const gridColor = isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';

  const cohortLabels = Object.keys(stats.byCohort).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true })
  );
  const cohortChartData = {
    labels: cohortLabels,
    datasets: [
      {
        label: L.studentsCountLabel,
        data: cohortLabels.map((k) => stats.byCohort[k]),
        backgroundColor: activeTheme.accentHex,
        borderRadius: 8,
        maxBarThickness: 48,
      },
    ],
  };

  const cohortChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDarkMode ? '#0f172a' : '#1e293b',
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: tickColor, font: { family: 'inherit', weight: '600' } },
      },
      y: {
        beginAtZero: true,
        ticks: { color: tickColor, precision: 0, font: { family: 'inherit' } },
        grid: { color: gridColor },
      },
    },
  };

  const centerEntries = Object.entries(stats.byCenter).sort((a, b) => b[1] - a[1]);
  const centerChartData = {
    labels: centerEntries.map(([name]) => name),
    datasets: [
      {
        data: centerEntries.map(([, count]) => count),
        backgroundColor: centerEntries.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]),
        borderWidth: 0,
        hoverOffset: 6,
      },
    ],
  };

  const centerChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '66%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: tickColor,
          padding: 14,
          usePointStyle: true,
          pointStyleWidth: 8,
          font: { family: 'inherit', size: 12, weight: '500' },
        },
      },
      tooltip: {
        backgroundColor: isDarkMode ? '#0f172a' : '#1e293b',
        padding: 10,
        cornerRadius: 8,
      },
    },
  };

  // Password Request Actions
  const handlePwAction = async (requestItem, action) => {
    if (action === 'Reject') {
      const ok = await confirmAction({
        title: L.rejectTitle,
        message:
          lang === 'en'
            ? `Reject password reset request for ${requestItem.studentName || requestItem.phone}?`
            : `${requestItem.studentName || requestItem.phone} ගේ මුරපද ඉල්ලීම ප්‍රතික්ෂේප කරනු ඇත.`,
        confirmText: L.rejectBtn,
        danger: true,
      });
      if (!ok) return;
    }

    setPwActionId(requestItem._id);
    try {
      const res = await fetch('/api/forgot-password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: requestItem._id, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Action failed.');
      }

      setPwRequests((prev) => prev.filter((item) => item._id !== requestItem._id));

      if (action === 'Approve' && data.password) {
        setTempPwModal({
          studentName: requestItem.studentName || L.studentFallback,
          phone: data.phone || requestItem.phone,
          tempPassword: data.password,
        });
        toast(L.tempPwCreated, 'success');
      } else {
        toast(L.pwRejected, 'info');
      }
    } catch (error) {
      toast(error.message || 'An error occurred.', 'error');
    } finally {
      setPwActionId(null);
    }
  };

  const handleCopyTempPw = async () => {
    if (!tempPwModal?.tempPassword) return;
    try {
      await navigator.clipboard.writeText(tempPwModal.tempPassword);
      toast(L.copySuccess, 'success');
    } catch {
      toast(L.copyFail, 'error');
    }
  };

  // Notifications Actions
  const handleNotificationSubmit = async (e) => {
    e.preventDefault();
    if (!notiMessage.trim()) return;
    setNotiLoading(true);
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: notiMessage.trim(), alYear: notiGroup }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to publish.');

      toast(data.message || L.notiPublished, 'success');
      setNotiMessage('');

      const listRes = await fetch('/api/notifications?year=All', { cache: 'no-store' });
      if (listRes.ok) {
        const listData = await listRes.json().catch(() => ({}));
        setNotifications(Array.isArray(listData.notifications) ? listData.notifications : []);
      }
    } catch (error) {
      toast(error.message || 'Error publishing notice.', 'error');
    } finally {
      setNotiLoading(false);
    }
  };

  const handleDeleteNotification = async (id) => {
    const ok = await confirmAction({
      title: L.deleteNotiTitle,
      message: L.deleteNotiMsg,
      confirmText: L.deleteBtn,
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch('/api/notifications', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Delete failed.');

      setNotifications((prev) => prev.filter((n) => n._id !== id));
      toast(L.notiDeleted, 'success');
    } catch (error) {
      toast(error.message || 'Error deleting notice.', 'error');
    }
  };

  const quickActions = useMemo(
    () =>
      [
        { href: '/admin/students', title: L.qaStudents, desc: L.qaStudentsDesc, icon: Users, show: isAdmin },
        { href: '/admin/classes', title: L.qaClasses, desc: L.qaClassesDesc, icon: CalendarDays, show: isAdmin },
        { href: '/admin/attendance', title: L.qaAttendance, desc: L.qaAttendanceDesc, icon: CheckSquare, show: siteConfig.features.enableAttendance },
        { href: '/admin/videos', title: L.qaVideos, desc: L.qaVideosDesc, icon: PlaySquare, show: isAdmin && siteConfig.features.enableVideos },
        { href: '/admin/tutes', title: L.qaTutes, desc: L.qaTutesDesc, icon: BookOpen, show: isAdmin && siteConfig.features.enableTutes },
        { href: '/admin/questions', title: L.qaQuestions, desc: L.qaQuestionsDesc, icon: FileQuestion, show: isAdmin && siteConfig.features.enableOnlineExams },
        { href: '/admin/marks', title: L.qaMarks, desc: L.qaMarksDesc, icon: BarChart3, show: siteConfig.features.enableMarks },
      ].filter((item) => item.show),
    [isAdmin, L]
  );

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {L.welcome}, {adminRole === 'Editor' ? 'Editor' : siteConfig.teacherName || 'Admin'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {siteConfig.brandName} LMS — {L.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadDashboardData(true)}
          disabled={refreshing}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {L.refresh}
        </button>
      </div>

      {/* KPI Summary Cards */}
      {loadingData ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`${cardBase} p-5 space-y-3 animate-pulse`}>
              <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-8 w-16 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-32 rounded bg-slate-100 dark:bg-slate-800/60" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className={`${cardBase} p-4 sm:p-5`}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.activeStudents}</span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${activeTheme.primarySoftBg} ${activeTheme.primaryText}`}>
                <UserCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {stats.activeStudents}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {L.totalLabel} {stats.totalStudents} · {L.inactiveLabel} {stats.inactiveStudents}
            </p>
          </div>

          <div className={`${cardBase} p-4 sm:p-5`}>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.activeClasses}</span>
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <CalendarDays className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {stats.activeClasses}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {L.centersLabel} {stats.uniqueCentersCount}
            </p>
          </div>

          {isAdmin ? (
            <>
              <div className={`${cardBase} p-4 sm:p-5`}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.videosTutes}</span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <PlaySquare className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {videosCount + tutesCount}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {L.videosLabel} {videosCount} · {L.tutesLabel} {tutesCount}
                </p>
              </div>

              <div className={`${cardBase} p-4 sm:p-5 ${pwRequests.length > 0 ? 'border-amber-300 dark:border-amber-500/40' : ''}`}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.pwRequests}</span>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${pwRequests.length > 0 ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                    <KeyRound className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {pwRequests.length}
                </p>
                <p className={`text-xs mt-1 ${pwRequests.length > 0 ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-slate-500 dark:text-slate-400'}`}>
                  {pwRequests.length > 0 ? L.approvalNeeded : L.allClear}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className={`${cardBase} p-4 sm:p-5`}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.cohortsLabel}</span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {Object.keys(stats.byCohort).length}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {L.cohortName}
                </p>
              </div>

              <div className={`${cardBase} p-4 sm:p-5`}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.editorTasks}</span>
                  <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <CheckSquare className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  2
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {L.editorTasksSub}
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Pending Password Requests (Admin only) */}
      {isAdmin && pwRequests.length > 0 && (
        <section className={`${cardBase} p-5 sm:p-6 border-amber-300/80 dark:border-amber-500/30`}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {L.pwSectionTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {L.pwSectionSub}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
              {pwRequests.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {pwRequests.map((req) => (
              <div
                key={req._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-white/5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {req.studentName || L.studentFallback}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                    {req.phone}
                    {req.date ? ` · ${formatDateTime(req.date)}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={pwActionId === req._id}
                    onClick={() => handlePwAction(req, 'Approve')}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={pwActionId === req._id}
                    onClick={() => handlePwAction(req, 'Reject')}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-xs font-semibold transition disabled:opacity-60"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className={`${cardBase} p-5 sm:p-6 xl:col-span-7 flex flex-col`}>
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {L.studentsByCohort}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {L.studentsByCohortSub}
            </p>
          </div>
          <div className="h-64 w-full">
            {cohortLabels.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                {L.noStudentData}
              </div>
            ) : (
              <Bar data={cohortChartData} options={cohortChartOptions} />
            )}
          </div>
        </div>

        <div className={`${cardBase} p-5 sm:p-6 xl:col-span-5 flex flex-col`}>
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {L.studentsByCenter}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {L.studentsByCenterSub}
            </p>
          </div>
          <div className="h-64 w-full">
            {centerEntries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                {L.noCenterData}
              </div>
            ) : (
              <Doughnut data={centerChartData} options={centerChartOptions} />
            )}
          </div>
        </div>
      </div>

      {/* Announcements + Quick Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {isAdmin && siteConfig.features.enableNotifications && (
          <section className={`${cardBase} p-5 sm:p-6 xl:col-span-7 flex flex-col`}>
            <div className="flex items-center gap-2.5 mb-4">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${activeTheme.primarySoftBg} ${activeTheme.primaryText}`}>
                <Megaphone className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {L.notiTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {L.notiSub}
                </p>
              </div>
            </div>

            <form onSubmit={handleNotificationSubmit} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  required
                  value={notiMessage}
                  onChange={(e) => setNotiMessage(e.target.value)}
                  placeholder={L.notiPlaceholder}
                  className={`flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`}
                />
                <select
                  value={notiGroup}
                  onChange={(e) => setNotiGroup(e.target.value)}
                  className={`sm:w-44 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 transition ${activeTheme.ringFocus}`}
                >
                  <option value="All">{L.allStudentsOpt}</option>
                  {stats.cohorts.map((yr) => (
                    <option key={yr} value={yr}>{yr} {L.cohortOptSuffix}</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={notiLoading}
                className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition disabled:opacity-60 ${activeTheme.primaryBg}`}
              >
                <Send className="w-4 h-4" />
                {notiLoading ? L.posting : L.postBtn}
              </button>
            </form>

            {notifications.length > 0 && (
              <div className="mt-5 pt-5 border-t border-slate-200/80 dark:border-white/10">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                  {L.postedNotis} ({notifications.length})
                </p>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                  {notifications.map((noti) => (
                    <div
                      key={noti._id}
                      className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-white/5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                            {noti.alYear === 'All' ? L.allStudentsBadge : noti.alYear}
                          </span>
                          {noti.date && (
                            <span className="text-[11px] text-slate-400">{formatDateTime(noti.date)}</span>
                          )}
                        </div>
                        <p className="text-sm text-slate-800 dark:text-slate-200 break-words leading-relaxed">
                          {noti.message}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteNotification(noti._id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition shrink-0"
                        title={L.deleteBtn}
                        aria-label="Delete notification"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <section className={`${cardBase} p-5 sm:p-6 ${isAdmin && siteConfig.features.enableNotifications ? 'xl:col-span-5' : 'xl:col-span-12'}`}>
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {L.quickActionsTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {L.quickActionsSub}
            </p>
          </div>

          <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAdmin && siteConfig.features.enableNotifications ? '' : 'lg:grid-cols-3'} gap-3`}>
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.href}
                  type="button"
                  onClick={() => router.push(action.href)}
                  className="group flex items-start gap-3 p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm transition text-left"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${activeTheme.primarySoftBg} ${activeTheme.primaryText}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {action.title}
                      </p>
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition shrink-0" />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {action.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* One-Time Temporary Password Modal */}
      {tempPwModal && (
        <div
          className="fixed inset-0 z-[115] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setTempPwModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl p-6 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {L.tempPwTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {L.tempPwSub}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTempPwModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-white/10 space-y-2 mb-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {L.studentFallback}: <span className="font-semibold text-slate-900 dark:text-white">{tempPwModal.studentName}</span>
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                WhatsApp: <span className="font-mono font-semibold text-slate-900 dark:text-white">{tempPwModal.phone}</span>
              </p>
              <div className="pt-2 flex items-center justify-between gap-2">
                <code className="text-lg font-bold tracking-wider text-emerald-600 dark:text-emerald-400">
                  {tempPwModal.tempPassword}
                </code>
                <button
                  type="button"
                  onClick={handleCopyTempPw}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href={`https://wa.me/${formatWhatsAppPhone(tempPwModal.phone)}?text=${encodeURIComponent(
                  lang === 'en'
                    ? `Hello, your temporary password for ${siteConfig.brandName} LMS has been approved.\n\nTemporary Password: ${tempPwModal.tempPassword}\n\nPlease log in and set a new password from Settings.`
                    : `ආයුබෝවන්, ${siteConfig.brandName} LMS පද්ධතිය සඳහා ඔබගේ තාවකාලික මුරපදය අනුමත කර ඇත.\n\nතාවකාලික මුරපදය: ${tempPwModal.tempPassword}\n\nකරුණාකර පද්ධතියට පිවිස සැකසුම් වෙතින් නව මුරපදයක් සකස් කරගන්න.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
              >
                <MessageCircle className="w-4 h-4" />
                {L.sendWhatsapp}
              </a>
              <button
                type="button"
                onClick={() => setTempPwModal(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                {L.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}