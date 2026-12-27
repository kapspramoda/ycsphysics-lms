"use client";
import React, { useState } from 'react';
import {
  Settings,
  Camera,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import StudentShell, { useStudentUI } from '@/components/student/StudentShell';
import { activeTheme } from '@/config/siteConfig';

const TEXT = {
  si: {
    pageTitle: 'ගිණුම් සැකසුම්',
    studentBadge: 'සිසුවා',
    centerSuffix: 'මධ්‍යස්ථානය',
    removePhoto: 'ඡායාරූපය ඉවත් කරන්න',
    pwSectionTitle: 'මුරපදය වෙනස් කිරීම',
    currentPw: 'දැනට ඇති මුරපදය',
    newPw: 'නව මුරපදය',
    confirmPw: 'නව මුරපදය තහවුරු කරන්න',
    minLenWarn: 'මුරපදය අවම වශයෙන් අකුරු 6ක් විය යුතුය.',
    matchOk: 'මුරපද දෙක ගැලපේ',
    matchErr: 'මුරපද එකිනෙකට නොගැලපේ',
    errMismatch: 'අලුත් මුරපදයන් දෙක එකිනෙකට නොගැලපේ!',
    errShort: 'අලුත් මුරපදය අකුරු 6කට වඩා වැඩි විය යුතුය.',
    successMsg: 'මුරපදය සාර්ථකව වෙනස් කරන ලදී!',
    photoErr: 'කරුණාකර මීට වඩා ප්‍රමාණයෙන් (Size) කුඩා ඡායාරූපයක් තෝරන්න.',
    saving: 'කරුණාකර රැඳී සිටින්න...',
    updateBtn: 'මුරපදය යාවත්කාලීන කරන්න',
  },
  en: {
    pageTitle: 'Account Settings',
    studentBadge: 'Student',
    centerSuffix: 'Center',
    removePhoto: 'Remove Photo',
    pwSectionTitle: 'Change Password',
    currentPw: 'Current Password',
    newPw: 'New Password',
    confirmPw: 'Confirm New Password',
    minLenWarn: 'Password must be at least 6 characters.',
    matchOk: 'Passwords match',
    matchErr: 'Passwords do not match',
    errMismatch: 'New passwords do not match!',
    errShort: 'New password must be at least 6 characters long.',
    successMsg: 'Password updated successfully!',
    photoErr: 'Please choose a smaller image file.',
    saving: 'Updating...',
    updateBtn: 'Update Password',
  },
};

function SettingsContent() {
  const { user, avatar, setAvatar, lang } = useStudentUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];

  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 300;
        let { width, height } = img;

        if (width > height && width > MAX_SIZE) {
          height *= MAX_SIZE / width;
          width = MAX_SIZE;
        } else if (height > MAX_SIZE) {
          width *= MAX_SIZE / height;
          height = MAX_SIZE;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);

        try {
          localStorage.setItem('userAvatar', dataUrl);
          setAvatar(dataUrl);
        } catch {
          setMessage({ type: 'error', text: L.photoErr });
        }
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    localStorage.removeItem('userAvatar');
    setAvatar(null);
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    if (passwords.new !== passwords.confirm) {
      setMessage({ type: 'error', text: L.errMismatch });
      return;
    }
    if (passwords.new.length < 6) {
      setMessage({ type: 'error', text: L.errShort });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: user.username || user.email,
          currentPassword: passwords.current,
          newPassword: passwords.new,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Failed to update password.');

      setMessage({ type: 'success', text: L.successMsg });
      setPasswords({ current: '', new: '', confirm: '' });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const cardBase = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden';
  const inputBase = `w-full px-4 py-2.5 pr-11 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/80 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 transition ${activeTheme.ringFocus}`;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
        <Settings className={`w-6 h-6 ${activeTheme.primaryText}`} />
        {L.pageTitle}
      </h1>

      <div className={cardBase}>
        {/* Profile Header */}
        <div
          className="p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center sm:items-start gap-5"
          style={{ background: `linear-gradient(135deg, ${activeTheme.accentHex} 0%, #4338ca 60%, #0f172a 100%)` }}
        >
          <div className="flex flex-col items-center gap-2 shrink-0">
            <div className="relative group cursor-pointer">
              <div className="w-24 h-24 rounded-2xl border-4 border-white/80 overflow-hidden bg-white/15 flex items-center justify-center text-3xl font-extrabold shadow-lg">
                {avatar ? (
                  <img src={avatar} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  (user?.name || 'S').charAt(0).toUpperCase()
                )}
              </div>
              <label className="absolute inset-0 bg-black/55 flex items-center justify-center rounded-2xl opacity-0 group-hover:opacity-100 transition cursor-pointer">
                <Camera className="w-6 h-6 text-white" />
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
            </div>
            {avatar && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/80 hover:text-white"
              >
                <Trash2 className="w-3 h-3" /> {L.removePhoto}
              </button>
            )}
          </div>

          <div className="text-center sm:text-left">
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">{user?.name}</h2>
            <p className="text-white/80 mt-1 font-mono text-sm">{user?.username || user?.email}</p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
              <span className="bg-white/20 backdrop-blur-md border border-white/25 text-white text-xs px-3 py-1 rounded-full font-bold">
                {user?.alYear} {L.studentBadge} {user?.center ? `· ${user.center} ${L.centerSuffix}` : ''}
              </span>
              {user?.studentId && (
                <span className="bg-slate-950/40 border border-white/20 text-amber-300 font-mono text-xs px-3 py-1 rounded-full font-bold">
                  #{user.studentId}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Password Change Form */}
        <div className="p-6 sm:p-8">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white pb-3 mb-5 border-b border-slate-200/80 dark:border-white/10 flex items-center gap-2">
            <Lock className={`w-4 h-4 ${activeTheme.primaryText}`} />
            {L.pwSectionTitle}
          </h2>

          {message.text && (
            <div
              className={`p-3.5 mb-5 rounded-xl text-sm font-semibold border flex items-center gap-2 ${
                message.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                  : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
              }`}
            >
              {message.type === 'error' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>{message.text}</span>
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-4 max-w-lg">
            {[
              { key: 'current', label: L.currentPw },
              { key: 'new', label: L.newPw },
              { key: 'confirm', label: L.confirmPw },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {field.label}
                </label>
                <div className="relative">
                  <input
                    type={showPw[field.key] ? 'text' : 'password'}
                    required
                    value={passwords[field.key]}
                    onChange={(e) => setPasswords({ ...passwords, [field.key]: e.target.value })}
                    className={inputBase}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((p) => ({ ...p, [field.key]: !p[field.key] }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPw[field.key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {field.key === 'new' && passwords.new.length > 0 && passwords.new.length < 6 && (
                  <p className="text-rose-500 text-xs mt-1 font-semibold">{L.minLenWarn}</p>
                )}
                {field.key === 'confirm' && passwords.confirm.length > 0 && (
                  <p className={`text-xs mt-1 font-semibold ${passwords.new === passwords.confirm ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                    {passwords.new === passwords.confirm ? `✓ ${L.matchOk}` : `✕ ${L.matchErr}`}
                  </p>
                )}
              </div>
            ))}

            <button
              type="submit"
              disabled={
                loading ||
                (passwords.confirm.length > 0 && passwords.new !== passwords.confirm) ||
                passwords.new.length < 6
              }
              className={`w-full sm:w-auto text-white text-sm font-bold rounded-xl px-7 py-3 shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed ${activeTheme.primaryBg}`}
            >
              {loading ? L.saving : L.updateBtn}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <StudentShell>
      <SettingsContent />
    </StudentShell>
  );
}