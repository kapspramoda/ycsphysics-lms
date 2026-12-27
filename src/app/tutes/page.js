"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, Download, Lock, Search, FolderOpen } from 'lucide-react';
import StudentShell, { useStudentUI } from '@/components/student/StudentShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const TEXT = {
  si: {
    pageTitle: siteConfig.labels?.tutes || 'නිබන්ධන',
    searchPlaceholder: 'නිබන්ධනයේ නම සොයන්න...',
    allCategories: 'සියලු වර්ග',
    download: 'Download PDF',
    emptyTitle: 'දැනට නිබන්ධන කිසිවක් එක් කර නොමැත.',
    emptySub: 'ඔබ අදාළ පන්ති වලට ඇතුළත් වී ඇත්දැයි පරීක්ෂා කරන්න.',
  },
  en: {
    pageTitle: siteConfig.labels?.tutesEn || 'Tutorials',
    searchPlaceholder: 'Search tutorial by title...',
    allCategories: 'All Categories',
    download: 'Download PDF',
    emptyTitle: 'No tutorials available yet.',
    emptySub: 'Please check back later or verify your enrolled classes.',
  },
};

function StudentTutesContent() {
  const { user, lang } = useStudentUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];

  const [tutes, setTutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const fetchTutes = async () => {
      setLoading(true);
      const year = user.alYear || 'All';
      const classes = Array.isArray(user.classTypes) && user.classTypes.length > 0 ? user.classTypes : ['Theory'];
      const userPhone = user.username || user.email || '';

      try {
        const res = await fetch(`/api/tutes?year=${encodeURIComponent(year)}`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));

        if (!cancelled && Array.isArray(data.tutes) && data.tutes.length > 0) {
          const allowedTutes = data.tutes.filter((tute) => {
            if (tute.category === 'Marking') return false;

            const tuteClasses = tute.classTypes || [];
            if (tuteClasses.length > 0) {
              const hasClassAccess = tuteClasses.some((c) => classes.includes(c));
              if (!hasClassAccess) return false;
            } else {
              if (tute.category === 'Theory' && !classes.includes('Theory')) return false;
              if (tute.category === 'Revision' && !classes.includes('Revision')) return false;
            }

            if (tute.isPrivate) {
              const allowed = tute.allowedStudents || [];
              if (!allowed.includes(userPhone)) return false;
            }

            return true;
          });
          setTutes(allowedTutes);
        } else if (!cancelled) {
          setTutes([]);
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchTutes();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const categories = useMemo(
    () => ['All', ...new Set(tutes.map((t) => t.category).filter(Boolean))],
    [tutes]
  );

  const filteredTutes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return tutes.filter((t) => {
      if (filterCategory !== 'All' && t.category !== filterCategory) return false;
      if (term && !String(t.title || '').toLowerCase().includes(term)) return false;
      return true;
    });
  }, [tutes, filterCategory, searchTerm]);

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <BookOpen className={`w-6 h-6 ${activeTheme.primaryText}`} />
          {L.pageTitle}
        </h1>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={L.searchPlaceholder}
              className={`w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`}
            />
          </div>
          {categories.length > 2 && (
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className={`px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-800 dark:text-white outline-none focus:ring-2 transition ${activeTheme.ringFocus}`}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? L.allCategories : cat}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Content Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`${cardBase} h-28 animate-pulse`} />
          ))}
        </div>
      ) : filteredTutes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTutes.map((tute) => (
            <div
              key={tute._id}
              className={`${cardBase} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-md transition`}
            >
              <div className="min-w-0 space-y-1.5">
                <span
                  className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full inline-block border ${
                    tute.category === 'Revision'
                      ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                      : `${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`
                  }`}
                >
                  {tute.category || 'Theory'}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug flex items-start gap-1.5">
                  {tute.isPrivate && <Lock className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />}
                  <span className="break-words">{tute.title}</span>
                </h3>
              </div>

              <a
                href={tute.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center justify-center gap-2 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition shrink-0 ${activeTheme.primaryBg}`}
              >
                <Download className="w-4 h-4" />
                {L.download}
              </a>
            </div>
          ))}
        </div>
      ) : (
        <div className={`${cardBase} p-14 text-center`}>
          <FolderOpen className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
          <h2 className="text-lg font-bold text-slate-800 dark:text-white">{L.emptyTitle}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{L.emptySub}</p>
        </div>
      )}
    </div>
  );
}

export default function StudentTutesPage() {
  return (
    <StudentShell>
      <StudentTutesContent />
    </StudentShell>
  );
}