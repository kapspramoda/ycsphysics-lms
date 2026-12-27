"use client";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import {
  Megaphone,
  PlaySquare,
  Laptop,
  BookOpen,
  FileText,
  BarChart3,
  Building2,
  Globe,
  Target,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Sparkles,
  ArrowUpRight,
  CreditCard,
  Trophy,
  CalendarClock,
  TrendingUp,
  TrendingDown,
  Award,
  Timer,
  Play,
  Pause,
  RotateCcw,
  X,
  Clock,
  MapPin,
  ExternalLink,
  CheckSquare,
  Download,
} from 'lucide-react';
import StudentShell, { useStudentUI } from '@/components/student/StudentShell';
import StudentQRCard from '@/components/student/StudentQRCard';
import { siteConfig, activeTheme } from '@/config/siteConfig';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const DASH_TEXT = {
  si: {
    noticeTitle: 'විශේෂ පණිවිඩයයි',
    welcome: 'ආයුබෝවන්',
    welcomeSub: 'අද දවසේ ඔබේ අධ්‍යයන ඉලක්ක සාර්ථකව සම්පූර්ණ කරමු.',
    studentBadge: 'සිසුවා',
    centerSuffix: 'මධ්‍යස්ථානය',
    showIdCard: 'Digital ID Card',
    kpiAttendance: 'මේ මාසයේ පැමිණීම',
    kpiDays: 'දින',
    kpiLatest: 'අවසන් විභාග ලකුණු',
    kpiClassHigh: 'පන්තියේ වැඩිම',
    kpiRank: 'ස්ථානය',
    kpiOverall: 'මුළු සාමාන්‍යය',
    kpiPapers: 'පත්‍ර',
    kpiCountdown: 'විභාගයට තව',
    kpiDaysLeft: 'දින',
    targetTitle: 'ඉලක්කගත A සාමාර්ථය (75%+)',
    targetReached: '🎉 ඔබ දැනටමත් A ඉලක්කය සපුරා ඇත!',
    targetRemaining: 'ඉලක්කයට තව',
    badgesTitle: 'ඔබේ ජයග්‍රහණ (Badges)',
    badgeAGrade: 'A-Grade Achiever',
    badgeTop3: 'Top 3 Performer',
    badgeAttend: 'Regular Student',
    badgeStarter: 'Active Learner',
    nextClassTitle: 'ඊළඟ පන්ති කාලසටහන',
    noClasses: 'ඔබේ කණ්ඩායම සඳහා දැනට කාලසටහන් නොමැත.',
    latestUploadsTitle: 'අලුතින්ම එක් කළ පාඩම්',
    noUploads: 'දැනට අලුත් පාඩම් නොමැත.',
    openVideo: 'නරඹන්න',
    openPdf: 'PDF බලන්න',
    cards: {
      videos: 'වීඩියෝ පාඩම්',
      videosSub: 'සිද්ධාන්ත / Revision',
      exam: 'Online විභාග',
      examSub: 'MCQ ප්‍රශ්න පත්‍ර',
      tutes: siteConfig.labels?.tutes || 'නිබන්ධන',
      tutesSub: 'PDF / Marking',
      paperDiscussion: 'Paper Discussions',
      paperDiscussionSub: 'Past Papers / Model',
      marks: 'ප්‍රගති වාර්තාව',
      marksSub: 'මගේ ලකුණු සහ ප්‍රස්ථාර',
    },
    physicalMarks: 'පන්ති කාමරයේ ලකුණු',
    onlineMarks: 'Online ලකුණු',
    average: 'සාමාන්‍යය',
    noData: 'දත්ත නැත',
    scoreLabel: 'ලකුණු (%)',
    onlineScoreLabel: 'Online ලකුණු (%)',
    plannerTitle: 'මගේ වැඩ සැලැස්ම (Study Planner)',
    plannerPlaceholder: 'අද දවසේ කළ යුතු වැඩක්...',
    addBtn: 'එකතු කරන්න',
    completedCount: 'අවසන් කළා',
    emptyTodos: 'තවමත් වැඩ සැලසුම් කර නොමැත. අද ඉලක්කයක් එකතු කරන්න!',
    pomodoroTitle: 'Focus Timer (25 min)',
    pomodoroSub: 'අවධානයෙන් පාඩම් කරන්න',
    start: 'ආරම්භ කරන්න',
    pause: 'නවත්වන්න',
    reset: 'Reset',
    idModalTitle: 'OFFICIAL STUDENT ID CARD',
    saveQr: 'Save QR',
    close: 'වසන්න',
  },
  en: {
    noticeTitle: 'Special Announcement',
    welcome: 'Welcome back',
    welcomeSub: "Let's plan and crush your study goals today.",
    studentBadge: 'Student',
    centerSuffix: 'Center',
    showIdCard: 'Digital ID Card',
    kpiAttendance: 'Monthly Attendance',
    kpiDays: 'Days',
    kpiLatest: 'Latest Exam Score',
    kpiClassHigh: 'Class Highest',
    kpiRank: 'Rank',
    kpiOverall: 'Overall Average',
    kpiPapers: 'Papers',
    kpiCountdown: 'Exam Countdown',
    kpiDaysLeft: 'Days',
    targetTitle: 'Target A-Grade Goal (75%+)',
    targetReached: '🎉 You have reached the A-Grade target!',
    targetRemaining: 'to reach target',
    badgesTitle: 'Achievements & Badges',
    badgeAGrade: 'A-Grade Achiever',
    badgeTop3: 'Top 3 Performer',
    badgeAttend: 'Regular Student',
    badgeStarter: 'Active Learner',
    nextClassTitle: 'Your Class Schedule',
    noClasses: 'No schedules found for your batch.',
    latestUploadsTitle: 'Latest Uploads',
    noUploads: 'No recent uploads yet.',
    openVideo: 'Watch',
    openPdf: 'Open PDF',
    cards: {
      videos: 'Video Lessons',
      videosSub: 'Theory / Revision',
      exam: 'Online Exams',
      examSub: 'MCQ Papers',
      tutes: siteConfig.labels?.tutesEn || 'Tutorials',
      tutesSub: 'PDFs / Marking',
      paperDiscussion: 'Paper Discussions',
      paperDiscussionSub: 'Past & Model Papers',
      marks: 'Progress Report',
      marksSub: 'My Marks & Charts',
    },
    physicalMarks: 'Classroom Marks',
    onlineMarks: 'Online Exam Marks',
    average: 'Average',
    noData: 'No data yet',
    scoreLabel: 'Score (%)',
    onlineScoreLabel: 'Online Score (%)',
    plannerTitle: 'My Study Planner',
    plannerPlaceholder: 'Add a study task for today...',
    addBtn: 'Add Task',
    completedCount: 'Completed',
    emptyTodos: 'No tasks planned yet. Add your first study goal for today!',
    pomodoroTitle: 'Focus Timer (25 min)',
    pomodoroSub: 'Stay focused without distractions',
    start: 'Start',
    pause: 'Pause',
    reset: 'Reset',
    idModalTitle: 'OFFICIAL STUDENT ID CARD',
    saveQr: 'Save QR',
    close: 'Close',
  },
};

function getDaysUntilExam(alYear) {
  const yr = parseInt(String(alYear || '').replace(/\D/g, ''), 10);
  if (!yr || yr < 2024) return null;
  const target = new Date(yr, 7, 1);
  const now = new Date();
  const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

function StudentDashboardContent() {
  const router = useRouter();
  const { user, avatar, isDarkMode, lang } = useStudentUI();
  const L = DASH_TEXT[lang === 'en' ? 'en' : 'si'];

  const [todos, setTodos] = useState([]);
  const [newTodo, setNewTodo] = useState('');
  const [showIdModal, setShowIdModal] = useState(false);
  const idCardQrRef = useRef(null);

  // Pomodoro Timer (25 mins = 1500s)
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Dashboard Data States
  const [systemNotification, setSystemNotification] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [allMarks, setAllMarks] = useState([]);
  const [attendanceStats, setAttendanceStats] = useState({ present: 0, total: 0 });
  const [myClasses, setMyClasses] = useState([]);
  const [latestUploads, setLatestUploads] = useState([]);

  const downloadMyQr = () => {
    const canvas = idCardQrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const qrVal = String(user?.studentId || user?.email || user?.username || 'student').trim();
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `${siteConfig.brandShortCode || 'LMS'}-QR-${qrVal}.png`;
    link.click();
  };

  // Load & Persist Todos
  useEffect(() => {
    try {
      const storedTodos = localStorage.getItem('userTodos');
      if (storedTodos) setTodos(JSON.parse(storedTodos));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('userTodos', JSON.stringify(todos));
    } catch {
      // ignore
    }
  }, [todos]);

  // Pomodoro Countdown Effect
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  // Parallel Non-Blocking Data Fetch
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoadingData(true);

    const identifier = user.email || user.username || '';
    const currentMonth = new Date().toISOString().slice(0, 7);

    Promise.allSettled([
      fetch(`/api/notifications?year=${encodeURIComponent(user.alYear || 'All')}`, { cache: 'no-store' }),
      fetch(`/api/marks?email=${encodeURIComponent(identifier)}`, { cache: 'no-store' }),
      fetch(`/api/attendance?month=${encodeURIComponent(currentMonth)}&year=${encodeURIComponent(user.alYear || '')}`, { cache: 'no-store' }),
      fetch('/api/classes', { cache: 'no-store' }),
      fetch(`/api/videos?alYear=${encodeURIComponent(user.alYear || '')}`, { cache: 'no-store' }),
      fetch(`/api/tutes?alYear=${encodeURIComponent(user.alYear || '')}`, { cache: 'no-store' }),
    ])
      .then(async ([notiRes, marksRes, attRes, clsRes, vidRes, tutRes]) => {
        if (cancelled) return;

        if (notiRes.status === 'fulfilled' && notiRes.value.ok) {
          const d = await notiRes.value.json().catch(() => ({}));
          if (d.notification?.message) setSystemNotification(d.notification.message);
        }

        if (marksRes.status === 'fulfilled' && marksRes.value.ok) {
          const d = await marksRes.value.json().catch(() => ({}));
          setAllMarks(Array.isArray(d.marks) ? d.marks : []);
        }

        if (attRes.status === 'fulfilled' && attRes.value.ok) {
          const d = await attRes.value.json().catch(() => ({}));
          const recs = Array.isArray(d.records)
            ? d.records.filter((r) => r.email === identifier)
            : [];
          const present = recs.filter((r) => r.status === 'Present').length;
          setAttendanceStats({ present, total: recs.length });
        }

        if (clsRes.status === 'fulfilled' && clsRes.value.ok) {
          const d = await clsRes.value.json().catch(() => ({}));
          const list = Array.isArray(d.classes) ? d.classes : [];
          const filtered = list.filter(
            (c) =>
              String(c.alYear) === String(user.alYear) &&
              (!user.center || String(c.center).toLowerCase() === String(user.center).toLowerCase())
          );
          setMyClasses((filtered.length > 0 ? filtered : list.filter((c) => String(c.alYear) === String(user.alYear))).slice(0, 3));
        }

        const uploads = [];
        if (vidRes.status === 'fulfilled' && vidRes.value.ok) {
          const d = await vidRes.value.json().catch(() => ({}));
          const vids = Array.isArray(d.videos) ? d.videos.slice(0, 2) : [];
          vids.forEach((v) => uploads.push({ type: 'video', id: v._id, title: v.title, sub: v.lessonName || 'Video', href: '/videos' }));
        }
        if (tutRes.status === 'fulfilled' && tutRes.value.ok) {
          const d = await tutRes.value.json().catch(() => ({}));
          const tuts = Array.isArray(d.tutes) ? d.tutes.slice(0, 2) : [];
          tuts.forEach((t) => uploads.push({ type: 'tute', id: t._id, title: t.title, sub: t.category || 'PDF', href: '/tutes' }));
        }
        setLatestUploads(uploads.slice(0, 4));
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Derived Analytics
  const physicalMarks = useMemo(() => allMarks.filter((m) => m.examType !== 'Online'), [allMarks]);
  const onlineMarks = useMemo(() => allMarks.filter((m) => m.examType === 'Online'), [allMarks]);

  const physicalAvg = useMemo(() => {
    if (!physicalMarks.length) return 0;
    return Math.round(physicalMarks.reduce((s, m) => s + Number(m.score || 0), 0) / physicalMarks.length);
  }, [physicalMarks]);

  const onlineAvg = useMemo(() => {
    if (!onlineMarks.length) return 0;
    return Math.round(onlineMarks.reduce((s, m) => s + Number(m.score || 0), 0) / onlineMarks.length);
  }, [onlineMarks]);

  const overallAvg = useMemo(() => {
    if (!allMarks.length) return 0;
    return Math.round(allMarks.reduce((s, m) => s + Number(m.score || 0), 0) / allMarks.length);
  }, [allMarks]);

  const latestMark = allMarks[0] || null;
  const scoreTrend = useMemo(() => {
    if (allMarks.length < 2) return null;
    return Math.round(Number(allMarks[0].score || 0) - Number(allMarks[1].score || 0));
  }, [allMarks]);

  const attendancePct =
    attendanceStats.total > 0
      ? Math.round((attendanceStats.present / attendanceStats.total) * 100)
      : 0;

  const daysLeft = useMemo(() => getDaysUntilExam(user?.alYear), [user?.alYear]);
  const targetProgress = Math.min(100, Math.round((overallAvg / 75) * 100));

  // Achievement Badges
  const badges = useMemo(() => {
    const list = [];
    if (allMarks.some((m) => Number(m.score) >= 75)) {
      list.push({ label: L.badgeAGrade, color: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30' });
    }
    if (allMarks.some((m) => m.rank && m.rank <= 3)) {
      list.push({ label: L.badgeTop3, color: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30' });
    }
    if (attendanceStats.total > 0 && attendancePct >= 80) {
      list.push({ label: L.badgeAttend, color: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30' });
    }
    if (list.length === 0) {
      list.push({ label: L.badgeStarter, color: `${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}` });
    }
    return list;
  }, [allMarks, attendanceStats.total, attendancePct, L]);

  // Charts
  const tickColor = isDarkMode ? '#94a3b8' : '#64748b';
  const gridColor = isDarkMode ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';

  const physicalChartData = useMemo(
    () => ({
      labels: physicalMarks.length > 0 ? [...physicalMarks].reverse().map((m) => m.paperName) : [L.noData],
      datasets: [
        {
          label: L.scoreLabel,
          data: physicalMarks.length > 0 ? [...physicalMarks].reverse().map((m) => m.score) : [0],
          borderColor: activeTheme.accentHex,
          backgroundColor: isDarkMode ? 'rgba(99, 102, 241, 0.22)' : 'rgba(99, 102, 241, 0.12)',
          borderWidth: 2.5,
          pointBackgroundColor: '#f59e0b',
          pointRadius: 4,
          fill: true,
          tension: 0.4,
        },
      ],
    }),
    [physicalMarks, isDarkMode, L.noData, L.scoreLabel]
  );

  const onlineChartData = useMemo(
    () => ({
      labels: onlineMarks.length > 0 ? [...onlineMarks].reverse().map((m) => m.paperName) : [L.noData],
      datasets: [
        {
          label: L.onlineScoreLabel,
          data: onlineMarks.length > 0 ? [...onlineMarks].reverse().map((m) => m.score) : [0],
          borderColor: '#10b981',
          backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.2)' : 'rgba(16, 185, 129, 0.12)',
          borderWidth: 2.5,
          pointBackgroundColor: '#f59e0b',
          pointRadius: 4,
          fill: true,
          tension: 0.4,
        },
      ],
    }),
    [onlineMarks, isDarkMode, L.noData, L.onlineScoreLabel]
  );

  const chartOptions = useMemo(
    () => ({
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
        y: { min: 0, max: 100, ticks: { color: tickColor, stepSize: 25 }, grid: { color: gridColor } },
        x: { ticks: { color: tickColor }, grid: { display: false } },
      },
    }),
    [isDarkMode, tickColor, gridColor]
  );

  const handleAddTodo = (e) => {
    e.preventDefault();
    if (!newTodo.trim()) return;
    setTodos((prev) => [{ id: Date.now(), text: newTodo.trim(), completed: false }, ...prev]);
    setNewTodo('');
  };

  const toggleTodo = (id) =>
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  const deleteTodo = (id) => setTodos((prev) => prev.filter((t) => t.id !== id));

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const userClasses = user?.classTypes || ['Theory'];
  const quickCards = [
    {
      href: '/videos',
      title: L.cards.videos,
      sub: L.cards.videosSub,
      icon: PlaySquare,
      accent: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/15 border-t-rose-500',
      show:
        siteConfig.features?.enableVideos !== false &&
        (userClasses.includes('Theory') || userClasses.includes('Revision')),
    },
    {
      href: '/exam',
      title: L.cards.exam,
      sub: L.cards.examSub,
      icon: Laptop,
      accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/15 border-t-indigo-500',
      show: siteConfig.features?.enableOnlineExams !== false,
    },
    {
      href: '/tutes',
      title: L.cards.tutes,
      sub: L.cards.tutesSub,
      icon: BookOpen,
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 border-t-emerald-500',
      show: siteConfig.features?.enableTutes !== false,
    },
    {
      href: '/paper-discussion',
      title: L.cards.paperDiscussion,
      sub: L.cards.paperDiscussionSub,
      icon: FileText,
      accent: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/15 border-t-sky-500',
      show: siteConfig.features?.enablePaperDiscussions !== false,
    },
    {
      href: '/dashboard/marks',
      title: L.cards.marks,
      sub: L.cards.marksSub,
      icon: BarChart3,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/15 border-t-amber-500',
      show: siteConfig.features?.enableMarks !== false,
    },
  ].filter((c) => c.show);

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';
  const firstName = (user?.name || 'Student').split(' ')[0];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* System Announcement */}
      {systemNotification && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-4 flex items-start gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-amber-800 dark:text-amber-300 font-bold text-sm mb-0.5">{L.noticeTitle}</h4>
            <p className="text-amber-900/80 dark:text-amber-100/90 text-sm font-medium whitespace-pre-wrap leading-relaxed">
              {systemNotification}
            </p>
          </div>
        </div>
      )}

      {/* Hero Welcome Banner + Digital ID Button */}
      <div
        className="rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${activeTheme.accentHex} 0%, #4338ca 55%, #0f172a 100%)`,
        }}
      >
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs px-3 py-1 rounded-full font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                {user.alYear} {L.studentBadge} {user.center ? `· ${user.center} ${L.centerSuffix}` : '· Online'}
              </span>
              {user.studentId && (
                <span className="bg-slate-950/40 backdrop-blur-md border border-white/20 text-amber-300 font-mono text-xs px-3 py-1 rounded-full font-bold">
                  #{user.studentId}
                </span>
              )}
            </div>

            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              {L.welcome}, {firstName}! 👋
            </h2>
            <p className="text-white/80 mt-1.5 text-sm sm:text-base font-medium">{L.welcomeSub}</p>

            {/* Achievement Badges */}
            <div className="flex flex-wrap items-center gap-2 mt-4">
              {badges.map((b, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-white backdrop-blur-sm"
                >
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                  {b.label}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowIdModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white text-slate-900 font-bold text-xs sm:text-sm shadow-lg hover:bg-slate-100 transition"
            >
              <CreditCard className="w-4 h-4 text-indigo-600" />
              {L.showIdCard}
            </button>
          </div>
        </div>
        <div className="absolute -right-12 -bottom-12 w-56 h-56 rounded-full bg-white/10 blur-3xl pointer-events-none" />
      </div>

      {/* Mini KPI Strip (4 Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Latest Score + Class Rank + Highest */}
        <div className={`${cardBase} p-4 sm:p-5`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.kpiLatest}</span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          {loadingData ? (
            <div className="h-8 w-24 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ) : latestMark ? (
            <>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                  {latestMark.score}%
                </span>
                {latestMark.rank && (
                  <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    #{latestMark.rank}/{latestMark.totalStudents}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                {L.kpiClassHigh}: <strong className="text-emerald-600 dark:text-emerald-400">{latestMark.highestScore ?? latestMark.score}%</strong>
              </p>
            </>
          ) : (
            <p className="text-lg font-bold text-slate-400">—</p>
          )}
        </div>

        {/* Overall Average + Trend */}
        <div className={`${cardBase} p-4 sm:p-5`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.kpiOverall}</span>
            <BarChart3 className={`w-4 h-4 ${activeTheme.primaryText}`} />
          </div>
          {loadingData ? (
            <div className="h-8 w-20 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ) : (
            <>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                  {overallAvg}%
                </span>
                {scoreTrend !== null && (
                  <span className={`inline-flex items-center text-xs font-bold ${scoreTrend >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                    {scoreTrend >= 0 ? <TrendingUp className="w-3.5 h-3.5 mr-0.5" /> : <TrendingDown className="w-3.5 h-3.5 mr-0.5" />}
                    {scoreTrend >= 0 ? `+${scoreTrend}%` : `${scoreTrend}%`}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {allMarks.length} {L.kpiPapers}
              </p>
            </>
          )}
        </div>

        {/* Monthly Attendance */}
        <div className={`${cardBase} p-4 sm:p-5`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.kpiAttendance}</span>
            <CheckSquare className="w-4 h-4 text-emerald-500" />
          </div>
          {loadingData ? (
            <div className="h-8 w-20 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ) : (
            <>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                {attendancePct}%
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {attendanceStats.present} / {attendanceStats.total} {L.kpiDays}
              </p>
            </>
          )}
        </div>

        {/* Exam Countdown */}
        <div className={`${cardBase} p-4 sm:p-5`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.kpiCountdown}</span>
            <CalendarClock className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {daysLeft !== null ? `${daysLeft}` : '—'}
            {daysLeft !== null && <span className="text-sm font-bold text-slate-400 ml-1">{L.kpiDaysLeft}</span>}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {user.alYear} A/L Examination
          </p>
        </div>
      </div>

      {/* Target Grade Progress Bar */}
      <div className={`${cardBase} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
          <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Target className={`w-4 h-4 ${activeTheme.primaryText}`} />
            {L.targetTitle}
          </span>
          <span className="font-bold text-slate-600 dark:text-slate-300">
            {overallAvg >= 75
              ? L.targetReached
              : `${75 - overallAvg}% ${L.targetRemaining}`}
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${targetProgress}%`,
              backgroundColor: overallAvg >= 75 ? '#10b981' : activeTheme.accentHex,
            }}
          />
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {quickCards.map((card) => {
          const Icon = card.icon;
          const borderTop = card.accent.split(' ').find((c) => c.startsWith('border-t-')) || '';
          const iconColors = card.accent.split(' ').filter((c) => !c.startsWith('border-t-')).join(' ');
          return (
            <button
              key={card.href}
              type="button"
              onClick={() => router.push(card.href)}
              className={`${cardBase} ${borderTop} border-t-4 p-4 sm:p-5 text-left hover:shadow-md hover:-translate-y-0.5 transition-all group flex flex-col justify-between gap-3`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${iconColors}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{card.title}</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{card.sub}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Next Class Schedule + Latest Uploads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className={`${cardBase} p-5`}>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Clock className={`w-4 h-4 ${activeTheme.primaryText}`} />
            {L.nextClassTitle}
          </h3>
          {loadingData ? (
            <div className="space-y-2.5">
              {[1, 2].map((i) => <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />)}
            </div>
          ) : myClasses.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">{L.noClasses}</p>
          ) : (
            <div className="space-y-2.5">
              {myClasses.map((cls) => (
                <div key={cls._id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-white/5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{cls.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {cls.center}</span>
                      {cls.day && <span>· {cls.day}</span>}
                      {cls.time && <span>· {cls.time}</span>}
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                    {cls.classType}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={`${cardBase} p-5`}>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            {L.latestUploadsTitle}
          </h3>
          {loadingData ? (
            <div className="space-y-2.5">
              {[1, 2].map((i) => <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />)}
            </div>
          ) : latestUploads.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">{L.noUploads}</p>
          ) : (
            <div className="space-y-2.5">
              {latestUploads.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  type="button"
                  onClick={() => router.push(item.href)}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-white/5 flex items-center justify-between gap-3 text-left transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.type === 'video' ? (
                      <PlaySquare className="w-4 h-4 text-rose-500 shrink-0" />
                    ) : (
                      <BookOpen className="w-4 h-4 text-emerald-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.sub}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-bold shrink-0 inline-flex items-center gap-1 ${activeTheme.primaryText}`}>
                    {item.type === 'video' ? L.openVideo : L.openPdf}
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Marks Progress Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className={`${cardBase} p-5`}>
          <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-200/70 dark:border-white/10">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${activeTheme.primarySoftBg} ${activeTheme.primaryText}`}>
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{L.physicalMarks}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {L.average}: <strong className={activeTheme.primaryText}>{physicalAvg}%</strong>
              </p>
            </div>
          </div>
          <div className="h-48 w-full">
            {loadingData ? (
              <div className="h-full rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
            ) : (
              <Line data={physicalChartData} options={chartOptions} />
            )}
          </div>
        </section>

        <section className={`${cardBase} p-5`}>
          <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-200/70 dark:border-white/10">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{L.onlineMarks}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {L.average}: <strong className="text-emerald-600 dark:text-emerald-400">{onlineAvg}%</strong>
              </p>
            </div>
          </div>
          <div className="h-48 w-full">
            {loadingData ? (
              <div className="h-full rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
            ) : (
              <Line data={onlineChartData} options={chartOptions} />
            )}
          </div>
        </section>
      </div>

      {/* Study Planner + Built-in 25-min Pomodoro Focus Timer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className={`${cardBase} lg:col-span-8 p-5 sm:p-6`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-200/70 dark:border-white/10">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className={`w-4 h-4 ${activeTheme.primaryText}`} />
              {L.plannerTitle}
            </h3>
            {todos.length > 0 && (
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                {todos.filter((t) => t.completed).length}/{todos.length} {L.completedCount}
              </span>
            )}
          </div>

          <form onSubmit={handleAddTodo} className="flex flex-col sm:flex-row gap-2.5 mb-4">
            <input
              type="text"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              placeholder={L.plannerPlaceholder}
              className={`flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`}
            />
            <button
              type="submit"
              className={`inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-sm font-bold shadow-sm transition ${activeTheme.primaryBg}`}
            >
              <Plus className="w-4 h-4" /> {L.addBtn}
            </button>
          </form>

          <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
            {todos.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-6">{L.emptyTodos}</p>
            ) : (
              todos.map((todo) => (
                <div
                  key={todo.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition ${
                    todo.completed
                      ? 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-200/60 dark:border-white/5 opacity-65'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleTodo(todo.id)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0"
                  >
                    {todo.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className={`text-sm truncate ${todo.completed ? 'line-through text-slate-400' : 'font-medium text-slate-800 dark:text-slate-100'}`}>
                      {todo.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTodo(todo.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Pomodoro Timer */}
        <section className={`${cardBase} lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between text-center`}>
          <div>
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <Timer className={`w-4 h-4 ${activeTheme.primaryText}`} />
              {L.pomodoroTitle}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{L.pomodoroSub}</p>
          </div>

          <div className="my-6">
            <span className="font-mono text-5xl font-black tracking-wider text-slate-900 dark:text-white">
              {formatTimer(timeLeft)}
            </span>
          </div>

          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-white text-sm font-bold shadow-sm transition ${
                timerRunning ? 'bg-amber-500 hover:bg-amber-600' : activeTheme.primaryBg
              }`}
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {timerRunning ? L.pause : L.start}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimeLeft(25 * 60);
              }}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title={L.reset}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>

      {/* Student Digital QR Card */}
      <StudentQRCard />

      {/* Digital Student ID Card Modal (with QR Code) */}
      {showIdModal && (
        <div
          className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowIdModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl p-5 animate-fade-in max-h-[92dvh] overflow-y-auto custom-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-2xl bg-slate-950 text-white overflow-hidden border border-white/10">
              <div className="p-4 text-center flex flex-col items-center gap-1.5" style={{ backgroundColor: activeTheme.accentHex }}>
                {siteConfig.brandLogo && (
                  <img
                    src={siteConfig.brandLogo}
                    alt={siteConfig.brandName}
                    className="w-10 h-10 rounded-xl object-contain bg-white p-1"
                  />
                )}
                <p className="font-bold text-base leading-tight">{siteConfig.brandName}</p>
                <p className="text-[10px] uppercase tracking-widest opacity-90">{L.idModalTitle}</p>
              </div>
              <div className="p-5 text-center space-y-2">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-white/10 overflow-hidden flex items-center justify-center text-xl font-bold">
                  {avatar ? (
                    <img src={avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    (user.name || 'S').charAt(0).toUpperCase()
                  )}
                </div>
                <p className="font-bold text-lg leading-tight">{user.name}</p>
                <div className="inline-block px-4 py-1 rounded-lg bg-slate-900 border border-slate-700 font-mono text-base font-bold tracking-widest text-amber-400">
                  #{user.studentId || 'PENDING'}
                </div>

                {/* Auto-Generated QR Code */}
                <div className="pt-1 flex justify-center">
                  <div ref={idCardQrRef} className="p-2.5 bg-white rounded-xl shadow-inner inline-block">
                    <QRCodeCanvas
                      value={String(user.studentId || user.email || user.username || '').trim()}
                      size={136}
                      level="H"
                      includeMargin={true}
                      bgColor="#ffffff"
                      fgColor="#0f172a"
                    />
                  </div>
                </div>

                <p className="text-xs text-slate-300 pt-1">
                  {user.alYear} · {user.center || 'Online'}
                </p>
                <p className="text-xs text-slate-400 font-mono">{user.email || user.username}</p>
                <div className="flex flex-wrap justify-center gap-1 pt-1">
                  {userClasses.map((cls, i) => (
                    <span key={i} className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/10 text-slate-200">
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
              <div className="py-2 text-center text-[10px] text-slate-400 border-t border-white/10">
                {siteConfig.developer?.label || 'Designed and developed by'} {siteConfig.developer?.name || 'esip.lk'}
              </div>
            </div>

            <div className="flex items-center gap-2 mt-4">
              <button
                type="button"
                onClick={downloadMyQr}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition"
              >
                <Download className="w-4 h-4" /> {L.saveQr}
              </button>
              <button
                type="button"
                onClick={() => setShowIdModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center gap-1.5"
              >
                <X className="w-4 h-4" /> {L.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <StudentShell>
      <StudentDashboardContent />
    </StudentShell>
  );
}