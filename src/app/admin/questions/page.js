"use client";
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  FileQuestion,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  ChevronDown,
  Search,
  RefreshCw,
  CheckCircle2,
  FolderOpen,
  X,
} from 'lucide-react';
import { useAdminUI } from '@/components/admin/AdminShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const TEXT = {
  si: {
    addTitle: 'ප්‍රශ්නයක් එක් කිරීම',
    editTitle: 'ප්‍රශ්නය සංස්කරණය',
    paperNameLabel: 'ප්‍රශ්න පත්‍රයේ නම',
    paperNamePlaceholder: 'උදා: 2027 Model Paper 01',
    cohortLabel: siteConfig.labels?.cohort || 'A/L වර්ෂය',
    cohortShort: siteConfig.labels?.cohortShort || 'වර්ෂ',
    questionLabel: 'ප්‍රශ්නය',
    questionPlaceholder: 'ප්‍රශ්නය මෙහි ටයිප් කරන්න...',
    optionsTitle: 'පිළිතුරු විකල්ප',
    optionPlaceholder: 'පිළිතුර',
    correctLabel: 'නිවැරදි පිළිතුර',
    correctOptionSuffix: 'වන පිළිතුර නිවැරදිය',
    saving: 'සුරකිමින්...',
    updateBtn: 'ප්‍රශ්නය යාවත්කාලීන කරන්න',
    addBtn: 'පද්ධතියට එක් කරන්න',
    cancelEdit: 'සංස්කරණය අවලංගු කරන්න',
    papersTitle: 'ප්‍රශ්න පත්‍ර',
    searchPlaceholder: 'ප්‍රශ්න පත්‍රයේ නම, කණ්ඩායම හෝ ප්‍රශ්නය සොයන්න...',
    empty: 'දැනට ප්‍රශ්න කිසිවක් නොමැත.',
    questionsCount: 'ප්‍රශ්න',
    showAll: 'Show All',
    hideAll: 'Hide All',
    deleteBtn: 'Delete',
    errLoad: 'ප්‍රශ්න ලබාගැනීමට නොහැකි විය.',
    errMinOptions: 'අවම වශයෙන් පිළිතුරු 2ක් හෝ ඇතුළත් කරන්න.',
    errInvalidCorrect: 'තෝරාගත් නිවැරදි පිළිතුරු අංකයට පිළිතුරක් ඇතුළත් කර නොමැත.',
    errGeneric: 'දෝෂයක් මතු විය.',
    updatedMsg: 'ප්‍රශ්නය සාර්ථකව යාවත්කාලීන කරන ලදී!',
    addedMsg: 'ප්‍රශ්නය එක් කරන ලදී!',
    shownMsg: 'ප්‍රශ්නය පෙන්වයි.',
    hiddenMsg: 'ප්‍රශ්නය සඟවන ලදී.',
    deleteQTitle: 'ප්‍රශ්නය මකා දමන්නද?',
    deleteQMsg: 'මෙම ප්‍රශ්නය ස්ථිරවම ඉවත් වේ.',
    deleteQConfirm: 'මකා දමන්න',
    deletedQMsg: 'ප්‍රශ්නය මකා දමන ලදී.',
    paperShownMsg: 'ප්‍රශ්න පත්‍රය සිසුන්ට පෙන්වයි.',
    paperHiddenMsg: 'ප්‍රශ්න පත්‍රය සිසුන්ගෙන් සඟවන ලදී.',
    deletePaperTitle: 'සම්පූර්ණ ප්‍රශ්න පත්‍රය මකා දමන්නද?',
    deletePaperConfirm: 'සියල්ල මකන්න',
    deletedPaperMsg: 'ප්‍රශ්න පත්‍රය මකා දමන ලදී.',
  },
  en: {
    addTitle: 'Add Question',
    editTitle: 'Edit Question',
    paperNameLabel: 'Paper Name',
    paperNamePlaceholder: 'e.g. 2027 Model Paper 01',
    cohortLabel: siteConfig.labels?.cohortEn || 'A/L Year / Batch',
    cohortShort: 'Batches',
    questionLabel: 'Question',
    questionPlaceholder: 'Type the question here...',
    optionsTitle: 'Answer Options',
    optionPlaceholder: 'Option',
    correctLabel: 'Correct Answer',
    correctOptionSuffix: 'is correct',
    saving: 'Saving...',
    updateBtn: 'Update Question',
    addBtn: 'Add to System',
    cancelEdit: 'Cancel Edit',
    papersTitle: 'Question Papers',
    searchPlaceholder: 'Search by paper name, batch, or question...',
    empty: 'No questions found yet.',
    questionsCount: 'Questions',
    showAll: 'Show All',
    hideAll: 'Hide All',
    deleteBtn: 'Delete',
    errLoad: 'Failed to load questions.',
    errMinOptions: 'Please enter at least 2 answer options.',
    errInvalidCorrect: 'Selected correct answer option is empty.',
    errGeneric: 'An error occurred.',
    updatedMsg: 'Question updated successfully!',
    addedMsg: 'Question added!',
    shownMsg: 'Question is now visible.',
    hiddenMsg: 'Question hidden.',
    deleteQTitle: 'Delete this question?',
    deleteQMsg: 'This question will be permanently removed.',
    deleteQConfirm: 'Delete',
    deletedQMsg: 'Question deleted.',
    paperShownMsg: 'Paper is now visible to students.',
    paperHiddenMsg: 'Paper hidden from students.',
    deletePaperTitle: 'Delete entire paper?',
    deletePaperConfirm: 'Delete All',
    deletedPaperMsg: 'Question paper deleted.',
  },
};

export default function AdminQuestionsPage() {
  const { toast, confirmAction, lang } = useAdminUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];
  const formScrollRef = useRef(null);

  const defaultCohort = siteConfig.defaultCohorts?.[0] || '2026';
  const requireFifthOption = siteConfig.level === 'AL';

  const [formData, setFormData] = useState({
    paperName: '',
    alYear: defaultCohort,
    text: '',
    option1: '',
    option2: '',
    option3: '',
    option4: '',
    option5: '',
    correctAnswer: '0',
  });

  const [availableYears, setAvailableYears] = useState(
    siteConfig.defaultCohorts || ['2026', '2027', '2028', '2029']
  );
  const [questions, setQuestions] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [loading, setLoading] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [expandedPaperKey, setExpandedPaperKey] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchClasses = useCallback(async () => {
    try {
      const res = await fetch('/api/classes', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.classes) && data.classes.length > 0) {
        const years = data.classes.map((c) => String(c.alYear || '').trim()).filter(Boolean);
        if (years.length > 0) {
          setAvailableYears((prev) =>
            [...new Set([...prev, ...years])].sort((a, b) =>
              a.localeCompare(b, undefined, { numeric: true })
            )
          );
        }
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  }, []);

  const fetchQuestions = useCallback(async () => {
    setIsFetching(true);
    try {
      const res = await fetch('/api/questions?admin=true', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || L.errLoad);
      const list = Array.isArray(data.questions) ? data.questions : [];
      setQuestions(list);

      const qYears = list
        .map((q) => String(q.alYear || '').trim())
        .filter((y) => y && y !== 'All');
      if (qYears.length > 0) {
        setAvailableYears((prev) =>
          [...new Set([...prev, ...qYears])].sort((a, b) =>
            a.localeCompare(b, undefined, { numeric: true })
          )
        );
      }
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setIsFetching(false);
    }
  }, [toast, L.errLoad]);

  useEffect(() => {
    fetchQuestions();
    fetchClasses();
    const onUpdated = () => fetchClasses();
    window.addEventListener('classesUpdated', onUpdated);
    return () => window.removeEventListener('classesUpdated', onUpdated);
  }, [fetchQuestions, fetchClasses]);

  const existingPaperNames = useMemo(
    () => [...new Set(questions.map((q) => q.paperName).filter(Boolean))],
    [questions]
  );

  const resetFormFields = (keepPaper = false) => {
    setFormData((prev) => ({
      paperName: keepPaper ? prev.paperName : '',
      alYear: keepPaper ? prev.alYear : defaultCohort,
      text: '',
      option1: '',
      option2: '',
      option3: '',
      option4: '',
      option5: '',
      correctAnswer: '0',
    }));
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const optionsArray = [
      formData.option1,
      formData.option2,
      formData.option3,
      formData.option4,
      formData.option5,
    ]
      .map((o) => String(o || '').trim())
      .filter(Boolean);

    const correctIdx = parseInt(formData.correctAnswer, 10);
    if (optionsArray.length < 2) {
      toast(L.errMinOptions, 'error');
      return;
    }
    if (Number.isNaN(correctIdx) || correctIdx < 0 || correctIdx >= optionsArray.length) {
      toast(L.errInvalidCorrect, 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        paperName: formData.paperName.trim(),
        alYear: formData.alYear,
        text: formData.text.trim(),
        options: optionsArray,
        correctAnswer: correctIdx,
      };
      if (editingId) payload.id = editingId;

      const res = await fetch('/api/questions', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || L.errGeneric);

      toast(editingId ? L.updatedMsg : L.addedMsg, 'success');
      setExpandedPaperKey(`${payload.alYear} - ${payload.paperName}`);
      resetFormFields(!editingId);
      fetchQuestions();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (q) => {
    setFormData({
      paperName: q.paperName || '',
      alYear: q.alYear || defaultCohort,
      text: q.text || '',
      option1: q.options?.[0] || '',
      option2: q.options?.[1] || '',
      option3: q.options?.[2] || '',
      option4: q.options?.[3] || '',
      option5: q.options?.[4] || '',
      correctAnswer: String(q.correctAnswer ?? 0),
    });
    setEditingId(q._id);
    formScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleVisibility = async (q) => {
    const nextVisible = !q.isVisible;
    try {
      const res = await fetch('/api/questions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: q._id, isVisible: nextVisible }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || L.errGeneric);

      setQuestions((prev) =>
        prev.map((item) => (item._id === q._id ? { ...item, isVisible: nextVisible } : item))
      );
      toast(nextVisible ? L.shownMsg : L.hiddenMsg, 'success');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const deleteQuestion = async (id) => {
    const ok = await confirmAction({
      title: L.deleteQTitle,
      message: L.deleteQMsg,
      confirmText: L.deleteQConfirm,
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch('/api/questions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || L.errGeneric);

      setQuestions((prev) => prev.filter((item) => item._id !== id));
      toast(L.deletedQMsg, 'success');
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const toggleEntirePaper = async (paper, makeVisible) => {
    try {
      await Promise.all(
        paper.questions.map((q) =>
          fetch('/api/questions', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: q._id, isVisible: makeVisible }),
          })
        )
      );
      toast(makeVisible ? L.paperShownMsg : L.paperHiddenMsg, 'success');
      fetchQuestions();
    } catch {
      toast(L.errGeneric, 'error');
    }
  };

  const deleteEntirePaper = async (paper) => {
    const ok = await confirmAction({
      title: L.deletePaperTitle,
      message:
        lang === 'en'
          ? `All ${paper.questions.length} questions in "${paper.paperName} (${paper.alYear})" will be permanently deleted.`
          : `"${paper.paperName} (${paper.alYear})" හි ඇති ප්‍රශ්න ${paper.questions.length}ම ස්ථිරවම මැකී යයි.`,
      confirmText: L.deletePaperConfirm,
      danger: true,
    });
    if (!ok) return;

    try {
      await Promise.all(
        paper.questions.map((q) =>
          fetch('/api/questions', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: q._id }),
          })
        )
      );
      toast(L.deletedPaperMsg, 'success');
      fetchQuestions();
    } catch {
      toast(L.errGeneric, 'error');
    }
  };

  const sortedPapers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const groups = {};
    questions.forEach((q) => {
      if (term) {
        const hit =
          String(q.paperName || '').toLowerCase().includes(term) ||
          String(q.text || '').toLowerCase().includes(term) ||
          String(q.alYear || '').toLowerCase().includes(term);
        if (!hit) return;
      }
      const key = `${q.alYear} - ${q.paperName}`;
      if (!groups[key]) {
        groups[key] = {
          key,
          paperName: q.paperName,
          alYear: q.alYear,
          questions: [],
          latestId: String(q._id),
        };
      }
      groups[key].questions.push(q);
      if (String(q._id) > groups[key].latestId) {
        groups[key].latestId = String(q._id);
      }
    });
    return Object.values(groups).sort((a, b) => b.latestId.localeCompare(a.latestId));
  }, [questions, searchTerm]);

  useEffect(() => {
    if (sortedPapers.length > 0 && !expandedPaperKey) {
      setExpandedPaperKey(sortedPapers[0].key);
    }
  }, [sortedPapers, expandedPaperKey]);

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';
  const inputBase = `w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`;
  const labelBase = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="space-y-5 animate-fade-in">
      <datalist id="existing-paper-names">
        {existingPaperNames.map((name, i) => (
          <option key={i} value={name} />
        ))}
      </datalist>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Add / Edit Question Form */}
        <section className={`${cardBase} xl:col-span-4 flex flex-col xl:max-h-[calc(100dvh-9rem)] xl:overflow-hidden`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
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
                onClick={() => resetFormFields(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                title={L.cancelEdit}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div ref={formScrollRef} className="p-4 sm:p-5 overflow-y-auto custom-scrollbar flex-1">
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className={labelBase}>{L.paperNameLabel}</label>
                <input
                  type="text"
                  list="existing-paper-names"
                  required
                  value={formData.paperName}
                  onChange={(e) => setFormData({ ...formData, paperName: e.target.value })}
                  placeholder={L.paperNamePlaceholder}
                  className={inputBase}
                />
              </div>

              <div>
                <label className={labelBase}>{L.cohortLabel}</label>
                <select
                  value={formData.alYear}
                  onChange={(e) => setFormData({ ...formData, alYear: e.target.value })}
                  className={inputBase}
                >
                  <option value="All">All ({L.cohortShort})</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelBase}>{L.questionLabel}</label>
                <textarea
                  required
                  rows={4}
                  value={formData.text}
                  onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                  placeholder={L.questionPlaceholder}
                  className={`${inputBase} resize-y`}
                />
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {L.optionsTitle}{' '}
                  {!requireFifthOption && (
                    <span className="text-slate-400 font-normal">(5 Optional)</span>
                  )}
                </p>
                {[1, 2, 3, 4, 5].map((num) => (
                  <div key={num} className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-[11px] font-bold flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                      {num}
                    </span>
                    <input
                      type="text"
                      required={num <= 4 || requireFifthOption}
                      value={formData[`option${num}`]}
                      onChange={(e) => setFormData({ ...formData, [`option${num}`]: e.target.value })}
                      placeholder={`${L.optionPlaceholder} ${num}${num === 5 && !requireFifthOption ? ' (Optional)' : ''}`}
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className={labelBase}>{L.correctLabel}</label>
                <select
                  value={formData.correctAnswer}
                  onChange={(e) => setFormData({ ...formData, correctAnswer: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 text-sm font-bold text-emerald-700 dark:text-emerald-300 outline-none focus:ring-2 focus:ring-emerald-500/30"
                >
                  {[1, 2, 3, 4, 5].map((n, i) => (
                    <option key={i} value={i}>
                      {lang === 'en' ? `Option ${n} ${L.correctOptionSuffix}` : `${n} ${L.correctOptionSuffix}`}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-60 ${
                  editingId ? 'bg-amber-500 hover:bg-amber-600' : activeTheme.primaryBg
                }`}
              >
                {loading ? L.saving : editingId ? L.updateBtn : L.addBtn}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={() => resetFormFields(false)}
                  className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  {L.cancelEdit}
                </button>
              )}
            </form>
          </div>
        </section>

        {/* Right: Papers & Questions Accordion */}
        <section className={`${cardBase} xl:col-span-8 flex flex-col xl:max-h-[calc(100dvh-9rem)] xl:overflow-hidden`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FolderOpen className={`w-4 h-4 ${activeTheme.primaryText}`} />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {L.papersTitle} ({sortedPapers.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={fetchQuestions}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={L.searchPlaceholder}
                className={`${inputBase} pl-9`}
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto custom-scrollbar flex-1 space-y-3.5">
            {isFetching ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
                ))}
              </div>
            ) : sortedPapers.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <FileQuestion className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm font-semibold">{L.empty}</p>
              </div>
            ) : (
              sortedPapers.map((paper) => {
                const isAllHidden = paper.questions.every((q) => !q.isVisible);
                const isExpanded = expandedPaperKey === paper.key;

                return (
                  <div
                    key={paper.key}
                    className={`rounded-2xl border overflow-hidden transition ${
                      isAllHidden
                        ? 'border-dashed border-slate-300 dark:border-white/10 opacity-80'
                        : 'border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <div
                      onClick={() => setExpandedPaperKey(isExpanded ? null : paper.key)}
                      className="p-4 bg-slate-50/80 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-slate-100/80 dark:hover:bg-slate-800 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                        <div className="min-w-0">
                          <h3 className={`text-sm sm:text-base font-bold truncate ${isAllHidden ? 'text-slate-500' : 'text-slate-900 dark:text-white'}`}>
                            {paper.paperName}
                          </h3>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                            <span className={`font-semibold px-2 py-0.5 rounded-md border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                              {paper.alYear}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 font-medium">
                              {lang === 'en'
                                ? `${paper.questions.length} ${L.questionsCount}`
                                : `${L.questionsCount} ${paper.questions.length}`}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => toggleEntirePaper(paper, isAllHidden)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                            isAllHidden
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                              : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                          }`}
                        >
                          {isAllHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          {isAllHidden ? L.showAll : L.hideAll}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEntirePaper(paper)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> {L.deleteBtn}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-4 space-y-3 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-white/10">
                        {paper.questions.map((q, idx) => (
                          <div
                            key={q._id}
                            className={`p-4 rounded-xl border transition ${
                              !q.isVisible
                                ? 'bg-slate-50/50 dark:bg-slate-800/30 border-dashed border-slate-300 dark:border-white/10 opacity-65'
                                : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-white/10'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-3">
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                                Q{idx + 1}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleEdit(q)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition"
                                  title="Edit"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleVisibility(q)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition"
                                  title={q.isVisible ? 'Hide' : 'Show'}
                                >
                                  {q.isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-emerald-500" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteQuestion(q._id)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className={`text-sm font-medium whitespace-pre-wrap leading-relaxed mb-3 ${!q.isVisible ? 'line-through text-slate-500' : 'text-slate-800 dark:text-slate-100'}`}>
                              {q.text}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {(q.options || []).map((opt, optIdx) => {
                                const isAnswer = Number(q.correctAnswer) === optIdx;
                                return (
                                  <div
                                    key={optIdx}
                                    className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
                                      isAnswer
                                        ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-semibold'
                                        : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-white/5 text-slate-600 dark:text-slate-300'
                                    }`}
                                  >
                                    <span
                                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                        isAnswer
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                      }`}
                                    >
                                      {isAnswer ? <CheckCircle2 className="w-3.5 h-3.5" /> : optIdx + 1}
                                    </span>
                                    <span className="truncate">{opt}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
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