import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileArchive,
  Globe,
  HelpCircle,
  KeyRound,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  Phone,
  Plus,
  Send,
  Server,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { AuthUser, OrderRecord, ProductItem, SavedDestination, UserPreferences } from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';

export type SettingsTab = 'profil' | 'keamanan' | 'rekening' | 'preferensi' | 'pesanan';

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsTab;
  onClose: () => void;
  currentUser: AuthUser | null;
  authToken: string | null;
  walletPinSet: boolean;
  walletPinEnabled: boolean;
  savedDestinations: SavedDestination[];
  preferences: UserPreferences;
  orders: OrderRecord[];
  products: ProductItem[];
  onDownloadOrderFile: (productId: string, fileName?: string, downloadToken?: string) => void;
  onDownloadDeliveredFile?: (orderId: string, fileId: string, fileName: string) => void;
  onUpdateOrderNote?: (
    orderId: string,
    requestedDomain: string,
    customerNote: string
  ) => Promise<boolean>;
  onMarkOrderRead?: (orderId: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onLogout: () => void;
  onUserUpdated: (user: AuthUser) => void;
  onSaveDestinations: (list: SavedDestination[]) => void;
  onSavePreferences: (prefs: UserPreferences) => void;
  onGuestUpdatePin: (newPin: string | null, enabled: boolean) => void;
  onToast: (msg: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  initialTab = 'profil',
  onClose,
  currentUser,
  authToken,
  walletPinSet,
  walletPinEnabled,
  savedDestinations,
  preferences,
  orders,
  products,
  onDownloadOrderFile,
  onDownloadDeliveredFile,
  onUpdateOrderNote,
  onMarkOrderRead,
  onOpenAuth,
  onLogout,
  onUserUpdated,
  onSaveDestinations,
  onSavePreferences,
  onGuestUpdatePin,
  onToast,
}) => {
  const [tab, setTab] = useState<SettingsTab>(initialTab);

  // Profile form state
  const [nameInput, setNameInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // PIN form state
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  // Bank/E-Wallet Destination form
  const [destProvider, setDestProvider] = useState('DANA');
  const [destNumber, setDestNumber] = useState('');
  const [destHolder, setDestHolder] = useState('');

  // FAQ state
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Order domain/note inline editor
  const [noteOrderId, setNoteOrderId] = useState<string | null>(null);
  const [noteDomain, setNoteDomain] = useState('');
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setErrorMsg(null);
      setNameInput(currentUser?.name || '');
      setBioInput(currentUser?.bio || 'Member & Kreator NEXIO');
      setDestHolder(currentUser?.name || '');
      setCurrentPassword('');
      setNewPassword('');
      setCurrentPin('');
      setNewPin('');
    }
  }, [open, initialTab, currentUser]);

  if (!open) return null;

  const tabs: { id: SettingsTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'profil', label: 'Profil', Icon: User },
    { id: 'keamanan', label: 'Keamanan', Icon: ShieldCheck },
    { id: 'rekening', label: 'Rekening', Icon: CreditCard },
    { id: 'preferensi', label: 'Preferensi', Icon: Sliders },
    { id: 'pesanan', label: 'Pesanan', Icon: Package },
  ];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !currentUser) return;
    setErrorMsg(null);
    setSavingProfile(true);
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ name: nameInput.trim(), bio: bioInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal menyimpan profil.');
        return;
      }
      if (data.user) onUserUpdated(data.user);
      onToast('Profil akun berhasil diperbarui.');
    } catch {
      setErrorMsg('Koneksi gagal saat memperbarui profil.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setErrorMsg(null);
    setSavingPassword(true);
    try {
      const res = await fetch('/api/account/password', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal mengganti kata sandi.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      onToast('Kata sandi berhasil diperbarui!');
    } catch {
      setErrorMsg('Koneksi gagal saat memperbarui kata sandi.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!/^\d{6}$/.test(newPin)) {
      setErrorMsg('PIN transaksi wajib terdiri dari 6 angka.');
      return;
    }

    if (!authToken) {
      onGuestUpdatePin(newPin, true);
      setCurrentPin('');
      setNewPin('');
      onToast('PIN Transaksi 6 digit aktif!');
      return;
    }

    setSavingPin(true);
    try {
      const res = await fetch('/api/account/pin', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          currentPin: walletPinSet ? currentPin : undefined,
          newPin,
          enabled: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal menyimpan PIN.');
        return;
      }
      if (data.user) onUserUpdated(data.user);
      setCurrentPin('');
      setNewPin('');
      onToast('PIN Transaksi 6 digit berhasil disimpan & diaktifkan.');
    } catch {
      setErrorMsg('Koneksi gagal saat menyimpan PIN.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleTogglePinEnabled = async () => {
    if (!walletPinSet) {
      setErrorMsg('Silakan buat PIN 6 digit terlebih dahulu.');
      return;
    }
    const nextEnabled = !walletPinEnabled;
    if (!authToken) {
      onGuestUpdatePin(null, nextEnabled);
      onToast(nextEnabled ? 'PIN Transaksi diaktifkan.' : 'PIN Transaksi dinonaktifkan.');
      return;
    }
    setSavingPin(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/account/pin', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal mengubah status PIN.');
        return;
      }
      if (data.user) onUserUpdated(data.user);
      onToast(nextEnabled ? 'PIN Transaksi diaktifkan.' : 'PIN Transaksi dinonaktifkan sementara.');
    } catch {
      setErrorMsg('Koneksi gagal.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleAddDestination = (e: React.FormEvent) => {
    e.preventDefault();
    if (!destNumber.trim() || !destHolder.trim()) return;
    const nextItem: SavedDestination = {
      id: `dest-${Date.now()}`,
      provider: destProvider,
      accountNumber: destNumber.trim(),
      holderName: destHolder.trim(),
    };
    onSaveDestinations([nextItem, ...savedDestinations]);
    setDestNumber('');
    onToast(`Rekening ${destProvider} berhasil disimpan.`);
  };

  const handleDeleteDestination = (id: string) => {
    onSaveDestinations(savedDestinations.filter((d) => d.id !== id));
    onToast('Rekening tujuan dihapus.');
  };

  const togglePref = (key: keyof UserPreferences) => {
    onSavePreferences({ ...preferences, [key]: !preferences[key] });
  };

  const faqs = [
    {
      q: 'Berapa lama pencairan saldo ke DANA / Bank?',
      a: 'Penarikan saldo diproses instan hingga maksimal 1x24 jam ke rekening atau e-wallet terdaftar.',
    },
    {
      q: 'Bagaimana cara mendapatkan bonus referal?',
      a: 'Bagikan Kode Referal dari tab Profil atau Reward kepada teman yang mendaftar pakai Nomor HP.',
    },
    {
      q: 'Kapan penghasilan proyek Kerja cair?',
      a: 'Dana proyek masuk ke Dompet NEXIO segera setelah proyek diselesaikan di tab Proyek Saya.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-[#111216] text-white border border-amber-400/30 w-full max-w-lg rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base">Pengaturan Akun NEXIO</h2>
              <p className="text-[11px] text-slate-400">
                {currentUser ? `${currentUser.name} · ${currentUser.phone}` : 'Mode Tamu'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 5-Tab Bar (Fits cleanly on 360px phone without horizontal scroll!) */}
        <div className="px-3 pt-2.5 pb-2 border-b border-white/10 grid grid-cols-5 gap-1 shrink-0 bg-[#0B0C0E]">
          {tabs.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setErrorMsg(null);
                }}
                className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors ${
                  active
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="truncate max-w-full">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
              {errorMsg}
            </div>
          )}

          {/* TAB 1: PROFIL */}
          {tab === 'profil' && (
            <div className="space-y-4">
              {currentUser ? (
                <form onSubmit={handleSaveProfile} className="space-y-3">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-amber-400 text-slate-950 font-extrabold text-base flex items-center justify-center shrink-0">
                      {currentUser.name.trim().charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 text-xs">
                      <p className="font-bold text-white truncate">{currentUser.name}</p>
                      <p className="text-slate-400 flex items-center gap-1 tabular-nums">
                        <Phone className="w-3 h-3" />
                        {currentUser.phone}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-black/50 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Bio / Keahlian Singkat
                    </label>
                    <textarea
                      rows={2}
                      maxLength={140}
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                      placeholder="Contoh: Web Developer & Kreator Shorts"
                      className="w-full p-3 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
                  >
                    {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
                  </button>
                </form>
              ) : (
                <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center space-y-3">
                  <p className="text-sm font-bold text-white">Masuk untuk Mengelola Profil</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Daftar atau masuk memakai Nomor HP agar profil, bio, PIN, dan saldo dompet tersimpan permanen.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth('login');
                      }}
                      className="h-10 rounded-xl border border-white/20 text-xs font-semibold hover:bg-white/10"
                    >
                      Masuk
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth('register');
                      }}
                      className="h-10 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold"
                    >
                      Daftar Baru
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: KEAMANAN & PIN */}
          {tab === 'keamanan' && (
            <div className="space-y-4">
              {/* 6-Digit Wallet PIN Box */}
              <div className="rounded-xl bg-white/5 border border-amber-400/25 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                      PIN Transaksi Dompet (6 Digit)
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Wajib dimasukkan saat Tarik Saldo atau Kirim Uang.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingPin || !walletPinSet}
                    onClick={handleTogglePinEnabled}
                    className={`px-3 h-8 rounded-lg text-[11px] font-bold shrink-0 ${
                      walletPinEnabled && walletPinSet
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-white/10 text-slate-300 border border-white/15'
                    }`}
                  >
                    {walletPinEnabled && walletPinSet ? 'Aktif ✓' : walletPinSet ? 'Nonaktif' : 'Belum Ada'}
                  </button>
                </div>

                <form onSubmit={handleSavePin} className="space-y-2.5">
                  {walletPinSet && currentUser && (
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={currentPin}
                      onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="PIN lama (6 angka)"
                      className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                    />
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder={walletPinSet ? 'PIN baru 6 angka' : 'Buat PIN 6 angka'}
                      className="flex-1 h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white font-mono tracking-widest"
                    />
                    <button
                      type="submit"
                      disabled={savingPin || newPin.length !== 6}
                      className="h-9 px-3.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs shrink-0"
                    >
                      {walletPinSet ? 'Ubah PIN' : 'Pasang PIN'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Change Login Password Box */}
              {currentUser && (
                <form
                  onSubmit={handleSavePassword}
                  className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2.5"
                >
                  <p className="text-xs font-bold text-white flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    Ubah Kata Sandi Masuk
                  </p>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Kata sandi saat ini"
                    className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Kata sandi baru (minimal 6 karakter)"
                    className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="w-full h-9 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold text-xs"
                  >
                    {savingPassword ? 'Menyimpan...' : 'Perbarui Kata Sandi'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB 3: REKENING PENARIKAN */}
          {tab === 'rekening' && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddDestination}
                className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2.5"
              >
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  Tambah Rekening / E-Wallet Penarikan
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={destProvider}
                    onChange={(e) => setDestProvider(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-[#0B0C0E] border border-white/15 text-xs text-white"
                  >
                    <option value="DANA">DANA E-Wallet</option>
                    <option value="GoPay">GoPay</option>
                    <option value="OVO">OVO</option>
                    <option value="Bank BCA">Bank BCA</option>
                    <option value="Bank BRI">Bank BRI</option>
                    <option value="Bank Mandiri">Bank Mandiri</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={destNumber}
                    onChange={(e) => setDestNumber(e.target.value)}
                    placeholder="Nomor HP / No. Rekening"
                    className="h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={destHolder}
                  onChange={(e) => setDestHolder(e.target.value)}
                  placeholder="Nama Pemilik Rekening"
                  className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                />
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
                >
                  Simpan Rekening Tujuan
                </button>
              </form>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-300">Rekening Tersimpan</p>
                {savedDestinations.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    Belum ada rekening tersimpan.
                  </p>
                ) : (
                  savedDestinations.map((dest) => (
                    <div
                      key={dest.id}
                      className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white">
                          {dest.provider} · {dest.accountNumber}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">a.n. {dest.holderName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDestination(dest.id)}
                        aria-label={`Hapus ${dest.provider}`}
                        className="w-8 h-8 rounded-lg hover:bg-red-500/20 text-red-400 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: PREFERENSI */}
          {tab === 'preferensi' && (
            <div className="space-y-2.5">
              {[
                {
                  key: 'notifPromo' as const,
                  title: 'Notifikasi Promo & Flash Sale',
                  desc: 'Dapatkan info diskon dan voucher terbaru.',
                  Icon: Bell,
                },
                {
                  key: 'notifWallet' as const,
                  title: 'Notifikasi Transaksi Dompet',
                  desc: 'Info instan saat saldo masuk atau penarikan selesai.',
                  Icon: CreditCard,
                },
                {
                  key: 'notifKerja' as const,
                  title: 'Peluang Proyek Kerja Baru',
                  desc: 'Pemberitahuan saat ada proyek freelance sesuai keahlian.',
                  Icon: CheckCircle2,
                },
                {
                  key: 'autoPlayShorts' as const,
                  title: 'Putar Otomatis NEXIO Shorts',
                  desc: 'Video Shorts langsung berputar saat digeser.',
                  Icon: Sliders,
                },
                {
                  key: 'dataSaver' as const,
                  title: 'Mode Hemat Kuota',
                  desc: 'Optimalkan kualitas visual saat menggunakan data seluler.',
                  Icon: Phone,
                },
              ].map(({ key, title, desc, Icon }) => {
                const enabled = preferences[key];
                return (
                  <div
                    key={key}
                    className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white">{title}</p>
                        <p className="text-[11px] text-slate-400 leading-snug">{desc}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => togglePref(key)}
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                        enabled ? 'bg-amber-400' : 'bg-white/20'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-slate-950 transition-transform ${
                          enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 5: PESANAN & BANTUAN */}
          {tab === 'pesanan' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" />
                  Riwayat Pesanan Saya ({orders.length})
                </p>
                {orders.length === 0 ? (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center text-xs text-slate-400">
                    Belum ada pesanan produk digital. Belanja di Home untuk melihat riwayat di sini!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.map((ord) => {
                      const delivered = ord.deliveredFiles ?? [];
                      const legacyDownloadable =
                        delivered.length > 0
                          ? []
                          : ord.items?.filter((i) => i.fileName) ??
                            (ord.productIds ?? [])
                              .map((pid) => products.find((p) => p.id === pid))
                              .filter((p): p is ProductItem => Boolean(p && p.deliverableFile))
                              .map((p) => ({
                                productId: p.id,
                                title: p.title,
                                fileName: p.deliverableFile?.fileName,
                                downloadToken: undefined,
                              }));
                      const statusStyle =
                        ord.status === 'Selesai'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : ord.status === 'Diproses'
                          ? 'bg-amber-400/20 text-amber-300'
                          : ord.status === 'Menunggu Verifikasi'
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'bg-rose-500/20 text-rose-300';
                      const safeDomain =
                        ord.hostingInfo?.domainUrl && /^https?:\/\//i.test(ord.hostingInfo.domainUrl)
                          ? ord.hostingInfo.domainUrl
                          : null;
                      const safePanel =
                        ord.hostingInfo?.panelUrl && /^https?:\/\//i.test(ord.hostingInfo.panelUrl)
                          ? ord.hostingInfo.panelUrl
                          : null;
                      const isEditingNote = noteOrderId === ord.id;
                      const copyValue = (label: string, val: string) => {
                        navigator.clipboard?.writeText(val).catch(() => {});
                        onToast(`${label} disalin.`);
                      };

                      return (
                        <div
                          key={ord.id}
                          className={`p-3.5 rounded-xl bg-black/45 border space-y-2.5 ${
                            ord.hasUnreadDelivery
                              ? 'border-amber-400/60 shadow-[0_0_20px_rgba(251,191,36,0.12)]'
                              : 'border-white/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                {ord.hasUnreadDelivery && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-extrabold uppercase">
                                    Baru
                                  </span>
                                )}
                                {ord.isWebHosting && (
                                  <span className="px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 text-[9px] font-bold">
                                    Web / Hosting
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-bold text-white truncate">
                                {ord.productTitle}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {ord.method} · {ord.timestamp}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-xs font-extrabold text-amber-400 tabular-nums">
                                {ord.amount > 0 ? formatRupiah(ord.amount) : 'Kiriman Admin'}
                              </p>
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${statusStyle}`}
                              >
                                {ord.status}
                                {ord.refunded ? ' (Refund)' : ''}
                              </span>
                            </div>
                          </div>

                          {/* Pesan Admin */}
                          {ord.adminMessage && (
                            <div className="p-2.5 rounded-lg bg-amber-400/10 border border-amber-400/25 text-[11px] text-amber-100 flex items-start gap-2">
                              <MessageSquare className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                              <div className="min-w-0 flex-1">
                                <p className="font-bold text-amber-300 text-[10px]">Pesan Admin</p>
                                <p className="leading-relaxed">{ord.adminMessage}</p>
                              </div>
                            </div>
                          )}

                          {/* Info Hosting & Akses Website */}
                          {ord.hostingInfo &&
                            (safeDomain ||
                              safePanel ||
                              ord.hostingInfo.username ||
                              ord.hostingInfo.serverIp ||
                              ord.hostingInfo.notes ||
                              ord.hostingInfo.hostingStatus === 'Aktif') && (
                              <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/25 space-y-1.5 text-[11px]">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-sky-300 inline-flex items-center gap-1.5">
                                    <Server className="w-3.5 h-3.5" />
                                    Info Hosting
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {ord.hostingInfo.sslActive && (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-bold">
                                        SSL Aktif
                                      </span>
                                    )}
                                    {ord.hostingInfo.hostingStatus && (
                                      <span className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200 text-[9px] font-bold">
                                        {ord.hostingInfo.hostingStatus}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                {safeDomain && (
                                  <a
                                    href={safeDomain}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between gap-2 text-amber-300 hover:underline"
                                  >
                                    <span className="inline-flex items-center gap-1 truncate">
                                      <Globe className="w-3 h-3 shrink-0" />
                                      <span className="truncate">{safeDomain}</span>
                                    </span>
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                  </a>
                                )}
                                {safePanel && (
                                  <a
                                    href={safePanel}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between gap-2 text-sky-200 hover:underline"
                                  >
                                    <span className="truncate">Panel: {safePanel}</span>
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                  </a>
                                )}
                                {ord.hostingInfo.username && (
                                  <div className="flex items-center justify-between gap-2 text-slate-200">
                                    <span className="truncate">
                                      User: <strong>{ord.hostingInfo.username}</strong>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => copyValue('Username', ord.hostingInfo!.username!)}
                                      className="text-slate-400 hover:text-white"
                                      aria-label="Salin username"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                                {ord.hostingInfo.serverIp && (
                                  <div className="flex items-center justify-between gap-2 text-slate-200">
                                    <span className="truncate">
                                      IP / NS: <strong>{ord.hostingInfo.serverIp}</strong>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => copyValue('IP / NS', ord.hostingInfo!.serverIp!)}
                                      className="text-slate-400 hover:text-white"
                                      aria-label="Salin IP"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                                {ord.hostingInfo.expiresAt && (
                                  <p className="text-[10px] text-slate-400">
                                    Masa aktif s/d: <strong className="text-slate-200">{ord.hostingInfo.expiresAt}</strong>
                                  </p>
                                )}
                                {ord.hostingInfo.notes && (
                                  <p className="text-[10px] text-slate-300 leading-relaxed pt-1 border-t border-white/10">
                                    {ord.hostingInfo.notes}
                                  </p>
                                )}
                              </div>
                            )}

                          {/* Admin-delivered files */}
                          {delivered.length > 0 && (
                            <div className="space-y-1.5 pt-2 border-t border-white/10">
                              <p className="text-[10px] font-bold text-emerald-300 flex items-center gap-1">
                                <FileArchive className="w-3 h-3" />
                                File Web dari Admin ({delivered.length})
                              </p>
                              {delivered.map((f) => (
                                <div
                                  key={`${ord.id}-${f.id}`}
                                  className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2 flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[11px] font-bold text-white truncate">
                                      {f.label || f.fileName}
                                    </p>
                                    <p className="text-[10px] text-emerald-300 truncate">
                                      {f.fileName}
                                    </p>
                                    {f.note && (
                                      <p className="text-[10px] text-slate-300 truncate">{f.note}</p>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (onDownloadDeliveredFile) {
                                        onDownloadDeliveredFile(ord.id, f.id, f.fileName);
                                      }
                                      if (ord.hasUnreadDelivery && onMarkOrderRead) {
                                        onMarkOrderRead(ord.id);
                                      }
                                    }}
                                    className="h-8 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                                  >
                                    <Download className="w-3 h-3" />
                                    Unduh
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Legacy product file downloads */}
                          {legacyDownloadable.length > 0 && (
                            <div className="space-y-1.5 pt-2 border-t border-white/10">
                              {legacyDownloadable.map((item) => (
                                <button
                                  key={`${ord.id}-${item.productId}`}
                                  type="button"
                                  onClick={() =>
                                    onDownloadOrderFile(
                                      item.productId,
                                      item.fileName,
                                      item.downloadToken
                                    )
                                  }
                                  className="w-full h-8 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold flex items-center justify-between gap-2"
                                >
                                  <span className="truncate">Download: {item.fileName}</span>
                                  <Download className="w-3.5 h-3.5 shrink-0" />
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Footer: mark read + kirim domain/catatan */}
                          {currentUser && (
                            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                              {onUpdateOrderNote && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingNote) {
                                      setNoteOrderId(null);
                                    } else {
                                      setNoteOrderId(ord.id);
                                      setNoteDomain(ord.requestedDomain || '');
                                      setNoteText(ord.customerNote || '');
                                    }
                                  }}
                                  className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1"
                                >
                                  <Send className="w-3 h-3" />
                                  {ord.requestedDomain || ord.customerNote
                                    ? 'Ubah Domain / Catatan'
                                    : 'Kirim Domain / Catatan ke Admin'}
                                </button>
                              )}
                              {ord.hasUnreadDelivery && onMarkOrderRead && (
                                <button
                                  type="button"
                                  onClick={() => onMarkOrderRead(ord.id)}
                                  className="text-[10px] font-semibold text-slate-400 hover:text-white"
                                >
                                  Tandai Dibaca
                                </button>
                              )}
                            </div>
                          )}

                          {/* Inline customer domain/note form */}
                          {isEditingNote && onUpdateOrderNote && (
                            <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/10 space-y-2">
                              <input
                                type="text"
                                value={noteDomain}
                                onChange={(e) => setNoteDomain(e.target.value)}
                                placeholder="Nama domain yang diinginkan (mis. tokosaya.com)"
                                className="w-full h-8 px-2.5 rounded-lg bg-black/50 border border-white/15 text-[11px] text-white"
                              />
                              <textarea
                                rows={2}
                                value={noteText}
                                onChange={(e) => setNoteText(e.target.value)}
                                placeholder="Catatan kebutuhan web / minta revisi ke admin..."
                                className="w-full p-2 rounded-lg bg-black/50 border border-white/15 text-[11px] text-white"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setNoteOrderId(null)}
                                  className="h-8 px-3 rounded-lg border border-white/15 text-[11px] text-slate-300"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  disabled={savingNote}
                                  onClick={async () => {
                                    setSavingNote(true);
                                    const ok = await onUpdateOrderNote(ord.id, noteDomain, noteText);
                                    setSavingNote(false);
                                    if (ok) setNoteOrderId(null);
                                  }}
                                  className="flex-1 h-8 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px]"
                                >
                                  {savingNote ? 'Mengirim...' : 'Kirim ke Admin'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
                  Pusat Bantuan NEXIO
                </p>
                {faqs.map((faq, idx) => (
                  <div
                    key={faq.q}
                    className="rounded-xl bg-white/5 border border-white/10 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                      className="w-full p-3 text-left flex items-center justify-between gap-2 text-xs font-semibold text-white"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-400 transition-transform shrink-0 ${
                          openFaq === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openFaq === idx && (
                      <p className="px-3 pb-3 text-[11px] text-slate-300 leading-relaxed">{faq.a}</p>
                    )}
                  </div>
                ))}
              </div>

              {currentUser && (
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="w-full h-10 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar dari Akun
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
