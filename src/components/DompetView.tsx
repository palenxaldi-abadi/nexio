import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Gift,
  Lock,
  PlaySquare,
  Plus,
  QrCode,
  Send,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import {
  NavTab,
  SavedDestination,
  WalletTopUpRequest,
  WalletTransaction,
  WithdrawalRequest,
} from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';
import { WalletCoinsArtwork } from './Artworks';

interface DompetViewProps {
  balance: number;
  transactions: WalletTransaction[];
  withdrawals: WithdrawalRequest[];
  topUpRequests?: WalletTopUpRequest[];
  qrisImageUrl?: string;
  qrisMerchantName?: string;
  qrisInstructions?: string;
  isLoggedIn?: boolean;
  onOpenAuth?: () => void;
  initialMode?: 'topup' | 'withdraw' | 'history' | 'transfer';
  savedDestinations: SavedDestination[];
  walletPinEnabled: boolean;
  walletPinSet: boolean;
  creatorSharePercent?: number;
  minTopUpAmount?: number;
  minWithdrawAmount?: number;
  maxWithdrawAmount?: number;
  withdrawFeeAmount?: number;
  withdrawFeePercent?: number;
  minTransferAmount?: number;
  onVerifyPin: (pin: string) => Promise<boolean>;
  onOpenSecuritySettings: () => void;
  onTopUp: (amount: number, paymentNote?: string) => Promise<{ ok: boolean; error?: string }>;
  onRequestWithdraw: (
    amount: number,
    destination: string,
    pin?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onTransfer: (
    amount: number,
    recipient: string,
    pin?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onNavigateTab: (tab: NavTab) => void;
  onOpenBuyFollowers?: () => void;
}

export const DompetView: React.FC<DompetViewProps> = ({
  balance,
  transactions,
  withdrawals,
  topUpRequests = [],
  qrisImageUrl = '',
  qrisMerchantName = 'NEXIO Digital',
  qrisInstructions = 'Scan QRIS di atas, bayar sesuai nominal Top Up, lalu tekan tombol Saya Sudah Bayar agar admin mengonfirmasi saldo Anda.',
  isLoggedIn = false,
  onOpenAuth,
  initialMode = 'history',
  savedDestinations,
  walletPinEnabled,
  walletPinSet,
  creatorSharePercent = 55,
  minTopUpAmount = 50000,
  minWithdrawAmount = 150000,
  maxWithdrawAmount = 10000000,
  withdrawFeeAmount = 0,
  withdrawFeePercent = 5,
  minTransferAmount = 5000,
  onVerifyPin,
  onOpenSecuritySettings,
  onTopUp,
  onRequestWithdraw,
  onTransfer,
  onNavigateTab,
  onOpenBuyFollowers,
}) => {
  const [hideBalance, setHideBalance] = useState(false);
  const [activeAction, setActiveAction] = useState<'none' | 'topup' | 'transfer' | 'withdraw'>(
    initialMode === 'topup'
      ? 'topup'
      : initialMode === 'withdraw'
      ? 'withdraw'
      : initialMode === 'transfer'
      ? 'transfer'
      : 'none'
  );
  const [showAllTrx, setShowAllTrx] = useState(false);
  const [trxFilter, setTrxFilter] = useState<
    'all' | 'credit' | 'debit' | 'shorts' | 'topup' | 'kerja' | 'transfer' | 'reward'
  >('all');
  const [selectedTrx, setSelectedTrx] = useState<WalletTransaction | null>(null);
  const [pendingOpen, setPendingOpen] = useState(false);

  const [topUpAmount, setTopUpAmount] = useState(100000);
  const [topUpNote, setTopUpNote] = useState('');
  const [topUpSubmitting, setTopUpSubmitting] = useState(false);
  const [topUpError, setTopUpError] = useState<string | null>(null);

  const destinationOptions =
    savedDestinations.length > 0
      ? savedDestinations.map((d) => `${d.provider} · ${d.accountNumber}`)
      : ['DANA · 0812-xxxx-8890', 'BCA · 5210-xxxx-441', 'GoPay · 0812-xxxx-8890'];

  const actionPanelRef = useRef<HTMLElement | null>(null);

  const effectiveFeePercent = Math.min(25, Math.max(0, withdrawFeePercent));
  const maxWithdrawable = Math.max(0, balance);
  const [withdrawAmount, setWithdrawAmount] = useState(() => {
    const safeMin = Math.max(150000, minWithdrawAmount);
    if (balance >= safeMin) {
      return Math.min(safeMin, maxWithdrawable);
    }
    return safeMin;
  });
  const [withdrawDest, setWithdrawDest] = useState(destinationOptions[0]);

  const [transferAmount, setTransferAmount] = useState(() => {
    const safeMin = Math.max(1000, minTransferAmount);
    if (balance >= safeMin) {
      return Math.min(Math.max(safeMin, 25000), balance);
    }
    return safeMin;
  });
  const [transferTo, setTransferTo] = useState('');
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);

  const [pinChallenge, setPinChallenge] = useState<{
    action: 'withdraw' | 'transfer';
    amount: number;
    target: string;
  } | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinChecking, setPinChecking] = useState(false);

  // Sync action panel whenever navigated from Home quick buttons with a different initialMode
  useEffect(() => {
    if (initialMode === 'topup' || initialMode === 'withdraw' || initialMode === 'transfer') {
      setActiveAction(initialMode);
    }
  }, [initialMode]);

  // Clear inline errors & auto-scroll the opened form panel into view (crucial on mobile)
  useEffect(() => {
    setWithdrawError(null);
    setTransferError(null);
    setTopUpError(null);
    if (activeAction === 'withdraw') {
      setWithdrawAmount((prev) => {
        if (prev >= minWithdrawAmount && prev <= balance) return prev;
        if (balance >= minWithdrawAmount) {
          return Math.min(Math.max(minWithdrawAmount, prev), balance);
        }
        return minWithdrawAmount;
      });
    }
    if (activeAction !== 'none') {
      window.setTimeout(() => {
        actionPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  }, [activeAction, balance, minWithdrawAmount]);

  // Dynamic income computations from real transaction history
  const shortsIncome = transactions
    .filter((t) => t.type === 'credit' && t.category === 'shorts')
    .reduce((sum, t) => sum + t.amount, 0);
  const kerjaIncome = transactions
    .filter((t) => t.type === 'credit' && t.category === 'kerja')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = transactions
    .filter((t) => t.type === 'credit')
    .reduce((sum, t) => sum + t.amount, 0);
  const todayIncome = transactions
    .filter(
      (t) =>
        t.type === 'credit' &&
        (t.timestamp === 'Baru saja' || t.timestamp.toLowerCase().includes('hari ini'))
    )
    .reduce((sum, t) => sum + t.amount, 0);

  const filteredTrx = transactions.filter((t) => {
    if (trxFilter === 'credit') return t.type === 'credit';
    if (trxFilter === 'debit') return t.type === 'debit';
    if (trxFilter === 'shorts') return t.category === 'shorts';
    if (trxFilter === 'topup') return t.category === 'topup';
    if (trxFilter === 'kerja') return t.category === 'kerja';
    if (trxFilter === 'transfer') return t.category === 'transfer';
    if (trxFilter === 'reward') return t.category === 'reward';
    return true;
  });

  const displayedTrx = showAllTrx ? filteredTrx : filteredTrx.slice(0, 5);

  const activeDestValue = destinationOptions.includes(withdrawDest)
    ? withdrawDest
    : destinationOptions[0];

  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);

  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending');
  const pendingWithdrawAmount = pendingWithdrawals.reduce((sum, w) => sum + w.amount, 0);
  const withdrawFeeCalc = Math.round(Math.max(0, withdrawAmount) * (effectiveFeePercent / 100));
  const withdrawNetReceived = Math.max(0, withdrawAmount - withdrawFeeCalc);
  const withdrawTotalDeducted = Math.max(0, withdrawAmount);

  const handleConfirmTopUp = async () => {
    setTopUpError(null);
    if (!isLoggedIn) {
      onOpenAuth?.();
      return;
    }
    if (!qrisImageUrl) {
      setTopUpError('Admin belum mengunggah gambar QRIS. Silakan coba lagi nanti.');
      return;
    }
    const effectiveMinTopUp = Math.max(50000, minTopUpAmount || 50000);
    if (!Number.isFinite(topUpAmount) || topUpAmount < effectiveMinTopUp) {
      setTopUpError(`Minimal Top Up QRIS adalah ${formatRupiah(effectiveMinTopUp)}.`);
      return;
    }
    if (topUpAmount > 50000000) {
      setTopUpError('Maksimal Top Up sekali transaksi adalah Rp 50.000.000.');
      return;
    }
    setTopUpSubmitting(true);
    const res = await onTopUp(topUpAmount, topUpNote.trim() || undefined);
    setTopUpSubmitting(false);
    if (!res.ok) {
      setTopUpError(res.error || 'Pengajuan Top Up QRIS gagal dikirim.');
      return;
    }
    setTopUpNote('');
    setActiveAction('none');
  };

  const handleSubmitProtectedAction = async (
    action: 'withdraw' | 'transfer',
    amount: number,
    target: string
  ) => {
    setWithdrawError(null);
    setTransferError(null);

    if (action === 'withdraw') {
      if (amount < minWithdrawAmount) {
        setWithdrawError(`Minimal penarikan saldo adalah ${formatRupiah(minWithdrawAmount)}.`);
        return;
      }
      if (amount > maxWithdrawAmount) {
        setWithdrawError(`Maksimal penarikan saldo adalah ${formatRupiah(maxWithdrawAmount)}.`);
        return;
      }
      if (amount > balance) {
        setWithdrawError('Saldo tidak mencukupi untuk penarikan ini.');
        return;
      }
    } else {
      if (target.trim().length < 3) {
        setTransferError('Masukkan nomor HP, nama, atau username penerima yang valid.');
        return;
      }
      if (amount < minTransferAmount) {
        setTransferError(`Minimal kirim uang adalah ${formatRupiah(minTransferAmount)}.`);
        return;
      }
      if (amount > balance) {
        setTransferError('Saldo tidak mencukupi untuk transfer ini.');
        return;
      }
    }

    if (walletPinEnabled && walletPinSet) {
      setPinInput('');
      setPinError(null);
      setPinChallenge({ action, amount, target });
      return;
    }
    if (action === 'withdraw') {
      setWithdrawSubmitting(true);
      const res = await onRequestWithdraw(amount, target);
      setWithdrawSubmitting(false);
      if (!res.ok) {
        setWithdrawError(res.error || 'Gagal mengajukan penarikan.');
        return;
      }
      setActiveAction('none');
    } else {
      setTransferSubmitting(true);
      const res = await onTransfer(amount, target);
      setTransferSubmitting(false);
      if (!res.ok) {
        setTransferError(res.error || 'Gagal mengirim uang.');
        return;
      }
      setTransferTo('');
      setActiveAction('none');
    }
  };

  const handleVerifyPinChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinChallenge) return;
    if (!/^\d{6}$/.test(pinInput)) {
      setPinError('Masukkan 6 digit angka PIN transaksi.');
      return;
    }
    setPinChecking(true);
    setPinError(null);
    if (pinChallenge.action === 'withdraw') {
      const res = await onRequestWithdraw(pinChallenge.amount, pinChallenge.target, pinInput);
      setPinChecking(false);
      if (!res.ok) {
        setPinError(res.error || 'PIN transaksi salah atau pengajuan gagal.');
        return;
      }
    } else {
      const res = await onTransfer(pinChallenge.amount, pinChallenge.target, pinInput);
      setPinChecking(false);
      if (!res.ok) {
        setPinError(res.error || 'PIN transaksi salah atau transfer gagal.');
        return;
      }
      setTransferTo('');
    }
    setPinChallenge(null);
    setActiveAction('none');
  };

  const getTrxVisual = (trx: WalletTransaction) => {
    switch (trx.category) {
      case 'kerja':
        return { bg: 'bg-emerald-500 text-white', Icon: ArrowUpFromLine };
      case 'shorts':
        return { bg: 'bg-amber-400 text-slate-950', Icon: PlaySquare };
      case 'topup':
        return { bg: 'bg-sky-500 text-white', Icon: Smartphone };
      case 'belanja':
        return { bg: 'bg-purple-500 text-white', Icon: ShoppingBag };
      case 'reward':
      default:
        return { bg: 'bg-violet-500 text-white', Icon: Gift };
    }
  };

  return (
    <div className="rounded-2xl sm:rounded-3xl bg-[#0B0C0E] text-white p-2.5 sm:p-6 space-y-3.5 sm:space-y-5 border border-white/10">
      {/* Page Title */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wallet className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400" />
          <h1 className="font-display font-bold text-lg sm:text-2xl">Dompet NEXIO</h1>
        </div>
        <button
          type="button"
          onClick={onOpenSecuritySettings}
          className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1.5"
        >
          <Lock className="w-3.5 h-3.5 text-amber-400" />
          <span>PIN & Rekening</span>
        </button>
      </div>

      {/* Row 1: Saldo Dompet Anda Hero Card */}
      <section className="rounded-2xl bg-gradient-to-br from-[#16181E] via-[#1C1709] to-[#4A3406] border border-amber-400/40 p-3.5 sm:p-6 flex flex-row items-center justify-between gap-3 sm:gap-5">
        <div className="space-y-1.5 sm:space-y-2.5 min-w-0">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-200">
            <span>Saldo Dompet Anda</span>
            <button
              type="button"
              onClick={() => setHideBalance((h) => !h)}
              aria-label={hideBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
              className="text-slate-300 hover:text-white p-0.5"
            >
              {hideBalance ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>

          <p className="font-display font-extrabold text-2xl sm:text-4xl text-amber-400 tabular-nums tracking-tight">
            {hideBalance ? 'Rp •••••••' : formatRupiah(balance)}
          </p>

          <div className="flex items-center gap-2 text-[11px] sm:text-xs">
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold tabular-nums">
              ↑ +{formatRupiah(todayIncome)}
            </span>
            <span className="text-slate-300">Pemasukan baru</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 shrink-0">
          <div className="hidden md:block">
            <WalletCoinsArtwork />
          </div>
          <button
            type="button"
            onClick={() => setActiveAction((prev) => (prev === 'withdraw' ? 'none' : 'withdraw'))}
            className="h-9 sm:h-11 px-3.5 sm:px-5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-1 shadow-lg whitespace-nowrap transition-colors"
          >
            Tarik Saldo
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </section>

      {/* Row 2: 3-Column Dynamic Income Breakdown */}
      <section className="rounded-2xl bg-[#14151A] border border-white/10 p-4 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10 gap-3 sm:gap-0">
        <div className="flex items-center sm:flex-col sm:items-start justify-between sm:px-3 pt-1 sm:pt-0">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <PlaySquare className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Pendapatan Shorts (Iklan)</span>
          </div>
          <div className="text-right sm:text-left sm:mt-1.5">
            <p className="font-display font-extrabold text-base sm:text-lg text-amber-400 tabular-nums">
              {hideBalance ? 'Rp ••••' : formatRupiah(shortsIncome)}
            </p>
            <p className="text-[11px] font-semibold text-emerald-400">
              Bagi Hasil Kreator {creatorSharePercent}%
            </p>
          </div>
        </div>

        <div className="flex items-center sm:flex-col sm:items-start justify-between sm:px-4 pt-3 sm:pt-0">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Briefcase className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Penghasilan Kerja (Freelance)</span>
          </div>
          <div className="text-right sm:text-left sm:mt-1.5">
            <p className="font-display font-extrabold text-base sm:text-lg text-amber-400 tabular-nums">
              {hideBalance ? 'Rp ••••' : formatRupiah(kerjaIncome)}
            </p>
            <p className="text-[11px] font-semibold text-emerald-400">Proyek Diselesaikan</p>
          </div>
        </div>

        <div className="flex items-center sm:flex-col sm:items-start justify-between sm:px-4 pt-3 sm:pt-0">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <BarChart3 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Total Dana Masuk</span>
          </div>
          <div className="text-right sm:text-left sm:mt-1.5">
            <p className="font-display font-extrabold text-base sm:text-lg text-amber-300 tabular-nums">
              {hideBalance ? 'Rp ••••' : formatRupiah(totalIncome)}
            </p>
            <p className="text-[11px] text-slate-400">Dari seluruh riwayat</p>
          </div>
        </div>
      </section>

      {/* Row 3: 4 Quick Action Buttons */}
      <section className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
        {[
          {
            id: 'topup' as const,
            label: 'Top Up Saldo',
            Icon: Plus,
            onClick: () => setActiveAction((p) => (p === 'topup' ? 'none' : 'topup')),
          },
          {
            id: 'transfer' as const,
            label: 'Kirim Uang',
            Icon: Send,
            onClick: () => setActiveAction((p) => (p === 'transfer' ? 'none' : 'transfer')),
          },
          {
            id: 'withdraw' as const,
            label: 'Tarik Saldo',
            Icon: ArrowDownToLine,
            onClick: () => setActiveAction((p) => (p === 'withdraw' ? 'none' : 'withdraw')),
          },
          {
            id: 'history' as const,
            label: 'Riwayat',
            Icon: FileText,
            onClick: () => {
              setActiveAction('none');
              setShowAllTrx(true);
              document.getElementById('dompet-trx-list')?.scrollIntoView({ behavior: 'smooth' });
            },
          },
        ].map(({ id, label, Icon, onClick }) => {
          const isSelected = activeAction === id;
          return (
            <button
              key={id}
              type="button"
              onClick={onClick}
              className={`rounded-xl sm:rounded-2xl p-2 sm:p-3 border text-center flex flex-col items-center justify-center gap-1.5 transition-colors ${
                isSelected
                  ? 'bg-amber-400/15 border-amber-400 text-amber-300'
                  : 'bg-[#14151A] border-white/10 text-slate-200 hover:border-amber-400/50'
              }`}
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center">
                <Icon className="w-4 h-4 stroke-[2.5]" />
              </div>
              <span className="text-[10px] sm:text-xs font-semibold leading-tight">{label}</span>
            </button>
          );
        })}
      </section>

      {/* Expandable Action Form Panel */}
      {activeAction !== 'none' && (
        <section
          ref={actionPanelRef}
          className="rounded-2xl bg-[#16181F] border border-amber-400/40 p-4 sm:p-5 space-y-4 scroll-mt-20"
        >
          {activeAction === 'topup' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/35 text-amber-400 flex items-center justify-center shrink-0">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-base text-white leading-tight">
                      Top Up Saldo (Khusus QRIS)
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Hanya menerima pembayaran QRIS resmi dari Admin
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveAction('none')}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Admin-provided QRIS Display Card */}
              <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 items-center rounded-2xl bg-black/35 border border-white/10 p-3.5">
                <div className="rounded-xl bg-white p-2.5 flex flex-col items-center justify-center text-center min-h-[180px] mx-auto w-full max-w-[200px]">
                  {qrisImageUrl ? (
                    <>
                      <img
                        src={qrisImageUrl}
                        alt={`QRIS ${qrisMerchantName}`}
                        referrerPolicy="no-referrer"
                        className="w-full aspect-square object-contain rounded-lg"
                      />
                      <p className="text-[11px] font-bold text-slate-900 mt-1.5 truncate max-w-full">
                        {qrisMerchantName}
                      </p>
                    </>
                  ) : (
                    <div className="py-5 px-2 space-y-1.5">
                      <QrCode className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-[11px] font-bold text-slate-700">
                        Admin belum mengunggah gambar QRIS.
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Silakan tunggu admin menambahkan QRIS.
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="rounded-xl bg-amber-400/10 border border-amber-400/25 px-3 py-2 text-[11px] text-amber-200 leading-relaxed">
                    {qrisInstructions}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[50000, 100000, 250000, 500000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setTopUpError(null);
                          setTopUpAmount(amt);
                        }}
                        className={`h-9 rounded-xl border text-xs font-bold tabular-nums transition-colors ${
                          topUpAmount === amt
                            ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                            : 'border-white/15 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        {formatRupiah(amt)}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="number"
                      min={Math.max(50000, minTopUpAmount || 50000)}
                      step={5000}
                      value={topUpAmount || ''}
                      onChange={(e) => {
                        setTopUpError(null);
                        setTopUpAmount(Number(e.target.value) || 0);
                      }}
                      placeholder={`Minimal ${formatRupiah(Math.max(50000, minTopUpAmount || 50000))}`}
                      className="h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-sm font-bold tabular-nums"
                    />
                    <input
                      type="text"
                      maxLength={120}
                      value={topUpNote}
                      onChange={(e) => setTopUpNote(e.target.value)}
                      placeholder="Nama pengirim / catatan QRIS (opsional)"
                      className="h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-xs placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              {topUpError && (
                <div className="rounded-xl bg-red-500/15 border border-red-500/35 px-3 py-2 text-xs text-red-200">
                  {topUpError}
                </div>
              )}

              {!isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => onOpenAuth?.()}
                  className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm"
                >
                  Masuk Terlebih Dahulu untuk Top Up QRIS
                </button>
              ) : (
                <button
                  type="button"
                  disabled={topUpSubmitting || topUpAmount < Math.max(50000, minTopUpAmount || 50000) || !qrisImageUrl}
                  onClick={handleConfirmTopUp}
                  className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-sm"
                >
                  {topUpSubmitting
                    ? 'Mengirim Konfirmasi...'
                    : `Saya Sudah Bayar via QRIS (${formatRupiah(topUpAmount)})`}
                </button>
              )}
              <p className="text-[11px] text-center text-slate-400">
                Saldo masuk otomatis ke Dompet Anda setelah admin mengonfirmasi pembayaran QRIS.
              </p>
            </div>
          )}

          {activeAction === 'transfer' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-white">
                  Kirim Uang ke Pengguna NEXIO
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveAction('none')}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Masukkan nomor HP, nama, atau kode referal member NEXIO. Minimal kirim{' '}
                <strong className="text-amber-300">{formatRupiah(minTransferAmount)}</strong>.
              </p>
              {transferError && (
                <div className="rounded-xl bg-red-500/15 border border-red-500/35 px-3 py-2 text-xs text-red-200">
                  {transferError}
                </div>
              )}
              <div className="grid grid-cols-4 gap-1.5">
                {[minTransferAmount, 10000, 25000, 50000]
                  .filter((v, i, arr) => v >= minTransferAmount && arr.indexOf(v) === i)
                  .slice(0, 4)
                  .map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setTransferError(null);
                        setTransferAmount(amt);
                      }}
                      className={`h-8 rounded-lg border text-[11px] font-bold tabular-nums ${
                        transferAmount === amt
                          ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                          : 'border-white/15 text-slate-300'
                      }`}
                    >
                      {amt >= 1000 ? `${Math.round(amt / 1000)}rb` : formatRupiah(amt)}
                    </button>
                  ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={transferTo}
                  onChange={(e) => {
                    setTransferError(null);
                    setTransferTo(e.target.value);
                  }}
                  placeholder="No. HP / nama / kode referal"
                  className="h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-sm"
                />
                <input
                  type="number"
                  min={minTransferAmount}
                  step={5000}
                  value={transferAmount || ''}
                  onChange={(e) => {
                    setTransferError(null);
                    setTransferAmount(Number(e.target.value) || 0);
                  }}
                  placeholder={`Min ${formatRupiah(minTransferAmount)}`}
                  className="h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-sm font-bold tabular-nums"
                />
              </div>
              <button
                type="button"
                disabled={
                  transferSubmitting ||
                  transferAmount < minTransferAmount ||
                  transferAmount > balance ||
                  transferTo.trim().length < 3
                }
                onClick={() =>
                  handleSubmitProtectedAction('transfer', transferAmount, transferTo.trim())
                }
                className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-sm"
              >
                {transferSubmitting
                  ? 'Mengirim Uang...'
                  : `Kirim ${formatRupiah(transferAmount)} Sekarang`}
              </button>
            </div>
          )}

          {activeAction === 'withdraw' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-base text-white">Tarik Saldo ke Rekening</h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenSecuritySettings}
                    className="text-[11px] font-semibold text-amber-400 hover:underline"
                  >
                    Kelola Rekening
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveAction('none')}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="rounded-xl bg-amber-400/10 border border-amber-400/25 px-3 py-2 text-[11px] text-amber-200 leading-relaxed">
                Penarikan saldo masuk ke daftar <strong>Persetujuan Admin</strong> sebelum dana dikirim. Min{' '}
                <strong>{formatRupiah(minWithdrawAmount)}</strong> · Maks{' '}
                <strong>{formatRupiah(maxWithdrawAmount)}</strong> · Potongan admin{' '}
                <strong>{effectiveFeePercent}%</strong> dari nominal penarikan.
              </div>
              {withdrawError && (
                <div className="rounded-xl bg-red-500/15 border border-red-500/35 px-3 py-2 text-xs text-red-200">
                  {withdrawError}
                </div>
              )}
              {/* Quick nominal chips for Tarik Saldo */}
              <div className="grid grid-cols-5 gap-1.5">
                {[minWithdrawAmount, 300000, 500000, 1000000]
                  .filter(
                    (v, i, arr) =>
                      v >= minWithdrawAmount && v <= maxWithdrawAmount && arr.indexOf(v) === i
                  )
                  .slice(0, 4)
                  .map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setWithdrawError(null);
                        setWithdrawAmount(amt);
                      }}
                      className={`h-8 rounded-lg border text-[11px] font-bold tabular-nums ${
                        withdrawAmount === amt
                          ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                          : 'border-white/15 text-slate-300'
                      }`}
                    >
                      {amt >= 1000000
                        ? `${Number((amt / 1000000).toFixed(1))}jt`
                        : amt >= 1000
                        ? `${Math.round(amt / 1000)}rb`
                        : formatRupiah(amt)}
                    </button>
                  ))}
                <button
                  type="button"
                  disabled={maxWithdrawable < minWithdrawAmount}
                  onClick={() => {
                    setWithdrawError(null);
                    setWithdrawAmount(Math.min(maxWithdrawable, maxWithdrawAmount));
                  }}
                  className="h-8 rounded-lg border border-emerald-400/40 bg-emerald-500/10 text-emerald-300 disabled:opacity-40 text-[11px] font-bold"
                >
                  Semua
                </button>
              </div>
              {balance < minWithdrawAmount && (
                <div className="rounded-xl bg-red-500/15 border border-red-500/35 px-3 py-2 text-[11px] text-red-200 flex items-center justify-between gap-2">
                  <span>
                    Saldo belum cukup untuk minimal penarikan ({formatRupiah(minWithdrawAmount)}).
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveAction('topup')}
                    className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold shrink-0"
                  >
                    Top Up
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={activeDestValue}
                  onChange={(e) => {
                    setWithdrawError(null);
                    setWithdrawDest(e.target.value);
                  }}
                  className="h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/15 text-white text-xs"
                >
                  {destinationOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={minWithdrawAmount}
                  max={maxWithdrawAmount}
                  step={10000}
                  value={withdrawAmount || ''}
                  onChange={(e) => {
                    setWithdrawError(null);
                    setWithdrawAmount(Number(e.target.value) || 0);
                  }}
                  placeholder={`Rp ${minWithdrawAmount.toLocaleString('id-ID')} - ${maxWithdrawAmount.toLocaleString('id-ID')}`}
                  className="h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-sm font-bold tabular-nums"
                />
              </div>
              {withdrawAmount > 0 && (
                <div className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-1 text-[11px] tabular-nums">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Nominal penarikan</span>
                    <span>{formatRupiah(withdrawAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between text-rose-300">
                    <span>Potongan admin ({effectiveFeePercent}%)</span>
                    <span>-{formatRupiah(withdrawFeeCalc)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-white/10 text-emerald-300 font-bold text-xs">
                    <span>Bersih diterima</span>
                    <span>{formatRupiah(withdrawNetReceived)}</span>
                  </div>
                </div>
              )}
              <button
                type="button"
                disabled={
                  withdrawSubmitting ||
                  withdrawAmount < minWithdrawAmount ||
                  withdrawAmount > maxWithdrawAmount ||
                  withdrawTotalDeducted > balance
                }
                onClick={() =>
                  handleSubmitProtectedAction('withdraw', withdrawAmount, activeDestValue)
                }
                className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-sm"
              >
                {withdrawSubmitting
                  ? 'Mengirim Pengajuan...'
                  : `Ajukan Penarikan ${formatRupiah(withdrawAmount)}`}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Status Top Up QRIS Section */}
      {topUpRequests.length > 0 && (
        <section className="rounded-2xl bg-[#14151A] border border-white/10 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
              <QrCode className="w-4 h-4 text-amber-400" />
              Status Top Up QRIS
            </h2>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {topUpRequests.filter((r) => r.status === 'pending').length} menunggu admin
            </span>
          </div>
          <div className="space-y-2">
            {topUpRequests.slice(0, 4).map((reqItem) => {
              const isPending = reqItem.status === 'pending';
              const isApproved = reqItem.status === 'approved';
              return (
                <div
                  key={reqItem.id}
                  className="rounded-xl bg-black/35 border border-white/10 px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-amber-300">{reqItem.topUpCode}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          isPending
                            ? 'bg-amber-400/20 text-amber-300'
                            : isApproved
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {isPending
                          ? 'Menunggu Admin'
                          : isApproved
                          ? 'Disetujui & Masuk'
                          : 'Ditolak'}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {reqItem.adminNote ||
                        reqItem.paymentNote ||
                        new Date(reqItem.createdAt).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                    </p>
                  </div>
                  <span
                    className={`text-xs sm:text-sm font-bold tabular-nums shrink-0 ${
                      isApproved
                        ? 'text-emerald-400'
                        : isPending
                        ? 'text-amber-300'
                        : 'text-slate-400 line-through'
                    }`}
                  >
                    {formatRupiah(reqItem.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Beli Pengikut Shorts Promo Card */}
      {onOpenBuyFollowers && (
        <section className="rounded-2xl bg-gradient-to-r from-[#171923] via-[#221A07] to-[#171923] border border-amber-400/35 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-white">
                Beli Pengikut Shorts (5rb / 10rb)
              </p>
              <p className="text-[11px] text-amber-200/90 mt-0.5 leading-snug">
                Otomatis masuk ke akun Shorts Anda. <strong>Catatan:</strong> tidak menambah
                viewer/penonton, hanya menambah pengikut.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenBuyFollowers}
            className="h-9 px-4 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 self-start sm:self-auto shrink-0 whitespace-nowrap"
          >
            Beli Pengikut
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      )}

      {/* Row 4: Riwayat Transaksi */}
      <section
        id="dompet-trx-list"
        className="rounded-2xl bg-[#14151A] border border-white/10 p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-amber-400" />
            <h2 className="font-display font-bold text-base sm:text-lg text-white">
              Riwayat Transaksi
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAllTrx((s) => !s)}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1"
          >
            {showAllTrx ? 'Tampilkan Ringkas' : 'Lihat Semua'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Category Filter Bar */}
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {[
            { id: 'all' as const, label: 'Semua' },
            { id: 'credit' as const, label: 'Masuk' },
            { id: 'debit' as const, label: 'Keluar' },
            { id: 'shorts' as const, label: 'Iklan' },
            { id: 'topup' as const, label: 'Top Up' },
            { id: 'kerja' as const, label: 'Kerja' },
            { id: 'transfer' as const, label: 'Transfer' },
            { id: 'reward' as const, label: 'Reward' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTrxFilter(f.id)}
              className={`h-8 rounded-lg text-[11px] font-semibold border transition-colors ${
                trxFilter === f.id
                  ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold'
                  : 'bg-black/30 text-slate-300 border-white/10 hover:border-white/25'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="divide-y divide-white/10">
          {displayedTrx.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Belum ada transaksi pada filter ini.
            </p>
          ) : (
            displayedTrx.map((trx) => {
              const isCredit = trx.type === 'credit';
              const isRejected = trx.status === 'Ditolak';
              const isPending = trx.status === 'Diproses';
              const { bg, Icon } = getTrxVisual(trx);
              return (
                <button
                  key={trx.id}
                  type="button"
                  onClick={() => setSelectedTrx(trx)}
                  className="w-full text-left py-3 flex items-center justify-between gap-3 hover:bg-white/[0.03] px-1.5 -mx-1.5 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${bg}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-white truncate">
                        {trx.title}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {trx.subtitle || trx.timestamp}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs sm:text-sm font-bold tabular-nums ${
                        isRejected
                          ? 'text-slate-400 line-through'
                          : isCredit
                          ? 'text-emerald-400'
                          : 'text-red-400'
                      }`}
                    >
                      {isCredit ? '+' : '-'} {formatRupiah(trx.amount)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        isRejected
                          ? 'bg-red-500/20 text-red-300'
                          : isPending
                          ? 'bg-amber-400/20 text-amber-300'
                          : isCredit
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {isRejected ? 'Ditolak' : isPending ? 'Proses' : isCredit ? 'Masuk' : 'Keluar'}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Row 5: Saldo Tertunda + Keamanan Akun */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#14151A] border border-amber-400/30 p-4 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Penarikan Tertunda</span>
              {pendingWithdrawals.length > 0 && (
                <span className="text-[11px] font-bold text-amber-300 tabular-nums">
                  · {pendingWithdrawals.length} pengajuan
                </span>
              )}
            </div>
            <p className="font-display font-extrabold text-xl sm:text-2xl text-amber-400 tabular-nums">
              {hideBalance ? 'Rp •••••' : formatRupiah(pendingWithdrawAmount)}
            </p>
            <p className="text-[11px] text-slate-400">
              {pendingWithdrawals.length > 0
                ? 'Menunggu verifikasi & persetujuan Admin sebelum ditransfer.'
                : 'Belum ada penarikan yang menunggu persetujuan Admin.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPendingOpen(true)}
            className="h-9 px-3.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1 shrink-0"
          >
            Detail
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#14151A] border border-amber-400/30 p-4 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Keamanan Akun</span>
            </div>
            <p className="font-display font-bold text-sm sm:text-base text-white inline-flex items-center gap-1.5">
              {walletPinEnabled && walletPinSet
                ? 'PIN Transaksi Aktif'
                : walletPinSet
                  ? 'PIN Nonaktif Sementara'
                  : 'PIN Belum Diatur'}
              {walletPinEnabled && walletPinSet && (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              )}
            </p>
            <p className="text-[11px] text-slate-400">
              Atur PIN 6 digit & rekening penarikan di Pengaturan.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSecuritySettings}
            aria-label="Atur PIN Transaksi dan Rekening"
            className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-400 flex items-center justify-center hover:bg-amber-400/25 shrink-0"
          >
            <Lock className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Row 6: Bottom Promo Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#16181F] via-[#261D07] to-[#16181F] border border-amber-400/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-red-500/15 text-amber-400 flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <p className="font-display font-bold text-sm text-amber-300">
              Dapatkan lebih banyak penghasilan!
            </p>
            <p className="text-xs text-slate-200 mt-0.5">
              Selesaikan misi, undang teman, dan aktif di NEXIO.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('reward')}
          className="h-9 px-4 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0"
        >
          Lihat Misi
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Transaction Receipt Modal */}
      {selectedTrx && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16181F] text-white border border-white/15 w-full max-w-sm rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Bukti Transaksi</h3>
              <button
                type="button"
                onClick={() => setSelectedTrx(null)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-black/45 border border-white/10 text-center space-y-1">
              <p className="text-[11px] text-slate-400">Nominal Transaksi</p>
              <p
                className={`font-display font-extrabold text-2xl tabular-nums ${
                  selectedTrx.type === 'credit' ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {selectedTrx.type === 'credit' ? '+' : '-'} {formatRupiah(selectedTrx.amount)}
              </p>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] font-semibold">
                {selectedTrx.status}
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between gap-2 py-1 border-b border-white/10">
                <span className="text-slate-400">Keterangan</span>
                <span className="font-semibold text-right">{selectedTrx.title}</span>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-white/10">
                <span className="text-slate-400">Detail</span>
                <span className="text-right">{selectedTrx.subtitle}</span>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-white/10">
                <span className="text-slate-400">Metode</span>
                <span className="font-semibold text-right">{selectedTrx.method}</span>
              </div>
              <div className="flex justify-between gap-2 py-1">
                <span className="text-slate-400">Waktu</span>
                <span className="text-right">{selectedTrx.timestamp}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedTrx(null)}
              className="w-full h-10 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Pending Detail Modal */}
      {pendingOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16181F] text-white border border-white/15 w-full max-w-md rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base sm:text-lg">
                  Status Pengajuan Penarikan
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Pantau verifikasi Admin untuk setiap permintaan tarik saldo
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {withdrawals.length === 0 ? (
              <div className="p-5 rounded-xl bg-black/40 border border-white/10 text-center text-xs text-slate-400">
                Belum ada pengajuan penarikan saldo.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto text-xs">
                {withdrawals.map((w) => {
                  const pct = typeof w.feePercent === 'number' ? w.feePercent : 5;
                  const fee = typeof w.feeAmount === 'number' ? w.feeAmount : Math.round((w.amount * pct) / 100);
                  const net = typeof w.netAmount === 'number' ? w.netAmount : Math.max(0, w.amount - fee);
                  return (
                    <div
                      key={w.id}
                      className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white truncate">{w.destination}</span>
                        <span className="font-bold text-amber-400 tabular-nums shrink-0">
                          {formatRupiah(w.amount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300 tabular-nums">
                        <span>Potongan admin {pct}%: -{formatRupiah(fee)}</span>
                        <span className="text-emerald-300 font-semibold">Terima: {formatRupiah(net)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`font-semibold ${
                            w.status === 'pending'
                              ? 'text-amber-300'
                              : w.status === 'approved'
                              ? 'text-emerald-400'
                              : 'text-red-400'
                          }`}
                        >
                          {w.status === 'pending'
                            ? 'Menunggu Persetujuan Admin'
                            : w.status === 'approved'
                            ? 'Disetujui & Ditransfer'
                            : 'Ditolak & Dana Dikembalikan'}
                        </span>
                        <span className="text-slate-400 tabular-nums">
                          {new Date(w.createdAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      {w.adminNote && (
                        <p className="text-[11px] text-slate-300 pt-0.5">Catatan: {w.adminNote}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              onClick={() => setPendingOpen(false)}
              className="w-full h-10 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* 6-Digit Transaction PIN Verification Modal */}
      {pinChallenge && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleVerifyPinChallenge}
            className="bg-[#16181F] text-white border border-amber-400/35 w-full max-w-sm rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Masukkan PIN Transaksi</h3>
              <button
                type="button"
                onClick={() => setPinChallenge(null)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Konfirmasi{' '}
              <strong className="text-white">
                {pinChallenge.action === 'withdraw' ? 'Tarik Saldo' : 'Kirim Uang'}{' '}
                {formatRupiah(pinChallenge.amount)}
              </strong>{' '}
              ke <span className="text-amber-300">{pinChallenge.target}</span>.
            </p>

            {pinError && (
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300">
                {pinError}
              </div>
            )}

            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              autoFocus
              className="w-full h-12 px-4 rounded-xl bg-black/50 border border-white/20 text-center font-mono text-xl tracking-[0.5em] text-amber-400 focus:outline-none focus:border-amber-400"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPinChallenge(null)}
                className="h-10 rounded-xl border border-white/15 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={pinChecking || pinInput.length !== 6}
                className="h-10 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs"
              >
                {pinChecking ? 'Memeriksa...' : 'Konfirmasi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
