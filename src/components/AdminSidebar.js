"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/admin', icon: '🏠', label: 'මුල් තිරය', activeClass: 'bg-purple-600 text-white font-bold shadow-md', adminOnly: false },
  { href: '/admin/students', icon: '👥', label: 'සිසුන් කළමනාකරණය', activeClass: 'bg-blue-600 text-white font-bold shadow-md', adminOnly: true },
  { href: '/admin/classes', icon: '📅', label: 'පන්ති කළමනාකරණය', activeClass: 'bg-indigo-600 text-white font-bold shadow-md', adminOnly: true, showDynamicBatches: true },
  { href: '/admin/attendance', icon: '✅', label: 'පැමිණීම (Attendance)', activeClass: 'bg-teal-600 text-white font-bold shadow-md', adminOnly: false },
  { href: '/admin/videos', icon: '📺', label: 'වීඩියෝ සහ Paper Class', activeClass: 'bg-red-600 text-white font-bold shadow-md', adminOnly: true },
  { href: '/admin/tutes', icon: '📚', label: 'නිබන්ධන', activeClass: 'bg-green-600 text-white font-bold shadow-md', adminOnly: true },
  { href: '/admin/questions', icon: '📝', label: 'MCQ ප්‍රශ්න පත්‍ර', activeClass: 'bg-purple-600 text-white font-bold shadow-md', adminOnly: true },
  { href: '/admin/marks', icon: '📊', label: 'ලකුණු ඇතුළත් කිරීම', activeClass: 'bg-yellow-600 text-white font-bold shadow-md', adminOnly: false },
];

export default function AdminSidebar({ isSidebarOpen, setIsSidebarOpen, adminRole }) {
  const router = useRouter();
  const pathname = usePathname();
  const [role, setRole] = useState(adminRole || 'Admin');
  const [batchSummary, setBatchSummary] = useState([]);

  const fetchBatchSummary = useCallback(async () => {
    try {
      const res = await fetch('/api/classes', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (!Array.isArray(data.classes)) return;

      const counts = {};
      data.classes.forEach((cls) => {
        const yr = String(cls.alYear || '').trim();
        if (!yr) return;
        counts[yr] = (counts[yr] || 0) + 1;
      });

      const list = Object.keys(counts)
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map((year) => ({ year, count: counts[year] }));
      setBatchSummary(list);
    } catch (error) {
      console.error('Sidebar classes fetch error:', error);
    }
  }, []);

  useEffect(() => {
    const resolvedRole = adminRole || (localStorage.getItem('adminRole') || 'Admin');
    setRole(resolvedRole);

    if (resolvedRole === 'Admin') {
      fetchBatchSummary();
      const handleClassesUpdated = () => fetchBatchSummary();
      window.addEventListener('classesUpdated', handleClassesUpdated);
      return () => window.removeEventListener('classesUpdated', handleClassesUpdated);
    }
  }, [adminRole, fetchBatchSummary]);

  const navigateTo = (href) => {
    setIsSidebarOpen(false);
    router.push(href);
  };

  const handleLogout = () => {
    localStorage.removeItem('isAdminLoggedIn');
    localStorage.removeItem('adminRole');
    setIsSidebarOpen(false);
    router.push('/');
  };

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/60 z-40 md:hidden transition-opacity ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsSidebarOpen(false)}
      />

      <aside
        className={`w-64 bg-slate-950 text-white flex flex-col fixed inset-y-0 left-0 z-50 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:static transition-transform duration-300 shadow-xl border-r border-slate-800 shrink-0`}
      >
        <div className="p-6 border-b border-slate-800 font-bold text-xl flex items-center justify-between">
          <span>⚙️ Admin Panel</span>
          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden text-gray-400 hover:text-white"
          >
            ✖
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
          {NAV_ITEMS.filter((item) => !item.adminOnly || role === 'Admin').map((item) => {
            const isActive = item.href === '/admin'
              ? pathname === '/admin'
              : pathname?.startsWith(item.href);

            return (
              <div key={item.href}>
                <a
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(item.href);
                  }}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition ${
                    isActive
                      ? item.activeClass
                      : 'hover:bg-slate-800 text-gray-300 hover:text-white'
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </a>

                {item.showDynamicBatches && batchSummary.length > 0 && (
                  <div className="mt-1.5 ml-4 pl-3 border-l border-slate-800 flex flex-wrap gap-1.5">
                    {batchSummary.map((b) => (
                      <button
                        key={b.year}
                        type="button"
                        onClick={() => navigateTo('/admin/classes')}
                        className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-indigo-300 hover:bg-indigo-600 hover:text-white hover:border-indigo-500 transition"
                        title={`${b.year} A/L පන්ති ${b.count}`}
                      >
                        {b.year} <span className="opacity-75">({b.count})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full bg-slate-800 hover:bg-red-900/50 text-white hover:text-red-400 font-bold py-3 rounded-xl transition"
          >
            ⬅ Logout
          </button>
        </div>
      </aside>
    </>
  );
}