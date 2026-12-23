import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Eye,
  Gift,
  History,
  Lightbulb,
  Megaphone,
  PlaySquare,
  ShoppingBag,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { REWARD_VOUCHERS, formatRupiah } from '../data/mockCatalog';
import {
  AuthUser,
  ExchangeScheduleInfo,
  NavTab,
  PlatformSettings,
  RewardHistoryItem,
  RewardVoucher,
} from '../types/nexio';
import { ClapperboardCoinsArtwork, RewardGiftCoinsArtwork } from './Artworks';

interface RewardViewProps {
  points: number;
  walletBalance?: number;
  streakDays: number;
  claimedDaily: boolean;
  redeemedVoucherIds: string[];
  completedMissionIds: string[];
  claimedAchievementIds: string[];
  uploadedShortsCount: number;
  ordersCount: number;
  completedJobsCount: number;
  rewardHistory: RewardHistoryItem[];
  platformSettings?: PlatformSettings;
  exchangeSchedule?: ExchangeScheduleInfo | null;
  onCheckMonetization?: () => Promise<void>;
  onClaimDaily: () => void;
  onCompleteMission: (title: string, bonusPoints: number) => void;
  onClaimDailyCoinMission?: (
    missionId: 'buy_web' | 'upload_shorts' | 'promote_web'
  ) => Promise<{ ok: boolean; error?: string }>;
  onExchangeCoins?: (
    direction: 'coin_to_saldo' | 'saldo_to_coin',
    amount: number
  ) => Promise<{ ok: boolean; error?: string }>;
  onClaimAchievement: (id: string, title: string, bonusPoints: number) => void;
  onRedeemVoucher: (voucher: RewardVoucher) => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenPromoAd?: () => void;
  currentUser: AuthUser | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onCopyReferral: (code: string) => void;
  onOpenBuyFollowers?: () => void;
}

export const RewardView: React.FC<RewardViewProps> = ({
  points,
  walletBalance = 0,
  streakDays,
  claimedDaily,
  redeemedVoucherIds,
  completedMissionIds,
  claimedAchievementIds,
  uploadedShortsCount,
  ordersCount,
  completedJobsCount,
  rewardHistory,
  platformSettings,
  exchangeSchedule,
  onCheckMonetization,
  onClaimDaily,
  onCompleteMission,
  onClaimDailyCoinMission,
  onExchangeCoins,
  onClaimAchievement,
  onRedeemVoucher,
  onNavigateTab,
  onOpenPromoAd,
  currentUser,
  onOpenAuth,
  onCopyReferral,
  onOpenBuyFollowers,
}) => {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [activeTile, setActiveTile] = useState<string>('daily');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [checkingMonet, setCheckingMonet] = useState(false);
  const [claimingCoinId, setClaimingCoinId] = useState<string | null>(null);
  const [coinMissionError, setCoinMissionError] = useState<string | null>(null);
  const [exchangeDir, setExchangeDir] = useState<'coin_to_saldo' | 'saldo_to_coin'>('coin_to_saldo');
  const [exchangeInput, setExchangeInput] = useState<string>('10');
  const [exchangeBusy, setExchangeBusy] = useState(false);
  const [exchangeMsg, setExchangeMsg] = useState<{ kind: 'err' | 'ok'; text: string } | null>(null);

  const coins = Math.max(0, Math.floor(currentUser?.coins ?? 0));
  const coinValueRp = Math.max(
    1,
    exchangeSchedule?.coinValueRupiah ?? platformSettings?.coinValueRupiah ?? 25
  );
  const exchangeFeePct = Math.min(
    25,
    Math.max(0, exchangeSchedule?.exchangeFeePercent ?? platformSettings?.exchangeFeePercent ?? 5)
  );
  const sundayOnly =
    exchangeSchedule?.exchangeSundayOnly ?? (platformSettings?.exchangeSundayOnly !== false);
  const isSundayNow = exchangeSchedule
    ? exchangeSchedule.isSunday
    : new Date().getDay() === 0;
  const currentWeekKey = exchangeSchedule?.weekKey || '';
  const alreadyExchangedThisWeek = Boolean(
    currentUser && currentWeekKey && currentUser.lastExchangeWeekKey === currentWeekKey
  );
  const exchangeWindowOpen = !sundayOnly || isSundayNow;
  const nextSundayText = exchangeSchedule?.nextSundayLabel || 'Hari Minggu mendatang';

  const ms = currentUser?.dailyMissionState;
  const webBoughtToday = ms?.webBought ?? 0;
  const shortsUploadedToday = ms?.shortsUploaded ?? 0;
  const webPromotedToday = ms?.webPromoted ?? 0;

  const parsedExAmt = Math.max(0, Math.floor(Number(exchangeInput) || 0));
  const c2sGrossRp = parsedExAmt * coinValueRp;
  const c2sFeeRp = Math.round((c2sGrossRp * exchangeFeePct) / 100);
  const c2sNetRp = Math.max(0, c2sGrossRp - c2sFeeRp);
  const s2cFeeRp = Math.round((parsedExAmt * exchangeFeePct) / 100);
  const s2cNetRp = Math.max(0, parsedExAmt - s2cFeeRp);
  const s2cCoinsOut = Math.floor(s2cNetRp / coinValueRp);
  const minSaldoForOneCoin = Math.ceil(coinValueRp / Math.max(0.01, 1 - exchangeFeePct / 100));

  const handleClaimCoin = async (missionId: 'buy_web' | 'upload_shorts' | 'promote_web') => {
    setCoinMissionError(null);
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    if (!onClaimDailyCoinMission) return;
    setClaimingCoinId(missionId);
    const res = await onClaimDailyCoinMission(missionId);
    setClaimingCoinId(null);
    if (!res.ok) {
      setCoinMissionError(res.error || 'Gagal mengklaim misi koin.');
    }
  };

  const handleDoExchange = async () => {
    setExchangeMsg(null);
    if (!currentUser) {
      onOpenAuth('login');
      return;
    }
    if (!onExchangeCoins) return;
    if (parsedExAmt <= 0) {
      setExchangeMsg({ kind: 'err', text: 'Masukkan jumlah penukaran yang valid.' });
      return;
    }
    setExchangeBusy(true);
    const res = await onExchangeCoins(exchangeDir, parsedExAmt);
    setExchangeBusy(false);
    if (!res.ok) {
      setExchangeMsg({ kind: 'err', text: res.error || 'Penukaran gagal diproses.' });
      return;
    }
    setExchangeMsg({
      kind: 'ok',
      text:
        exchangeDir === 'coin_to_saldo'
          ? `Berhasil tukar ${parsedExAmt.toLocaleString('id-ID')} Koin ke Saldo (${formatRupiah(c2sNetRp)} bersih).`
          : `Berhasil tukar ${formatRupiah(parsedExAmt)} ke ${s2cCoinsOut.toLocaleString('id-ID')} Koin.`,
    });
  };

  const creatorSharePct = platformSettings?.creatorSharePercent ?? 55;
  const platformSharePct = platformSettings?.platformSharePercent ?? 100 - creatorSharePct;
  const minFollowers = platformSettings?.monetMinFollowers ?? 1000;
  const minViews = platformSettings?.monetMinViews ?? 25000;
  const adRate = platformSettings?.adRevenuePerImpression ?? 100;
  const perAdCreator = Math.floor((adRate * creatorSharePct) / 100);
  const perAdPlatform = adRate - perAdCreator;

  const monet = currentUser?.monetization;
  const followersCount = monet?.followersCount ?? 0;
  const totalViewsCount = monet?.totalViewsCount ?? 0;
  const isMonetActive = Boolean(monet?.active);
  const isMonetEligible =
    Boolean(monet?.eligible) || (followersCount >= minFollowers && totalViewsCount >= minViews);
  const isMonetSuspended = Boolean(monet?.suspendedByAdmin);
  const followerPct = Math.min(100, minFollowers > 0 ? Math.round((followersCount / minFollowers) * 100) : 100);
  const viewsPct = Math.min(100, minViews > 0 ? Math.round((totalViewsCount / minViews) * 100) : 100);

  const adsAfterMonet = monet?.adsAfterMonetization ?? 0;
  const grossAfterMonet = monet?.grossRevenueAfterMonetization ?? 0;
  const creatorEarned = monet?.creatorEarningsTotal ?? 0;
  const platformEarned = monet?.platformRevenueTotal ?? 0;

  const earningsTotal = currentUser ? creatorEarned : range === '7d' ? 45750 : 182400;
  const chartDays =
    range === '7d'
      ? ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
      : ['Mg 1', 'Mg 2', 'Mg 3', 'Mg 4', 'Mg 5', 'Mg 6', 'Mg 7'];
  const chartPoints = currentUser
    ? creatorEarned > 0
      ? [20, 32, 28, 44, 52, 61, 78]
      : [6, 6, 6, 6, 6, 6, 6]
    : range === '7d'
    ? [34, 48, 38, 52, 42, 36, 72]
    : [28, 42, 55, 49, 64, 70, 86];

  const tiles = [
    { id: 'daily', label: 'Daily Check-in', Icon: CalendarCheck },
    { id: 'misi', label: 'Misi Harian', Icon: Target },
    { id: 'creator', label: 'Creator Rewards', Icon: PlaySquare },
    { id: 'referral', label: 'Referral Rewards', Icon: Users },
    { id: 'shopping', label: 'Shopping Rewards', Icon: ShoppingBag },
    { id: 'achievement', label: 'Achievement', Icon: Trophy },
  ];

  const achievements = [
    {
      id: 'ach-first-short',
      title: 'Kreator Pemula',
      desc: 'Upload minimal 1 video Shorts di NEXIO',
      points: 250,
      done: uploadedShortsCount >= 1,
      progressLabel: `${Math.min(uploadedShortsCount, 1)}/1 Video`,
    },
    {
      id: 'ach-first-order',
      title: 'Pembeli Digital Aktif',
      desc: 'Selesaikan minimal 1 pesanan di Marketplace',
      points: 200,
      done: ordersCount >= 1,
      progressLabel: `${Math.min(ordersCount, 1)}/1 Pesanan`,
    },
    {
      id: 'ach-freelancer',
      title: 'Freelancer Tangguh',
      desc: 'Selesaikan 3 proyek kerja freelance',
      points: 500,
      done: completedJobsCount >= 3,
      progressLabel: `${Math.min(completedJobsCount, 3)}/3 Proyek`,
    },
    {
      id: 'ach-streak-3',
      title: 'Sultan Konsisten',
      desc: 'Capai streak Daily Check-in 3 hari',
      points: 300,
      done: streakDays >= 3,
      progressLabel: `${Math.min(streakDays, 3)}/3 Hari`,
    },
  ];

  const scrollToVouchers = () => {
    const el = document.getElementById('reward-vouchers-section');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="rounded-2xl sm:rounded-3xl bg-[#0B0C0E] text-white p-2.5 sm:p-6 space-y-3.5 sm:space-y-5 border border-white/10">
      {/* Row 1: NEXIO Reward Center Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-[#16181E] via-[#1B170A] to-[#422E05] border border-amber-400/35 p-3.5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-center">
        <div className="lg:col-span-8 flex flex-row items-center gap-3 sm:gap-4">
          <div className="w-20 sm:w-36 shrink-0 flex justify-center">
            <RewardGiftCoinsArtwork />
          </div>
          <div className="space-y-1.5 sm:space-y-2 min-w-0">
            <h1 className="font-display font-extrabold text-xl sm:text-3xl leading-tight">
              NEXIO <span className="text-amber-400">Reward Center</span>
            </h1>
            <p className="text-[11px] sm:text-sm text-slate-200 max-w-md leading-snug">
              Aktifkan berbagai aktivitas di NEXIO dan dapatkan hadiah menarik!
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 rounded-full bg-amber-400 text-slate-950 font-bold text-[10px] sm:text-xs">
              <Trophy className="w-3 h-3 shrink-0" />
              <span className="truncate">Ekosistem Digital, Reward untukmu!</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-black/55 border border-amber-400/35 p-3 sm:p-4 flex flex-col justify-between gap-2.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-bold text-[10px]">
                  ★
                </span>
                <span>Total Poin</span>
              </div>
              <p className="font-display font-extrabold text-xl sm:text-2xl text-amber-400 tabular-nums mt-0.5">
                {points.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="border-l border-white/10 pl-3">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <Coins className="w-3.5 h-3.5 text-emerald-400" />
                <span>Koin NEXIO</span>
              </div>
              <p className="font-display font-extrabold text-xl sm:text-2xl text-emerald-400 tabular-nums mt-0.5">
                {coins.toLocaleString('id-ID')}
              </p>
              <p className="text-[10px] text-slate-400 tabular-nums">
                ≈ {formatRupiah(coins * coinValueRp)} ({formatRupiah(coinValueRp)}/koin)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={scrollToVouchers}
            className="w-full h-9 sm:h-10 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
          >
            Tukar Koin &amp; Poin
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </section>

      {/* Row 2: 6 Quick Action Tiles */}
      <section className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {tiles.map(({ id, label, Icon }) => {
          const active = activeTile === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTile(id);
                if (id === 'daily' && !claimedDaily) {
                  onClaimDaily();
                }
              }}
              className={`rounded-xl sm:rounded-2xl p-2 sm:p-3 border text-center flex flex-col items-center justify-center gap-1.5 transition-colors ${
                active
                  ? 'bg-[#1D1B11] border-amber-400 text-white'
                  : 'bg-[#14151A] border-white/10 text-slate-200 hover:border-amber-400/50'
              }`}
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-amber-400/15 text-amber-400 flex items-center justify-center">
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-semibold leading-tight">{label}</span>
            </button>
          );
        })}
      </section>

      {/* Misi Harian Koin (Selalu terlihat: Beli Web 1x, Upload 3 Video Shorts, Promosi Web 1x -> +1 Koin = Rp 25) */}
      <section className="rounded-2xl bg-[#16181F] border border-amber-400/35 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-400" />
              Misi Harian Berhadiah Koin
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
              Selesaikan tiap tugas untuk mendapat <strong className="text-emerald-400">+1 Koin ({formatRupiah(coinValueRp)})</strong> + bonus Poin. Reset setiap hari (WIB).
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 tabular-nums">
            1 Koin = {formatRupiah(coinValueRp)}
          </span>
        </div>

        {coinMissionError && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-xs text-rose-200">
            {coinMissionError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                id: 'buy_web' as const,
                title: 'Beli Web (1x)',
                desc: 'Dapat +150 Poin transaksi & +1 Koin misi.',
                progress: webBoughtToday,
                target: 1,
                claimed: Boolean(ms?.claimedBuyWeb),
                Icon: ShoppingBag,
                ctaLabel: 'Beli Web',
                onCta: () => onNavigateTab('home'),
              },
              {
                id: 'upload_shorts' as const,
                title: 'Upload Video Shorts (3x)',
                desc: 'Upload 3 video Shorts hari ini untuk +1 Koin.',
                progress: shortsUploadedToday,
                target: 3,
                claimed: Boolean(ms?.claimedUploadShorts),
                Icon: PlaySquare,
                ctaLabel: 'Upload Video',
                onCta: () => onNavigateTab('shorts'),
              },
              {
                id: 'promote_web' as const,
                title: 'Promosi Web (1x)',
                desc: 'Dapat +100 Poin promosi & +1 Koin misi.',
                progress: webPromotedToday,
                target: 1,
                claimed: Boolean(ms?.claimedPromoteWeb),
                Icon: Megaphone,
                ctaLabel: 'Promosi Web',
                onCta: () => (onOpenPromoAd ? onOpenPromoAd() : onNavigateTab('home')),
              },
            ]
          ).map(({ id, title, desc, progress, target, claimed, Icon, ctaLabel, onCta }) => {
            const pct = Math.min(100, Math.round((progress / target) * 100));
            const ready = progress >= target && !claimed;
            return (
              <div
                key={id}
                className="rounded-xl bg-black/45 border border-white/10 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-amber-400/15 text-amber-400 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-white leading-tight">
                          {title}
                        </p>
                        <p className="text-[11px] font-bold text-emerald-400 tabular-nums">
                          +1 Koin ({formatRupiah(coinValueRp)})
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-slate-300 tabular-nums shrink-0">
                      {Math.min(progress, target)}/{target}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{desc}</p>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        claimed ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!ready && !claimed && (
                    <button
                      type="button"
                      onClick={onCta}
                      className="flex-1 h-8 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-white text-[11px] font-semibold"
                    >
                      {ctaLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!ready || claimingCoinId === id}
                    onClick={() => handleClaimCoin(id)}
                    className={`flex-1 h-8 rounded-lg text-[11px] font-bold transition-colors ${
                      claimed
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 cursor-default'
                        : ready
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-white/10 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {claimed
                      ? 'Diklaim ✓'
                      : claimingCoinId === id
                      ? 'Mengklaim...'
                      : 'Klaim +1 Koin'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Tile Detail Strip */}
      {activeTile === 'daily' && (
        <div className="rounded-2xl bg-[#16181F] border border-amber-400/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-sm text-white">
              Daily Check-in · Streak {streakDays} Hari
            </p>
            <p className="text-xs text-slate-300 mt-0.5">
              Klaim absen harian untuk mendapat +150 Poin & bonus Rp 5.000 ke Dompet NEXIO.
            </p>
          </div>
          <button
            type="button"
            disabled={claimedDaily}
            onClick={onClaimDaily}
            className={`h-10 px-5 rounded-full font-bold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 ${
              claimedDaily
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
            }`}
          >
            {claimedDaily ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Sudah Klaim Hari Ini
              </>
            ) : (
              'Klaim Check-in Sekarang'
            )}
          </button>
        </div>
      )}

      {activeTile === 'misi' && (
        <div className="rounded-2xl bg-[#16181F] border border-amber-400/30 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { title: 'Tonton 3 Video Shorts', pts: 150 },
            { title: 'Bagikan 1 Produk ke Teman', pts: 200 },
            { title: 'Lamar 1 Proyek Freelance', pts: 300 },
          ].map((m) => {
            const isClaimed = completedMissionIds.includes(m.title);
            return (
              <div
                key={m.title}
                className="rounded-xl bg-black/40 border border-white/10 p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{m.title}</p>
                  <p className="text-[11px] text-amber-400 font-bold tabular-nums">+{m.pts} Poin</p>
                </div>
                <button
                  type="button"
                  disabled={isClaimed}
                  onClick={() => onCompleteMission(m.title, m.pts)}
                  className={`px-3 h-8 rounded-lg text-xs font-bold shrink-0 ${
                    isClaimed
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  {isClaimed ? 'Selesai ✓' : 'Klaim'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {activeTile === 'creator' && (
        <div className="rounded-2xl bg-[#16181F] border border-amber-400/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-display font-bold text-sm text-white">Creator Shorts Bonus</p>
              <span className="px-2 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/30 text-[11px] font-bold text-amber-300 tabular-nums">
                {uploadedShortsCount} Video Diupload
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Upload video Shorts pertamamu untuk membuka bonus kreator +250 Poin & aktifkan estimasi iklan.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('shorts')}
              className="h-9 px-3.5 rounded-xl border border-white/20 text-white hover:bg-white/10 text-xs font-semibold whitespace-nowrap"
            >
              Upload Shorts
            </button>
            {(() => {
              const claimed = claimedAchievementIds.includes('ach-first-short');
              const ready = uploadedShortsCount >= 1 && !claimed;
              return (
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => onClaimAchievement('ach-first-short', 'Kreator Pemula', 250)}
                  className={`h-9 px-4 rounded-xl text-xs font-bold whitespace-nowrap ${
                    claimed
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : ready
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-white/10 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {claimed ? 'Bonus Diklaim ✓' : 'Klaim +250 Poin'}
                </button>
              );
            })()}
          </div>
        </div>
      )}

      {activeTile === 'shopping' && (
        <div className="rounded-2xl bg-[#16181F] border border-amber-400/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-display font-bold text-sm text-white">Shopping Cashback & Poin</p>
              <span className="px-2 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/30 text-[11px] font-bold text-amber-300 tabular-nums">
                {ordersCount} Pesanan Selesai
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Setiap pembelian produk digital otomatis memberi +150 Poin, plus bonus ekstra +200 Poin untuk pesanan pertamamu.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('home')}
              className="h-9 px-3.5 rounded-xl border border-white/20 text-white hover:bg-white/10 text-xs font-semibold whitespace-nowrap"
            >
              Belanja Sekarang
            </button>
            {(() => {
              const claimed = claimedAchievementIds.includes('ach-first-order');
              const ready = ordersCount >= 1 && !claimed;
              return (
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => onClaimAchievement('ach-first-order', 'Pembeli Digital Aktif', 200)}
                  className={`h-9 px-4 rounded-xl text-xs font-bold whitespace-nowrap ${
                    claimed
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : ready
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-white/10 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {claimed ? 'Bonus Diklaim ✓' : 'Klaim +200 Poin'}
                </button>
              );
            })()}
          </div>
        </div>
      )}

      {activeTile === 'achievement' && (
        <div className="rounded-2xl bg-[#16181F] border border-amber-400/30 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {achievements.map((ach) => {
            const isClaimed = claimedAchievementIds.includes(ach.id);
            const canClaim = ach.done && !isClaimed;
            return (
              <div
                key={ach.id}
                className="rounded-xl bg-black/45 border border-white/10 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-white truncate">{ach.title}</p>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/10 text-slate-300 tabular-nums shrink-0">
                      {ach.progressLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">{ach.desc}</p>
                  <p className="text-[11px] font-bold text-amber-400 tabular-nums">+{ach.points} Poin</p>
                </div>
                <button
                  type="button"
                  disabled={!canClaim}
                  onClick={() => onClaimAchievement(ach.id, ach.title, ach.points)}
                  className={`px-3 h-8 rounded-lg text-xs font-bold shrink-0 ${
                    isClaimed
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : canClaim
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-white/10 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isClaimed ? 'Diklaim ✓' : canClaim ? 'Klaim' : 'Belum'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Program Referal Akun Nomor HP */}
      <div
        className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          activeTile === 'referral'
            ? 'bg-[#1D1B11] border-amber-400'
            : 'bg-[#16181F] border-amber-400/25'
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
              <Users className="w-3.5 h-3.5" />
              Program Referal NEXIO
            </span>
            {currentUser && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 tabular-nums">
                {currentUser.referralCount} Teman Bergabung
              </span>
            )}
          </div>
          {currentUser ? (
            <p className="text-xs text-slate-300 leading-relaxed">
              Bagikan kode unikmu ke teman saat mereka daftar pakai Nomor HP. Kalian berdua dapat{' '}
              <strong className="text-amber-300">+Rp 10.000 & +500 Poin</strong>!
            </p>
          ) : (
            <p className="text-xs text-slate-300 leading-relaxed">
              Daftar pakai Nomor HP untuk punya <strong className="text-amber-300">Kode Referal unik</strong> sendiri dan dapat bonus Rp 10.000 tiap teman bergabung.
            </p>
          )}
        </div>

        {currentUser ? (
          <div className="flex items-center gap-2 shrink-0">
            <div className="px-3 h-10 rounded-xl bg-black/50 border border-amber-400/40 flex items-center justify-center font-mono font-extrabold text-sm text-amber-400 tracking-wider">
              {currentUser.referralCode}
            </div>
            <button
              type="button"
              onClick={() => onCopyReferral(currentUser.referralCode)}
              className="h-10 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              Salin
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="h-9 px-3.5 rounded-xl border border-white/20 text-white hover:bg-white/10 font-semibold text-xs whitespace-nowrap"
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs whitespace-nowrap"
            >
              Daftar Pakai No. HP
            </button>
          </div>
        )}
      </div>

      {/* Row 3: Shorts Rewards & Monetisasi 55% / 45% */}
      <section className="rounded-2xl bg-gradient-to-br from-[#16181F] via-[#1B1912] to-[#3B2A06] border border-amber-400/35 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-3 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center">
                <PlaySquare className="w-4 h-4" />
              </div>
              <h2 className="font-display font-bold text-lg sm:text-xl text-white">
                Shorts Rewards &amp; Monetisasi
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  isMonetActive
                    ? 'bg-emerald-400 text-slate-950'
                    : isMonetSuspended
                    ? 'bg-red-500/20 text-red-300 border border-red-400/30'
                    : 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                }`}
              >
                {isMonetActive && <Check className="w-3 h-3 stroke-[3]" />}
                {isMonetActive
                  ? 'Aktif Otomatis'
                  : isMonetSuspended
                  ? 'Dijeda Admin'
                  : isMonetEligible
                  ? 'Siap Aktif'
                  : 'Menuju Syarat'}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-200">
              Bagi hasil setiap 1 iklan <strong>sesudah monetisasi aktif</strong>:{' '}
              <strong className="text-emerald-400">Kreator {creatorSharePct}%</strong> ·{' '}
              <strong className="text-amber-400">NEXIO {platformSharePct}%</strong>. Saat syarat
              terpenuhi, monetisasi otomatis aktif dan langsung menghasilkan uang ke Dompet NEXIO.
            </p>

            {/* 55% / 45% Revenue Split Visual Bar */}
            <div className="rounded-xl bg-black/50 border border-white/10 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold tabular-nums">
                <span className="text-emerald-400">
                  Kreator {creatorSharePct}% ({formatRupiah(perAdCreator)} / iklan)
                </span>
                <span className="text-amber-400">
                  NEXIO {platformSharePct}% ({formatRupiah(perAdPlatform)} / iklan)
                </span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden flex bg-white/10">
                <div
                  className="bg-emerald-400 transition-all"
                  style={{ width: `${creatorSharePct}%` }}
                />
                <div
                  className="bg-amber-400 transition-all"
                  style={{ width: `${platformSharePct}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400 tabular-nums">
                Tarif saat ini: {formatRupiah(adRate)} / 1 iklan tayang · Per 1.000 iklan: Kreator{' '}
                {formatRupiah(Math.floor((adRate * 1000 * creatorSharePct) / 100))} &amp; NEXIO{' '}
                {formatRupiah(adRate * 1000 - Math.floor((adRate * 1000 * creatorSharePct) / 100))}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
              <div className="rounded-xl bg-black/45 border border-white/10 p-2 sm:p-3 text-center space-y-1">
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 mx-auto" />
                <p className="text-[10px] sm:text-[11px] text-slate-300">Syarat Follower</p>
                <p className="font-display font-extrabold text-xs sm:text-base text-amber-400 tabular-nums">
                  {followersCount.toLocaleString('id-ID')} / {minFollowers.toLocaleString('id-ID')}
                </p>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full"
                    style={{ width: `${followerPct}%` }}
                  />
                </div>
                {onOpenBuyFollowers && (
                  <button
                    type="button"
                    onClick={onOpenBuyFollowers}
                    className="mt-1 text-[10px] font-bold text-amber-300 hover:underline"
                  >
                    + Tambah Pengikut
                  </button>
                )}
              </div>
              <div className="rounded-xl bg-black/45 border border-white/10 p-2 sm:p-3 text-center space-y-1">
                <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 mx-auto" />
                <p className="text-[10px] sm:text-[11px] text-slate-300">Syarat Viewers</p>
                <p className="font-display font-extrabold text-xs sm:text-base text-amber-400 tabular-nums">
                  {totalViewsCount.toLocaleString('id-ID')} / {minViews.toLocaleString('id-ID')}
                </p>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full"
                    style={{ width: `${viewsPct}%` }}
                  />
                </div>
              </div>
              <div className="rounded-xl bg-black/45 border border-white/10 p-2 sm:p-3 text-center space-y-1">
                <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 mx-auto" />
                <p className="text-[10px] sm:text-[11px] text-slate-300">Iklan Monet</p>
                <p className="font-display font-extrabold text-xs sm:text-base text-emerald-400 tabular-nums">
                  {adsAfterMonet.toLocaleString('id-ID')} iklan
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {isMonetActive ? 'Menghasilkan' : 'Belum dihitung'}
                </p>
              </div>
            </div>

            {/* Post-monetization live earnings breakdown */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 text-center">
              <div className="rounded-xl bg-black/40 border border-white/10 p-2">
                <p className="text-[10px] text-slate-400">Kotor Sesudah Monet</p>
                <p className="text-xs sm:text-sm font-bold text-white tabular-nums mt-0.5">
                  {formatRupiah(grossAfterMonet)}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/25 p-2">
                <p className="text-[10px] text-emerald-300">Kreator ({creatorSharePct}%)</p>
                <p className="text-xs sm:text-sm font-bold text-emerald-400 tabular-nums mt-0.5">
                  {formatRupiah(creatorEarned)}
                </p>
              </div>
              <div className="rounded-xl bg-amber-400/10 border border-amber-400/25 p-2">
                <p className="text-[10px] text-amber-300">NEXIO ({platformSharePct}%)</p>
                <p className="text-xs sm:text-sm font-bold text-amber-400 tabular-nums mt-0.5">
                  {formatRupiah(platformEarned)}
                </p>
              </div>
            </div>
          </div>

          <div className="hidden sm:flex flex-col items-center gap-2 shrink-0">
            <ClapperboardCoinsArtwork />
            {currentUser && onCheckMonetization && (
              <button
                type="button"
                disabled={checkingMonet}
                onClick={async () => {
                  setCheckingMonet(true);
                  await onCheckMonetization();
                  setCheckingMonet(false);
                }}
                className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-amber-300 whitespace-nowrap"
              >
                {checkingMonet ? 'Mengecek...' : 'Cek Status Otomatis'}
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-black/55 border border-amber-400/25 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-200 leading-relaxed">
              <strong className="text-amber-300">Penting!</strong> Hanya iklan yang tayang{' '}
              <strong>sesudah akun memenuhi syarat monetisasi</strong> yang dihitung (
              {creatorSharePct}% Kreator / {platformSharePct}% NEXIO). Pelanggaran kebijakan dapat
              menjeda monetisasi akun.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {currentUser && onCheckMonetization && (
              <button
                type="button"
                disabled={checkingMonet}
                onClick={async () => {
                  setCheckingMonet(true);
                  await onCheckMonetization();
                  setCheckingMonet(false);
                }}
                className="sm:hidden h-8 px-3 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-bold whitespace-nowrap"
              >
                {checkingMonet ? 'Mengecek...' : 'Cek Monetisasi'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="text-xs font-bold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 whitespace-nowrap"
            >
              Pelajari Aturan
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Row 4: Ringkasan Pendapatan Chart + Riwayat Reward */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Ringkasan Pendapatan */}
        <div className="lg:col-span-6 rounded-2xl bg-[#16181F] border border-white/10 p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-amber-400" />
              <h2 className="font-display font-bold text-base text-white">Ringkasan Pendapatan</h2>
            </div>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as '7d' | '30d')}
              aria-label="Rentang waktu pendapatan"
              className="bg-black/40 border border-white/15 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-400"
            >
              <option value="7d">7 Hari Terakhir</option>
              <option value="30d">30 Hari Terakhir</option>
            </select>
          </div>

          <div className="flex flex-wrap items-baseline gap-2.5">
            <p className="font-display font-extrabold text-2xl sm:text-3xl text-white tabular-nums">
              {formatRupiah(earningsTotal)}
            </p>
            <span
              className={`text-xs font-bold tabular-nums ${
                currentUser
                  ? creatorEarned > 0
                    ? 'text-emerald-400'
                    : 'text-slate-400'
                  : 'text-amber-300'
              }`}
            >
              {currentUser
                ? creatorEarned > 0
                  ? 'Aktif'
                  : 'Belum ada iklan'
                : 'Simulasi'}
            </span>
          </div>

          {/* Crisp SVG Area Chart */}
          <div className="pt-1">
            <svg viewBox="0 0 320 96" className="w-full h-24 overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="earnArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FACC15" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="80" x2="320" y2="80" stroke="#334155" strokeDasharray="3 3" />
              <line x1="0" y1="45" x2="320" y2="45" stroke="#1E293B" strokeDasharray="3 3" />
              {(() => {
                const coords = chartPoints.map((val, i) => ({
                  x: 14 + i * 48,
                  y: 82 - val * 0.85,
                }));
                const lineD = coords
                  .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
                  .join(' ');
                const areaD = `${lineD} L ${coords[coords.length - 1].x} 82 L ${coords[0].x} 82 Z`;
                return (
                  <>
                    <path d={areaD} fill="url(#earnArea)" />
                    <path
                      d={lineD}
                      fill="none"
                      stroke="#FACC15"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {coords.map((pt, idx) => (
                      <circle key={idx} cx={pt.x} cy={pt.y} r="3.5" fill="#FACC15" />
                    ))}
                  </>
                );
              })()}
            </svg>
            <div className="grid grid-cols-7 text-center text-[11px] text-slate-400 mt-1">
              {chartDays.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Riwayat Reward */}
        <div className="lg:col-span-6 rounded-2xl bg-[#16181F] border border-white/10 p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-amber-400" />
              <h2 className="font-display font-bold text-base text-white">Riwayat Reward</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAllHistory((s) => !s)}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1"
            >
              {showAllHistory ? 'Tampilkan Ringkas' : 'Lihat Semua'}
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="divide-y divide-white/10">
            {(showAllHistory ? rewardHistory : rewardHistory.slice(0, 4)).map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      item.kind === 'voucher'
                        ? 'bg-amber-400/20 text-amber-400'
                        : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {item.kind === 'voucher' ? (
                      <Gift className="w-4 h-4" />
                    ) : (
                      <PlaySquare className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-400">{item.timestamp}</p>
                  </div>
                </div>
                <span
                  className={`text-xs sm:text-sm font-bold tabular-nums shrink-0 ${
                    item.isPositive ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {item.displayDelta}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Row 5: Cara Mendapatkan Reward + Tips Bar */}
      <section className="rounded-2xl bg-[#16181F] border border-white/10 p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Gift className="w-4 h-4 text-amber-400" />
          <h2 className="font-display font-bold text-base text-white">Cara Mendapatkan Reward</h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { num: 1, title: 'Upload Video Shorts Berkualitas', Icon: PlaySquare },
            {
              num: 2,
              title: `Capai ${minFollowers.toLocaleString('id-ID')} Follower & ${minViews.toLocaleString('id-ID')} Viewers`,
              Icon: Users,
            },
            { num: 3, title: 'Aktifkan Monetisasi dan Dapatkan Penghasilan', Icon: Coins },
            { num: 4, title: 'Tingkatkan Aktivitas untuk Reward Lebih Besar', Icon: Trophy },
          ].map(({ num, title, Icon }) => (
            <div
              key={num}
              className="rounded-xl bg-black/40 border border-white/10 p-3.5 text-center space-y-2"
            >
              <span className="w-6 h-6 mx-auto rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center tabular-nums">
                {num}
              </span>
              <Icon className="w-6 h-6 text-amber-400 mx-auto" />
              <p className="text-xs font-medium text-slate-200 leading-snug">{title}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-amber-400 text-slate-950 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5 font-extrabold shrink-0">
            <Lightbulb className="w-4 h-4" />
            <span>Tips Agar Reward Maksimal:</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
            <span>✓ Buat konten yang menarik dan original</span>
            <span>✓ Ikuti aturan komunitas NEXIO</span>
            <span>✓ Hindari pelanggaran hak cipta dan spam</span>
          </div>
        </div>
      </section>

      {/* Row 6: Penukaran Koin <-> Saldo (1 Minggu Sekali, Khusus Hari Minggu, Admin 5%) + Voucher Poin */}
      <section id="reward-vouchers-section" className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#16181F] via-[#171610] to-[#261E07] border border-amber-400/40 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5 text-amber-400" />
                Tukar Koin ↔ Saldo Dompet
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Nilai <strong>1 Koin = {formatRupiah(coinValueRp)}</strong> ·{' '}
                Potongan admin otomatis <strong>{exchangeFeePct}%</strong> ·{' '}
                <strong>{sundayOnly ? '1x seminggu khusus Hari Minggu' : '1x per minggu'}</strong>
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                alreadyExchangedThisWeek
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/35'
                  : exchangeWindowOpen
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                  : 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              {alreadyExchangedThisWeek
                ? 'Sudah Ditukar Minggu Ini'
                : exchangeWindowOpen
                ? 'Penukaran Dibuka Hari Ini'
                : `Buka ${nextSundayText}`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-black/50 border border-white/10 max-w-sm">
            <button
              type="button"
              onClick={() => {
                setExchangeDir('coin_to_saldo');
                setExchangeInput('10');
                setExchangeMsg(null);
              }}
              className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                exchangeDir === 'coin_to_saldo'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Koin → Saldo
            </button>
            <button
              type="button"
              onClick={() => {
                setExchangeDir('saldo_to_coin');
                setExchangeInput('1000');
                setExchangeMsg(null);
              }}
              className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                exchangeDir === 'saldo_to_coin'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Saldo → Koin
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-6 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <label className="font-semibold">
                  {exchangeDir === 'coin_to_saldo' ? 'Jumlah Koin Ditukar' : 'Nominal Saldo (Rp)'}
                </label>
                <span className="tabular-nums text-amber-300 font-semibold">
                  {exchangeDir === 'coin_to_saldo'
                    ? `Tersedia: ${coins.toLocaleString('id-ID')} Koin`
                    : `Saldo: ${formatRupiah(walletBalance)}`}
                </span>
              </div>
              <input
                type="number"
                min={exchangeDir === 'coin_to_saldo' ? 1 : minSaldoForOneCoin}
                value={exchangeInput}
                onChange={(e) => {
                  setExchangeInput(e.target.value);
                  setExchangeMsg(null);
                }}
                placeholder={exchangeDir === 'coin_to_saldo' ? 'Contoh: 10' : 'Contoh: 1000'}
                className="w-full h-11 px-3.5 rounded-xl bg-black/50 border border-white/15 text-white font-bold text-sm tabular-nums focus:outline-none focus:border-amber-400"
              />
              <div className="flex flex-wrap gap-1.5">
                {(exchangeDir === 'coin_to_saldo'
                  ? [1, 10, 50, 100]
                  : [1000, 5000, 10000, 25000]
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setExchangeInput(String(preset))}
                    className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-slate-200 tabular-nums"
                  >
                    {exchangeDir === 'coin_to_saldo' ? `${preset} Koin` : formatRupiah(preset)}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-6 rounded-xl bg-black/50 border border-white/10 p-3.5 space-y-2 text-xs tabular-nums">
              {exchangeDir === 'coin_to_saldo' ? (
                <>
                  <div className="flex justify-between text-slate-300">
                    <span>Nilai Kotor ({parsedExAmt} × {formatRupiah(coinValueRp)})</span>
                    <span className="font-semibold text-white">{formatRupiah(c2sGrossRp)}</span>
                  </div>
                  <div className="flex justify-between text-rose-300">
                    <span>Potongan Admin ({exchangeFeePct}%)</span>
                    <span className="font-semibold">- {formatRupiah(c2sFeeRp)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-white/10 text-sm">
                    <span className="font-bold text-white">Saldo Bersih Masuk</span>
                    <span className="font-extrabold text-emerald-400">{formatRupiah(c2sNetRp)}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between text-slate-300">
                    <span>Nominal Saldo Dipotong</span>
                    <span className="font-semibold text-white">{formatRupiah(parsedExAmt)}</span>
                  </div>
                  <div className="flex justify-between text-rose-300">
                    <span>Potongan Admin ({exchangeFeePct}%)</span>
                    <span className="font-semibold">- {formatRupiah(s2cFeeRp)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Nilai Bersih Konversi</span>
                    <span className="font-semibold text-white">{formatRupiah(s2cNetRp)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-white/10 text-sm">
                    <span className="font-bold text-white">Koin Diterima</span>
                    <span className="font-extrabold text-emerald-400">
                      {s2cCoinsOut.toLocaleString('id-ID')} Koin
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {exchangeMsg && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs border ${
                exchangeMsg.kind === 'ok'
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-500/35 text-rose-200'
              }`}
            >
              {exchangeMsg.text}
            </div>
          )}

          {!currentUser ? (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm"
            >
              Masuk untuk Menukar Koin &amp; Saldo
            </button>
          ) : (
            <button
              type="button"
              disabled={
                exchangeBusy ||
                !exchangeWindowOpen ||
                alreadyExchangedThisWeek ||
                parsedExAmt <= 0 ||
                (exchangeDir === 'coin_to_saldo'
                  ? parsedExAmt > coins
                  : parsedExAmt > walletBalance || s2cCoinsOut < 1)
              }
              onClick={handleDoExchange}
              className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-bold text-xs sm:text-sm transition-colors"
            >
              {exchangeBusy
                ? 'Memproses Penukaran...'
                : alreadyExchangedThisWeek
                ? 'Sudah Menukar Minggu Ini (Kembali Minggu Depan)'
                : !exchangeWindowOpen
                ? `Penukaran Ditutup · Buka Khusus ${nextSundayText}`
                : exchangeDir === 'coin_to_saldo'
                ? `Tukar ${parsedExAmt} Koin → ${formatRupiah(c2sNetRp)}`
                : `Tukar ${formatRupiah(parsedExAmt)} → ${s2cCoinsOut} Koin`}
            </button>
          )}
        </div>

        <h2 className="font-display font-bold text-lg text-white pt-1">Tukar Poin Voucher NEXIO</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {REWARD_VOUCHERS.map((v) => {
            const isRedeemed = redeemedVoucherIds.includes(v.id);
            const canAfford = points >= v.costPoints;
            return (
              <div
                key={v.id}
                className="rounded-2xl bg-[#16181F] border border-white/10 p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400 tabular-nums">
                      {v.costPoints.toLocaleString('id-ID')} Poin
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-white">{v.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{v.description}</p>
                </div>

                {isRedeemed ? (
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-center">
                    <p className="text-xs font-bold text-emerald-300">
                      Ditukar · Kode: {v.code}
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onRedeemVoucher(v)}
                    className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold text-xs transition-colors"
                  >
                    {canAfford ? 'Tukar Poin Sekarang' : 'Poin Belum Cukup'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Rules Modal */}
      {rulesOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16181F] text-white border border-white/15 w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Aturan Monetisasi Shorts</h3>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2.5 text-xs text-slate-200 leading-relaxed">
              <li>
                1. Syarat monetisasi otomatis:{' '}
                <strong>{minFollowers.toLocaleString('id-ID')} follower</strong> &amp;{' '}
                <strong>{minViews.toLocaleString('id-ID')} total viewers</strong>. Begitu terpenuhi,
                monetisasi aktif otomatis.
              </li>
              <li>
                2. Bagi hasil setiap 1 iklan <strong>sesudah monetisasi</strong>:{' '}
                <strong className="text-emerald-400">Kreator {creatorSharePct}%</strong> dan{' '}
                <strong className="text-amber-400">NEXIO {platformSharePct}%</strong>.
              </li>
              <li>
                3. Pendapatan bagian kreator otomatis masuk ke Dompet NEXIO dan dapat ditarik
                melalui persetujuan Admin.
              </li>
              <li>4. Konten harus orisinal, tanpa spam, klik palsu, atau pelanggaran hak cipta.</li>
            </ul>
            <button
              type="button"
              onClick={() => setRulesOpen(false)}
              className="w-full h-10 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
