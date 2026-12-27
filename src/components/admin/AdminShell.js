"use client";
import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  CheckSquare,
  PlaySquare,
  BookOpen,
  FileQuestion,
  BarChart3,
  Menu,
  X,
  Search,
  Sun,
  Moon,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Info,
  ShieldCheck,
  ExternalLink,
  Command,
  Languages,
} from 'lucide-react';
import { siteConfig, activeTheme } from '@/config/siteConfig';
import { getAdminText } from '@/config/adminTranslations';

const AdminUIContext = createContext(null);

export function useAdminUI() {
  const ctx = useContext(AdminUIContext);
  if (!ctx) {
    throw new Error('useAdminUI must be used inside AdminShell');
  }
  return ctx;
}

const getNavItems = (t, lang) => [
  {
    href: '/admin',
    label: t('shell.nav.home'),
    sublabel: t('shell.nav.homeSub'),
    icon: LayoutDashboard,
    adminOnly: false,
    enabled: true,
  },
  {
    href: '/admin/students',
    label: t('shell.nav.students'),
    sublabel: t('shell.nav.studentsSub'),
    icon: Users,
    adminOnly: true,
    enabled: true,
  },
  {
    href: '/admin/classes',
    label: t('shell.nav.classes'),
    sublabel: t('shell.nav.classesSub'),
    icon: CalendarDays,
    adminOnly: true,
    enabled: true,
    showDynamicBatches: true,
  },
  {
    href: '/admin/attendance',
    label: t('shell.nav.attendance'),
    sublabel: t('shell.nav.attendanceSub'),
    icon: CheckSquare,
    adminOnly: false,
    enabled: siteConfig.features.enableAttendance,
  },
  {
    href: '/admin/videos',
    label: t('shell.nav.videos'),
    sublabel: siteConfig.features.enablePaperDiscussions
      ? t('shell.nav.videosSub')
      : t('shell.nav.videosOnlySub'),
    icon: PlaySquare,
    adminOnly: true,
    enabled: siteConfig.features.enableVideos,
  },
  {
    href: '/admin/tutes',
    label:
      lang === 'en'
        ? siteConfig.labels?.tutesEn || t('shell.nav.tutes')
        : siteConfig.labels?.tutes || t('shell.nav.tutes'),
    sublabel: t('shell.nav.tutesSub'),
    icon: BookOpen,
    adminOnly: true,
    enabled: siteConfig.features.enableTutes,
  },
  {
    href: '/admin/questions',
    label: t('shell.nav.questions'),
    sublabel: t('shell.nav.questionsSub'),
    icon: FileQuestion,
    adminOnly: true,
    enabled: siteConfig.features.enableOnlineExams,
  },
  {
    href: '/admin/marks',
    label: t('shell.nav.marks'),
    sublabel: t('shell.nav.marksSub'),
    icon: BarChart3,
    adminOnly: false,
    enabled: siteConfig.features.enableMarks,
  },
];

export default function AdminShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const isLoginPage = pathname === '/admin/login' || pathname?.startsWith('/admin/login/');

  const defaultLang = siteConfig.theme?.defaultLanguage === 'en' ? 'en' : 'si';
  const showLangToggle = siteConfig.features?.enableLanguageToggle !== false;

  const [lang, setLangState] = useState(defaultLang);
  const [isDarkMode, setIsDarkMode] = useState(siteConfig.theme.defaultMode === 'dark');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState(null);
  const [batchSummary, setBatchSummary] = useState([]);

  // Toast State
  const [toasts, setToasts] = useState([]);

  // Confirm Modal State
  const [confirmState, setConfirmState] = useState(null);
  const confirmResolverRef = useRef(null);

  // Command Palette State (Ctrl+K)
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [paletteStudents, setPaletteStudents] = useState([]);
  const [paletteLoading, setPaletteLoading] = useState(false);
  const paletteLoadedRef = useRef(false);
  const paletteInputRef = useRef(null);

  const adminRole = user?.role || 'Editor';

  const t = useCallback(
    (key, fallback = '') => getAdminText(lang, key, fallback),
    [lang]
  );

  // Toast helper
  const toast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Admin භාෂාව මාරු කළ විට localStorage + DB (/api/settings) දෙකම update කරයි
  const setLang = useCallback(
    (nextLang) => {
      const clean = nextLang === 'en' ? 'en' : 'si';
      setLangState(clean);
      try {
        localStorage.setItem('adminLang', clean);
      } catch {
        // ignore storage errors
      }
      if (adminRole === 'Admin') {
        fetch('/api/settings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ defaultLanguage: clean }),
        })
          .then((res) => {
            if (res.ok) {
              toast(
                clean === 'en'
                  ? 'Default language set to English (Students will see English by default).'
                  : 'පෙරනිමි භාෂාව සිංහල ලෙස සකසන ලදී (සිසුන්ට සිංහලෙන් පෙන්වයි).',
                'info'
              );
            }
          })
          .catch(() => {});
      }
    },
    [adminRole, toast]
  );

  const toggleLang = useCallback(() => {
    setLang(lang === 'si' ? 'en' : 'si');
  }, [lang, setLang]);

  const navItems = useMemo(
    () =>
      getNavItems(t, lang).filter(
        (item) => item.enabled && (!item.adminOnly || adminRole === 'Admin')
      ),
    [t, lang, adminRole]
  );

  const currentPageMeta = useMemo(() => {
    const exact = navItems.find((item) =>
      item.href === '/admin' ? pathname === '/admin' : pathname?.startsWith(item.href)
    );
    return exact || { label: t('shell.portalTitle'), sublabel: siteConfig.brandName };
  }, [navItems, pathname, t]);

  // Theme, Language & Sidebar initialization
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      setIsDarkMode(savedTheme === 'dark');
    }

    const savedLang = localStorage.getItem('adminLang');
    if (savedLang === 'si' || savedLang === 'en') {
      setLangState(savedLang);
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

    const savedCollapse = localStorage.getItem('adminSidebarCollapsed');
    if (savedCollapse === 'true') setIsCollapsed(true);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleTheme = useCallback(() => {
    setIsDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('theme', next ? 'dark' : 'light');
      return next;
    });
  }, []);

  const toggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('adminSidebarCollapsed', String(next));
      return next;
    });
  }, []);

  // Promise-based Confirm Modal helper
  const confirmAction = useCallback(
    ({ title, message = '', confirmText, cancelText, danger = false } = {}) => {
      return new Promise((resolve) => {
        confirmResolverRef.current = resolve;
        setConfirmState({
          title: title || t('shell.confirmTitle'),
          message,
          confirmText: confirmText || t('shell.confirmBtn'),
          cancelText: cancelText || t('shell.cancelBtn'),
          danger,
        });
      });
    },
    [t]
  );

  const closeConfirm = useCallback((result) => {
    if (confirmResolverRef.current) {
      confirmResolverRef.current(result);
      confirmResolverRef.current = null;
    }
    setConfirmState(null);
  }, []);

  // Fetch Dynamic Classes Batch Summary
  const refreshBatches = useCallback(async () => {
    try {
      const res = await fetch('/api/classes', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (!Array.isArray(data.classes)) return;

      const counts = {};
      data.classes.forEach((cls) => {
        const yr = String(cls.alYear || '').trim();
        if (!yr) return;
        counts[yr] = (counts[yr] || 0) + 1;
      });

      const list = Object.keys(counts)
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map((year) => ({ year, count: counts[year] }));

      setBatchSummary(list);
    } catch (error) {
      console.error('Batches summary fetch error:', error);
    }
  }, []);

  // Server Session Verification
  useEffect(() => {
    if (isLoginPage) {
      setAuthChecked(true);
      return;
    }

    let cancelled = false;
    const verify = async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!res.ok) {
          if (!cancelled) router.replace('/');
          return;
        }
        const data = await res.json().catch(() => null);
        const role = data?.user?.role;
        if (!data?.authenticated || (role !== 'Admin' && role !== 'Editor')) {
          if (!cancelled) router.replace('/');
          return;
        }
        if (!cancelled) {
          setUser(data.user);
          setAuthChecked(true);
        }
      } catch {
        if (!cancelled) router.replace('/');
      }
    };

    verify();
    return () => {
      cancelled = true;
    };
  }, [isLoginPage, router]);

  useEffect(() => {
    if (isLoginPage || !authChecked || !user) return;
    refreshBatches();
    const handleUpdated = () => refreshBatches();
    window.addEventListener('classesUpdated', handleUpdated);
    return () => window.removeEventListener('classesUpdated', handleUpdated);
  }, [isLoginPage, authChecked, user, refreshBatches]);

  useEffect(() => {
    setIsDrawerOpen(false);
  }, [pathname]);

  // Keyboard shortcuts (Ctrl+K / Cmd+K & Escape)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (isLoginPage) return;
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (confirmState) {
          closeConfirm(false);
        } else if (isPaletteOpen) {
          setIsPaletteOpen(false);
        } else if (isDrawerOpen) {
          setIsDrawerOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLoginPage, confirmState, closeConfirm, isPaletteOpen, isDrawerOpen]);

  // Command Palette student lookup
  useEffect(() => {
    if (!isPaletteOpen) {
      setPaletteQuery('');
      paletteLoadedRef.current = false;
      return;
    }

    const focusTimer = setTimeout(() => paletteInputRef.current?.focus(), 40);

    const loadStudents = async () => {
      if (paletteLoadedRef.current || !user) return;
      paletteLoadedRef.current = true;
      setPaletteLoading(true);
      try {
        const res = await fetch('/api/users?year=All', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        setPaletteStudents(Array.isArray(data.users) ? data.users : []);
      } catch {
        setPaletteStudents([]);
      } finally {
        setPaletteLoading(false);
      }
    };

    loadStudents();
    return () => clearTimeout(focusTimer);
  }, [isPaletteOpen, user]);

  const filteredPalettePages = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return navItems;
    return navItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.sublabel.toLowerCase().includes(q) ||
        item.href.toLowerCase().includes(q)
    );
  }, [navItems, paletteQuery]);

  const filteredPaletteStudents = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return paletteStudents
      .filter(
        (s) =>
          String(s.name || '').toLowerCase().includes(q) ||
          String(s.studentId || '').toLowerCase().includes(q) ||
          String(s.email || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [paletteStudents, paletteQuery]);

  const handleLogout = useCallback(async () => {
    const ok = await confirmAction({
      title: t('shell.logoutConfirmTitle'),
      message: t('shell.logoutConfirmMsg'),
      confirmText: t('shell.logoutConfirmBtn'),
      cancelText: t('shell.cancelBtn'),
      danger: true,
    });
    if (!ok) return;

    try {
      await fetch('/api/logout', { method: 'POST' });
    } catch {
      // ignore network error during logout cleanup
    }
    localStorage.removeItem('isAdminLoggedIn');
    localStorage.removeItem('adminRole');
    router.replace('/');
    router.refresh();
  }, [confirmAction, router, t]);

  const contextValue = useMemo(
    () => ({
      user,
      adminRole,
      isDarkMode,
      toggleTheme,
      lang,
      setLang,
      toggleLang,
      t,
      toast,
      confirmAction,
      batchSummary,
      refreshBatches,
      openCommandPalette: () => setIsPaletteOpen(true),
    }),
    [user, adminRole, isDarkMode, toggleTheme, lang, setLang, toggleLang, t, toast, confirmAction, batchSummary, refreshBatches]
  );

  if (isLoginPage) {
    return (
      <AdminUIContext.Provider value={contextValue}>
        {children}
      </AdminUIContext.Provider>
    );
  }

  if (!authChecked || !user) {
    return (
      <div className="min-h-dvh bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-4 p-4">
        {siteConfig.brandLogo ? (
          <img
            src={siteConfig.brandLogo}
            alt={siteConfig.brandName}
            className="w-11 h-11 rounded-2xl object-contain bg-white p-1 border border-slate-200 dark:border-white/10 shadow-lg animate-pulse"
          />
        ) : (
          <div
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-bold text-sm shadow-lg animate-pulse"
            style={{ backgroundColor: activeTheme.accentHex }}
          >
            {siteConfig.brandShortCode}
          </div>
        )}
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {t('shell.checkingAuth')}
        </p>
      </div>
    );
  }

  return (
    <AdminUIContext.Provider value={contextValue}>
      <div className="flex h-dvh w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        {/* Mobile Backdrop */}
        <div
          className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden ${
            isDrawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={() => setIsDrawerOpen(false)}
          aria-hidden="true"
        />

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-white/10 shadow-xl lg:shadow-none transition-all duration-200 ease-out lg:static shrink-0 ${
            isDrawerOpen ? 'translate-x-0 w-72' : '-translate-x-full w-72 lg:translate-x-0'
          } ${isCollapsed ? 'lg:w-[76px]' : 'lg:w-64'}`}
        >
          <div className={`h-16 px-4 flex items-center border-b border-slate-200/80 dark:border-white/10 shrink-0 ${isCollapsed ? 'lg:justify-center' : 'justify-between'}`}>
            <button
              type="button"
              onClick={() => router.push('/admin')}
              className={`flex items-center gap-3 min-w-0 text-left ${isCollapsed ? 'lg:justify-center' : ''}`}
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
              <div className={`min-w-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
                <p className="font-bold text-sm text-slate-900 dark:text-white truncate leading-tight">
                  {siteConfig.brandName}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
                  {t('shell.adminConsole')}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname?.startsWith(item.href);

              return (
                <div key={item.href}>
                  <a
                    href={item.href}
                    title={isCollapsed ? item.label : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      setIsDrawerOpen(false);
                      router.push(item.href);
                    }}
                    className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      isCollapsed ? 'lg:justify-center lg:px-0' : ''
                    } ${
                      isActive
                        ? activeTheme.activeNav
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-200'}`} />
                    <span className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                  </a>

                  {item.showDynamicBatches && batchSummary.length > 0 && (
                    <div className={`mt-1.5 ml-5 pl-3 border-l border-slate-200 dark:border-white/10 flex flex-wrap gap-1.5 pb-1 ${isCollapsed ? 'lg:hidden' : ''}`}>
                      {batchSummary.map((b) => (
                        <button
                          key={b.year}
                          type="button"
                          onClick={() => router.push('/admin/classes')}
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border transition ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder} hover:opacity-80`}
                        >
                          {b.year} <span className="opacity-70">({b.count})</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="p-3 border-t border-slate-200/80 dark:border-white/10 space-y-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleCollapse}
              className={`hidden lg:flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition ${
                isCollapsed ? 'justify-center px-0' : ''
              }`}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 shrink-0" />
              ) : (
                <>
                  <PanelLeftClose className="w-4 h-4 shrink-0" />
                  <span>{t('shell.collapseMenu')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title={isCollapsed ? t('shell.logout') : undefined}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition ${
                isCollapsed ? 'lg:justify-center lg:px-0' : ''
              }`}
            >
              <LogOut className="w-[18px] h-[18px] shrink-0" />
              <span className={isCollapsed ? 'lg:hidden' : ''}>{t('shell.logout')}</span>
            </button>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0 h-dvh overflow-hidden">
          <header className="h-16 px-4 sm:px-6 flex items-center justify-between gap-3 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-white/10 sticky top-0 z-30 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="lg:hidden p-2 -ml-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate leading-tight">
                  {currentPageMeta.label}
                </h1>
                <p className="hidden sm:block text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  {currentPageMeta.sublabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Ctrl+K Search */}
              <button
                type="button"
                onClick={() => setIsPaletteOpen(true)}
                className="flex items-center gap-2 h-9 px-2.5 sm:px-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/20 transition text-xs font-medium"
                aria-label="Quick search"
              >
                <Search className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline">{t('shell.searchPlaceholder')}</span>
                <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[10px] font-semibold text-slate-400">
                  <Command className="w-2.5 h-2.5" />K
                </kbd>
              </button>

              {/* SI / EN Global Language Switcher */}
              {showLangToggle && (
                <button
                  type="button"
                  onClick={toggleLang}
                  title={t('shell.switchLangTitle')}
                  aria-label="Switch language"
                  className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-xs font-bold"
                >
                  <Languages className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  <span>{lang === 'si' ? 'EN' : 'සිං'}</span>
                </button>
              )}

              {/* Dark / Light Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                className="w-9 h-9 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70 flex items-center justify-center text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                aria-label="Toggle theme"
                title={isDarkMode ? t('shell.lightMode') : t('shell.darkMode')}
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Role Pill */}
              <div className="flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/70">
                <div
                  className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[11px] font-bold shrink-0"
                  style={{ backgroundColor: activeTheme.accentHex }}
                >
                  {adminRole.charAt(0)}
                </div>
                <span className="hidden sm:inline text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {adminRole}
                </span>
                <ShieldCheck className="hidden sm:inline w-3.5 h-3.5 text-emerald-500" />
              </div>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar flex flex-col">
            <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 min-w-0">
              {children}
            </main>

            <footer className="mt-auto border-t border-slate-200/70 dark:border-white/10 bg-white/50 dark:bg-slate-900/40 px-4 sm:px-6 py-3.5 text-center shrink-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {siteConfig.developer.label}{' '}
                <a
                  href={siteConfig.developer.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`font-semibold inline-flex items-center gap-1 hover:underline ${activeTheme.primaryText}`}
                >
                  {siteConfig.developer.name}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            </footer>
          </div>
        </div>

        {/* Command Palette */}
        {isPaletteOpen && (
          <div
            className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm flex items-start justify-center p-4 pt-16 sm:pt-24"
            onClick={() => setIsPaletteOpen(false)}
          >
            <div
              className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden animate-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-white/10">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  ref={paletteInputRef}
                  type="text"
                  value={paletteQuery}
                  onChange={(e) => setPaletteQuery(e.target.value)}
                  placeholder={t('shell.palettePlaceholder')}
                  className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setIsPaletteOpen(false)}
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                >
                  ESC
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto p-2 custom-scrollbar space-y-3">
                {filteredPalettePages.length > 0 && (
                  <div>
                    <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {t('shell.palettePages')}
                    </p>
                    <div className="space-y-0.5">
                      {filteredPalettePages.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.href}
                            type="button"
                            onClick={() => {
                              setIsPaletteOpen(false);
                              router.push(item.href);
                            }}
                            className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                                  {item.label}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate">{item.sublabel}</p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {paletteQuery.trim().length >= 2 && (
                  <div>
                    <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {t('shell.paletteStudents')} {paletteLoading ? t('shell.paletteSearching') : ''}
                    </p>
                    {filteredPaletteStudents.length === 0 && !paletteLoading ? (
                      <p className="px-3 py-3 text-xs text-slate-400">{t('shell.paletteNoStudents')}</p>
                    ) : (
                      <div className="space-y-0.5">
                        {filteredPaletteStudents.map((s) => (
                          <button
                            key={s._id}
                            type="button"
                            onClick={() => {
                              setIsPaletteOpen(false);
                              const target =
                                adminRole === 'Admin'
                                  ? `/admin/students?search=${encodeURIComponent(s.studentId || s.email || s.name)}`
                                  : '/admin/attendance';
                              router.push(target);
                            }}
                            className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                                {s.name}
                                {s.studentId && (
                                  <span className="ml-2 text-[11px] font-mono text-amber-600 dark:text-amber-400">
                                    #{s.studentId}
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {s.email} · {s.center} · {s.alYear}
                              </p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {filteredPalettePages.length === 0 && paletteQuery.trim().length < 2 && (
                  <p className="px-3 py-6 text-center text-sm text-slate-400">{t('shell.paletteEmpty')}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Confirm Modal */}
        {confirmState && (
          <div
            className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => closeConfirm(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl p-6 animate-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3.5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${confirmState.danger ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400' : `${activeTheme.primarySoftBg} ${activeTheme.primaryText}`}`}>
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {confirmState.title}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {confirmState.message}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 mt-6">
                <button
                  type="button"
                  onClick={() => closeConfirm(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  {confirmState.cancelText}
                </button>
                <button
                  type="button"
                  onClick={() => closeConfirm(true)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition ${
                    confirmState.danger
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : activeTheme.primaryBg
                  }`}
                >
                  {confirmState.confirmText}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Toast Stack */}
        {toasts.length > 0 && (
          <div className="fixed bottom-4 right-4 z-[120] flex flex-col gap-2 max-w-[calc(100vw-2rem)] sm:max-w-sm">
            {toasts.map((item) => {
              const Icon = item.type === 'success' ? CheckCircle2 : item.type === 'error' ? AlertTriangle : Info;
              const styleClass =
                item.type === 'success'
                  ? 'border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300'
                  : item.type === 'error'
                  ? 'border-rose-200 dark:border-rose-500/30 bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200';
              return (
                <div
                  key={item.id}
                  className={`flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium animate-fade-in ${styleClass}`}
                >
                  <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="flex-1 leading-snug">{item.message}</span>
                  <button
                    type="button"
                    onClick={() => dismissToast(item.id)}
                    className="opacity-60 hover:opacity-100 transition shrink-0"
                    aria-label="Dismiss notification"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminUIContext.Provider>
  );
}