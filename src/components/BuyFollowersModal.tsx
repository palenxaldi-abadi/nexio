import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  QrCode,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AuthUser, FollowerPackage } from '../types/nexio';
import { formatCompactCount, formatRupiah } from '../data/mockCatalog';

interface BuyFollowersModalProps {
  open: boolean;
  onClose: () => void;
  packages: FollowerPackage[];
  walletBalance: number;
  currentUser: AuthUser | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onPurchase: (
    pkg: FollowerPackage,
    method: 'saldo' | 'qris'
  ) => Promise<{ ok: boolean; error?: string; justActivated?: boolean; newFollowersCount?: number }>;
}

export const BuyFollowersModal: React.FC<BuyFollowersModalProps> = ({
  open,
  onClose,
  packages,
  walletBalance,
  currentUser,
  onOpenAuth,
  onPurchase,
}) => {
  const [selectedId, setSelectedId] = useState<string>('');
  const [method, setMethod] = useState<'saldo' | 'qris'>('saldo');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    pkgLabel: string;
    added: number;
    totalNow: number;
    justActivated?: boolean;
  } | null>(null);

  const activePackages = packages.filter((p) => p.active);

  useEffect(() => {
    if (open) {
      setError(null);
      setSuccessInfo(null);
      if (activePackages.length > 0 && !activePackages.some((p) => p.id === selectedId)) {
        setSelectedId(activePackages[0].id);
      }
      if (activePackages.length > 0 && walletBalance < activePackages[0].price) {
        setMethod('qris');
      } else {
        setMethod('saldo');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, packages.length]);

  if (!open) return null;

  const selectedPkg = activePackages.find((p) => p.id === selectedId) || activePackages[0] || null;
  const currentFollowers = currentUser?.monetization?.followersCount ?? 0;
  const projectedFollowers = selectedPkg ? currentFollowers + selectedPkg.followersCount : currentFollowers;
  const myHandle = currentUser
    ? `@${currentUser.name.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 20) || 'Kreator'}`
    : '@AkunShorts';
  const insufficientSaldo = Boolean(selectedPkg && method === 'saldo' && walletBalance < selectedPkg.price);

  const handleConfirm = async () => {
    if (!selectedPkg) return;
    if (!currentUser) {
      onClose();
      onOpenAuth('login');
      return;
    }
    setError(null);
    setSubmitting(true);
    const res = await onPurchase(selectedPkg, method);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Pembelian paket pengikut gagal diproses.');
      return;
    }
    setSuccessInfo({
      pkgLabel: selectedPkg.label,
      added: selectedPkg.followersCount,
      totalNow: res.newFollowersCount ?? currentFollowers + selectedPkg.followersCount,
      justActivated: res.justActivated,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#111318] text-white border border-amber-400/30 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-[#191B22] via-[#241C08] to-[#191B22] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-white truncate">
                Beli Pengikut Shorts
              </h2>
              <p className="text-[11px] text-amber-300 truncate">
                Otomatis masuk ke akun Shorts Anda
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal beli pengikut"
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-slate-300 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          {/* Mandatory Disclaimer */}
          <div className="rounded-xl bg-amber-400/10 border border-amber-400/35 px-3.5 py-2.5 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[11px] sm:text-xs text-amber-100 leading-relaxed">
              <strong className="text-amber-300">Catatan Penting:</strong> Paket ini{' '}
              <strong>tidak bisa menambah viewer/penonton</strong>. Layanan ini bukan penonton dan{' '}
              <strong>hanya menambah pengikut (follower)</strong> akun Shorts Anda.
            </p>
          </div>

          {successInfo ? (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/35 p-5 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display font-bold text-lg text-white">
                  Pengikut Berhasil Ditambahkan!
                </h3>
                <p className="text-xs text-emerald-200">
                  +{successInfo.added.toLocaleString('id-ID')} pengikut ({successInfo.pkgLabel}) sudah
                  otomatis masuk ke akun <strong>{myHandle}</strong>.
                </p>
              </div>
              <div className="rounded-xl bg-black/40 border border-white/10 p-3 flex items-center justify-between text-xs tabular-nums">
                <span className="text-slate-400">Total Pengikut Shorts Sekarang</span>
                <span className="font-display font-extrabold text-amber-400 text-base">
                  {successInfo.totalNow.toLocaleString('id-ID')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Viewer/penonton tidak bertambah karena paket ini khusus pengikut saja.
                {successInfo.justActivated
                  ? ' Selamat! Monetisasi akun Anda sekarang aktif otomatis.'
                  : ''}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm"
              >
                Selesai
              </button>
            </div>
          ) : (
            <>
              {/* Target Account Card */}
              <div className="rounded-xl bg-[#181A22] border border-white/10 p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 font-extrabold text-sm flex items-center justify-center shrink-0">
                    {currentUser ? currentUser.name.charAt(0).toUpperCase() : 'K'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {currentUser ? currentUser.name : 'Belum Masuk Akun'}
                    </p>
                    <p className="text-[11px] text-amber-400 truncate">
                      {currentUser ? myHandle : 'Masuk agar pengikut masuk ke akun Shorts Anda'}
                    </p>
                  </div>
                </div>
                {currentUser ? (
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-[10px] text-slate-400">Pengikut Saat Ini</p>
                    <p className="text-xs font-bold text-white">
                      {currentFollowers.toLocaleString('id-ID')}
                      {selectedPkg && (
                        <span className="text-emerald-400">
                          {' '}→ {formatCompactCount(projectedFollowers)}
                        </span>
                      )}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('login');
                    }}
                    className="h-8 px-3 rounded-lg bg-amber-400 text-slate-950 font-bold text-[11px] shrink-0"
                  >
                    Masuk
                  </button>
                )}
              </div>

              {/* Package Selection */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-amber-400" />
                  Pilih Paket Pengikut
                </p>

                {activePackages.length === 0 ? (
                  <div className="rounded-xl bg-black/40 border border-white/10 p-5 text-center text-xs text-slate-400">
                    Saat ini belum ada paket pengikut yang aktif.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activePackages.map((pkg) => {
                      const selected = selectedPkg?.id === pkg.id;
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => {
                            setSelectedId(pkg.id);
                            setError(null);
                          }}
                          className={`text-left rounded-2xl p-3.5 border transition-all relative ${
                            selected
                              ? 'bg-amber-400/15 border-amber-400 shadow-lg shadow-amber-500/10'
                              : 'bg-[#181A22] border-white/10 hover:border-amber-400/45'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-display font-extrabold text-base text-white tabular-nums">
                                +{pkg.followersCount.toLocaleString('id-ID')}
                              </p>
                              <p className="text-[11px] font-semibold text-amber-300">
                                {pkg.label}
                              </p>
                            </div>
                            {pkg.tag && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-bold text-[10px] shrink-0">
                                {pkg.tag}
                              </span>
                            )}
                          </div>
                          <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
                            <span className="font-display font-extrabold text-sm sm:text-base text-emerald-400">
                              {formatRupiah(pkg.price)}
                            </span>
                            {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                              <span className="text-[11px] text-slate-500 line-through">
                                {formatRupiah(pkg.originalPrice)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[10px] text-slate-400 leading-snug">
                            {pkg.description ||
                              'Hanya menambah pengikut akun Shorts (tidak menambah viewer).'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Payment Method */}
              {selectedPkg && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                    Metode Pembayaran
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMethod('saldo');
                        setError(null);
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        method === 'saldo'
                          ? 'bg-amber-400/15 border-amber-400'
                          : 'bg-[#181A22] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <Wallet className="w-3.5 h-3.5 text-amber-400" />
                        Saldo NEXIO
                      </div>
                      <p
                        className={`text-[11px] tabular-nums mt-0.5 ${
                          walletBalance >= selectedPkg.price ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {formatRupiah(walletBalance)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMethod('qris');
                        setError(null);
                      }}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        method === 'qris'
                          ? 'bg-amber-400/15 border-amber-400'
                          : 'bg-[#181A22] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                        <QrCode className="w-3.5 h-3.5 text-sky-400" />
                        QRIS / DANA
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">Bayar instan</p>
                    </button>
                  </div>
                </div>
              )}

              {insufficientSaldo && (
                <div className="rounded-xl bg-red-500/15 border border-red-500/35 px-3 py-2 text-[11px] text-red-200">
                  Saldo NEXIO belum cukup untuk paket ini. Silakan pilih metode{' '}
                  <strong>QRIS / DANA</strong> atau lakukan Top Up saldo dulu.
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-500/15 border border-red-500/35 px-3 py-2 text-xs text-red-200">
                  {error}
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] text-slate-400 px-0.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Pengikut otomatis masuk ke akun Shorts Anda segera setelah pembayaran.</span>
              </div>
            </>
          )}
        </div>

        {/* Sticky Footer */}
        {!successInfo && selectedPkg && (
          <div className="px-4 sm:px-6 py-3.5 bg-[#0B0C10] border-t border-white/10 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] text-slate-400 truncate">Total Bayar ({selectedPkg.label})</p>
              <p className="font-display font-extrabold text-base sm:text-lg text-amber-400 tabular-nums">
                {formatRupiah(selectedPkg.price)}
              </p>
            </div>
            <button
              type="button"
              disabled={submitting || (Boolean(currentUser) && insufficientSaldo)}
              onClick={handleConfirm}
              className="h-11 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shrink-0"
            >
              {!currentUser
                ? 'Masuk untuk Beli'
                : submitting
                ? 'Memproses...'
                : 'Beli Sekarang'}
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
