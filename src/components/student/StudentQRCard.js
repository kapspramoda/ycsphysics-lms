"use client";
import React, { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, QrCode, ShieldCheck } from 'lucide-react';
import { useStudentUI } from '@/components/student/StudentShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const TEXT = {
  si: {
    title: 'මගේ Digital පන්ති කාඩ්පත (QR)',
    subtitle: 'පන්තියට පැමිණි විට මෙම QR කේතය ස්කෑන් කර පැමිණීම සටහන් කරගන්න.',
    idLabel: 'ශිෂ්‍ය අංකය',
    downloadBtn: 'QR කාඩ්පත Download කරන්න',
  },
  en: {
    title: 'My Digital Class ID (QR)',
    subtitle: 'Show this QR code at the class entrance to mark your attendance.',
    idLabel: 'Student ID',
    downloadBtn: 'Download QR Code',
  },
};

export default function StudentQRCard() {
  const { user, lang } = useStudentUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];
  const qrWrapperRef = useRef(null);

  if (!user) return null;

  // QR එකට encode වෙන අගය (studentId තිබේ නම් එය, නැත්නම් username/email)
  const qrValue = String(user.studentId || user.username || user.email || '').trim();

  const handleDownloadQR = () => {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `${siteConfig.brandShortCode || 'LMS'}-QR-${qrValue}.png`;
    link.click();
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-6">
      {/* QR Code Box */}
      <div
        ref={qrWrapperRef}
        className="p-3.5 bg-white rounded-2xl border-2 border-slate-200 shadow-inner shrink-0"
      >
        <QRCodeCanvas
          value={qrValue}
          size={156}
          level="H"
          includeMargin={true}
          bgColor="#ffffff"
          fgColor="#0f172a"
        />
      </div>

      {/* Info & Download */}
      <div className="flex-1 text-center sm:text-left space-y-2.5 min-w-0">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{siteConfig.brandName}</span>
        </div>

        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center justify-center sm:justify-start gap-2">
          <QrCode className={`w-5 h-5 shrink-0 ${activeTheme.primaryText}`} />
          <span>{L.title}</span>
        </h3>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {L.subtitle}
        </p>

        <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span className="text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-white/10">
            {L.idLabel}: {qrValue}
          </span>
          <button
            type="button"
            onClick={handleDownloadQR}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm transition hover:opacity-95 ${activeTheme.primaryBg}`}
          >
            <Download className="w-3.5 h-3.5" />
            {L.downloadBtn}
          </button>
        </div>
      </div>
    </div>
  );
}