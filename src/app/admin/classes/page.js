"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const buildClassTitle = (year, type) => {
  if (type === 'Paper') return `${year} PAPERS`;
  return `${year} ${String(type || 'Theory').toUpperCase()}`;
};

export default function AdminClassesPage() {
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [leftTab, setLeftTab] = useState('class'); // 'class' | 'center'

  const [classes, setClasses] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  // අලුත්: මධ්‍යස්ථාන සහ Institute States
  const [savedCenters, setSavedCenters] = useState([]);
  const [centerForm, setCenterForm] = useState({ center: '', institute: '' });
  const [centerLoading, setCenterLoading] = useState(false);
  const [centerMsg, setCenterMsg] = useState({ type: '', text: '' });

  const [formData, setFormData] = useState({
    alYear: '2029',
    classType: 'Theory',
    title: '2029 THEORY',
    center: 'මතුගම',
    institute: '',
    day: '',
    time: '',
    note: '',
    isHot: false
  });

  const [filterYear, setFilterYear] = useState('All');
  const [filterCenter, setFilterCenter] = useState('All');
  const [filterType, setFilterType] = useState('All');

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') setIsDarkMode(true);

    const adminToken = localStorage.getItem('isAdminLoggedIn');
    if (!adminToken) {
      router.push('/admin/login');
    } else {
      setIsAuthorized(true);
      fetchClasses();
      fetchCenters();
    }
  }, [router]);

  const toggleTheme = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    localStorage.setItem('theme', newTheme ? 'dark' : 'light');
  };

  const fetchClasses = async () => {
    setIsFetching(true);
    try {
      const res = await fetch('/api/classes', { cache: 'no-store' });
      if (!res.ok) {
        setMsg({ type: 'error', text: 'Classes API (/api/classes/route.js) සම්බන්ධ වීමේ දෝෂයකි. API ෆයිල් එක සාදා ඇත්දැයි පරීක්ෂා කරන්න.' });
        setClasses([]);
        return;
      }
      const data = await res.json();
      setClasses(Array.isArray(data.classes) ? data.classes : []);
    } catch (error) {
      console.error("Error fetching classes:", error);
      setMsg({ type: 'error', text: 'පන්ති දත්ත ලබාගැනීමේදී තාක්ෂණික දෝෂයක් මතු විය.' });
    } finally {
      setIsFetching(false);
    }
  };

  const fetchCenters = async () => {
    try {
      const res = await fetch('/api/centers', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setSavedCenters(Array.isArray(data.centers) ? data.centers : []);
    } catch (error) {
      console.error("Error fetching centers:", error);
    }
  };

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

  // මධ්‍යස්ථානය තේරූ විට ඊට අදාළ Institute නම (එකක් පමණක් තිබේ නම්) ඉබේම පිරවීම
  const handleClassCenterChange = (newCenter, isEdit = false) => {
    const clean = (newCenter || '').toLowerCase().trim();
    const matched = savedCenters.filter(
      (item) => (item.center || '').toLowerCase().trim() === clean && item.institute
    );
    if (isEdit) {
      setEditData((prev) => ({
        ...prev,
        center: newCenter,
        institute: matched.length === 1 ? matched[0].institute : prev.institute
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        center: newCenter,
        institute: matched.length === 1 ? matched[0].institute : prev.institute
      }));
    }
  };

  // අලුත් මධ්‍යස්ථානයක් සහ Institute නමක් එක් කිරීම
  const handleAddCenterSubmit = async (e) => {
    e.preventDefault();
    if (!centerForm.center.trim()) return;
    setCenterLoading(true);
    setCenterMsg({ type: '', text: '' });

    try {
      const res = await fetch('/api/centers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          center: centerForm.center.trim(),
          institute: centerForm.institute.trim()
        })
      });
      const data = await res.json();
      if (res.ok) {
        setCenterMsg({ type: 'success', text: `${data.message} ✅` });
        setCenterForm({ center: '', institute: '' });
        fetchCenters();
      } else {
        throw new Error(data.message || 'මධ්‍යස්ථානය එක් කිරීමේදී දෝෂයක් මතු විය.');
      }
    } catch (error) {
      setCenterMsg({ type: 'error', text: error.message });
    } finally {
      setCenterLoading(false);
      setTimeout(() => setCenterMsg({ type: '', text: '' }), 4000);
    }
  };

  const handleDeleteCenter = async (id) => {
    if (!window.confirm('මෙම මධ්‍යස්ථානය / Institute ඇතුළත් කිරීම ඉවත් කිරීමට අවශ්‍යද?')) return;
    try {
      const res = await fetch('/api/centers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (res.ok) {
        setCenterMsg({ type: 'success', text: data.message || 'ඉවත් කරන ලදී!' });
        fetchCenters();
        setTimeout(() => setCenterMsg({ type: '', text: '' }), 3000);
      } else {
        setCenterMsg({ type: 'error', text: data.message || 'ඉවත් කිරීමේදී දෝෂයක් මතු විය.' });
      }
    } catch (error) {
      console.error(error);
      setCenterMsg({ type: 'error', text: 'තාක්ෂණික දෝෂයක් මතු විය.' });
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ type: '', text: '' });

    try {
      const payload = {
        alYear: formData.alYear.trim(),
        classType: formData.classType,
        title: formData.title.trim() || buildClassTitle(formData.alYear.trim(), formData.classType),
        center: formData.center.trim(),
        institute: formData.institute.trim(),
        day: formData.day.trim(),
        time: formData.time.trim(),
        note: formData.note.trim(),
        isHot: Boolean(formData.isHot),
        isActive: true
      };

      const res = await fetch('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        setMsg({ type: 'success', text: data.message || 'පන්තිය සාර්ථකව එක් කරන ලදී! ✅' });
        setFormData((prev) => ({
          ...prev,
          day: '',
          time: '',
          note: '',
          isHot: false
        }));
        fetchClasses();
      } else {
        throw new Error(data.message || 'පන්තිය එක් කිරීමේදී දෝෂයක් මතු විය.');
      }
    } catch (error) {
      setMsg({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
      setTimeout(() => setMsg({ type: '', text: '' }), 4000);
    }
  };

  const openEditModal = (cls) => {
    setEditData({
      id: cls._id,
      alYear: cls.alYear || '2029',
      classType: cls.classType || 'Theory',
      title: cls.title || buildClassTitle(cls.alYear || '2029', cls.classType || 'Theory'),
      center: cls.center || 'මතුගම',
      institute: cls.institute || '',
      day: cls.day || '',
      time: cls.time || '',
      note: cls.note || '',
      isHot: Boolean(cls.isHot)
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
        institute: editData.institute.trim(),
        day: editData.day.trim(),
        time: editData.time.trim(),
        note: editData.note.trim(),
        isHot: Boolean(editData.isHot)
      };

      const res = await fetch('/api/classes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok) {
        alert('පන්තිය සාර්ථකව යාවත්කාලීන විය! ✅');
        setIsEditModalOpen(false);
        fetchClasses();
      } else {
        throw new Error(data.message || 'යාවත්කාලීන කිරීමේදී දෝෂයක් මතු විය.');
      }
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClass = async (id) => {
    if (!window.confirm('මෙම පන්තිය ස්ථිරවම ඉවත් කිරීමට අවශ්‍යද?')) return;
    try {
      const res = await fetch('/api/classes', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        setMsg({ type: 'success', text: 'පන්තිය සාර්ථකව ඉවත් කරන ලදී!' });
        fetchClasses();
        setTimeout(() => setMsg({ type: '', text: '' }), 3000);
      } else {
        setMsg({ type: 'error', text: 'පන්තිය ඉවත් කිරීමේදී දෝෂයක් මතු විය.' });
      }
    } catch (error) {
      console.error(error);
      setMsg({ type: 'error', text: 'තාක්ෂණික දෝෂයක් මතු විය.' });
    }
  };

  const defaultCenters = ['මතුගම', 'කළුතර', 'ඕමත්ත', 'Online'];
  const defaultYears = ['2026', '2027', '2028', '2029', '2030'];
  const uniqueCenters = [
    ...new Set([
      ...defaultCenters,
      ...savedCenters.map(c => c.center).filter(Boolean),
      ...classes.map(c => c.center).filter(Boolean)
    ])
  ];
  const uniqueInstitutes = [
    ...new Set([
      ...savedCenters.map(c => c.institute).filter(Boolean),
      ...classes.map(c => c.institute).filter(Boolean)
    ])
  ];
  const uniqueYears = [...new Set([...defaultYears, ...classes.map(c => c.alYear).filter(Boolean)])].sort();
  const filterYearsList = [...new Set(classes.map(c => c.alYear).filter(Boolean))].sort();

  const filteredClasses = classes.filter((cls) => {
    if (filterYear !== 'All' && cls.alYear !== filterYear) return false;
    if (filterCenter !== 'All' && cls.center !== filterCenter) return false;
    if (filterType !== 'All' && cls.classType !== filterType) return false;
    return true;
  });

  const bgMain = isDarkMode ? "bg-slate-950 text-slate-100" : "bg-gray-100 text-gray-800";
  const bgCard = isDarkMode ? "bg-slate-900 border border-slate-800 shadow-none" : "bg-white border-transparent shadow-lg";
  const textMuted = isDarkMode ? "text-slate-400" : "text-gray-500";
  const headerBg = isDarkMode ? "bg-slate-900 border-b border-slate-800" : "bg-white shadow-sm border-b border-gray-200";
  const inputBg = isDarkMode ? "bg-slate-800 border-slate-700 text-white focus:ring-indigo-500/50" : "bg-gray-50 border-gray-200 text-gray-900 focus:border-indigo-500";

  if (!isAuthorized) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-slate-950 text-slate-400' : 'bg-gray-100 text-gray-500'}`}>
        <p className="font-bold">පද්ධතියට ඇතුළු වෙමින් පවතී...</p>
      </div>
    );
  }

  return (
    <div className={`font-sans flex h-screen overflow-hidden transition-colors duration-300 ${bgMain}`}>
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: ${isDarkMode ? '#0f172a' : '#f1f5f9'};
          border-radius: 9999px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: ${isDarkMode ? '#334155' : '#cbd5e1'};
          border-radius: 9999px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: ${isDarkMode ? '#475569' : '#94a3b8'};
        }
      `}</style>

      {/* සියලුම Tabs සහ Edit Modal සඳහා පොදු Datalists */}
      <datalist id="class-year-options">
        {uniqueYears.map((y) => <option key={y} value={y} />)}
      </datalist>
      <datalist id="class-center-options">
        {uniqueCenters.map((c) => <option key={c} value={c} />)}
      </datalist>
      <datalist id="class-institute-options">
        {uniqueInstitutes.map((inst) => <option key={inst} value={inst} />)}
      </datalist>

      <div className={`fixed inset-0 bg-black/60 z-40 md:hidden transition-opacity ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setIsSidebarOpen(false)}></div>

      <aside className={`w-64 bg-slate-950 text-white flex flex-col fixed inset-y-0 left-0 z-50 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:static transition-transform duration-300 shadow-xl border-r border-slate-800 shrink-0`}>
        <div className="p-6 border-b border-slate-800 font-bold text-xl flex items-center justify-between">
          <span>⚙️ Admin Panel</span>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-gray-400 hover:text-white">✖</button>
        </div>
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>🏠</span><span>මුල් තිරය</span></a>
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/students'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>👥</span><span>සිසුන් කළමනාකරණය</span></a>
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/classes'); }} className="flex items-center space-x-3 bg-indigo-600 px-4 py-3 rounded-xl text-white font-bold shadow-md"><span>📅</span><span>පන්ති කළමනාකරණය</span></a>
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/attendance'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>✅</span><span>පැමිණීම (Attendance)</span></a>
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/videos'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>📺</span><span>වීඩියෝ පාඩම්</span></a>
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/tutes'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>📚</span><span>නිබන්ධන</span></a>
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/questions'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>📝</span><span>MCQ ප්‍රශ්න පත්‍ර</span></a>
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/marks'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>📊</span><span>ලකුණු ඇතුළත් කිරීම</span></a>
        </nav>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-y-auto lg:overflow-hidden relative scroll-smooth">
        <header className={`${headerBg} p-4 flex justify-between items-center sticky top-0 z-30 shrink-0 transition-colors duration-300`}>
          <div className="flex items-center">
            <button onClick={() => setIsSidebarOpen(true)} className={`md:hidden p-2 mr-4 rounded-lg transition ${isDarkMode ? 'text-white hover:bg-slate-800' : 'text-slate-800 hover:bg-gray-100'}`}>
              <span className="text-2xl font-bold">☰</span>
            </button>
            <h1 className="text-xl font-bold">📅 පන්ති කළමනාකරණය</h1>
          </div>
          <button onClick={toggleTheme} className={`p-2 rounded-full transition-all focus:outline-none ${isDarkMode ? 'bg-slate-800 text-yellow-400 hover:bg-slate-700' : 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200'}`}>
            {isDarkMode ? '☀️' : '🌙'}
          </button>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto w-full flex-1 lg:overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 lg:h-full">

            {/* වම් පැත්ත: පන්ති / මධ්‍යස්ථාන සහ Institute එක් කිරීම */}
            <div className="lg:col-span-5 xl:col-span-4 lg:h-full lg:overflow-hidden flex flex-col">
              <div className={`${bgCard} p-5 sm:p-6 rounded-3xl border-t-8 border-t-indigo-500 flex flex-col lg:h-full overflow-hidden`}>
                <div className="shrink-0">
                  <div className={`flex rounded-xl p-1 mb-4 ${isDarkMode ? 'bg-slate-800' : 'bg-gray-100'}`}>
                    <button
                      type="button"
                      onClick={() => setLeftTab('class')}
                      className={`flex-1 py-2 px-2 rounded-lg text-xs sm:text-sm font-bold transition ${leftTab === 'class' ? 'bg-white text-indigo-600 shadow-sm' : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-gray-500 hover:text-gray-800')}`}
                    >
                      ➕ නව පන්තියක්
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftTab('center')}
                      className={`flex-1 py-2 px-2 rounded-lg text-xs sm:text-sm font-bold transition ${leftTab === 'center' ? 'bg-white text-indigo-600 shadow-sm' : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-gray-500 hover:text-gray-800')}`}
                    >
                      📍 මධ්‍යස්ථානය / Institute
                    </button>
                  </div>

                  {leftTab === 'class' && msg.text && (
                    <div className={`p-3 mb-4 rounded-lg text-sm font-bold text-center ${msg.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      {msg.text}
                    </div>
                  )}

                  {leftTab === 'center' && centerMsg.text && (
                    <div className={`p-3 mb-4 rounded-lg text-sm font-bold text-center ${centerMsg.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      {centerMsg.text}
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                  {/* Tab 1: අලුත් පන්තියක් එක් කිරීම */}
                  {leftTab === 'class' && (
                    <form onSubmit={handleAddSubmit} className="space-y-4 pb-2">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>A/L වර්ෂය</label>
                          <input
                            list="class-year-options"
                            type="text"
                            required
                            value={formData.alYear}
                            onChange={(e) => handleYearOrTypeChange('alYear', e.target.value)}
                            placeholder="උදා: 2029"
                            className={`w-full px-3 py-3 rounded-xl border outline-none transition ${inputBg}`}
                          />
                        </div>

                        <div>
                          <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>පන්ති වර්ගය</label>
                          <select
                            value={formData.classType}
                            onChange={(e) => handleYearOrTypeChange('classType', e.target.value)}
                            className={`w-full px-3 py-3 rounded-xl border outline-none transition ${inputBg}`}
                          >
                            <option value="Theory">Theory</option>
                            <option value="Revision">Revision</option>
                            <option value="Paper">Paper Class</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>පන්තියේ නම (Card Title)</label>
                        <input
                          type="text"
                          required
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          placeholder="උදා: 2029 THEORY"
                          className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>මධ්‍යස්ථානය</label>
                          <input
                            list="class-center-options"
                            type="text"
                            required
                            value={formData.center}
                            onChange={(e) => handleClassCenterChange(e.target.value, false)}
                            placeholder="මතුගම / හෝමාගම"
                            className={`w-full px-3 py-3 rounded-xl border outline-none transition ${inputBg}`}
                          />
                        </div>
                        <div>
                          <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>Institute නම (Optional)</label>
                          <input
                            list="class-institute-options"
                            type="text"
                            value={formData.institute}
                            onChange={(e) => setFormData({ ...formData, institute: e.target.value })}
                            placeholder="වෙනම තියෙනවා නම්"
                            className={`w-full px-3 py-3 rounded-xl border outline-none transition ${inputBg}`}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>දිනය</label>
                          <input
                            type="text"
                            required
                            value={formData.day}
                            onChange={(e) => setFormData({ ...formData, day: e.target.value })}
                            placeholder="උදා: සිකුරාදා (Group 01)"
                            className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`}
                          />
                        </div>
                        <div>
                          <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>වේලාව</label>
                          <input
                            type="text"
                            required
                            value={formData.time}
                            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                            placeholder="උදා: පෙ.ව 11.30 - 1.30"
                            className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>අමතර සටහන (Optional)</label>
                        <textarea
                          rows={2}
                          value={formData.note}
                          onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                          placeholder="උදා: නව පන්ති ආරම්භය - ජනවාරි 06"
                          className={`w-full px-4 py-3 rounded-xl border outline-none transition resize-none ${inputBg}`}
                        />
                      </div>

                      <label className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer ${isDarkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-indigo-50/60 border-indigo-100'}`}>
                        <input
                          type="checkbox"
                          checked={formData.isHot}
                          onChange={(e) => setFormData({ ...formData, isHot: e.target.checked })}
                          className="w-5 h-5 accent-indigo-600 rounded"
                        />
                        <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-200' : 'text-gray-700'}`}>NEW / HOT බැජ් එක පෙන්වන්න</span>
                      </label>

                      <button
                        type="submit"
                        disabled={loading}
                        className={`w-full text-white font-bold rounded-xl px-4 py-4 shadow-md transition ${loading ? 'bg-indigo-400' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                      >
                        {loading ? 'රැඳී සිටින්න...' : 'පන්තිය එක් කරන්න'}
                      </button>

                      <div className={`mt-2 p-3 rounded-xl border text-[11px] leading-relaxed ${isDarkMode ? 'bg-slate-800/40 border-slate-700 text-slate-400' : 'bg-gray-50 border-gray-200 text-gray-600'}`}>
                        මෙහි එක් කරන A/L වර්ෂ, මධ්‍යස්ථාන සහ Institute නම් <strong>Admin Dashboard</strong> සහ <strong>සිසුන් කළමනාකරණය</strong> පිටුවල Dropdowns වල ස්වයංක්‍රීයව පෙන්වයි.
                      </div>
                    </form>
                  )}

                  {/* Tab 2: අලුත් මධ්‍යස්ථානය සහ Institute නම පමණක් එක් කිරීම */}
                  {leftTab === 'center' && (
                    <div className="space-y-5 pb-2">
                      <form onSubmit={handleAddCenterSubmit} className="space-y-4">
                        <div>
                          <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>මධ්‍යස්ථානය</label>
                          <input
                            list="class-center-options"
                            type="text"
                            required
                            value={centerForm.center}
                            onChange={(e) => setCenterForm({ ...centerForm, center: e.target.value })}
                            placeholder="උදා: හෝමාගම / ගම්පහ"
                            className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`}
                          />
                        </div>

                        <div>
                          <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>Institute නම (වෙනම තියෙනවා නම්)</label>
                          <input
                            list="class-institute-options"
                            type="text"
                            value={centerForm.institute}
                            onChange={(e) => setCenterForm({ ...centerForm, institute: e.target.value })}
                            placeholder="උදා: ආයතනයේ නම (Optional)"
                            className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`}
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={centerLoading}
                          className={`w-full text-white font-bold rounded-xl px-4 py-3.5 shadow-md transition ${centerLoading ? 'bg-indigo-400' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                        >
                          {centerLoading ? 'රැඳී සිටින්න...' : 'මධ්‍යස්ථානය / Institute එක් කරන්න'}
                        </button>
                      </form>

                      <div className={`p-3 rounded-xl border text-[11px] leading-relaxed ${isDarkMode ? 'bg-slate-800/40 border-slate-700 text-slate-400' : 'bg-gray-50 border-gray-200 text-gray-600'}`}>
                        <p className="font-bold mb-1">පෙරනිමි මධ්‍යස්ථාන:</p>
                        <p>මතුගම (01), කළුතර (02), ඕමත්ත (03), Online (04)</p>
                      </div>

                      <div className={`pt-3 border-t ${isDarkMode ? 'border-slate-800' : 'border-gray-200'}`}>
                        <h3 className={`text-xs font-bold mb-3 ${textMuted}`}>
                          එක් කළ මධ්‍යස්ථාන සහ Institute ({savedCenters.length})
                        </h3>
                        {savedCenters.length === 0 ? (
                          <p className={`text-xs italic text-center py-4 ${textMuted}`}>තවම අලුත් මධ්‍යස්ථාන එක් කර නොමැත.</p>
                        ) : (
                          <div className="space-y-2">
                            {savedCenters.map((item) => (
                              <div
                                key={item._id}
                                className={`flex items-center justify-between gap-2 p-3 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700' : 'bg-indigo-50/50 border-indigo-100'}`}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-bold text-sm">{item.center}</span>
                                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${isDarkMode ? 'bg-slate-900 text-amber-400' : 'bg-amber-100 text-amber-800'}`}>
                                      {item.code}
                                    </span>
                                  </div>
                                  {item.institute && (
                                    <p className={`text-xs truncate mt-0.5 ${textMuted}`}>🏫 {item.institute}</p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCenter(item._id)}
                                  className={`text-xs font-bold px-2.5 py-1.5 rounded-lg transition shrink-0 ${isDarkMode ? 'bg-red-900/30 text-red-400 hover:bg-red-900/60' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
                                >
                                  🗑️
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* දකුණු පැත්ත: පන්ති ලැයිස්තුව */}
            <div className="lg:col-span-7 xl:col-span-8 lg:h-full lg:overflow-hidden flex flex-col">
              <div className={`${bgCard} p-5 sm:p-6 rounded-3xl min-h-[450px] lg:min-h-0 lg:h-full flex flex-col overflow-hidden`}>
                <div className="shrink-0">
                  <h2 className={`text-xl font-bold mb-4 border-b pb-4 flex items-center justify-between ${isDarkMode ? 'border-slate-800' : 'border-gray-200'}`}>
                    <div className="flex items-center">
                      <span className="mr-2">📚</span> දැනට ඇති පන්ති
                      <span className={`ml-3 text-xs px-2 py-1 rounded-full font-bold ${isDarkMode ? 'bg-slate-800 text-indigo-400' : 'bg-indigo-100 text-indigo-800'}`}>
                        {filteredClasses.length}
                      </span>
                    </div>
                  </h2>

                  <div className={`mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl border ${isDarkMode ? 'bg-slate-800/40 border-slate-700' : 'bg-indigo-50/50 border-indigo-100'}`}>
                    <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className={`w-full px-3 py-2.5 rounded-xl border outline-none text-sm cursor-pointer ${inputBg}`}>
                      <option value="All">සියලුම වර්ෂ</option>
                      {filterYearsList.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>

                    <select value={filterCenter} onChange={(e) => setFilterCenter(e.target.value)} className={`w-full px-3 py-2.5 rounded-xl border outline-none text-sm cursor-pointer ${inputBg}`}>
                      <option value="All">සියලුම මධ්‍යස්ථාන</option>
                      {uniqueCenters.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>

                    <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={`w-full px-3 py-2.5 rounded-xl border outline-none text-sm cursor-pointer ${inputBg}`}>
                      <option value="All">සියලුම පන්ති වර්ග</option>
                      <option value="Theory">Theory</option>
                      <option value="Revision">Revision</option>
                      <option value="Paper">Paper Class</option>
                    </select>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                  {isFetching ? (
                    <div className={`text-center py-20 ${textMuted}`}>පන්ති දත්ත ලබාගනිමින් පවතී...</div>
                  ) : filteredClasses.length === 0 ? (
                    <div className={`text-center py-20 ${textMuted}`}>
                      <span className="text-5xl block mb-4 opacity-50">📭</span>
                      තවම පන්ති කිසිවක් එක් කර නොමැත.
                    </div>
                  ) : (
                    filteredClasses.map((cls) => (
                      <div key={cls._id} className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 sm:p-5 rounded-2xl border transition-all ${isDarkMode ? 'bg-slate-800 border-slate-700 hover:border-slate-600' : 'bg-white border-indigo-100 shadow-sm hover:shadow-md'}`}>
                        <div className="flex-1 mb-4 sm:mb-0 pr-3">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className={`font-black text-lg ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{cls.title}</h3>
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${isDarkMode ? 'bg-indigo-900/50 text-indigo-300' : 'bg-indigo-50 text-indigo-700'}`}>
                              {cls.alYear}
                            </span>
                            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${isDarkMode ? 'bg-blue-900/40 text-blue-300' : 'bg-blue-50 text-blue-700'}`}>
                              {cls.classType}
                            </span>
                            {cls.isHot && (
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-red-500 text-white">NEW / HOT</span>
                            )}
                          </div>
                          <p className={`text-sm font-medium ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>
                            📍 {cls.center}{cls.institute ? ` • 🏫 ${cls.institute}` : ''} &nbsp;|&nbsp; 🗓️ {cls.day} &nbsp;|&nbsp; ⏰ {cls.time}
                          </p>
                          {cls.note && (
                            <p className={`text-xs mt-1.5 ${textMuted}`}>{cls.note}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                          <button
                            onClick={() => openEditModal(cls)}
                            className={`flex-1 sm:flex-none px-3.5 py-2 rounded-xl font-bold text-xs transition ${isDarkMode ? 'bg-blue-900/30 text-blue-400 hover:bg-blue-900/50 border border-blue-900/50' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDeleteClass(cls._id)}
                            className={`flex-1 sm:flex-none px-3.5 py-2 rounded-xl font-bold text-xs transition ${isDarkMode ? 'bg-red-900/30 text-red-400 hover:bg-red-900/50 border border-red-900/50' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Edit Class Modal */}
          {isEditModalOpen && editData && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <div className={`relative w-full max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar p-6 md:p-8 rounded-3xl shadow-2xl ${isDarkMode ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white text-gray-900'}`}>
                <button onClick={() => setIsEditModalOpen(false)} className={`absolute top-4 right-4 p-2 rounded-full font-bold text-xl ${isDarkMode ? 'bg-slate-800 text-gray-400 hover:text-white' : 'bg-gray-100 text-gray-600 hover:text-red-500'}`}>✖</button>
                <h2 className="text-2xl font-bold mb-6">✏️ පන්තිය යාවත්කාලීන කිරීම</h2>

                <form onSubmit={handleEditSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>A/L වර්ෂය</label>
                      <input list="class-year-options" type="text" required value={editData.alYear} onChange={(e) => setEditData({ ...editData, alYear: e.target.value })} className={`w-full px-3 py-3 rounded-xl border outline-none transition ${inputBg}`} />
                    </div>
                    <div>
                      <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>පන්ති වර්ගය</label>
                      <select value={editData.classType} onChange={(e) => setEditData({ ...editData, classType: e.target.value })} className={`w-full px-3 py-3 rounded-xl border outline-none transition ${inputBg}`}>
                        <option value="Theory">Theory</option>
                        <option value="Revision">Revision</option>
                        <option value="Paper">Paper Class</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>පන්තියේ නම</label>
                    <input type="text" required value={editData.title} onChange={(e) => setEditData({ ...editData, title: e.target.value })} className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>මධ්‍යස්ථානය</label>
                      <input list="class-center-options" type="text" required value={editData.center} onChange={(e) => handleClassCenterChange(e.target.value, true)} className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`} />
                    </div>
                    <div>
                      <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>Institute නම (Optional)</label>
                      <input list="class-institute-options" type="text" value={editData.institute} onChange={(e) => setEditData({ ...editData, institute: e.target.value })} placeholder="වෙනම තියෙනවා නම්" className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>දිනය</label>
                      <input type="text" required value={editData.day} onChange={(e) => setEditData({ ...editData, day: e.target.value })} className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`} />
                    </div>
                    <div>
                      <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>වේලාව</label>
                      <input type="text" required value={editData.time} onChange={(e) => setEditData({ ...editData, time: e.target.value })} className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`} />
                    </div>
                  </div>

                  <div>
                    <label className={`block text-xs font-bold mb-1 ${isDarkMode ? 'text-slate-300' : 'text-gray-700'}`}>අමතර සටහන (Optional)</label>
                    <textarea rows={2} value={editData.note} onChange={(e) => setEditData({ ...editData, note: e.target.value })} className={`w-full px-4 py-3 rounded-xl border outline-none transition resize-none ${inputBg}`} />
                  </div>

                  <label className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer ${isDarkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-indigo-50/60 border-indigo-100'}`}>
                    <input type="checkbox" checked={editData.isHot} onChange={(e) => setEditData({ ...editData, isHot: e.target.checked })} className="w-5 h-5 accent-indigo-600 rounded" />
                    <span className={`text-sm font-bold ${isDarkMode ? 'text-slate-200' : 'text-gray-700'}`}>NEW / HOT බැජ් එක පෙන්වන්න</span>
                  </label>

                  <button type="submit" disabled={loading} className={`w-full text-white font-bold rounded-xl px-4 py-4 shadow-md transition ${loading ? 'bg-indigo-400' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                    {loading ? 'රැඳී සිටින්න...' : 'යාවත්කාලීන කරන්න'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}