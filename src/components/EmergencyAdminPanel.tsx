import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AdminAuditLog, SecurityState, WalletTopUpRequest, WithdrawalRequest } from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';

interface EmergencyAdminPanelProps {
  open: boolean;
  onClose: () => void;
  onStatusChanged: () => void;
}

interface EmergencyDashboardPayload {
  securityState: SecurityState;
  stats: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    totalBalance: number;
    pendingWithdrawals: number;
    pendingTopUps: number;
  };
  primaryAdminUsingEnv: boolean;
  primaryAdminConfigured: boolean;
  recentWithdrawals: WithdrawalRequest[];
  recentTopUps: WalletTopUpRequest[];
  auditLogs: AdminAuditLog[];
}

export const EmergencyAdminPanel: React.FC<EmergencyAdminPanelProps> = ({
  open,
  onClose,
  onStatusChanged,
}) => {
  const [token, setToken] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [usingEnv, setUsingEnv] = useState(false);

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [data, setData] = useState<EmergencyDashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'danger' } | null>(null);

  const [confirmPanicOpen, setConfirmPanicOpen] = useState(false);
  const [lockReasonInput, setLockReasonInput] = useState('');

  const [newPrimaryPass, setNewPrimaryPass] = useState('');
  const [confirmPrimaryPass, setConfirmPrimaryPass] = useState('');
  const [unlockAfterReset, setUnlockAfterReset] = useState(true);

  const flash = useCallback((text: string, tone: 'ok' | 'danger' = 'ok') => {
    setFeedback({ text, tone });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const checkStatus = useCallback(async () => {
    setStatusLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/emergency/status');
      if (!res.ok) throw new Error('status');
      const json = await res.json();
      setNeedsSetup(Boolean(json.needsSetup));
      setUsingEnv(Boolean(json.usingEnv));
    } catch {
      setAuthError('Gagal memeriksa status Admin Darurat.');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(async (activeToken: string) => {
    setLoadingDash(true);
    try {
      const res = await fetch('/api/emergency/dashboard', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        setToken(null);
        setData(null);
        setAuthError('Sesi Admin Darurat berakhir. Silakan masuk kembali.');
        return;
      }
      if (!res.ok) throw new Error('dash');
      const json = (await res.json()) as EmergencyDashboardPayload;
      setData(json);
      setLockReasonInput(json.securityState.lockReason || '');
    } catch {
      flash('Gagal memuat status keamanan sistem.', 'danger');
    } finally {
      setLoadingDash(false);
    }
  }, [flash]);

  useEffect(() => {
    if (!open) return;
    setAuthError(null);
    setConfirmPanicOpen(false);
    if (!token) {
      checkStatus();
    } else {
      loadDashboard(token);
    }
  }, [open, token, checkStatus, loadDashboard]);

  if (!open) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (needsSetup) {
      if (passwordInput.trim().length < 8) {
        setAuthError('Kata sandi Admin Darurat minimal 8 karakter.');
        return;
      }
      if (passwordInput !== confirmInput) {
        setAuthError('Konfirmasi kata sandi tidak cocok.');
        return;
      }
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch(needsSetup ? '/api/emergency/setup' : '/api/emergency/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Gagal masuk ke panel Admin Darurat.');
        return;
      }
      setPasswordInput('');
      setConfirmInput('');
      setToken(json.token);
      setNeedsSetup(false);
    } catch {
      setAuthError('Gagal menghubungi server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handlePanicLockdown = async () => {
    if (!token) return;
    setBusyAction('panic');
    try {
      const res = await fetch('/api/emergency/lockdown', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: lockReasonInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        flash(json.error || 'Gagal mengaktifkan penguncian darurat.', 'danger');
        return;
      }
      setData((prev) =>
        prev ? { ...prev, securityState: json.securityState, auditLogs: json.auditLogs } : prev
      );
      setConfirmPanicOpen(false);
      onStatusChanged();
      flash('DARURAT AKTIF: Semua akses, transaksi, Admin Utama & user langsung dihentikan!', 'danger');
    } catch {
      flash('Gagal menghubungi server.', 'danger');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRestoreAll = async () => {
    if (!token) return;
    setBusyAction('restore');
    try {
      const res = await fetch('/api/emergency/restore', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        flash(json.error || 'Gagal memulihkan sistem.', 'danger');
        return;
      }
      setData((prev) =>
        prev ? { ...prev, securityState: json.securityState, auditLogs: json.auditLogs } : prev
      );
      setLockReasonInput('');
      onStatusChanged();
      flash('Sistem berhasil dipulihkan! Semua fitur kembali normal.', 'ok');
    } catch {
      flash('Gagal menghubungi server.', 'danger');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggle = async (payload: Record<string, unknown>, label: string, key: string) => {
    if (!token) return;
    setBusyAction(key);
    try {
      const res = await fetch('/api/emergency/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        flash(json.error || 'Gagal memperbarui status keamanan.', 'danger');
        return;
      }
      setData((prev) =>
        prev ? { ...prev, securityState: json.securityState, auditLogs: json.auditLogs } : prev
      );
      onStatusChanged();
      flash(label, 'ok');
    } catch {
      flash('Gagal menghubungi server.', 'danger');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetPrimaryAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (newPrimaryPass.trim().length < 6) {
      flash('Kata sandi Admin Utama baru minimal 6 karakter.', 'danger');
      return;
    }
    if (newPrimaryPass !== confirmPrimaryPass) {
      flash('Konfirmasi kata sandi Admin Utama baru tidak cocok.', 'danger');
      return;
    }
    setBusyAction('reset-admin');
    try {
      const res = await fetch('/api/emergency/reset-primary-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          newPassword: newPrimaryPass,
          unlockPrimaryAdmin: unlockAfterReset,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        flash(json.error || 'Gagal mereset kata sandi Admin Utama.', 'danger');
        return;
      }
      setData((prev) =>
        prev ? { ...prev, securityState: json.securityState, auditLogs: json.auditLogs } : prev
      );
      setNewPrimaryPass('');
      setConfirmPrimaryPass('');
      onStatusChanged();
      flash(
        'Kata sandi Admin Utama berhasil diganti & semua sesi admin lama langsung diputus!',
        'ok'
      );
    } catch {
      flash('Gagal menghubungi server.', 'danger');
    } finally {
      setBusyAction(null);
    }
  };

  // Gate: Setup / Login Screen
  if (!token) {
    return (
      <div className="fixed inset-0 z-[70] bg-[#07080B]/95 backdrop-blur-md text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#111218] border border-rose-500/35 p-6 sm:p-7 space-y-5 shadow-[0_0_50px_rgba(244,63,94,0.18)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-display font-bold text-lg text-white leading-tight">
                  {needsSetup ? 'Aktifkan Admin Darurat' : 'Panel Admin Darurat'}
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Admin ke-2 independen untuk menghentikan sistem saat darurat
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel darurat"
              className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl bg-amber-400/10 border border-amber-400/25 px-3.5 py-2.5 text-[11px] text-amber-200 leading-relaxed">
            Gunakan kata sandi yang <strong>berbeda</strong> dari Admin Utama. Akun Admin Utama tidak
            dapat menghapus, mengubah, atau mematikan akses Admin Darurat ini.
          </div>

          {statusLoading ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Memeriksa status keamanan...
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authError && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{authError}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  {needsSetup
                    ? 'Kata Sandi Admin Darurat Baru (min. 8 karakter)'
                    : 'Kata Sandi Admin Darurat'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={needsSetup ? 8 : 1}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Masukkan kata sandi darurat"
                    autoFocus
                    className="w-full h-11 pl-10 pr-10 rounded-xl bg-black/50 border border-white/15 focus:border-rose-400 focus:outline-none text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={showPass ? 'Sembunyikan sandi' : 'Lihat sandi'}
                    className="absolute right-3 top-3 text-slate-400 hover:text-white p-0.5"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {needsSetup && (
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    Ulangi Kata Sandi Admin Darurat
                  </label>
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    placeholder="Konfirmasi kata sandi darurat"
                    className="w-full h-11 px-3.5 rounded-xl bg-black/50 border border-white/15 focus:border-rose-400 focus:outline-none text-sm text-white"
                  />
                </div>
              )}

              {usingEnv && !needsSetup && (
                <p className="text-[11px] text-slate-400">
                  Kata sandi Admin Darurat dikunci melalui pengaturan server.
                </p>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 px-4 rounded-xl border border-white/15 text-slate-300 hover:bg-white/5 text-xs font-semibold"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="flex-1 h-11 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold transition-colors"
                >
                  {authSubmitting
                    ? 'Memverifikasi...'
                    : needsSetup
                    ? 'Aktifkan & Masuk'
                    : 'Masuk Panel Darurat'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  const sec = data?.securityState;
  const anyFreezeActive = Boolean(
    sec && (sec.globalFreeze || sec.primaryAdminLocked || sec.usersLocked || sec.transactionsFrozen)
  );

  return (
    <div className="fixed inset-0 z-[70] bg-[#060709] text-white flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 h-16 border-b border-rose-500/25 bg-[#0E0F14] px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-rose-600/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display font-bold text-sm sm:text-base text-white truncate">
                Pusat Kontrol Admin Darurat
              </h1>
              <span
                className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  anyFreezeActive
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                    : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                }`}
              >
                {anyFreezeActive ? 'MODE DARURAT' : 'SISTEM AMAN'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">
              Admin ke-2 untuk penghentian cepat &amp; pemulihan akun
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => loadDashboard(token)}
            disabled={loadingDash}
            className="h-9 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingDash ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Muat Ulang</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setToken(null);
              setData(null);
            }}
            className="h-9 px-3 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/35 text-xs font-medium text-slate-200 hover:text-rose-200 flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel darurat"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Body */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-5">
          {feedback && (
            <div
              className={`rounded-xl px-4 py-3 text-xs font-semibold flex items-center gap-2.5 border ${
                feedback.tone === 'danger'
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              }`}
            >
              {feedback.tone === 'danger' ? (
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Status Hero + 1-Click Panic / Restore */}
          <section
            className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
              anyFreezeActive
                ? 'bg-gradient-to-br from-rose-950/70 via-[#150E11] to-[#0E0F14] border-rose-500/50'
                : 'bg-gradient-to-br from-emerald-950/40 via-[#101218] to-[#0E0F14] border-emerald-500/30'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  {anyFreezeActive ? (
                    <Ban className="w-5 h-5 text-rose-400 shrink-0" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  )}
                  <h2 className="font-display font-bold text-lg sm:text-xl text-white">
                    {anyFreezeActive
                      ? 'Sistem Sedang Dalam Penguncian Darurat'
                      : 'Semua Sistem Berjalan Normal'}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {anyFreezeActive
                    ? `Diaktifkan${sec?.lockedBy ? ` oleh ${sec.lockedBy}` : ''}${
                        sec?.lockedAt
                          ? ` pada ${new Date(sec.lockedAt).toLocaleString('id-ID')}`
                          : ''
                      }. Gunakan tombol Pulihkan jika kondisi sudah aman dan kata sandi Admin Utama telah diganti.`
                    : 'Jika akun Admin Utama dicurigai diretas atau terjadi transaksi mencurigakan, tekan tombol darurat di samping untuk langsung membekukan semuanya dalam 1 klik.'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                {anyFreezeActive && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleRestoreAll}
                    className="h-12 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
                  >
                    <Unlock className="w-4 h-4" />
                    {busyAction === 'restore' ? 'Memulihkan...' : 'Pulihkan Semua'}
                  </button>
                )}

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => setConfirmPanicOpen(true)}
                  className="h-12 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(244,63,94,0.35)] transition-colors"
                >
                  <ShieldAlert className="w-4 h-4" />
                  BEKUKAN SEMUA (1-KLIK)
                </button>
              </div>
            </div>

            {confirmPanicOpen && (
              <div className="mt-5 rounded-xl bg-black/60 border border-rose-500/50 p-4 space-y-3">
                <p className="text-xs sm:text-sm font-bold text-rose-300">
                  Konfirmasi Penghentian Darurat Penuh
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Tindakan ini akan langsung: (1) mengunci Admin Utama &amp; memutus semua sesinya,
                  (2) mengunci login &amp; aktivitas semua user, (3) membekukan seluruh transaksi,
                  top up, penarikan &amp; penukaran, serta (4) menampilkan layar penghentian darurat
                  pada aplikasi.
                </p>
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Pesan untuk Pengguna (opsional)
                  </label>
                  <input
                    type="text"
                    value={lockReasonInput}
                    onChange={(e) => setLockReasonInput(e.target.value)}
                    placeholder="Contoh: Sistem dihentikan sementara untuk pemeriksaan keamanan."
                    className="w-full h-10 px-3 rounded-lg bg-[#121319] border border-white/15 text-xs text-white focus:border-rose-400 focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmPanicOpen(false)}
                    className="h-9 px-4 rounded-lg border border-white/15 text-xs font-semibold text-slate-300 hover:bg-white/5"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={busyAction === 'panic'}
                    onClick={handlePanicLockdown}
                    className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
                  >
                    {busyAction === 'panic'
                      ? 'Menghentikan...'
                      : 'Ya, Bekukan & Hentikan Sekarang'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Summary KPIs */}
          {data && (
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#111218] border border-white/10 p-4">
                <div className="flex items-center justify-between text-slate-400 mb-1.5">
                  <span className="text-[11px] font-medium">Total Pengguna</span>
                  <Users className="w-4 h-4 text-sky-400" />
                </div>
                <p className="font-display font-bold text-xl text-white">
                  {data.stats.totalUsers}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {data.stats.activeUsers} aktif • {data.stats.suspendedUsers} nonaktif
                </p>
              </div>

              <div className="rounded-xl bg-[#111218] border border-white/10 p-4">
                <div className="flex items-center justify-between text-slate-400 mb-1.5">
                  <span className="text-[11px] font-medium">Total Saldo User</span>
                  <Wallet className="w-4 h-4 text-amber-400" />
                </div>
                <p className="font-display font-bold text-lg sm:text-xl text-white truncate">
                  {formatRupiah(data.stats.totalBalance)}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">Dilindungi kunci transaksi</p>
              </div>

              <div className="rounded-xl bg-[#111218] border border-white/10 p-4">
                <div className="flex items-center justify-between text-slate-400 mb-1.5">
                  <span className="text-[11px] font-medium">Penarikan Pending</span>
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                </div>
                <p className="font-display font-bold text-xl text-white">
                  {data.stats.pendingWithdrawals}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">Menunggu konfirmasi</p>
              </div>

              <div className="rounded-xl bg-[#111218] border border-white/10 p-4">
                <div className="flex items-center justify-between text-slate-400 mb-1.5">
                  <span className="text-[11px] font-medium">Top Up Pending</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="font-display font-bold text-xl text-white">
                  {data.stats.pendingTopUps}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">QRIS menunggu verifikasi</p>
              </div>
            </section>
          )}

          {/* Granular Emergency Switches */}
          {sec && (
            <section className="rounded-2xl bg-[#111218] border border-white/10 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-sm sm:text-base text-white">
                  Kontrol Penguncian Per Bagian
                </h3>
                <span className="text-[11px] text-slate-400">Berlaku langsung tanpa restart</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  {
                    key: 'primaryAdminLocked',
                    title: 'Kunci Akun Admin Utama',
                    desc: 'Hentikan akses & putus semua sesi Admin Utama jika diretas.',
                    active: sec.primaryAdminLocked,
                    onClick: () =>
                      handleToggle(
                        { primaryAdminLocked: !sec.primaryAdminLocked },
                        !sec.primaryAdminLocked
                          ? 'Akun Admin Utama dikunci & seluruh sesinya dicabut.'
                          : 'Kunci Admin Utama dibuka.',
                        'primaryAdminLocked'
                      ),
                  },
                  {
                    key: 'usersLocked',
                    title: 'Kunci Login & Aktivitas User',
                    desc: 'Cegah user login, daftar, atau mengirim perubahan data.',
                    active: sec.usersLocked,
                    onClick: () =>
                      handleToggle(
                        { usersLocked: !sec.usersLocked },
                        !sec.usersLocked
                          ? 'Semua login & aktivitas user dikunci.'
                          : 'Akses user dibuka kembali.',
                        'usersLocked'
                      ),
                  },
                  {
                    key: 'transactionsFrozen',
                    title: 'Bekukan Transaksi & Dompet',
                    desc: 'Hentikan top up, tarik saldo, transfer, checkout & tukar koin.',
                    active: sec.transactionsFrozen,
                    onClick: () =>
                      handleToggle(
                        { transactionsFrozen: !sec.transactionsFrozen },
                        !sec.transactionsFrozen
                          ? 'Seluruh transaksi & dompet dibekukan.'
                          : 'Transaksi & dompet dibuka kembali.',
                        'transactionsFrozen'
                      ),
                  },
                  {
                    key: 'globalFreeze',
                    title: 'Bekukan Sistem Total',
                    desc: 'Tampilkan layar penghentian darurat ke seluruh pengunjung.',
                    active: sec.globalFreeze,
                    onClick: () =>
                      handleToggle(
                        { globalFreeze: !sec.globalFreeze },
                        !sec.globalFreeze
                          ? 'Layar penghentian darurat diaktifkan.'
                          : 'Layar penghentian darurat dinonaktifkan.',
                        'globalFreeze'
                      ),
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
                      item.active
                        ? 'bg-rose-500/10 border-rose-500/40'
                        : 'bg-black/30 border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                        {item.active ? (
                          <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{item.title}</span>
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={item.onClick}
                      className={`h-9 px-3.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                        item.active
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          : 'bg-rose-600 hover:bg-rose-500 text-white'
                      }`}
                    >
                      {busyAction === item.key ? '...' : item.active ? 'Buka' : 'Kunci'}
                    </button>
                  </div>
                ))}
              </div>

              {/* Custom Lock Message */}
              <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={lockReasonInput}
                  onChange={(e) => setLockReasonInput(e.target.value)}
                  placeholder="Pesan darurat yang ditampilkan kepada pengguna saat terkunci..."
                  className="flex-1 h-10 px-3.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    handleToggle(
                      { lockReason: lockReasonInput },
                      'Pesan darurat berhasil diperbarui.',
                      'reason'
                    )
                  }
                  className="h-10 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold whitespace-nowrap"
                >
                  Simpan Pesan
                </button>
              </div>

              {/* Force Logout Actions */}
              <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    handleToggle(
                      { revokeAdminSessions: true },
                      'Semua sesi Admin Utama langsung diputus paksa.',
                      'revokeAdmin'
                    )
                  }
                  className="h-9 px-3.5 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/15 hover:border-rose-500/40 text-xs font-semibold text-slate-200 hover:text-rose-200"
                >
                  Putus Semua Sesi Admin Utama
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    handleToggle(
                      { revokeUserSessions: true },
                      'Semua sesi pengguna langsung diputus paksa.',
                      'revokeUsers'
                    )
                  }
                  className="h-9 px-3.5 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/15 hover:border-rose-500/40 text-xs font-semibold text-slate-200 hover:text-rose-200"
                >
                  Putus Semua Sesi User
                </button>
              </div>
            </section>
          )}

          {/* Bottom Split: Reset Primary Admin + Security Audit Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {/* Reclaim / Reset Primary Admin Password */}
            <section className="rounded-2xl bg-[#111218] border border-white/10 p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <h3 className="font-display font-bold text-sm text-white">
                    Ambil Alih &amp; Reset Sandi Admin Utama
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Ganti kata sandi Admin Utama agar pelaku peretasan tidak bisa masuk lagi
                  </p>
                </div>
              </div>

              {data?.primaryAdminUsingEnv ? (
                <div className="rounded-xl bg-amber-400/10 border border-amber-400/30 p-3.5 text-xs text-amber-200 leading-relaxed">
                  Kata sandi Admin Utama saat ini dikunci dari pengaturan server (Secrets). Ubah
                  nilai tersebut di pengaturan hosting untuk mengganti sandi Admin Utama.
                </div>
              ) : (
                <form onSubmit={handleResetPrimaryAdmin} className="space-y-3">
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPrimaryPass}
                    onChange={(e) => setNewPrimaryPass(e.target.value)}
                    placeholder="Kata sandi Admin Utama baru (min. 6 karakter)"
                    className="w-full h-10 px-3.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPrimaryPass}
                    onChange={(e) => setConfirmPrimaryPass(e.target.value)}
                    placeholder="Ulangi kata sandi Admin Utama baru"
                    className="w-full h-10 px-3.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unlockAfterReset}
                      onChange={(e) => setUnlockAfterReset(e.target.checked)}
                      className="rounded border-white/25 accent-amber-400"
                    />
                    <span>Sekaligus buka kunci akun Admin Utama setelah diganti</span>
                  </label>
                  <button
                    type="submit"
                    disabled={busyAction !== null}
                    className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors"
                  >
                    {busyAction === 'reset-admin'
                      ? 'Menyimpan...'
                      : 'Reset Sandi & Putus Sesi Admin Lama'}
                  </button>
                </form>
              )}
            </section>

            {/* Security Audit Logs */}
            <section className="rounded-2xl bg-[#111218] border border-white/10 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-rose-400" />
                <h3 className="font-display font-bold text-sm text-white">
                  Log Keamanan &amp; Aktivitas Darurat
                </h3>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-white/10 pr-1">
                {!data || data.auditLogs.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    Belum ada catatan aktivitas keamanan.
                  </p>
                ) : (
                  data.auditLogs.map((log) => (
                    <div key={log.id} className="py-2.5 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-white truncate">{log.action}</p>
                        <span className="text-[10px] text-slate-500 whitespace-nowrap shrink-0">
                          {new Date(log.createdAt).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{log.detail}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};
