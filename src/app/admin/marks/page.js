"use client";
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  BarChart3,
  Trophy,
  Search,
  Pencil,
  Trash2,
  Download,
  RefreshCw,
  Medal,
  Plus,
  X,
  FileText,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAdminUI } from '@/components/admin/AdminShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const MARKS_TEXT = {
  si: {
    addTitle: 'ලකුණු ඇතුළත් කිරීම',
    editTitle: 'ලකුණු සංස්කරණය',
    cohort: siteConfig.labels?.cohort || 'A/L වර්ෂය',
    examType: 'විභාග වර්ගය',
    studentLabel: 'සිසුවාගේ නම',
    searchPlaceholder: 'නම, ID හෝ WhatsApp අංකය ටයිප් කරන්න...',
    selectStudent: 'සිසුවෙකු තෝරන්න...',
    noStudentsFound: 'සිසුන් හමු නොවිණි',
    paperName: 'ප්‍රශ්න පත්‍රයේ නම',
    paperPlaceholder: 'නමක් තෝරන්න හෝ ටයිප් කරන්න',
    scoreLabel: 'ලබාගත් ලකුණු (%)',
    saveBtn: 'ලකුණු සුරකින්න',
    updateBtn: 'ලකුණු යාවත්කාලීන කරන්න',
    saving: 'සුරකිමින්...',
    recentTitle: 'මෑතකදී ඇතුළත් කළ ලකුණු',
    noData: 'දැනට ලකුණු දත්ත නොමැත.',
    refresh: 'Refresh',
    leaderboardsTitle: 'ප්‍රතිඵල ලේඛන (Leaderboards)',
    backfillBtn: 'පරණ සිසුන්ට IDs සාදන්න',
    backfilling: 'IDs සාදමින්...',
    noPaperMarks: 'මෙම වර්ෂය සඳහා දැනට ලකුණු ඇතුළත් කර නොමැත.',
    studentsCount: 'සිසුන්',
    topScore: 'වැඩිම ලකුණු',
    avgScore: 'සාමාන්‍යය',
    viewMarks: 'ලකුණු බලන්න',
    hideMarks: 'හකුළන්න',
    downloadPdf: 'PDF Download',
    exportExcel: 'Excel Export',
    rank: 'ස්ථානය',
    studentNameCol: 'සිසුවාගේ නම',
    idCol: 'ශිෂ්‍ය අංකය',
    typeCol: 'වර්ගය',
    scoreCol: 'ලකුණු',
    actionsCol: 'Actions',
    deleteTitle: 'ලකුණු සටහන මකා දමන්නද?',
    deleteBtn: 'මකන්න',
    selectStudentErr: 'කරුණාකර සිසුවෙකු තෝරන්න.',
    savedMsg: 'ලකුණු සාර්ථකව ඇතුළත් කරන ලදී!',
    updatedMsg: 'ලකුණු යාවත්කාලීන කරන ලදී!',
    deletedMsg: 'ලකුණු සටහන මකා දමන ලදී.',
    pdfPopupErr: 'Popup block වී ඇත — browser popup permission ලබා දෙන්න.',
    pdfSubtitle: 'Top 3 සඳහා නම + ID + ලකුණු · සෙසු සිසුන් සඳහා ID + ලකුණු',
  },
  en: {
    addTitle: 'Add Student Marks',
    editTitle: 'Edit Marks',
    cohort: siteConfig.labels?.cohortEn || 'A/L Year / Batch',
    examType: 'Exam Type',
    studentLabel: 'Student',
    searchPlaceholder: 'Search by name, ID, or WhatsApp...',
    selectStudent: 'Select a student...',
    noStudentsFound: 'No matching students',
    paperName: 'Paper Name',
    paperPlaceholder: 'Select or type paper name',
    scoreLabel: 'Score (%)',
    saveBtn: 'Save Marks',
    updateBtn: 'Update Marks',
    saving: 'Saving...',
    recentTitle: 'Recently Added Marks',
    noData: 'No marks recorded yet.',
    refresh: 'Refresh',
    leaderboardsTitle: 'Results Leaderboards',
    backfillBtn: 'Generate Missing IDs',
    backfilling: 'Generating...',
    noPaperMarks: 'No marks recorded for this batch yet.',
    studentsCount: 'Students',
    topScore: 'Top Score',
    avgScore: 'Average',
    viewMarks: 'View Marks',
    hideMarks: 'Collapse',
    downloadPdf: 'PDF Download',
    exportExcel: 'Excel Export',
    rank: 'Rank',
    studentNameCol: 'Student Name',
    idCol: 'Student ID',
    typeCol: 'Type',
    scoreCol: 'Score',
    actionsCol: 'Actions',
    deleteTitle: 'Delete mark entry?',
    deleteBtn: 'Delete',
    selectStudentErr: 'Please select a student.',
    savedMsg: 'Marks saved successfully!',
    updatedMsg: 'Marks updated successfully!',
    deletedMsg: 'Mark entry deleted.',
    pdfPopupErr: 'Popup blocked — please allow popups for PDF download.',
    pdfSubtitle: 'Top 3 show Name + ID + Score · Others show Student ID + Score',
  },
};

export default function AdminMarksPage() {
  const { toast, confirmAction, lang } = useAdminUI();
  const L = MARKS_TEXT[lang === 'en' ? 'en' : 'si'];
  const formRef = useRef(null);
  const defaultCohort = siteConfig.defaultCohorts?.[0] || '2026';

  const [formData, setFormData] = useState({
    email: '',
    paperName: '',
    score: '',
    alYear: defaultCohort,
    examType: 'Physical',
  });
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [backfillLoading, setBackfillLoading] = useState(false);

  const [allMarks, setAllMarks] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [questionPaperNames, setQuestionPaperNames] = useState([]);
  const [availableYears, setAvailableYears] = useState(
    siteConfig.defaultCohorts || ['2026', '2027', '2028', '2029']
  );

  const [isFetching, setIsFetching] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [selectedYearView, setSelectedYearView] = useState(defaultCohort);
  const [expandedPaper, setExpandedPaper] = useState(null);

  const fetchAll = useCallback(async () => {
    setIsFetching(true);
    try {
      const [marksRes, usersRes, classesRes, qRes] = await Promise.allSettled([
        fetch('/api/marks', { cache: 'no-store' }),
        fetch('/api/users?year=All', { cache: 'no-store' }),
        fetch('/api/classes', { cache: 'no-store' }),
        fetch('/api/questions', { cache: 'no-store' }),
      ]);

      let markYears = [];
      if (marksRes.status === 'fulfilled' && marksRes.value.ok) {
        const data = await marksRes.value.json().catch(() => ({}));
        const list = Array.isArray(data.marks) ? data.marks : [];
        setAllMarks(list);
        markYears = list.map((m) => String(m.alYear || '').trim()).filter(Boolean);
      }

      let studentYears = [];
      if (usersRes.status === 'fulfilled' && usersRes.value.ok) {
        const data = await usersRes.value.json().catch(() => ({}));
        const list = Array.isArray(data.users) ? data.users : [];
        setAllStudents(list);
        studentYears = list.map((s) => String(s.alYear || '').trim()).filter(Boolean);
      }

      let classYears = [];
      if (classesRes.status === 'fulfilled' && classesRes.value.ok) {
        const data = await classesRes.value.json().catch(() => ({}));
        const list = Array.isArray(data.classes) ? data.classes : [];
        classYears = list.map((c) => String(c.alYear || '').trim()).filter(Boolean);
      }

      if (qRes.status === 'fulfilled' && qRes.value.ok) {
        const data = await qRes.value.json().catch(() => ({}));
        const list = Array.isArray(data.questions) ? data.questions : [];
        setQuestionPaperNames([...new Set(list.map((q) => q.paperName).filter(Boolean))]);
      }

      const mergedYears = [
        ...new Set([...(siteConfig.defaultCohorts || []), ...classYears, ...studentYears, ...markYears]),
      ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      if (mergedYears.length > 0) setAvailableYears(mergedYears);
    } catch {
      toast('Error loading data.', 'error');
    } finally {
      setIsFetching(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchAll();
    const onUpdated = () => fetchAll();
    window.addEventListener('classesUpdated', onUpdated);
    return () => window.removeEventListener('classesUpdated', onUpdated);
  }, [fetchAll]);

  const studentsByEmail = useMemo(() => {
    const map = new Map();
    allStudents.forEach((s) => {
      if (s.email) map.set(s.email, s);
    });
    return map;
  }, [allStudents]);

  const missingIdsCount = useMemo(
    () => allStudents.filter((s) => !s.studentId || String(s.studentId).trim() === '').length,
    [allStudents]
  );

  const getStudentName = useCallback(
    (email) => studentsByEmail.get(email)?.name || email,
    [studentsByEmail]
  );

  const getStudentId = useCallback(
    (email) => studentsByEmail.get(email)?.studentId || '—',
    [studentsByEmail]
  );

  const existingPapers = useMemo(
    () => [
      ...new Set([
        ...allMarks.map((m) => m.paperName).filter(Boolean),
        ...questionPaperNames,
      ]),
    ],
    [allMarks, questionPaperNames]
  );

  const filteredCurrentYearStudents = useMemo(() => {
    const term = studentSearchTerm.trim().toLowerCase();
    return allStudents.filter((s) => {
      if (s.alYear !== formData.alYear) return false;
      if (!term) return true;
      return (
        String(s.name || '').toLowerCase().includes(term) ||
        String(s.email || '').toLowerCase().includes(term) ||
        String(s.studentId || '').toLowerCase().includes(term)
      );
    });
  }, [allStudents, formData.alYear, studentSearchTerm]);

  const handleBackfillIds = async () => {
    const ok = await confirmAction({
      title: lang === 'en' ? 'Generate Missing Student IDs?' : 'පරණ සිසුන්ට IDs සාදන්නද?',
      message:
        lang === 'en'
          ? `${missingIdsCount} student(s) currently have no Student ID. Generate IDs automatically for them?`
          : `Student ID නොමැති පරණ සිසුන් ${missingIdsCount} දෙනෙකුට ස්වයංක්‍රීයව IDs සකස් කරන්නද?`,
      confirmText: L.backfillBtn,
    });
    if (!ok) return;

    setBackfillLoading(true);
    try {
      const res = await fetch('/api/users/backfill-ids', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed.');
      toast(data.message || 'Done!', 'success');
      fetchAll();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setBackfillLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email) {
      toast(L.selectStudentErr, 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        email: formData.email,
        paperName: formData.paperName.trim(),
        score: Number(formData.score),
        alYear: formData.alYear,
        examType: formData.examType || 'Physical',
      };
      if (editingId) payload.id = editingId;

      const res = await fetch('/api/marks', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to save marks.');

      toast(editingId ? L.updatedMsg : L.savedMsg, 'success');
      setFormData((prev) => ({ ...prev, email: '', score: '' }));
      setStudentSearchTerm('');
      setEditingId(null);

      const marksRes = await fetch('/api/marks', { cache: 'no-store' });
      if (marksRes.ok) {
        const marksData = await marksRes.json().catch(() => ({}));
        if (Array.isArray(marksData.marks)) setAllMarks(marksData.marks);
      }
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (mark) => {
    setFormData({
      email: mark.email || '',
      paperName: mark.paperName || '',
      score: String(mark.score ?? ''),
      alYear: mark.alYear || defaultCohort,
      examType: mark.examType || 'Physical',
    });
    setEditingId(mark._id);
    setStudentSearchTerm('');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDelete = async (mark) => {
    const ok = await confirmAction({
      title: L.deleteTitle,
      message: `${getStudentName(mark.email)} — ${mark.paperName} (${mark.score}%)`,
      confirmText: L.deleteBtn,
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch('/api/marks', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mark._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Delete failed.');

      setAllMarks((prev) => prev.filter((m) => m._id !== mark._id));
      toast(L.deletedMsg, 'success');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const groupedMarks = useMemo(() => {
    if (!selectedYearView) return {};
    const groups = {};
    allMarks
      .filter((m) => m.alYear === selectedYearView)
      .forEach((mark) => {
        if (!groups[mark.paperName]) groups[mark.paperName] = [];
        groups[mark.paperName].push(mark);
      });
    Object.keys(groups).forEach((paper) => {
      groups[paper].sort((a, b) => Number(b.score) - Number(a.score));
    });
    return groups;
  }, [allMarks, selectedYearView]);

  const computeRanks = (rows) => {
    const result = [];
    rows.forEach((row, idx) => {
      const rank =
        idx > 0 && Number(row.score) === Number(rows[idx - 1].score)
          ? result[idx - 1].rank
          : idx + 1;
      result.push({ ...row, rank });
    });
    return result;
  };

  const exportPaperExcel = (paperName, rows) => {
    const ranked = computeRanks(rows);
    const exportRows = ranked.map((r) => {
      const student = studentsByEmail.get(r.email);
      return {
        Rank: r.rank,
        'Student ID': student?.studentId || '',
        Name: student?.name || r.email,
        WhatsApp: r.email,
        Center: student?.center || '',
        Type: r.examType || 'Physical',
        'Score (%)': r.score,
      };
    });
    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Results');
    const safeName = String(paperName).replace(/[^a-zA-Z0-9\u0D80-\u0DFF_-]+/g, '_');
    XLSX.writeFile(wb, `${siteConfig.exportFilePrefix || 'LMS'}_Marks_${selectedYearView}_${safeName}.xlsx`);
    toast(`Exported "${paperName}" to Excel.`, 'success');
  };

  // Top 3 show Name + ID + Score; Rank 4+ show Student ID + Score only
  const downloadPaperPdf = (paperName, rows) => {
    const win = window.open('', '_blank', 'width=850,height=950');
    if (!win) {
      toast(L.pdfPopupErr, 'error');
      return;
    }

    const ranked = computeRanks(rows);
    const topThree = ranked.filter((r) => r.rank <= 3);
    const others = ranked.filter((r) => r.rank > 3);

    const topHtml = topThree
      .map((r) => {
        const sid = getStudentId(r.email);
        const sname = getStudentName(r.email);
        const badge = r.rank === 1 ? '🥇 1st' : r.rank === 2 ? '🥈 2nd' : '🥉 3rd';
        return `<div class="top-card r${r.rank}">
          <div class="badge">${badge}</div>
          <div class="t-name">${escapeHtml(sname)}</div>
          <div class="t-id">ID: ${escapeHtml(sid !== '—' ? `#${sid}` : r.email)}</div>
          <div class="t-score">${escapeHtml(r.score)}%</div>
        </div>`;
      })
      .join('');

    const othersRowsHtml = others
      .map((r) => {
        const sid = getStudentId(r.email);
        return `<tr>
          <td class="c">#${r.rank}</td>
          <td class="mono">${escapeHtml(sid !== '—' ? `#${sid}` : r.email)}</td>
          <td class="c">${escapeHtml(r.examType || 'Physical')}</td>
          <td class="c bold">${escapeHtml(r.score)}%</td>
        </tr>`;
      })
      .join('');

    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(paperName)} - ${escapeHtml(selectedYearView)} Results</title>
<style>
  body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #0f172a; margin: 0; padding: 28px; background: #fff; }
  .header { text-align: center; border-bottom: 3px solid ${escapeHtml(activeTheme.accentHex)}; padding-bottom: 14px; margin-bottom: 22px; }
  .brand { font-size: 22px; font-weight: 800; color: ${escapeHtml(activeTheme.accentHex)}; margin: 0; }
  .paper { font-size: 18px; font-weight: 700; margin: 6px 0 4px; }
  .meta { font-size: 12px; color: #475569; margin: 0; }
  .top-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; }
  .top-card { border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 14px; text-align: center; background: #f8fafc; }
  .top-card.r1 { border-color: #f59e0b; background: #fffbeb; }
  .top-card.r2 { border-color: #94a3b8; background: #f8fafc; }
  .top-card.r3 { border-color: #d97706; background: #fff7ed; }
  .badge { font-size: 12px; font-weight: 800; margin-bottom: 6px; }
  .t-name { font-size: 15px; font-weight: 800; color: #0f172a; margin-bottom: 3px; }
  .t-id { font-family: ui-monospace, monospace; font-size: 12px; color: #475569; margin-bottom: 6px; }
  .t-score { font-size: 22px; font-weight: 900; color: ${escapeHtml(activeTheme.accentHex)}; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
  th { background: #0f172a; color: #fff; padding: 9px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.4px; }
  td { border-bottom: 1px solid #e2e8f0; padding: 8px 12px; }
  .c { text-align: center; }
  .mono { font-family: ui-monospace, monospace; font-weight: 700; }
  .bold { font-weight: 800; }
  .footer { margin-top: 26px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px; }
  @media print { body { padding: 12px; } }
</style>
</head>
<body>
  <div class="header">
    <p class="brand">${escapeHtml(siteConfig.brandName)}</p>
    <p class="paper">${escapeHtml(paperName)} — ${escapeHtml(selectedYearView)}</p>
    <p class="meta">Total Students: ${ranked.length} · Generated: ${new Date().toLocaleDateString()}</p>
  </div>

  ${topThree.length > 0 ? `<div class="top-grid">${topHtml}</div>` : ''}

  ${others.length > 0 ? `<table>
    <thead>
      <tr>
        <th class="c" style="width:80px;">Rank</th>
        <th>Student ID</th>
        <th class="c" style="width:120px;">Type</th>
        <th class="c" style="width:100px;">Score</th>
      </tr>
    </thead>
    <tbody>${othersRowsHtml}</tbody>
  </table>` : ''}

  <div class="footer">
    ${escapeHtml(siteConfig.developer?.label || 'Designed and developed by')} ${escapeHtml(siteConfig.developer?.name || 'esip.lk')}
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';
  const inputBase = `w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`;
  const labelBase = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="space-y-8 animate-fade-in">
      <datalist id="marks-paper-list">
        {existingPapers.map((p, i) => (
          <option key={i} value={p} />
        ))}
      </datalist>

      {/* Top Row: Entry Form + Recent Marks */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section ref={formRef} className={`${cardBase} xl:col-span-4`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              {editingId ? (
                <Pencil className="w-4 h-4 text-amber-500" />
              ) : (
                <Plus className={`w-4 h-4 ${activeTheme.primaryText}`} />
              )}
              {editingId ? L.editTitle : L.addTitle}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setFormData({
                    email: '',
                    paperName: '',
                    score: '',
                    alYear: defaultCohort,
                    examType: 'Physical',
                  });
                  setStudentSearchTerm('');
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelBase}>{L.cohort}</label>
                <select
                  value={formData.alYear}
                  onChange={(e) => {
                    setFormData({ ...formData, alYear: e.target.value, email: '' });
                    setStudentSearchTerm('');
                  }}
                  className={inputBase}
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelBase}>{L.examType}</label>
                <select
                  value={formData.examType}
                  onChange={(e) => setFormData({ ...formData, examType: e.target.value })}
                  className={inputBase}
                >
                  <option value="Physical">Physical</option>
                  <option value="Online">Online</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {L.studentLabel}
                </label>
                <span className={`text-[11px] font-bold ${activeTheme.primaryText}`}>
                  {filteredCurrentYearStudents.length} {L.studentsCount}
                </span>
              </div>

              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearchTerm}
                  onChange={(e) => setStudentSearchTerm(e.target.value)}
                  placeholder={L.searchPlaceholder}
                  className={`${inputBase} pl-8 py-2 text-xs`}
                />
              </div>

              <select
                required
                size={studentSearchTerm ? 4 : 1}
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className={`${inputBase} custom-scrollbar`}
              >
                <option value="" disabled>{L.selectStudent}</option>
                {filteredCurrentYearStudents.length === 0 ? (
                  <option value="" disabled>{L.noStudentsFound}</option>
                ) : (
                  filteredCurrentYearStudents.map((s) => (
                    <option key={s.email} value={s.email}>
                      {s.name}{s.studentId ? ` (#${s.studentId})` : ''} — {s.email}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className={labelBase}>{L.paperName}</label>
              <input
                type="text"
                required
                list="marks-paper-list"
                value={formData.paperName}
                onChange={(e) => setFormData({ ...formData, paperName: e.target.value })}
                placeholder={L.paperPlaceholder}
                className={inputBase}
              />
            </div>

            <div>
              <label className={labelBase}>{L.scoreLabel}</label>
              <input
                type="number"
                required
                min="0"
                max="100"
                step="any"
                value={formData.score}
                onChange={(e) => setFormData({ ...formData, score: e.target.value })}
                placeholder="e.g. 75"
                className={`${inputBase} text-lg font-bold`}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-60 ${
                editingId ? 'bg-amber-500 hover:bg-amber-600' : activeTheme.primaryBg
              }`}
            >
              {loading ? L.saving : editingId ? L.updateBtn : L.saveBtn}
            </button>
          </form>
        </section>

        {/* Recent Marks */}
        <section className={`${cardBase} xl:col-span-8 flex flex-col xl:max-h-[540px] xl:overflow-hidden`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <BarChart3 className={`w-4 h-4 ${activeTheme.primaryText}`} />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {L.recentTitle}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {missingIdsCount > 0 && (
                <button
                  type="button"
                  disabled={backfillLoading}
                  onClick={handleBackfillIds}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-300/60 dark:border-amber-500/30 text-xs font-bold hover:bg-amber-500/25 transition disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {backfillLoading ? L.backfilling : `${L.backfillBtn} (${missingIdsCount})`}
                </button>
              )}
              <button
                type="button"
                onClick={fetchAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                {L.refresh}
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto custom-scrollbar flex-1 space-y-2.5">
            {isFetching ? (
              <div className="space-y-2.5">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
                ))}
              </div>
            ) : allMarks.length === 0 ? (
              <p className="py-16 text-center text-sm text-slate-400">{L.noData}</p>
            ) : (
              allMarks.slice(0, 20).map((mark) => (
                <div
                  key={mark._id}
                  className="p-3.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {mark.paperName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {getStudentName(mark.email)}
                      </span>
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        #{getStudentId(mark.email)}
                      </span>
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                        {mark.alYear || 'N/A'}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {mark.examType || 'Physical'}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className={`text-lg font-extrabold ${activeTheme.primaryText}`}>
                      {mark.score}%
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(mark)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(mark)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Paper Cards Leaderboards (Inline Expand) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              {L.leaderboardsTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{L.pdfSubtitle}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {availableYears.map((year) => {
              const active = selectedYearView === year;
              return (
                <button
                  key={year}
                  type="button"
                  onClick={() => {
                    setSelectedYearView(year);
                    setExpandedPaper(null);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                    active
                      ? `${activeTheme.activeNav} border-transparent`
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {year}
                </button>
              );
            })}
          </div>
        </div>

        {Object.keys(groupedMarks).length === 0 ? (
          <div className={`${cardBase} p-12 text-center text-slate-400`}>
            <Trophy className="w-10 h-10 mx-auto mb-3 opacity-35" />
            <p className="text-sm font-semibold">{L.noPaperMarks}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Object.entries(groupedMarks).map(([paperName, rows]) => {
              const rankedRows = computeRanks(rows);
              const isExpanded = expandedPaper === paperName;
              const topScore = rankedRows[0]?.score ?? 0;
              const avgScore = Math.round(
                rows.reduce((sum, r) => sum + Number(r.score || 0), 0) / Math.max(1, rows.length)
              );

              return (
                <div
                  key={paperName}
                  className={`${cardBase} overflow-hidden transition-all ${
                    isExpanded ? 'md:col-span-2 xl:col-span-3 ring-2 ring-indigo-500/30' : 'hover:shadow-md'
                  }`}
                >
                  {/* Paper Card Header */}
              {/* Paper Card Header */}
                  <div
                    onClick={() => setExpandedPaper(isExpanded ? null : paperName)}
                    className={`p-5 cursor-pointer bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition flex flex-col gap-4 ${
                      isExpanded ? 'lg:flex-row lg:items-center lg:justify-between' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-start gap-2">
                        <FileText className={`w-4 h-4 shrink-0 mt-0.5 ${activeTheme.primaryText}`} />
                        <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug break-words">
                          {paperName}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Users className="w-3.5 h-3.5" /> {rows.length} {L.studentsCount}
                        </span>
                        <span className="whitespace-nowrap">
                          {L.topScore}: <strong className={activeTheme.primaryText}>{topScore}%</strong>
                        </span>
                        <span className="whitespace-nowrap">
                          {L.avgScore}: <strong className="text-slate-700 dark:text-slate-200">{avgScore}%</strong>
                        </span>
                      </div>
                    </div>

                    <div
                      className={`flex flex-wrap items-center gap-2 ${
                        isExpanded ? 'shrink-0' : 'pt-3 border-t border-slate-200/70 dark:border-white/10'
                      }`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => downloadPaperPdf(paperName, rows)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition"
                      >
                        <FileText className="w-3.5 h-3.5" /> {L.downloadPdf}
                      </button>
                      <button
                        type="button"
                        onClick={() => exportPaperExcel(paperName, rows)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
                      >
                        <Download className="w-3.5 h-3.5" /> {L.exportExcel}
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedPaper(isExpanded ? null : paperName)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition ml-auto"
                      >
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        {isExpanded ? L.hideMarks : L.viewMarks}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Inline Full Marks Table */}
                  {isExpanded && (
                    <div className="border-t border-slate-200/80 dark:border-white/10 overflow-x-auto custom-scrollbar">
                      <table className="w-full text-left border-collapse text-sm min-w-[600px]">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          <tr>
                            <th className="py-3 px-4 w-24 text-center">{L.rank}</th>
                            <th className="py-3 px-4">{L.studentNameCol}</th>
                            <th className="py-3 px-4">{L.idCol}</th>
                            <th className="py-3 px-4 text-center">{L.typeCol}</th>
                            <th className="py-3 px-4 text-center">{L.scoreCol}</th>
                            <th className="py-3 px-4 text-right">{L.actionsCol}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                          {rankedRows.map((mark) => {
                            const medalClass =
                              mark.rank === 1
                                ? 'text-amber-500'
                                : mark.rank === 2
                                ? 'text-slate-400'
                                : mark.rank === 3
                                ? 'text-orange-500'
                                : '';
                            return (
                              <tr key={mark._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                                <td className="py-3 px-4 text-center">
                                  {mark.rank <= 3 ? (
                                    <span className={`inline-flex items-center gap-1 font-extrabold ${medalClass}`}>
                                      <Medal className="w-4 h-4" /> #{mark.rank}
                                    </span>
                                  ) : (
                                    <span className="font-semibold text-slate-500 dark:text-slate-400">
                                      #{mark.rank}
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                                  {getStudentName(mark.email)}
                                </td>
                                <td className="py-3 px-4 font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                                  #{getStudentId(mark.email)}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                    {mark.examType || 'Physical'}
                                  </span>
                                </td>
                                <td className={`py-3 px-4 text-center font-extrabold text-base ${activeTheme.primaryText}`}>
                                  {mark.score}%
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex items-center justify-end gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEdit(mark)}
                                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition"
                                      title="Edit"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(mark)}
                                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                                      title="Delete"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}