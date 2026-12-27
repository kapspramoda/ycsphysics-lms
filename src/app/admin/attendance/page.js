"use client";
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckSquare,
  Check,
  X,
  Trash2,
  Calendar,
  MapPin,
  Download,
  RefreshCw,
  Users,
  Sparkles,
} from 'lucide-react';
import { useAdminUI } from '@/components/admin/AdminShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

function getLocalToday() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

const TEXT = {
  si: {
    singleTitle: 'තනි සිසුවෙකු සටහන් කිරීම',
    dateLabel: 'දිනය',
    noteLabel: 'ස්ථානය / පන්ති සටහන',
    notePlaceholder: 'මධ්‍යස්ථානය තෝරන්න හෝ ටයිප් කරන්න',
    cohortLabel: siteConfig.labels?.cohort || 'A/L වර්ෂය',
    studentLabel: 'සිසුවාගේ නම',
    selectStudent: 'සිසුවෙකු තෝරන්න...',
    noStudentsInBatch: 'මෙම කණ්ඩායමේ සිසුන් නැත',
    statusLabel: 'තත්ත්වය (Status)',
    markBtn: 'පැමිණීම සටහන් කරන්න',
    marking: 'සටහන් කරමින්...',
    monthlyTitle: 'මාසික පැමිණීමේ වාර්තා',
    exportExcel: 'Export Excel',
    noCenters: 'මධ්‍යස්ථාන නැත',
    quickMarkLabel: 'Quick Mark දිනය:',
    quickNotePlaceholder: 'පන්ති සටහන (Optional)',
    noCenterStudents: 'මෙම කණ්ඩායමට සහ මධ්‍යස්ථානයට අදාළ සිසුන් ලියාපදිංචි වී නොමැත.',
    studentsCount: 'සිසුන්',
    deleteTitle: 'පැමිණීමේ සටහන මකා දමන්නද?',
    deleteMsg: 'මෙම දිනයේ සිසුවාගේ පැමිණීමේ සටහන ඉවත් කරනු ඇත.',
    deleteBtn: 'මකන්න',
    selectStudentErr: 'කරුණාකර සිසුවෙකු තෝරන්න.',
    savedMsg: 'පැමිණීම සාර්ථකව සටහන් කරන ලදී!',
    deletedMsg: 'සටහන මකා දමන ලදී.',
    noExportData: 'Export කිරීමට සිසුන් නොමැත.',
    exportedMsg: 'පැමිණීමේ වාර්තාව Excel වෙත Export කළා.',
  },
  en: {
    singleTitle: 'Mark Single Student',
    dateLabel: 'Date',
    noteLabel: 'Center / Class Note',
    notePlaceholder: 'Select or type center/note',
    cohortLabel: siteConfig.labels?.cohortEn || 'A/L Year / Batch',
    studentLabel: 'Student Name',
    selectStudent: 'Select a student...',
    noStudentsInBatch: 'No students in this batch',
    statusLabel: 'Status',
    markBtn: 'Mark Attendance',
    marking: 'Saving...',
    monthlyTitle: 'Monthly Attendance Sheet',
    exportExcel: 'Export Excel',
    noCenters: 'No centers',
    quickMarkLabel: 'Quick Mark Date:',
    quickNotePlaceholder: 'Class note (Optional)',
    noCenterStudents: 'No students registered for this batch and center.',
    studentsCount: 'Students',
    deleteTitle: 'Delete attendance record?',
    deleteMsg: 'This student attendance entry for the selected day will be removed.',
    deleteBtn: 'Delete',
    selectStudentErr: 'Please select a student.',
    savedMsg: 'Attendance recorded successfully!',
    deletedMsg: 'Attendance record deleted.',
    noExportData: 'No students to export.',
    exportedMsg: 'Attendance exported to Excel.',
  },
};

export default function AdminAttendancePage() {
  const { toast, confirmAction, lang } = useAdminUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];

  const today = useMemo(() => getLocalToday(), []);
  const currentMonth = today.slice(0, 7);
  const defaultCohort = siteConfig.defaultCohorts?.[0] || '2026';

  const [formData, setFormData] = useState({
    date: today,
    alYear: defaultCohort,
    email: '',
    status: 'Present',
    note: '',
  });
  const [loading, setLoading] = useState(false);

  const [allStudents, setAllStudents] = useState([]);
  const [savedCenters, setSavedCenters] = useState([]);
  const [availableYears, setAvailableYears] = useState(
    siteConfig.defaultCohorts || ['2026', '2027', '2028', '2029']
  );

  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [isFetchingAttendance, setIsFetchingAttendance] = useState(false);

  const [viewMonth, setViewMonth] = useState(currentMonth);
  const [selectedYearView, setSelectedYearView] = useState(defaultCohort);
  const [selectedCenterView, setSelectedCenterView] = useState('');

  const [quickMarkDate, setQuickMarkDate] = useState(today);
  const [quickMarkNote, setQuickMarkNote] = useState('');

  const fetchMeta = useCallback(async () => {
    try {
      const [usersRes, classesRes, centersRes] = await Promise.allSettled([
        fetch('/api/users?year=All', { cache: 'no-store' }),
        fetch('/api/classes', { cache: 'no-store' }),
        fetch('/api/centers', { cache: 'no-store' }),
      ]);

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

      if (centersRes.status === 'fulfilled' && centersRes.value.ok) {
        const data = await centersRes.value.json().catch(() => ({}));
        setSavedCenters(Array.isArray(data.centers) ? data.centers : []);
      }

      const mergedYears = [
        ...new Set([...(siteConfig.defaultCohorts || []), ...classYears, ...studentYears]),
      ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      if (mergedYears.length > 0) setAvailableYears(mergedYears);
    } catch (error) {
      console.error('Attendance meta fetch error:', error);
    }
  }, []);

  useEffect(() => {
    fetchMeta();
    const onUpdated = () => fetchMeta();
    window.addEventListener('classesUpdated', onUpdated);
    return () => window.removeEventListener('classesUpdated', onUpdated);
  }, [fetchMeta]);

  const fetchAttendance = useCallback(async () => {
    if (!viewMonth || !selectedYearView) return;
    setIsFetchingAttendance(true);
    try {
      const res = await fetch(
        `/api/attendance?month=${encodeURIComponent(viewMonth)}&year=${encodeURIComponent(selectedYearView)}`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to load attendance.');
      setAttendanceRecords(Array.isArray(data.records) ? data.records : []);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setIsFetchingAttendance(false);
    }
  }, [viewMonth, selectedYearView, toast]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const allUniqueCenters = useMemo(() => {
    const defaults = (siteConfig.defaultCenters || []).map((c) => c.name);
    return [
      ...new Set([
        ...defaults,
        ...savedCenters.map((c) => String(c.center || '').trim()).filter(Boolean),
        ...allStudents.map((s) => String(s.center || 'Online').trim()).filter(Boolean),
      ]),
    ];
  }, [savedCenters, allStudents]);

  const studentsInYear = useMemo(
    () => allStudents.filter((s) => s.alYear === selectedYearView),
    [allStudents, selectedYearView]
  );

  const uniqueCentersInYear = useMemo(
    () => [...new Set(studentsInYear.map((s) => s.center || 'Online'))],
    [studentsInYear]
  );

  const activeCenter = uniqueCentersInYear.includes(selectedCenterView)
    ? selectedCenterView
    : uniqueCentersInYear[0] || '';

  useEffect(() => {
    setQuickMarkNote(activeCenter);
  }, [activeCenter]);

  const centerStudents = useMemo(
    () => studentsInYear.filter((s) => (s.center || 'Online') === activeCenter),
    [studentsInYear, activeCenter]
  );

  const currentYearStudents = useMemo(
    () => allStudents.filter((s) => s.alYear === formData.alYear),
    [allStudents, formData.alYear]
  );

  const { uniqueDates, attendanceMap, dateNotes } = useMemo(() => {
    const dates = [...new Set(attendanceRecords.map((r) => r.date))].sort();
    const map = {};
    const notes = {};
    attendanceRecords.forEach((record) => {
      if (!map[record.email]) map[record.email] = {};
      map[record.email][record.date] = { status: record.status, id: record._id };
      if (record.note) notes[record.date] = record.note;
    });
    return { uniqueDates: dates, attendanceMap: map, dateNotes: notes };
  }, [attendanceRecords]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email) {
      toast(L.selectStudentErr, 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to record attendance.');

      toast(L.savedMsg, 'success');

      const idx = currentYearStudents.findIndex((s) => s.email === formData.email);
      if (idx !== -1 && idx < currentYearStudents.length - 1) {
        setFormData((prev) => ({ ...prev, email: currentYearStudents[idx + 1].email }));
      }
      fetchAttendance();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickMark = async (email, status) => {
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: quickMarkDate,
          alYear: selectedYearView,
          email,
          status,
          note: quickMarkNote,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed.');

      toast(`${status} marked.`, 'success');
      fetchAttendance();
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirmAction({
      title: L.deleteTitle,
      message: L.deleteMsg,
      confirmText: L.deleteBtn,
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch('/api/attendance', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Delete failed.');

      toast(L.deletedMsg, 'success');
      fetchAttendance();
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const exportMonthlyExcel = () => {
    if (centerStudents.length === 0) {
      toast(L.noExportData, 'info');
      return;
    }
    const rows = centerStudents.map((s) => {
      const row = {
        'Student ID': s.studentId || '',
        Name: s.name,
        WhatsApp: s.email,
      };
      let presentCount = 0;
      uniqueDates.forEach((d) => {
        const cell = attendanceMap[s.email]?.[d];
        const col = dateNotes[d] ? `${d} (${dateNotes[d]})` : d;
        row[col] = cell ? (cell.status === 'Present' ? 'P' : 'A') : '-';
        if (cell?.status === 'Present') presentCount++;
      });
      row['Total Present'] = presentCount;
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
    XLSX.writeFile(wb, `${siteConfig.exportFilePrefix || 'LMS'}_Attendance_${selectedYearView}_${viewMonth}.xlsx`);
    toast(L.exportedMsg, 'success');
  };

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';
  const inputBase = `w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`;
  const labelBase = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="space-y-5 animate-fade-in">
      <datalist id="attendance-centers-list">
        {allUniqueCenters.map((center) => (
          <option key={center} value={center} />
        ))}
      </datalist>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Single Student Mark Form */}
        <section className={`${cardBase} xl:col-span-3 flex flex-col`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckSquare className={`w-4 h-4 ${activeTheme.primaryText}`} />
              {L.singleTitle}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5">
            <div>
              <label className={labelBase}>{L.dateLabel}</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className={inputBase}
              />
            </div>

            <div>
              <label className={labelBase}>{L.noteLabel}</label>
              <input
                type="text"
                list="attendance-centers-list"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                className={inputBase}
                placeholder={L.notePlaceholder}
              />
            </div>

            <div>
              <label className={labelBase}>{L.cohortLabel}</label>
              <select
                value={formData.alYear}
                onChange={(e) => setFormData({ ...formData, alYear: e.target.value, email: '' })}
                className={inputBase}
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelBase}>{L.studentLabel}</label>
              <select
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className={inputBase}
              >
                <option value="" disabled>{L.selectStudent}</option>
                {currentYearStudents.length === 0 ? (
                  <option value="" disabled>{L.noStudentsInBatch}</option>
                ) : (
                  currentYearStudents.map((s) => (
                    <option key={s.email} value={s.email}>
                      {s.name} ({s.center || 'Online'})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className={labelBase}>{L.statusLabel}</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, status: 'Present' })}
                  className={`py-2.5 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition ${
                    formData.status === 'Present'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Check className="w-4 h-4" /> Present
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, status: 'Absent' })}
                  className={`py-2.5 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition ${
                    formData.status === 'Absent'
                      ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <X className="w-4 h-4" /> Absent
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-60 ${activeTheme.primaryBg}`}
            >
              {loading ? L.marking : L.markBtn}
            </button>
          </form>
        </section>

        {/* Right: Monthly Attendance Matrix */}
        <section className={`${cardBase} xl:col-span-9 flex flex-col min-w-0`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calendar className={`w-4 h-4 ${activeTheme.primaryText}`} />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {L.monthlyTitle}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fetchAttendance}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isFetchingAttendance ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={exportMonthlyExcel}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  {L.exportExcel}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="month"
                value={viewMonth}
                onChange={(e) => setViewMonth(e.target.value)}
                className={inputBase}
              />
              <select
                value={selectedYearView}
                onChange={(e) => setSelectedYearView(e.target.value)}
                className={inputBase}
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </select>
              <select
                value={activeCenter}
                onChange={(e) => setSelectedCenterView(e.target.value)}
                className={inputBase}
              >
                {uniqueCentersInYear.length === 0 ? (
                  <option value="" disabled>{L.noCenters}</option>
                ) : (
                  uniqueCentersInYear.map((c) => <option key={c} value={c}>{c}</option>)
                )}
              </select>
            </div>

            {/* Quick Mark Bar */}
            <div className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-3 ${activeTheme.primarySoftBg} ${activeTheme.primaryBorder}`}>
              <span className={`inline-flex items-center gap-1.5 text-xs font-bold shrink-0 ${activeTheme.primaryText}`}>
                <Sparkles className="w-4 h-4" />
                {L.quickMarkLabel}
              </span>
              <div className="flex flex-1 flex-wrap gap-2">
                <input
                  type="date"
                  value={quickMarkDate}
                  onChange={(e) => setQuickMarkDate(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-white outline-none"
                />
                <input
                  type="text"
                  value={quickMarkNote}
                  onChange={(e) => setQuickMarkNote(e.target.value)}
                  placeholder={L.quickNotePlaceholder}
                  className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-white outline-none"
                />
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {centerStudents.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm font-semibold">{L.noCenterStudents}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {selectedYearView} · {activeCenter}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 font-semibold">
                    {centerStudents.length} {L.studentsCount}
                  </span>
                </div>

                <div className="overflow-auto max-h-[60dvh] custom-scrollbar rounded-xl border border-slate-200 dark:border-white/10">
                  <table className="w-full text-left border-collapse whitespace-nowrap text-sm">
                    <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800 text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="p-3.5 font-bold border-r border-slate-200 dark:border-white/10 sticky left-0 z-30 bg-slate-100 dark:bg-slate-800 min-w-[200px]">
                          {L.studentLabel}
                        </th>
                        <th className={`p-3 text-center border-r border-slate-200 dark:border-white/10 min-w-[115px] ${activeTheme.primarySoftBg}`}>
                          <div className={`text-base font-extrabold ${activeTheme.primaryText}`}>
                            {quickMarkDate.split('-')[2]}{' '}
                            <span className="text-[11px] font-medium">({quickMarkDate.split('-')[1]})</span>
                          </div>
                          <div className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[100px] mx-auto mt-0.5">
                            {quickMarkNote || 'Quick Mark'}
                          </div>
                        </th>
                        {uniqueDates.map((date) => {
                          const day = date.split('-')[2];
                          const note = dateNotes[date];
                          return (
                            <th key={date} className="p-3 text-center border-r border-slate-200 dark:border-white/10 min-w-[82px]">
                              <div className="text-base font-extrabold text-slate-800 dark:text-slate-100">{day}</div>
                              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[72px] mx-auto mt-0.5" title={note || ''}>
                                {note || '-'}
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {centerStudents.map((student) => (
                        <tr key={student.email} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                          <td className="p-3.5 border-r border-slate-200 dark:border-white/10 sticky left-0 z-10 bg-white dark:bg-slate-900">
                            <p className="font-semibold text-slate-900 dark:text-white leading-tight">{student.name}</p>
                            <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                              {student.studentId ? `#${student.studentId} · ` : ''}{student.email}
                            </p>
                          </td>

                          <td className={`p-2 text-center border-r border-slate-200 dark:border-white/10 ${activeTheme.primarySoftBg}`}>
                            <div className="flex justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleQuickMark(student.email, 'Present')}
                                title="Mark Present"
                                className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white transition flex items-center justify-center"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickMark(student.email, 'Absent')}
                                title="Mark Absent"
                                className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition flex items-center justify-center"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </td>

                          {uniqueDates.map((date) => {
                            const cell = attendanceMap[student.email]?.[date];
                            return (
                              <td key={date} className="p-2 text-center border-r border-slate-100 dark:border-white/5 group relative">
                                {cell ? (
                                  <div className="flex items-center justify-center">
                                    <span
                                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                                        cell.status === 'Present'
                                          ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                          : 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                                      }`}
                                    >
                                      {cell.status === 'Present' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(cell.id)}
                                      title={L.deleteBtn}
                                      className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 p-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-rose-500 shadow-sm transition"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-slate-300 dark:text-slate-700">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}