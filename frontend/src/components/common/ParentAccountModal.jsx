import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, KeyRound, Mail, User } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

const ParentAccountModal = ({ isOpen, onClose, akun }) => {
  const [copiedField, setCopiedField] = useState('');

  if (!akun) return null;

  const copyText = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(''), 2000);
    } catch {
      // Fallback jika clipboard API diblokir
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedField(field);
      setTimeout(() => setCopiedField(''), 2000);
    }
  };

  const handleCopyAll = () => {
    const message = [
      'Akun Login Gizita (Orang Tua)',
      `Nama: ${akun.nama}`,
      `Email: ${akun.email}`,
      `Username: ${akun.username}`,
      `Password: ${akun.password}`,
      'Silakan masuk menggunakan Email/Username dan Password di atas untuk memantau status gizi balita, jadwal posyandu, jadwal PMT, dan menu makanan PMT.'
    ].join('\n');
    copyText(message, 'all');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Akun Login Orang Tua Berhasil Dibuat"
      subtitle="Berikan informasi login berikut kepada orang tua untuk masuk ke aplikasi Gizita"
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-bold text-emerald-900">Akun Orang Tua Siap Digunakan</p>
            <p className="text-emerald-800 mt-0.5">
              Satu akun ini dapat digunakan untuk memantau satu atau beberapa anak balita yang terhubung dengan nama orang tua ini.
            </p>
          </div>
        </div>

        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3">
          {/* Nama */}
          <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-200/80">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                Nama Akun
              </span>
              <span className="text-sm font-bold text-slate-900">{akun.nama}</span>
            </div>
          </div>

          {/* Email */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Mail className="w-3 h-3 text-teal-600" /> Email Login
              </span>
              <span className="text-sm font-mono font-bold text-slate-900 block truncate mt-0.5">
                {akun.email}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyText(akun.email, 'email')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-teal-50 hover:border-teal-400 text-slate-700 hover:text-teal-700 text-xs font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            >
              {copiedField === 'email' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Disalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Salin
                </>
              )}
            </button>
          </div>

          {/* Username */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <User className="w-3 h-3 text-teal-600" /> Username
              </span>
              <span className="text-sm font-mono font-bold text-slate-900 block truncate mt-0.5">
                {akun.username}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyText(akun.username, 'username')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-teal-50 hover:border-teal-400 text-slate-700 hover:text-teal-700 text-xs font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
            >
              {copiedField === 'username' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Disalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Salin
                </>
              )}
            </button>
          </div>

          {/* Password */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 flex items-center gap-1">
                <KeyRound className="w-3 h-3 text-amber-700" /> Password Login
              </span>
              <span className="text-base font-mono font-extrabold text-amber-950 block tracking-wide mt-0.5">
                {akun.password}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyText(akun.password, 'password')}
              className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 text-xs font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              {copiedField === 'password' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Disalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Salin
                </>
              )}
            </button>
          </div>
        </div>

        <p className="text-[11px] text-slate-600 leading-relaxed">
          Harap simpan atau kirimkan email dan password di atas sekarang, karena password terenkripsi di database dan tidak ditampilkan lagi setelah jendela ini ditutup.
        </p>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-3 border-t border-slate-100">
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          <Button
            type="button"
            variant="primary"
            icon={copiedField === 'all' ? Check : Copy}
            onClick={handleCopyAll}
          >
            {copiedField === 'all' ? 'Semua Info Tersalin!' : 'Salin Semua Info Login'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ParentAccountModal;
