import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Gift,
  Lock,
  Phone,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { AuthUser } from '../types/nexio';
import { NexioLogoMark } from './Artworks';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onAuthSuccess: (token: string, user: AuthUser, isNewRegistration: boolean) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'login',
  onClose,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [referralCode, setReferralCode] = useState('');
  const [referralCheck, setReferralCheck] = useState<{
    status: 'idle' | 'checking' | 'valid' | 'invalid';
    text: string;
  }>({ status: 'idle', text: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (mode !== 'register') return;
    const clean = referralCode.trim().toUpperCase();
    if (!clean) {
      setReferralCheck({ status: 'idle', text: '' });
      return;
    }
    if (clean.length < 4) {
      setReferralCheck({ status: 'idle', text: '' });
      return;
    }

    let cancelled = false;
    setReferralCheck({ status: 'checking', text: 'Memeriksa kode referal...' });
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/referral/check/${encodeURIComponent(clean)}`);
        const data = await res.json();
        if (cancelled) return;
        if (data.valid) {
          setReferralCheck({
            status: 'valid',
            text: `Referal valid dari ${data.referrerName} (+Bonus Rp 10.000)`,
          });
        } else {
          setReferralCheck({
            status: 'invalid',
            text: 'Kode referal tidak ditemukan.',
          });
        }
      } catch {
        if (!cancelled) {
          setReferralCheck({ status: 'idle', text: '' });
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [referralCode, mode]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? {
              name: name.trim(),
              phone: phone.trim(),
              password,
              referralCode: referralCode.trim() || undefined,
            }
          : {
              phone: phone.trim(),
              password,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Terjadi kesalahan, coba lagi.');
        setLoading(false);
        return;
      }

      onAuthSuccess(data.token, data.user, mode === 'register');
      setName('');
      setPhone('');
      setPassword('');
      setReferralCode('');
      setLoading(false);
      onClose();
    } catch {
      setError('Gagal terhubung ke server NEXIO.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-[#121318] text-white border border-amber-400/30 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <NexioLogoMark className="w-7 h-7" />
            <div>
              <h2 className="font-display font-bold text-lg leading-none">Akun NEXIO</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Daftar & masuk pakai Nomor HP</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal akun"
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-black/50 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`h-9 rounded-lg text-xs font-bold transition-colors ${
              mode === 'login' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`h-9 rounded-lg text-xs font-bold transition-colors ${
              mode === 'register'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Daftar Baru
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-red-500/15 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Nomor HP (WhatsApp / Aktif)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Kata Sandi / PIN (min. 6 karakter)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full h-10 pl-9 pr-10 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Sembunyikan sandi' : 'Lihat sandi'}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-white p-0.5"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="text-xs font-semibold text-slate-300 flex items-center justify-between mb-1">
                <span>Kode Referal (Opsional)</span>
                <span className="text-[11px] text-amber-400 font-normal">+Bonus Rp 10.000</span>
              </label>
              <div className="relative">
                <Ticket className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: NX7890A1"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              {referralCheck.status !== 'idle' && (
                <p
                  className={`text-[11px] mt-1 font-medium flex items-center gap-1 ${
                    referralCheck.status === 'valid'
                      ? 'text-emerald-400'
                      : referralCheck.status === 'invalid'
                      ? 'text-red-400'
                      : 'text-slate-400'
                  }`}
                >
                  {referralCheck.status === 'valid' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{referralCheck.text}</span>
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-sm transition-colors mt-1"
          >
            {loading
              ? 'Memproses...'
              : mode === 'register'
              ? 'Daftar Sekarang'
              : 'Masuk ke Akun'}
          </button>
        </form>

        <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-start gap-2.5 text-[11px] text-slate-300">
          <Gift className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Setiap nomor HP mendapatkan <strong>Kode Referal unik</strong>, saldo dompet pribadi,
            dan poin reward terpisah. Ajak teman daftar pakai kodemu untuk bonus Rp 10.000!
          </p>
        </div>
      </div>
    </div>
  );
};
