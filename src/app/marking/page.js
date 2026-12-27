"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Download, Lock, Search, FolderOpen, ArrowLeft } from 'lucide-react';
import StudentShell, { useStudentUI } from '@/components/student/StudentShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const TEXT = {
  si: {
    pageTitle: siteConfig.labels?.markingSchemes || 'Marking Schemes',
    searchPlaceholder: 'Marking Scheme සොයන්න...',
    badge: 'MARKING SCHEME',
    download: 'Download PDF',
    emptyTitle: 'දැනට Marking Schemes කිසිවක් එක් කර නොමැත.',
    emptySub: 'ඔබ අදාළ පන්ති වලට ඇතුළත් වී ඇත්දැයි පරීක්ෂා කරන්න.',
    lockedTitle: 'අවසර නැත',
    lockedSub: 'මෙම Marking Schemes නැරඹීමට ඔබට Paper Class සඳහා ලියාපදිංචි වීමට අවශ්‍ය වේ.',
    backHome: 'මුල් තිරයට යන්න',
  },
  en: {
    pageTitle: 'Marking Schemes',
    searchPlaceholder: 'Search marking scheme...',
    badge: 'MARKING SCHEME',
    download: 'Download PDF',
    emptyTitle: 'No Marking Schemes available yet.',
    emptySub: 'Please check back later or verify your enrolled classes.',
    lockedTitle: 'Access Restricted',
    lockedSub: 'You must be enrolled in the Paper Class to view these Marking Schemes.',
    backHome: 'Back to Dashboard',
  },
};

function MarkingSchemesContent() {
  const router = useRouter();
  const { user, lang } = useStudentUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];

  const [markings, setMarkings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const userClasses = Array.isArray(user?.classTypes) ? user.classTypes : ['Theory'];
  const hasPaperAccess = userClasses.includes('Paper');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const fetchMarkings = async () => {
      setLoading(true);
      const year = user.alYear || 'All';
      const userPhone = user.username || user.email || '';

      try {
        const res = await fetch(`/api/tutes?year=${encodeURIComponent(year)}`, { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));

        if (!cancelled && Array.isArray(data.tutes) && data.tutes.length > 0) {
          const filtered = data.tutes.filter((tute) => {
            if (tute.category !== 'Marking') return false;

            const tuteClasses = tute.classTypes || [];
            if (tuteClasses.length > 0) {
              const hasClassAccess = tuteClasses.some((c) => userClasses.includes(c));
              if (!hasClassAccess) return false;
            } else {
              if (!userClasses.includes('Paper')) return false;
            }

            if (tute.isPrivate) {
              const allowed = tute.allowedStudents || [];
              if (!allowed.includes(userPhone)) return false;
            }

            return true;
          });
          setMarkings(filtered);
        } else if (!cancelled) {
          setMarkings([]);
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchMarkings();
    return () => {
      cancelled = true;
    };
  }, [user, userClasses]);

  const visibleMarkings = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return markings;
    return markings.filter((m) => String(m.title || '').toLowerCase().includes(term));
  }, [markings, searchTerm]);

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';

  if (!loading && !hasPaperAccess) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className={`${cardBase} p-8 max-w-md w-full text-center`}>
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{L.lockedTitle}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">{L.lockedSub}</p>
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className={`w-full inline-flex items-center justify-center gap-2 text-white px-6 py-3 rounded-xl font-bold text-sm transition ${activeTheme.primaryBg}`}
          >
            <ArrowLeft className="w-4 h-4" /> {L.backHome}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
          {L.pageTitle}
        </h1>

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
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`${cardBase} h-28 animate-pulse`} />
          ))}
        </div>
      ) : visibleMarkings.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleMarkings.map((mark) => (
            <div
              key={mark._id}
              className={`${cardBase} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-md transition`}
            >
              <div className="min-w-0 space-y-1.5">
                <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full inline-block bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                  {L.badge}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug flex items-start gap-1.5">
                  {mark.isPrivate && <Lock className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />}
                  <span className="break-words">{mark.title}</span>
                </h3>
              </div>

              <a
                href={mark.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-sm transition shrink-0"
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

export default function MarkingSchemesPage() {
  return (
    <StudentShell>
      <MarkingSchemesContent />
    </StudentShell>
  );
}