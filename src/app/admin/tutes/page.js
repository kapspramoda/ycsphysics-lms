"use client";
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Search,
  RefreshCw,
  X,
  ExternalLink,
  FolderOpen,
} from 'lucide-react';
import { useAdminUI } from '@/components/admin/AdminShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const getClassLabel = (value) => {
  const found = (siteConfig.defaultClassTypes || []).find((c) => c.value === value);
  return found ? found.label : value;
};

const CATEGORIES = Array.isArray(siteConfig.defaultTuteCategories) && siteConfig.defaultTuteCategories.length > 0
  ? siteConfig.defaultTuteCategories
  : [
      { value: 'Theory', label: 'Theory' },
      { value: 'Revision', label: 'Revision' },
      { value: 'Marking', label: 'Marking Scheme' },
    ];

const TEXT = {
  si: {
    addTitle: 'නව නිබන්ධනයක් එක් කිරීම',
    editTitle: 'නිබන්ධනය යාවත්කාලීන කිරීම',
    titleLabel: 'මාතෘකාව',
    titlePlaceholder: 'උදා: තාපය - Theory Tute 01',
    pdfLabel: 'PDF Link (Google Drive / URL)',
    categoryLabel: 'වර්ගය (Category)',
    classTypeLabel: 'පන්ති වර්ගය',
    cohortLabel: siteConfig.labels?.cohort || 'A/L වර්ෂය',
    privateLabel: 'තෝරාගත් සිසුන්ට පමණක් (Private)',
    allowedLabel: 'අවසර ඇති WhatsApp අංක (කොමාවකින් වෙන් කර)',
    saving: 'රැඳී සිටින්න...',
    addBtn: 'පද්ධතියට එක් කරන්න',
    updateBtn: 'යාවත්කාලීන කරන්න',
    cancelBtn: 'අවලංගු කරන්න',
    listTitle: `${siteConfig.labels?.tutes || 'නිබන්ධන'} සහ විවරණ`,
    searchPlaceholder: 'මාතෘකාවෙන් සොයන්න...',
    allCategories: 'සියලු වර්ග',
    allYears: 'සියලු කණ්ඩායම්',
    empty: 'දැනට නිබන්ධන කිසිවක් නොමැත.',
    deleteTitle: 'නිබන්ධනය මකා දමන්නද?',
    deleteBtn: 'මකා දමන්න',
    errRequired: 'අවම වශයෙන් එක් පන්ති වර්ගයක් සහ කණ්ඩායමක් තෝරන්න.',
    addedMsg: 'නිබන්ධනය සාර්ථකව එක් කළා!',
    updatedMsg: 'නිබන්ධනය සාර්ථකව යාවත්කාලීන විය!',
    shownMsg: 'නිබන්ධනය සිසුන්ට පෙන්වයි.',
    hiddenMsg: 'නිබන්ධනය සිසුන්ගෙන් සඟවන ලදී.',
    deletedMsg: 'නිබන්ධනය මකා දමන ලදී.',
  },
  en: {
    addTitle: 'Add New Tutorial',
    editTitle: 'Edit Tutorial',
    titleLabel: 'Title',
    titlePlaceholder: 'e.g. Heat - Theory Tute 01',
    pdfLabel: 'PDF Link (Google Drive / URL)',
    categoryLabel: 'Category',
    classTypeLabel: 'Class Types',
    cohortLabel: siteConfig.labels?.cohortEn || 'A/L Year / Batch',
    privateLabel: 'Private (Selected students only)',
    allowedLabel: 'Allowed WhatsApp Numbers (comma-separated)',
    saving: 'Saving...',
    addBtn: 'Add Tutorial',
    updateBtn: 'Update Tutorial',
    cancelBtn: 'Cancel',
    listTitle: 'Tutorials & Marking Schemes',
    searchPlaceholder: 'Search by title...',
    allCategories: 'All Categories',
    allYears: 'All Batches',
    empty: 'No tutorials found.',
    deleteTitle: 'Delete this tutorial?',
    deleteBtn: 'Delete',
    errRequired: 'Please select at least one class type and batch.',
    addedMsg: 'Tutorial added successfully!',
    updatedMsg: 'Tutorial updated successfully!',
    shownMsg: 'Tutorial is now visible to students.',
    hiddenMsg: 'Tutorial hidden from students.',
    deletedMsg: 'Tutorial deleted.',
  },
};

export default function AdminTutesPage() {
  const { toast, confirmAction, lang } = useAdminUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];
  const defaultCohort = siteConfig.defaultCohorts?.[0] || '2027';

  const createInitialForm = useCallback(
    () => ({
      title: '',
      pdfUrl: '',
      category: CATEGORIES[0].value,
      classTypes: ['Theory'],
      alYears: [defaultCohort],
      isPrivate: false,
      allowedStudents: '',
    }),
    [defaultCohort]
  );

  const [formData, setFormData] = useState(() => ({
    title: '',
    pdfUrl: '',
    category: CATEGORIES[0].value,
    classTypes: ['Theory'],
    alYears: [defaultCohort],
    isPrivate: false,
    allowedStudents: '',
  }));

  const [availableYears, setAvailableYears] = useState(
    siteConfig.defaultCohorts || ['2026', '2027', '2028', '2029']
  );
  const [availableClassTypes, setAvailableClassTypes] = useState(
    (siteConfig.defaultClassTypes || []).map((c) => c.value)
  );

  const [tutes, setTutes] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [loading, setLoading] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterYear, setFilterYear] = useState('All');

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editTuteData, setEditTuteData] = useState(null);

  const fetchClasses = useCallback(async () => {
    try {
      const res = await fetch('/api/classes', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.classes) && data.classes.length > 0) {
        const years = data.classes.map((c) => String(c.alYear || '').trim()).filter(Boolean);
        const types = data.classes.map((c) => String(c.classType || '').trim()).filter(Boolean);
        if (years.length > 0) {
          setAvailableYears((prev) =>
            [...new Set([...prev, ...years])].sort((a, b) =>
              a.localeCompare(b, undefined, { numeric: true })
            )
          );
        }
        if (types.length > 0) {
          setAvailableClassTypes((prev) => [...new Set([...prev, ...types])]);
        }
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  }, []);

  const fetchTutes = useCallback(async () => {
    setIsFetching(true);
    try {
      const res = await fetch('/api/tutes?admin=true', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to load tutorials.');
      const list = Array.isArray(data.tutes) ? data.tutes : [];
      setTutes(list);

      const yearsFromTutes = list
        .flatMap((t) => (Array.isArray(t.alYears) ? t.alYears.map(String) : []))
        .filter(Boolean);
      const typesFromTutes = list
        .flatMap((t) => (Array.isArray(t.classTypes) ? t.classTypes.map(String) : []))
        .filter(Boolean);

      if (yearsFromTutes.length > 0) {
        setAvailableYears((prev) =>
          [...new Set([...prev, ...yearsFromTutes])].sort((a, b) =>
            a.localeCompare(b, undefined, { numeric: true })
          )
        );
      }
      if (typesFromTutes.length > 0) {
        setAvailableClassTypes((prev) => [...new Set([...prev, ...typesFromTutes])]);
      }
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setIsFetching(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchTutes();
    fetchClasses();
    const onUpdated = () => fetchClasses();
    window.addEventListener('classesUpdated', onUpdated);
    return () => window.removeEventListener('classesUpdated', onUpdated);
  }, [fetchTutes, fetchClasses]);

  const toggleAddArray = (field, value) => {
    setFormData((prev) => {
      const list = Array.isArray(prev[field]) ? prev[field] : [];
      return {
        ...prev,
        [field]: list.includes(value) ? list.filter((i) => i !== value) : [...list, value],
      };
    });
  };

  const toggleEditArray = (field, value) => {
    setEditTuteData((prev) => {
      if (!prev) return prev;
      const list = Array.isArray(prev[field]) ? prev[field] : [];
      return {
        ...prev,
        [field]: list.includes(value) ? list.filter((i) => i !== value) : [...list, value],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.classTypes.length || !formData.alYears.length) {
      toast(L.errRequired, 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/tutes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title.trim(),
          pdfUrl: formData.pdfUrl.trim(),
          category: formData.category,
          classTypes: formData.classTypes,
          alYears: formData.alYears,
          isPrivate: Boolean(formData.isPrivate),
          allowedStudents: formData.isPrivate
            ? String(formData.allowedStudents || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to add tutorial.');

      toast(L.addedMsg, 'success');
      setFormData(createInitialForm());
      fetchTutes();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (tute) => {
    const years = Array.isArray(tute.alYears) ? tute.alYears.map(String) : [];
    const classes = Array.isArray(tute.classTypes) ? tute.classTypes.map(String) : [];
    if (years.length > 0) {
      setAvailableYears((prev) =>
        [...new Set([...prev, ...years])].sort((a, b) =>
          a.localeCompare(b, undefined, { numeric: true })
        )
      );
    }
    if (classes.length > 0) {
      setAvailableClassTypes((prev) => [...new Set([...prev, ...classes])]);
    }

    setEditTuteData({
      id: tute._id,
      title: tute.title || '',
      pdfUrl: tute.pdfUrl || '',
      category: tute.category || CATEGORIES[0].value,
      classTypes: classes,
      alYears: years,
      isPrivate: Boolean(tute.isPrivate),
      allowedStudents: Array.isArray(tute.allowedStudents) ? tute.allowedStudents.join(', ') : '',
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editTuteData) return;
    if (!editTuteData.classTypes.length || !editTuteData.alYears.length) {
      toast(L.errRequired, 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/tutes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editTuteData.id,
          title: editTuteData.title.trim(),
          pdfUrl: editTuteData.pdfUrl.trim(),
          category: editTuteData.category,
          classTypes: editTuteData.classTypes,
          alYears: editTuteData.alYears,
          isPrivate: Boolean(editTuteData.isPrivate),
          allowedStudents: editTuteData.isPrivate
            ? String(editTuteData.allowedStudents || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Update failed.');

      toast(L.updatedMsg, 'success');
      setIsEditModalOpen(false);
      setEditTuteData(null);
      fetchTutes();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleVisibility = async (tute) => {
    const nextVisible = tute.isVisible === false;
    try {
      const res = await fetch('/api/tutes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: tute._id, isVisible: nextVisible }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed.');

      setTutes((prev) =>
        prev.map((t) => (t._id === tute._id ? { ...t, isVisible: nextVisible } : t))
      );
      toast(nextVisible ? L.shownMsg : L.hiddenMsg, 'success');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const deleteTute = async (tute) => {
    const ok = await confirmAction({
      title: L.deleteTitle,
      message: `"${tute.title}"`,
      confirmText: L.deleteBtn,
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch('/api/tutes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: tute._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Delete failed.');

      setTutes((prev) => prev.filter((t) => t._id !== tute._id));
      toast(L.deletedMsg, 'success');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const filteredTutes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return tutes.filter((t) => {
      if (term && !String(t.title || '').toLowerCase().includes(term)) return false;
      if (filterCategory !== 'All' && t.category !== filterCategory) return false;
      if (filterYear !== 'All' && !(Array.isArray(t.alYears) && t.alYears.includes(filterYear))) {
        return false;
      }
      return true;
    });
  }, [tutes, searchTerm, filterCategory, filterYear]);

  const getCategoryStyle = (cat) => {
    if (cat === 'Theory') {
      return 'bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200/70 dark:border-purple-500/25';
    }
    if (cat === 'Revision') {
      return 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-500/25';
    }
    return 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-500/25';
  };

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';
  const inputBase = `w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`;
  const labelBase = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Add Tute Form */}
        <section className={`${cardBase} xl:col-span-4 flex flex-col xl:max-h-[calc(100dvh-9rem)] xl:overflow-hidden`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 shrink-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className={`w-4 h-4 ${activeTheme.primaryText}`} />
              {L.addTitle}
            </h2>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto custom-scrollbar flex-1">
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className={labelBase}>{L.titleLabel}</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className={inputBase}
                  placeholder={L.titlePlaceholder}
                />
              </div>

              <div>
                <label className={labelBase}>{L.pdfLabel}</label>
                <input
                  type="url"
                  required
                  value={formData.pdfUrl}
                  onChange={(e) => setFormData({ ...formData, pdfUrl: e.target.value })}
                  className={inputBase}
                  placeholder="https://drive.google.com/..."
                />
              </div>

              <div>
                <label className={labelBase}>{L.categoryLabel}</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className={inputBase}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelBase}>{L.classTypeLabel}</label>
                <div className="flex flex-wrap gap-2">
                  {availableClassTypes.map((cls) => {
                    const active = formData.classTypes.includes(cls);
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => toggleAddArray('classTypes', cls)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          active
                            ? `${activeTheme.activeNav} border-transparent`
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {getClassLabel(cls)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className={labelBase}>{L.cohortLabel}</label>
                <div className="flex flex-wrap gap-2">
                  {availableYears.map((yr) => {
                    const active = formData.alYears.includes(yr);
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => toggleAddArray('alYears', yr)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          active
                            ? `${activeTheme.activeNav} border-transparent`
                            : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40 cursor-pointer">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Lock className="w-4 h-4 text-purple-500" />
                  {L.privateLabel}
                </span>
                <input
                  type="checkbox"
                  checked={formData.isPrivate}
                  onChange={(e) => setFormData({ ...formData, isPrivate: e.target.checked })}
                  className="w-4 h-4 rounded accent-purple-600"
                />
              </label>

              {formData.isPrivate && (
                <div className="animate-fade-in">
                  <label className={labelBase}>{L.allowedLabel}</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="0712345678, 0771234567"
                    value={formData.allowedStudents}
                    onChange={(e) => setFormData({ ...formData, allowedStudents: e.target.value })}
                    className={`${inputBase} resize-none`}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-60 ${activeTheme.primaryBg}`}
              >
                {loading ? L.saving : L.addBtn}
              </button>
            </form>
          </div>
        </section>

        {/* Right: Tutes List */}
        <section className={`${cardBase} xl:col-span-8 flex flex-col xl:max-h-[calc(100dvh-9rem)] xl:overflow-hidden`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FolderOpen className={`w-4 h-4 ${activeTheme.primaryText}`} />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{L.listTitle}</h2>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                  {filteredTutes.length}
                </span>
              </div>
              <button
                type="button"
                onClick={fetchTutes}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={L.searchPlaceholder}
                  className={`${inputBase} pl-9`}
                />
              </div>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className={`${inputBase} sm:col-span-3`}
              >
                <option value="All">{L.allCategories}</option>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.value}</option>
                ))}
              </select>
              <select
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className={`${inputBase} sm:col-span-3`}
              >
                <option value="All">{L.allYears}</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto custom-scrollbar flex-1 space-y-3">
            {isFetching ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
                ))}
              </div>
            ) : filteredTutes.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm font-semibold">{L.empty}</p>
              </div>
            ) : (
              filteredTutes.map((tute) => {
                const isHidden = tute.isVisible === false;
                return (
                  <div
                    key={tute._id}
                    className={`p-4 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isHidden
                        ? 'bg-slate-50/40 dark:bg-slate-900/40 border-dashed border-slate-300 dark:border-white/10 opacity-70'
                        : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getCategoryStyle(tute.category)}`}>
                          {tute.category}
                        </span>
                        {(tute.alYears || []).map((y, i) => (
                          <span key={i} className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                            {y}
                          </span>
                        ))}
                        {(tute.classTypes || []).map((c, i) => (
                          <span key={i} className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                            {c}
                          </span>
                        ))}
                        {tute.isPrivate && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-200/70 dark:border-purple-500/25">
                            Private ({tute.allowedStudents?.length || 0})
                          </span>
                        )}
                      </div>

                      <h3 className={`text-sm sm:text-base font-bold truncate flex items-center gap-1.5 ${isHidden ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'}`}>
                        {tute.isPrivate && <Lock className="w-3.5 h-3.5 text-purple-500 shrink-0" />}
                        <span className="truncate">{tute.title}</span>
                      </h3>
                    </div>

                    <div className="flex items-center justify-end gap-1.5 shrink-0">
                      <a
                        href={tute.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open PDF"
                        className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => toggleVisibility(tute)}
                        title={isHidden ? 'Show' : 'Hide'}
                        className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                      >
                        {isHidden ? <Eye className="w-4 h-4 text-emerald-500" /> : <EyeOff className="w-4 h-4 text-amber-500" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(tute)}
                        title="Edit"
                        className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTute(tute)}
                        title="Delete"
                        className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Edit Tute Modal */}
      {isEditModalOpen && editTuteData && (
        <div
          className="fixed inset-0 z-[105] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl p-6 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{L.editTitle}</h2>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className={labelBase}>{L.titleLabel}</label>
                <input
                  type="text"
                  required
                  value={editTuteData.title}
                  onChange={(e) => setEditTuteData({ ...editTuteData, title: e.target.value })}
                  className={inputBase}
                />
              </div>

              <div>
                <label className={labelBase}>{L.pdfLabel}</label>
                <input
                  type="url"
                  required
                  value={editTuteData.pdfUrl}
                  onChange={(e) => setEditTuteData({ ...editTuteData, pdfUrl: e.target.value })}
                  className={inputBase}
                />
              </div>

              <div>
                <label className={labelBase}>{L.categoryLabel}</label>
                <select
                  value={editTuteData.category}
                  onChange={(e) => setEditTuteData({ ...editTuteData, category: e.target.value })}
                  className={inputBase}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelBase}>{L.classTypeLabel}</label>
                <div className="flex flex-wrap gap-2">
                  {availableClassTypes.map((cls) => {
                    const active = editTuteData.classTypes.includes(cls);
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => toggleEditArray('classTypes', cls)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          active
                            ? `${activeTheme.activeNav} border-transparent`
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {getClassLabel(cls)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className={labelBase}>{L.cohortLabel}</label>
                <div className="flex flex-wrap gap-2">
                  {availableYears.map((yr) => {
                    const active = editTuteData.alYears.includes(yr);
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => toggleEditArray('alYears', yr)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                          active
                            ? `${activeTheme.activeNav} border-transparent`
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40 cursor-pointer">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Lock className="w-4 h-4 text-purple-500" />
                  {L.privateLabel}
                </span>
                <input
                  type="checkbox"
                  checked={editTuteData.isPrivate}
                  onChange={(e) => setEditTuteData({ ...editTuteData, isPrivate: e.target.checked })}
                  className="w-4 h-4 rounded accent-purple-600"
                />
              </label>

              {editTuteData.isPrivate && (
                <div>
                  <label className={labelBase}>{L.allowedLabel}</label>
                  <textarea
                    required
                    rows={3}
                    value={editTuteData.allowedStudents}
                    onChange={(e) => setEditTuteData({ ...editTuteData, allowedStudents: e.target.value })}
                    className={`${inputBase} resize-none`}
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  {L.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className={`px-5 py-2.5 rounded-xl text-white text-sm font-bold transition disabled:opacity-60 ${activeTheme.primaryBg}`}
                >
                  {loading ? L.saving : L.updateBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}