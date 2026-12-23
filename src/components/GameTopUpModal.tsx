import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Gamepad2,
  Gem,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  GameCatalogItem,
  GameTopUpOrder,
  GameTopUpPackage,
  GameTopUpSettings,
} from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';

interface GameTopUpModalProps {
  open: boolean;
  onClose: () => void;
  games: GameCatalogItem[];
  packages: GameTopUpPackage[];
  settings: GameTopUpSettings;
  walletBalance: number;
  isLoggedIn: boolean;
  authToken?: string | null;
  onCreateOrder: (payload: {
    gameId: string;
    packageId: string;
    playerId: string;
    zoneId?: string;
    paymentMethod: 'saldo' | 'qris';
    paymentNote?: string;
  }) => Promise<{ ok: boolean; error?: string; order?: GameTopUpOrder }>;
  onOpenWalletTopUp: () => void;
  onOpenAuth: () => void;
}

const ACCENT_MAP: Record<
  GameCatalogItem['accent'],
  { bg: string; text: string; ring: string; soft: string }
> = {
  indigo: {
    bg: 'bg-indigo-600',
    text: 'text-indigo-700',
    ring: 'ring-indigo-500 border-indigo-500',
    soft: 'bg-indigo-50',
  },
  amber: {
    bg: 'bg-amber-500',
    text: 'text-amber-700',
    ring: 'ring-amber-500 border-amber-500',
    soft: 'bg-amber-50',
  },
  sky: {
    bg: 'bg-sky-600',
    text: 'text-sky-700',
    ring: 'ring-sky-500 border-sky-500',
    soft: 'bg-sky-50',
  },
  emerald: {
    bg: 'bg-emerald-600',
    text: 'text-emerald-700',
    ring: 'ring-emerald-500 border-emerald-500',
    soft: 'bg-emerald-50',
  },
  rose: {
    bg: 'bg-rose-600',
    text: 'text-rose-700',
    ring: 'ring-rose-500 border-rose-500',
    soft: 'bg-rose-50',
  },
  violet: {
    bg: 'bg-violet-600',
    text: 'text-violet-700',
    ring: 'ring-violet-500 border-violet-500',
    soft: 'bg-violet-50',
  },
};

const ORDER_STATUS_META: Record<
  GameTopUpOrder['status'],
  { label: string; color: string; desc: string }
> = {
  awaiting_payment_confirmation: {
    label: 'Menunggu Konfirmasi Admin',
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    desc: 'Pembayaran kamu sedang menunggu pengecekan & persetujuan admin.',
  },
  payment_verified: {
    label: 'Pembayaran Terverifikasi',
    color: 'text-sky-700 bg-sky-50 border-sky-200',
    desc: 'Pembayaran berhasil diverifikasi. Siap diteruskan ke penyedia top up.',
  },
  processing: {
    label: 'Diproses Penyedia',
    color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    desc: 'Pesanan sedang diproses oleh penyedia top up resmi.',
  },
  delivered: {
    label: 'Selesai · Item Masuk',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    desc: 'Diamond atau item sudah berhasil masuk ke akun pelanggan.',
  },
  rejected: {
    label: 'Ditolak',
    color: 'text-red-700 bg-red-50 border-red-200',
    desc: 'Pesanan ditolak oleh admin. Jika membayar dengan Saldo NEXIO, dana dikembalikan otomatis.',
  },
};

export const GameTopUpModal: React.FC<GameTopUpModalProps> = ({
  open,
  onClose,
  games,
  packages,
  settings,
  walletBalance,
  isLoggedIn,
  authToken,
  onCreateOrder,
  onOpenWalletTopUp,
  onOpenAuth,
}) => {
  const [view, setView] = useState<'create' | 'track'>('create');
  const [selectedGameId, setSelectedGameId] = useState<string>('');
  const [playerId, setPlayerId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'saldo' | 'qris'>('qris');
  const [paymentNote, setPaymentNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Order tracking state
  const [activeOrder, setActiveOrder] = useState<GameTopUpOrder | null>(null);
  const [trackQuery, setTrackQuery] = useState('');
  const [trackBusy, setTrackBusy] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [myOrders, setMyOrders] = useState<GameTopUpOrder[]>([]);

  const activeGames = useMemo(() => games.filter((g) => g.active), [games]);

  const selectedGame = useMemo(
    () => activeGames.find((g) => g.id === selectedGameId) || activeGames[0] || null,
    [activeGames, selectedGameId]
  );

  const gamePackages = useMemo(() => {
    if (!selectedGame) return [];
    return packages.filter((p) => p.gameId === selectedGame.id && p.active);
  }, [packages, selectedGame]);

  const selectedPackage = useMemo(
    () => gamePackages.find((p) => p.id === selectedPackageId) || null,
    [gamePackages, selectedPackageId]
  );

  // Reset selections cleanly when modal opens
  useEffect(() => {
    if (!open) return;
    if (!selectedGameId && activeGames.length > 0) {
      setSelectedGameId(activeGames[0].id);
    }
    setFormError(null);
    setTrackError(null);
    if (isLoggedIn && walletBalance >= (selectedPackage?.price || 0) && !settings.requireAdminConfirmSaldo) {
      // keep user choice unless saldo is unavailable
    } else if (!isLoggedIn) {
      setPaymentMethod('qris');
    }
  }, [open, activeGames, selectedGameId, isLoggedIn, walletBalance, selectedPackage?.price, settings.requireAdminConfirmSaldo]);

  // Clear package selection if switching game
  useEffect(() => {
    if (selectedPackageId && !gamePackages.some((p) => p.id === selectedPackageId)) {
      setSelectedPackageId('');
    }
  }, [gamePackages, selectedPackageId]);

  const loadMyOrders = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/game-topup/my-orders', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.orders)) {
        setMyOrders(data.orders);
      }
    } catch {
      // ignore transient errors
    }
  }, [authToken]);

  useEffect(() => {
    if (open && view === 'track' && isLoggedIn && authToken) {
      loadMyOrders();
    }
  }, [open, view, isLoggedIn, authToken, loadMyOrders]);

  const refreshTrackedOrder = useCallback(async (idOrCode: string, silent = false) => {
    if (!idOrCode.trim()) return;
    if (!silent) {
      setTrackBusy(true);
      setTrackError(null);
    }
    try {
      const res = await fetch(`/api/game-topup/orders/track/${encodeURIComponent(idOrCode.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        if (!silent) setTrackError(data.error || 'Pesanan tidak ditemukan.');
        return;
      }
      if (data.order) {
        setActiveOrder(data.order);
        setMyOrders((prev) =>
          prev.some((o) => o.id === data.order.id)
            ? prev.map((o) => (o.id === data.order.id ? data.order : o))
            : [data.order, ...prev]
        );
      }
    } catch {
      if (!silent) setTrackError('Gagal terhubung ke server.');
    } finally {
      if (!silent) setTrackBusy(false);
    }
  }, []);

  // Poll active order every 8 seconds while waiting for confirmation or provider processing
  useEffect(() => {
    if (!open || view !== 'track' || !activeOrder) return;
    if (activeOrder.status === 'delivered' || activeOrder.status === 'rejected') return;
    const timer = window.setInterval(() => {
      refreshTrackedOrder(activeOrder.orderCode, true);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [open, view, activeOrder, refreshTrackedOrder]);

  if (!open) return null;

  const canPayWithSaldo =
    isLoggedIn && selectedPackage !== null && walletBalance >= selectedPackage.price;
  const qrisNeedsAdmin = settings.requireAdminConfirmQris !== false;
  const saldoNeedsAdmin = Boolean(settings.requireAdminConfirmSaldo);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedGame) {
      setFormError('Pilih game terlebih dahulu.');
      return;
    }
    if (playerId.trim().length < 3) {
      setFormError(`Masukkan ${selectedGame.idLabel} yang valid (minimal 3 karakter).`);
      return;
    }
    if (selectedGame.requiresZone && !zoneId.trim()) {
      setFormError(`${selectedGame.zoneLabel || 'Zone ID'} wajib diisi untuk ${selectedGame.name}.`);
      return;
    }
    if (!selectedPackage) {
      setFormError('Pilih nominal top up terlebih dahulu.');
      return;
    }
    if (paymentMethod === 'saldo') {
      if (!isLoggedIn) {
        setFormError('Masuk akun terlebih dahulu untuk membayar dengan Saldo NEXIO, atau pilih QRIS.');
        return;
      }
      if (walletBalance < selectedPackage.price) {
        setFormError('Saldo NEXIO belum mencukupi. Gunakan QRIS atau lakukan Top Up saldo.');
        return;
      }
    }

    setSubmitting(true);
    const res = await onCreateOrder({
      gameId: selectedGame.id,
      packageId: selectedPackage.id,
      playerId: playerId.trim(),
      zoneId: selectedGame.requiresZone ? zoneId.trim() : undefined,
      paymentMethod,
      paymentNote: paymentNote.trim() || undefined,
    });
    setSubmitting(false);

    if (!res.ok || !res.order) {
      setFormError(res.error || 'Pesanan gagal dibuat. Silakan coba lagi.');
      return;
    }

    setActiveOrder(res.order);
    setTrackQuery(res.order.orderCode);
    setPaymentNote('');
    setView('track');
    if (isLoggedIn) {
      loadMyOrders();
    }
  };

  const copyText = (text: string) => {
    try {
      navigator.clipboard?.writeText(text);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  // Compute progress steps for active order (7-step exact user flow)
  const buildOrderSteps = (order: GameTopUpOrder) => {
    const isRejected = order.status === 'rejected';
    const verified =
      order.status === 'payment_verified' ||
      order.status === 'processing' ||
      order.status === 'delivered';
    const processing = order.status === 'processing' || order.status === 'delivered';
    const delivered = order.status === 'delivered';
    const awaiting = order.status === 'awaiting_payment_confirmation';

    return [
      { label: 'Pilih game', detail: order.gameName, state: 'done' as const },
      {
        label: 'Masukkan ID akun game',
        detail: order.zoneId ? `${order.playerId} (${order.zoneId})` : order.playerId,
        state: 'done' as const,
      },
      {
        label: 'Pilih nominal top up',
        detail: `${order.packageLabel}${order.bonusLabel ? ` · ${order.bonusLabel}` : ''}`,
        state: 'done' as const,
      },
      {
        label: 'Pilih pembayaran',
        detail: `${order.paymentLabel} · ${formatRupiah(order.amount)}`,
        state: 'done' as const,
      },
      {
        label: 'Pembayaran berhasil diverifikasi',
        detail: isRejected
          ? order.adminNote || 'Pembayaran ditolak admin.'
          : verified
          ? order.paymentMethod === 'qris'
            ? 'Dikonfirmasi oleh admin NEXIO'
            : 'Terverifikasi otomatis dari Saldo NEXIO'
          : 'Menunggu konfirmasi pembayaran dari admin',
        state: isRejected
          ? ('rejected' as const)
          : verified
          ? ('done' as const)
          : awaiting
          ? ('active' as const)
          : ('pending' as const),
      },
      {
        label: 'Pesanan diproses oleh penyedia top up',
        detail: processing
          ? order.providerRef
            ? `Ref: ${order.providerRef}`
            : settings.providerName || 'Nexio Game Provider'
          : 'Menunggu verifikasi pembayaran selesai',
        state: isRejected
          ? ('pending' as const)
          : delivered
          ? ('done' as const)
          : processing
          ? ('active' as const)
          : ('pending' as const),
      },
      {
        label: 'Diamond atau item masuk ke akun pelanggan',
        detail: delivered
          ? `${order.packageLabel} berhasil masuk ke ID ${order.playerId}`
          : 'Akan selesai setelah penyedia menyelesaikan pengiriman',
        state: delivered ? ('done' as const) : ('pending' as const),
      },
    ];
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:max-w-2xl bg-slate-50 text-slate-900 rounded-none sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top App Bar */}
        <header className="shrink-0 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Top Up Game"
              className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-5 h-5 text-slate-700" />
            </button>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-slate-900 truncate leading-tight">
                Top Up Game
              </h2>
              <p className="text-[11px] text-slate-500 truncate leading-tight">
                Diamond, UC, VP &amp; item resmi · Lacak 7 tahap pesanan
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="hidden sm:flex w-9 h-9 rounded-full hover:bg-slate-100 items-center justify-center shrink-0"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </header>

        {/* Sub-Tabs: Buat Pesanan | Status & Riwayat */}
        <div className="shrink-0 bg-white border-b border-slate-200 px-4 grid grid-cols-2">
          <button
            type="button"
            onClick={() => setView('create')}
            className={`relative h-11 text-xs sm:text-sm transition-colors ${
              view === 'create'
                ? 'font-bold text-slate-900'
                : 'font-medium text-slate-500 hover:text-slate-800'
            }`}
          >
            Buat Pesanan
            {view === 'create' && (
              <span className="absolute bottom-0 left-6 right-6 h-[2.5px] rounded-full bg-amber-500" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setView('track')}
            className={`relative h-11 text-xs sm:text-sm transition-colors ${
              view === 'track'
                ? 'font-bold text-slate-900'
                : 'font-medium text-slate-500 hover:text-slate-800'
            }`}
          >
            Status &amp; Riwayat
            {myOrders.some((o) => o.status === 'awaiting_payment_confirmation') && (
              <span className="ml-1.5 text-[10px] font-bold text-amber-600 tabular-nums">
                ({myOrders.filter((o) => o.status === 'awaiting_payment_confirmation').length})
              </span>
            )}
            {view === 'track' && (
              <span className="absolute bottom-0 left-6 right-6 h-[2.5px] rounded-full bg-amber-500" />
            )}
          </button>
        </div>

        {/* Scrollable Content */}
        {view === 'create' ? (
          <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-4 sm:p-5 space-y-5">
              {/* Step 1: Pilih Game */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-slate-900">
                    1. Pilih Game
                  </h3>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {activeGames.length} game tersedia
                  </span>
                </div>
                {activeGames.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center bg-white rounded-2xl border border-slate-200">
                    Belum ada game aktif. Hubungi admin NEXIO.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {activeGames.map((game) => {
                      const active = selectedGame?.id === game.id;
                      const theme = ACCENT_MAP[game.accent] || ACCENT_MAP.indigo;
                      return (
                        <button
                          key={game.id}
                          type="button"
                          onClick={() => {
                            setSelectedGameId(game.id);
                            setFormError(null);
                          }}
                          className={`p-3 rounded-2xl bg-white border text-left transition-all flex items-center gap-2.5 ${
                            active
                              ? `${theme.ring} ring-2 shadow-sm`
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-xl ${theme.bg} text-white flex items-center justify-center shrink-0`}
                          >
                            <Gamepad2 className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-xs text-slate-900 truncate leading-tight">
                              {game.name}
                            </p>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">
                              {game.currencyLabel} · {game.publisher}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Step 2: Masukkan ID Akun Game */}
              {selectedGame && (
                <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900">
                      2. Masukkan ID Akun {selectedGame.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Pastikan ID akun sudah benar agar {selectedGame.currencyLabel} langsung masuk ke akun yang tepat.
                    </p>
                  </div>

                  <div
                    className={`grid gap-2.5 ${
                      selectedGame.requiresZone ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1'
                    }`}
                  >
                    <div className={selectedGame.requiresZone ? 'sm:col-span-2' : ''}>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {selectedGame.idLabel}
                      </label>
                      <input
                        type="text"
                        required
                        value={playerId}
                        onChange={(e) => {
                          setPlayerId(e.target.value);
                          setFormError(null);
                        }}
                        placeholder={`Contoh: ${selectedGame.idPlaceholder}`}
                        className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                    {selectedGame.requiresZone && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {selectedGame.zoneLabel || 'Zone ID'}
                        </label>
                        <input
                          type="text"
                          required
                          value={zoneId}
                          onChange={(e) => {
                            setZoneId(e.target.value);
                            setFormError(null);
                          }}
                          placeholder={`Cth: ${selectedGame.zonePlaceholder || '2145'}`}
                          className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Step 3: Pilih Nominal Top Up */}
              {selectedGame && (
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-slate-900">
                      3. Pilih Nominal Top Up
                    </h3>
                    <span className="text-[11px] text-slate-500">{selectedGame.currencyLabel}</span>
                  </div>

                  {gamePackages.length === 0 ? (
                    <p className="text-xs text-slate-500 py-5 text-center bg-white rounded-2xl border border-slate-200">
                      Belum ada nominal untuk {selectedGame.name}. Admin dapat menambahkannya di Panel Admin.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {gamePackages.map((pkg) => {
                        const active = selectedPackageId === pkg.id;
                        return (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => {
                              setSelectedPackageId(pkg.id);
                              setFormError(null);
                            }}
                            className={`p-3 rounded-2xl bg-white border text-left transition-all ${
                              active
                                ? 'border-amber-500 ring-2 ring-amber-400/50 bg-amber-50/40'
                                : 'border-slate-200 hover:border-amber-300'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <Gem className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                <p className="font-display font-bold text-xs sm:text-sm text-slate-900 truncate">
                                  {pkg.label}
                                </p>
                              </div>
                              {pkg.tag && (
                                <span className="text-[10px] font-bold text-amber-700 shrink-0">
                                  {pkg.tag}
                                </span>
                              )}
                            </div>
                            {pkg.bonusLabel && (
                              <p className="text-[11px] font-medium text-emerald-700 mt-0.5 flex items-center gap-1">
                                <Sparkles className="w-3 h-3 shrink-0" />
                                {pkg.bonusLabel}
                              </p>
                            )}
                            <div className="mt-2 flex items-baseline gap-1.5">
                              <p className="font-display font-extrabold text-sm text-slate-900 tabular-nums">
                                {formatRupiah(pkg.price)}
                              </p>
                              {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                                <p className="text-[10px] text-slate-400 line-through tabular-nums">
                                  {formatRupiah(pkg.originalPrice)}
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* Step 4: Pilih Pembayaran */}
              <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <h3 className="font-display font-bold text-sm text-slate-900">
                  4. Pilih Pembayaran
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('qris')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                      paymentMethod === 'qris'
                        ? 'border-amber-500 ring-2 ring-amber-400/50 bg-amber-50/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                      <QrCode className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-slate-900">QRIS / DANA</p>
                      <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                        {qrisNeedsAdmin
                          ? 'Wajib konfirmasi admin dulu'
                          : 'Verifikasi otomatis aktif'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('saldo')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                      paymentMethod === 'saldo'
                        ? 'border-amber-500 ring-2 ring-amber-400/50 bg-amber-50/40'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-slate-900">Saldo NEXIO</p>
                      <p className="text-[10px] text-slate-500 mt-0.5 tabular-nums leading-snug">
                        {isLoggedIn
                          ? `${formatRupiah(walletBalance)}${
                              saldoNeedsAdmin ? ' · Cek admin' : ' · Instan'
                            }`
                          : 'Perlu masuk akun'}
                      </p>
                    </div>
                  </button>
                </div>

                {/* QRIS Instructions & Optional Transfer Note */}
                {paymentMethod === 'qris' && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">{settings.qrisMerchantName}</p>
                        <p className="text-slate-600 font-medium tabular-nums mt-0.5">
                          {settings.qrisAccountInfo}
                        </p>
                      </div>
                      <CreditCard className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">
                      {settings.qrisInstructions}
                    </p>
                    {qrisNeedsAdmin && (
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 pt-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        Pesanan QRIS akan diverifikasi oleh admin sebelum diproses ke penyedia.
                      </div>
                    )}
                    <div className="pt-1">
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Catatan / Nama Pengirim QRIS (opsional)
                      </label>
                      <input
                        type="text"
                        value={paymentNote}
                        onChange={(e) => setPaymentNote(e.target.value)}
                        placeholder="Misal: DANA a.n. Budi / Ref 1234"
                        className="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'saldo' && !isLoggedIn && (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs">
                    <span className="text-amber-900">
                      Masuk dulu untuk membayar memakai Saldo NEXIO.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold whitespace-nowrap shrink-0"
                    >
                      Masuk
                    </button>
                  </div>
                )}

                {paymentMethod === 'saldo' && isLoggedIn && selectedPackage && !canPayWithSaldo && (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-red-50 border border-red-200 p-3 text-xs">
                    <span className="text-red-800">
                      Saldo belum cukup ({formatRupiah(walletBalance)}).
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenWalletTopUp();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold whitespace-nowrap shrink-0"
                    >
                      Top Up Saldo
                    </button>
                  </div>
                )}
              </section>

              {formError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {formError}
                </div>
              )}
            </div>

            {/* Sticky Bottom Checkout Bar */}
            <div className="shrink-0 bg-white border-t border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 truncate">
                  {selectedPackage ? selectedPackage.label : 'Pilih nominal dulu'}
                </p>
                <p className="font-display font-extrabold text-base sm:text-lg text-slate-900 tabular-nums leading-tight">
                  {selectedPackage ? formatRupiah(selectedPackage.price) : 'Rp 0'}
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedGame || !selectedPackage}
                className="h-11 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-sm whitespace-nowrap shrink-0 transition-colors"
              >
                {submitting
                  ? 'Mengirim...'
                  : paymentMethod === 'qris' && qrisNeedsAdmin
                  ? 'Kirim Pesanan QRIS'
                  : 'Bayar Sekarang'}
              </button>
            </div>
          </form>
        ) : (
          /* TRACKING & HISTORY VIEW (Exact 7-Step Live Tracker) */
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-4 sm:p-5 space-y-4">
            {/* Search by Order Code */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="Masukkan kode pesanan (mis. NXG-123456)"
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="button"
                disabled={trackBusy || !trackQuery.trim()}
                onClick={() => refreshTrackedOrder(trackQuery)}
                className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs whitespace-nowrap shrink-0"
              >
                {trackBusy ? 'Cek...' : 'Lacak'}
              </button>
            </div>

            {trackError && (
              <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {trackError}
              </p>
            )}

            {/* Active 7-Step Order Card */}
            {activeOrder && (() => {
              const meta = ORDER_STATUS_META[activeOrder.status];
              const steps = buildOrderSteps(activeOrder);
              return (
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900">
                          {activeOrder.orderCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(activeOrder.orderCode)}
                          className="text-slate-400 hover:text-slate-700"
                          aria-label="Salin kode pesanan"
                        >
                          {copiedCode ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-slate-500">
                        {activeOrder.gameName} · {activeOrder.packageLabel} ·{' '}
                        {formatRupiah(activeOrder.amount)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.color}`}
                      >
                        {meta.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => refreshTrackedOrder(activeOrder.orderCode)}
                        aria-label="Perbarui status"
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${trackBusy ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{meta.desc}</p>

                  {activeOrder.status === 'awaiting_payment_confirmation' && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs space-y-1">
                      <p className="font-bold text-amber-900">
                        Referensi Pembayaran: {activeOrder.paymentRef}
                      </p>
                      <p className="text-amber-800 leading-snug">
                        Admin akan memeriksa pembayaran {activeOrder.paymentLabel} kamu. Halaman ini
                        akan memperbarui status secara otomatis.
                      </p>
                    </div>
                  )}

                  {/* Vertical 7-Step Flow Timeline */}
                  <ol className="space-y-3 pt-1">
                    {steps.map((step, i) => (
                      <li key={step.label} className="flex items-start gap-3">
                        <div className="flex flex-col items-center shrink-0">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center ${
                              step.state === 'done'
                                ? 'bg-emerald-600 text-white'
                                : step.state === 'active'
                                ? 'bg-amber-400 text-slate-950'
                                : step.state === 'rejected'
                                ? 'bg-red-600 text-white'
                                : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            {step.state === 'done' ? (
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            ) : step.state === 'active' ? (
                              <Clock className="w-3.5 h-3.5" />
                            ) : step.state === 'rejected' ? (
                              <XCircle className="w-3.5 h-3.5" />
                            ) : (
                              <span className="text-[10px] font-bold tabular-nums">{i + 1}</span>
                            )}
                          </div>
                          {i < steps.length - 1 && (
                            <div
                              className={`w-0.5 h-5 mt-1 ${
                                step.state === 'done' ? 'bg-emerald-500' : 'bg-slate-200'
                              }`}
                            />
                          )}
                        </div>
                        <div className="min-w-0 pt-0.5">
                          <p
                            className={`text-xs sm:text-sm font-bold leading-tight ${
                              step.state === 'done'
                                ? 'text-slate-900'
                                : step.state === 'active'
                                ? 'text-amber-800'
                                : step.state === 'rejected'
                                ? 'text-red-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {step.label}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 break-words">
                            {step.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>

                  {activeOrder.status === 'delivered' && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      Top up selesai! {activeOrder.packageLabel} sudah masuk ke akun{' '}
                      {activeOrder.playerId}.
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Logged-in User's Recent Game Orders */}
            {isLoggedIn && myOrders.length > 0 && (
              <div className="space-y-2 pt-2">
                <h4 className="font-display font-bold text-xs text-slate-700">
                  Riwayat Top Up Game Kamu
                </h4>
                <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                  {myOrders.map((ord) => {
                    const meta = ORDER_STATUS_META[ord.status];
                    const selected = activeOrder?.id === ord.id;
                    return (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => {
                          setActiveOrder(ord);
                          setTrackQuery(ord.orderCode);
                        }}
                        className={`w-full p-3.5 text-left flex items-center justify-between gap-3 transition-colors ${
                          selected ? 'bg-amber-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-slate-900 truncate">
                            {ord.gameName} · {ord.packageLabel}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5 tabular-nums">
                            {ord.orderCode} · ID {ord.playerId} · {formatRupiah(ord.amount)}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${meta.color}`}
                        >
                          {ord.status === 'awaiting_payment_confirmation'
                            ? 'Tunggu Admin'
                            : ord.status === 'payment_verified'
                            ? 'Terverifikasi'
                            : ord.status === 'processing'
                            ? 'Diproses'
                            : ord.status === 'delivered'
                            ? 'Selesai'
                            : 'Ditolak'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!activeOrder && myOrders.length === 0 && (
              <div className="py-10 text-center space-y-2 bg-white rounded-2xl border border-slate-200">
                <Gamepad2 className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">Belum ada pesanan dipilih</p>
                <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                  Buat pesanan top up game baru atau masukkan kode pesanan (NXG-...) untuk melacak statusnya.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
