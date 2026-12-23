import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Ban,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock,
  Coins,
  CreditCard,
  Crown,
  Eye,
  EyeOff,
  FileArchive,
  Flame,
  Gamepad2,
  Gift,
  History,
  Home,
  ImagePlus,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Pencil,
  PlaySquare,
  Plus,
  QrCode,
  RefreshCw,
  Rocket,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  AdminCustomerOrder,
  AdminAuditLog,
  AdminBroadcast,
  AdminUserRecord,
  AdRevenueLog,
  CategoryId,
  FollowerPackage,
  FollowerPurchaseLog,
  FreelanceJob,
  GameCatalogItem,
  GameTopUpOrder,
  GameTopUpPackage,
  GameTopUpSettings,
  PlatformSettings,
  ProductDeliverableFile,
  ProductItem,
  ShortItem,
  TelecomOperator,
  TelecomPackage,
  TelecomPackageType,
  WalletTopUpRequest,
  WalletTransaction,
  WithdrawalRequest,
} from '../types/nexio';
import { CATEGORIES, DEFAULT_GAME_TOPUP_SETTINGS, formatRupiah } from '../data/mockCatalog';
import { AdminGameTopUpSection } from './AdminGameTopUpSection';
import { AdminWalletTopUpSection } from './AdminWalletTopUpSection';
import { GoldActivityChart } from './AdminCharts';
import {
  AdminGuideModal,
  AdminReportsSection,
  AdminSecuritySection,
  AdminSettingsSection,
  AdminTransactionsSection,
} from './AdminExtraSections';

import { AdminWebOrdersSection } from './AdminWebOrdersSection';

const ACCEPTED_WEB_FILE_EXTENSIONS =
  '.zip,.rar,.7z,.tar,.gz,.html,.htm,.css,.js,.ts,.tsx,.jsx,.json,.txt,.md,.pdf,.svg,.png,.jpg,.jpeg,.webp,.xml,.sql,.csv';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface AdminConsoleProps {
  open: boolean;
  onClose: () => void;
  onPlatformUpdated: () => void;
  onOpenEmergencyAdmin?: () => void;
}

type AdminSection =
  | 'overview'
  | 'users'
  | 'transactions'
  | 'catalog'
  | 'games'
  | 'wallet'
  | 'withdrawals'
  | 'topups'
  | 'telecom'
  | 'referral'
  | 'jobs'
  | 'monetization'
  | 'content'
  | 'reports'
  | 'settings'
  | 'security';

interface GlobalTransaction extends WalletTransaction {
  userName: string;
  userPhone: string;
}

interface DashboardPayload {
  stats: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    totalBalance: number;
    totalPoints: number;
    totalReferrals: number;
    totalProducts: number;
    totalJobs: number;
    totalBosJobs?: number;
    totalJobPostingFees?: number;
    totalJobApplications?: number;
    totalSalariesPaid?: number;
    totalShorts: number;
    totalTelecomPackages?: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalsAmount: number;
    pendingTopUpsCount?: number;
    pendingTopUpsAmount?: number;
    pendingGameOrdersCount?: number;
    awaitingQrisGameOrdersCount?: number;
    pendingGameOrdersAmount?: number;
    pendingWebOrdersCount?: number;
    totalWebOrdersCount?: number;
    monetizedCreatorsCount?: number;
    totalAdsAfterMonetization?: number;
    totalGrossAdRevenue?: number;
    totalCreatorAdEarnings?: number;
    totalPlatformAdRevenue?: number;
  };
  users: AdminUserRecord[];
  settings: PlatformSettings;
  products: ProductItem[];
  jobs: FreelanceJob[];
  shorts: ShortItem[];
  telecomPackages: TelecomPackage[];
  followerPackages?: FollowerPackage[];
  followerPurchaseLogs?: FollowerPurchaseLog[];
  games?: GameCatalogItem[];
  gameTopUpPackages?: GameTopUpPackage[];
  gameTopUpOrders?: GameTopUpOrder[];
  gameTopUpSettings?: GameTopUpSettings;
  customerOrders?: AdminCustomerOrder[];
  broadcasts: AdminBroadcast[];
  withdrawals: WithdrawalRequest[];
  topUpRequests?: WalletTopUpRequest[];
  adRevenueLogs?: AdRevenueLog[];
  auditLogs: AdminAuditLog[];
  recentTransactions: GlobalTransaction[];
}

const TELECOM_OPERATORS: TelecomOperator[] = [
  'Semua',
  'Telkomsel',
  'Indosat',
  'XL',
  'Axis',
  'Tri',
  'Smartfren',
];

const JOB_CATEGORIES: FreelanceJob['category'][] = [
  'Web Developer',
  'Desain Grafis',
  'Editor Video',
  'Penulis Konten',
  'Digital Marketing',
  'Admin Online',
];

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  open,
  onClose,
  onPlatformUpdated,
  onOpenEmergencyAdmin,
}) => {
  // Admin session token held strictly in React memory
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [primaryAdminLocked, setPrimaryAdminLocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [section, setSection] = useState<AdminSection>('overview');
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loadingDash, setLoadingDash] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [navSearch, setNavSearch] = useState('');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [catalogSubTab, setCatalogSubTab] = useState<'orders' | 'products'>('orders');

  // Withdrawals filter & reject modal
  const [wdFilter, setWdFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [wdBusyId, setWdBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<WithdrawalRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // User management filters & modals
  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [detailTarget, setDetailTarget] = useState<AdminUserRecord | null>(null);
  const [balanceTarget, setBalanceTarget] = useState<AdminUserRecord | null>(null);
  const [balanceDeltaStr, setBalanceDeltaStr] = useState('');
  const [pointsDeltaStr, setPointsDeltaStr] = useState('');
  const [balanceReason, setBalanceReason] = useState('');
  const [resetTarget, setResetTarget] = useState<AdminUserRecord | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<PlatformSettings | null>(null);

  // Catalog add forms
  const [prodTitle, setProdTitle] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState<CategoryId>('produk-digital');
  const [prodDesc, setProdDesc] = useState('');
  const [prodFeatured, setProdFeatured] = useState(true);
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [prodDeliverable, setProdDeliverable] = useState<ProductDeliverableFile | null>(null);
  const [uploadingAddMedia, setUploadingAddMedia] = useState(false);

  // Edit existing product modal
  const [editProductTarget, setEditProductTarget] = useState<ProductItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState<CategoryId>('produk-digital');
  const [editDesc, setEditDesc] = useState('');
  const [editFeatured, setEditFeatured] = useState(true);
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editDeliverable, setEditDeliverable] = useState<ProductDeliverableFile | null>(null);
  const [uploadingEditMedia, setUploadingEditMedia] = useState(false);
  const [savingEditProduct, setSavingEditProduct] = useState(false);

  const [jobTitle, setJobTitle] = useState('');
  const [jobBudget, setJobBudget] = useState('');
  const [jobCategory, setJobCategory] = useState<FreelanceJob['category']>('Web Developer');
  const [jobDesc, setJobDesc] = useState('');
  const [jobFilter, setJobFilter] = useState<'all' | 'bos' | 'admin'>('all');
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  // Broadcast form
  const [bcTitle, setBcTitle] = useState('');
  const [bcBody, setBcBody] = useState('');

  // Pulsa & Paket Data manager state
  const [telecomFilter, setTelecomFilter] = useState<'all' | TelecomPackageType>('all');
  const [tcType, setTcType] = useState<TelecomPackageType>('data');
  const [tcOperator, setTcOperator] = useState<TelecomOperator>('Semua');
  const [tcLabel, setTcLabel] = useState('');
  const [tcSubtitle, setTcSubtitle] = useState('');
  const [tcValidity, setTcValidity] = useState('30 Hari');
  const [tcTag, setTcTag] = useState('Kuota Utama');
  const [tcQuotaGb, setTcQuotaGb] = useState('');
  const [tcPrice, setTcPrice] = useState('');
  const [tcOriginalPrice, setTcOriginalPrice] = useState('');
  const [tcDesc, setTcDesc] = useState('');
  const [tcBenefits, setTcBenefits] = useState('');
  const [savingTelecom, setSavingTelecom] = useState(false);

  // Edit Pulsa & Data package modal state
  const [editTelecomTarget, setEditTelecomTarget] = useState<TelecomPackage | null>(null);
  const [editTcType, setEditTcType] = useState<TelecomPackageType>('data');
  const [editTcOperator, setEditTcOperator] = useState<TelecomOperator>('Semua');
  const [editTcLabel, setEditTcLabel] = useState('');
  const [editTcSubtitle, setEditTcSubtitle] = useState('');
  const [editTcValidity, setEditTcValidity] = useState('');
  const [editTcTag, setEditTcTag] = useState('');
  const [editTcQuotaGb, setEditTcQuotaGb] = useState('');
  const [editTcPrice, setEditTcPrice] = useState('');
  const [editTcOriginalPrice, setEditTcOriginalPrice] = useState('');
  const [editTcDesc, setEditTcDesc] = useState('');
  const [editTcBenefits, setEditTcBenefits] = useState('');
  const [editTcActive, setEditTcActive] = useState(true);
  const [savingEditTelecom, setSavingEditTelecom] = useState(false);

  // Creator monetization modal state
  const [monetSubTab, setMonetSubTab] = useState<'split' | 'followers'>('split');
  const [monetTarget, setMonetTarget] = useState<AdminUserRecord | null>(null);
  const [monetFollowers, setMonetFollowers] = useState('0');
  const [monetViews, setMonetViews] = useState('0');
  const [monetActive, setMonetActive] = useState(false);
  const [savingMonet, setSavingMonet] = useState(false);
  const [adCountInput, setAdCountInput] = useState('10');

  // Follower package manager state
  const [folLabel, setFolLabel] = useState('');
  const [folCount, setFolCount] = useState('');
  const [folPrice, setFolPrice] = useState('');
  const [folOriginalPrice, setFolOriginalPrice] = useState('');
  const [folTag, setFolTag] = useState('Populer');
  const [folDesc, setFolDesc] = useState('');
  const [savingFol, setSavingFol] = useState(false);

  const [editFolTarget, setEditFolTarget] = useState<FollowerPackage | null>(null);
  const [editFolLabel, setEditFolLabel] = useState('');
  const [editFolCount, setEditFolCount] = useState('');
  const [editFolPrice, setEditFolPrice] = useState('');
  const [editFolOriginalPrice, setEditFolOriginalPrice] = useState('');
  const [editFolTag, setEditFolTag] = useState('');
  const [editFolDesc, setEditFolDesc] = useState('');
  const [editFolActive, setEditFolActive] = useState(true);
  const [savingEditFol, setSavingEditFol] = useState(false);
  const [adGrossOverride, setAdGrossOverride] = useState('');
  const [adSourceInput, setAdSourceInput] = useState('Settlement Iklan Shorts');
  const [recordingAd, setRecordingAd] = useState(false);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const checkStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/ops/status');
      const json = await res.json();
      setNeedsSetup(Boolean(json.needsSetup));
      setPrimaryAdminLocked(Boolean(json.primaryAdminLocked));
    } catch {
      setAuthError('Gagal memeriksa status panel admin.');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(async (token: string) => {
    setLoadingDash(true);
    try {
      const res = await fetch('/api/ops/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 423) {
        setPrimaryAdminLocked(true);
        setAdminToken(null);
        setData(null);
        setAuthError(
          'Akses Admin Utama sedang dikunci oleh Admin Darurat. Silakan buka kembali lewat Panel Admin Darurat.'
        );
        return;
      }
      if (res.status === 401 || res.status === 403) {
        setAdminToken(null);
        setData(null);
        return;
      }
      const json = (await res.json()) as DashboardPayload;
      setData(json);
      setSettingsForm(json.settings);
      setLastUpdatedAt(new Date());
    } catch {
      notify('Gagal memuat data dashboard.');
    } finally {
      setLoadingDash(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setAuthError(null);
    if (!adminToken) {
      checkStatus();
    } else {
      loadDashboard(adminToken);
    }
  }, [open, adminToken, checkStatus, loadDashboard]);

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = userSearch.trim().toLowerCase();
    return data.users.filter((u) => {
      if (userStatusFilter !== 'all' && u.status !== userStatusFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.phone.includes(q) ||
        u.referralCode.toLowerCase().includes(q)
      );
    });
  }, [data, userSearch, userStatusFilter]);

  const filteredWithdrawals = useMemo(() => {
    if (!data) return [];
    if (wdFilter === 'all') return data.withdrawals;
    return data.withdrawals.filter((w) => w.status === wdFilter);
  }, [data, wdFilter]);

  const topReferrers = useMemo(() => {
    if (!data) return [];
    return [...data.users]
      .sort((a, b) => b.referralCount - a.referralCount)
      .slice(0, 10);
  }, [data]);

  if (!open) return null;

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.length < 6) {
      setAuthError('Kata sandi admin minimal 6 karakter.');
      return;
    }
    if (passwordInput !== confirmInput) {
      setAuthError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/ops/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Gagal menyimpan kata sandi admin.');
        setAuthSubmitting(false);
        return;
      }
      setPasswordInput('');
      setConfirmInput('');
      setNeedsSetup(false);
      setAdminToken(json.token);
    } catch {
      setAuthError('Gagal terhubung ke server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/ops/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 423 || json.primaryAdminLocked) {
          setPrimaryAdminLocked(true);
        }
        setAuthError(json.error || 'Kata sandi admin salah.');
        setAuthSubmitting(false);
        return;
      }
      setPasswordInput('');
      setAdminToken(json.token);
    } catch {
      setAuthError('Gagal terhubung ke server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleApproveWithdrawal = async (w: WithdrawalRequest) => {
    if (!adminToken || wdBusyId) return;
    setWdBusyId(w.id);
    try {
      const res = await fetch(`/api/ops/withdrawals/${w.id}/approve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ adminNote: 'Dana telah ditransfer oleh Admin' }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Gagal menyetujui penarikan.');
        return;
      }
      await loadDashboard(adminToken);
      notify(`Penarikan ${w.userName} (${formatRupiah(w.amount)}) disetujui!`);
    } finally {
      setWdBusyId(null);
    }
  };

  const handleRejectWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !rejectTarget || wdBusyId) return;
    setWdBusyId(rejectTarget.id);
    try {
      const res = await fetch(`/api/ops/withdrawals/${rejectTarget.id}/reject`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          reason: rejectReason.trim() || 'Data rekening belum sesuai, saldo dikembalikan',
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Gagal menolak penarikan.');
        return;
      }
      const targetName = rejectTarget.userName;
      const targetAmount = rejectTarget.amount;
      setRejectTarget(null);
      setRejectReason('');
      await loadDashboard(adminToken);
      notify(`Penarikan ${targetName} ditolak & ${formatRupiah(targetAmount)} dikembalikan.`);
    } finally {
      setWdBusyId(null);
    }
  };

  const handleAdjustBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !balanceTarget) return;
    const balanceDelta = Number(balanceDeltaStr || 0);
    const pointsDelta = Number(pointsDeltaStr || 0);
    if (!balanceDelta && !pointsDelta) return;

    const res = await fetch(`/api/ops/users/${balanceTarget.id}/balance`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        balanceDelta,
        pointsDelta,
        reason: balanceReason.trim() || 'Penyesuaian Saldo Admin',
      }),
    });
    if (res.ok) {
      setBalanceTarget(null);
      setBalanceDeltaStr('');
      setPointsDeltaStr('');
      setBalanceReason('');
      await loadDashboard(adminToken);
      notify('Saldo & poin member berhasil diperbarui.');
    }
  };

  const handleToggleUserStatus = async (u: AdminUserRecord) => {
    if (!adminToken) return;
    const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
    const res = await fetch(`/api/ops/users/${u.id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await loadDashboard(adminToken);
      notify(
        nextStatus === 'suspended'
          ? `Akun ${u.name} ditangguhkan.`
          : `Akun ${u.name} diaktifkan kembali.`
      );
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !resetTarget || resetPasswordVal.length < 6) return;
    const res = await fetch(`/api/ops/users/${resetTarget.id}/password`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ newPassword: resetPasswordVal }),
    });
    if (res.ok) {
      notify(`Kata sandi ${resetTarget.name} berhasil direset.`);
      setResetTarget(null);
      setResetPasswordVal('');
    }
  };

  const handleDeleteUser = async (u: AdminUserRecord) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ops/users/${u.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await loadDashboard(adminToken);
      notify(`Akun ${u.name} dihapus.`);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !settingsForm) return;
    const res = await fetch('/api/ops/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      await loadDashboard(adminToken);
      onPlatformUpdated();
      const extra =
        json.autoActivatedCount > 0
          ? ` · ${json.autoActivatedCount} kreator otomatis aktif monetisasi!`
          : '';
      notify(`Pengaturan platform, monetisasi & e-wallet disimpan.${extra}`);
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || 'Gagal menyimpan pengaturan.');
    }
  };

  const openMonetModal = (u: AdminUserRecord) => {
    setMonetTarget(u);
    setMonetFollowers(String(u.monetization?.followersCount ?? 0));
    setMonetViews(String(u.monetization?.totalViewsCount ?? 0));
    setMonetActive(Boolean(u.monetization?.active));
    setAdCountInput('10');
    setAdGrossOverride('');
    setAdSourceInput('Settlement Iklan Shorts');
  };

  const handleSaveMonetization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !monetTarget) return;
    setSavingMonet(true);
    try {
      const res = await fetch(
        `/api/ops/users/${encodeURIComponent(monetTarget.id)}/monetization`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            followersCount: Math.max(0, Number(monetFollowers) || 0),
            totalViewsCount: Math.max(0, Number(monetViews) || 0),
            active: monetActive,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal menyimpan status monetisasi.');
        return;
      }
      if (json.user) {
        setMonetTarget(json.user as AdminUserRecord);
        setMonetActive(Boolean((json.user as AdminUserRecord).monetization?.active));
      }
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify(
        json.justActivated
          ? `Monetisasi ${monetTarget.name} otomatis AKTIF karena syarat terpenuhi!`
          : `Data monetisasi ${monetTarget.name} diperbarui.`
      );
    } finally {
      setSavingMonet(false);
    }
  };

  const handleRecordAdForCreator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !monetTarget) return;
    const adsCount = Math.max(1, Math.round(Number(adCountInput) || 1));
    const grossVal = adGrossOverride.trim() ? Number(adGrossOverride) : undefined;
    setRecordingAd(true);
    try {
      const res = await fetch(
        `/api/ops/users/${encodeURIComponent(monetTarget.id)}/record-ad`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            adsCount,
            grossAmount: grossVal && grossVal > 0 ? grossVal : undefined,
            source: adSourceInput.trim() || 'Settlement Iklan Shorts',
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal mencatat pendapatan iklan.');
        return;
      }
      if (json.user) {
        setMonetTarget(json.user as AdminUserRecord);
      }
      setAdGrossOverride('');
      await loadDashboard(adminToken);
      onPlatformUpdated();
      if (json.log) {
        notify(
          `Iklan tercatat! Kreator ${json.log.creatorSharePercent}%: ${formatRupiah(json.log.creatorAmount)} | NEXIO ${json.log.platformSharePercent}%: ${formatRupiah(json.log.platformAmount)}`
        );
      }
    } finally {
      setRecordingAd(false);
    }
  };

  // Follower package CRUD handlers
  const handleAddFollowerPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const countVal = Math.round(Number(folCount));
    const priceVal = Math.round(Number(folPrice));
    if (!Number.isFinite(countVal) || countVal < 10) {
      notify('Jumlah pengikut minimal 10.');
      return;
    }
    if (!Number.isFinite(priceVal) || priceVal < 1000) {
      notify('Harga paket pengikut minimal Rp 1.000.');
      return;
    }
    setSavingFol(true);
    try {
      const res = await fetch('/api/ops/follower-packages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          label: folLabel.trim() || `${countVal.toLocaleString('id-ID')} Pengikut`,
          followersCount: countVal,
          price: priceVal,
          originalPrice: folOriginalPrice.trim() ? Number(folOriginalPrice) : undefined,
          tag: folTag.trim() || undefined,
          description: folDesc.trim() || undefined,
          active: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal menambah paket pengikut.');
        return;
      }
      setFolLabel('');
      setFolCount('');
      setFolPrice('');
      setFolOriginalPrice('');
      setFolDesc('');
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify('Paket pengikut baru berhasil ditambahkan!');
    } finally {
      setSavingFol(false);
    }
  };

  const openEditFollowerModal = (pkg: FollowerPackage) => {
    setEditFolTarget(pkg);
    setEditFolLabel(pkg.label);
    setEditFolCount(String(pkg.followersCount));
    setEditFolPrice(String(pkg.price));
    setEditFolOriginalPrice(pkg.originalPrice ? String(pkg.originalPrice) : '');
    setEditFolTag(pkg.tag || '');
    setEditFolDesc(pkg.description || '');
    setEditFolActive(pkg.active);
  };

  const handleSaveEditFollowerPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editFolTarget) return;
    setSavingEditFol(true);
    try {
      const res = await fetch(
        `/api/ops/follower-packages/${encodeURIComponent(editFolTarget.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            label: editFolLabel.trim(),
            followersCount: Math.round(Number(editFolCount)),
            price: Math.round(Number(editFolPrice)),
            originalPrice: editFolOriginalPrice.trim() ? Number(editFolOriginalPrice) : null,
            tag: editFolTag.trim() || null,
            description: editFolDesc.trim(),
            active: editFolActive,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal memperbarui paket pengikut.');
        return;
      }
      setEditFolTarget(null);
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify('Paket pengikut berhasil diperbarui!');
    } finally {
      setSavingEditFol(false);
    }
  };

  const handleToggleFollowerActive = async (pkg: FollowerPackage) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ops/follower-packages/${encodeURIComponent(pkg.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ active: !pkg.active }),
    });
    if (res.ok) {
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify(`Paket ${pkg.label} ${!pkg.active ? 'diaktifkan' : 'dinonaktifkan'}.`);
    }
  };

  const handleDeleteFollowerPackage = async (pkg: FollowerPackage) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ops/follower-packages/${encodeURIComponent(pkg.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify(`Paket ${pkg.label} dihapus.`);
    }
  };

  const uploadImagesToServer = async (
    files: FileList | null,
    currentCount: number,
    onAddUrl: (url: string) => void,
    setBusy: (b: boolean) => void
  ) => {
    if (!adminToken || !files || files.length === 0) return;
    const remaining = 6 - currentCount;
    if (remaining <= 0) {
      notify('Maksimal 6 foto per produk sudah tercapai.');
      return;
    }

    const selected = Array.from(files).slice(0, remaining);
    if (files.length > remaining) {
      notify(`Hanya ${remaining} foto tambahan yang diunggah (maksimal 6 foto per produk).`);
    }

    setBusy(true);
    try {
      for (const file of selected) {
        if (file.size > 5 * 1024 * 1024) {
          notify(`Foto "${file.name}" melebihi batas 5 MB.`);
          continue;
        }
        const dataUrl = await readFileAsDataUrl(file);
        const res = await fetch('/api/ops/upload-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ dataUrl, fileName: file.name }),
        });
        const json = await res.json();
        if (!res.ok) {
          notify(json.error || `Gagal mengunggah ${file.name}`);
          continue;
        }
        if (json.url) {
          onAddUrl(json.url);
        }
      }
    } catch {
      notify('Terjadi kesalahan saat mengunggah foto produk.');
    } finally {
      setBusy(false);
    }
  };

  const uploadDeliverableToServer = async (
    file: File | null,
    onUploaded: (f: ProductDeliverableFile) => void,
    setBusy: (b: boolean) => void
  ) => {
    if (!adminToken || !file) return;
    if (file.size > 10 * 1024 * 1024) {
      notify('Ukuran file web maksimal 10 MB.');
      return;
    }
    setBusy(true);
    try {
      const dataBase64 = await readFileAsDataUrl(file);
      const res = await fetch('/api/ops/upload-file', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ fileName: file.name, dataBase64 }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Gagal mengunggah file web.');
        return;
      }
      if (json.deliverableFile) {
        onUploaded(json.deliverableFile as ProductDeliverableFile);
        notify(`File "${json.deliverableFile.fileName}" siap dilampirkan ke produk.`);
      }
    } catch {
      notify('Gagal mengunggah file web ke server.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/ops/products', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: prodTitle,
        price: Number(prodPrice),
        category: prodCategory,
        seller: 'NEXIO Official',
        description: prodDesc.trim(),
        isFeatured: prodFeatured,
        images: prodImages,
        deliverableFile: prodDeliverable ?? undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      notify(json.error || 'Gagal menambah produk.');
      return;
    }
    setProdTitle('');
    setProdPrice('');
    setProdDesc('');
    setProdFeatured(true);
    setProdImages([]);
    setProdDeliverable(null);
    await loadDashboard(adminToken);
    onPlatformUpdated();
    notify('Produk baru ditambahkan ke Marketplace.');
  };

  const openEditProductModal = (p: ProductItem) => {
    setEditProductTarget(p);
    setEditTitle(p.title);
    setEditPrice(String(p.price));
    setEditCategory(p.category);
    setEditDesc(p.description);
    setEditFeatured(Boolean(p.isFeatured));
    setEditImages(p.images ? [...p.images].slice(0, 6) : []);
    setEditDeliverable(p.deliverableFile ?? null);
  };

  const handleSaveEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editProductTarget || savingEditProduct) return;
    setSavingEditProduct(true);
    try {
      const res = await fetch(`/api/ops/products/${editProductTarget.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: editTitle.trim(),
          price: Number(editPrice),
          category: editCategory,
          description: editDesc.trim(),
          isFeatured: editFeatured,
          images: editImages.slice(0, 6),
          deliverableFile: editDeliverable === null ? null : editDeliverable,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || 'Gagal menyimpan perubahan produk.');
        return;
      }
      setEditProductTarget(null);
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify('Foto, file web & detail produk berhasil diperbarui.');
    } finally {
      setSavingEditProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ops/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify('Produk dihapus dari katalog.');
    }
  };

  const handleAddJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const budget = Number(jobBudget) || 350000;
    const res = await fetch('/api/ops/jobs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: jobTitle,
        client: 'NEXIO Partner',
        budgetMin: budget,
        budgetMax: budget,
        category: jobCategory,
        description: jobDesc.trim(),
      }),
    });
    if (res.ok) {
      setJobTitle('');
      setJobBudget('');
      setJobDesc('');
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify('Lowongan kerja baru diterbitkan.');
    }
  };

  const handleDeleteJob = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ops/jobs/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify('Lowongan dihapus.');
    }
  };

  const handleDeleteShort = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ops/shorts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify('Video Shorts dihapus dari feed.');
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/ops/broadcasts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ title: bcTitle, body: bcBody }),
    });
    if (res.ok) {
      setBcTitle('');
      setBcBody('');
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify('Pengumuman dikirim ke lonceng notifikasi semua user.');
    }
  };

  const handleDeleteBroadcast = async (id: string) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ops/broadcasts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await loadDashboard(adminToken);
      onPlatformUpdated();
    }
  };

  const handleAddTelecomPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const priceNum = Number(tcPrice);
    if (!tcLabel.trim() || !Number.isFinite(priceNum) || priceNum <= 0) {
      notify('Label paket dan harga valid wajib diisi.');
      return;
    }
    const origNum = tcOriginalPrice.trim() ? Number(tcOriginalPrice) : undefined;
    const quotaNum = tcType === 'data' && tcQuotaGb.trim() ? Number(tcQuotaGb) : undefined;
    const benefitsArr = tcBenefits
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);

    setSavingTelecom(true);
    try {
      const res = await fetch('/api/ops/telecom-packages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          type: tcType,
          operator: tcOperator,
          label: tcLabel.trim(),
          subtitle: tcSubtitle.trim() || (tcType === 'pulsa' ? `Pulsa Reguler ${tcLabel.trim()}` : `Paket Data ${tcLabel.trim()}`),
          validityLabel: tcValidity.trim() || '30 Hari',
          tag: tcTag.trim() || undefined,
          quotaGb: quotaNum !== undefined && Number.isFinite(quotaNum) ? quotaNum : undefined,
          price: Math.round(priceNum),
          originalPrice:
            origNum !== undefined && Number.isFinite(origNum) && origNum > priceNum
              ? Math.round(origNum)
              : undefined,
          description: tcDesc.trim() || undefined,
          benefits: benefitsArr.length > 0 ? benefitsArr : undefined,
          active: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal menambahkan paket.');
        return;
      }
      setTcLabel('');
      setTcSubtitle('');
      setTcQuotaGb('');
      setTcPrice('');
      setTcOriginalPrice('');
      setTcDesc('');
      setTcBenefits('');
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify(`Paket ${tcType === 'pulsa' ? 'Pulsa' : 'Data'} baru berhasil ditambahkan.`);
    } finally {
      setSavingTelecom(false);
    }
  };

  const openEditTelecomModal = (pkg: TelecomPackage) => {
    setEditTelecomTarget(pkg);
    setEditTcType(pkg.type);
    setEditTcOperator(pkg.operator);
    setEditTcLabel(pkg.label);
    setEditTcSubtitle(pkg.subtitle);
    setEditTcValidity(pkg.validityLabel);
    setEditTcTag(pkg.tag || '');
    setEditTcQuotaGb(pkg.quotaGb !== undefined ? String(pkg.quotaGb) : '');
    setEditTcPrice(String(pkg.price));
    setEditTcOriginalPrice(pkg.originalPrice !== undefined ? String(pkg.originalPrice) : '');
    setEditTcDesc(pkg.description || '');
    setEditTcBenefits((pkg.benefits || []).join('\n'));
    setEditTcActive(pkg.active);
  };

  const handleSaveEditTelecom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !editTelecomTarget) return;
    const priceNum = Number(editTcPrice);
    if (!editTcLabel.trim() || !Number.isFinite(priceNum) || priceNum <= 0) {
      notify('Label paket dan harga valid wajib diisi.');
      return;
    }
    const origNum = editTcOriginalPrice.trim() ? Number(editTcOriginalPrice) : null;
    const quotaNum = editTcType === 'data' && editTcQuotaGb.trim() ? Number(editTcQuotaGb) : null;
    const benefitsArr = editTcBenefits
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);

    setSavingEditTelecom(true);
    try {
      const res = await fetch(`/api/ops/telecom-packages/${encodeURIComponent(editTelecomTarget.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          type: editTcType,
          operator: editTcOperator,
          label: editTcLabel.trim(),
          subtitle: editTcSubtitle.trim(),
          validityLabel: editTcValidity.trim() || '30 Hari',
          tag: editTcTag.trim() || null,
          quotaGb: quotaNum !== null && Number.isFinite(quotaNum) ? quotaNum : null,
          price: Math.round(priceNum),
          originalPrice:
            origNum !== null && Number.isFinite(origNum) && origNum > priceNum
              ? Math.round(origNum)
              : null,
          description: editTcDesc.trim() || null,
          benefits: benefitsArr,
          active: editTcActive,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal menyimpan perubahan paket.');
        return;
      }
      setEditTelecomTarget(null);
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify('Harga & detail paket berhasil diperbarui.');
    } finally {
      setSavingEditTelecom(false);
    }
  };

  const handleToggleTelecomActive = async (pkg: TelecomPackage) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ops/telecom-packages/${encodeURIComponent(pkg.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ active: !pkg.active }),
    });
    if (res.ok) {
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify(`Paket ${pkg.label} ${!pkg.active ? 'diaktifkan' : 'dinonaktifkan'}.`);
    }
  };

  const handleDeleteTelecomPackage = async (pkg: TelecomPackage) => {
    if (!adminToken) return;
    const res = await fetch(`/api/ops/telecom-packages/${encodeURIComponent(pkg.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await loadDashboard(adminToken);
      onPlatformUpdated();
      notify(`Paket ${pkg.label} dihapus.`);
    }
  };

  // Gate 1 & 2: Setup / Login Screen
  if (!adminToken) {
    return (
      <div className="fixed inset-0 z-50 nexio-admin-login-bg text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md nexio-admin-card p-6 sm:p-7 space-y-6 shadow-2xl adm-section-in">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-display font-bold text-lg text-white leading-tight">
                  {needsSetup ? 'Atur Sandi Pengelola' : 'Konsol Admin NEXIO'}
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  {needsSetup
                    ? 'Buat kata sandi khusus admin untuk pertama kali'
                    : 'Akses khusus pemilik untuk kelola transaksi & grafik'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel pengelola"
              className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {statusLoading ? (
            <div className="py-10 text-center text-xs text-slate-400">Memeriksa akses panel...</div>
          ) : (
            <form
              onSubmit={needsSetup ? handleSetupSubmit : handleLoginSubmit}
              className="space-y-4"
            >
              {primaryAdminLocked && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-500/45 px-3.5 py-3 text-xs text-rose-200 flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-rose-300">Admin Utama Sedang Dikunci</p>
                    <p className="text-[11px] leading-relaxed">
                      Akses Admin Utama dibekukan oleh Admin Darurat. Buka kembali atau reset sandi
                      melalui tombol Admin Darurat di bawah.
                    </p>
                  </div>
                </div>
              )}

              {authError && !primaryAdminLocked && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{authError}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  {needsSetup ? 'Kata Sandi Admin Baru (min. 6 karakter)' : 'Kata Sandi Admin'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    disabled={primaryAdminLocked}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Masukkan kata sandi admin"
                    autoFocus={!primaryAdminLocked}
                    className="w-full h-11 pl-10 pr-10 text-sm nexio-admin-input disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={showPass ? 'Sembunyikan sandi' : 'Lihat sandi'}
                    className="absolute right-3 top-3 text-slate-400 hover:text-white p-0.5 transition-colors"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {needsSetup && (
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    Ulangi Kata Sandi Admin
                  </label>
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    disabled={primaryAdminLocked}
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    placeholder="Konfirmasi kata sandi"
                    className="w-full h-11 px-3.5 text-sm nexio-admin-input disabled:opacity-50"
                  />
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 px-4 rounded-xl border border-white/15 text-slate-300 hover:bg-white/5 text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  disabled={authSubmitting || primaryAdminLocked}
                  className="flex-1 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-bold whitespace-nowrap transition-colors"
                >
                  {authSubmitting
                    ? 'Memverifikasi...'
                    : needsSetup
                    ? 'Simpan & Masuk'
                    : 'Masuk Dashboard'}
                </button>
              </div>

              {onOpenEmergencyAdmin && (
                <button
                  type="button"
                  onClick={onOpenEmergencyAdmin}
                  className="w-full h-10 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/35 text-rose-300 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  Admin Darurat (Kunci &amp; Bekukan Sistem)
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  const pendingCount = data?.stats.pendingWithdrawalsCount ?? 0;
  const pendingTopUpCount = data?.stats.pendingTopUpsCount ?? 0;
  const pendingGameCount = data?.stats.pendingGameOrdersCount ?? 0;
  const pendingWebOrdersCount = data?.stats.pendingWebOrdersCount ?? 0;
  const awaitingQrisCount = data?.stats.awaitingQrisGameOrdersCount ?? 0;
  const walletPendingCount = pendingCount + pendingTopUpCount;
  const totalActionNeeded =
    pendingCount + pendingTopUpCount + pendingGameCount + pendingWebOrdersCount;
  const totalTransactionsCount =
    (data?.recentTransactions.length ?? 0) +
    (data?.topUpRequests?.length ?? 0) +
    (data?.withdrawals.length ?? 0) +
    (data?.gameTopUpOrders?.length ?? 0);

  const isWalletSection =
    section === 'wallet' ||
    section === 'topups' ||
    section === 'withdrawals' ||
    section === 'telecom';

  const navItems: {
    id: AdminSection;
    label: string;
    Icon: React.ElementType;
    badge?: number;
    isActive?: boolean;
  }[] = [
    { id: 'overview', label: 'Dashboard', Icon: Home },
    { id: 'users', label: 'Kelola Pengguna', Icon: Users },
    { id: 'transactions', label: 'Kelola Transaksi', Icon: ArrowLeftRight },
    { id: 'catalog', label: 'Kelola Website', Icon: Store, badge: pendingWebOrdersCount },
    { id: 'games', label: 'Kelola Game', Icon: Gamepad2, badge: pendingGameCount },
    {
      id: 'topups',
      label: 'Kelola Dompet',
      Icon: Wallet,
      badge: walletPendingCount,
      isActive: isWalletSection,
    },
    { id: 'referral', label: 'Kelola Reward', Icon: Gift },
    { id: 'jobs', label: 'Kelola Kerja', Icon: Briefcase },
    { id: 'monetization', label: 'Kelola Iklan', Icon: Megaphone },
    { id: 'content', label: 'Shorts & Info', Icon: PlaySquare },
    { id: 'reports', label: 'Laporan', Icon: BarChart3 },
    { id: 'settings', label: 'Pengaturan', Icon: Settings },
    { id: 'security', label: 'Keamanan', Icon: ShieldCheck },
  ];

  const navQuery = navSearch.trim().toLowerCase();
  const visibleNavItems = navQuery
    ? navItems.filter((it) => it.label.toLowerCase().includes(navQuery))
    : navItems;

  const navigateTo = (id: AdminSection) => {
    setSection(id);
    setMobileDrawerOpen(false);
    setNotifOpen(false);
  };

  const renderSidebarBody = () => (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-4">
        {/* NEXIO Golden Crown Logo */}
        <div className="flex flex-col items-center text-center pt-1 pb-2">
          <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 flex items-center justify-center shadow-[0_0_24px_rgba(250,204,21,0.35)]">
            <Crown className="w-6 h-6 text-slate-950 stroke-[2.3]" />
          </div>
          <p className="font-display font-extrabold text-xl tracking-wide text-white mt-2 leading-none">
            NEX<span className="text-yellow-400">IO</span>
          </p>
          <p className="text-[11px] font-medium text-slate-300 mt-1">Admin Panel</p>
        </div>

        {/* Compact Menu Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            placeholder="Cari menu admin..."
            aria-label="Cari menu admin"
            className="w-full h-9 pl-8 pr-3 rounded-xl bg-black/45 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
          />
        </div>

        {/* Navigation Menu List (Matches Mockup Order & Gold Bar) */}
        <nav className="space-y-0.5">
          {visibleNavItems.map(({ id, label, Icon, badge, isActive }) => {
            const active = isActive ?? section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateTo(id)}
                className={`w-full h-10 px-3.5 rounded-xl flex items-center justify-between gap-2 text-[13px] font-semibold nexio-admin-nav-btn whitespace-nowrap ${
                  active
                    ? 'nexio-admin-nav-btn-active'
                    : 'text-slate-200 border border-transparent hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-white' : 'text-slate-300'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </span>
                {badge !== undefined && badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                      active ? 'bg-slate-950/80 text-yellow-300' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Bottom: Akun Admin Card + Red-Bordered Logout */}
      <div className="space-y-2.5 pt-4 mt-4 border-t border-white/10">
        <div className="rounded-2xl border border-yellow-400/35 bg-black/50 px-3 py-2.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-yellow-400/15 border border-yellow-400/30 flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5 text-yellow-400" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white leading-tight truncate">Akun Admin</p>
            <p className="text-[11px] text-slate-300 flex items-center gap-1.5 mt-0.5">
              <span>Super Admin</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setAdminToken(null);
            setData(null);
            setMobileDrawerOpen(false);
            onClose();
          }}
          className="w-full h-10 rounded-xl border border-rose-500/55 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 nexio-admin flex flex-col lg:flex-row overflow-hidden">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-[248px] shrink-0 nexio-admin-sidebar flex-col p-3.5 overflow-y-auto nexio-admin-scroll">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm lg:hidden flex"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-[260px] max-w-[82vw] h-full nexio-admin-sidebar p-3.5 overflow-y-auto nexio-admin-scroll relative"
          >
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Tutup menu admin"
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Glass Header (Matches Mockup) */}
        <header className="h-16 shrink-0 nexio-admin-header px-4 sm:px-6 flex items-center justify-between gap-4 relative z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Buka menu navigasi admin"
              className="lg:hidden w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white flex items-center justify-center shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Kembali ke aplikasi user"
              className="hidden lg:flex w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-white items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="font-display font-extrabold text-base sm:text-lg text-white leading-tight truncate">
                NEXIO <span className="text-yellow-400">Admin</span>
              </p>
              <p className="text-[11px] text-slate-400 leading-tight truncate">
                Panel Kontrol Sistem
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenEmergencyAdmin && (
              <button
                type="button"
                onClick={onOpenEmergencyAdmin}
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-300 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                title="Buka Panel Admin Darurat (Admin ke-2)"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Admin Darurat</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => adminToken && loadDashboard(adminToken)}
              aria-label="Muat ulang data admin"
              className="hidden sm:inline-flex w-9 h-9 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] text-slate-200 items-center justify-center transition-colors"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingDash ? 'animate-spin text-yellow-400' : ''}`}
              />
            </button>

            {/* Live Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Lihat notifikasi tugas admin"
                className="relative w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white flex items-center justify-center transition-colors"
              >
                <Bell className="w-4 h-4" />
                {totalActionNeeded > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold tabular-nums flex items-center justify-center border border-[#08090c]">
                    {totalActionNeeded}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#111319] border border-yellow-400/30 shadow-2xl p-3 space-y-2 z-40">
                  <div className="flex items-center justify-between px-1">
                    <p className="text-xs font-bold text-white">Antrean Perlu Konfirmasi</p>
                    <span className="text-[10px] font-bold text-yellow-400 tabular-nums">
                      {totalActionNeeded} tugas
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => navigateTo('topups')}
                      className="w-full rounded-xl bg-white/[0.04] hover:bg-white/[0.09] px-3 py-2 flex items-center justify-between text-left"
                    >
                      <span className="text-slate-200">Top Up QRIS Dompet</span>
                      <span className="font-bold text-amber-300 tabular-nums">
                        {pendingTopUpCount}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('withdrawals')}
                      className="w-full rounded-xl bg-white/[0.04] hover:bg-white/[0.09] px-3 py-2 flex items-center justify-between text-left"
                    >
                      <span className="text-slate-200">Penarikan Saldo</span>
                      <span className="font-bold text-amber-300 tabular-nums">{pendingCount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('games')}
                      className="w-full rounded-xl bg-white/[0.04] hover:bg-white/[0.09] px-3 py-2 flex items-center justify-between text-left"
                    >
                      <span className="text-slate-200">Top Up Game</span>
                      <span className="font-bold text-amber-300 tabular-nums">
                        {pendingGameCount}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCatalogSubTab('orders');
                        navigateTo('catalog');
                      }}
                      className="w-full rounded-xl bg-white/[0.04] hover:bg-white/[0.09] px-3 py-2 flex items-center justify-between text-left"
                    >
                      <span className="text-slate-200">Pesanan Web & Hosting</span>
                      <span className="font-bold text-amber-300 tabular-nums">
                        {pendingWebOrdersCount}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Golden Circular NEXIO Emblem */}
            <button
              type="button"
              onClick={() => navigateTo('overview')}
              aria-label="Kembali ke Dashboard Admin"
              className="w-9 h-9 rounded-full border-2 border-yellow-400 bg-black flex items-center justify-center shadow-[0_0_16px_rgba(250,204,21,0.3)] shrink-0"
            >
              <span className="font-display font-extrabold text-xs text-yellow-400">NX</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div
          onClick={() => notifOpen && setNotifOpen(false)}
          className="flex-1 overflow-y-auto nexio-admin-scroll p-4 sm:p-6 space-y-5"
        >
          {!data ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 animate-pulse">
              {[0, 1, 2, 3].map((k) => (
                <div key={k} className="h-28 rounded-2xl bg-white/[0.04] border border-white/[0.06]" />
              ))}
              <div className="col-span-2 lg:col-span-3 h-64 rounded-2xl bg-white/[0.04] border border-white/[0.06]" />
              <div className="col-span-2 lg:col-span-1 h-64 rounded-2xl bg-white/[0.04] border border-white/[0.06]" />
            </div>
          ) : (
            <div key={section} className="adm-section-in space-y-5 max-w-[1440px] mx-auto w-full">
              {/* Unified Kelola Dompet Tabs when viewing topups / withdrawals / telecom */}
              {isWalletSection && (
                <div className="flex flex-wrap items-center gap-2 p-1.5 nexio-admin-card w-fit">
                  {(
                    [
                      { id: 'topups', label: 'Top Up QRIS', badge: pendingTopUpCount, Icon: QrCode },
                      { id: 'withdrawals', label: 'Penarikan Saldo', badge: pendingCount, Icon: CreditCard },
                      { id: 'telecom', label: 'Pulsa & Data', badge: 0, Icon: Smartphone },
                    ] as const
                  ).map((tab) => {
                    const active = section === tab.id || (section === 'wallet' && tab.id === 'topups');
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSection(tab.id)}
                        className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                          active
                            ? 'bg-yellow-400 text-slate-950'
                            : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                        }`}
                      >
                        <tab.Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                        {tab.badge > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                              active ? 'bg-slate-950 text-yellow-300' : 'bg-rose-500 text-white'
                            }`}
                          >
                            {tab.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {/* DASHBOARD OVERVIEW (Obsidian Black & Gold Mockup Layout) */}
              {section === 'overview' && (
                <div className="space-y-5">
                  {/* Golden Welcome Hero Banner */}
                  <div className="nexio-hero-gold p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-2.5 max-w-lg relative z-10">
                      <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
                        Selamat Datang, <span className="text-yellow-400">Admin!</span>
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        Kelola semua fitur NEXIO dengan mudah dan pantau perkembangan platform.
                      </p>
                      <button
                        type="button"
                        onClick={() => setGuideOpen(true)}
                        className="h-10 px-5 rounded-full bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg transition-colors"
                      >
                        <BookOpen className="w-4 h-4" />
                        Lihat Panduan
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="hidden sm:flex items-center justify-center relative shrink-0 pr-4">
                      <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-600/80 p-[2px] shadow-[0_0_50px_rgba(250,204,21,0.45)] rotate-3">
                        <div className="w-full h-full rounded-[22px] bg-[#1a1506] flex items-center justify-center">
                          <Crown className="w-16 h-16 text-yellow-400 drop-shadow-[0_0_18px_rgba(250,204,21,0.65)]" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4 Colorful Gradient KPI Cards (100% Real Data) */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => setSection('users')}
                      className="nexio-kpi-blue space-y-1.5"
                    >
                      <Users className="w-7 h-7 text-sky-300" />
                      <p className="font-display font-extrabold text-2xl sm:text-3xl text-white tabular-nums tracking-tight">
                        {data.stats.totalUsers.toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs font-medium text-sky-100/90">Total Pengguna</p>
                      <p className="text-[11px] font-semibold text-sky-200 tabular-nums">
                        {data.stats.totalReferrals} referal
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSection('transactions')}
                      className="nexio-kpi-green space-y-1.5"
                    >
                      <ArrowLeftRight className="w-7 h-7 text-emerald-300" />
                      <p className="font-display font-extrabold text-2xl sm:text-3xl text-white tabular-nums tracking-tight">
                        {totalTransactionsCount.toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs font-medium text-emerald-100/90">Total Transaksi</p>
                      <p className="text-[11px] font-semibold text-emerald-200 tabular-nums">
                        {totalActionNeeded} menunggu
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSection('topups')}
                      className="nexio-kpi-purple space-y-1.5"
                    >
                      <Wallet className="w-7 h-7 text-purple-300" />
                      <p className="font-display font-extrabold text-xl sm:text-2xl text-white tabular-nums tracking-tight truncate max-w-full">
                        {formatRupiah(data.stats.totalBalance)}
                      </p>
                      <p className="text-xs font-medium text-purple-100/90">Total Saldo</p>
                      <p className="text-[11px] font-semibold text-purple-200 tabular-nums">
                        {data.stats.totalPoints.toLocaleString('id-ID')} poin
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSection('users')}
                      className="nexio-kpi-orange space-y-1.5"
                    >
                      <Flame className="w-7 h-7 text-orange-300" />
                      <p className="font-display font-extrabold text-2xl sm:text-3xl text-white tabular-nums tracking-tight">
                        {data.stats.activeUsers.toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs font-medium text-orange-100/90">Pengguna Aktif</p>
                      <p className="text-[11px] font-semibold text-orange-200 tabular-nums">
                        {data.stats.suspendedUsers} nonaktif
                      </p>
                    </button>
                  </div>

                  {/* Middle Row: Gold Activity Chart + Quick Action 2x2 Grid */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
                    <div className="xl:col-span-8">
                      <GoldActivityChart
                        transactions={data.recentTransactions}
                        withdrawals={data.withdrawals}
                        topUps={data.topUpRequests || []}
                        gameOrders={data.gameTopUpOrders || []}
                      />
                    </div>

                    <div className="xl:col-span-4 nexio-admin-card p-5 flex flex-col gap-3.5">
                      <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                        <Zap className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                        Quick Action
                      </h2>

                      <div className="grid grid-cols-2 gap-3 flex-1">
                        {[
                          {
                            label: 'Kelola Pengguna',
                            Icon: UserPlus,
                            bg: 'bg-sky-500/15 text-sky-400',
                            target: 'users' as AdminSection,
                          },
                          {
                            label: 'Kelola Website',
                            Icon: Store,
                            bg: 'bg-emerald-500/15 text-emerald-400',
                            target: 'catalog' as AdminSection,
                          },
                          {
                            label: 'Top Up QRIS',
                            Icon: QrCode,
                            bg: 'bg-purple-500/15 text-purple-400',
                            target: 'topups' as AdminSection,
                          },
                          {
                            label: 'Pasang Info',
                            Icon: Megaphone,
                            bg: 'bg-orange-500/15 text-orange-400',
                            target: 'content' as AdminSection,
                          },
                        ].map((qa) => (
                          <button
                            key={qa.label}
                            type="button"
                            onClick={() => setSection(qa.target)}
                            className="nexio-quick-tile p-4 flex flex-col items-center justify-center text-center gap-2.5"
                          >
                            <div
                              className={`w-11 h-11 rounded-2xl flex items-center justify-center ${qa.bg}`}
                            >
                              <qa.Icon className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-semibold text-white leading-tight">
                              {qa.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Row: Aktivitas Terbaru + Ringkasan Platform & Rocket Banner */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
                    {/* Aktivitas Terbaru */}
                    <div className="xl:col-span-8 nexio-admin-card p-5 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                          <Clock className="w-4 h-4 text-yellow-400" />
                          Aktivitas Terbaru
                        </h2>
                        <button
                          type="button"
                          onClick={() => setSection('transactions')}
                          className="h-8 px-3 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
                        >
                          Lihat Semua
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {(() => {
                        const feed: {
                          id: string;
                          title: string;
                          time: string;
                          badge: string;
                          badgeCls: string;
                          iconBg: string;
                          Icon: React.ElementType;
                        }[] = [];

                        (data.topUpRequests || []).slice(0, 2).forEach((t) => {
                          feed.push({
                            id: `tp-${t.id}`,
                            title: `Top Up QRIS ${t.userName}`,
                            time: `${t.topUpCode} · ${t.status === 'pending' ? 'Menunggu Admin' : t.status}`,
                            badge: `+${formatRupiah(t.amount)}`,
                            badgeCls: 'bg-purple-500 text-white',
                            iconBg: 'bg-purple-600 text-white',
                            Icon: QrCode,
                          });
                        });
                        (data.gameTopUpOrders || []).slice(0, 2).forEach((g) => {
                          feed.push({
                            id: `gm-${g.id}`,
                            title: `Top Up ${g.gameName}`,
                            time: `${g.packageLabel} · ${g.userName || g.playerId}`,
                            badge: `+${formatRupiah(g.amount)}`,
                            badgeCls: 'bg-emerald-500 text-white',
                            iconBg: 'bg-emerald-600 text-white',
                            Icon: Gamepad2,
                          });
                        });
                        data.withdrawals.slice(0, 2).forEach((w) => {
                          feed.push({
                            id: `wd-${w.id}`,
                            title: `Penarikan ${w.userName}`,
                            time: w.destination,
                            badge: `-${formatRupiah(w.amount)}`,
                            badgeCls: 'bg-amber-500 text-slate-950',
                            iconBg: 'bg-orange-500 text-white',
                            Icon: Wallet,
                          });
                        });
                        data.recentTransactions.slice(0, 4).forEach((tx) => {
                          feed.push({
                            id: `tx-${tx.id}`,
                            title: tx.title,
                            time: `${tx.userName} · ${tx.timestamp}`,
                            badge: `${tx.type === 'credit' ? '+' : '-'}${formatRupiah(tx.amount)}`,
                            badgeCls:
                              tx.type === 'credit'
                                ? 'bg-emerald-500 text-white'
                                : 'bg-rose-500 text-white',
                            iconBg:
                              tx.type === 'credit'
                                ? 'bg-sky-500 text-white'
                                : 'bg-pink-500 text-white',
                            Icon: tx.type === 'credit' ? ShoppingCart : Gift,
                          });
                        });

                        const shown = feed.slice(0, 5);
                        if (shown.length === 0) {
                          return (
                            <p className="py-10 text-center text-xs text-slate-400">
                              Belum ada aktivitas transaksi terbaru.
                            </p>
                          );
                        }
                        return (
                          <div className="divide-y divide-white/[0.06]">
                            {shown.map((item) => (
                              <div
                                key={item.id}
                                className="py-3 flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div
                                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${item.iconBg}`}
                                  >
                                    <item.Icon className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                                      {item.title}
                                    </p>
                                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                      {item.time}
                                    </p>
                                  </div>
                                </div>
                                <span
                                  className={`px-3 py-1 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${item.badgeCls}`}
                                >
                                  {item.badge}
                                </span>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Right Column: Info Platform + Golden Rocket Banner */}
                    <div className="xl:col-span-4 flex flex-col gap-4">
                      <div className="nexio-admin-card p-5 space-y-3 flex-1">
                        <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                          <Info className="w-4 h-4 text-yellow-400" />
                          Ringkasan Platform
                        </h2>
                        <div className="divide-y divide-white/[0.06] text-xs">
                          <div className="py-2.5 flex items-center justify-between">
                            <span className="text-slate-300">Versi Aplikasi</span>
                            <span className="font-bold text-white">v1.0.0</span>
                          </div>
                          <div className="py-2.5 flex items-center justify-between">
                            <span className="text-slate-300">Top Up QRIS Menunggu</span>
                            <button
                              type="button"
                              onClick={() => setSection('topups')}
                              className={`font-bold tabular-nums ${
                                pendingTopUpCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                              }`}
                            >
                              {pendingTopUpCount} pengajuan
                            </button>
                          </div>
                          <div className="py-2.5 flex items-center justify-between">
                            <span className="text-slate-300">Penarikan Menunggu</span>
                            <button
                              type="button"
                              onClick={() => setSection('withdrawals')}
                              className={`font-bold tabular-nums ${
                                pendingCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                              }`}
                            >
                              {pendingCount} pengajuan
                            </button>
                          </div>
                          <div className="py-2.5 flex items-center justify-between">
                            <span className="text-slate-300">Top Up Game Menunggu</span>
                            <button
                              type="button"
                              onClick={() => setSection('games')}
                              className={`font-bold tabular-nums ${
                                pendingGameCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                              }`}
                            >
                              {pendingGameCount} pesanan
                              {awaitingQrisCount > 0 ? ` (${awaitingQrisCount} QRIS)` : ''}
                            </button>
                          </div>
                          <div className="py-2.5 flex items-center justify-between">
                            <span className="text-slate-300">Konten Shorts</span>
                            <span className="font-bold text-white tabular-nums">
                              {data.stats.totalShorts}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="nexio-rocket-banner p-4 flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-yellow-400/20 border border-yellow-400/40 flex items-center justify-center shrink-0">
                          <Rocket className="w-6 h-6 text-yellow-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-extrabold text-base text-yellow-400 leading-tight">
                            NEXIO
                          </p>
                          <p className="text-xs font-semibold text-white leading-snug">
                            Terus Berkembang Untuk Anda!
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* WITHDRAWAL APPROVALS */}
              {section === 'withdrawals' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-amber-400/10 border border-amber-400/30 p-3.5 text-xs text-amber-100 flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong>Cara kerja penarikan aman:</strong> Saat member mengajukan tarik saldo, dana otomatis ditahan dari dompetnya. Klik{' '}
                      <strong className="text-emerald-300">Setujui & Transfer</strong> setelah dana dikirim, atau klik{' '}
                      <strong className="text-red-300">Tolak & Kembalikan</strong> untuk otomatis mengembalikan saldo ke member.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 p-1 nexio-admin-card">
                      {(
                        [
                          { id: 'pending', label: `Menunggu (${pendingCount})` },
                          { id: 'approved', label: 'Disetujui' },
                          { id: 'rejected', label: 'Ditolak' },
                          { id: 'all', label: 'Semua' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setWdFilter(tab.id)}
                          className={`px-3 h-8 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            wdFilter === tab.id
                              ? 'bg-amber-400 text-slate-950 font-bold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredWithdrawals.length === 0 ? (
                    <div className="nexio-admin-card p-10 text-center text-xs text-slate-400">
                      Tidak ada pengajuan penarikan pada kategori ini.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredWithdrawals.map((w) => {
                        const isBusy = wdBusyId === w.id;
                        return (
                          <div
                            key={w.id}
                            className="nexio-admin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1.5 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-display font-bold text-sm text-white">
                                  {w.userName}
                                </p>
                                <span className="text-xs text-slate-400 tabular-nums">
                                  {w.userPhone}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 ${
                                    w.status === 'pending'
                                      ? 'bg-amber-400/20 text-amber-300'
                                      : w.status === 'approved'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-red-500/20 text-red-300'
                                  }`}
                                >
                                  {w.status === 'pending' && <Clock className="w-3 h-3" />}
                                  {w.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                                  {w.status === 'rejected' && <XCircle className="w-3 h-3" />}
                                  {w.status === 'pending'
                                    ? 'Menunggu Admin'
                                    : w.status === 'approved'
                                    ? 'Disetujui & Selesai'
                                    : 'Ditolak & Dikembalikan'}
                                </span>
                              </div>

                              <p className="text-xs text-slate-200">
                                Tujuan transfer:{' '}
                                <strong className="text-amber-300">{w.destination}</strong>
                              </p>
                              <p className="text-[11px] text-slate-300 tabular-nums">
                                Potongan admin {w.feePercent ?? 5}%:{' '}
                                <span className="text-rose-300 font-semibold">
                                  -{formatRupiah(w.feeAmount ?? Math.round(w.amount * 0.05))}
                                </span>{' '}
                                · Bersih ditransfer:{' '}
                                <strong className="text-emerald-300">
                                  {formatRupiah(
                                    w.netAmount ??
                                      Math.max(0, w.amount - Math.round(w.amount * 0.05))
                                  )}
                                </strong>
                              </p>
                              <p className="text-[11px] text-slate-400 tabular-nums">
                                Diajukan:{' '}
                                {new Date(w.createdAt).toLocaleString('id-ID', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })}
                                {w.adminNote ? ` · Catatan: ${w.adminNote}` : ''}
                              </p>
                            </div>

                            <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
                              <p className="font-display font-extrabold text-xl text-amber-400 tabular-nums">
                                {formatRupiah(w.amount)}
                              </p>
                              {w.status === 'pending' && (
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setRejectTarget(w);
                                      setRejectReason('');
                                    }}
                                    className="h-9 px-3 rounded-lg border border-red-500/40 bg-red-500/15 hover:bg-red-500/25 text-red-200 text-xs font-semibold inline-flex items-center gap-1.5"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    Tolak & Kembalikan
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleApproveWithdrawal(w)}
                                    className="h-9 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {isBusy ? 'Memproses...' : 'Setujui & Transfer'}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* USERS & WALLET MANAGEMENT */}
              {section === 'users' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="search"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Cari nama, nomor HP, atau kode referal..."
                        className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#111318] border border-white/15 text-white placeholder:text-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>
                    <div className="flex items-center gap-1 p-1 nexio-admin-card self-start">
                      {(['all', 'active', 'suspended'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setUserStatusFilter(st)}
                          className={`px-3 h-8 rounded-lg text-xs font-semibold transition-colors ${
                            userStatusFilter === st
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {st === 'all' ? 'Semua' : st === 'active' ? 'Aktif' : 'Diblokir'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="nexio-admin-card overflow-hidden">
                    {filteredUsers.length === 0 ? (
                      <div className="p-10 text-center text-xs text-slate-400">
                        Belum ada akun member yang sesuai filter.
                      </div>
                    ) : (
                      <div className="divide-y divide-white/10">
                        {filteredUsers.map((u) => (
                          <div
                            key={u.id}
                            className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-white/[0.02]"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 flex-1 min-w-0">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="font-bold text-sm text-white truncate">{u.name}</p>
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                      u.status === 'suspended'
                                        ? 'bg-red-500/20 text-red-300'
                                        : 'bg-emerald-500/20 text-emerald-300'
                                    }`}
                                  >
                                    {u.status === 'suspended' ? 'Diblokir' : 'Aktif'}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-400 tabular-nums mt-0.5">
                                  {u.phone}
                                </p>
                              </div>

                              <div>
                                <p className="font-mono font-bold text-xs text-amber-400">
                                  {u.referralCode}
                                </p>
                                <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                                  {u.referralCount} ajakan
                                  {u.referredBy ? ` · dari ${u.referredBy}` : ''}
                                </p>
                              </div>

                              <div className="sm:text-right">
                                <p className="font-bold text-sm text-white tabular-nums">
                                  {formatRupiah(u.walletBalance)}
                                </p>
                                <p className="text-[11px] text-amber-300 tabular-nums mt-0.5">
                                  {u.rewardPoints.toLocaleString('id-ID')} Poin
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setDetailTarget(u)}
                                className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                                Detail
                              </button>
                              <button
                                type="button"
                                onClick={() => setBalanceTarget(u)}
                                className="h-8 px-2.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <Wallet className="w-3.5 h-3.5" />
                                Saldo
                              </button>
                              <button
                                type="button"
                                onClick={() => setResetTarget(u)}
                                className="h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                Sandi
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(u)}
                                className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                                  u.status === 'suspended'
                                    ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                                    : 'bg-red-500/15 text-red-300 hover:bg-red-500/25'
                                }`}
                              >
                                <Ban className="w-3.5 h-3.5" />
                                {u.status === 'suspended' ? 'Aktifkan' : 'Blokir'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                aria-label={`Hapus ${u.name}`}
                                className="h-8 w-8 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-300 flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* REFERRAL & PLATFORM SETTINGS */}
              {section === 'referral' && settingsForm && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleSaveSettings}
                    className="lg:col-span-7 nexio-admin-card p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <h2 className="font-display font-bold text-sm text-white">
                          Pengaturan Bonus & Referal
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Berlaku otomatis untuk pendaftar baru berikutnya
                        </p>
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settingsForm.referralEnabled}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, referralEnabled: e.target.checked })
                          }
                          className="w-4 h-4 accent-amber-400"
                        />
                        <span>Program Referal Aktif</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-xs text-slate-300 block mb-1">
                          Saldo Awal Member Baru (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.welcomeBalance}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              welcomeBalance: Number(e.target.value),
                            })
                          }
                          className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-300 block mb-1">
                          Poin Awal Member Baru
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.welcomePoints}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              welcomePoints: Number(e.target.value),
                            })
                          }
                          className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-300 block mb-1">
                          Komisi Referal Saldo (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.referralBonusBalance}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              referralBonusBalance: Number(e.target.value),
                            })
                          }
                          className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-300 block mb-1">
                          Komisi Referal Poin
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.referralBonusPoints}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              referralBonusPoints: Number(e.target.value),
                            })
                          }
                          className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white text-sm tabular-nums"
                        />
                      </div>
                    </div>

                    {/* Live Preview Simulator */}
                    <div className="rounded-xl bg-amber-400/10 border border-amber-400/25 p-3.5 space-y-1.5 text-xs">
                      <p className="font-bold text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Simulasi Otomatis Saat User Mendaftar
                      </p>
                      <p className="text-slate-200 tabular-nums">
                        • Daftar tanpa kode referal:{' '}
                        <strong>{formatRupiah(settingsForm.welcomeBalance)}</strong> +{' '}
                        <strong>{settingsForm.welcomePoints.toLocaleString('id-ID')} Poin</strong>
                      </p>
                      <p className="text-slate-200 tabular-nums">
                        • Daftar pakai kode referal:{' '}
                        <strong className="text-emerald-300">
                          {formatRupiah(
                            settingsForm.welcomeBalance +
                              (settingsForm.referralEnabled ? settingsForm.referralBonusBalance : 0)
                          )}
                        </strong>{' '}
                        +{' '}
                        <strong>
                          {(
                            settingsForm.welcomePoints +
                            (settingsForm.referralEnabled ? settingsForm.referralBonusPoints : 0)
                          ).toLocaleString('id-ID')}{' '}
                          Poin
                        </strong>
                      </p>
                    </div>

                    <div>
                      <label className="text-xs text-slate-300 block mb-1">
                        Banner Pengumuman Atas Aplikasi (Kosongkan jika tidak perlu)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.maintenanceBanner}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            maintenanceBanner: e.target.value,
                          })
                        }
                        placeholder="Contoh: Promo Akhir Tahun! Bonus Referal Rp 15.000"
                        className="w-full h-10 px-3 rounded-xl bg-black/40 border border-white/15 text-white placeholder:text-slate-500 text-xs sm:text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      className="h-10 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
                    >
                      Simpan Pengaturan Platform
                    </button>
                  </form>

                  {/* Top Referrers Leaderboard */}
                  <div className="lg:col-span-5 nexio-admin-card overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/10">
                      <h3 className="font-display font-bold text-sm text-white">
                        Peringkat Pengundang Terbanyak
                      </h3>
                    </div>
                    {topReferrers.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        Belum ada data referal.
                      </div>
                    ) : (
                      <div className="divide-y divide-white/10">
                        {topReferrers.map((u, idx) => (
                          <div
                            key={u.id}
                            className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-5 text-slate-400 font-mono tabular-nums">
                                #{idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="font-semibold text-white truncate">{u.name}</p>
                                <p className="text-[11px] font-mono text-amber-400">
                                  {u.referralCode}
                                </p>
                              </div>
                            </div>
                            <span className="font-bold text-emerald-400 tabular-nums shrink-0">
                              {u.referralCount} teman
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* MONETIZATION 55/45 & FOLLOWER PACKAGES */}
              {section === 'monetization' && settingsForm && (
                <div className="space-y-5">
                  {/* Sub-Tab Switcher */}
                  <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
                    <button
                      type="button"
                      onClick={() => setMonetSubTab('split')}
                      className={`h-9 px-4 rounded-xl text-xs font-bold transition-colors ${
                        monetSubTab === 'split'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-[#111318] border border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      Bagi Hasil 55%/45% &amp; Kreator
                    </button>
                    <button
                      type="button"
                      onClick={() => setMonetSubTab('followers')}
                      className={`h-9 px-4 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                        monetSubTab === 'followers'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-[#111318] border border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      Paket Pengikut Shorts ({(data.followerPackages || []).length})
                    </button>
                  </div>

                  {monetSubTab === 'followers' && (
                    <div className="space-y-5">
                      <div className="rounded-xl bg-amber-400/10 border border-amber-400/30 px-4 py-3 text-xs text-amber-100 leading-relaxed">
                        <strong className="text-amber-300">Aturan Paket Pengikut:</strong> Semua
                        paket di bawah ini otomatis masuk ke kolom <strong>Pengikut</strong> akun
                        Shorts pembeli dan <strong>tidak menambah viewer/penonton</strong>.
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Add Follower Package Form */}
                        <form
                          onSubmit={handleAddFollowerPackage}
                          className="lg:col-span-5 nexio-admin-card p-4 space-y-3"
                        >
                          <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
                            <Plus className="w-4 h-4 text-amber-400" />
                            Tambah Paket Pengikut Baru
                          </h3>
                          <div className="grid grid-cols-2 gap-2.5">
                            <label className="space-y-1">
                              <span className="text-[11px] text-slate-400">Jumlah Pengikut</span>
                              <input
                                type="number"
                                min={10}
                                required
                                value={folCount}
                                onChange={(e) => setFolCount(e.target.value)}
                                placeholder="5000"
                                className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white font-bold tabular-nums"
                              />
                            </label>
                            <label className="space-y-1">
                              <span className="text-[11px] text-slate-400">Harga Jual (Rp)</span>
                              <input
                                type="number"
                                min={1000}
                                required
                                value={folPrice}
                                onChange={(e) => setFolPrice(e.target.value)}
                                placeholder="250000"
                                className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white font-bold tabular-nums"
                              />
                            </label>
                          </div>
                          <div className="grid grid-cols-2 gap-2.5">
                            <label className="space-y-1">
                              <span className="text-[11px] text-slate-400">Nama/Label Paket</span>
                              <input
                                type="text"
                                value={folLabel}
                                onChange={(e) => setFolLabel(e.target.value)}
                                placeholder="5.000 Pengikut"
                                className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                              />
                            </label>
                            <label className="space-y-1">
                              <span className="text-[11px] text-slate-400">Harga Coret (opsional)</span>
                              <input
                                type="number"
                                value={folOriginalPrice}
                                onChange={(e) => setFolOriginalPrice(e.target.value)}
                                placeholder="300000"
                                className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                              />
                            </label>
                          </div>
                          <label className="block space-y-1">
                            <span className="text-[11px] text-slate-400">Badge/Tag (opsional)</span>
                            <input
                              type="text"
                              value={folTag}
                              onChange={(e) => setFolTag(e.target.value)}
                              placeholder="Populer / Terbaik"
                              className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                            />
                          </label>
                          <label className="block space-y-1">
                            <span className="text-[11px] text-slate-400">Catatan / Deskripsi</span>
                            <textarea
                              rows={2}
                              value={folDesc}
                              onChange={(e) => setFolDesc(e.target.value)}
                              placeholder="Hanya menambah pengikut akun Shorts (tidak menambah viewer/penonton)."
                              className="w-full p-2.5 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white resize-none"
                            />
                          </label>
                          <button
                            type="submit"
                            disabled={savingFol}
                            className="w-full h-9 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs"
                          >
                            {savingFol ? 'Menyimpan...' : 'Tambah Paket Pengikut'}
                          </button>
                        </form>

                        {/* Existing Follower Packages */}
                        <div className="lg:col-span-7 space-y-4">
                          <div className="nexio-admin-card p-4 space-y-3">
                            <h3 className="font-display font-bold text-sm text-white">
                              Daftar Paket Pengikut ({(data.followerPackages || []).length})
                            </h3>
                            {(data.followerPackages || []).length === 0 ? (
                              <p className="py-6 text-center text-xs text-slate-400">
                                Belum ada paket pengikut. Tambahkan paket pertama di samping.
                              </p>
                            ) : (
                              <div className="space-y-2.5">
                                {(data.followerPackages || []).map((pkg) => (
                                  <div
                                    key={pkg.id}
                                    className="rounded-xl bg-[#0B0C10] border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                                  >
                                    <div className="min-w-0 space-y-0.5">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="font-bold text-xs text-white">
                                          {pkg.label}
                                        </span>
                                        {pkg.tag && (
                                          <span className="px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[10px] font-bold">
                                            {pkg.tag}
                                          </span>
                                        )}
                                        <span
                                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                            pkg.active
                                              ? 'bg-emerald-500/20 text-emerald-300'
                                              : 'bg-slate-700 text-slate-300'
                                          }`}
                                        >
                                          {pkg.active ? 'Aktif' : 'Nonaktif'}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-slate-400 tabular-nums">
                                        +{pkg.followersCount.toLocaleString('id-ID')} pengikut ·{' '}
                                        <strong className="text-emerald-400">
                                          {formatRupiah(pkg.price)}
                                        </strong>
                                        {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                                          <span className="line-through text-slate-500 ml-1.5">
                                            {formatRupiah(pkg.originalPrice)}
                                          </span>
                                        )}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleToggleFollowerActive(pkg)}
                                        className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-slate-200"
                                      >
                                        {pkg.active ? 'Nonaktifkan' : 'Aktifkan'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openEditFollowerModal(pkg)}
                                        className="h-8 w-8 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 flex items-center justify-center"
                                        title="Edit paket"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteFollowerPackage(pkg)}
                                        className="h-8 w-8 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 flex items-center justify-center"
                                        title="Hapus paket"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="nexio-admin-card p-4 space-y-3">
                            <h3 className="font-display font-bold text-sm text-white">
                              Riwayat Pembelian Pengikut
                            </h3>
                            {(data.followerPurchaseLogs || []).length === 0 ? (
                              <p className="py-5 text-center text-xs text-slate-400">
                                Belum ada transaksi pembelian pengikut.
                              </p>
                            ) : (
                              <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                                {(data.followerPurchaseLogs || []).slice(0, 30).map((log) => (
                                  <div
                                    key={log.id}
                                    className="rounded-xl bg-[#0B0C10] border border-white/10 p-2.5 text-[11px] flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <p className="font-bold text-white truncate">
                                        {log.userName} · {log.packageLabel}
                                      </p>
                                      <p className="text-slate-400 tabular-nums">
                                        +{log.followersAdded.toLocaleString('id-ID')} pengikut (bukan
                                        viewer) · {log.method}
                                      </p>
                                    </div>
                                    <span className="font-bold text-emerald-400 tabular-nums shrink-0">
                                      {formatRupiah(log.amount)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {monetSubTab === 'split' && (
                    <>
                  {/* KPI Summary Row */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="nexio-admin-card p-3.5 space-y-1">
                      <p className="text-[11px] text-slate-400">Pendapatan Iklan Kotor</p>
                      <p className="font-display font-extrabold text-lg sm:text-xl text-white tabular-nums">
                        {formatRupiah(data.stats.totalGrossAdRevenue ?? 0)}
                      </p>
                      <p className="text-[10px] text-slate-400 tabular-nums">
                        {(data.stats.totalAdsAfterMonetization ?? 0).toLocaleString('id-ID')} iklan sesudah monet
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#111318] border border-emerald-400/25 p-3.5 space-y-1">
                      <p className="text-[11px] text-emerald-300">
                        Bagian Kreator ({settingsForm.creatorSharePercent}%)
                      </p>
                      <p className="font-display font-extrabold text-lg sm:text-xl text-emerald-400 tabular-nums">
                        {formatRupiah(data.stats.totalCreatorAdEarnings ?? 0)}
                      </p>
                      <p className="text-[10px] text-slate-400">Otomatis masuk Dompet kreator</p>
                    </div>
                    <div className="rounded-xl bg-[#111318] border border-amber-400/30 p-3.5 space-y-1">
                      <p className="text-[11px] text-amber-300">
                        Pendapatan NEXIO ({settingsForm.platformSharePercent}%)
                      </p>
                      <p className="font-display font-extrabold text-lg sm:text-xl text-amber-400 tabular-nums">
                        {formatRupiah(data.stats.totalPlatformAdRevenue ?? 0)}
                      </p>
                      <p className="text-[10px] text-slate-400">Keuntungan bersih platform</p>
                    </div>
                    <div className="nexio-admin-card p-3.5 space-y-1">
                      <p className="text-[11px] text-slate-400">Kreator Termonetisasi</p>
                      <p className="font-display font-extrabold text-lg sm:text-xl text-sky-400 tabular-nums">
                        {data.stats.monetizedCreatorsCount ?? 0} / {data.stats.totalUsers}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {settingsForm.autoMonetizeEnabled ? 'Aktivasi Otomatis: ON' : 'Aktivasi Manual'}
                      </p>
                    </div>
                  </div>

                  {/* Settings Form: Bagi Hasil 55/45 + Syarat Otomatis + Batas E-Wallet */}
                  <form
                    onSubmit={handleSaveSettings}
                    className="nexio-admin-card p-4 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-amber-400" />
                          Aturan Bagi Hasil Iklan &amp; Kendali E-Wallet
                        </h2>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Hanya iklan yang tayang <strong>sesudah monetisasi aktif</strong> yang dihitung dan dibagi otomatis.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 px-3 py-1.5 rounded-xl cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settingsForm.autoMonetizeEnabled}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              autoMonetizeEnabled: e.target.checked,
                            })
                          }
                          className="accent-emerald-400"
                        />
                        Monetisasi Otomatis Aktif
                      </label>
                    </div>

                    {/* Visual Split Preview */}
                    <div className="rounded-xl bg-[#0B0C10] border border-white/10 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-emerald-400">
                          Kreator: {settingsForm.creatorSharePercent}% (
                          {formatRupiah(
                            Math.floor(
                              ((settingsForm.adRevenuePerImpression || 100) *
                                (settingsForm.creatorSharePercent || 55)) /
                                100
                            )
                          )}
                          /iklan)
                        </span>
                        <span className="text-amber-400">
                          NEXIO: {100 - (settingsForm.creatorSharePercent || 55)}% (
                          {formatRupiah(
                            (settingsForm.adRevenuePerImpression || 100) -
                              Math.floor(
                                ((settingsForm.adRevenuePerImpression || 100) *
                                  (settingsForm.creatorSharePercent || 55)) /
                                  100
                              )
                          )}
                          /iklan)
                        </span>
                      </div>
                      <div className="h-3 rounded-full overflow-hidden flex bg-white/5">
                        <div
                          className="bg-emerald-400 transition-all"
                          style={{ width: `${settingsForm.creatorSharePercent || 55}%` }}
                        />
                        <div
                          className="bg-amber-400 transition-all"
                          style={{ width: `${100 - (settingsForm.creatorSharePercent || 55)}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Bagian Kreator (%)</label>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={settingsForm.creatorSharePercent}
                          onChange={(e) => {
                            const val = Math.min(99, Math.max(1, Number(e.target.value) || 55));
                            setSettingsForm({
                              ...settingsForm,
                              creatorSharePercent: val,
                              platformSharePercent: 100 - val,
                            });
                          }}
                          className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white font-bold tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Nilai per 1 Iklan (Rp)</label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.adRevenuePerImpression}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              adRevenuePerImpression: Math.max(1, Number(e.target.value) || 100),
                            })
                          }
                          className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white font-bold tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Minimal Follower</label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.monetMinFollowers}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              monetMinFollowers: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white font-bold tabular-nums"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Minimal Viewers</label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.monetMinViews}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              monetMinViews: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white font-bold tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/10">
                      <p className="text-[11px] font-bold text-slate-300 mb-2">
                        Pengaturan E-Wallet (Dompet NEXIO)
                      </p>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Min Tarik Saldo (Rp)</label>
                          <input
                            type="number"
                            min={150000}
                            max={10000000}
                            value={settingsForm.minWithdrawAmount}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                minWithdrawAmount: Math.max(150000, Number(e.target.value) || 150000),
                              })
                            }
                            className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Maks Tarik Saldo (Rp)</label>
                          <input
                            type="number"
                            min={150000}
                            max={10000000}
                            value={settingsForm.maxWithdrawAmount}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                maxWithdrawAmount: Math.min(10000000, Math.max(150000, Number(e.target.value) || 10000000)),
                              })
                            }
                            className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Potongan Admin Tarik (%)</label>
                          <input
                            type="number"
                            min={0}
                            max={25}
                            step={0.5}
                            value={settingsForm.withdrawFeePercent ?? 5}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                withdrawFeePercent: Math.min(25, Math.max(0, Number(e.target.value) || 0)),
                              })
                            }
                            className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Min Kirim Uang (Rp)</label>
                          <input
                            type="number"
                            min={1000}
                            value={settingsForm.minTransferAmount}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                minTransferAmount: Math.max(1000, Number(e.target.value) || 5000),
                              })
                            }
                            className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        Estimasi 1.000 iklan: Kotor{' '}
                        <strong className="text-white">
                          {formatRupiah((settingsForm.adRevenuePerImpression || 100) * 1000)}
                        </strong>{' '}
                        · Kreator{' '}
                        <strong className="text-emerald-400">
                          {formatRupiah(
                            Math.floor(
                              ((settingsForm.adRevenuePerImpression || 100) *
                                1000 *
                                (settingsForm.creatorSharePercent || 55)) /
                                100
                            )
                          )}
                        </strong>{' '}
                        · NEXIO{' '}
                        <strong className="text-amber-400">
                          {formatRupiah(
                            (settingsForm.adRevenuePerImpression || 100) * 1000 -
                              Math.floor(
                                ((settingsForm.adRevenuePerImpression || 100) *
                                  1000 *
                                  (settingsForm.creatorSharePercent || 55)) /
                                  100
                              )
                          )}
                        </strong>
                      </span>
                      <button
                        type="submit"
                        className="h-9 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
                      >
                        Simpan Aturan
                      </button>
                    </div>
                  </form>

                  {/* Creator List & Ad Revenue History */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-7 nexio-admin-card p-4 space-y-3">
                      <h3 className="font-display font-bold text-sm text-white">
                        Status Monetisasi Kreator ({data.users.length})
                      </h3>
                      <div className="space-y-2 max-h-[460px] overflow-y-auto pr-0.5">
                        {data.users.length === 0 ? (
                          <p className="py-6 text-center text-xs text-slate-400">
                            Belum ada member terdaftar.
                          </p>
                        ) : (
                          data.users.map((u) => {
                            const m = u.monetization;
                            const active = Boolean(m?.active);
                            const eligible = Boolean(m?.eligible);
                            return (
                              <div
                                key={u.id}
                                className="rounded-xl bg-[#0B0C10] border border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-bold text-white truncate">
                                      {u.name}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                        active
                                          ? 'bg-emerald-500/20 text-emerald-300'
                                          : m?.suspendedByAdmin
                                          ? 'bg-red-500/20 text-red-300'
                                          : eligible
                                          ? 'bg-amber-400/20 text-amber-300'
                                          : 'bg-white/10 text-slate-300'
                                      }`}
                                    >
                                      {active
                                        ? 'Monet Aktif'
                                        : m?.suspendedByAdmin
                                        ? 'Dijeda Admin'
                                        : eligible
                                        ? 'Siap Aktif'
                                        : 'Belum Syarat'}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-400 tabular-nums">
                                    {(m?.followersCount ?? 0).toLocaleString('id-ID')} follower ·{' '}
                                    {(m?.totalViewsCount ?? 0).toLocaleString('id-ID')} views ·{' '}
                                    {(m?.adsAfterMonetization ?? 0).toLocaleString('id-ID')} iklan
                                  </p>
                                  <p className="text-[11px] tabular-nums">
                                    <span className="text-emerald-400 font-semibold">
                                      Kreator: {formatRupiah(m?.creatorEarningsTotal ?? 0)}
                                    </span>{' '}
                                    <span className="text-slate-500">|</span>{' '}
                                    <span className="text-amber-400 font-semibold">
                                      NEXIO: {formatRupiah(m?.platformRevenueTotal ?? 0)}
                                    </span>
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openMonetModal(u)}
                                  className="h-8 px-3 rounded-lg bg-amber-400/15 border border-amber-400/35 text-amber-300 hover:bg-amber-400/25 text-[11px] font-bold shrink-0"
                                >
                                  Atur / Catat Iklan
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-5 nexio-admin-card p-4 space-y-3">
                      <h3 className="font-display font-bold text-sm text-white">
                        Riwayat Bagi Hasil Iklan
                      </h3>
                      <div className="space-y-2 max-h-[460px] overflow-y-auto pr-0.5">
                        {(data.adRevenueLogs || []).length === 0 ? (
                          <p className="py-6 text-center text-xs text-slate-400">
                            Belum ada transaksi bagi hasil iklan sesudah monetisasi.
                          </p>
                        ) : (
                          (data.adRevenueLogs || []).slice(0, 30).map((log) => (
                            <div
                              key={log.id}
                              className="rounded-xl bg-[#0B0C10] border border-white/10 p-2.5 text-[11px] space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-white truncate">
                                  {log.creatorName}
                                </span>
                                <span className="text-slate-400 tabular-nums shrink-0">
                                  {log.adsCount.toLocaleString('id-ID')} iklan
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-1 tabular-nums">
                                <span className="text-slate-400">
                                  Kotor {formatRupiah(log.grossAmount)}
                                </span>
                                <span>
                                  <strong className="text-emerald-400">
                                    K {log.creatorSharePercent}%: {formatRupiah(log.creatorAmount)}
                                  </strong>{' '}
                                  ·{' '}
                                  <strong className="text-amber-400">
                                    N {log.platformSharePercent}%: {formatRupiah(log.platformAmount)}
                                  </strong>
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                    </>
                  )}
                </div>
              )}

              {/* KELOLA WEBSITE / PRODUK DIGITAL & PENGIRIMAN FILE WEB */}
              {section === 'catalog' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 p-1.5 nexio-admin-card w-fit">
                    <button
                      type="button"
                      onClick={() => setCatalogSubTab('orders')}
                      className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                        catalogSubTab === 'orders'
                          ? 'bg-yellow-400 text-slate-950'
                          : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Pesanan & Kirim File Web</span>
                      {pendingWebOrdersCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                            catalogSubTab === 'orders'
                              ? 'bg-slate-950 text-yellow-300'
                              : 'bg-rose-500 text-white'
                          }`}
                        >
                          {pendingWebOrdersCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatalogSubTab('products')}
                      className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                        catalogSubTab === 'products'
                          ? 'bg-yellow-400 text-slate-950'
                          : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>Katalog Produk ({data.products.length})</span>
                    </button>
                  </div>

                  {catalogSubTab === 'orders' && adminToken && (
                    <AdminWebOrdersSection
                      adminToken={adminToken}
                      orders={data.customerOrders || []}
                      users={data.users}
                      onRefresh={async () => {
                        if (adminToken) await loadDashboard(adminToken);
                      }}
                      notify={notify}
                    />
                  )}

                  {catalogSubTab === 'products' && (
                <div className="max-w-4xl">
                  {/* Products Management */}
                  <div className="nexio-admin-card p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                        <Package className="w-4 h-4 text-amber-400" />
                        Katalog Produk ({data.products.length})
                      </h2>
                    </div>

                    <form onSubmit={handleAddProduct} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          value={prodTitle}
                          onChange={(e) => setProdTitle(e.target.value)}
                          placeholder="Nama produk..."
                          className="h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
                        />
                        <input
                          type="number"
                          required
                          min={1000}
                          value={prodPrice}
                          onChange={(e) => setProdPrice(e.target.value)}
                          placeholder="Harga (Rp)"
                          className="h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white tabular-nums"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          value={prodCategory}
                          onChange={(e) => setProdCategory(e.target.value as CategoryId)}
                          className="h-9 px-3 rounded-lg bg-[#08090C] border border-white/15 text-xs text-white"
                        >
                          {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={prodDesc}
                          onChange={(e) => setProdDesc(e.target.value)}
                          placeholder="Deskripsi singkat (opsional)"
                          className="h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
                        />
                      </div>

                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={prodFeatured}
                          onChange={(e) => setProdFeatured(e.target.checked)}
                          className="accent-amber-400 rounded"
                        />
                        <span>Tampilkan di Produk Unggulan (Beranda)</span>
                      </label>

                      {/* Multi-Photo Upload (max 6) */}
                      <div className="rounded-xl bg-black/35 border border-white/10 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                            <ImagePlus className="w-3.5 h-3.5 text-amber-400" />
                            Foto Produk ({prodImages.length}/6)
                          </span>
                          <label
                            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                              prodImages.length >= 6 || uploadingAddMedia
                                ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                                : 'bg-amber-400/15 border border-amber-400/40 text-amber-300 hover:bg-amber-400/25'
                            }`}
                          >
                            <Upload className="w-3 h-3" />
                            {uploadingAddMedia ? 'Mengunggah...' : 'Pilih Foto'}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              multiple
                              disabled={prodImages.length >= 6 || uploadingAddMedia}
                              onChange={(e) => {
                                const files = e.target.files;
                                uploadImagesToServer(
                                  files,
                                  prodImages.length,
                                  (url) =>
                                    setProdImages((prev) =>
                                      prev.length < 6 ? [...prev, url] : prev
                                    ),
                                  setUploadingAddMedia
                                );
                                e.currentTarget.value = '';
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>

                        {prodImages.length > 0 ? (
                          <div className="grid grid-cols-6 gap-1.5">
                            {prodImages.map((url, idx) => (
                              <div
                                key={`${url}-${idx}`}
                                className="relative aspect-square rounded-lg overflow-hidden border border-white/15 bg-black"
                              >
                                <img
                                  src={url}
                                  alt={`Preview ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProdImages((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  aria-label={`Hapus foto ${idx + 1}`}
                                  className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-red-500"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400">
                            Tambah hingga 6 foto agar pembeli bisa geser kanan-kiri pada produk.
                          </p>
                        )}
                      </div>

                      {/* Deliverable Web File Upload */}
                      <div className="rounded-xl bg-black/35 border border-white/10 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                            <FileArchive className="w-3.5 h-3.5 text-emerald-400" />
                            File Web / Produk Digital (Untuk Pembeli)
                          </span>
                          <label
                            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                              uploadingAddMedia
                                ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                                : 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25'
                            }`}
                          >
                            <Upload className="w-3 h-3" />
                            {uploadingAddMedia ? 'Mengunggah...' : prodDeliverable ? 'Ganti File' : 'Upload File Web'}
                            <input
                              type="file"
                              accept={ACCEPTED_WEB_FILE_EXTENSIONS}
                              disabled={uploadingAddMedia}
                              onChange={(e) => {
                                const file = e.target.files?.[0] ?? null;
                                uploadDeliverableToServer(
                                  file,
                                  (df) => setProdDeliverable(df),
                                  setUploadingAddMedia
                                );
                                e.currentTarget.value = '';
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>

                        {prodDeliverable ? (
                          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px]">
                            <span className="text-emerald-200 font-semibold truncate">
                              {prodDeliverable.fileName} ({formatBytes(prodDeliverable.sizeBytes)})
                            </span>
                            <button
                              type="button"
                              onClick={() => setProdDeliverable(null)}
                              className="text-red-300 hover:text-red-200 font-bold shrink-0"
                            >
                              Hapus
                            </button>
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400">
                            Opsional: .zip, .rar, .html, .pdf, atau source code web (maks 10 MB). Otomatis terkirim ke pembeli setelah bayar.
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={uploadingAddMedia}
                        className="w-full h-9 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Tambah Produk ke Marketplace
                      </button>
                    </form>

                    <div className="divide-y divide-white/10 max-h-96 overflow-y-auto">
                      {data.products.map((p) => {
                        const photoCount = p.images?.length ?? 0;
                        return (
                          <div
                            key={p.id}
                            className="py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="font-semibold text-white truncate">{p.title}</p>
                                {p.isFeatured && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 text-[9px] font-bold shrink-0">
                                    Unggulan
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 tabular-nums truncate mt-0.5">
                                {formatRupiah(p.price)} · {photoCount}/6 foto ·{' '}
                                {p.deliverableFile ? (
                                  <span className="text-emerald-400">
                                    File: {p.deliverableFile.fileName}
                                  </span>
                                ) : (
                                  <span>Belum ada file web</span>
                                )}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditProductModal(p)}
                                className="h-7 px-2.5 rounded-lg bg-white/5 hover:bg-amber-400/20 border border-white/10 text-[11px] font-semibold text-amber-300 inline-flex items-center gap-1"
                              >
                                <Pencil className="w-3 h-3" />
                                Foto & File
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p.id)}
                                aria-label={`Hapus ${p.title}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/15 shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                  )}
                </div>
              )}

              {/* KELOLA KERJA (Bos-Pegawai & Admin Jobs CRUD) */}
              {section === 'jobs' && (() => {
                const totalBosJobs =
                  data.stats.totalBosJobs ??
                  data.jobs.filter((j) => Boolean(j.ownerUserId) || (j.postingFeePaid || 0) > 0).length;
                const totalPostingFees =
                  data.stats.totalJobPostingFees ??
                  data.jobs.reduce((s, j) => s + (j.postingFeePaid || 0), 0);
                const totalApps =
                  data.stats.totalJobApplications ??
                  data.jobs.reduce((s, j) => s + (Array.isArray(j.applications) ? j.applications.length : 0), 0);
                const totalSalaries =
                  data.stats.totalSalariesPaid ??
                  data.jobs.reduce(
                    (s, j) =>
                      s +
                      (Array.isArray(j.applications)
                        ? j.applications
                            .filter((a) => a.status === 'paid')
                            .reduce((aS, a) => aS + (a.paidAmount || a.agreedSalary || 0), 0)
                        : 0),
                    0
                  );
                const filteredJobsList = data.jobs.filter((j) => {
                  const isBos = Boolean(j.ownerUserId) || (j.postingFeePaid || 0) > 0;
                  if (jobFilter === 'bos') return isBos;
                  if (jobFilter === 'admin') return !isBos;
                  return true;
                });

                return (
                  <div className="space-y-5 max-w-5xl">
                    {/* KPI Summary Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="nexio-admin-card p-4 space-y-1">
                        <p className="text-[11px] text-slate-400">Total Lowongan</p>
                        <p className="font-display font-extrabold text-2xl text-white tabular-nums">
                          {data.jobs.length}
                        </p>
                        <p className="text-[10px] text-amber-300 tabular-nums">
                          {totalBosJobs} dibuka oleh Bos
                        </p>
                      </div>
                      <div className="nexio-admin-card p-4 space-y-1">
                        <p className="text-[11px] text-slate-400">Pendapatan Fee Pasang</p>
                        <p className="font-display font-extrabold text-xl sm:text-2xl text-amber-400 tabular-nums">
                          {formatRupiah(totalPostingFees)}
                        </p>
                        <p className="text-[10px] text-slate-400">Rp 10.000 / lowongan Bos</p>
                      </div>
                      <div className="nexio-admin-card p-4 space-y-1">
                        <p className="text-[11px] text-slate-400">Total Lamaran Masuk</p>
                        <p className="font-display font-extrabold text-2xl text-sky-300 tabular-nums">
                          {totalApps}
                        </p>
                        <p className="text-[10px] text-slate-400">Pelamar Pegawai aktif</p>
                      </div>
                      <div className="nexio-admin-card p-4 space-y-1">
                        <p className="text-[11px] text-slate-400">Total Gaji Dibayar</p>
                        <p className="font-display font-extrabold text-xl sm:text-2xl text-emerald-400 tabular-nums">
                          {formatRupiah(totalSalaries)}
                        </p>
                        <p className="text-[10px] text-slate-400">Langsung ke Dompet Pegawai</p>
                      </div>
                    </div>

                    <div className="nexio-admin-card p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
                          <Briefcase className="w-4 h-4 text-yellow-400" />
                          Kelola Lowongan Kerja &amp; Pelamar ({filteredJobsList.length})
                        </h2>
                        <div className="flex items-center gap-1 p-1 rounded-xl bg-black/45 border border-white/10">
                          {(
                            [
                              ['all', 'Semua'],
                              ['bos', 'Lowongan Bos'],
                              ['admin', 'Admin'],
                            ] as const
                          ).map(([id, label]) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setJobFilter(id)}
                              className={`h-7 px-3 rounded-lg text-[11px] font-semibold transition-colors ${
                                jobFilter === id
                                  ? 'bg-amber-400 text-slate-950 font-bold'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <form onSubmit={handleAddJob} className="space-y-2.5 pb-3 border-b border-white/10">
                        <p className="text-[11px] font-semibold text-amber-300">
                          Tambah Lowongan Resmi Admin
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            required
                            value={jobTitle}
                            onChange={(e) => setJobTitle(e.target.value)}
                            placeholder="Judul proyek / pekerjaan..."
                            className="h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
                          />
                          <input
                            type="number"
                            required
                            min={10000}
                            value={jobBudget}
                            onChange={(e) => setJobBudget(e.target.value)}
                            placeholder="Gaji / Budget (Rp)"
                            className="h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <select
                            value={jobCategory}
                            onChange={(e) => setJobCategory(e.target.value as FreelanceJob['category'])}
                            className="h-9 px-3 rounded-lg bg-[#08090C] border border-white/15 text-xs text-white"
                          >
                            {JOB_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={jobDesc}
                            onChange={(e) => setJobDesc(e.target.value)}
                            placeholder="Keterangan singkat pekerjaan"
                            className="h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full h-9 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Terbitkan Lowongan Kerja
                        </button>
                      </form>

                      {filteredJobsList.length === 0 ? (
                        <div className="py-10 text-center text-xs text-slate-400">
                          Belum ada lowongan kerja pada filter ini.
                        </div>
                      ) : (
                        <div className="divide-y divide-white/10 max-h-[540px] overflow-y-auto">
                          {filteredJobsList.map((j) => {
                            const isBos = Boolean(j.ownerUserId) || (j.postingFeePaid || 0) > 0;
                            const apps = Array.isArray(j.applications) ? j.applications : [];
                            const pendingCnt = apps.filter((a) => a.status === 'pending').length;
                            const acceptedCnt = apps.filter((a) => a.status === 'accepted').length;
                            const paidCnt = apps.filter((a) => a.status === 'paid').length;
                            const salary = j.salaryAmount || j.budgetMin;
                            const expanded = expandedJobId === j.id;

                            return (
                              <div key={j.id} className="py-3 space-y-2.5 text-xs">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <p className="font-bold text-white text-sm">{j.title}</p>
                                      <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                          isBos
                                            ? 'bg-amber-400/20 text-amber-300 border border-amber-400/35'
                                            : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                                        }`}
                                      >
                                        {isBos
                                          ? `Bos · Fee ${formatRupiah(j.postingFeePaid || 10000)}`
                                          : 'Resmi Admin'}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-300 tabular-nums">
                                      {j.category} · Pemilik: <strong>{j.ownerName || j.client}</strong> · Gaji{' '}
                                      <strong className="text-emerald-400">{formatRupiah(salary)}</strong> ·{' '}
                                      {j.locationLabel} · {j.deadlineLabel}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 tabular-nums">
                                      <span>{apps.length} pelamar</span>
                                      {pendingCnt > 0 && (
                                        <span className="text-amber-300">{pendingCnt} menunggu</span>
                                      )}
                                      {acceptedCnt > 0 && (
                                        <span className="text-sky-300">{acceptedCnt} diterima</span>
                                      )}
                                      {paidCnt > 0 && (
                                        <span className="text-emerald-300">{paidCnt} dibayar</span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => setExpandedJobId(expanded ? null : j.id)}
                                      className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                                    >
                                      <Eye className="w-3.5 h-3.5 text-amber-400" />
                                      {expanded ? 'Tutup' : `Pelamar (${apps.length})`}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteJob(j.id)}
                                      aria-label={`Hapus ${j.title}`}
                                      className="h-8 w-8 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/15 flex items-center justify-center shrink-0"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {expanded && (
                                  <div className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-2">
                                    <p className="text-[11px] text-slate-300 leading-relaxed">
                                      {j.description}
                                    </p>
                                    {apps.length === 0 ? (
                                      <p className="text-[11px] text-slate-500 pt-1 border-t border-white/10">
                                        Belum ada pegawai yang melamar lowongan ini.
                                      </p>
                                    ) : (
                                      <div className="divide-y divide-white/10 pt-1 border-t border-white/10">
                                        {apps.map((app) => (
                                          <div
                                            key={app.id}
                                            className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]"
                                          >
                                            <div className="min-w-0">
                                              <p className="font-semibold text-white">
                                                {app.applicantName}{' '}
                                                <span className="text-slate-400 font-normal tabular-nums">
                                                  ({app.applicantPhone})
                                                </span>
                                              </p>
                                              <p className="text-slate-400 line-clamp-1">
                                                {app.coverMessage} · {app.messages?.length || 0} pesan chat
                                              </p>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0 tabular-nums">
                                              <span className="text-slate-200 font-semibold">
                                                {formatRupiah(app.paidAmount || app.agreedSalary || salary)}
                                              </span>
                                              <span
                                                className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                                  app.status === 'paid'
                                                    ? 'bg-emerald-500/20 text-emerald-300'
                                                    : app.status === 'accepted'
                                                    ? 'bg-sky-500/20 text-sky-300'
                                                    : app.status === 'rejected'
                                                    ? 'bg-red-500/20 text-red-300'
                                                    : 'bg-amber-400/20 text-amber-300'
                                                }`}
                                              >
                                                {app.status === 'paid'
                                                  ? 'Gaji Dibayar'
                                                  : app.status === 'accepted'
                                                  ? 'Diterima'
                                                  : app.status === 'rejected'
                                                  ? 'Ditolak'
                                                  : 'Menunggu Bos'}
                                              </span>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* PULSA & PAKET DATA MANAGER */}
              {section === 'telecom' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Form Tambah Paket Pulsa / Data */}
                  <div className="lg:col-span-5 nexio-admin-card p-4 space-y-4">
                    <div>
                      <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-sky-400" />
                        Buat Paket Pulsa / Data Baru
                      </h2>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Paket baru langsung muncul di menu Pulsa &amp; Data user dengan harga sesuai aturan admin.
                      </p>
                    </div>

                    <form onSubmit={handleAddTelecomPackage} className="space-y-3">
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B0C10] border border-white/10">
                        <button
                          type="button"
                          onClick={() => {
                            setTcType('pulsa');
                            setTcTag('Pulsa Reguler');
                          }}
                          className={`h-8 rounded-lg text-xs font-bold transition-colors ${
                            tcType === 'pulsa'
                              ? 'bg-sky-500 text-white'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          Pulsa
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTcType('data');
                            setTcTag('Kuota Utama');
                          }}
                          className={`h-8 rounded-lg text-xs font-bold transition-colors ${
                            tcType === 'data'
                              ? 'bg-sky-500 text-white'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          Paket Data
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Operator</label>
                          <select
                            value={tcOperator}
                            onChange={(e) => setTcOperator(e.target.value as TelecomOperator)}
                            className="w-full h-9 px-2.5 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                          >
                            {TELECOM_OPERATORS.map((op) => (
                              <option key={op} value={op}>
                                {op === 'Semua' ? 'Semua Operator' : op}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Masa Aktif</label>
                          <input
                            value={tcValidity}
                            onChange={(e) => setTcValidity(e.target.value)}
                            placeholder="30 Hari"
                            className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">
                            {tcType === 'pulsa' ? 'Nominal (mis. 50rb)' : 'Label Kuota (mis. 15 GB)'}
                          </label>
                          <input
                            required
                            value={tcLabel}
                            onChange={(e) => setTcLabel(e.target.value)}
                            placeholder={tcType === 'pulsa' ? '50rb' : '15 GB'}
                            className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                          />
                        </div>
                        {tcType === 'data' ? (
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400">Ukuran GB (Filter)</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0.1"
                              value={tcQuotaGb}
                              onChange={(e) => setTcQuotaGb(e.target.value)}
                              placeholder="15"
                              className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                            />
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400">Tag / Label</label>
                            <input
                              value={tcTag}
                              onChange={(e) => setTcTag(e.target.value)}
                              placeholder="Terlaris"
                              className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                            />
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Harga Jual (Rp)</label>
                          <input
                            required
                            type="number"
                            min="100"
                            value={tcPrice}
                            onChange={(e) => setTcPrice(e.target.value)}
                            placeholder={tcType === 'pulsa' ? '50500' : '55000'}
                            className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Harga Coret (Opsional)</label>
                          <input
                            type="number"
                            min="0"
                            value={tcOriginalPrice}
                            onChange={(e) => setTcOriginalPrice(e.target.value)}
                            placeholder={tcType === 'pulsa' ? '52000' : '65000'}
                            className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Subjudul Paket</label>
                          <input
                            value={tcSubtitle}
                            onChange={(e) => setTcSubtitle(e.target.value)}
                            placeholder={
                              tcType === 'pulsa'
                                ? 'Pulsa Reguler All Operator'
                                : 'Data Flash 15GB / 30Hari'
                            }
                            className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                          />
                        </div>
                        {tcType === 'data' && (
                          <div className="space-y-1">
                            <label className="text-[11px] text-slate-400">Tag Paket</label>
                            <input
                              value={tcTag}
                              onChange={(e) => setTcTag(e.target.value)}
                              placeholder="Kuota Utama"
                              className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                            />
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">Deskripsi Singkat (Opsional)</label>
                        <textarea
                          rows={2}
                          value={tcDesc}
                          onChange={(e) => setTcDesc(e.target.value)}
                          placeholder="Detail paket yang tampil saat user klik Lihat detail..."
                          className="w-full p-2.5 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] text-slate-400">
                          Keuntungan / Benefit (1 per baris, opsional)
                        </label>
                        <textarea
                          rows={2}
                          value={tcBenefits}
                          onChange={(e) => setTcBenefits(e.target.value)}
                          placeholder={'Kuota utama 24 jam semua jaringan\nProses masuk instan'}
                          className="w-full p-2.5 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingTelecom}
                        className="w-full h-10 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        {savingTelecom ? 'Menyimpan...' : 'Tambahkan Paket'}
                      </button>
                    </form>
                  </div>

                  {/* Daftar Paket Pulsa & Data */}
                  <div className="lg:col-span-7 nexio-admin-card p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display font-bold text-sm text-white">
                          Daftar Paket ({(data.telecomPackages || []).length})
                        </h2>
                        <p className="text-[11px] text-slate-400">
                          Ubah harga, aktif/nonaktifkan, atau hapus paket kapan saja.
                        </p>
                      </div>
                      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0C10] border border-white/10">
                        {(
                          [
                            ['all', 'Semua'],
                            ['pulsa', 'Pulsa'],
                            ['data', 'Data'],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setTelecomFilter(id)}
                            className={`h-7 px-3 rounded-lg text-[11px] font-bold transition-colors ${
                              telecomFilter === id
                                ? 'bg-amber-400 text-slate-950'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 max-h-[620px] overflow-y-auto pr-0.5">
                      {(data.telecomPackages || [])
                        .filter((pkg) => telecomFilter === 'all' || pkg.type === telecomFilter)
                        .map((pkg) => (
                          <div
                            key={pkg.id}
                            className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              pkg.active
                                ? 'bg-[#0B0C10] border-white/10'
                                : 'bg-[#0B0C10]/60 border-white/5 opacity-70'
                            }`}
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                    pkg.type === 'pulsa'
                                      ? 'bg-amber-400/15 text-amber-300'
                                      : 'bg-sky-500/15 text-sky-300'
                                  }`}
                                >
                                  {pkg.type === 'pulsa' ? 'Pulsa' : 'Data'}
                                </span>
                                <span className="text-xs font-extrabold text-white">
                                  {pkg.label}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  · {pkg.validityLabel}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-white/5 text-[10px] text-slate-300">
                                  {pkg.operator === 'Semua' ? 'Semua Op' : pkg.operator}
                                </span>
                                {!pkg.active && (
                                  <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-bold">
                                    Nonaktif
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 truncate">{pkg.subtitle}</p>
                              <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                                <span className="font-bold text-amber-400">
                                  {formatRupiah(pkg.price)}
                                </span>
                                {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                                  <span className="text-[11px] text-slate-500 line-through">
                                    {formatRupiah(pkg.originalPrice)}
                                  </span>
                                )}
                                {pkg.tag && (
                                  <span className="text-[10px] text-slate-400 bg-white/5 px-1.5 py-0.5 rounded">
                                    {pkg.tag}
                                  </span>
                                )}
                                {pkg.quotaGb !== undefined && pkg.type === 'data' && (
                                  <span className="text-[10px] text-sky-300/80">
                                    ({pkg.quotaGb} GB)
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleToggleTelecomActive(pkg)}
                                className={`h-8 px-2.5 rounded-lg text-[11px] font-bold border ${
                                  pkg.active
                                    ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                                    : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                                }`}
                              >
                                {pkg.active ? 'Aktif' : 'Aktifkan'}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditTelecomModal(pkg)}
                                className="h-8 px-2.5 rounded-lg border border-amber-400/30 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <Pencil className="w-3 h-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTelecomPackage(pkg)}
                                aria-label={`Hapus ${pkg.label}`}
                                className="h-8 w-8 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/15 flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      {(data.telecomPackages || []).filter(
                        (pkg) => telecomFilter === 'all' || pkg.type === telecomFilter
                      ).length === 0 && (
                        <div className="py-10 text-center text-xs text-slate-400">
                          Belum ada paket di kategori ini. Tambahkan melalui formulir di samping.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* SHORTS MODERATION & GLOBAL BROADCAST */}
              {/* NEW: KELOLA TRANSAKSI TERPADU */}
              {section === 'transactions' && (
                <AdminTransactionsSection
                  transactions={data.recentTransactions}
                  topUps={data.topUpRequests || []}
                  withdrawals={data.withdrawals}
                  gameOrders={data.gameTopUpOrders || []}
                />
              )}

              {/* NEW: LAPORAN & GRAFIK */}
              {section === 'reports' && (
                <AdminReportsSection
                  stats={data.stats}
                  users={data.users}
                  gamesCount={(data.games || []).length}
                  settings={data.settings}
                  transactions={data.recentTransactions}
                  withdrawals={data.withdrawals}
                  gameOrders={data.gameTopUpOrders || []}
                  onInspectUser={(u) => {
                    setSection('users');
                    setDetailTarget(u);
                  }}
                />
              )}

              {/* NEW: PENGATURAN PLATFORM */}
              {section === 'settings' && settingsForm && (
                <AdminSettingsSection
                  settingsForm={settingsForm}
                  setSettingsForm={setSettingsForm}
                  onSave={handleSaveSettings}
                />
              )}

              {/* NEW: KEAMANAN & AUDIT LOG */}
              {section === 'security' && adminToken && (
                <div className="space-y-4">
                  {onOpenEmergencyAdmin && (
                    <div className="rounded-2xl bg-gradient-to-r from-rose-950/60 via-[#150E11] to-[#111319] border border-rose-500/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
                          <ShieldAlert className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display font-bold text-sm text-white">
                            Admin Darurat (Cadangan Keamanan ke-2)
                          </h3>
                          <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                            Aktifkan akun cadangan terpisah untuk membekukan sistem, mengunci user,
                            atau mengambil alih akun Admin Utama dalam 1 klik jika terjadi peretasan.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenEmergencyAdmin}
                        className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                      >
                        Buka Admin Darurat
                      </button>
                    </div>
                  )}
                  <AdminSecuritySection
                    token={adminToken}
                    auditLogs={data.auditLogs}
                    notify={(msg) => notify(msg)}
                    onRefresh={async () => {
                      await loadDashboard(adminToken);
                    }}
                    onTokenRefreshed={(newToken) => {
                      setAdminToken(newToken);
                      loadDashboard(newToken);
                    }}
                  />
                </div>
              )}

              {/* TOP UP QRIS (also default view inside Kelola Dompet) */}
              {(section === 'topups' || section === 'wallet') && adminToken && (
                <AdminWalletTopUpSection
                  token={adminToken}
                  settings={data?.settings || settingsForm!}
                  requests={data?.topUpRequests || []}
                  onRefresh={async () => {
                    await loadDashboard(adminToken);
                    onPlatformUpdated();
                  }}
                  notify={(msg) => notify(msg)}
                />
              )}

              {section === 'games' && adminToken && (
                <AdminGameTopUpSection
                  token={adminToken}
                  games={data?.games || []}
                  packages={data?.gameTopUpPackages || []}
                  orders={data?.gameTopUpOrders || []}
                  settings={data?.gameTopUpSettings || DEFAULT_GAME_TOPUP_SETTINGS}
                  onRefresh={async () => {
                    await loadDashboard(adminToken);
                    onPlatformUpdated();
                  }}
                  notify={(msg) => notify(msg)}
                />
              )}

              {section === 'content' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                  {/* Broadcast Notifications */}
                  <div className="nexio-admin-card p-4 space-y-4">
                    <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                      <Megaphone className="w-4 h-4 text-amber-400" />
                      Kirim Pengumuman ke Semua User
                    </h2>
                    <form onSubmit={handleSendBroadcast} className="space-y-3">
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={bcTitle}
                        onChange={(e) => setBcTitle(e.target.value)}
                        placeholder="Judul pengumuman..."
                        className="w-full h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
                      />
                      <textarea
                        rows={3}
                        required
                        minLength={4}
                        value={bcBody}
                        onChange={(e) => setBcBody(e.target.value)}
                        placeholder="Isi pesan notifikasi yang muncul di lonceng user..."
                        className="w-full p-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="h-9 px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
                      >
                        Kirim Broadcast Sekarang
                      </button>
                    </form>

                    <div className="divide-y divide-white/10 pt-2">
                      {data.broadcasts.length === 0 ? (
                        <p className="text-xs text-slate-400 py-2">
                          Belum ada pengumuman terkirim.
                        </p>
                      ) : (
                        data.broadcasts.map((b) => (
                          <div key={b.id} className="py-2.5 flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white">{b.title}</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">{b.body}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteBroadcast(b.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/15 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Shorts Moderation */}
                  <div className="nexio-admin-card p-4 space-y-3">
                    <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
                      <PlaySquare className="w-4 h-4 text-amber-400" />
                      Moderasi NEXIO Shorts ({data.shorts.length})
                    </h2>
                    <div className="divide-y divide-white/10 max-h-96 overflow-y-auto">
                      {data.shorts.map((s) => (
                        <div
                          key={s.id}
                          className="py-2.5 flex items-start justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-amber-400">{s.handle}</p>
                            <p className="text-slate-200 line-clamp-2 mt-0.5">{s.caption}</p>
                            <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                              {s.viewsLabel} tayangan · {s.likes.toLocaleString('id-ID')} suka
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteShort(s.id)}
                            aria-label={`Hapus video ${s.handle}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/15 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Reject Withdrawal Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleRejectWithdrawal}
            className="w-full max-w-sm rounded-2xl bg-[#111318] border border-red-500/35 p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
                <XCircle className="w-4 h-4 text-red-400" />
                Tolak & Kembalikan Saldo
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Dana sebesar <strong className="text-amber-300">{formatRupiah(rejectTarget.amount)}</strong> akan otomatis dikembalikan ke Dompet <strong>{rejectTarget.userName}</strong>.
            </p>
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Alasan Penolakan (tampil di Dompet member)
              </label>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Nomor rekening tidak valid / nama tidak cocok"
                className="w-full h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="h-9 rounded-xl border border-white/15 text-xs font-semibold text-slate-200 hover:bg-white/5"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={wdBusyId === rejectTarget.id}
                className="h-9 rounded-xl bg-red-500 hover:bg-red-400 text-white font-bold text-xs"
              >
                Tolak & Refund
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Member Detail Inspector Modal */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#111318] border border-white/15 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-white">Profil Detail Member</h3>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1 text-xs">
              <p className="font-bold text-sm text-white">{detailTarget.name}</p>
              <p className="text-slate-300 tabular-nums">{detailTarget.phone}</p>
              {detailTarget.bio && <p className="text-slate-400 pt-1">{detailTarget.bio}</p>}
              <div className="flex items-center gap-3 pt-2 text-[11px] text-amber-300 font-semibold">
                <span>Saldo: {formatRupiah(detailTarget.walletBalance)}</span>
                <span>·</span>
                <span>{detailTarget.rewardPoints.toLocaleString('id-ID')} Poin</span>
                <span>·</span>
                <span>{detailTarget.ordersCount ?? 0} Pesanan</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-300">Rekening Penarikan Tersimpan</p>
              {detailTarget.savedDestinations && detailTarget.savedDestinations.length > 0 ? (
                <div className="space-y-1.5">
                  {detailTarget.savedDestinations.map((d) => (
                    <div
                      key={d.id}
                      className="px-3 py-2 rounded-lg bg-black/35 border border-white/10 text-xs flex justify-between gap-2"
                    >
                      <span className="font-semibold text-amber-300">{d.provider}</span>
                      <span className="text-slate-200 tabular-nums">{d.accountNumber}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Belum ada rekening tersimpan.</p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-300">Transaksi Terakhir</p>
              {detailTarget.recentTransactions && detailTarget.recentTransactions.length > 0 ? (
                <div className="divide-y divide-white/10 rounded-xl bg-black/35 border border-white/10">
                  {detailTarget.recentTransactions.map((t) => (
                    <div key={t.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="text-white truncate">{t.title}</p>
                        <p className="text-[10px] text-slate-400">{t.status} · {t.timestamp}</p>
                      </div>
                      <span
                        className={`font-bold tabular-nums shrink-0 ${
                          t.type === 'credit' ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {t.type === 'credit' ? '+' : '-'} {formatRupiah(t.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Belum ada transaksi.</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDetailTarget(null)}
              className="w-full h-10 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
            >
              Tutup Detail
            </button>
          </div>
        </div>
      )}

      {/* Adjust Balance / Points Modal */}
      {balanceTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleAdjustBalance}
            className="w-full max-w-sm rounded-2xl bg-[#111318] border border-white/15 p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
                <Coins className="w-4 h-4 text-amber-400" />
                Atur Saldo & Poin
              </h3>
              <button
                type="button"
                onClick={() => setBalanceTarget(null)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Member: <strong>{balanceTarget.name}</strong> ({balanceTarget.phone})
            </p>
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Tambah / Kurangi Saldo (Rp) — pakai tanda minus untuk kurangi
              </label>
              <input
                type="number"
                value={balanceDeltaStr}
                onChange={(e) => setBalanceDeltaStr(e.target.value)}
                placeholder="Contoh: 50000 atau -10000"
                className="w-full h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-sm text-white tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">
                Tambah / Kurangi Poin
              </label>
              <input
                type="number"
                value={pointsDeltaStr}
                onChange={(e) => setPointsDeltaStr(e.target.value)}
                placeholder="Contoh: 500"
                className="w-full h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-sm text-white tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Catatan Transaksi</label>
              <input
                type="text"
                value={balanceReason}
                onChange={(e) => setBalanceReason(e.target.value)}
                placeholder="Contoh: Bonus Event Mingguan"
                className="w-full h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
            >
              Terapkan Perubahan
            </button>
          </form>
        </div>
      )}

      {/* Reset User Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-sm rounded-2xl bg-[#111318] border border-white/15 p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-white">Reset Sandi Member</h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              Reset sandi untuk <strong>{resetTarget.name}</strong> ({resetTarget.phone})
            </p>
            <input
              type="text"
              required
              minLength={6}
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              placeholder="Kata sandi baru (min. 6 karakter)"
              className="w-full h-10 px-3 rounded-lg bg-black/40 border border-white/15 text-sm text-white"
            />
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
            >
              Simpan Sandi Baru
            </button>
          </form>
        </div>
      )}

      {/* Edit Existing Product Photos (max 6) & Web Deliverable File Modal */}
      {editProductTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditProduct}
            className="w-full max-w-lg rounded-2xl bg-[#111318] border border-white/15 p-5 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  Edit Foto & File Web Produk
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Maksimal 6 foto geser kanan-kiri + file web untuk pembeli
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditProductTarget(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Nama Produk</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Harga (Rp)</label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-black/40 border border-white/15 text-xs text-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Kategori</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as CategoryId)}
                  className="w-full h-9 px-3 rounded-lg bg-[#08090C] border border-white/15 text-xs text-white"
                >
                  {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-200 pt-4 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editFeatured}
                  onChange={(e) => setEditFeatured(e.target.checked)}
                  className="accent-amber-400"
                />
                <span>Tampilkan di Produk Unggulan</span>
              </label>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Deskripsi</label>
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
              />
            </div>

            {/* Edit Images (Max 6) */}
            <div className="rounded-xl bg-black/40 border border-white/10 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-amber-400" />
                  Galeri Foto Produk ({editImages.length}/6)
                </span>
                <label
                  className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    editImages.length >= 6 || uploadingEditMedia
                      ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                      : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingEditMedia ? 'Mengunggah...' : 'Tambah Foto'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    disabled={editImages.length >= 6 || uploadingEditMedia}
                    onChange={(e) => {
                      const files = e.target.files;
                      uploadImagesToServer(
                        files,
                        editImages.length,
                        (url) =>
                          setEditImages((prev) => (prev.length < 6 ? [...prev, url] : prev)),
                        setUploadingEditMedia
                      );
                      e.currentTarget.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {editImages.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {editImages.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative aspect-square rounded-lg overflow-hidden border border-white/15 bg-black group"
                    >
                      <img
                        src={url}
                        alt={`Foto produk ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 px-1 rounded bg-black/75 text-[9px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditImages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Hapus foto ${idx + 1}`}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center hover:bg-red-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Belum ada foto kustom (saat ini pakai ilustrasi default). Upload hingga 6 foto agar bisa digeser kanan-kiri.
                </p>
              )}
            </div>

            {/* Edit Deliverable File */}
            <div className="rounded-xl bg-black/40 border border-white/10 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <FileArchive className="w-4 h-4 text-emerald-400" />
                  File Web untuk Pembeli
                </span>
                <label
                  className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    uploadingEditMedia
                      ? 'bg-white/5 text-slate-500 cursor-not-allowed'
                      : 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/30'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingEditMedia
                    ? 'Mengunggah...'
                    : editDeliverable
                    ? 'Ganti File Web'
                    : 'Upload File Web'}
                  <input
                    type="file"
                    accept={ACCEPTED_WEB_FILE_EXTENSIONS}
                    disabled={uploadingEditMedia}
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      uploadDeliverableToServer(
                        file,
                        (df) => setEditDeliverable(df),
                        setUploadingEditMedia
                      );
                      e.currentTarget.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {editDeliverable ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-emerald-200 truncate">{editDeliverable.fileName}</p>
                    <p className="text-[10px] text-emerald-300/80">
                      Ukuran: {formatBytes(editDeliverable.sizeBytes)} · Otomatis dibuka untuk pembeli
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditDeliverable(null)}
                    className="px-2 py-1 rounded-md bg-red-500/20 text-red-300 hover:bg-red-500/30 text-[11px] font-bold shrink-0"
                  >
                    Lepas File
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Belum ada file web terpasang. Unggah .zip, .rar, .html, atau source code web (maks 10 MB).
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setEditProductTarget(null)}
                className="h-10 rounded-xl border border-white/15 text-xs font-semibold text-slate-200 hover:bg-white/5"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEditProduct || uploadingEditMedia}
                className="h-10 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs"
              >
                {savingEditProduct ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {editTelecomTarget && (
        <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveEditTelecom}
            className="w-full max-w-lg rounded-2xl bg-[#111318] border border-white/15 p-4 sm:p-5 space-y-4 my-auto shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  Edit Harga &amp; Paket {editTelecomTarget.type === 'pulsa' ? 'Pulsa' : 'Data'}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Perubahan harga langsung aktif pada halaman Pulsa &amp; Data user.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditTelecomTarget(null)}
                aria-label="Tutup modal edit paket"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Jenis</label>
                <select
                  value={editTcType}
                  onChange={(e) => setEditTcType(e.target.value as TelecomPackageType)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                >
                  <option value="pulsa">Pulsa</option>
                  <option value="data">Paket Data</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Operator</label>
                <select
                  value={editTcOperator}
                  onChange={(e) => setEditTcOperator(e.target.value as TelecomOperator)}
                  className="w-full h-9 px-2.5 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                >
                  {TELECOM_OPERATORS.map((op) => (
                    <option key={op} value={op}>
                      {op === 'Semua' ? 'Semua Operator' : op}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Label Nominal / Kuota</label>
                <input
                  required
                  value={editTcLabel}
                  onChange={(e) => setEditTcLabel(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Masa Aktif</label>
                <input
                  value={editTcValidity}
                  onChange={(e) => setEditTcValidity(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Harga Jual (Rp)</label>
                <input
                  required
                  type="number"
                  min="100"
                  value={editTcPrice}
                  onChange={(e) => setEditTcPrice(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Harga Coret (Opsional)</label>
                <input
                  type="number"
                  min="0"
                  value={editTcOriginalPrice}
                  onChange={(e) => setEditTcOriginalPrice(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400">Tag Paket</label>
                <input
                  value={editTcTag}
                  onChange={(e) => setEditTcTag(e.target.value)}
                  placeholder="Kuota Utama"
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
                />
              </div>
              {editTcType === 'data' && (
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Ukuran GB</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={editTcQuotaGb}
                    onChange={(e) => setEditTcQuotaGb(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white tabular-nums"
                  />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Subjudul</label>
              <input
                value={editTcSubtitle}
                onChange={(e) => setEditTcSubtitle(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Deskripsi</label>
              <textarea
                rows={2}
                value={editTcDesc}
                onChange={(e) => setEditTcDesc(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">Benefit (1 per baris)</label>
              <textarea
                rows={2}
                value={editTcBenefits}
                onChange={(e) => setEditTcBenefits(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-[#0B0C10] border border-white/15 text-xs text-white"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={editTcActive}
                onChange={(e) => setEditTcActive(e.target.checked)}
                className="rounded border-white/20 accent-amber-400"
              />
              Tampilkan paket ini ke user (Aktif)
            </label>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setEditTelecomTarget(null)}
                className="h-10 rounded-xl border border-white/15 text-xs font-semibold text-slate-200 hover:bg-white/5"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEditTelecom}
                className="h-10 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs"
              >
                {savingEditTelecom ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}

      {monetTarget && data && (
        <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-[#111318] border border-white/15 p-4 sm:p-5 space-y-4 my-auto shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  Kelola Monetisasi: {monetTarget.name}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">{monetTarget.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setMonetTarget(null)}
                aria-label="Tutup modal monetisasi"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form 1: Followers / Views & Active Status */}
            <form
              onSubmit={handleSaveMonetization}
              className="rounded-xl bg-[#0B0C10] border border-white/10 p-3.5 space-y-3"
            >
              <p className="text-xs font-bold text-white">1. Syarat &amp; Status Monetisasi</p>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Follower</label>
                  <input
                    type="number"
                    min={0}
                    value={monetFollowers}
                    onChange={(e) => setMonetFollowers(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#111318] border border-white/15 text-xs text-white tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Total Viewers</label>
                  <input
                    type="number"
                    min={0}
                    value={monetViews}
                    onChange={(e) => setMonetViews(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#111318] border border-white/15 text-xs text-white tabular-nums"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={monetActive}
                  onChange={(e) => setMonetActive(e.target.checked)}
                  className="accent-emerald-400"
                />
                Monetisasi Kreator Aktif (otomatis menyala bila syarat terpenuhi)
              </label>
              <button
                type="submit"
                disabled={savingMonet}
                className="w-full h-9 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs"
              >
                {savingMonet ? 'Menyimpan...' : 'Simpan Syarat & Status'}
              </button>
            </form>

            {/* Form 2: Catat / Settlement Iklan (55/45 split) */}
            <form
              onSubmit={handleRecordAdForCreator}
              className="rounded-xl bg-[#0B0C10] border border-emerald-400/25 p-3.5 space-y-3"
            >
              <div>
                <p className="text-xs font-bold text-emerald-300">
                  2. Catat Pendapatan Iklan ({data.settings.creatorSharePercent}% Kreator /{' '}
                  {data.settings.platformSharePercent}% NEXIO)
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Hanya diproses bila monetisasi kreator sudah aktif. Bagian kreator langsung masuk ke Dompet NEXIO.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">Jumlah Iklan Tayang</label>
                  <input
                    type="number"
                    min={1}
                    value={adCountInput}
                    onChange={(e) => setAdCountInput(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#111318] border border-white/15 text-xs text-white tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400">
                    Total Kotor (Opsional Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder={`Auto: ${formatRupiah((Number(adCountInput) || 1) * (data.settings.adRevenuePerImpression || 100))}`}
                    value={adGrossOverride}
                    onChange={(e) => setAdGrossOverride(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#111318] border border-white/15 text-xs text-white tabular-nums"
                  />
                </div>
              </div>
              <input
                type="text"
                value={adSourceInput}
                onChange={(e) => setAdSourceInput(e.target.value)}
                placeholder="Sumber iklan (mis. Settlement Iklan Shorts)"
                className="w-full h-9 px-3 rounded-lg bg-[#111318] border border-white/15 text-xs text-white"
              />
              {(() => {
                const ads = Math.max(1, Math.round(Number(adCountInput) || 1));
                const gross =
                  Number(adGrossOverride) > 0
                    ? Math.round(Number(adGrossOverride))
                    : ads * (data.settings.adRevenuePerImpression || 100);
                const cAmt = Math.floor((gross * (data.settings.creatorSharePercent || 55)) / 100);
                const pAmt = gross - cAmt;
                return (
                  <div className="rounded-lg bg-black/40 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2 tabular-nums">
                    <span className="text-slate-300">Kotor: {formatRupiah(gross)}</span>
                    <span>
                      <strong className="text-emerald-400">Kreator: {formatRupiah(cAmt)}</strong>
                      {' · '}
                      <strong className="text-amber-400">NEXIO: {formatRupiah(pAmt)}</strong>
                    </span>
                  </div>
                );
              })()}
              <button
                type="submit"
                disabled={recordingAd || !monetTarget.monetization?.active}
                className="w-full h-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs"
              >
                {recordingAd
                  ? 'Membagi Hasil...'
                  : monetTarget.monetization?.active
                  ? 'Catat & Bagi Hasil Otomatis'
                  : 'Aktifkan Monetisasi Dulu'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Follower Package Modal */}
      {editFolTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditFollowerPackage}
            className="w-full max-w-md rounded-2xl bg-[#16181F] text-white border border-amber-400/35 p-5 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Edit Paket Pengikut</h3>
              <button
                type="button"
                onClick={() => setEditFolTarget(null)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Jumlah Pengikut</span>
                <input
                  type="number"
                  min={10}
                  required
                  value={editFolCount}
                  onChange={(e) => setEditFolCount(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs font-bold tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Harga Jual (Rp)</span>
                <input
                  type="number"
                  min={1000}
                  required
                  value={editFolPrice}
                  onChange={(e) => setEditFolPrice(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs font-bold tabular-nums"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Nama/Label</span>
                <input
                  type="text"
                  required
                  value={editFolLabel}
                  onChange={(e) => setEditFolLabel(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Harga Coret</span>
                <input
                  type="number"
                  value={editFolOriginalPrice}
                  onChange={(e) => setEditFolOriginalPrice(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs tabular-nums"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Badge/Tag</span>
              <input
                type="text"
                value={editFolTag}
                onChange={(e) => setEditFolTag(e.target.value)}
                className="w-full h-9 px-3 rounded-lg bg-[#0B0C10] border border-white/15 text-xs"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Deskripsi / Catatan</span>
              <textarea
                rows={2}
                value={editFolDesc}
                onChange={(e) => setEditFolDesc(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-[#0B0C10] border border-white/15 text-xs resize-none"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={editFolActive}
                onChange={(e) => setEditFolActive(e.target.checked)}
                className="accent-amber-400"
              />
              Paket aktif &amp; tampil untuk user
            </label>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditFolTarget(null)}
                className="h-9 rounded-xl border border-white/15 text-xs font-semibold text-slate-200"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEditFol}
                className="h-9 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs"
              >
                {savingEditFol ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}

      <AdminGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      {feedback && (
        <div className="fixed bottom-4 right-4 z-50 bg-[#181A22] border border-amber-400/40 text-white px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 shadow-2xl">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
    </div>
  );
};
