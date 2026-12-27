"use client";
import React, { useState, useEffect, useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { BarChart3, TrendingUp, Trophy, Award, FileSpreadsheet, Medal } from 'lucide-react';
import StudentShell, { useStudentUI } from '@/components/student/StudentShell';
import { activeTheme } from '@/config/siteConfig';

const TEXT = {
  si: {
    pageTitle: 'මගේ ප්‍රගති වාර්තාව',
    emptyTitle: 'තවමත් ලකුණු ඇතුළත් කර නොමැත.',
    emptySub: 'ප්‍රශ්න පත්‍ර සඳහා ලකුණු ඇතුළත් කළ පසු මෙහි ප්‍රස්තාරය දිස්වනු ඇත.',
    kpiAvg: 'සාමාන්‍ය ලකුණු',
    kpiBestScore: 'වැඩිම ලකුණ',
    kpiBestRank: 'හොඳම ස්ථානය',
    kpiTotal: 'මුළු පත්‍ර',
    chartTitle: 'ලකුණු විචලනය',
    myScore: 'මගේ ලකුණු',
    classHighest: 'පන්තියේ වැඩිම ලකුණ',
    tableTitle: 'සවිස්තරාත්මක ලකුණු සටහන',
    colPaper: 'ප්‍රශ්න පත්‍රය',
    colMyScore: 'මගේ ලකුණු',
    colRank: 'ස්ථානය (Rank)',
    colHighest: 'පන්තියේ වැඩිම',
    colGap: 'පරතරය (Gap)',
    highestBadge: 'Highest!',
  },
  en: {
    pageTitle: 'My Progress Report',
    emptyTitle: 'No marks recorded yet.',
    emptySub: 'Your marks chart and rankings will appear here once papers are graded.',
    kpiAvg: 'Average Score',
    kpiBestScore: 'Best Score',
    kpiBestRank: 'Best Rank',
    kpiTotal: 'Total Papers',
    chartTitle: 'Score Progression',
    myScore: 'My Score',
    classHighest: 'Class Highest',
    tableTitle: 'Detailed Marks Breakdown',
    colPaper: 'Paper Name',
    colMyScore: 'My Score',
    colRank: 'Rank',
    colHighest: 'Class Highest',
    colGap: 'Gap',
    highestBadge: 'Highest!',
  },
};

function StudentMarksContent() {
  const { user, isDarkMode, lang } = useStudentUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];

  const [marksData, setMarksData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const fetchMarks = async () => {
      setLoading(true);
      const userEmail = user.email || user.username || '';
      try {
        const res = await fetch(`/api/my-marks?email=${encodeURIComponent(userEmail)}`, {
          cache: 'no-store',
        });
        const data = await res.json().catch(() => ({}));
        if (!cancelled && Array.isArray(data.marks)) {
          setMarksData(data.marks);
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchMarks();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const summary = useMemo(() => {
    if (!marksData.length) return { avg: 0, bestScore: 0, bestRank: null, count: 0 };
    const scores = marksData.map((m) => Number(m.score || 0));
    const ranks = marksData.map((m) => Number(m.rank)).filter((r) => r > 0);
    return {
      avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      bestScore: Math.max(...scores),
      bestRank: ranks.length > 0 ? Math.min(...ranks) : null,
      count: marksData.length,
    };
  }, [marksData]);

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';
  const tickColor = isDarkMode ? '#94a3b8' : '#64748b';
  const gridColor = isDarkMode ? '#1e293b' : '#f1f5f9';

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
        <BarChart3 className={`w-6 h-6 ${activeTheme.primaryText}`} />
        {L.pageTitle}
      </h1>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => <div key={i} className={`${cardBase} h-24 animate-pulse`} />)}
          </div>
          <div className={`${cardBase} h-80 animate-pulse`} />
        </div>
      ) : marksData.length === 0 ? (
        <div className={`${cardBase} p-14 text-center`}>
          <FileSpreadsheet className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
          <h2 className="text-lg font-bold text-slate-800 dark:text-white">{L.emptyTitle}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{L.emptySub}</p>
        </div>
      ) : (
        <>
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`${cardBase} p-4 sm:p-5`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.kpiAvg}</span>
                <TrendingUp className={`w-4 h-4 ${activeTheme.primaryText}`} />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">{summary.avg}%</p>
            </div>
            <div className={`${cardBase} p-4 sm:p-5`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.kpiBestScore}</span>
                <Award className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">{summary.bestScore}%</p>
            </div>
            <div className={`${cardBase} p-4 sm:p-5`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.kpiBestRank}</span>
                <Trophy className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">
                {summary.bestRank ? `#${summary.bestRank}` : '—'}
              </p>
            </div>
            <div className={`${cardBase} p-4 sm:p-5`}>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{L.kpiTotal}</span>
                <FileSpreadsheet className="w-4 h-4 text-sky-500" />
              </div>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">{summary.count}</p>
            </div>
          </div>

          {/* Line Chart */}
          <section className={`${cardBase} p-5 sm:p-6`}>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-5 pb-3 border-b border-slate-200/80 dark:border-white/10 flex items-center gap-2">
              <TrendingUp className={`w-4 h-4 ${activeTheme.primaryText}`} />
              {L.chartTitle}
            </h2>
            <div className="h-[300px] sm:h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={marksData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="paperName" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: isDarkMode ? '1px solid rgba(255,255,255,0.1)' : 'none',
                      backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
                      color: isDarkMode ? '#f8fafc' : '#0f172a',
                      boxShadow: '0 8px 20px -4px rgb(0 0 0 / 0.2)',
                    }}
                  />
                  <Legend verticalAlign="top" height={36} wrapperStyle={{ fontWeight: 'bold', fontSize: '13px' }} />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name={L.myScore}
                    stroke={activeTheme.accentHex}
                    strokeWidth={3.5}
                    dot={{ r: 5, fill: activeTheme.accentHex, strokeWidth: 2, stroke: '#fff' }}
                    activeDot={{ r: 7 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="highestScore"
                    name={L.classHighest}
                    stroke="#10b981"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3, fill: '#10b981' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Detailed Table */}
          <section className={`${cardBase} overflow-hidden`}>
            <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/40">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{L.tableTitle}</h2>
            </div>
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[620px] text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-3.5 px-4 w-12 text-center">#</th>
                    <th className="py-3.5 px-4">{L.colPaper}</th>
                    <th className="py-3.5 px-4 text-center">{L.colMyScore}</th>
                    <th className="py-3.5 px-4 text-center">{L.colRank}</th>
                    <th className="py-3.5 px-4 text-center">{L.colHighest}</th>
                    <th className="py-3.5 px-4 text-center">{L.colGap}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {marksData.map((mark, idx) => {
                    const gap = Number(mark.highestScore || 0) - Number(mark.score || 0);
                    const rankColor =
                      mark.rank === 1
                        ? 'text-amber-500'
                        : mark.rank === 2
                        ? 'text-slate-400'
                        : mark.rank === 3
                        ? 'text-orange-500'
                        : 'text-indigo-600 dark:text-indigo-400';

                    return (
                      <tr key={mark._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3.5 px-4 text-center font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">{mark.paperName}</td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`text-lg font-black ${mark.score >= 75 ? 'text-emerald-600 dark:text-emerald-400' : mark.score >= 50 ? 'text-amber-500' : 'text-rose-500'}`}>
                            {mark.score}%
                          </span>
                        </td>
                        <td className={`py-3.5 px-4 text-center font-extrabold text-base ${rankColor}`}>
                          {mark.rank <= 3 ? (
                            <span className="inline-flex items-center gap-1">
                              <Medal className="w-4 h-4" /> #{mark.rank}
                            </span>
                          ) : (
                            `#${mark.rank}`
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold text-emerald-600 dark:text-emerald-400">
                          {mark.highestScore}%
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {gap <= 0 ? (
                            <span className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 rounded-full font-bold text-xs">
                              <Trophy className="w-3 h-3" /> {L.highestBadge}
                            </span>
                          ) : (
                            <span className="bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 px-2.5 py-0.5 rounded-full font-bold text-xs">
                              -{gap}%
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function StudentMarksPage() {
  return (
    <StudentShell>
      <StudentMarksContent />
    </StudentShell>
  );
}