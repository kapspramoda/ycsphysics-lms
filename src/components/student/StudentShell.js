"use client";
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Home,
  PlaySquare,
  Laptop,
  BookOpen,
  FileText,
  CheckCircle2,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Languages,
  Snowflake,
  ExternalLink,
} from 'lucide-react';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const StudentUIContext = createContext(null);

export function useStudentUI() {
  const ctx = useContext(StudentUIContext);
  if (!ctx) throw new Error('useStudentUI must be used inside StudentShell');
  return ctx;
}

const SHELL_TEXT = {
  si: {
    subtitle: 'අඛණ්ඩ අධ්‍යයන පද්ධතිය',
    loading: 'පද්ධතියට පිවිසෙමින් පවතී...',
    logout: 'Logout',
    nav: {
      home: 'මුල් තිරය',
      videos: 'වීඩියෝ පාඩම්',
      exam: 'Online විභාග',
      tutes: siteConfig.labels?.tutes || 'නිබන්ධන',
      paperDiscussion: 'Paper Discussions',
      marking: 'Marking Schemes',
      marks: 'ප්‍රගති වාර්තාව',
      settings: 'සැකසුම්',
    },
  },
  en: {
    subtitle: 'Learning Management System',
    loading: 'Loading student portal...',
    logout: 'Logout',
    nav: {
      home: 'Dashboard',
      videos: 'Video Lessons',
      exam: 'Online Exams',
      tutes: siteConfig.labels?.tutesEn || 'Tutorials',
      paperDiscussion: 'Paper Discussions',
      marking: 'Marking Schemes',
      marks: 'Progress Report',
      settings: 'Settings',
    },
  },
};

// Lightweight deterministic snowflakes (Zero lag, pure CSS)
const SNOWFLAKES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${(i * 4.7 + (i % 3) * 2) % 100}%`,
  size: 4 + (i % 4) * 2,
  duration: `${8 + (i % 7) * 2}s`,
  delay: `-${(i * 1.3) % 10}s`,
  opacity: 0.25 + (i % 4) * 0.15,
}));

export default function StudentShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const allowSnow = siteConfig.features?.enableSnowEffect === true;

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(siteConfig.theme?.defaultMode === 'dark');
  const [lang, setLangState] = useState(siteConfig.theme?.defaultLanguage === 'en' ? 'en' : 'si');
  const [snowEnabled, setSnowEnabled] = useState(allowSnow);

  const [user, setUser] = useState(null);
  const [avatar, setAvatar] = useState(null);
  const [isAuthorized, setIsAuthorized] = useState(false);

  const L = SHELL_TEXT[lang === 'en' ? 'en' : 'si'];

  useEffect(() => {
    // 1. Theme
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      setIsDarkMode(savedTheme === 'dark');
    }

    // 2. Snow preference (only if enabled in siteConfig)
    if (allowSnow) {
      const savedSnow = localStorage.getItem('studentSnow');
      if (savedSnow === 'false') setSnowEnabled(false);
    } else {
      setSnowEnabled(false);
    }

    // 3. Language: student override -> else Admin global default (/api/settings)
    const savedStudentLang = localStorage.getItem('studentLang');
    if (savedStudentLang === 'si' || savedStudentLang === 'en') {
      setLangState(savedStudentLang);
    } else {
      fetch('/api/settings', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.defaultLanguage === 'en' || data?.defaultLanguage === 'si') {
            setLangState(data.defaultLanguage);
          }
        })
        .catch(() => {});
    }

    // 4. Auth check
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.replace('/');
      return;
    }

    try {
      const userObj = JSON.parse(storedUser);
      setUser({
        ...userObj,
        classTypes: Array.isArray(userObj.classTypes) ? userObj.classTypes : ['Theory'],
      });
      const storedAvatar = localStorage.getItem('userAvatar');
      if (storedAvatar) setAvatar(storedAvatar);
      setIsAuthorized(true);
    } catch {
      localStorage.removeItem('user');
      router.replace('/');
    }
  }, [router, allowSnow]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  // Single-Device Session Check (Non-blocking background check)
  useEffect(() => {
    if (!isAuthorized) return;
    let cancelled = false;

    const verifyDeviceSession = async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!res.ok && !cancelled) {
          const data = await res.json().catch(() => ({}));
          if (data?.code === 'SESSION_REPLACED') {
            alert(
              lang === 'en'
                ? 'Your account was signed in on another device. You have been logged out.'
                : 'වෙනත් උපාංගයකින් ඔබගේ ගිණුමට ඇතුළු වී ඇති බැවින් මෙම උපාංගයෙන් ඉවත් කරන ලදී.'
            );
          }
          await fetch('/api/logout', { method: 'POST' }).catch(() => {});
          localStorage.removeItem('user');
          router.replace('/');
        }
      } catch {
        // ignore temporary network drop
      }
    };

    verifyDeviceSession();
    const onFocus = () => verifyDeviceSession();
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', onFocus);
    };
  }, [isAuthorized, pathname, router, lang]);

  const toggleTheme = useCallback(() => {
    setIsDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('theme', next ? 'dark' : 'light');
      return next;
    });
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next = prev === 'si' ? 'en' : 'si';
      localStorage.setItem('studentLang', next);
      return next;
    });
  }, []);

  const toggleSnow = useCallback(() => {
    setSnowEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('studentSnow', String(next));
      return next;
    });
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await fetch('/api/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    localStorage.removeItem('user');
    router.replace('/');
  }, [router]);

  const userClasses = user?.classTypes || ['Theory'];
  const showVideos =
    siteConfig.features?.enableVideos !== false &&
    (userClasses.includes('Theory') || userClasses.includes('Revision'));

  const navItems = useMemo(
    () =>
      [
        { href: '/dashboard', label: L.nav.home, icon: Home, show: true },
        { href: '/videos', label: L.nav.videos, icon: PlaySquare, show: showVideos },
        { href: '/exam', label: L.nav.exam, icon: Laptop, show: siteConfig.features?.enableOnlineExams !== false },
        { href: '/tutes', label: L.nav.tutes, icon: BookOpen, show: siteConfig.features?.enableTutes !== false },
        { href: '/paper-discussion', label: L.nav.paperDiscussion, icon: FileText, show: siteConfig.features?.enablePaperDiscussions !== false },
        { href: '/marking', label: L.nav.marking, icon: CheckCircle2, show: siteConfig.features?.enableTutes !== false },
        { href: '/dashboard/marks', label: L.nav.marks, icon: BarChart3, show: siteConfig.features?.enableMarks !== false },
      ].filter((item) => item.show),
    [L.nav, showVideos]
  );

  const contextValue = useMemo(
    () => ({
      user,
      avatar,
      setAvatar,
      isDarkMode,
      toggleTheme,
      lang,
      toggleLang,
      snowEnabled,
      toggleSnow,
      handleLogout,
    }),
    [user, avatar, isDarkMode, toggleTheme, lang, toggleLang, snowEnabled, toggleSnow, handleLogout]
  );

  if (!isAuthorized || !user) {
    return (
      <div className="min-h-dvh bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-4 p-4">
        {siteConfig.brandLogo ? (
          <img
            src={siteConfig.brandLogo}
            alt={siteConfig.brandName}
            className="w-12 h-12 rounded-2xl object-contain bg-white p-1 border border-slate-200 dark:border-white/10 shadow-lg animate-pulse"
          />
        ) : (
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-sm shadow-lg animate-pulse"
            style={{ backgroundColor: activeTheme.accentHex }}
          >
            {siteConfig.brandShortCode}
          </div>
        )}
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{L.loading}</p>
      </div>
    );
  }

  return (
    <StudentUIContext.Provider value={contextValue}>
      <div className="relative flex h-dvh w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
        {/* Lightweight Pure CSS Snowfall Overlay */}
        {allowSnow && snowEnabled && (
          <>
            <style>{`
              @keyframes lms-snowfall {
                0% { transform: translateY(-10vh) translateX(0px); }
                50% { transform: translateY(50vh) translateX(18px); }
                100% { transform: translateY(105vh) translateX(-12px); }
              }
              .lms-snowflake {
                position: absolute;
                top: -10px;
                border-radius: 9999px;
                animation-name: lms-snowfall;
                animation-timing-function: linear;
                animation-iteration-count: infinite;
                will-change: transform;
              }
            `}</style>
            <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
              {SNOWFLAKES.map((flake) => (
                <span
                  key={flake.id}
                  className="lms-snowflake bg-indigo-400/50 dark:bg-white/70"
                  style={{
                    left: flake.left,
                    width: `${flake.size}px`,
                    height: `${flake.size}px`,
                    opacity: flake.opacity,
                    animationDuration: flake.duration,
                    animationDelay: flake.delay,
                  }}
                />
              ))}
            </div>
          </>
        )}

        {/* Mobile Backdrop */}
        <div
          className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${
            isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 w-64 flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-white/10 shadow-xl lg:shadow-none transition-transform duration-200 ease-out lg:static shrink-0 ${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Brand */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/80 dark:border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="flex items-center gap-3 min-w-0 text-left"
            >
              {siteConfig.brandLogo ? (
                <img
                  src={siteConfig.brandLogo}
                  alt={siteConfig.brandName}
                  className="w-9 h-9 rounded-xl object-contain bg-white p-0.5 border border-slate-200 dark:border-white/10 shrink-0 shadow-sm"
                />
              ) : (
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-xs tracking-wider shrink-0 shadow-sm"
                  style={{ backgroundColor: activeTheme.accentHex }}
                >
                  {siteConfig.brandShortCode}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 dark:text-white truncate leading-tight">
                  {siteConfig.brandName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
                  Student Portal
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav Links */}
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname?.startsWith(item.href);

              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => router.push(item.href)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? activeTheme.activeNav
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}

            <div className="pt-3 mt-3 border-t border-slate-200/80 dark:border-white/10">
              <button
                type="button"
                onClick={() => router.push('/settings')}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  pathname?.startsWith('/settings')
                    ? activeTheme.activeNav
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                }`}
              >
                <Settings className={`w-[18px] h-[18px] shrink-0 ${pathname?.startsWith('/settings') ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`} />
                <span className="truncate">{L.nav.settings}</span>
              </button>
            </div>
          </nav>

          {/* Logout */}
          <div className="p-3 border-t border-slate-200/80 dark:border-white/10 shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
            >
              <LogOut className="w-[18px] h-[18px] shrink-0" />
              <span>{L.logout}</span>
            </button>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0 h-dvh overflow-hidden">
          {/* Sticky Glass Header */}
          <header className="h-16 px-4 sm:px-6 flex items-center justify-between gap-3 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-white/10 sticky top-0 z-30 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <p className="hidden md:block text-sm font-semibold text-slate-500 dark:text-slate-400 truncate">
                {siteConfig.brandName} · {L.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Snow Toggle (only shown if enabled in siteConfig) */}
              {allowSnow && (
                <button
                  type="button"
                  onClick={toggleSnow}
                  title="Toggle Snow Effect"
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition ${
                    snowEnabled
                      ? `${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`
                      : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 text-slate-400'
                  }`}
                >
                  <Snowflake className="w-4 h-4" />
                </button>
              )}

              {/* SI / EN Toggle */}
              <button
                type="button"
                onClick={toggleLang}
                title="Switch Language"
                className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-xs font-bold"
              >
                <Languages className="w-3.5 h-3.5 opacity-75" />
                <span>{lang === 'si' ? 'EN' : 'සිං'}</span>
              </button>

              {/* Dark / Light Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                title={isDarkMode ? 'Light mode' : 'Dark mode'}
                className="w-9 h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 flex items-center justify-center text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Profile Pill */}
              <button
                type="button"
                onClick={() => router.push('/settings')}
                className="flex items-center gap-2.5 pl-2 pr-1.5 py-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <div className="text-right hidden sm:block leading-tight">
                  <p className="font-bold text-xs text-slate-900 dark:text-white max-w-[130px] truncate">
                    {user.name}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {user.alYear} {user.center ? `· ${user.center}` : '· Online'}
                  </p>
                </div>
                <div
                  className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center font-bold text-xs text-white shrink-0"
                  style={{ backgroundColor: activeTheme.accentHex }}
                >
                  {avatar ? (
                    <img src={avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    (user.name || 'S').charAt(0).toUpperCase()
                  )}
                </div>
              </button>
            </div>
          </header>

          {/* Scrollable Content + Footer */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar flex flex-col">
            <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 min-w-0">
              {children}
            </main>

            <footer className="mt-auto border-t border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-slate-900/40 px-4 py-3 text-center shrink-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {siteConfig.developer?.label || 'Designed and developed by'}{' '}
                <a
                  href={siteConfig.developer?.url || 'https://esip.lk'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`font-semibold inline-flex items-center gap-1 hover:underline ${activeTheme.primaryText}`}
                >
                  {siteConfig.developer?.name || 'esip.lk'}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            </footer>
          </div>
        </div>
      </div>
    </StudentUIContext.Provider>
  );
}