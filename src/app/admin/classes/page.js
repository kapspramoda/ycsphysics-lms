"use client";
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  MapPin,
  CalendarDays,
  Clock,
  Building2,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Flame,
  Globe,
  X,
  Info,
  RefreshCw,
} from 'lucide-react';
import { useAdminUI } from '@/components/admin/AdminShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const buildClassTitle = (year, type) => {
  if (type === 'Paper') return `${year} PAPERS`;
  return `${year} ${String(type || 'Theory').toUpperCase()}`;
};

export default function AdminClassesPage() {
  const { toast, confirmAction, refreshBatches } = useAdminUI();
  const enableInstitute = siteConfig.features?.enableInstituteField !== false;
  const defaultCohort = siteConfig.defaultCohorts?.[siteConfig.defaultCohorts.length - 1] || '2029';
  const defaultCenter = siteConfig.defaultCenters?.[0]?.name || 'Online';

  const [leftTab, setLeftTab] = useState('class'); // 'class' | 'center'

  const [classes, setClasses] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [loading, setLoading] = useState(false);

  const [savedCenters, setSavedCenters] = useState([]);
  const [centerForm, setCenterForm] = useState({ center: '', institute: '' });
  const [centerLoading, setCenterLoading] = useState(false);

  const [formData, setFormData] = useState({
    alYear: defaultCohort,
    classType: 'Theory',
    title: buildClassTitle(defaultCohort, 'Theory'),
    center: defaultCenter,
    institute: '',
    day: '',
    time: '',
    note: '',
    isHot: false,
    showOnHome: true,
  });

  const [filterYear, setFilterYear] = useState('All');
  const [filterCenter, setFilterCenter] = useState('All');
  const [filterType, setFilterType] = useState('All');
  const [filterHome, setFilterHome] = useState('All');

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);

  const [editCenterData, setEditCenterData] = useState(null);

  const notifyClassesChanged = useCallback(() => {
    refreshBatches();
    window.dispatchEvent(new Event('classesUpdated'));
  }, [refreshBatches]);

  const fetchClasses = useCallback(async () => {
    setIsFetching(true);
    try {
      const res = await fetch('/api/classes', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'පන්ති දත්ත ලබාගැනීමේදී දෝෂයක් මතු විය.');
      }
      setClasses(Array.isArray(data.classes) ? data.classes : []);
    } catch (error) {
      toast(error.message, 'error');
      setClasses([]);
    } finally {
      setIsFetching(false);
    }
  }, [toast]);

  const fetchCenters = useCallback(async () => {
    try {
      const res = await fetch('/api/centers', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      setSavedCenters(Array.isArray(data.centers) ? data.centers : []);
    } catch (error) {
      console.error('Error fetching centers:', error);
    }
  }, []);

  useEffect(() => {
    fetchClasses();
    fetchCenters();
  }, [fetchClasses, fetchCenters]);

  const handleYearOrTypeChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      const oldDefault = buildClassTitle(prev.alYear, prev.classType);
      if (!prev.title.trim() || prev.title === oldDefault) {
        next.title = buildClassTitle(next.alYear, next.classType);
      }
      return next;
    });
  };

  const handleClassCenterChange = (newCenter, isEdit = false) => {
    const clean = String(newCenter || '').toLowerCase().trim();
    const matched = savedCenters.filter(
      (item) => String(item.center || '').toLowerCase().trim() === clean && item.institute
    );
    if (isEdit) {
      setEditData((prev) => ({
        ...prev,
        center: newCenter,
        institute: matched.length === 1 ? matched[0].institute : prev.institute,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        center: newCenter,
        institute: matched.length === 1 ? matched[0].institute : prev.institute,
      }));
    }
  };

  // Add Class
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!formData.alYear.trim() || !formData.center.trim()) {
      toast(`${siteConfig.labels?.cohort || 'වර්ෂය'} සහ මධ්‍යස්ථානය අනිවාර්ය වේ.`, 'error');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        alYear: formData.alYear.trim(),
        classType: formData.classType,
        title: formData.title.trim() || buildClassTitle(formData.alYear.trim(), formData.classType),
        center: formData.center.trim(),
        institute: enableInstitute ? formData.institute.trim() : '',
        day: formData.day.trim(),
        time: formData.time.trim(),
        note: formData.note.trim(),
        isHot: Boolean(formData.isHot),
        showOnHome: Boolean(formData.showOnHome),
      };

      const res = await fetch('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'පන්තිය එක් කිරීමේදී දෝෂයක් මතු විය.');

      toast(data.message || 'පන්තිය සාර්ථකව එක් කරන ලදී!', 'success');
      setFormData((prev) => ({
        ...prev,
        day: '',
        time: '',
        note: '',
        isHot: false,
      }));
      fetchClasses();
      notifyClassesChanged();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Quick Show/Hide on Landing Page
  const toggleShowOnHome = async (cls) => {
    const nextVal = cls.showOnHome === false;
    try {
      const res = await fetch('/api/classes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: cls._id,
          alYear: cls.alYear,
          classType: cls.classType,
          title: cls.title,
          center: cls.center,
          institute: cls.institute || '',
          day: cls.day || '',
          time: cls.time || '',
          note: cls.note || '',
          isHot: Boolean(cls.isHot),
          showOnHome: nextVal,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'තත්ත්වය වෙනස් කිරීම අසාර්ථක විය.');

      setClasses((prev) =>
        prev.map((item) => (item._id === cls._id ? { ...item, showOnHome: nextVal } : item))
      );
      toast(
        nextVal ? 'මුල් පිටුවේ (Landing Page) පෙන්වීම සක්‍රිය කළා.' : 'මුල් පිටුවෙන් සඟවන ලදී.',
        'success'
      );
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  // Edit Class
  const openEditModal = (cls) => {
    setEditData({
      id: cls._id,
      alYear: cls.alYear || defaultCohort,
      classType: cls.classType || 'Theory',
      title: cls.title || buildClassTitle(cls.alYear || defaultCohort, cls.classType || 'Theory'),
      center: cls.center || defaultCenter,
      institute: cls.institute || '',
      day: cls.day || '',
      time: cls.time || '',
      note: cls.note || '',
      isHot: Boolean(cls.isHot),
      showOnHome: cls.showOnHome !== false,
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editData) return;
    setLoading(true);
    try {
      const payload = {
        id: editData.id,
        alYear: editData.alYear.trim(),
        classType: editData.classType,
        title: editData.title.trim() || buildClassTitle(editData.alYear.trim(), editData.classType),
        center: editData.center.trim(),
        institute: enableInstitute ? editData.institute.trim() : '',
        day: editData.day.trim(),
        time: editData.time.trim(),
        note: editData.note.trim(),
        isHot: Boolean(editData.isHot),
        showOnHome: Boolean(editData.showOnHome),
      };

      const res = await fetch('/api/classes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'යාවත්කාලීන කිරීම අසාර්ථක විය.');

      toast('පන්තිය සාර්ථකව යාවත්කාලීන විය!', 'success');
      setIsEditModalOpen(false);
      setEditData(null);
      fetchClasses();
      notifyClassesChanged();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClass = async (cls) => {
    const ok = await confirmAction({
      title: 'පන්තිය ඉවත් කරන්නද?',
      message: `"${cls.title}" (${cls.center}) පන්තිය පද්ධතියෙන් ඉවත් වේ.`,
      confirmText: 'ඉවත් කරන්න',
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch('/api/classes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: cls._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'ඉවත් කිරීම අසාර්ථක විය.');

      toast('පන්තිය සාර්ථකව ඉවත් කරන ලදී.', 'success');
      fetchClasses();
      notifyClassesChanged();
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  // Centers / Institutes CRUD
  const handleAddCenterSubmit = async (e) => {
    e.preventDefault();
    if (!centerForm.center.trim()) return;
    setCenterLoading(true);
    try {
      const res = await fetch('/api/centers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          center: centerForm.center.trim(),
          institute: enableInstitute ? centerForm.institute.trim() : '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'මධ්‍යස්ථානය එක් කිරීමේදී දෝෂයක් මතු විය.');

      toast(data.message || 'මධ්‍යස්ථානය සාර්ථකව එක් කරන ලදී!', 'success');
      setCenterForm({ center: '', institute: '' });
      fetchCenters();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setCenterLoading(false);
    }
  };

  const handleEditCenterSubmit = async (e) => {
    e.preventDefault();
    if (!editCenterData?.center.trim()) return;
    setCenterLoading(true);
    try {
      const res = await fetch('/api/centers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editCenterData.id,
          center: editCenterData.center.trim(),
          institute: enableInstitute ? editCenterData.institute.trim() : '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'යාවත්කාලීන කිරීම අසාර්ථක විය.');

      toast(data.message || 'මධ්‍යස්ථානය යාවත්කාලීන කරන ලදී!', 'success');
      setEditCenterData(null);
      fetchCenters();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setCenterLoading(false);
    }
  };

  const handleDeleteCenter = async (item) => {
    const ok = await confirmAction({
      title: 'මධ්‍යස්ථානය ඉවත් කරන්නද?',
      message: `"${item.center}"${item.institute ? ` (${item.institute})` : ''} ලැයිස්තුවෙන් සඟවනු ලැබේ. පරණ සිසුන්ගේ ID කේතය (${item.code}) ආරක්ෂිතව පවතී.`,
      confirmText: 'ඉවත් කරන්න',
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch('/api/centers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item._id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'ඉවත් කිරීම අසාර්ථක විය.');

      toast(data.message || 'මධ්‍යස්ථානය ඉවත් කරන ලදී.', 'success');
      fetchCenters();
    } catch (error) {
      toast(error.message, 'error');
    }
  };

  const uniqueCenters = useMemo(() => {
    const defaults = (siteConfig.defaultCenters || []).map((c) => c.name);
    return [
      ...new Set([
        ...defaults,
        ...savedCenters.map((c) => c.center).filter(Boolean),
        ...classes.map((c) => c.center).filter(Boolean),
      ]),
    ];
  }, [savedCenters, classes]);

  const uniqueInstitutes = useMemo(
    () =>
      [
        ...new Set([
          ...savedCenters.map((c) => c.institute).filter(Boolean),
          ...classes.map((c) => c.institute).filter(Boolean),
        ]),
      ],
    [savedCenters, classes]
  );

  const uniqueYears = useMemo(
    () =>
      [
        ...new Set([
          ...(siteConfig.defaultCohorts || []),
          ...classes.map((c) => c.alYear).filter(Boolean),
        ]),
      ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [classes]
  );

  const filterYearsList = useMemo(
    () =>
      [...new Set(classes.map((c) => c.alYear).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true })
      ),
    [classes]
  );

  const filteredClasses = useMemo(
    () =>
      classes.filter((cls) => {
        if (filterYear !== 'All' && cls.alYear !== filterYear) return false;
        if (filterCenter !== 'All' && cls.center !== filterCenter) return false;
        if (filterType !== 'All' && cls.classType !== filterType) return false;
        if (filterHome === 'Visible' && cls.showOnHome === false) return false;
        if (filterHome === 'Hidden' && cls.showOnHome !== false) return false;
        return true;
      }),
    [classes, filterYear, filterCenter, filterType, filterHome]
  );

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';
  const inputBase = `w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`;
  const labelBase = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="space-y-5 animate-fade-in">
      <datalist id="class-year-options">
        {uniqueYears.map((y) => <option key={y} value={y} />)}
      </datalist>
      <datalist id="class-center-options">
        {uniqueCenters.map((c) => <option key={c} value={c} />)}
      </datalist>
      <datalist id="class-institute-options">
        {uniqueInstitutes.map((inst) => <option key={inst} value={inst} />)}
      </datalist>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Panel: Add Class / Manage Centers */}
        <section className={`${cardBase} xl:col-span-4 flex flex-col xl:max-h-[calc(100dvh-9rem)] xl:overflow-hidden`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 shrink-0">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setLeftTab('class')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                  leftTab === 'class'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Plus className="w-3.5 h-3.5" /> නව පන්තියක්
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('center')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                  leftTab === 'center'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" /> මධ්‍යස්ථාන
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto custom-scrollbar flex-1">
            {leftTab === 'class' ? (
              <form onSubmit={handleAddSubmit} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelBase}>{siteConfig.labels?.cohort || 'A/L වර්ෂය'}</label>
                    <input
                      list="class-year-options"
                      type="text"
                      required
                      value={formData.alYear}
                      onChange={(e) => handleYearOrTypeChange('alYear', e.target.value)}
                      placeholder={defaultCohort}
                      className={inputBase}
                    />
                  </div>
                  <div>
                    <label className={labelBase}>පන්ති වර්ගය</label>
                    <select
                      value={formData.classType}
                      onChange={(e) => handleYearOrTypeChange('classType', e.target.value)}
                      className={inputBase}
                    >
                      {(siteConfig.defaultClassTypes || []).map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className={labelBase}>පන්තියේ නම (Card Title)</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder={`${defaultCohort} THEORY`}
                    className={inputBase}
                  />
                </div>

                <div className={`grid grid-cols-1 ${enableInstitute ? 'sm:grid-cols-2' : ''} gap-3`}>
                  <div>
                    <label className={labelBase}>මධ්‍යස්ථානය</label>
                    <input
                      list="class-center-options"
                      type="text"
                      required
                      value={formData.center}
                      onChange={(e) => handleClassCenterChange(e.target.value, false)}
                      placeholder={defaultCenter}
                      className={inputBase}
                    />
                  </div>
                  {enableInstitute && (
                    <div>
                      <label className={labelBase}>
                        Institute <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        list="class-institute-options"
                        type="text"
                        value={formData.institute}
                        onChange={(e) => setFormData({ ...formData, institute: e.target.value })}
                        placeholder="වෙනම තියේ නම්"
                        className={inputBase}
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelBase}>
                      දිනය <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.day}
                      onChange={(e) => setFormData({ ...formData, day: e.target.value })}
                      placeholder="උදා: සිකුරාදා"
                      className={inputBase}
                    />
                  </div>
                  <div>
                    <label className={labelBase}>
                      වේලාව <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.time}
                      onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                      placeholder="උදා: පෙ.ව 11.30 - 1.30"
                      className={inputBase}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelBase}>
                    අමතර සටහන <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={formData.note}
                    onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                    placeholder="උදා: ජනවාරි 06 නව පන්ති ආරම්භය"
                    className={`${inputBase} resize-none`}
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40 cursor-pointer">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <Globe className="w-4 h-4 text-emerald-500" />
                      මුල් පිටුවේ (Landing Page) පෙන්වන්න
                    </span>
                    <input
                      type="checkbox"
                      checked={formData.showOnHome}
                      onChange={(e) => setFormData({ ...formData, showOnHome: e.target.checked })}
                      className="w-4 h-4 rounded accent-indigo-600"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40 cursor-pointer">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <Flame className="w-4 h-4 text-rose-500" />
                      NEW / HOT බැජ් එක පෙන්වන්න
                    </span>
                    <input
                      type="checkbox"
                      checked={formData.isHot}
                      onChange={(e) => setFormData({ ...formData, isHot: e.target.checked })}
                      className="w-4 h-4 rounded accent-rose-600"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-60 ${activeTheme.primaryBg}`}
                >
                  {loading ? 'රැඳී සිටින්න...' : 'පන්තිය එක් කරන්න'}
                </button>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5 leading-relaxed pt-1">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    මෙහි එක් කරන {siteConfig.labels?.cohort} සහ මධ්‍යස්ථාන Admin Dashboard, සිසුන්, වීඩියෝ සහ නිබන්ධන Dropdowns වල ස්වයංක්‍රීයව පෙන්වයි.
                  </span>
                </p>
              </form>
            ) : (
              <div className="space-y-5">
                <form onSubmit={handleAddCenterSubmit} className="space-y-3.5">
                  <div>
                    <label className={labelBase}>මධ්‍යස්ථානය</label>
                    <input
                      list="class-center-options"
                      type="text"
                      required
                      value={centerForm.center}
                      onChange={(e) => setCenterForm({ ...centerForm, center: e.target.value })}
                      placeholder="උදා: හෝමාගම / ගම්පහ"
                      className={inputBase}
                    />
                  </div>

                  {enableInstitute && (
                    <div>
                      <label className={labelBase}>
                        Institute නම <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        list="class-institute-options"
                        type="text"
                        value={centerForm.institute}
                        onChange={(e) => setCenterForm({ ...centerForm, institute: e.target.value })}
                        placeholder="ආයතනයේ නම"
                        className={inputBase}
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={centerLoading}
                    className={`w-full py-2.5 rounded-xl text-white text-sm font-bold shadow-sm transition disabled:opacity-60 ${activeTheme.primaryBg}`}
                  >
                    {centerLoading ? 'සුරකිමින්...' : 'මධ්‍යස්ථානය එක් කරන්න'}
                  </button>
                </form>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-white/5 text-[11px] text-slate-500 dark:text-slate-400">
                  <p className="font-semibold text-slate-700 dark:text-slate-200 mb-1">පෙරනිමි මධ්‍යස්ථාන කේත</p>
                  <p>{(siteConfig.defaultCenters || []).map((c) => `${c.name} (${c.code})`).join(' · ')}</p>
                </div>

                <div className="pt-3 border-t border-slate-200/80 dark:border-white/10">
                  <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-3">
                    එක් කළ මධ්‍යස්ථාන ({savedCenters.length})
                  </h3>
                  {savedCenters.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-5">තවම අලුත් මධ්‍යස්ථාන එක් කර නොමැත.</p>
                  ) : (
                    <div className="space-y-2">
                      {savedCenters.map((item) => (
                        <div
                          key={item._id}
                          className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-white/5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.center}</span>
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-500/25">
                                {item.code}
                              </span>
                            </div>
                            {item.institute && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 flex items-center gap-1">
                                <Building2 className="w-3 h-3 shrink-0" /> {item.institute}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setEditCenterData({
                                  id: item._id,
                                  center: item.center || '',
                                  institute: item.institute || '',
                                })
                              }
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCenter(item)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Panel: Active Classes List */}
        <section className={`${cardBase} xl:col-span-8 flex flex-col xl:max-h-[calc(100dvh-9rem)] xl:overflow-hidden`}>
          <div className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">ක්‍රියාත්මක පන්ති</h2>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                  {filteredClasses.length}
                </span>
              </div>
              <button
                type="button"
                onClick={fetchClasses}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className={inputBase}>
                <option value="All">සියලු {siteConfig.labels?.cohortShort}</option>
                {filterYearsList.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>

              <select value={filterCenter} onChange={(e) => setFilterCenter(e.target.value)} className={inputBase}>
                <option value="All">සියලු මධ්‍යස්ථාන</option>
                {uniqueCenters.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>

              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={inputBase}>
                <option value="All">සියලු පන්ති වර්ග</option>
                {(siteConfig.defaultClassTypes || []).map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>

              <select value={filterHome} onChange={(e) => setFilterHome(e.target.value)} className={inputBase}>
                <option value="All">Landing Page (All)</option>
                <option value="Visible">පෙන්වන ඒවා</option>
                <option value="Hidden">සැඟවූ ඒවා</option>
              </select>
            </div>
          </div>

          <div className="p-4 sm:p-5 overflow-y-auto custom-scrollbar flex-1 space-y-3">
            {isFetching ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
                ))}
              </div>
            ) : filteredClasses.length === 0 ? (
              <div className="py-16 text-center text-slate-400">
                <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-40" />
                <p className="text-sm font-semibold">ගැළපෙන පන්ති කිසිවක් නොමැත.</p>
              </div>
            ) : (
              filteredClasses.map((cls) => {
                const isShownOnHome = cls.showOnHome !== false;
                return (
                  <div
                    key={cls._id}
                    className={`p-4 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isShownOnHome
                        ? 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-white/10 hover:bg-white dark:hover:bg-slate-800/70'
                        : 'bg-slate-50/40 dark:bg-slate-900/40 border-dashed border-slate-300 dark:border-white/10 opacity-75'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">{cls.title}</h3>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}>
                          {cls.alYear}
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          {cls.classType}
                        </span>
                        {cls.isHot && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500 text-white">
                            <Flame className="w-3 h-3" /> NEW
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                            isShownOnHome
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <Globe className="w-3 h-3" />
                          {isShownOnHome ? 'Landing Page' : 'Hidden'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {cls.center}
                          {cls.institute ? ` · ${cls.institute}` : ''}
                        </span>
                        {(cls.day || cls.time) ? (
                          <>
                            {cls.day && (
                              <span className="inline-flex items-center gap-1">
                                <CalendarDays className="w-3.5 h-3.5 text-slate-400" /> {cls.day}
                              </span>
                            )}
                            {cls.time && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-slate-400" /> {cls.time}
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-400 italic">වේලාව පසුව දැනුම් දේ</span>
                        )}
                      </div>

                      {cls.note && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">{cls.note}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleShowOnHome(cls)}
                        title={isShownOnHome ? 'Landing page එකෙන් සඟවන්න' : 'Landing page එකේ පෙන්වන්න'}
                        className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                      >
                        {isShownOnHome ? <Eye className="w-4 h-4 text-emerald-500" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(cls)}
                        title="Edit"
                        className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteClass(cls)}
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

      {/* Edit Class Modal */}
      {isEditModalOpen && editData && (
        <div
          className="fixed inset-0 z-[105] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto custom-scrollbar rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl p-6 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">පන්තිය යාවත්කාලීන කිරීම</h2>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelBase}>{siteConfig.labels?.cohort || 'A/L වර්ෂය'}</label>
                  <input
                    list="class-year-options"
                    type="text"
                    required
                    value={editData.alYear}
                    onChange={(e) => setEditData({ ...editData, alYear: e.target.value })}
                    className={inputBase}
                  />
                </div>
                <div>
                  <label className={labelBase}>පන්ති වර්ගය</label>
                  <select
                    value={editData.classType}
                    onChange={(e) => setEditData({ ...editData, classType: e.target.value })}
                    className={inputBase}
                  >
                    {(siteConfig.defaultClassTypes || []).map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={labelBase}>පන්තියේ නම</label>
                <input
                  type="text"
                  required
                  value={editData.title}
                  onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                  className={inputBase}
                />
              </div>

              <div className={`grid grid-cols-1 ${enableInstitute ? 'sm:grid-cols-2' : ''} gap-3`}>
                <div>
                  <label className={labelBase}>මධ්‍යස්ථානය</label>
                  <input
                    list="class-center-options"
                    type="text"
                    required
                    value={editData.center}
                    onChange={(e) => handleClassCenterChange(e.target.value, true)}
                    className={inputBase}
                  />
                </div>
                {enableInstitute && (
                  <div>
                    <label className={labelBase}>Institute (Optional)</label>
                    <input
                      list="class-institute-options"
                      type="text"
                      value={editData.institute}
                      onChange={(e) => setEditData({ ...editData, institute: e.target.value })}
                      className={inputBase}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelBase}>දිනය (Optional)</label>
                  <input
                    type="text"
                    value={editData.day}
                    onChange={(e) => setEditData({ ...editData, day: e.target.value })}
                    className={inputBase}
                  />
                </div>
                <div>
                  <label className={labelBase}>වේලාව (Optional)</label>
                  <input
                    type="text"
                    value={editData.time}
                    onChange={(e) => setEditData({ ...editData, time: e.target.value })}
                    className={inputBase}
                  />
                </div>
              </div>

              <div>
                <label className={labelBase}>අමතර සටහන (Optional)</label>
                <textarea
                  rows={2}
                  value={editData.note}
                  onChange={(e) => setEditData({ ...editData, note: e.target.value })}
                  className={`${inputBase} resize-none`}
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40 cursor-pointer">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <Globe className="w-4 h-4 text-emerald-500" />
                    මුල් පිටුවේ (Landing Page) පෙන්වන්න
                  </span>
                  <input
                    type="checkbox"
                    checked={editData.showOnHome}
                    onChange={(e) => setEditData({ ...editData, showOnHome: e.target.checked })}
                    className="w-4 h-4 rounded accent-indigo-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40 cursor-pointer">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <Flame className="w-4 h-4 text-rose-500" />
                    NEW / HOT බැජ් එක පෙන්වන්න
                  </span>
                  <input
                    type="checkbox"
                    checked={editData.isHot}
                    onChange={(e) => setEditData({ ...editData, isHot: e.target.checked })}
                    className="w-4 h-4 rounded accent-rose-600"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  අවලංගු කරන්න
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className={`px-5 py-2.5 rounded-xl text-white text-sm font-bold transition disabled:opacity-60 ${activeTheme.primaryBg}`}
                >
                  {loading ? 'සුරකිමින්...' : 'යාවත්කාලීන කරන්න'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Center / Institute Modal */}
      {editCenterData && (
        <div
          className="fixed inset-0 z-[105] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditCenterData(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl p-6 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">මධ්‍යස්ථානය යාවත්කාලීන කිරීම</h2>
              <button
                type="button"
                onClick={() => setEditCenterData(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditCenterSubmit} className="space-y-3.5">
              <div>
                <label className={labelBase}>මධ්‍යස්ථානය</label>
                <input
                  type="text"
                  required
                  value={editCenterData.center}
                  onChange={(e) => setEditCenterData({ ...editCenterData, center: e.target.value })}
                  className={inputBase}
                />
              </div>
              {enableInstitute && (
                <div>
                  <label className={labelBase}>Institute නම (Optional)</label>
                  <input
                    type="text"
                    value={editCenterData.institute}
                    onChange={(e) => setEditCenterData({ ...editCenterData, institute: e.target.value })}
                    className={inputBase}
                  />
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditCenterData(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  අවලංගු කරන්න
                </button>
                <button
                  type="submit"
                  disabled={centerLoading}
                  className={`px-4 py-2 rounded-xl text-white text-xs font-bold transition disabled:opacity-60 ${activeTheme.primaryBg}`}
                >
                  {centerLoading ? 'සුරකිමින්...' : 'සුරකින්න'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}