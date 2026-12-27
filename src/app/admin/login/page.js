"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { siteConfig, activeTheme } from '@/config/siteConfig';

export default function AdminLoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        // තාවකාලික UI compatibility flags (සැබෑ ආරක්ෂාව HttpOnly Cookie + middleware.js මගිනි)
        localStorage.setItem('isAdminLoggedIn', 'true');
        localStorage.setItem('adminRole', data.role || 'Admin');
        router.replace('/admin');
        router.refresh();
      } else {
        throw new Error(data.message || 'පිවිසීමේදී දෝෂයක් මතු විය.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.16),_transparent_60%)]" />

      <div className="flex-1 flex items-center justify-center relative z-10">
        <div className="max-w-md w-full bg-slate-900/90 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/10">
          <div className="text-center mb-8">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-slate-800 border border-white/10 flex items-center justify-center font-black text-lg tracking-wider text-white">
              {siteConfig.brandShortCode}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Admin Portal</h1>
            <p className="text-slate-400 mt-1.5 text-sm">
              {siteConfig.brandName} LMS — පද්ධති කළමනාකරණය
            </p>
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 p-3.5 rounded-xl text-sm font-medium text-center mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5" autoComplete="on">
            <div>
              <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
                Admin ඊමේල් හෝ පරිශීලක නාමය
              </label>
              <input
                type="text"
                autoComplete="username"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className={`w-full px-4 py-3 rounded-xl bg-slate-800/80 border border-slate-700 text-white placeholder-slate-500 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`}
                placeholder="admin@example.com"
              />
            </div>

            <div>
              <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
                මුරපදය (Password)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className={`w-full px-4 py-3 pr-16 rounded-xl bg-slate-800/80 border border-slate-700 text-white placeholder-slate-500 outline-none focus:ring-2 transition ${activeTheme.ringFocus}`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-1 text-xs font-bold text-slate-400 hover:text-white transition"
                >
                  {showPassword ? 'HIDE' : 'SHOW'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full text-white font-bold rounded-xl px-4 py-3.5 shadow-lg transition disabled:opacity-60 disabled:cursor-not-allowed ${activeTheme.primaryBg}`}
            >
              {loading ? 'පරීක්ෂා කරමින්...' : 'ඇතුළු වන්න'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => router.push('/')}
            className="w-full mt-6 text-slate-400 hover:text-white text-sm font-medium transition"
          >
            ← මුල් පිටුවට යන්න
          </button>
        </div>
      </div>

      <footer className="relative z-10 text-center py-4 text-xs text-slate-500">
        {siteConfig.developer.label}{' '}
        <a
          href={siteConfig.developer.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-slate-300 hover:text-white transition"
        >
          {siteConfig.developer.name}
        </a>
      </footer>
    </div>
  );
}