"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminDashboard() {
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [adminRole, setAdminRole] = useState('Admin');

  // Notifications State
  const [notiMessage, setNotiMessage] = useState('');
  const [notiGroup, setNotiGroup] = useState('All');
  const [notiLoading, setNotiLoading] = useState(false);
  const [notiFeedback, setNotiFeedback] = useState({ type: '', text: '' });
  const [notifications, setNotifications] = useState([]);

  // Dynamic A/L Years State (Classes API හරහා යාවත්කාලීන වේ)
  const [availableYears, setAvailableYears] = useState(['2026', '2027', '2028', '2029']);

  // Password Requests State
  const [pwRequests, setPwRequests] = useState([]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') setIsDarkMode(true);

    const adminToken = localStorage.getItem('isAdminLoggedIn');
    const role = localStorage.getItem('adminRole') || 'Admin';

    if (!adminToken) {
      router.push('/admin/login');
    } else {
      setAdminRole(role);
      setIsAuthorized(true);
      if (role === 'Admin') {
        fetchPwRequests();
        fetchNotifications();
        fetchClassYears();
      }
    }
  }, [router]);

  const toggleTheme = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    localStorage.setItem('theme', newTheme ? 'dark' : 'light');
  };

  // Classes API එකෙන් A/L වර්ෂ ලබාගැනීම (API එක තවම නැත්නම් default වර්ෂ පවතී)
  const fetchClassYears = async () => {
    try {
      const res = await fetch('/api/classes', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.classes) && data.classes.length > 0) {
        const years = [...new Set([
          '2026', '2027', '2028', '2029',
          ...data.classes.map(c => c.alYear).filter(Boolean)
        ])].sort();
        setAvailableYears(years);
      }
    } catch (e) { console.error(e); }
  };

  // Fetch Password Requests
  const fetchPwRequests = async () => {
    try {
      const res = await fetch('/api/forgot-password');
      const data = await res.json();
      if (data.requests) setPwRequests(data.requests);
    } catch (e) { console.error(e); }
  };

  // පළ කළ පණිවිඩ ලබාගැනීම
  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications?year=All', { cache: 'no-store' });
      const data = await res.json();
      if (data.notifications) {
        setNotifications(data.notifications);
      } else if (Array.isArray(data)) {
        setNotifications(data);
      }
    } catch (e) { console.error(e); }
  };

  // පණිවිඩයක් මකා දැමීම
  const handleDeleteNotification = async (id) => {
    if (!window.confirm("මෙම පණිවිඩය ස්ථිරවම ඉවත් කිරීමට අවශ්‍යද?")) return;
    try {
      const res = await fetch('/api/notifications', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (res.ok) {
        setNotiFeedback({ type: 'success', text: 'පණිවිඩය සාර්ථකව ඉවත් කරන ලදී!' });
        fetchNotifications();
        setTimeout(() => setNotiFeedback({ type: '', text: '' }), 3000);
      } else {
        setNotiFeedback({ type: 'error', text: 'පණිවිඩය ඉවත් කිරීමේදී දෝෂයක් මතු විය.' });
      }
    } catch (error) {
      console.error(error);
      setNotiFeedback({ type: 'error', text: 'තාක්ෂණික දෝෂයක් මතු විය.' });
    }
  };

  // Handle Password Approvals
  const handlePwAction = async (id, action) => {
    try {
      const res = await fetch('/api/forgot-password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action })
      });
      const data = await res.json();
      if (res.ok && action === 'Approve') {
        alert("මුරපදය යාවත්කාලීන කරන ලදී. සිසුවාට WhatsApp පණිවිඩය යැවීමට OK කරන්න.");
        let phone = data.phone;
        if (phone.startsWith('0')) phone = '94' + phone.substring(1);
        
        const text = encodeURIComponent(`ආයුබෝවන්, YCS Physics පද්ධතිය සඳහා ඔබගේ නව මුරපදය අනුමත කර ඇත. \n\nඔබගේ නව මුරපදය: ${data.password} \n\nකරුණාකර දැන් පද්ධතියට පිවිසෙන්න.`);
        window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
      }
      fetchPwRequests();
    } catch (e) { console.error(e); }
  };

  // Handle Notifications
  const handleNotificationSubmit = async (e) => {
    e.preventDefault();
    if (!notiMessage.trim()) return;
    setNotiLoading(true);
    setNotiFeedback({ type: '', text: '' });

    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: notiMessage, alYear: notiGroup })
      });
      const data = await res.json();
      if (res.ok) {
        setNotiFeedback({ type: 'success', text: data.message });
        setNotiMessage('');
        fetchNotifications();
      } else {
        setNotiFeedback({ type: 'error', text: data.message });
      }
    } catch (error) {
      setNotiFeedback({ type: 'error', text: 'තාක්ෂණික දෝෂයක් මතු විය.' });
    } finally {
      setNotiLoading(false);
      setTimeout(() => setNotiFeedback({ type: '', text: '' }), 3000);
    }
  };

  const bgMain = isDarkMode ? "bg-slate-950 text-slate-100" : "bg-gray-100 text-gray-800";
  const bgCard = isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-transparent shadow-sm";
  const textMuted = isDarkMode ? "text-slate-400" : "text-gray-500";
  const headerBg = isDarkMode ? "bg-slate-900 border-slate-800" : "bg-white border-gray-200 shadow-sm";
  const inputBg = isDarkMode ? "bg-slate-800 border-slate-700 text-white focus:ring-purple-500/50" : "bg-gray-50 border-gray-200 text-gray-900 focus:border-purple-500/50";

  if (!isAuthorized) return <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-gray-100 text-gray-500'}`}><p className="font-bold">Checking Authorization...</p></div>;

  return (
    <div className={`font-sans flex h-screen overflow-hidden transition-colors duration-300 ${bgMain}`}>
      
      <div className={`fixed inset-0 bg-black/60 z-40 md:hidden transition-opacity ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setIsSidebarOpen(false)}></div>

      <aside className={`w-64 bg-slate-950 text-white flex flex-col fixed inset-y-0 left-0 z-50 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:static transition-transform duration-300 shadow-xl border-r border-slate-800`}>
        <div className="p-6 border-b border-slate-800 font-bold text-xl flex items-center justify-between">
          <span>⚙️ Admin Panel</span>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-gray-400 hover:text-white">✖</button>
        </div>
        
        {/* Sidebar Navigation with Roles */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin'); }} className="flex items-center space-x-3 bg-purple-600 px-4 py-3 rounded-xl text-white font-bold shadow-md"><span>🏠</span><span>මුල් තිරය</span></a>
          
          {adminRole === 'Admin' && (
            <>
              <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/students'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>👥</span><span>සිසුන් කළමනාකරණය</span></a>
              <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/classes'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>📅</span><span>පන්ති කළමනාකරණය</span></a>
            </>
          )}
          
          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/attendance'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>✅</span><span>පැමිණීම (Attendance)</span></a>
          
          {adminRole === 'Admin' && (
            <>
              <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/videos'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>📺</span><span>වීඩියෝ පාඩම්</span></a>
              <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/tutes'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>📚</span><span>නිබන්ධන</span></a>
              <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/questions'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>📝</span><span>MCQ ප්‍රශ්න පත්‍ර</span></a>
            </>
          )}

          <a href="#" onClick={(e) => { e.preventDefault(); router.push('/admin/marks'); }} className="flex items-center space-x-3 hover:bg-slate-800 px-4 py-3 rounded-xl transition text-gray-300 hover:text-white"><span>📊</span><span>ලකුණු ඇතුළත් කිරීම</span></a>
        </nav>
        
        <div className="p-4 border-t border-slate-800">
          <button onClick={() => {
            localStorage.removeItem('isAdminLoggedIn');
            localStorage.removeItem('adminRole');
            router.push('/');
          }} className="w-full bg-slate-800 hover:bg-red-900/50 text-white hover:text-red-400 font-bold py-3 rounded-xl transition">
            ⬅ Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-y-auto relative scroll-smooth">
        <header className={`${headerBg} p-4 flex justify-between items-center sticky top-0 z-30 border-b transition-colors duration-300`}>
          <div className="flex items-center">
            <button onClick={() => setIsSidebarOpen(true)} className={`md:hidden p-2 mr-4 rounded-lg transition ${isDarkMode ? 'text-white hover:bg-slate-800' : 'text-slate-800 hover:bg-gray-100'}`}>
              <span className="text-2xl font-bold">☰</span>
            </button>
            <h1 className="text-xl font-bold hidden sm:block">YCS Physics LMS</h1>
          </div>
          <div className="flex items-center space-x-4">
            <button onClick={toggleTheme} className={`p-2 rounded-full transition-all focus:outline-none ${isDarkMode ? 'bg-slate-800 text-yellow-400 hover:bg-slate-700' : 'bg-purple-100 text-purple-600 hover:bg-purple-200'}`}>
              {isDarkMode ? '☀️' : '🌙'}
            </button>
            <div className={`flex items-center gap-3 px-4 py-2 rounded-full border ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-purple-50 border-purple-100'}`}>
              <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center text-white font-bold">{adminRole.charAt(0)}</div>
              <span className={`font-bold text-sm hidden sm:block ${isDarkMode ? 'text-purple-400' : 'text-purple-900'}`}>{adminRole} Mode</span>
            </div>
          </div>
        </header>

        <div className="p-6 md:p-10 max-w-7xl mx-auto w-full">
          
          {/* Password Requests Panel (Admin ට පමණයි) */}
          {adminRole === 'Admin' && pwRequests.length > 0 && (
            <div className={`${bgCard} p-6 md:p-8 rounded-3xl border mb-8 border-l-8 border-l-red-500 animate-pulse`}>
              <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2 mb-4 text-red-600">
                <span>🔐</span> මුරපද වෙනස් කිරීමේ ඉල්ලීම් ({pwRequests.length})
              </h2>
              <div className="space-y-3">
                {pwRequests.map(req => (
                  <div key={req._id} className={`flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 rounded-xl border ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-red-50 border-red-100 shadow-sm'}`}>
                    <div>
                      <p className="font-bold text-sm md:text-base">WhatsApp: {req.phone}</p>
                      <p className="text-sm text-red-500 font-bold mt-1">නව මුරපදය: {req.newPassword}</p>
                    </div>
                    <div className="flex gap-2 mt-3 sm:mt-0 w-full sm:w-auto">
                      <button onClick={() => handlePwAction(req._id, 'Approve')} className={`flex-1 sm:flex-none text-xs font-bold px-4 py-2 rounded-lg transition shadow-sm ${isDarkMode ? 'bg-green-900/40 text-green-400 hover:bg-green-900/60' : 'bg-green-600 text-white hover:bg-green-700'}`}>
                        Approve & WhatsApp
                      </button>
                      <button onClick={() => handlePwAction(req._id, 'Reject')} className={`flex-1 sm:flex-none text-xs font-bold px-4 py-2 rounded-lg transition ${isDarkMode ? 'bg-red-900/30 text-red-500 hover:bg-red-900/50' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}>
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notification Form (Admin ට පමණයි) */}
          {adminRole === 'Admin' && (
            <div className={`${bgCard} p-6 md:p-8 rounded-3xl border mb-8 border-l-8 border-l-amber-500`}>
              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl">📢</span>
                <h2 className="text-xl md:text-2xl font-bold">සිසුන්ට පණිවිඩයක් යවන්න</h2>
              </div>
              {notiFeedback.text && <div className={`p-3 mb-4 rounded-lg text-sm font-bold text-center ${notiFeedback.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{notiFeedback.text}</div>}
              
              <form onSubmit={handleNotificationSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-3">
                    <input type="text" placeholder="ඔබගේ පණිවිඩය මෙහි ටයිප් කරන්න..." required value={notiMessage} onChange={(e) => setNotiMessage(e.target.value)} className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`} />
                  </div>
                  <div className="md:col-span-1">
                    <select value={notiGroup} onChange={(e) => setNotiGroup(e.target.value)} className={`w-full px-4 py-3 rounded-xl border outline-none transition ${inputBg}`}>
                      <option value="All">සියලුම සිසුන්ට</option>
                      {availableYears.map((yr) => (
                        <option key={yr} value={yr}>{yr} සිසුන්ට</option>
                      ))}
                    </select>
                  </div>
                </div>
                <button type="submit" disabled={notiLoading} className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white font-bold px-8 py-3 rounded-xl shadow-md transition">
                  {notiLoading ? 'යවමින් පවතී...' : 'පණිවිඩය පළ කරන්න'}
                </button>
              </form>

              {/* පළ කළ පණිවිඩ ලැයිස්තුව සහ ඉවත් කිරීමේ බොත්තම */}
              {notifications.length > 0 && (
                <div className={`mt-6 pt-6 border-t ${isDarkMode ? 'border-slate-800' : 'border-gray-200'}`}>
                  <h3 className={`text-sm font-bold mb-3 ${textMuted}`}>දැනට පළ කර ඇති පණිවිඩ ({notifications.length})</h3>
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                    {notifications.map((noti) => (
                      <div key={noti._id} className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-3.5 rounded-xl border ${isDarkMode ? 'bg-slate-800/70 border-slate-700' : 'bg-amber-50/60 border-amber-100'}`}>
                        <div className="flex-1">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md mr-2 ${isDarkMode ? 'bg-amber-900/50 text-amber-300' : 'bg-amber-200 text-amber-900'}`}>
                            {noti.alYear === 'All' ? 'සියලුම සිසුන්' : `${noti.alYear} A/L`}
                          </span>
                          <span className="text-sm font-medium">{noti.message}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteNotification(noti._id)}
                          className={`text-xs font-bold px-3.5 py-2 rounded-lg transition shrink-0 ${isDarkMode ? 'bg-red-900/40 text-red-400 hover:bg-red-900/70' : 'bg-red-100 text-red-600 hover:bg-red-200'}`}
                        >
                          🗑️ ඉවත් කරන්න
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <h2 className="text-2xl md:text-3xl font-bold mb-6">
            {adminRole === 'Editor' ? 'ඔබගේ කාර්යයන් (Editor Mode) ✍️' : 'මොකක්ද අද කරන්න තියෙන්නේ? 🚀'}
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Admin ට පමණක් කළ හැකි දේවල් */}
            {adminRole === 'Admin' && (
              <>
                <div className={`${bgCard} p-8 rounded-3xl border border-t-8 border-t-blue-500 hover:shadow-lg transition transform hover:-translate-y-1`}>
                  <div className="flex justify-between items-start mb-6">
                    <div><h2 className="text-2xl font-bold mb-2">සිසුන්</h2><p className={`text-sm ${textMuted}`}>සිසුන් ලියාපදිංචිය සහ පාලනය.</p></div>
                    <div className="text-5xl">👥</div>
                  </div>
                  <button onClick={() => router.push('/admin/students')} className={`w-full font-bold py-3 rounded-xl transition ${isDarkMode ? 'bg-blue-900/50 text-blue-400 hover:bg-blue-900' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}>කළමනාකරණය</button>
                </div>

                {/* අලුත්: පන්ති කළමනාකරණය Card එක */}
                <div className={`${bgCard} p-8 rounded-3xl border border-t-8 border-t-indigo-500 hover:shadow-lg transition transform hover:-translate-y-1`}>
                  <div className="flex justify-between items-start mb-6">
                    <div><h2 className="text-2xl font-bold mb-2">පන්ති</h2><p className={`text-sm ${textMuted}`}>අලුත් පන්ති සහ කාලසටහන්.</p></div>
                    <div className="text-5xl">📅</div>
                  </div>
                  <button onClick={() => router.push('/admin/classes')} className={`w-full font-bold py-3 rounded-xl transition ${isDarkMode ? 'bg-indigo-900/50 text-indigo-400 hover:bg-indigo-900' : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'}`}>කළමනාකරණය</button>
                </div>
              </>
            )}

            <div className={`${bgCard} p-8 rounded-3xl border border-t-8 border-t-teal-500 hover:shadow-lg transition transform hover:-translate-y-1`}>
              <div className="flex justify-between items-start mb-6">
                <div><h2 className="text-2xl font-bold mb-2">පැමිණීම</h2><p className={`text-sm ${textMuted}`}>සිසුන්ගේ දෛනික පැමිණීම.</p></div>
                <div className="text-5xl">✅</div>
              </div>
              <button onClick={() => router.push('/admin/attendance')} className={`w-full font-bold py-3 rounded-xl transition ${isDarkMode ? 'bg-teal-900/50 text-teal-400 hover:bg-teal-900' : 'bg-teal-50 text-teal-700 hover:bg-teal-100'}`}>Attendance</button>
            </div>

            {/* Admin ට පමණක් කළ හැකි දේවල් */}
            {adminRole === 'Admin' && (
              <>
                <div className={`${bgCard} p-8 rounded-3xl border border-t-8 border-t-red-500 hover:shadow-lg transition transform hover:-translate-y-1`}>
                  <div className="flex justify-between items-start mb-6">
                    <div><h2 className="text-2xl font-bold mb-2">වීඩියෝ</h2><p className={`text-sm ${textMuted}`}>වීඩියෝ එක් කිරීම සහ සැඟවීම.</p></div>
                    <div className="text-5xl">📺</div>
                  </div>
                  <button onClick={() => router.push('/admin/videos')} className={`w-full font-bold py-3 rounded-xl transition ${isDarkMode ? 'bg-red-900/50 text-red-400 hover:bg-red-900' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}>කළමනාකරණය</button>
                </div>

                <div className={`${bgCard} p-8 rounded-3xl border border-t-8 border-t-green-500 hover:shadow-lg transition transform hover:-translate-y-1`}>
                  <div className="flex justify-between items-start mb-6">
                    <div><h2 className="text-2xl font-bold mb-2">නිබන්ධන</h2><p className={`text-sm ${textMuted}`}>PDF සහ Marking Schemes.</p></div>
                    <div className="text-5xl">📚</div>
                  </div>
                  <button onClick={() => router.push('/admin/tutes')} className={`w-full font-bold py-3 rounded-xl transition ${isDarkMode ? 'bg-green-900/50 text-green-400 hover:bg-green-900' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}>කළමනාකරණය</button>
                </div>

                <div className={`${bgCard} p-8 rounded-3xl border border-t-8 border-t-purple-500 hover:shadow-lg transition transform hover:-translate-y-1`}>
                  <div className="flex justify-between items-start mb-6">
                    <div><h2 className="text-2xl font-bold mb-2">ප්‍රශ්න පත්‍ර</h2><p className={`text-sm ${textMuted}`}>Online MCQ ප්‍රශ්න සැකසීම.</p></div>
                    <div className="text-5xl">📝</div>
                  </div>
                  <button onClick={() => router.push('/admin/questions')} className={`w-full font-bold py-3 rounded-xl transition ${isDarkMode ? 'bg-purple-900/50 text-purple-400 hover:bg-purple-900' : 'bg-purple-50 text-purple-600 hover:bg-purple-100'}`}>කළමනාකරණය</button>
                </div>
              </>
            )}

            <div className={`${bgCard} p-8 rounded-3xl border border-t-8 border-t-yellow-500 hover:shadow-lg transition transform hover:-translate-y-1 ${adminRole === 'Editor' ? 'lg:col-span-2' : 'lg:col-span-1'}`}>
              <div className="flex justify-between items-start mb-6">
                <div><h2 className="text-2xl font-bold mb-2">ලකුණු</h2><p className={`text-sm ${textMuted}`}>ප්‍රතිඵල ලේඛන යාවත්කාලීන කිරීම.</p></div>
                <div className="text-5xl">📊</div>
              </div>
              <button onClick={() => router.push('/admin/marks')} className={`w-full font-bold py-3 rounded-xl transition ${isDarkMode ? 'bg-yellow-900/50 text-yellow-400 hover:bg-yellow-900' : 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'}`}>ලකුණු සටහන් කරන්න</button>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}