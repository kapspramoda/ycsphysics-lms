"use client";
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  PlaySquare,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  FileText,
  Search,
  RefreshCw,
  X,
  Film,
  FolderOpen,
} from 'lucide-react';
import { useAdminUI } from '@/components/admin/AdminShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const getClassLabel = (value) => {
  const found = (siteConfig.defaultClassTypes || []).find((c) => c.value === value);
  return found ? found.label : value;
};

const TEXT = {
  si: {
    addTitle: 'නව වීඩියෝවක් එක් කිරීම',
    editTitle: 'වීඩියෝව යාවත්කාලීන කිරීම',
    whatIsThis: 'මෙය කුමක්ද?',
    lessonOpt: 'වීඩියෝ පාඩමක් (Lesson)',
    paperOpt: siteConfig.labels?.paperDiscussions || 'Paper Discussion',
    titleLabel: 'මාතෘකාව (Title)',
    titlePlaceholder: 'උදා: යාන්ත්‍ර විද්‍යාව - 01 කොටස',
    ytLabel: 'YouTube ලින්ක් එක',
    lessonLabel: 'පාඩමේ නම (Lesson)',
    lessonPlaceholder: 'පාඩම තෝරන්න හෝ ටයිප් කරන්න',
    tuteLabel: 'PDF නිබන්ධන ලින්ක් එක',
    optional: '(Optional)',
    classTypeLabel: 'පන්ති වර්ගය',
    cohortLabel: siteConfig.labels?.cohort || 'A/L වර්ෂය',
    cohortShort: siteConfig.labels?.cohortShort || 'වර්ෂ',
    privateLabel: 'තෝරාගත් සිසුන්ට පමණක් (Private)',
    allowedLabel: 'අවසර ඇති WhatsApp අංක (කොමාවකින් වෙන් කර)',
    saving: 'රැඳී සිටින්න...',
    updateBtn: 'යාවත්කාලීන කරන්න',
    addBtn: 'වීඩියෝව එක් කරන්න',
    cancelBtn: 'අවලංගු කරන්න',
    listTitle: 'වීඩියෝ ලැයිස්තුව',
    searchPlaceholder: 'මාතෘකාව හෝ පාඩම අනුව සොයන්න...',
    allTypes: 'සියලු වර්ග',
    allYears: 'සියලු කණ්ඩායම්',
    empty: 'දැනට ගැළපෙන වීඩියෝ නොමැත.',
    noLesson: 'පාඩමක් නැත',
    deleteTitle: 'වීඩියෝව මකා දමන්නද?',
    deleteBtn: 'මකා දමන්න',
    errClassType: 'අවම වශයෙන් එක් පන්ති වර්ගයක් හෝ තෝරන්න.',
    errCohort: 'අවම වශයෙන් එක් කණ්ඩායමක් හෝ තෝරන්න.',
    addedMsg: 'නව වීඩියෝව සාර්ථකව එක් කළා!',
    updatedMsg: 'වීඩියෝව සාර්ථකව යාවත්කාලීන කරන ලදී!',
    shownMsg: 'වීඩියෝව සිසුන්ට පෙන්වයි.',
    hiddenMsg: 'වීඩියෝව සිසුන්ගෙන් සඟවන ලදී.',
    deletedMsg: 'වීඩියෝව සාර්ථකව මකා දමන ලදී.',
  },
  en: {
    addTitle: 'Add New Video',
    editTitle: 'Edit Video',
    whatIsThis: 'Video Category',
    lessonOpt: 'Video Lesson',
    paperOpt: 'Paper Discussion',
    titleLabel: 'Title',
    titlePlaceholder: 'e.g. Mechanics - Part 01',
    ytLabel: 'YouTube Link',
    lessonLabel: 'Lesson / Topic Name',
    lessonPlaceholder: 'Select or type lesson name',
    tuteLabel: 'PDF Tutorial Link',
    optional: '(Optional)',
    classTypeLabel: 'Class Types',
    cohortLabel: siteConfig.labels?.cohortEn || 'A/L Year / Batch',
    cohortShort: 'Batches',
    privateLabel: 'Private (Selected students only)',
    allowedLabel: 'Allowed WhatsApp Numbers (comma-separated)',
    saving: 'Saving...',
    updateBtn: 'Update Video',
    addBtn: 'Add Video',
    cancelBtn: 'Cancel',
    listTitle: 'Video Library',
    searchPlaceholder: 'Search by title or lesson...',
    allTypes: 'All Types',
    allYears: 'All Batches',
    empty: 'No matching videos found.',
    noLesson: 'No lesson',
    deleteTitle: 'Delete this video?',
    deleteBtn: 'Delete',
    errClassType: 'Please select at least one class type.',
    errCohort: 'Please select at least one batch.',
    addedMsg: 'Video added successfully!',
    updatedMsg: 'Video updated successfully!',
    shownMsg: 'Video is now visible to students.',
    hiddenMsg: 'Video hidden from students.',
    deletedMsg: 'Video deleted.',
  },
};

export default function AdminVideosPage() {
  const { toast, confirmAction, lang } = useAdminUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];
  const formScrollRef = useRef(null);

  const defaultCohort = siteConfig.defaultCohorts?.[0] || '2027';
  const allowPaperDiscussions = siteConfig.features?.enablePaperDiscussions !== false;

  const createInitialForm = useCallback(
    () => ({
      title: '',
      url: '',
      lessonName: '',
      tuteUrl: '',
      videoType: 'Lesson',
      classTypes: ['Theory'],
      alYears: [defaultCohort],
      isPrivate: false,
      allowedStudents: '',
    }),
    [defaultCohort]
  );

  const [formData, setFormData] = useState(() => ({
    title: '',
    url: '',
    lessonName: '',
    tuteUrl: '',
    videoType: 'Lesson',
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

  const [videos, setVideos] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [loading, setLoading] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [filterYear, setFilterYear] = useState('All');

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

  const fetchVideos = useCallback(async () => {
    setIsFetching(true);
    try {
      const res = await fetch('/api/videos?admin=true', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to load videos.');
      const list = Array.isArray(data.videos) ? data.videos : [];
      setVideos(list);

      const yearsFromVideos = list
        .flatMap((v) => (Array.isArray(v.alYears) ? v.alYears.map(String) : []))
        .filter(Boolean);
      const typesFromVideos = list
        .flatMap((v) => (Array.isArray(v.classTypes) ? v.classTypes.map(String) : []))
        .filter(Boolean);

      if (yearsFromVideos.length > 0) {
        setAvailableYears((prev) =>
          [...new Set([...prev, ...yearsFromVideos])].sort((a, b) =>
            a.localeCompare(b, undefined, { numeric: true })
          )
        );
      }
      if (typesFromVideos.length > 0) {
        setAvailableClassTypes((prev) => [...new Set([...prev, ...typesFromVideos])]);
      }
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setIsFetching(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchVideos();
    fetchClasses();
    const onUpdated = () => fetchClasses();
    window.addEventListener('classesUpdated', onUpdated);
    return () => window.removeEventListener('classesUpdated', onUpdated);
  }, [fetchVideos, fetchClasses]);

  const existingLessons = useMemo(
    () => [...new Set(videos.map((v) => v.lessonName).filter(Boolean))],
    [videos]
  );

  const toggleArrayValue = (field, value) => {
    setFormData((prev) => {
      const list = Array.isArray(prev[field]) ? prev[field] : [];
      return {
        ...prev,
        [field]: list.includes(value) ? list.filter((i) => i !== value) : [...list, value],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.classTypes.length) {
      toast(L.errClassType, 'error');
      return;
    }
    if (!formData.alYears.length) {
      toast(L.errCohort, 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title: formData.title.trim(),
        url: formData.url.trim(),
        videoType: allowPaperDiscussions ? formData.videoType : 'Lesson',
        lessonName: formData.lessonName.trim(),
        tuteUrl: formData.tuteUrl.trim(),
        classTypes: formData.classTypes,
        alYears: formData.alYears,
        isPrivate: Boolean(formData.isPrivate),
        allowedStudents: formData.isPrivate
          ? String(formData.allowedStudents || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      };

      if (isEditing) payload.id = editId;

      const res = await fetch('/api/videos', {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Operation failed.');

      toast(isEditing ? L.updatedMsg : L.addedMsg, 'success');
      setFormData(createInitialForm());
      setIsEditing(false);
      setEditId(null);
      fetchVideos();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (video) => {
    const years = Array.isArray(video.alYears) ? video.alYears.map(String) : [];
    const classes = Array.isArray(video.classTypes) ? video.classTypes.map(String) : [];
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

    setFormData({
      title: video.title || '',
      url: video.youtubeId ? `https://www.youtube.com/watch?v=${video.youtubeId}` : '',
      videoType: video.videoType || 'Lesson',
      lessonName: video.lessonName || '',
      tuteUrl: video.tuteUrl || '',
      classTypes: classes,
      alYears: years,
      isPrivate: Boolean(video.isPrivate),
      allowedStudents: Array.isArray(video.allowedStudents) ? video.allowedStudents.join(', ') : '',
    });
    setIsEditing(true);
    setEditId(video._id);
    formScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setFormData(createInitialForm());
    setIsEditing(false);
    setEditId(null);
  };

  const toggleVisibility = async (video) => {
    const nextVisible = video.isVisible === false;
    try {
      const res = await fetch('/api/videos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: video._id, isVisible: nextVisible }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Failed to update visibility.');

      setVideos((prev) =>
        prev.map((v) => (v._id === video._id ? { ...v, isVisible: nextVisible } : v))
      );
      toast(nextVisible ? L.shownMsg : L.hiddenMsg, 'success');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const handleDelete = async (video) => {
    const ok = await confirmAction({
      title: L.deleteTitle,
      message: `"${video.title}"`,
      confirmText: L.deleteBtn,
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/videos?id=${encodeURIComponent(video._id)}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Delete failed.');

      setVideos((prev) => prev.filter((v) => v._id !== video._id));
      toast(L.deletedMsg, 'success');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const filteredVideos = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return videos.filter((v) => {
      if (term) {
        const hit =
          String(v.title || '').toLowerCase().includes(term) ||
          String(v.lessonName || '').toLowerCase().includes(term);
        if (!hit) return false;
      }
      if (filterType !== 'All' && (v.videoType || 'Lesson') !== filterType) return false;
      if (filterYear !== 'All' && !(Array.isArray(v.alYears) && v.alYears.includes(filterYear))) {
        return false;
      }
      return true;
    });
  }, [videos, searchTerm, filterType, filterYear]);

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';
  const inputBase = `w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`;
  const labelBase = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Add / Edit Video Form */}
        <section className={`${cardBase} xl:col-span-4 flex flex-col xl:max-h-[calc(100dvh-9rem)] xl:overflow-hidden`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              {isEditing ? (
                <Pencil className="w-4 h-4 text-amber-500" />
              ) : (
                <Plus className={`w-4 h-4 ${activeTheme.primaryText}`} />
              )}
              {isEditing ? L.editTitle : L.addTitle}
            </h2>
            {isEditing && (
              <button
                type="button"
                onClick={cancelEdit}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                title={L.cancelBtn}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div ref={formScrollRef} className="p-4 sm:p-5 overflow-y-auto custom-scrollbar flex-1">
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {allowPaperDiscussions && (
                <div>
                  <label className={labelBase}>{L.whatIsThis}</label>
                  <select
                    value={formData.videoType}
                    onChange={(e) => setFormData({ ...formData, videoType: e.target.value })}
                    className={inputBase}
                  >
                    <option value="Lesson">{L.lessonOpt}</option>
                    <option value="PaperDiscussion">{L.paperOpt}</option>
                  </select>
                </div>
              )}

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
                <label className={labelBase}>{L.ytLabel}</label>
                <input
                  type="url"
                  required
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  className={inputBase}
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>

              <div>
                <label className={labelBase}>{L.lessonLabel}</label>
                <input
                  type="text"
                  list="video-lessons-list"
                  required
                  value={formData.lessonName}
                  onChange={(e) => setFormData({ ...formData, lessonName: e.target.value })}
                  className={inputBase}
                  placeholder={L.lessonPlaceholder}
                />
                <datalist id="video-lessons-list">
                  {existingLessons.map((lesson, idx) => (
                    <option key={idx} value={lesson} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className={labelBase}>
                  {L.tuteLabel} <span className="text-slate-400 font-normal">{L.optional}</span>
                </label>
                <input
                  type="url"
                  value={formData.tuteUrl}
                  onChange={(e) => setFormData({ ...formData, tuteUrl: e.target.value })}
                  className={inputBase}
                  placeholder="https://drive.google.com/..."
                />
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
                        onClick={() => toggleArrayValue('classTypes', cls)}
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
                        onClick={() => toggleArrayValue('alYears', yr)}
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

              <div className="pt-1 space-y-2">
                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-60 ${
                    isEditing ? 'bg-amber-500 hover:bg-amber-600' : activeTheme.primaryBg
                  }`}
                >
                  {loading ? L.saving : isEditing ? L.updateBtn : L.addBtn}
                </button>
                {isEditing && (
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                  >
                    {L.cancelBtn}
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>

        {/* Right: Video Library */}
        <section className={`${cardBase} xl:col-span-8 flex flex-col xl:max-h-[calc(100dvh-9rem)] xl:overflow-hidden`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Film className={`w-4 h-4 ${activeTheme.primaryText}`} />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{L.listTitle}</h2>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                  {filteredVideos.length}
                </span>
              </div>
              <button
                type="button"
                onClick={fetchVideos}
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
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className={`${inputBase} sm:col-span-3`}
              >
                <option value="All">{L.allTypes}</option>
                <option value="Lesson">Lessons</option>
                {allowPaperDiscussions && <option value="PaperDiscussion">Paper Discussions</option>}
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
                  <div key={i} className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
                ))}
              </div>
            ) : filteredVideos.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <PlaySquare className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm font-semibold">{L.empty}</p>
              </div>
            ) : (
              filteredVideos.map((video) => {
                const isHidden = video.isVisible === false;
                return (
                  <div
                    key={video._id}
                    className={`p-3.5 sm:p-4 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isHidden
                        ? 'bg-slate-50/40 dark:bg-slate-900/40 border-dashed border-slate-300 dark:border-white/10 opacity-70'
                        : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="relative shrink-0">
                        <img
                          src={`https://img.youtube.com/vi/${video.youtubeId}/mqdefault.jpg`}
                          alt={video.title}
                          className={`w-28 h-16 object-cover rounded-xl border border-slate-200 dark:border-white/10 ${isHidden ? 'grayscale' : ''}`}
                        />
                        {isHidden && (
                          <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold">
                            Hidden
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className={`text-sm font-bold truncate flex items-center gap-1.5 ${isHidden ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'}`}>
                          {video.isPrivate && <Lock className="w-3.5 h-3.5 text-purple-500 shrink-0" />}
                          <span className="truncate">{video.title}</span>
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 truncate">
                            <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                            {video.lessonName || L.noLesson}
                          </span>
                          {video.tuteUrl && (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                              <FileText className="w-3.5 h-3.5" /> PDF
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-500/25">
                            {video.videoType === 'PaperDiscussion' ? 'Paper Discussion' : 'Lesson'}
                          </span>
                          {(video.alYears || []).map((y, i) => (
                            <span key={i} className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                              {y}
                            </span>
                          ))}
                          {(video.classTypes || []).map((c, i) => (
                            <span key={i} className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                              {c}
                            </span>
                          ))}
                          {video.isPrivate && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-200/70 dark:border-purple-500/25">
                              Private ({video.allowedStudents?.length || 0})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleVisibility(video)}
                        title={isHidden ? 'Show' : 'Hide'}
                        className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                      >
                        {isHidden ? <Eye className="w-4 h-4 text-emerald-500" /> : <EyeOff className="w-4 h-4 text-amber-500" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(video)}
                        title="Edit"
                        className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(video)}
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
    </div>
  );
}