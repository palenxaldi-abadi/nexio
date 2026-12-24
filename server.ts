import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import {
  DEFAULT_GAME_TOPUP_SETTINGS,
  INITIAL_FOLLOWER_PACKAGES,
  INITIAL_GAME_CATALOG,
  INITIAL_GAME_TOPUP_PACKAGES,
  INITIAL_JOBS,
  INITIAL_PRODUCTS,
  INITIAL_SHORTS,
  INITIAL_TELECOM_PACKAGES,
} from './src/data/mockCatalog.ts';
import type {
  AdminAuditLog,
  AdminBroadcast,
  AdRevenueLog,
  FollowerPackage,
  FollowerPurchaseLog,
  FreelanceJob,
  GameCatalogItem,
  GameTopUpOrder,
  GameTopUpPackage,
  GameTopUpSettings,
  JobApplication,
  JobChatMessage,
  MonetizationState,
  PlatformSettings,
  ProductItem,
  PublicSecurityStatus,
  SecurityState,
  ShortItem,
  TelecomOperator,
  TelecomPackage,
  WalletTopUpRequest,
  WithdrawalRequest,
} from './src/types/nexio.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOAD_IMAGES_DIR = path.resolve(DATA_DIR, 'uploads', 'images');
const UPLOAD_VIDEOS_DIR = path.resolve(DATA_DIR, 'uploads', 'videos');
const UPLOAD_FILES_DIR = path.resolve(DATA_DIR, 'uploads', 'files');
const USERS_FILE = path.resolve(DATA_DIR, 'nexio_users.json');
const ADMIN_FILE = path.resolve(DATA_DIR, 'nexio_admin.json');
const EMERGENCY_ADMIN_FILE = path.resolve(DATA_DIR, 'nexio_emergency_admin.json');
const PLATFORM_FILE = path.resolve(DATA_DIR, 'nexio_platform.json');

interface StoredTransaction {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  type: 'credit' | 'debit';
  category: 'shorts' | 'kerja' | 'topup' | 'belanja' | 'reward' | 'transfer';
  method: string;
  timestamp: string;
  status: 'Masuk' | 'Keluar' | 'Berhasil' | 'Diproses' | 'Ditolak';
}

interface StoredRewardHistory {
  id: string;
  title: string;
  timestamp: string;
  displayDelta: string;
  isPositive: boolean;
  kind: 'shorts' | 'voucher' | 'mission';
}

interface StoredOrderDeliveredFile {
  id: string;
  fileName: string;
  label?: string;
  note?: string;
  sizeBytes: number;
  uploadedAt: string;
}

interface StoredOrderHostingInfo {
  domainUrl?: string;
  panelUrl?: string;
  username?: string;
  serverIp?: string;
  sslActive?: boolean;
  hostingStatus?: 'Menunggu Setup' | 'Aktif' | 'Ditangguhkan';
  expiresAt?: string;
  notes?: string;
  updatedAt?: string;
}

interface StoredOrder {
  id: string;
  productTitle: string;
  amount: number;
  method: string;
  status: 'Selesai' | 'Diproses' | 'Menunggu Verifikasi' | 'Ditolak';
  timestamp: string;
  createdAt?: string;
  updatedAt?: string;
  itemsCount: number;
  productIds?: string[];
  isWebHosting?: boolean;
  items?: {
    productId: string;
    title: string;
    fileName?: string;
    downloadToken?: string;
  }[];
  deliveredFiles?: StoredOrderDeliveredFile[];
  hostingInfo?: StoredOrderHostingInfo;
  requestedDomain?: string;
  customerNote?: string;
  adminMessage?: string;
  refunded?: boolean;
  hasUnreadDelivery?: boolean;
}

interface StoredDestination {
  id: string;
  provider: string;
  accountNumber: string;
  holderName: string;
}

interface StoredPreferences {
  notifPromo: boolean;
  notifWallet: boolean;
  notifKerja: boolean;
  autoPlayShorts: boolean;
  dataSaver: boolean;
  autoAdvanceShorts?: boolean;
  defaultMutedShorts?: boolean;
  shortsSpeed?: number;
  shortsCleanMode?: boolean;
}

const DEFAULT_USER_PREFERENCES: StoredPreferences = {
  notifPromo: true,
  notifWallet: true,
  notifKerja: true,
  autoPlayShorts: true,
  dataSaver: false,
  autoAdvanceShorts: true,
  defaultMutedShorts: false,
  shortsSpeed: 1,
  shortsCleanMode: false,
};

interface StoredUser {
  id: string;
  name: string;
  handle?: string;
  avatarUrl?: string;
  phone: string;
  bio?: string;
  creatorCategory?: string;
  websiteUrl?: string;
  location?: string;
  status?: 'active' | 'suspended';
  passwordSalt: string;
  passwordHash: string;
  walletPinSalt?: string;
  walletPinHash?: string;
  walletPinEnabled?: boolean;
  referralCode: string;
  referredBy: string | null;
  referralCount: number;
  walletBalance: number;
  rewardPoints: number;
  coins?: number;
  lastExchangeWeekKey?: string;
  dailyMissionState?: {
    dateKey: string;
    webBought: number;
    shortsUploaded: number;
    webPromoted: number;
    claimedBuyWeb: boolean;
    claimedUploadShorts: boolean;
    claimedPromoteWeb: boolean;
  };
  streakDays: number;
  claimedDaily: boolean;
  transactions: StoredTransaction[];
  rewardHistory: StoredRewardHistory[];
  likedShortIds: string[];
  bookmarkedShortIds: string[];
  followedHandles: string[];
  appliedJobIds: string[];
  completedJobIds?: string[];
  redeemedVoucherIds: string[];
  completedMissionIds?: string[];
  claimedAchievementIds?: string[];
  wishlistProductIds?: string[];
  orders?: StoredOrder[];
  savedDestinations?: StoredDestination[];
  preferences?: StoredPreferences;
  monetization?: MonetizationState;
  createdAt: string;
}

interface StoredAdminCredential {
  passwordSalt: string;
  passwordHash: string;
  claimedAt: string;
}

interface StoredPlatformData {
  settings: PlatformSettings;
  products: ProductItem[];
  jobs: FreelanceJob[];
  shorts: ShortItem[];
  telecomPackages: TelecomPackage[];
  followerPackages: FollowerPackage[];
  followerPurchaseLogs: FollowerPurchaseLog[];
  games: GameCatalogItem[];
  gameTopUpPackages: GameTopUpPackage[];
  gameTopUpOrders: GameTopUpOrder[];
  gameTopUpSettings: GameTopUpSettings;
  broadcasts: AdminBroadcast[];
  withdrawals: WithdrawalRequest[];
  topUpRequests: WalletTopUpRequest[];
  adRevenueLogs: AdRevenueLog[];
  platformAdRevenueTotal: number;
  auditLogs: AdminAuditLog[];
  securityState: SecurityState;
}

const DEFAULT_SECURITY_STATE: SecurityState = {
  globalFreeze: false,
  primaryAdminLocked: false,
  usersLocked: false,
  transactionsFrozen: false,
  lockReason: '',
  adminTokenVersion: 1,
  userTokenVersion: 1,
};

let cachedSecurityState: SecurityState = { ...DEFAULT_SECURITY_STATE };

function normalizeSecurityState(raw: unknown): SecurityState {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SECURITY_STATE };
  }
  const obj = raw as Partial<SecurityState>;
  return {
    globalFreeze: obj.globalFreeze === true,
    primaryAdminLocked: obj.primaryAdminLocked === true,
    usersLocked: obj.usersLocked === true,
    transactionsFrozen: obj.transactionsFrozen === true,
    lockReason: typeof obj.lockReason === 'string' ? obj.lockReason.slice(0, 300) : '',
    lockedAt: typeof obj.lockedAt === 'string' ? obj.lockedAt : undefined,
    lockedBy: typeof obj.lockedBy === 'string' ? obj.lockedBy.slice(0, 80) : undefined,
    adminTokenVersion:
      typeof obj.adminTokenVersion === 'number' &&
      Number.isFinite(obj.adminTokenVersion) &&
      obj.adminTokenVersion >= 1
        ? Math.floor(obj.adminTokenVersion)
        : 1,
    userTokenVersion:
      typeof obj.userTokenVersion === 'number' &&
      Number.isFinite(obj.userTokenVersion) &&
      obj.userTokenVersion >= 1
        ? Math.floor(obj.userTokenVersion)
        : 1,
  };
}

function toPublicSecurityStatus(sec: SecurityState): PublicSecurityStatus {
  return {
    globalFreeze: sec.globalFreeze,
    usersLocked: sec.usersLocked,
    transactionsFrozen: sec.transactionsFrozen,
    lockReason: sec.lockReason,
    lockedAt: sec.lockedAt,
  };
}

const DEFAULT_SETTINGS: PlatformSettings = {
  welcomeBalance: 25000,
  welcomePoints: 500,
  referralBonusBalance: 10000,
  referralBonusPoints: 500,
  dailyBonusBalance: 5000,
  dailyBonusPoints: 150,
  referralEnabled: true,
  maintenanceBanner: '',
  creatorSharePercent: 55,
  platformSharePercent: 45,
  monetMinFollowers: 1000,
  monetMinViews: 25000,
  adRevenuePerImpression: 100,
  autoMonetizeEnabled: true,
  minTopUpAmount: 50000,
  minWithdrawAmount: 150000,
  maxWithdrawAmount: 10000000,
  withdrawFeeAmount: 0,
  withdrawFeePercent: 5,
  minTransferAmount: 5000,
  coinValueRupiah: 25,
  exchangeFeePercent: 5,
  exchangeSundayOnly: true,
  walletQrisImageUrl: '',
  walletQrisMerchantName: 'NEXIO Digital',
  walletQrisInstructions:
    'Scan kode QRIS di atas dari aplikasi e-wallet atau m-banking kamu, transfer sesuai nominal (minimal Rp 50.000), lalu tekan tombol konfirmasi agar admin memverifikasi saldo.',
};

function getJakartaDateInfo() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  });
  const parts = fmt.formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value || '2026';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
  const dayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayOfWeek = dayMap[weekday] ?? 1;
  const dateKey = `${year}-${month}-${day}`;
  const isSunday = dayOfWeek === 0;
  // Week key anchored on the most recent Sunday (or today if Sunday)
  const utcAnchor = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const lastSunday = new Date(utcAnchor.getTime() - dayOfWeek * 86400_000);
  const weekKey = lastSunday.toISOString().slice(0, 10);
  const daysUntilNextSunday = isSunday ? 0 : 7 - dayOfWeek;
  const nextSundayDate = new Date(utcAnchor.getTime() + daysUntilNextSunday * 86400_000);
  const nextSundayLabel = nextSundayDate.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return { dateKey, dayOfWeek, isSunday, weekKey, nextSundayLabel };
}

function ensureUserDailyMissionState(user: StoredUser, dateKey?: string) {
  const todayKey = dateKey || getJakartaDateInfo().dateKey;
  if (!user.dailyMissionState || user.dailyMissionState.dateKey !== todayKey) {
    user.dailyMissionState = {
      dateKey: todayKey,
      webBought: 0,
      shortsUploaded: 0,
      webPromoted: 0,
      claimedBuyWeb: false,
      claimedUploadShorts: false,
      claimedPromoteWeb: false,
    };
  }
  return user.dailyMissionState;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_IMAGES_DIR)) {
    fs.mkdirSync(UPLOAD_IMAGES_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_VIDEOS_DIR)) {
    fs.mkdirSync(UPLOAD_VIDEOS_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_FILES_DIR)) {
    fs.mkdirSync(UPLOAD_FILES_DIR, { recursive: true });
  }
}

function assertSafePath(targetFile: string) {
  if (!targetFile.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
}

function sanitizeProductImages(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const valid: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 500) continue;
    if (
      trimmed.startsWith('/uploads/images/') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('http://')
    ) {
      valid.push(trimmed);
    }
    if (valid.length >= 6) break;
  }
  return valid;
}

function sanitizeDeliverableInput(raw: unknown): ProductItem['deliverableFile'] | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim() : '';
  const fileName = typeof obj.fileName === 'string' ? obj.fileName.trim() : '';
  const sizeBytes = typeof obj.sizeBytes === 'number' && Number.isFinite(obj.sizeBytes) ? obj.sizeBytes : 0;
  const uploadedAt = typeof obj.uploadedAt === 'string' ? obj.uploadedAt : new Date().toISOString();
  if (!/^file-[a-zA-Z0-9-]+$/.test(id) || !fileName) return undefined;
  const diskFile = path.resolve(UPLOAD_FILES_DIR, `${id}.bin`);
  if (!diskFile.startsWith(UPLOAD_FILES_DIR + path.sep) || !fs.existsSync(diskFile)) {
    return undefined;
  }
  return {
    id,
    fileName: fileName.slice(0, 120),
    sizeBytes,
    uploadedAt,
  };
}

function sanitizeHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return undefined;
    return parsed.toString().slice(0, 300);
  } catch {
    return undefined;
  }
}

function sanitizeHostingInfoInput(
  raw: unknown,
  existing?: StoredOrderHostingInfo
): StoredOrderHostingInfo {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const statusRaw = obj.hostingStatus;
  const hostingStatus: StoredOrderHostingInfo['hostingStatus'] =
    statusRaw === 'Menunggu Setup' || statusRaw === 'Aktif' || statusRaw === 'Ditangguhkan'
      ? statusRaw
      : existing?.hostingStatus || 'Menunggu Setup';
  const nextDomain =
    obj.domainUrl === '' || obj.domainUrl === null
      ? undefined
      : obj.domainUrl !== undefined
      ? sanitizeHttpUrl(obj.domainUrl)
      : existing?.domainUrl;
  const nextPanel =
    obj.panelUrl === '' || obj.panelUrl === null
      ? undefined
      : obj.panelUrl !== undefined
      ? sanitizeHttpUrl(obj.panelUrl)
      : existing?.panelUrl;
  return {
    domainUrl: nextDomain,
    panelUrl: nextPanel,
    username:
      typeof obj.username === 'string'
        ? obj.username.trim().slice(0, 100) || undefined
        : existing?.username,
    serverIp:
      typeof obj.serverIp === 'string'
        ? obj.serverIp.trim().slice(0, 64) || undefined
        : existing?.serverIp,
    sslActive:
      typeof obj.sslActive === 'boolean' ? obj.sslActive : Boolean(existing?.sslActive),
    hostingStatus,
    expiresAt:
      typeof obj.expiresAt === 'string'
        ? obj.expiresAt.trim().slice(0, 40) || undefined
        : existing?.expiresAt,
    notes:
      typeof obj.notes === 'string'
        ? obj.notes.trim().slice(0, 600) || undefined
        : existing?.notes,
    updatedAt: new Date().toISOString(),
  };
}

function ensureStarterWebDeliverables(platform: StoredPlatformData): boolean {
  ensureDataDir();
  const starterSpecs: Record<string, { id: string; fileName: string; title: string; subtitle: string }> = {
    'prod-template-portfolio': {
      id: 'file-starter-portfolio',
      fileName: 'template-website-portfolio-nexio.html',
      title: 'Portfolio Creative Starter — NEXIO Edition',
      subtitle: 'Template Landing Page & Portofolio Interaktif Siap Pakai',
    },
    'prod-toko-modern': {
      id: 'file-starter-toko',
      fileName: 'toko-online-modern-nexio.html',
      title: 'Toko Online Modern — NEXIO Storefront Kit',
      subtitle: 'Template Etalase E-Commerce Responsif dengan Keranjang & Checkout',
    },
    'prod-saas-kit': {
      id: 'file-starter-saas',
      fileName: 'saas-admin-analytics-nexio.html',
      title: 'SaaS Admin & Analytics Kit — NEXIO Pro',
      subtitle: 'Template Dashboard Analitik & Manajemen Pengguna Siap Deploy',
    },
  };

  let changed = false;
  platform.products = platform.products.map((prod) => {
    const spec = starterSpecs[prod.id];
    if (!spec || prod.deliverableFile) return prod;
    const diskPath = path.resolve(UPLOAD_FILES_DIR, `${spec.id}.bin`);
    if (!fs.existsSync(diskPath)) {
      const htmlContent = `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${spec.title}</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 0; background: #0b0c0e; color: #f8fafc; line-height: 1.6; }
    .hero { max-width: 880px; margin: 0 auto; padding: 64px 24px; }
    .badge { display: inline-block; padding: 6px 12px; border-radius: 999px; background: #facc15; color: #090a0c; font-weight: 700; font-size: 12px; }
    h1 { font-size: clamp(28px, 5vw, 44px); margin: 16px 0 8px; }
    .card { margin-top: 28px; padding: 24px; border-radius: 16px; background: #14161c; border: 1px solid rgba(250,204,21,0.25); }
    code { background: rgba(255,255,255,0.08); padding: 2px 6px; border-radius: 6px; }
  </style>
</head>
<body>
  <main class="hero">
    <span class="badge">LISENSI RESMI NEXIO MARKETPLACE</span>
    <h1>${spec.title}</h1>
    <p>${spec.subtitle}</p>
    <section class="card">
      <h2>Panduan Penggunaan Cepat</h2>
      <p>File paket web ini resmi milik pembeli melalui platform NEXIO. Anda dapat langsung mengedit file HTML/CSS ini atau mengunggahnya ke layanan hosting pilihan Anda.</p>
      <p>Produk: <strong>${prod.title}</strong> · Penjual: <strong>${prod.seller}</strong></p>
    </section>
  </main>
</body>
</html>\n`;
      fs.writeFileSync(diskPath, htmlContent, 'utf8');
    }
    const stat = fs.statSync(diskPath);
    changed = true;
    return {
      ...prod,
      deliverableFile: {
        id: spec.id,
        fileName: spec.fileName,
        sizeBytes: stat.size,
        uploadedAt: new Date().toISOString(),
      },
    };
  });
  return changed;
}

function atomicWriteJson(targetFile: string, data: unknown) {
  ensureDataDir();
  assertSafePath(targetFile);
  const baseName = path.basename(targetFile, '.json');
  const tempFile = path.resolve(DATA_DIR, `${baseName}.${process.pid}.${Date.now()}.tmp`);
  assertSafePath(tempFile);
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempFile, targetFile);
}

function readUsers(): StoredUser[] {
  ensureDataDir();
  assertSafePath(USERS_FILE);
  if (!fs.existsSync(USERS_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  atomicWriteJson(USERS_FILE, users);
}

function readAdminCred(): StoredAdminCredential | null {
  ensureDataDir();
  assertSafePath(ADMIN_FILE);
  if (!fs.existsSync(ADMIN_FILE)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(ADMIN_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.passwordSalt === 'string' &&
      typeof parsed.passwordHash === 'string'
    ) {
      return parsed as StoredAdminCredential;
    }
    return null;
  } catch {
    return null;
  }
}

function readEmergencyAdminCred(): StoredAdminCredential | null {
  ensureDataDir();
  assertSafePath(EMERGENCY_ADMIN_FILE);
  if (!fs.existsSync(EMERGENCY_ADMIN_FILE)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(EMERGENCY_ADMIN_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.passwordSalt === 'string' &&
      typeof parsed.passwordHash === 'string'
    ) {
      return parsed as StoredAdminCredential;
    }
    return null;
  } catch {
    return null;
  }
}

function readPlatform(): StoredPlatformData {
  ensureDataDir();
  assertSafePath(PLATFORM_FILE);
  if (!fs.existsSync(PLATFORM_FILE)) {
    const seeded: StoredPlatformData = {
      settings: { ...DEFAULT_SETTINGS },
      products: [...INITIAL_PRODUCTS],
      jobs: [...INITIAL_JOBS],
      shorts: [...INITIAL_SHORTS],
      telecomPackages: [...INITIAL_TELECOM_PACKAGES],
      followerPackages: [...INITIAL_FOLLOWER_PACKAGES],
      followerPurchaseLogs: [],
      games: [...INITIAL_GAME_CATALOG],
      gameTopUpPackages: [...INITIAL_GAME_TOPUP_PACKAGES],
      gameTopUpOrders: [],
      gameTopUpSettings: { ...DEFAULT_GAME_TOPUP_SETTINGS },
      broadcasts: [],
      withdrawals: [],
      topUpRequests: [],
      adRevenueLogs: [],
      platformAdRevenueTotal: 0,
      auditLogs: [],
      securityState: { ...DEFAULT_SECURITY_STATE },
    };
    ensureStarterWebDeliverables(seeded);
    cachedSecurityState = { ...seeded.securityState };
    atomicWriteJson(PLATFORM_FILE, seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(PLATFORM_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredPlatformData>;
    const hasPackages = Array.isArray(parsed.telecomPackages);
    const hasFollowerPackages = Array.isArray(parsed.followerPackages);
    const hasFollowerLogs = Array.isArray(parsed.followerPurchaseLogs);
    const hasGames = Array.isArray(parsed.games);
    const hasGamePackages = Array.isArray(parsed.gameTopUpPackages);
    const hasGameOrders = Array.isArray(parsed.gameTopUpOrders);
    const hasGameSettings = Boolean(parsed.gameTopUpSettings);
    const hasTopUpRequests = Array.isArray(parsed.topUpRequests);
    const hasAdLogs = Array.isArray(parsed.adRevenueLogs);
    const mergedSettings: PlatformSettings = { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) };
    // Migrate legacy default withdrawal limits (10rb / 50jt -> 150rb / 10jt)
    if (mergedSettings.minWithdrawAmount === 10000) {
      mergedSettings.minWithdrawAmount = 150000;
    }
    if (mergedSettings.maxWithdrawAmount === 50000000) {
      mergedSettings.maxWithdrawAmount = 10000000;
    }
    if (typeof mergedSettings.minTopUpAmount !== 'number' || !Number.isFinite(mergedSettings.minTopUpAmount) || mergedSettings.minTopUpAmount < 50000) {
      mergedSettings.minTopUpAmount = 50000;
    }
    if (typeof mergedSettings.coinValueRupiah !== 'number' || !Number.isFinite(mergedSettings.coinValueRupiah) || mergedSettings.coinValueRupiah < 1) {
      mergedSettings.coinValueRupiah = 25;
    }
    if (typeof mergedSettings.exchangeFeePercent !== 'number' || !Number.isFinite(mergedSettings.exchangeFeePercent)) {
      mergedSettings.exchangeFeePercent = 5;
    }
    if (typeof mergedSettings.exchangeSundayOnly !== 'boolean') {
      mergedSettings.exchangeSundayOnly = true;
    }
    if (typeof mergedSettings.withdrawFeePercent !== 'number' || !Number.isFinite(mergedSettings.withdrawFeePercent)) {
      mergedSettings.withdrawFeePercent = 5;
    }
    // Always keep split percentages consistent summing to 100%
    const safeCreatorPct = Math.min(99, Math.max(1, Math.round(mergedSettings.creatorSharePercent || 55)));
    mergedSettings.creatorSharePercent = safeCreatorPct;
    mergedSettings.platformSharePercent = 100 - safeCreatorPct;
    const platform: StoredPlatformData = {
      settings: mergedSettings,
      products: Array.isArray(parsed.products) ? parsed.products : [...INITIAL_PRODUCTS],
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : [...INITIAL_JOBS],
      shorts: Array.isArray(parsed.shorts) ? parsed.shorts : [...INITIAL_SHORTS],
      telecomPackages: hasPackages ? parsed.telecomPackages! : [...INITIAL_TELECOM_PACKAGES],
      followerPackages: hasFollowerPackages
        ? parsed.followerPackages!
        : [...INITIAL_FOLLOWER_PACKAGES],
      followerPurchaseLogs: hasFollowerLogs ? parsed.followerPurchaseLogs! : [],
      games: hasGames ? parsed.games! : [...INITIAL_GAME_CATALOG],
      gameTopUpPackages: hasGamePackages
        ? parsed.gameTopUpPackages!
        : [...INITIAL_GAME_TOPUP_PACKAGES],
      gameTopUpOrders: hasGameOrders ? parsed.gameTopUpOrders! : [],
      gameTopUpSettings: {
        ...DEFAULT_GAME_TOPUP_SETTINGS,
        ...(parsed.gameTopUpSettings || {}),
      },
      broadcasts: Array.isArray(parsed.broadcasts) ? parsed.broadcasts : [],
      withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
      topUpRequests: hasTopUpRequests ? parsed.topUpRequests! : [],
      adRevenueLogs: hasAdLogs ? parsed.adRevenueLogs! : [],
      platformAdRevenueTotal:
        typeof parsed.platformAdRevenueTotal === 'number' && Number.isFinite(parsed.platformAdRevenueTotal)
          ? parsed.platformAdRevenueTotal
          : 0,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      securityState: normalizeSecurityState(parsed.securityState),
    };
    cachedSecurityState = { ...platform.securityState };
    // Normalize starter Shorts: keep comments clean (account-only), gradual small starting views & likes
    const seededCommentIds = new Set(['c0', 'c0b', 'c1', 'c2', 'c3', 'c5']);
    const starterDefaults: Record<string, { viewsCount: number; likes: number; bookmarks: number; shares: number }> = {
      'short-official': { viewsCount: 24, likes: 3, bookmarks: 1, shares: 1 },
      'short-kucing': { viewsCount: 18, likes: 2, bookmarks: 1, shares: 0 },
      'short-alam': { viewsCount: 11, likes: 1, bookmarks: 0, shares: 0 },
      'short-coding': { viewsCount: 7, likes: 1, bookmarks: 0, shares: 0 },
    };
    const formatViews = (count: number) => {
      const safe = Math.max(0, Math.round(count));
      if (safe >= 1_000_000) return `${(safe / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
      if (safe >= 1_000) return `${(safe / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
      return String(safe);
    };
    let shortsMigrated = false;
    platform.shorts = platform.shorts.map((s) => {
      let next = s;
      const hadUnwantedComments =
        Array.isArray(s.comments) &&
        s.comments.some((c) => seededCommentIds.has(c.id) || c.author === 'Tamu NEXIO');
      if (hadUnwantedComments) {
        next = {
          ...next,
          comments: s.comments.filter(
            (c) => !seededCommentIds.has(c.id) && c.author !== 'Tamu NEXIO'
          ),
        };
        shortsMigrated = true;
      }
      const starter = starterDefaults[next.id];
      if (
        starter &&
        ((typeof next.viewsCount === 'number' && next.viewsCount >= 500) ||
          (typeof next.likes === 'number' && next.likes >= 50))
      ) {
        next = {
          ...next,
          viewsCount: starter.viewsCount,
          viewsLabel: formatViews(starter.viewsCount),
          likes: starter.likes,
          bookmarks: starter.bookmarks,
          shares: starter.shares,
        };
        shortsMigrated = true;
      } else if (typeof next.viewsCount !== 'number' || !Number.isFinite(next.viewsCount) || next.viewsCount < 0) {
        next = { ...next, viewsCount: 0, viewsLabel: '0' };
        shortsMigrated = true;
      }
      return next;
    });

    if (
      ensureStarterWebDeliverables(platform) ||
      shortsMigrated ||
      !hasPackages ||
      !hasFollowerPackages ||
      !hasFollowerLogs ||
      !hasGames ||
      !hasGamePackages ||
      !hasGameOrders ||
      !hasGameSettings ||
      !hasTopUpRequests ||
      !hasAdLogs
    ) {
      atomicWriteJson(PLATFORM_FILE, platform);
    }
    return platform;
  } catch {
    const fallback: StoredPlatformData = {
      settings: { ...DEFAULT_SETTINGS },
      products: [...INITIAL_PRODUCTS],
      jobs: [...INITIAL_JOBS],
      shorts: [...INITIAL_SHORTS],
      telecomPackages: [...INITIAL_TELECOM_PACKAGES],
      followerPackages: [...INITIAL_FOLLOWER_PACKAGES],
      followerPurchaseLogs: [],
      games: [...INITIAL_GAME_CATALOG],
      gameTopUpPackages: [...INITIAL_GAME_TOPUP_PACKAGES],
      gameTopUpOrders: [],
      gameTopUpSettings: { ...DEFAULT_GAME_TOPUP_SETTINGS },
      broadcasts: [],
      withdrawals: [],
      topUpRequests: [],
      adRevenueLogs: [],
      platformAdRevenueTotal: 0,
      auditLogs: [],
      securityState: { ...DEFAULT_SECURITY_STATE },
    };
    cachedSecurityState = { ...fallback.securityState };
    ensureStarterWebDeliverables(fallback);
    return fallback;
  }
}

function writePlatform(data: StoredPlatformData) {
  data.securityState = normalizeSecurityState(data.securityState);
  cachedSecurityState = { ...data.securityState };
  atomicWriteJson(PLATFORM_FILE, data);
}

function appendAuditLog(platform: StoredPlatformData, action: string, detail: string) {
  platform.auditLogs.unshift({
    id: `log-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    action,
    detail,
    createdAt: new Date().toISOString(),
  });
  platform.auditLogs = platform.auditLogs.slice(0, 50);
}

function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('62')) {
    digits = '0' + digits.slice(2);
  }
  if (!digits.startsWith('0')) {
    digits = '0' + digits;
  }
  if (digits.length < 9 || digits.length > 15) {
    return null;
  }
  return digits;
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const aDigest = crypto.createHash('sha256').update(a, 'utf8').digest();
  const bDigest = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(aDigest, bDigest);
}

type TokenRole = 'user' | 'admin' | 'emergency_admin';

function signToken(payloadObj: { uid?: string; role: TokenRole; ver?: number }): string {
  const ttlMs =
    payloadObj.role === 'emergency_admin'
      ? 6 * 60 * 60 * 1000
      : payloadObj.role === 'admin'
      ? 12 * 60 * 60 * 1000
      : 30 * 24 * 60 * 60 * 1000;
  const ver =
    payloadObj.ver ??
    (payloadObj.role === 'admin'
      ? cachedSecurityState.adminTokenVersion
      : payloadObj.role === 'user'
      ? cachedSecurityState.userTokenVersion
      : 1);
  const exp = Date.now() + ttlMs;
  const payload = Buffer.from(
    JSON.stringify({ ...payloadObj, ver, iat: Date.now(), exp }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { uid?: string; role: TokenRole; ver: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) {
      return null;
    }
    const ver = typeof parsed.ver === 'number' && Number.isFinite(parsed.ver) ? parsed.ver : 1;
    if (parsed.role === 'emergency_admin') {
      return { role: 'emergency_admin', ver };
    }
    if (parsed.role === 'admin') {
      if (ver !== cachedSecurityState.adminTokenVersion) {
        return null;
      }
      return { role: 'admin', ver };
    }
    if (typeof parsed.uid === 'string') {
      if (ver !== cachedSecurityState.userTokenVersion) {
        return null;
      }
      return { uid: parsed.uid, role: 'user', ver };
    }
    return null;
  } catch {
    return null;
  }
}

function signDownloadToken(productId: string, orderId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ pid: productId, oid: orderId, iat: Date.now() }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(`dl:${payload}`).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyDownloadToken(token: string, expectedProductId: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`dl:${payload}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed.pid === expectedProductId && typeof parsed.oid === 'string';
  } catch {
    return false;
  }
}

function generateUniqueReferralCode(existing: StoredUser[], phone: string): string {
  const existingSet = new Set(existing.map((u) => u.referralCode.toUpperCase()));
  const tail = phone.slice(-4);
  for (let i = 0; i < 10; i++) {
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const candidate = `NX${tail}${suffix.slice(0, 2)}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `NX${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function ensureUserMonetization(u: StoredUser, platform: StoredPlatformData): MonetizationState {
  const s = platform.settings;
  const existing = u.monetization;
  const base: MonetizationState = {
    eligible: Boolean(existing?.eligible),
    active: Boolean(existing?.active),
    suspendedByAdmin: Boolean(existing?.suspendedByAdmin),
    followersCount:
      typeof existing?.followersCount === 'number' && Number.isFinite(existing.followersCount)
        ? Math.max(0, Math.round(existing.followersCount))
        : 0,
    totalViewsCount:
      typeof existing?.totalViewsCount === 'number' && Number.isFinite(existing.totalViewsCount)
        ? Math.max(0, Math.round(existing.totalViewsCount))
        : 0,
    activatedAt: existing?.activatedAt,
    adsAfterMonetization:
      typeof existing?.adsAfterMonetization === 'number' && Number.isFinite(existing.adsAfterMonetization)
        ? Math.max(0, Math.round(existing.adsAfterMonetization))
        : 0,
    grossRevenueAfterMonetization:
      typeof existing?.grossRevenueAfterMonetization === 'number' &&
      Number.isFinite(existing.grossRevenueAfterMonetization)
        ? Math.max(0, Math.round(existing.grossRevenueAfterMonetization))
        : 0,
    creatorEarningsTotal:
      typeof existing?.creatorEarningsTotal === 'number' &&
      Number.isFinite(existing.creatorEarningsTotal)
        ? Math.max(0, Math.round(existing.creatorEarningsTotal))
        : 0,
    platformRevenueTotal:
      typeof existing?.platformRevenueTotal === 'number' &&
      Number.isFinite(existing.platformRevenueTotal)
        ? Math.max(0, Math.round(existing.platformRevenueTotal))
        : 0,
  };
  base.eligible =
    base.followersCount >= s.monetMinFollowers && base.totalViewsCount >= s.monetMinViews;
  u.monetization = base;
  return base;
}

function evaluateAutoMonetization(u: StoredUser, platform: StoredPlatformData): {
  changed: boolean;
  justActivated: boolean;
} {
  const prevActive = Boolean(u.monetization?.active);
  const prevEligible = Boolean(u.monetization?.eligible);
  const m = ensureUserMonetization(u, platform);
  let justActivated = false;

  if (
    platform.settings.autoMonetizeEnabled &&
    m.eligible &&
    !m.active &&
    !m.suspendedByAdmin
  ) {
    m.active = true;
    m.activatedAt = new Date().toISOString();
    justActivated = true;
    u.rewardHistory.unshift({
      id: `rh-monet-${Date.now()}`,
      title: `Monetisasi Aktif Otomatis (${platform.settings.creatorSharePercent}% Kreator)`,
      timestamp: 'Baru saja',
      displayDelta: 'AKTIF',
      isPositive: true,
      kind: 'shorts',
    });
    appendAuditLog(
      platform,
      'Monetisasi Otomatis Aktif',
      `${u.name} (${m.followersCount.toLocaleString('id-ID')} follower · ${m.totalViewsCount.toLocaleString('id-ID')} views)`
    );
  }

  return {
    changed: justActivated || prevActive !== m.active || prevEligible !== m.eligible,
    justActivated,
  };
}

function recordAdRevenueForUser(
  u: StoredUser,
  platform: StoredPlatformData,
  opts: {
    adsCount: number;
    shortId?: string;
    source: string;
    grossAmountOverride?: number;
  }
): {
  ok: boolean;
  error?: string;
  log?: AdRevenueLog;
} {
  evaluateAutoMonetization(u, platform);
  const m = ensureUserMonetization(u, platform);
  if (!m.active) {
    return {
      ok: false,
      error: 'Kreator belum memenuhi syarat monetisasi atau monetisasi sedang dijeda.',
    };
  }
  const safeAds = Math.max(1, Math.min(1_000_000, Math.round(opts.adsCount)));
  const creatorPct = Math.min(99, Math.max(1, Math.round(platform.settings.creatorSharePercent || 55)));
  const platformPct = 100 - creatorPct;
  const grossAmount =
    typeof opts.grossAmountOverride === 'number' &&
    Number.isFinite(opts.grossAmountOverride) &&
    opts.grossAmountOverride > 0
      ? Math.round(opts.grossAmountOverride)
      : safeAds * Math.max(1, Math.round(platform.settings.adRevenuePerImpression || 100));

  const creatorAmount = Math.floor((grossAmount * creatorPct) / 100);
  const platformAmount = grossAmount - creatorAmount;

  m.adsAfterMonetization += safeAds;
  m.grossRevenueAfterMonetization += grossAmount;
  m.creatorEarningsTotal += creatorAmount;
  m.platformRevenueTotal += platformAmount;
  if (!m.activatedAt) {
    m.activatedAt = new Date().toISOString();
  }
  u.monetization = m;

  u.walletBalance += creatorAmount;
  u.transactions.unshift({
    id: `trx-ad-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    title: `Pendapatan Iklan Shorts (${creatorPct}%)`,
    subtitle: `${safeAds.toLocaleString('id-ID')} iklan · Kotor ${formatShortRupiah(grossAmount)} (NEXIO ${platformPct}%: ${formatShortRupiah(platformAmount)})`,
    amount: creatorAmount,
    type: 'credit',
    category: 'shorts',
    method: 'Monetisasi Iklan',
    timestamp: 'Baru saja',
    status: 'Masuk',
  });
  u.transactions = u.transactions.slice(0, 120);

  u.rewardHistory.unshift({
    id: `rh-ad-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    title: `Pendapatan Iklan (${safeAds.toLocaleString('id-ID')} tayangan · ${creatorPct}%)`,
    timestamp: 'Baru saja',
    displayDelta: `+ ${formatShortRupiah(creatorAmount)}`,
    isPositive: true,
    kind: 'shorts',
  });
  u.rewardHistory = u.rewardHistory.slice(0, 120);

  const log: AdRevenueLog = {
    id: `adl-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    creatorUserId: u.id,
    creatorName: u.name,
    shortId: opts.shortId,
    adsCount: safeAds,
    grossAmount,
    creatorSharePercent: creatorPct,
    platformSharePercent: platformPct,
    creatorAmount,
    platformAmount,
    source: opts.source,
    createdAt: new Date().toISOString(),
  };

  platform.platformAdRevenueTotal = (platform.platformAdRevenueTotal || 0) + platformAmount;
  platform.adRevenueLogs.unshift(log);
  platform.adRevenueLogs = platform.adRevenueLogs.slice(0, 300);

  return { ok: true, log };
}

function sanitizeUser(u: StoredUser, platform?: StoredPlatformData) {
  const activePlatform = platform || readPlatform();
  const monetization = ensureUserMonetization(u, activePlatform);
  return {
    id: u.id,
    name: u.name,
    handle: u.handle || '',
    avatarUrl: u.avatarUrl || '',
    phone: u.phone,
    bio: u.bio || '',
    creatorCategory: u.creatorCategory || '',
    websiteUrl: u.websiteUrl || '',
    location: u.location || '',
    status: u.status === 'suspended' ? 'suspended' : 'active',
    referralCode: u.referralCode,
    referredBy: u.referredBy,
    referralCount: u.referralCount,
    walletBalance: u.walletBalance,
    rewardPoints: u.rewardPoints,
    coins: typeof u.coins === 'number' && Number.isFinite(u.coins) ? Math.max(0, Math.floor(u.coins)) : 0,
    lastExchangeWeekKey: u.lastExchangeWeekKey || undefined,
    dailyMissionState: ensureUserDailyMissionState({ ...u }),
    streakDays: u.streakDays,
    claimedDaily: u.claimedDaily,
    transactions: u.transactions,
    rewardHistory: u.rewardHistory,
    likedShortIds: u.likedShortIds,
    bookmarkedShortIds: u.bookmarkedShortIds,
    followedHandles: u.followedHandles,
    appliedJobIds: u.appliedJobIds,
    completedJobIds: Array.isArray(u.completedJobIds) ? u.completedJobIds : [],
    redeemedVoucherIds: u.redeemedVoucherIds,
    completedMissionIds: Array.isArray(u.completedMissionIds) ? u.completedMissionIds : [],
    claimedAchievementIds: Array.isArray(u.claimedAchievementIds) ? u.claimedAchievementIds : [],
    wishlistProductIds: Array.isArray(u.wishlistProductIds) ? u.wishlistProductIds : [],
    orders: Array.isArray(u.orders) ? u.orders : [],
    savedDestinations: Array.isArray(u.savedDestinations) ? u.savedDestinations : [],
    withdrawals: activePlatform.withdrawals.filter((w) => w.userId === u.id),
    topUpRequests: (activePlatform.topUpRequests || []).filter((t) => t.userId === u.id),
    walletPinSet: Boolean(u.walletPinHash),
    walletPinEnabled: Boolean(u.walletPinEnabled),
    preferences: { ...DEFAULT_USER_PREFERENCES, ...(u.preferences || {}) },
    monetization,
  };
}

function sanitizeAdminUser(u: StoredUser, platform?: StoredPlatformData) {
  const activePlatform = platform || readPlatform();
  const monetization = ensureUserMonetization(u, activePlatform);
  return {
    id: u.id,
    name: u.name,
    phone: u.phone,
    bio: u.bio || '',
    status: u.status === 'suspended' ? 'suspended' : 'active',
    referralCode: u.referralCode,
    referredBy: u.referredBy,
    referralCount: u.referralCount,
    walletBalance: u.walletBalance,
    rewardPoints: u.rewardPoints,
    transactionsCount: Array.isArray(u.transactions) ? u.transactions.length : 0,
    ordersCount: Array.isArray(u.orders) ? u.orders.length : 0,
    savedDestinations: Array.isArray(u.savedDestinations) ? u.savedDestinations : [],
    recentTransactions: Array.isArray(u.transactions) ? u.transactions.slice(0, 6) : [],
    monetization,
    createdAt: u.createdAt,
  };
}

function extractBearerToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  if (cachedSecurityState.primaryAdminLocked) {
    res.status(423).json({
      error:
        'Akses Admin Utama sedang dikunci oleh Admin Darurat. Silakan buka kembali melalui Panel Admin Darurat.',
      primaryAdminLocked: true,
    });
    return;
  }
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Akses admin diperlukan.' });
    return;
  }
  const verified = verifyToken(token);
  if (!verified || verified.role !== 'admin') {
    res.status(403).json({ error: 'Akses ditolak. Sesi admin tidak valid atau sudah dicabut.' });
    return;
  }
  next();
}

function requireEmergencyAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Akses Admin Darurat diperlukan.' });
    return;
  }
  const verified = verifyToken(token);
  if (!verified || verified.role !== 'emergency_admin') {
    res.status(403).json({ error: 'Akses ditolak. Sesi Admin Darurat tidak valid.' });
    return;
  }
  next();
}

function formatShortRupiah(n: number): string {
  return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // Ensure platform data & starter files are initialized on boot (also warms cachedSecurityState)
  readPlatform();

  // Emergency Lockdown Enforcement Middleware
  // Always exempts /api/emergency/* and /api/public/bootstrap so the Emergency Admin can always inspect & restore.
  app.use('/api', (req, res, next) => {
    const p = req.path || '';
    if (p.startsWith('/emergency') || p === '/public/bootstrap') {
      next();
      return;
    }

    const sec = cachedSecurityState;

    // Primary Admin routes blocked when locked by Emergency Admin (except status endpoint)
    if (p.startsWith('/ops')) {
      if (sec.primaryAdminLocked && p !== '/ops/status') {
        res.status(423).json({
          error:
            'Akses Admin Utama sedang dikunci oleh Admin Darurat. Gunakan Panel Admin Darurat untuk memulihkan.',
          primaryAdminLocked: true,
        });
        return;
      }
      next();
      return;
    }

    const isMutation = req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS';
    const isAuthEntry = p === '/auth/login' || p === '/auth/register' || p === '/auth/me';

    // Global master kill switch
    if (sec.globalFreeze && (isMutation || isAuthEntry)) {
      res.status(503).json({
        error:
          sec.lockReason ||
          'Sistem NEXIO sedang dibekukan sementara oleh Admin Darurat demi keamanan.',
        frozen: true,
        freezeType: 'global',
      });
      return;
    }

    // All user logins & mutating actions locked
    if (sec.usersLocked && (isMutation || isAuthEntry)) {
      res.status(503).json({
        error:
          sec.lockReason ||
          'Aktivitas dan login pengguna sedang dikunci sementara oleh Admin Darurat.',
        frozen: true,
        freezeType: 'users',
      });
      return;
    }

    // Financial / transactional endpoints frozen only
    if (sec.transactionsFrozen && isMutation) {
      const isTxRoute =
        p.startsWith('/wallet') ||
        p.startsWith('/orders') ||
        p.startsWith('/checkout') ||
        p.startsWith('/products/promote') ||
        p.startsWith('/reward/exchange') ||
        p.startsWith('/games/orders') ||
        p.startsWith('/telecom') ||
        p.startsWith('/followers') ||
        p === '/jobs/create' ||
        /^\/jobs\/[^/]+\/applications\/[^/]+\/pay$/.test(p);
      if (isTxRoute) {
        res.status(503).json({
          error:
            sec.lockReason ||
            'Seluruh transaksi, top up, penarikan, dan penukaran sedang dibekukan sementara oleh Admin Darurat.',
          frozen: true,
          freezeType: 'transactions',
        });
        return;
      }
    }

    next();
  });

  // Serve public uploaded product preview images (strictly confined to UPLOAD_IMAGES_DIR)
  app.get('/uploads/images/:fileName', (req, res) => {
    const rawName = String(req.params.fileName || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).end();
      return;
    }
    const resolved = path.resolve(UPLOAD_IMAGES_DIR, rawName);
    if (!resolved.startsWith(UPLOAD_IMAGES_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.sendFile(resolved);
  });

  // Serve uploaded Shorts videos (Express sendFile natively supports HTTP Range seeking)
  app.get('/uploads/videos/:fileName', (req, res) => {
    const rawName = String(req.params.fileName || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).end();
      return;
    }
    const resolved = path.resolve(UPLOAD_VIDEOS_DIR, rawName);
    if (!resolved.startsWith(UPLOAD_VIDEOS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.sendFile(resolved);
  });

  // Stream-upload real Shorts video or photo (no base64 bloat, no duration limit)
  app.post('/api/shorts/upload-media', (req, res) => {
    const rawMime = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const isVideo = rawMime.startsWith('video/');
    const isImage = rawMime.startsWith('image/');
    if (!isVideo && !isImage) {
      res.status(400).json({ error: 'File harus berupa video atau foto yang valid.' });
      return;
    }

    const mimeToExt: Record<string, string> = {
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mov',
      'video/x-m4v': 'm4v',
      'video/ogg': 'ogv',
      'video/3gpp': '3gp',
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };
    const ext = mimeToExt[rawMime];
    if (!ext) {
      res.status(400).json({
        error: isVideo
          ? 'Format video belum didukung. Gunakan MP4, WEBM, MOV, M4V, atau 3GP.'
          : 'Format foto belum didukung. Gunakan JPG, PNG, WEBP, atau GIF.',
      });
      return;
    }

    const maxBytes = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    const targetDir = isVideo ? UPLOAD_VIDEOS_DIR : UPLOAD_IMAGES_DIR;
    const urlPrefix = isVideo ? '/uploads/videos/' : '/uploads/images/';
    ensureDataDir();
    const safeName = `short-${isVideo ? 'vid' : 'img'}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const dest = path.resolve(targetDir, safeName);
    if (!dest.startsWith(targetDir + path.sep)) {
      res.status(400).json({ error: 'Path penyimpanan tidak valid.' });
      return;
    }

    const writeStream = fs.createWriteStream(dest);
    let received = 0;
    let aborted = false;

    const cleanup = () => {
      try {
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
      } catch {
        // Ignore cleanup failure
      }
    };

    req.on('data', (chunk: Buffer) => {
      if (aborted) return;
      received += chunk.length;
      if (received > maxBytes) {
        aborted = true;
        writeStream.destroy();
        cleanup();
        if (!res.headersSent) {
          res.status(413).json({
            error: isVideo
              ? 'Ukuran video maksimal 50 MB.'
              : 'Ukuran foto maksimal 10 MB.',
          });
        }
        return;
      }
      writeStream.write(chunk);
    });

    req.on('end', () => {
      if (aborted) return;
      if (received === 0) {
        writeStream.destroy();
        cleanup();
        res.status(400).json({ error: 'File media kosong.' });
        return;
      }
      writeStream.end(() => {
        res.status(201).json({
          mediaUrl: `${urlPrefix}${safeName}`,
          mediaType: isVideo ? 'video' : 'image',
          sizeBytes: received,
        });
      });
    });

    req.on('error', () => {
      aborted = true;
      writeStream.destroy();
      cleanup();
      if (!res.headersSent) {
        res.status(500).json({ error: 'Gagal menyimpan file media.' });
      }
    });
  });

  // Public bootstrap data (reflects admin-managed products, jobs, shorts, settings, broadcasts)
  app.get('/api/public/bootstrap', (_req, res) => {
    const platform = readPlatform();
    const publicJobs = platform.jobs.map(({ applications, ownerPhone: _p, ...rest }) => ({
      ...rest,
      applicantsCount: Math.max(rest.applicantsCount || 0, Array.isArray(applications) ? applications.length : 0),
    }));
    const jkt = getJakartaDateInfo();
    res.json({
      settings: platform.settings,
      securityStatus: toPublicSecurityStatus(platform.securityState),
      exchangeSchedule: {
        isSunday: jkt.isSunday,
        dateKey: jkt.dateKey,
        weekKey: jkt.weekKey,
        nextSundayLabel: jkt.nextSundayLabel,
        coinValueRupiah: Math.max(1, platform.settings.coinValueRupiah ?? 25),
        exchangeFeePercent: Math.min(25, Math.max(0, platform.settings.exchangeFeePercent ?? 5)),
        exchangeSundayOnly: platform.settings.exchangeSundayOnly !== false,
      },
      products: platform.products,
      jobs: publicJobs,
      shorts: platform.shorts,
      telecomPackages: platform.telecomPackages.filter((pkg) => pkg.active),
      followerPackages: platform.followerPackages.filter((pkg) => pkg.active),
      games: platform.games.filter((g) => g.active),
      gameTopUpPackages: platform.gameTopUpPackages.filter((pkg) => pkg.active),
      gameTopUpSettings: platform.gameTopUpSettings,
      broadcasts: platform.broadcasts,
    });
  });

  // =========================================================================
  // KERJA BOS & PEGAWAI (Post Job Rp 10.000, Apply, Confirm, Chat, Pay Salary)
  // =========================================================================
  const JOB_POSTING_FEE = 10000;

  app.get('/api/jobs/my-workspace', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk mengakses ruang Kerja.' });
      return;
    }
    const platform = readPlatform();
    const uid = verified.uid;

    const bosJobs = platform.jobs
      .filter((j) => j.ownerUserId === uid)
      .map((j) => ({
        ...j,
        applications: Array.isArray(j.applications) ? j.applications : [],
      }));

    const pegawaiApplications = platform.jobs.flatMap((j) =>
      (Array.isArray(j.applications) ? j.applications : [])
        .filter((a) => a.applicantUserId === uid)
        .map((a) => ({
          ...a,
          jobTitle: j.title,
          client: j.client,
          ownerName: j.ownerName || j.client,
          salaryAmount: j.salaryAmount || j.budgetMin,
          category: j.category,
          description: j.description,
          deadlineLabel: j.deadlineLabel,
          locationLabel: j.locationLabel,
        }))
    );

    res.json({ bosJobs, pegawaiApplications, postingFee: JOB_POSTING_FEE });
  });

  // Bos opens a new job listing (strictly pays Rp 10.000 from wallet)
  app.post('/api/jobs', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu sebagai Bos untuk membuka lowongan.' });
      return;
    }

    const { title, client, salaryAmount, category, description, locationLabel, deadlineLabel, skills } =
      req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ error: 'Judul lowongan kerja minimal 3 karakter.' });
      return;
    }
    const salary =
      typeof salaryAmount === 'number' && Number.isFinite(salaryAmount)
        ? Math.round(salaryAmount)
        : 0;
    if (salary < 10000 || salary > 100_000_000) {
      res.status(400).json({ error: 'Harga gaji harus antara Rp 10.000 dan Rp 100.000.000.' });
      return;
    }
    if (typeof description !== 'string' || description.trim().length < 10) {
      res.status(400).json({ error: 'Deskripsi pekerjaan minimal 10 karakter.' });
      return;
    }

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === verified.uid);
    if (uIdx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const bos = users[uIdx];
    if (bos.status === 'suspended') {
      res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
      return;
    }
    if ((bos.walletBalance || 0) < JOB_POSTING_FEE) {
      res.status(400).json({
        error: `Saldo dompet tidak mencukupi. Biaya buka lowongan Bos adalah ${formatShortRupiah(JOB_POSTING_FEE)}.`,
      });
      return;
    }

    const catStr =
      typeof category === 'string' && category.trim() ? category.trim() : 'Web Developer';
    const cleanSkills = Array.isArray(skills)
      ? skills
          .filter((s): s is string => typeof s === 'string' && Boolean(s.trim()))
          .map((s) => s.trim().slice(0, 32))
          .slice(0, 6)
      : [catStr, 'Tepat Waktu'];

    const platform = readPlatform();
    const newJob: FreelanceJob = {
      id: `job-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: title.trim().slice(0, 90),
      client:
        typeof client === 'string' && client.trim()
          ? client.trim().slice(0, 60)
          : bos.name,
      budgetMin: salary,
      budgetMax: salary,
      budgetLabel: `Rp ${salary.toLocaleString('id-ID')}`,
      salaryAmount: salary,
      postingFeePaid: JOB_POSTING_FEE,
      ownerUserId: bos.id,
      ownerName: bos.name,
      ownerPhone: bos.phone,
      deadlineLabel:
        typeof deadlineLabel === 'string' && deadlineLabel.trim()
          ? deadlineLabel.trim().slice(0, 40)
          : 'Fleksibel',
      locationLabel:
        typeof locationLabel === 'string' && locationLabel.trim()
          ? locationLabel.trim().slice(0, 40)
          : 'Remote',
      postedAgo: 'Baru saja',
      createdAt: new Date().toISOString(),
      category: catStr as FreelanceJob['category'],
      description: description.trim().slice(0, 1200),
      skills: cleanSkills.length > 0 ? cleanSkills : [catStr],
      iconType:
        catStr === 'Desain Grafis'
          ? 'design'
          : catStr === 'Editor Video'
          ? 'video'
          : 'web',
      applicantsCount: 0,
      applications: [],
    };

    bos.walletBalance -= JOB_POSTING_FEE;
    bos.transactions.unshift({
      id: `trx-jobfee-${Date.now()}`,
      title: `Biaya Buka Lowongan (${newJob.title})`,
      subtitle: 'Pembayaran pemasangan lowongan Bos via Dompet NEXIO',
      amount: JOB_POSTING_FEE,
      type: 'debit',
      category: 'kerja',
      method: 'Dompet NEXIO',
      timestamp: 'Baru saja',
      status: 'Keluar',
    });
    users[uIdx] = bos;
    writeUsers(users);

    platform.jobs.unshift(newJob);
    appendAuditLog(
      platform,
      'Bos Buka Lowongan Kerja',
      `${bos.name} · ${newJob.title} (Gaji ${formatShortRupiah(salary)} · Fee ${formatShortRupiah(JOB_POSTING_FEE)})`
    );
    writePlatform(platform);

    const { ownerPhone: _p, ...safeJob } = newJob;
    res.status(201).json({ job: safeJob, user: sanitizeUser(bos, platform) });
  });

  // Pegawai submits an application to a job
  app.post('/api/jobs/:jobId/apply', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk melamar pekerjaan.' });
      return;
    }
    const jobId = String(req.params.jobId || '');
    const { coverMessage } = req.body ?? {};
    if (typeof coverMessage !== 'string' || coverMessage.trim().length < 5) {
      res.status(400).json({ error: 'Tulis pesan lamaran minimal 5 karakter.' });
      return;
    }

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === verified.uid);
    if (uIdx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const pegawai = users[uIdx];
    if (pegawai.status === 'suspended') {
      res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
      return;
    }

    const platform = readPlatform();
    const jIdx = platform.jobs.findIndex((j) => j.id === jobId);
    if (jIdx === -1) {
      res.status(404).json({ error: 'Lowongan kerja tidak ditemukan.' });
      return;
    }
    const job = platform.jobs[jIdx];
    if (job.ownerUserId && job.ownerUserId === pegawai.id) {
      res.status(400).json({ error: 'Anda adalah Bos pemilik lowongan ini.' });
      return;
    }

    const apps = Array.isArray(job.applications) ? job.applications : [];
    if (apps.some((a) => a.applicantUserId === pegawai.id && a.status !== 'rejected')) {
      res.status(409).json({ error: 'Anda sudah melamar lowongan ini.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const newApp: JobApplication = {
      id: `app-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      jobId: job.id,
      applicantUserId: pegawai.id,
      applicantName: pegawai.name,
      applicantPhone: pegawai.phone,
      coverMessage: coverMessage.trim().slice(0, 800),
      status: 'pending',
      agreedSalary: job.salaryAmount || job.budgetMin,
      createdAt: nowIso,
      updatedAt: nowIso,
      messages: [
        {
          id: `msg-${Date.now()}`,
          senderUserId: pegawai.id,
          senderName: pegawai.name,
          senderRole: 'pegawai',
          text: coverMessage.trim().slice(0, 800),
          createdAt: nowIso,
        },
      ],
    };

    job.applications = [newApp, ...apps];
    job.applicantsCount = job.applications.length;
    platform.jobs[jIdx] = job;
    writePlatform(platform);

    if (!pegawai.appliedJobIds.includes(job.id)) {
      pegawai.appliedJobIds.push(job.id);
      users[uIdx] = pegawai;
      writeUsers(users);
    }

    res.status(201).json({ application: newApp, user: sanitizeUser(pegawai, platform) });
  });

  // Pegawai cancels a pending application
  app.delete('/api/jobs/:jobId/applications/:appId', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const jobId = String(req.params.jobId || '');
    const appId = String(req.params.appId || '');
    const platform = readPlatform();
    const jIdx = platform.jobs.findIndex((j) => j.id === jobId);
    if (jIdx === -1) {
      res.status(404).json({ error: 'Lowongan tidak ditemukan.' });
      return;
    }
    const job = platform.jobs[jIdx];
    const apps = Array.isArray(job.applications) ? job.applications : [];
    const target = apps.find((a) => a.id === appId);
    if (!target || target.applicantUserId !== verified.uid) {
      res.status(403).json({ error: 'Anda tidak berhak membatalkan lamaran ini.' });
      return;
    }
    if (target.status !== 'pending') {
      res.status(400).json({ error: 'Lamaran yang sudah dikonfirmasi atau dibayar tidak bisa dibatalkan.' });
      return;
    }
    job.applications = apps.filter((a) => a.id !== appId);
    job.applicantsCount = job.applications.length;
    platform.jobs[jIdx] = job;
    writePlatform(platform);

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === verified.uid);
    if (uIdx !== -1) {
      users[uIdx].appliedJobIds = users[uIdx].appliedJobIds.filter((id) => id !== jobId);
      writeUsers(users);
      res.json({ success: true, user: sanitizeUser(users[uIdx], platform) });
      return;
    }
    res.json({ success: true });
  });

  // Bos confirms (accepted) or rejects an application
  app.patch('/api/jobs/:jobId/applications/:appId/status', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || (verified.role !== 'user' && verified.role !== 'admin')) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const jobId = String(req.params.jobId || '');
    const appId = String(req.params.appId || '');
    const { status, bosNote } = req.body ?? {};
    if (status !== 'accepted' && status !== 'rejected') {
      res.status(400).json({ error: 'Status konfirmasi harus accepted atau rejected.' });
      return;
    }

    const platform = readPlatform();
    const jIdx = platform.jobs.findIndex((j) => j.id === jobId);
    if (jIdx === -1) {
      res.status(404).json({ error: 'Lowongan tidak ditemukan.' });
      return;
    }
    const job = platform.jobs[jIdx];
    if (verified.role === 'user' && job.ownerUserId !== verified.uid) {
      res.status(403).json({ error: 'Hanya Bos pemilik lowongan yang dapat mengkonfirmasi lamaran.' });
      return;
    }

    const apps = Array.isArray(job.applications) ? job.applications : [];
    const aIdx = apps.findIndex((a) => a.id === appId);
    if (aIdx === -1) {
      res.status(404).json({ error: 'Lamaran tidak ditemukan.' });
      return;
    }
    const appEntry = apps[aIdx];
    if (appEntry.status === 'paid') {
      res.status(409).json({ error: 'Lamaran ini sudah dibayar dan selesai.' });
      return;
    }

    const nowIso = new Date().toISOString();
    appEntry.status = status;
    appEntry.bosNote = typeof bosNote === 'string' ? bosNote.trim().slice(0, 300) || undefined : undefined;
    appEntry.updatedAt = nowIso;
    appEntry.messages = Array.isArray(appEntry.messages) ? appEntry.messages : [];
    appEntry.messages.push({
      id: `msg-sys-${Date.now()}`,
      senderUserId: 'system',
      senderName: 'Sistem NEXIO',
      senderRole: 'system',
      text:
        status === 'accepted'
          ? `Bos telah mengkonfirmasi & menerima lamaran ${appEntry.applicantName}.${appEntry.bosNote ? ` Catatan: ${appEntry.bosNote}` : ''}`
          : `Lamaran ditolak oleh Bos.${appEntry.bosNote ? ` Alasan: ${appEntry.bosNote}` : ''}`,
      createdAt: nowIso,
    });

    apps[aIdx] = appEntry;
    job.applications = apps;
    platform.jobs[jIdx] = job;
    writePlatform(platform);

    res.json({ application: appEntry });
  });

  // Chat messages between Bos and Pegawai (strict participant check)
  app.get('/api/jobs/:jobId/applications/:appId/messages', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || (verified.role !== 'user' && verified.role !== 'admin')) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk membuka chat.' });
      return;
    }
    const jobId = String(req.params.jobId || '');
    const appId = String(req.params.appId || '');
    const platform = readPlatform();
    const job = platform.jobs.find((j) => j.id === jobId);
    const appEntry = job?.applications?.find((a) => a.id === appId);
    if (!job || !appEntry) {
      res.status(404).json({ error: 'Percakapan tidak ditemukan.' });
      return;
    }
    const isBos = verified.role === 'user' && job.ownerUserId === verified.uid;
    const isPegawai = verified.role === 'user' && appEntry.applicantUserId === verified.uid;
    if (!isBos && !isPegawai && verified.role !== 'admin') {
      res.status(403).json({ error: 'Anda tidak memiliki akses ke percakapan ini.' });
      return;
    }
    res.json({ messages: appEntry.messages || [], status: appEntry.status });
  });

  app.post('/api/jobs/:jobId/applications/:appId/messages', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk mengirim pesan.' });
      return;
    }
    const { text } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }
    const jobId = String(req.params.jobId || '');
    const appId = String(req.params.appId || '');
    const platform = readPlatform();
    const jIdx = platform.jobs.findIndex((j) => j.id === jobId);
    const job = platform.jobs[jIdx];
    const aIdx = job?.applications ? job.applications.findIndex((a) => a.id === appId) : -1;
    if (jIdx === -1 || aIdx === -1) {
      res.status(404).json({ error: 'Percakapan tidak ditemukan.' });
      return;
    }
    const appEntry = job.applications![aIdx];
    const isBos = job.ownerUserId === verified.uid;
    const isPegawai = appEntry.applicantUserId === verified.uid;
    if (!isBos && !isPegawai) {
      res.status(403).json({ error: 'Anda tidak memiliki akses ke percakapan ini.' });
      return;
    }

    const users = readUsers();
    const sender = users.find((u) => u.id === verified.uid);
    const nowIso = new Date().toISOString();
    const msg: JobChatMessage = {
      id: `msg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      senderUserId: verified.uid,
      senderName: sender?.name || (isBos ? job.ownerName || 'Bos' : appEntry.applicantName),
      senderRole: isBos ? 'bos' : 'pegawai',
      text: text.trim().slice(0, 800),
      createdAt: nowIso,
    };
    appEntry.messages = [...(appEntry.messages || []), msg].slice(-200);
    appEntry.updatedAt = nowIso;
    job.applications![aIdx] = appEntry;
    platform.jobs[jIdx] = job;
    writePlatform(platform);

    res.status(201).json({ message: msg, messages: appEntry.messages });
  });

  // Bos pays Pegawai salary directly from Dompet NEXIO -> enters Pegawai's Dompet NEXIO
  app.post('/api/jobs/:jobId/applications/:appId/pay', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu sebagai Bos.' });
      return;
    }
    const jobId = String(req.params.jobId || '');
    const appId = String(req.params.appId || '');
    const platform = readPlatform();
    const jIdx = platform.jobs.findIndex((j) => j.id === jobId);
    const job = platform.jobs[jIdx];
    const aIdx = job?.applications ? job.applications.findIndex((a) => a.id === appId) : -1;
    if (jIdx === -1 || aIdx === -1) {
      res.status(404).json({ error: 'Lamaran pekerjaan tidak ditemukan.' });
      return;
    }
    if (job.ownerUserId !== verified.uid) {
      res.status(403).json({ error: 'Hanya Bos pemilik lowongan yang bisa membayar gaji.' });
      return;
    }
    const appEntry = job.applications![aIdx];
    if (appEntry.status === 'paid') {
      res.status(409).json({ error: 'Gaji untuk pegawai ini sudah dibayarkan sebelumnya.' });
      return;
    }
    if (appEntry.status !== 'accepted') {
      res.status(400).json({ error: 'Konfirmasi & terima lamaran pegawai terlebih dahulu sebelum membayar gaji.' });
      return;
    }

    const payAmount = Math.round(appEntry.agreedSalary || job.salaryAmount || job.budgetMin);
    if (!Number.isFinite(payAmount) || payAmount < 1000) {
      res.status(400).json({ error: 'Nominal gaji tidak valid.' });
      return;
    }

    const users = readUsers();
    const bosIdx = users.findIndex((u) => u.id === verified.uid);
    const pegIdx = users.findIndex((u) => u.id === appEntry.applicantUserId);
    if (bosIdx === -1 || pegIdx === -1) {
      res.status(404).json({ error: 'Akun Bos atau Pegawai tidak ditemukan.' });
      return;
    }
    const bos = users[bosIdx];
    const pegawai = users[pegIdx];
    if (bos.status === 'suspended') {
      res.status(403).json({ error: 'Akun Bos sedang dinonaktifkan sementara.' });
      return;
    }
    if ((bos.walletBalance || 0) < payAmount) {
      res.status(400).json({
        error: `Saldo dompet Bos tidak mencukupi. Dibutuhkan ${formatShortRupiah(payAmount)} untuk membayar gaji pegawai.`,
      });
      return;
    }

    // Atomic wallet transfer: Bos wallet -> Pegawai wallet
    const nowIso = new Date().toISOString();
    bos.walletBalance -= payAmount;
    bos.transactions.unshift({
      id: `trx-pay-${Date.now()}`,
      title: `Bayar Gaji (${job.title})`,
      subtitle: `Dibayar ke pegawai ${pegawai.name} via Dompet NEXIO`,
      amount: payAmount,
      type: 'debit',
      category: 'kerja',
      method: 'Dompet NEXIO',
      timestamp: 'Baru saja',
      status: 'Keluar',
    });

    pegawai.walletBalance = (pegawai.walletBalance || 0) + payAmount;
    pegawai.completedJobIds = pegawai.completedJobIds || [];
    if (!pegawai.completedJobIds.includes(job.id)) {
      pegawai.completedJobIds.push(job.id);
    }
    pegawai.transactions.unshift({
      id: `trx-salary-${Date.now()}-${crypto.randomBytes(1).toString('hex')}`,
      title: `Gaji Diterima (${job.title})`,
      subtitle: `Dibayar oleh Bos ${bos.name} masuk Dompet NEXIO`,
      amount: payAmount,
      type: 'credit',
      category: 'kerja',
      method: 'Dompet NEXIO',
      timestamp: 'Baru saja',
      status: 'Masuk',
    });

    users[bosIdx] = bos;
    users[pegIdx] = pegawai;
    writeUsers(users);

    appEntry.status = 'paid';
    appEntry.paidAmount = payAmount;
    appEntry.paidAt = nowIso;
    appEntry.updatedAt = nowIso;
    appEntry.messages = Array.isArray(appEntry.messages) ? appEntry.messages : [];
    appEntry.messages.push({
      id: `msg-pay-${Date.now()}`,
      senderUserId: 'system',
      senderName: 'Sistem NEXIO',
      senderRole: 'system',
      text: `Gaji sebesar ${formatShortRupiah(payAmount)} telah dibayarkan dari Dompet Bos langsung ke Dompet ${pegawai.name}.`,
      createdAt: nowIso,
    });
    job.applications![aIdx] = appEntry;
    platform.jobs[jIdx] = job;
    appendAuditLog(
      platform,
      'Bayar Gaji Kerja (Bos -> Pegawai)',
      `${bos.name} -> ${pegawai.name} · ${job.title} (${formatShortRupiah(payAmount)})`
    );
    writePlatform(platform);

    res.json({ application: appEntry, user: sanitizeUser(bos, platform) });
  });

  // Server-authoritative Shorts Follower Package purchase
  // Strictly adds followersCount ONLY — NEVER increments totalViewsCount
  app.post('/api/followers/purchase', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({
        error: 'Silakan masuk atau daftar akun terlebih dahulu agar pengikut otomatis masuk ke akun Shorts Anda.',
      });
      return;
    }

    const { packageId, method } = req.body ?? {};
    if (method !== 'saldo' && method !== 'qris') {
      res.status(400).json({ error: 'Metode pembayaran tidak valid.' });
      return;
    }

    const platform = readPlatform();
    const pkg = platform.followerPackages.find((p) => p.id === packageId && p.active);
    if (!pkg) {
      res.status(404).json({ error: 'Paket pengikut tidak ditemukan atau sedang nonaktif.' });
      return;
    }

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === verified.uid);
    if (uIdx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }

    const user = users[uIdx];
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
      return;
    }

    if (method === 'saldo') {
      if (user.walletBalance < pkg.price) {
        res.status(400).json({
          error: 'Saldo NEXIO tidak mencukupi. Gunakan QRIS / DANA atau Top Up saldo terlebih dahulu.',
        });
        return;
      }
      user.walletBalance -= pkg.price;
    }

    // Strictly increment followersCount ONLY — do NOT modify totalViewsCount
    const monet = ensureUserMonetization(user, platform);
    monet.followersCount += pkg.followersCount;
    user.monetization = monet;

    const autoCheck = evaluateAutoMonetization(user, platform);

    const payLabel = method === 'saldo' ? 'Saldo NEXIO' : 'QRIS / DANA';
    const orderId = `ord-fol-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const newOrder: StoredOrder = {
      id: orderId,
      productTitle: `${pkg.label} (Akun Shorts · Bukan Viewer)`,
      amount: pkg.price,
      method: payLabel,
      status: 'Selesai',
      timestamp: 'Baru saja',
      itemsCount: 1,
    };

    user.transactions.unshift({
      id: `trx-fol-${Date.now()}`,
      title: `Beli ${pkg.label}`,
      subtitle: 'Otomatis masuk ke akun Shorts · Tidak menambah viewer',
      amount: pkg.price,
      type: 'debit',
      category: 'belanja',
      method: payLabel,
      timestamp: 'Baru saja',
      status: 'Berhasil',
    });
    user.orders = [newOrder, ...(user.orders || [])].slice(0, 100);
    user.rewardHistory.unshift({
      id: `rh-fol-${Date.now()}`,
      title: `+${pkg.followersCount.toLocaleString('id-ID')} Pengikut Shorts (Bukan Viewer)`,
      timestamp: 'Baru saja',
      displayDelta: `+${pkg.followersCount.toLocaleString('id-ID')} Fol`,
      isPositive: true,
      kind: 'shorts',
    });

    const purchaseLog: FollowerPurchaseLog = {
      id: `flog-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      packageId: pkg.id,
      packageLabel: pkg.label,
      followersAdded: pkg.followersCount,
      amount: pkg.price,
      method: payLabel,
      createdAt: new Date().toISOString(),
    };
    platform.followerPurchaseLogs = [purchaseLog, ...(platform.followerPurchaseLogs || [])].slice(0, 300);
    appendAuditLog(
      platform,
      'Pembelian Pengikut Shorts',
      `${user.name} membeli ${pkg.label} (${formatShortRupiah(pkg.price)} · ${payLabel}) — hanya pengikut, bukan viewer`
    );

    users[uIdx] = user;
    writeUsers(users);
    writePlatform(platform);

    res.status(201).json({
      order: newOrder,
      package: pkg,
      log: purchaseLog,
      justActivated: autoCheck.justActivated,
      user: sanitizeUser(user, platform),
    });
  });

  // Server-authoritative Pulsa & Paket Data purchase
  app.post('/api/pulsa-data/purchase', (req, res) => {
    const { packageId, phoneNumber, operator, method } = req.body ?? {};
    const cleanPhone =
      typeof phoneNumber === 'string' ? phoneNumber.replace(/[^0-9]/g, '') : '';
    if (cleanPhone.length < 9 || cleanPhone.length > 15) {
      res.status(400).json({ error: 'Nomor HP tujuan tidak valid (9–15 digit).' });
      return;
    }
    if (method !== 'saldo' && method !== 'qris') {
      res.status(400).json({ error: 'Metode pembayaran tidak valid.' });
      return;
    }

    const platform = readPlatform();
    const pkg = platform.telecomPackages.find((p) => p.id === packageId && p.active);
    if (!pkg) {
      res.status(404).json({ error: 'Paket tidak ditemukan atau sedang nonaktif.' });
      return;
    }

    const safeOp = typeof operator === 'string' && operator.trim() ? operator.trim().slice(0, 24) : pkg.operator;
    const orderTitle =
      pkg.type === 'data'
        ? `Paket Data ${pkg.label} (${safeOp})`
        : `Pulsa ${pkg.label} (${safeOp})`;
    const payLabel = method === 'saldo' ? 'Saldo NEXIO' : 'QRIS / DANA';
    const orderId = `ord-td-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const newOrder: StoredOrder = {
      id: orderId,
      productTitle: `${orderTitle} · ${cleanPhone}`,
      amount: pkg.price,
      method: payLabel,
      status: 'Selesai',
      timestamp: 'Baru saja',
      itemsCount: 1,
    };

    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (verified && verified.role === 'user' && verified.uid) {
      const users = readUsers();
      const uIdx = users.findIndex((u) => u.id === verified.uid);
      if (uIdx === -1) {
        res.status(404).json({ error: 'Akun tidak ditemukan.' });
        return;
      }
      const user = users[uIdx];
      if (user.status === 'suspended') {
        res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
        return;
      }
      if (method === 'saldo') {
        if (user.walletBalance < pkg.price) {
          res.status(400).json({ error: 'Saldo NEXIO tidak mencukupi untuk pembelian ini.' });
          return;
        }
        user.walletBalance -= pkg.price;
      }

      user.transactions.unshift({
        id: `trx-${Date.now()}`,
        title: orderTitle,
        subtitle: `Nomor tujuan ${cleanPhone} · ${pkg.validityLabel}`,
        amount: pkg.price,
        type: 'debit',
        category: 'topup',
        method: payLabel,
        timestamp: 'Baru saja',
        status: 'Berhasil',
      });
      user.orders = [newOrder, ...(user.orders || [])].slice(0, 100);
      user.rewardPoints += 50;
      user.rewardHistory.unshift({
        id: `rh-${Date.now()}`,
        title: pkg.type === 'data' ? 'Beli Paket Data' : 'Isi Pulsa',
        timestamp: 'Baru saja',
        displayDelta: '+ 50 Poin',
        isPositive: true,
        kind: 'mission',
      });
      users[uIdx] = user;
      writeUsers(users);
      res.status(201).json({ order: newOrder, package: pkg, user: sanitizeUser(user, platform) });
      return;
    }

    res.status(201).json({ order: newOrder, package: pkg });
  });

  // Helper to sanitize game order for public tracking (no phone/private user data exposed)
  const sanitizeTrackedGameOrder = (o: GameTopUpOrder) => ({
    id: o.id,
    orderCode: o.orderCode,
    gameId: o.gameId,
    gameName: o.gameName,
    currencyLabel: o.currencyLabel,
    playerId: o.playerId,
    zoneId: o.zoneId,
    packageId: o.packageId,
    packageLabel: o.packageLabel,
    bonusLabel: o.bonusLabel,
    amount: o.amount,
    paymentMethod: o.paymentMethod,
    paymentLabel: o.paymentLabel,
    paymentRef: o.paymentRef,
    status: o.status,
    adminNote: o.adminNote,
    providerRef: o.providerRef,
    refunded: o.refunded,
    createdAt: o.createdAt,
    paymentVerifiedAt: o.paymentVerifiedAt,
    processingAt: o.processingAt,
    deliveredAt: o.deliveredAt,
    rejectedAt: o.rejectedAt,
  });

  // Server-authoritative Top Up Game Order Creation (supports 7-step flow & QRIS admin confirmation)
  app.post('/api/game-topup/orders', (req, res) => {
    const { gameId, packageId, playerId, zoneId, paymentMethod, paymentNote } = req.body ?? {};
    const cleanPlayerId = typeof playerId === 'string' ? playerId.trim().slice(0, 48) : '';
    const cleanZoneId = typeof zoneId === 'string' ? zoneId.trim().slice(0, 32) : '';
    const cleanPayNote = typeof paymentNote === 'string' ? paymentNote.trim().slice(0, 80) : '';

    if (cleanPlayerId.length < 3) {
      res.status(400).json({ error: 'Masukkan ID akun game yang valid (minimal 3 karakter).' });
      return;
    }
    if (paymentMethod !== 'saldo' && paymentMethod !== 'qris') {
      res.status(400).json({ error: 'Metode pembayaran harus Saldo NEXIO atau QRIS.' });
      return;
    }

    const platform = readPlatform();
    const game = platform.games.find((g) => g.id === gameId && g.active);
    if (!game) {
      res.status(404).json({ error: 'Game tidak ditemukan atau sedang tidak tersedia.' });
      return;
    }
    if (game.requiresZone && cleanZoneId.length < 1) {
      res.status(400).json({ error: `${game.zoneLabel || 'Zone ID'} wajib diisi untuk ${game.name}.` });
      return;
    }
    const pkg = platform.gameTopUpPackages.find(
      (p) => p.id === packageId && p.gameId === game.id && p.active
    );
    if (!pkg) {
      res.status(404).json({ error: 'Nominal top up tidak ditemukan atau sedang nonaktif.' });
      return;
    }

    const gSettings = platform.gameTopUpSettings || DEFAULT_GAME_TOPUP_SETTINGS;
    const nowIso = new Date().toISOString();
    const orderId = `ord-game-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const orderCode = `NXG-${Math.floor(100000 + Math.random() * 900000)}`;
    const paymentRef =
      cleanPayNote ||
      (paymentMethod === 'qris'
        ? `QRIS-${orderCode.slice(-6)}`
        : `SLD-${orderCode.slice(-6)}`);
    const paymentLabel = paymentMethod === 'saldo' ? 'Saldo NEXIO' : 'QRIS / DANA';

    // Admin confirmation rules (QRIS defaults to requiring Admin confirmation!)
    const needsAdminConfirm =
      paymentMethod === 'qris'
        ? gSettings.requireAdminConfirmQris !== false
        : Boolean(gSettings.requireAdminConfirmSaldo);

    const initialStatus: GameTopUpOrder['status'] = needsAdminConfirm
      ? 'awaiting_payment_confirmation'
      : gSettings.autoProcessOnConfirm !== false
      ? 'processing'
      : 'payment_verified';

    const orderTitle = `${game.name} · ${pkg.label}${pkg.bonusLabel ? ` (${pkg.bonusLabel})` : ''}`;
    const targetLabel = cleanZoneId ? `${cleanPlayerId} (${cleanZoneId})` : cleanPlayerId;

    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (paymentMethod === 'saldo' && (!verified || verified.role !== 'user' || !verified.uid)) {
      res.status(401).json({
        error: 'Silakan masuk akun terlebih dahulu untuk membayar dengan Saldo NEXIO, atau gunakan QRIS.',
      });
      return;
    }

    let userId: string | null = null;
    let userName = 'Pelanggan Tamu';
    let userPhone = '-';
    let transactionId: string | undefined;
    let updatedUserPayload: ReturnType<typeof sanitizeUser> | undefined;

    if (verified && verified.role === 'user' && verified.uid) {
      const users = readUsers();
      const uIdx = users.findIndex((u) => u.id === verified.uid);
      if (uIdx === -1) {
        res.status(404).json({ error: 'Akun tidak ditemukan.' });
        return;
      }
      const user = users[uIdx];
      if (user.status === 'suspended') {
        res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
        return;
      }
      if (paymentMethod === 'saldo') {
        if (user.walletBalance < pkg.price) {
          res.status(400).json({
            error: 'Saldo NEXIO tidak mencukupi. Gunakan QRIS atau lakukan Top Up saldo terlebih dahulu.',
          });
          return;
        }
        user.walletBalance -= pkg.price;
      }

      userId = user.id;
      userName = user.name;
      userPhone = user.phone;
      transactionId = `trx-game-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;

      user.transactions.unshift({
        id: transactionId,
        title: `Top Up ${orderTitle}`,
        subtitle: `ID Game ${targetLabel} · Kode ${orderCode}`,
        amount: pkg.price,
        type: 'debit',
        category: 'topup',
        method: paymentLabel,
        timestamp: 'Baru saja',
        status: needsAdminConfirm ? 'Diproses' : 'Berhasil',
      });

      const userOrderStatus: StoredOrder['status'] = needsAdminConfirm ? 'Menunggu Verifikasi' : 'Diproses';
      user.orders = [
        {
          id: orderId,
          productTitle: `${orderTitle} · ${targetLabel}`,
          amount: pkg.price,
          method: paymentLabel,
          status: userOrderStatus,
          timestamp: 'Baru saja',
          itemsCount: 1,
        },
        ...(user.orders || []),
      ].slice(0, 100);

      users[uIdx] = user;
      writeUsers(users);
      updatedUserPayload = sanitizeUser(user, platform);
    }

    const newGameOrder: GameTopUpOrder = {
      id: orderId,
      orderCode,
      userId,
      userName,
      userPhone,
      gameId: game.id,
      gameName: game.name,
      currencyLabel: game.currencyLabel,
      playerId: cleanPlayerId,
      zoneId: cleanZoneId || undefined,
      packageId: pkg.id,
      packageLabel: pkg.label,
      bonusLabel: pkg.bonusLabel,
      amount: pkg.price,
      paymentMethod,
      paymentLabel,
      paymentRef,
      status: initialStatus,
      transactionId,
      createdAt: nowIso,
      paymentVerifiedAt: needsAdminConfirm ? undefined : nowIso,
      processingAt:
        !needsAdminConfirm && gSettings.autoProcessOnConfirm !== false ? nowIso : undefined,
    };

    platform.gameTopUpOrders = [newGameOrder, ...(platform.gameTopUpOrders || [])].slice(0, 500);
    writePlatform(platform);

    res.status(201).json({
      order: sanitizeTrackedGameOrder(newGameOrder),
      user: updatedUserPayload,
    });
  });

  // Track a single game top-up order (by id or orderCode)
  app.get('/api/game-topup/orders/track/:idOrCode', (req, res) => {
    const key = String(req.params.idOrCode || '').trim();
    if (!key) {
      res.status(400).json({ error: 'Kode pesanan tidak valid.' });
      return;
    }
    const platform = readPlatform();
    const found = (platform.gameTopUpOrders || []).find(
      (o) => o.id === key || o.orderCode.toLowerCase() === key.toLowerCase()
    );
    if (!found) {
      res.status(404).json({ error: 'Pesanan top up game tidak ditemukan.' });
      return;
    }
    res.json({ order: sanitizeTrackedGameOrder(found) });
  });

  // Logged-in user's own game top-up order history
  app.get('/api/game-topup/my-orders', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk akun untuk melihat riwayat top up game.' });
      return;
    }
    const platform = readPlatform();
    const mine = (platform.gameTopUpOrders || [])
      .filter((o) => o.userId === verified.uid)
      .slice(0, 50)
      .map(sanitizeTrackedGameOrder);
    res.json({ orders: mine });
  });

  // Publish a new Short (persisted in platform.shorts, supports uploaded video & photo with native duration)
  app.post('/api/shorts', (req, res) => {
    const {
      caption,
      soundTitle,
      hashtags,
      artwork,
      coverDataUrl,
      mediaUrl,
      mediaType,
      durationSec,
    } = req.body ?? {};
    if (typeof caption !== 'string' || caption.trim().length < 2) {
      res.status(400).json({ error: 'Caption Shorts minimal 2 karakter.' });
      return;
    }

    const allowedArts = new Set(['cat-cute', 'nature-id', 'anime-art', 'coding-tips']);
    const safeArtwork =
      typeof artwork === 'string' && allowedArts.has(artwork)
        ? (artwork as ShortItem['artwork'])
        : 'coding-tips';

    let savedMediaUrl: string | undefined;
    let savedMediaType: 'image' | 'video' | undefined;

    if (typeof mediaUrl === 'string' && mediaUrl.trim()) {
      const cleanUrl = mediaUrl.trim();
      if (cleanUrl.startsWith('/uploads/videos/') && /^[a-zA-Z0-9._-]+$/.test(cleanUrl.slice('/uploads/videos/'.length))) {
        const fileCheck = path.resolve(UPLOAD_VIDEOS_DIR, cleanUrl.slice('/uploads/videos/'.length));
        if (fileCheck.startsWith(UPLOAD_VIDEOS_DIR + path.sep) && fs.existsSync(fileCheck)) {
          savedMediaUrl = cleanUrl;
          savedMediaType = 'video';
        }
      } else if (cleanUrl.startsWith('/uploads/images/') && /^[a-zA-Z0-9._-]+$/.test(cleanUrl.slice('/uploads/images/'.length))) {
        const fileCheck = path.resolve(UPLOAD_IMAGES_DIR, cleanUrl.slice('/uploads/images/'.length));
        if (fileCheck.startsWith(UPLOAD_IMAGES_DIR + path.sep) && fs.existsSync(fileCheck)) {
          savedMediaUrl = cleanUrl;
          savedMediaType = 'image';
        }
      }
      if (!savedMediaUrl) {
        res.status(400).json({ error: 'File media yang diunggah tidak ditemukan.' });
        return;
      }
    } else if (typeof coverDataUrl === 'string' && coverDataUrl.startsWith('data:image/')) {
      const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(coverDataUrl);
      if (!match) {
        res.status(400).json({ error: 'Foto hanya mendukung PNG, JPG, WEBP, atau GIF.' });
        return;
      }
      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length === 0 || buf.length > 10 * 1024 * 1024) {
        res.status(400).json({ error: 'Ukuran foto maksimal 10 MB.' });
        return;
      }
      ensureDataDir();
      const safeName = `short-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const dest = path.resolve(UPLOAD_IMAGES_DIR, safeName);
      if (!dest.startsWith(UPLOAD_IMAGES_DIR + path.sep)) {
        res.status(400).json({ error: 'Path penyimpanan tidak valid.' });
        return;
      }
      fs.writeFileSync(dest, buf);
      savedMediaUrl = `/uploads/images/${safeName}`;
      savedMediaType = 'image';
    }

    if (!savedMediaType && (mediaType === 'video' || mediaType === 'image')) {
      savedMediaType = mediaType;
    }

    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    let authorId: string | undefined;
    let creatorName = 'Kreator NEXIO';
    let handle = '@Kreator_NEXIO';
    let isVerified = false;
    let updatedUserPayload: ReturnType<typeof sanitizeUser> | undefined;

    const platform = readPlatform();

    if (verified && verified.role === 'user' && verified.uid) {
      const users = readUsers();
      const uIdx = users.findIndex((u) => u.id === verified.uid);
      if (uIdx !== -1) {
        const user = users[uIdx];
        if (user.status === 'suspended') {
          res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
          return;
        }
        authorId = user.id;
        creatorName = user.name;
        const cleanHandle =
          (user.handle || user.name).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24) || 'Kreator';
        handle = `@${cleanHandle}`;
        isVerified = true;
        user.rewardPoints += 50;
        if (savedMediaType !== 'image') {
          const ms = ensureUserDailyMissionState(user);
          ms.shortsUploaded += 1;
        }
        user.rewardHistory.unshift({
          id: `rh-${Date.now()}`,
          title: savedMediaType === 'image' ? 'Upload Foto Shorts' : 'Upload Video Shorts',
          timestamp: 'Baru saja',
          displayDelta: '+ 50 Poin',
          isPositive: true,
          kind: 'shorts',
        });
        users[uIdx] = user;
        writeUsers(users);
        updatedUserPayload = sanitizeUser(user, platform);
      }
    }

    const cleanTags = Array.isArray(hashtags)
      ? hashtags
          .filter((t): t is string => typeof t === 'string' && t.trim().length > 1)
          .slice(0, 6)
          .map((t) => (t.startsWith('#') ? t.trim().slice(0, 24) : `#${t.trim().slice(0, 23)}`))
      : ['#NEXIO', '#Shorts'];

    // Preserve exact native duration for videos (no artificial 10–60s cap); 0/undefined for photos
    let safeDuration: number | undefined;
    if (savedMediaType === 'image') {
      safeDuration = 0;
    } else if (typeof durationSec === 'number' && Number.isFinite(durationSec) && durationSec > 0) {
      safeDuration = Math.max(1, Math.round(durationSec));
    } else if (savedMediaType === 'video') {
      safeDuration = undefined;
    } else {
      safeDuration = 20;
    }

    const newShort: ShortItem = {
      id: `short-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      authorId,
      handle,
      creatorName,
      creatorAvatarUrl:
        authorId && updatedUserPayload?.avatarUrl ? updatedUserPayload.avatarUrl : undefined,
      verified: isVerified,
      caption: caption.trim().slice(0, 240),
      soundTitle:
        typeof soundTitle === 'string' && soundTitle.trim()
          ? soundTitle.trim().slice(0, 80)
          : savedMediaType === 'image'
          ? 'Postingan Foto - NEXIO'
          : 'Original Sound - NEXIO',
      hashtags: cleanTags.length > 0 ? cleanTags : ['#NEXIO', '#Shorts'],
      viewsLabel: '0',
      viewsCount: 0,
      likes: 0,
      bookmarks: 0,
      shares: 0,
      artwork: safeArtwork,
      mediaUrl: savedMediaUrl,
      mediaType: savedMediaType,
      dateLabel: 'Baru saja',
      durationSec: safeDuration,
      isTrending: true,
      comments: [],
    };

    platform.shorts.unshift(newShort);
    platform.shorts = platform.shorts.slice(0, 120);
    writePlatform(platform);

    res.status(201).json({
      short: newShort,
      ...(updatedUserPayload ? { user: updatedUserPayload } : {}),
    });
  });

  // Update creator's own Short
  app.patch('/api/shorts/:id', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk untuk mengedit video Shorts kamu.' });
      return;
    }
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const idx = platform.shorts.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Video Shorts tidak ditemukan.' });
      return;
    }
    const target = platform.shorts[idx];
    if (target.authorId !== verified.uid) {
      res.status(403).json({ error: 'Kamu hanya bisa mengedit video Shorts milikmu sendiri.' });
      return;
    }

    const { caption, soundTitle, hashtags } = req.body ?? {};
    if (typeof caption === 'string' && caption.trim().length >= 2) {
      target.caption = caption.trim().slice(0, 240);
    }
    if (typeof soundTitle === 'string' && soundTitle.trim()) {
      target.soundTitle = soundTitle.trim().slice(0, 80);
    }
    if (Array.isArray(hashtags)) {
      const cleanTags = hashtags
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 1)
        .slice(0, 6)
        .map((t) => (t.startsWith('#') ? t.trim().slice(0, 24) : `#${t.trim().slice(0, 23)}`));
      if (cleanTags.length > 0) target.hashtags = cleanTags;
    }

    platform.shorts[idx] = target;
    writePlatform(platform);
    res.json({ short: target });
  });

  // Delete creator's own Short
  app.delete('/api/shorts/:id', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk untuk menghapus video Shorts milikmu.' });
      return;
    }
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const target = platform.shorts.find((s) => s.id === id);
    if (!target) {
      res.status(404).json({ error: 'Video Shorts tidak ditemukan.' });
      return;
    }
    if (target.authorId !== verified.uid) {
      res.status(403).json({ error: 'Kamu hanya bisa menghapus video Shorts milikmu sendiri.' });
      return;
    }
    platform.shorts = platform.shorts.filter((s) => s.id !== id);
    writePlatform(platform);
    res.json({ success: true });
  });

  // Increment Short view count gradually (+1 per real watch, starting from 0)
  app.post('/api/shorts/:id/view', (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const idx = platform.shorts.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Video Shorts tidak ditemukan.' });
      return;
    }
    const target = platform.shorts[idx];
    const currentCount =
      typeof target.viewsCount === 'number' && Number.isFinite(target.viewsCount)
        ? Math.max(0, Math.round(target.viewsCount))
        : 0;
    const nextCount = currentCount + 1;
    const nextLabel =
      nextCount >= 1_000_000
        ? `${(nextCount / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
        : nextCount >= 1_000
        ? `${(nextCount / 1_000).toFixed(1).replace(/\.0$/, '')}K`
        : String(nextCount);
    target.viewsCount = nextCount;
    target.viewsLabel = nextLabel;
    platform.shorts[idx] = target;
    writePlatform(platform);
    res.json({ viewsCount: nextCount, viewsLabel: nextLabel, short: target });
  });

  // Toggle Short like count persistently (+1 / -1)
  app.post('/api/shorts/:id/like', (req, res) => {
    const id = String(req.params.id || '');
    const { liked } = req.body ?? {};
    const platform = readPlatform();
    const idx = platform.shorts.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Video Shorts tidak ditemukan.' });
      return;
    }
    const target = platform.shorts[idx];
    const delta = liked === false ? -1 : 1;
    target.likes = Math.max(0, (Number(target.likes) || 0) + delta);
    platform.shorts[idx] = target;
    writePlatform(platform);
    res.json({ likes: target.likes, short: target });
  });

  // Add comment to a Short (ONLY logged-in account holders allowed)
  app.post('/api/shorts/:id/comments', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Hanya pemilik akun yang dapat berkomentar. Silakan masuk terlebih dahulu.' });
      return;
    }

    const user = readUsers().find((u) => u.id === verified.uid);
    if (!user) {
      res.status(401).json({ error: 'Akun tidak ditemukan. Silakan masuk kembali.' });
      return;
    }
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan sementara.' });
      return;
    }

    const id = String(req.params.id || '');
    const { text } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Komentar tidak boleh kosong.' });
      return;
    }

    const platform = readPlatform();
    const idx = platform.shorts.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Video Shorts tidak ditemukan.' });
      return;
    }

    const comment = {
      id: `c-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      author: user.handle ? user.handle.replace(/^@/, '') : user.name,
      text: text.trim().slice(0, 220),
      timeAgo: 'Baru saja',
    };

    platform.shorts[idx].comments.unshift(comment);
    platform.shorts[idx].comments = platform.shorts[idx].comments.slice(0, 100);
    writePlatform(platform);
    res.status(201).json({ comment, short: platform.shorts[idx] });
  });

  // Increment Short share count
  app.post('/api/shorts/:id/share', (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const idx = platform.shorts.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Video Shorts tidak ditemukan.' });
      return;
    }
    platform.shorts[idx].shares += 1;
    writePlatform(platform);
    res.json({ shares: platform.shorts[idx].shares });
  });

  // Server-authoritative checkout (issues signed download tokens for deliverable web files)
  app.post('/api/orders/checkout', (req, res) => {
    const { items, method, promoCode, requestedDomain, customerNote } = req.body ?? {};
    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
      res.status(400).json({ error: 'Keranjang belanja kosong.' });
      return;
    }
    if (method !== 'saldo' && method !== 'qris') {
      res.status(400).json({ error: 'Metode pembayaran tidak valid.' });
      return;
    }

    const platform = readPlatform();
    let subtotal = 0;
    let totalCount = 0;
    const resolvedItems: { product: ProductItem; quantity: number }[] = [];

    for (const rawItem of items) {
      const pid = typeof rawItem?.productId === 'string' ? rawItem.productId : '';
      const qty =
        typeof rawItem?.quantity === 'number' && Number.isFinite(rawItem.quantity)
          ? Math.max(1, Math.min(20, Math.round(rawItem.quantity)))
          : 1;
      const product = platform.products.find((p) => p.id === pid);
      if (!product) {
        res.status(404).json({ error: 'Salah satu produk di keranjang tidak ditemukan.' });
        return;
      }
      subtotal += product.price * qty;
      totalCount += qty;
      resolvedItems.push({ product, quantity: qty });
    }

    const discount = promoCode === 'NEXIO80' ? Math.round(subtotal * 0.25) : 0;
    const total = Math.max(0, subtotal - discount);
    const orderId = `ord-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const orderTitle =
      resolvedItems.length === 1
        ? resolvedItems[0].product.title
        : `Pembelian ${resolvedItems.length} Produk Digital`;
    const payLabel = method === 'saldo' ? 'Saldo NEXIO' : 'QRIS / DANA';

    const purchasedItems = resolvedItems.map(({ product }) => ({
      productId: product.id,
      title: product.title,
      fileName: product.deliverableFile?.fileName,
      downloadToken: product.deliverableFile ? signDownloadToken(product.id, orderId) : undefined,
    }));

    const isWebHosting = resolvedItems.some(
      ({ product }) => product.category === 'website-hosting' || product.isWebsiteListing
    );
    const initialDeliveredFiles: StoredOrderDeliveredFile[] = resolvedItems
      .filter(({ product }) => Boolean(product.deliverableFile))
      .map(({ product }) => ({
        id: product.deliverableFile!.id,
        fileName: product.deliverableFile!.fileName,
        label: product.title,
        note: 'File bawaan produk siap diunduh.',
        sizeBytes: product.deliverableFile!.sizeBytes,
        uploadedAt: product.deliverableFile!.uploadedAt || new Date().toISOString(),
      }));
    const nowIso = new Date().toISOString();
    const safeDomain =
      typeof requestedDomain === 'string' && requestedDomain.trim()
        ? requestedDomain.trim().slice(0, 120)
        : undefined;
    const safeNote =
      typeof customerNote === 'string' && customerNote.trim()
        ? customerNote.trim().slice(0, 500)
        : undefined;
    const needsAdminDelivery = isWebHosting && initialDeliveredFiles.length === 0;

    const newOrder: StoredOrder = {
      id: orderId,
      productTitle: orderTitle,
      amount: total,
      method: payLabel,
      status: needsAdminDelivery ? 'Diproses' : 'Selesai',
      timestamp: 'Baru saja',
      createdAt: nowIso,
      updatedAt: nowIso,
      itemsCount: totalCount,
      productIds: resolvedItems.map((i) => i.product.id),
      isWebHosting,
      items: purchasedItems,
      deliveredFiles: initialDeliveredFiles.length > 0 ? initialDeliveredFiles : undefined,
      requestedDomain: safeDomain,
      customerNote: safeNote,
      hostingInfo: isWebHosting
        ? {
            hostingStatus: 'Menunggu Setup',
            sslActive: false,
            updatedAt: nowIso,
          }
        : undefined,
    };

    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;

    if (verified && verified.role === 'user' && verified.uid) {
      const users = readUsers();
      const uIdx = users.findIndex((u) => u.id === verified.uid);
      if (uIdx === -1) {
        res.status(404).json({ error: 'Akun tidak ditemukan.' });
        return;
      }
      const user = users[uIdx];
      if (user.status === 'suspended') {
        res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
        return;
      }
      if (method === 'saldo') {
        if (user.walletBalance < total) {
          res.status(400).json({ error: 'Saldo NEXIO tidak mencukupi untuk checkout ini.' });
          return;
        }
        user.walletBalance -= total;
      }

      user.transactions.unshift({
        id: `trx-${Date.now()}`,
        title: orderTitle,
        subtitle: 'Pesanan berhasil diproses',
        amount: total,
        type: 'debit',
        category: 'belanja',
        method: payLabel,
        timestamp: 'Baru saja',
        status: 'Keluar',
      });
      user.orders = [newOrder, ...(user.orders || [])].slice(0, 100);
      user.rewardPoints += 150;
      const hasWebPurchase = Boolean(newOrder.isWebHosting) || /web|hosting|domain|landing|portfolio|toko/i.test(orderTitle);
      if (hasWebPurchase) {
        const ms = ensureUserDailyMissionState(user);
        ms.webBought += 1;
      }
      user.rewardHistory.unshift({
        id: `rh-buy-${Date.now()}`,
        title: hasWebPurchase ? 'Pembelian Website (Dapat Poin)' : 'Pembelian Produk Digital',
        timestamp: 'Baru saja',
        displayDelta: '+ 150 Poin',
        isPositive: true,
        kind: 'mission',
      });
      users[uIdx] = user;
      writeUsers(users);
      res.status(201).json({ order: newOrder, user: sanitizeUser(user, platform) });
      return;
    }

    // Guest checkout (returns server-signed order & download tokens)
    res.status(201).json({ order: newOrder });
  });

  // Purchase-verified web/digital file download
  app.get('/api/products/:productId/download', (req, res) => {
    const productId = String(req.params.productId || '');
    const platform = readPlatform();
    const product = platform.products.find((p) => p.id === productId);
    if (!product || !product.deliverableFile) {
      res.status(404).json({ error: 'File web untuk produk ini belum tersedia.' });
      return;
    }

    let authorized = false;

    const dlToken =
      typeof req.query.downloadToken === 'string'
        ? req.query.downloadToken
        : typeof req.headers['x-download-token'] === 'string'
        ? req.headers['x-download-token']
        : '';

    if (dlToken && verifyDownloadToken(dlToken, productId)) {
      authorized = true;
    }

    if (!authorized) {
      const authTok = extractBearerToken(req);
      const verified = authTok ? verifyToken(authTok) : null;
      if (verified && verified.role === 'user' && verified.uid) {
        const users = readUsers();
        const user = users.find((u) => u.id === verified.uid);
        if (
          user &&
          user.status !== 'suspended' &&
          (user.orders || []).some(
            (ord) =>
              (ord.productIds && ord.productIds.includes(productId)) ||
              (ord.items && ord.items.some((i) => i.productId === productId))
          )
        ) {
          authorized = true;
        }
      }
    }

    if (!authorized) {
      res.status(403).json({
        error: 'Akses ditolak. Anda harus membeli produk ini terlebih dahulu untuk mengunduh file.',
      });
      return;
    }

    const fileId = product.deliverableFile.id;
    if (!/^file-[a-zA-Z0-9-]+$/.test(fileId)) {
      res.status(404).json({ error: 'File tidak ditemukan di penyimpanan.' });
      return;
    }
    const diskPath = path.resolve(UPLOAD_FILES_DIR, `${fileId}.bin`);
    if (!diskPath.startsWith(UPLOAD_FILES_DIR + path.sep) || !fs.existsSync(diskPath)) {
      res.status(404).json({ error: 'Berkas fisik tidak ditemukan di server.' });
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.download(diskPath, product.deliverableFile.fileName);
  });

  // Download a file delivered by Admin specifically to a user's order
  app.get('/api/orders/:orderId/files/:fileId/download', (req, res) => {
    const authTok = extractBearerToken(req);
    const verified = authTok ? verifyToken(authTok) : null;
    if (!verified || (verified.role !== 'user' && verified.role !== 'admin')) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk mengunduh file pesanan.' });
      return;
    }
    const orderId = String(req.params.orderId || '');
    const fileId = String(req.params.fileId || '');
    if (!/^file-[a-zA-Z0-9-]+$/.test(fileId)) {
      res.status(404).json({ error: 'File pesanan tidak valid.' });
      return;
    }

    const users = readUsers();
    let matchedOrder: StoredOrder | undefined;
    for (const u of users) {
      if (verified.role === 'user' && u.id !== verified.uid) continue;
      if (verified.role === 'user' && u.status === 'suspended') {
        res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
        return;
      }
      const found = (u.orders || []).find((o) => o.id === orderId);
      if (found) {
        matchedOrder = found;
        break;
      }
    }

    if (!matchedOrder) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan atau Anda tidak memiliki akses.' });
      return;
    }

    const fileEntry = (matchedOrder.deliveredFiles || []).find((f) => f.id === fileId);
    if (!fileEntry) {
      res.status(404).json({ error: 'Berkas tidak tersedia pada pesanan ini.' });
      return;
    }

    const diskPath = path.resolve(UPLOAD_FILES_DIR, `${fileEntry.id}.bin`);
    if (!diskPath.startsWith(UPLOAD_FILES_DIR + path.sep) || !fs.existsSync(diskPath)) {
      res.status(404).json({ error: 'Berkas fisik tidak ditemukan di penyimpanan server.' });
      return;
    }

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.download(diskPath, fileEntry.fileName);
  });

  // Owning user submits requested domain / revision note for an order
  app.patch('/api/orders/:orderId/customer-note', (req, res) => {
    const authTok = extractBearerToken(req);
    const verified = authTok ? verifyToken(authTok) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const orderId = String(req.params.orderId || '');
    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === verified.uid);
    if (uIdx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const user = users[uIdx];
    const oIdx = (user.orders || []).findIndex((o) => o.id === orderId);
    if (oIdx === -1) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }

    const { requestedDomain, customerNote } = req.body ?? {};
    const ord = user.orders![oIdx];
    if (typeof requestedDomain === 'string') {
      ord.requestedDomain = requestedDomain.trim().slice(0, 120) || undefined;
    }
    if (typeof customerNote === 'string') {
      ord.customerNote = customerNote.trim().slice(0, 500) || undefined;
    }
    ord.updatedAt = new Date().toISOString();
    user.orders![oIdx] = ord;
    users[uIdx] = user;
    writeUsers(users);
    const platform = readPlatform();
    res.json({ order: ord, user: sanitizeUser(user, platform) });
  });

  // Owning user marks an order's new admin delivery as read
  app.post('/api/orders/:orderId/mark-read', (req, res) => {
    const authTok = extractBearerToken(req);
    const verified = authTok ? verifyToken(authTok) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const orderId = String(req.params.orderId || '');
    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === verified.uid);
    if (uIdx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const user = users[uIdx];
    const oIdx = (user.orders || []).findIndex((o) => o.id === orderId);
    if (oIdx === -1) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    user.orders![oIdx].hasUnreadDelivery = false;
    users[uIdx] = user;
    writeUsers(users);
    const platform = readPlatform();
    res.json({ user: sanitizeUser(user, platform) });
  });

  // Check referral code validity (public safe check, returns masked first name only)
  app.get('/api/referral/check/:code', (req, res) => {
    const platform = readPlatform();
    if (!platform.settings.referralEnabled) {
      res.json({ valid: false, message: 'Program referal sedang dinonaktifkan sementara.' });
      return;
    }

    const rawCode = String(req.params.code || '').trim().toUpperCase();
    if (!rawCode || rawCode.length > 24) {
      res.status(400).json({ valid: false, message: 'Format kode referal tidak valid.' });
      return;
    }
    const users = readUsers();
    const owner = users.find(
      (u) => u.referralCode.toUpperCase() === rawCode && u.status !== 'suspended'
    );
    if (!owner) {
      res.json({ valid: false, message: 'Kode referal tidak ditemukan.' });
      return;
    }
    const firstName = owner.name.split(' ')[0] || 'Member';
    res.json({
      valid: true,
      referrerName: firstName,
      bonusAmount: platform.settings.referralBonusBalance,
    });
  });

  // Register using phone number + password + optional referral code
  app.post('/api/auth/register', (req, res) => {
    const { name, phone, password, referralCode } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
      res.status(400).json({ error: 'Nama lengkap minimal 2 karakter.' });
      return;
    }
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      res
        .status(400)
        .json({ error: 'Nomor HP tidak valid (gunakan 9-15 digit, contoh 08123456789).' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
      return;
    }

    const platform = readPlatform();
    const users = readUsers();
    if (users.some((u) => u.phone === normalizedPhone)) {
      res.status(409).json({ error: 'Nomor HP ini sudah terdaftar. Silakan masuk.' });
      return;
    }

    let referredByCode: string | null = null;
    let referrerIndex = -1;
    if (typeof referralCode === 'string' && referralCode.trim().length > 0) {
      if (!platform.settings.referralEnabled) {
        res.status(400).json({
          error: 'Program referal sedang nonaktif. Kosongkan kode referal untuk mendaftar.',
        });
        return;
      }
      const cleanRef = referralCode.trim().toUpperCase();
      referrerIndex = users.findIndex(
        (u) => u.referralCode.toUpperCase() === cleanRef && u.status !== 'suspended'
      );
      if (referrerIndex === -1) {
        res.status(400).json({
          error: 'Kode referal tidak ditemukan atau tidak aktif. Periksa kembali atau kosongkan.',
        });
        return;
      }
      referredByCode = users[referrerIndex].referralCode;
    }

    const { salt, hash } = hashPassword(password);
    const myReferralCode = generateUniqueReferralCode(users, normalizedPhone);
    const welcomeBalance = platform.settings.welcomeBalance;
    const welcomePoints = platform.settings.welcomePoints;
    const refBal = platform.settings.referralBonusBalance;
    const refPts = platform.settings.referralBonusPoints;

    const baseBalance = welcomeBalance + (referredByCode ? refBal : 0);
    const basePoints = welcomePoints + (referredByCode ? refPts : 0);
    const nowLabel = 'Baru saja';

    const initialTransactions: StoredTransaction[] = [
      {
        id: `trx-${Date.now()}-1`,
        title: 'Bonus Pendaftaran Akun NEXIO',
        subtitle: 'Saldo awal member baru',
        amount: welcomeBalance,
        type: 'credit',
        category: 'reward',
        method: 'NEXIO Welcome',
        timestamp: nowLabel,
        status: 'Masuk',
      },
    ];

    const initialRewardHistory: StoredRewardHistory[] = [
      {
        id: `rh-${Date.now()}-1`,
        title: 'Bonus Member Baru',
        timestamp: nowLabel,
        displayDelta: `+ ${welcomePoints.toLocaleString('id-ID')} Poin`,
        isPositive: true,
        kind: 'mission',
      },
    ];

    if (referredByCode) {
      initialTransactions.unshift({
        id: `trx-${Date.now()}-2`,
        title: `Bonus Kode Referal (${referredByCode})`,
        subtitle: 'Hadiah daftar dengan referal teman',
        amount: refBal,
        type: 'credit',
        category: 'reward',
        method: 'Referral NEXIO',
        timestamp: nowLabel,
        status: 'Masuk',
      });
      initialRewardHistory.unshift({
        id: `rh-${Date.now()}-2`,
        title: `Bonus Referal (${referredByCode})`,
        timestamp: nowLabel,
        displayDelta: `+ ${formatShortRupiah(refBal)}`,
        isPositive: true,
        kind: 'mission',
      });

      const referrer = users[referrerIndex];
      referrer.referralCount += 1;
      referrer.walletBalance += refBal;
      referrer.rewardPoints += refPts;
      referrer.transactions.unshift({
        id: `trx-${Date.now()}-ref`,
        title: `Komisi Referal (${name.trim().split(' ')[0]})`,
        subtitle: 'Teman mendaftar pakai kodemu',
        amount: refBal,
        type: 'credit',
        category: 'reward',
        method: 'Referral NEXIO',
        timestamp: nowLabel,
        status: 'Masuk',
      });
      referrer.rewardHistory.unshift({
        id: `rh-${Date.now()}-ref`,
        title: `Undang Teman (${name.trim().split(' ')[0]})`,
        timestamp: nowLabel,
        displayDelta: `+ ${formatShortRupiah(refBal)}`,
        isPositive: true,
        kind: 'mission',
      });
    }

    const newUser: StoredUser = {
      id: `usr-${crypto.randomUUID()}`,
      name: name.trim(),
      phone: normalizedPhone,
      bio: 'Member & Kreator NEXIO',
      status: 'active',
      passwordSalt: salt,
      passwordHash: hash,
      walletPinEnabled: false,
      referralCode: myReferralCode,
      referredBy: referredByCode,
      referralCount: 0,
      walletBalance: baseBalance,
      rewardPoints: basePoints,
      streakDays: 1,
      claimedDaily: false,
      transactions: initialTransactions,
      rewardHistory: initialRewardHistory,
      likedShortIds: [],
      bookmarkedShortIds: [],
      followedHandles: [],
      appliedJobIds: [],
      completedJobIds: [],
      redeemedVoucherIds: [],
      completedMissionIds: [],
      claimedAchievementIds: [],
      wishlistProductIds: [],
      orders: [],
      savedDestinations: [
        {
          id: `dest-${Date.now()}`,
          provider: 'DANA',
          accountNumber: normalizedPhone,
          holderName: name.trim(),
        },
      ],
      preferences: { ...DEFAULT_USER_PREFERENCES },
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    writeUsers(users);

    const token = signToken({ uid: newUser.id, role: 'user' });
    res.status(201).json({ token, user: sanitizeUser(newUser, platform) });
  });

  // Login using phone number + password
  app.post('/api/auth/login', (req, res) => {
    const { phone, password } = req.body ?? {};
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone || typeof password !== 'string') {
      res.status(400).json({ error: 'Masukkan nomor HP dan kata sandi dengan benar.' });
      return;
    }

    const users = readUsers();
    const user = users.find((u) => u.phone === normalizedPhone);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Nomor HP atau kata sandi salah.' });
      return;
    }
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Akun ini sedang dinonaktifkan sementara oleh pengelola.' });
      return;
    }

    const token = signToken({ uid: user.id, role: 'user' });
    res.json({ token, user: sanitizeUser(user) });
  });

  // Fetch current authenticated user
  app.get('/api/auth/me', (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Sesi tidak ditemukan.' });
      return;
    }
    const verified = verifyToken(token);
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Sesi tidak valid atau kedaluwarsa.' });
      return;
    }
    const users = readUsers();
    const user = users.find((u) => u.id === verified.uid);
    if (!user) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Akun ini sedang dinonaktifkan sementara.' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  // Persist authenticated user's wallet & activity state
  app.put('/api/account/state', (req, res) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Sesi tidak ditemukan.' });
      return;
    }
    const verified = verifyToken(token);
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Sesi tidak valid.' });
      return;
    }

    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const user = users[idx];
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Akun ini sedang dinonaktifkan sementara.' });
      return;
    }

    const body = req.body ?? {};
    if (
      typeof body.walletBalance === 'number' &&
      Number.isFinite(body.walletBalance) &&
      body.walletBalance >= 0
    ) {
      user.walletBalance = Math.round(body.walletBalance);
    }
    if (
      typeof body.rewardPoints === 'number' &&
      Number.isFinite(body.rewardPoints) &&
      body.rewardPoints >= 0
    ) {
      user.rewardPoints = Math.round(body.rewardPoints);
    }
    if (typeof body.streakDays === 'number' && body.streakDays >= 1 && body.streakDays <= 7) {
      user.streakDays = body.streakDays;
    }
    if (typeof body.claimedDaily === 'boolean') {
      user.claimedDaily = body.claimedDaily;
    }
    if (Array.isArray(body.transactions)) {
      user.transactions = body.transactions.slice(0, 100);
    }
    if (Array.isArray(body.rewardHistory)) {
      user.rewardHistory = body.rewardHistory.slice(0, 100);
    }
    if (Array.isArray(body.likedShortIds)) {
      user.likedShortIds = body.likedShortIds
        .filter((x: unknown) => typeof x === 'string')
        .slice(0, 200);
    }
    if (Array.isArray(body.bookmarkedShortIds)) {
      user.bookmarkedShortIds = body.bookmarkedShortIds
        .filter((x: unknown) => typeof x === 'string')
        .slice(0, 200);
    }
    if (Array.isArray(body.followedHandles)) {
      user.followedHandles = body.followedHandles
        .filter((x: unknown) => typeof x === 'string')
        .slice(0, 200);
    }
    if (Array.isArray(body.appliedJobIds)) {
      user.appliedJobIds = body.appliedJobIds
        .filter((x: unknown) => typeof x === 'string')
        .slice(0, 200);
    }
    if (Array.isArray(body.completedJobIds)) {
      user.completedJobIds = body.completedJobIds
        .filter((x: unknown) => typeof x === 'string')
        .slice(0, 200);
    }
    if (Array.isArray(body.redeemedVoucherIds)) {
      user.redeemedVoucherIds = body.redeemedVoucherIds
        .filter((x: unknown) => typeof x === 'string')
        .slice(0, 100);
    }
    if (Array.isArray(body.completedMissionIds)) {
      user.completedMissionIds = body.completedMissionIds
        .filter((x: unknown) => typeof x === 'string')
        .slice(0, 100);
    }
    if (Array.isArray(body.claimedAchievementIds)) {
      user.claimedAchievementIds = body.claimedAchievementIds
        .filter((x: unknown) => typeof x === 'string')
        .slice(0, 100);
    }
    if (Array.isArray(body.wishlistProductIds)) {
      user.wishlistProductIds = body.wishlistProductIds
        .filter((x: unknown) => typeof x === 'string')
        .slice(0, 200);
    }
    if (Array.isArray(body.orders)) {
      user.orders = body.orders.slice(0, 100);
    }
    if (Array.isArray(body.savedDestinations)) {
      user.savedDestinations = body.savedDestinations.slice(0, 20);
    }
    if (typeof body.walletPinEnabled === 'boolean') {
      user.walletPinEnabled = body.walletPinEnabled;
    }
    if (body.preferences && typeof body.preferences === 'object') {
      const speedRaw = Number(body.preferences.shortsSpeed);
      const safeSpeed =
        Number.isFinite(speedRaw) && [0.75, 1, 1.25, 1.5, 2].includes(speedRaw) ? speedRaw : 1;
      user.preferences = {
        notifPromo: Boolean(body.preferences.notifPromo),
        notifWallet: Boolean(body.preferences.notifWallet),
        notifKerja: Boolean(body.preferences.notifKerja),
        autoPlayShorts: Boolean(body.preferences.autoPlayShorts),
        dataSaver: Boolean(body.preferences.dataSaver),
        autoAdvanceShorts:
          body.preferences.autoAdvanceShorts === undefined
            ? true
            : Boolean(body.preferences.autoAdvanceShorts),
        defaultMutedShorts: Boolean(body.preferences.defaultMutedShorts),
        shortsSpeed: safeSpeed,
        shortsCleanMode: Boolean(body.preferences.shortsCleanMode),
      };
    }

    users[idx] = user;
    writeUsers(users);
    res.json({ user: sanitizeUser(user) });
  });

  // Upload user profile photo (avatar) — auth required, strict MIME & 5 MB cap
  app.post('/api/account/avatar', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const rawMime = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const mimeToExt: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };
    const ext = mimeToExt[rawMime];
    if (!ext) {
      res.status(400).json({ error: 'Format foto hanya mendukung JPG, PNG, WEBP, atau GIF.' });
      return;
    }
    const maxBytes = 5 * 1024 * 1024;
    ensureDataDir();
    const uidHash = crypto.createHash('sha256').update(verified.uid).digest('hex').slice(0, 8);
    const safeName = `avatar-${uidHash}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
    const dest = path.resolve(UPLOAD_IMAGES_DIR, safeName);
    if (!dest.startsWith(UPLOAD_IMAGES_DIR + path.sep)) {
      res.status(400).json({ error: 'Path penyimpanan tidak valid.' });
      return;
    }

    const writeStream = fs.createWriteStream(dest);
    let received = 0;
    let aborted = false;
    const cleanup = () => {
      try {
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
      } catch {
        // ignore cleanup error
      }
    };

    req.on('data', (chunk: Buffer) => {
      if (aborted) return;
      received += chunk.length;
      if (received > maxBytes) {
        aborted = true;
        writeStream.destroy();
        cleanup();
        if (!res.headersSent) {
          res.status(413).json({ error: 'Ukuran foto profil maksimal 5 MB.' });
        }
        return;
      }
      writeStream.write(chunk);
    });
    req.on('error', () => {
      if (aborted) return;
      aborted = true;
      writeStream.destroy();
      cleanup();
      if (!res.headersSent) {
        res.status(500).json({ error: 'Gagal mengunggah foto profil.' });
      }
    });
    req.on('end', () => {
      if (aborted) return;
      if (received === 0) {
        writeStream.destroy();
        cleanup();
        res.status(400).json({ error: 'File foto kosong.' });
        return;
      }
      writeStream.end(() => {
        res.status(201).json({ avatarUrl: `/uploads/images/${safeName}` });
      });
    });
  });

  // Update user profile (name, handle, bio, avatar, category, website, location) & sync Shorts
  const ALLOWED_CREATOR_CATEGORIES = new Set([
    '',
    'Edukasi',
    'Hiburan',
    'Gaming',
    'Teknologi',
    'Kuliner',
    'Lifestyle',
    'Bisnis',
    'Seni & Desain',
    'Musik',
    'Olahraga',
    'Lainnya',
  ]);

  app.patch('/api/account/profile', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const { name, handle, bio, avatarUrl, creatorCategory, websiteUrl, location } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 60) {
      res.status(400).json({ error: 'Nama tampilan minimal 2 dan maksimal 60 karakter.' });
      return;
    }

    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    if (users[idx].status === 'suspended') {
      res.status(403).json({ error: 'Akun dinonaktifkan sementara.' });
      return;
    }

    let nextHandle = users[idx].handle || '';
    if (typeof handle === 'string') {
      const cleaned = handle.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24);
      if (cleaned.length > 0 && cleaned.length < 3) {
        res.status(400).json({ error: 'Username (@handle) minimal 3 karakter huruf/angka/garis bawah.' });
        return;
      }
      if (cleaned.length >= 3) {
        const conflict = users.find(
          (u, i) =>
            i !== idx &&
            (u.handle || '').replace(/^@+/, '').toLowerCase() === cleaned.toLowerCase()
        );
        if (conflict) {
          res.status(409).json({ error: `Username @${cleaned} sudah dipakai kreator lain.` });
          return;
        }
        nextHandle = cleaned;
      } else {
        nextHandle = '';
      }
    }

    let nextAvatar = users[idx].avatarUrl || '';
    if (avatarUrl === null || avatarUrl === '') {
      nextAvatar = '';
    } else if (typeof avatarUrl === 'string' && avatarUrl.trim()) {
      const cleanUrl = avatarUrl.trim();
      const prefix = '/uploads/images/';
      if (
        cleanUrl.startsWith(prefix) &&
        /^[a-zA-Z0-9._-]+$/.test(cleanUrl.slice(prefix.length))
      ) {
        const resolved = path.resolve(UPLOAD_IMAGES_DIR, cleanUrl.slice(prefix.length));
        if (resolved.startsWith(UPLOAD_IMAGES_DIR + path.sep) && fs.existsSync(resolved)) {
          nextAvatar = cleanUrl;
        } else {
          res.status(400).json({ error: 'File foto profil tidak ditemukan.' });
          return;
        }
      } else {
        res.status(400).json({ error: 'URL foto profil tidak valid.' });
        return;
      }
    }

    let nextWebsite = users[idx].websiteUrl || '';
    if (websiteUrl === null || websiteUrl === '') {
      nextWebsite = '';
    } else if (typeof websiteUrl === 'string' && websiteUrl.trim()) {
      const rawUrl = websiteUrl.trim().slice(0, 160);
      try {
        const parsed = new URL(rawUrl.startsWith('http://') || rawUrl.startsWith('https://') ? rawUrl : `https://${rawUrl}`);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          res.status(400).json({ error: 'Tautan hanya boleh menggunakan http:// atau https://.' });
          return;
        }
        nextWebsite = parsed.toString();
      } catch {
        res.status(400).json({ error: 'Format tautan website/sosmed tidak valid.' });
        return;
      }
    }

    users[idx].name = name.trim();
    users[idx].handle = nextHandle;
    users[idx].avatarUrl = nextAvatar;
    if (typeof bio === 'string') {
      users[idx].bio = bio.trim().slice(0, 160);
    }
    if (typeof creatorCategory === 'string') {
      const safeCat = creatorCategory.trim();
      users[idx].creatorCategory = ALLOWED_CREATOR_CATEGORIES.has(safeCat) ? safeCat : '';
    }
    users[idx].websiteUrl = nextWebsite;
    if (typeof location === 'string') {
      users[idx].location = location.trim().slice(0, 40);
    }
    writeUsers(users);

    // Propagate updated creator identity to all Shorts authored by this user
    const platform = readPlatform();
    const displayHandle = `@${(nextHandle || users[idx].name).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24) || 'Kreator'}`;
    let shortsChanged = false;
    platform.shorts = platform.shorts.map((s) => {
      if (s.authorId === users[idx].id) {
        shortsChanged = true;
        return {
          ...s,
          creatorName: users[idx].name,
          handle: displayHandle,
          creatorAvatarUrl: nextAvatar || undefined,
        };
      }
      return s;
    });
    if (shortsChanged) {
      writePlatform(platform);
    }

    res.json({
      user: sanitizeUser(users[idx], platform),
      shorts: platform.shorts,
    });
  });

  // Change user login password
  app.patch('/api/account/password', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 6) {
      res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
      return;
    }

    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const user = users[idx];
    if (!verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Kata sandi lama tidak sesuai.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    users[idx] = user;
    writeUsers(users);
    res.json({ success: true });
  });

  // Set / update 6-digit wallet transaction PIN (hashed via scrypt)
  app.put('/api/account/pin', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const { currentPin, newPin, enabled } = req.body ?? {};
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const user = users[idx];

    if (typeof newPin === 'string' && newPin.length > 0) {
      if (!/^\d{6}$/.test(newPin)) {
        res.status(400).json({ error: 'PIN transaksi harus berupa 6 angka.' });
        return;
      }
      if (user.walletPinHash && user.walletPinSalt) {
        if (typeof currentPin !== 'string' || !verifyPassword(currentPin, user.walletPinSalt, user.walletPinHash)) {
          res.status(401).json({ error: 'PIN lama tidak cocok.' });
          return;
        }
      }
      const { salt, hash } = hashPassword(newPin);
      user.walletPinSalt = salt;
      user.walletPinHash = hash;
      user.walletPinEnabled = true;
    }

    if (typeof enabled === 'boolean') {
      user.walletPinEnabled = enabled && Boolean(user.walletPinHash);
    }

    users[idx] = user;
    writeUsers(users);
    res.json({ user: sanitizeUser(user) });
  });

  // Verify 6-digit wallet transaction PIN before withdraw/transfer
  app.post('/api/account/verify-pin', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }
    const { pin } = req.body ?? {};
    if (typeof pin !== 'string' || !/^\d{6}$/.test(pin)) {
      res.status(400).json({ valid: false, error: 'Masukkan 6 digit PIN.' });
      return;
    }
    const users = readUsers();
    const user = users.find((u) => u.id === verified.uid);
    if (!user || !user.walletPinHash || !user.walletPinSalt) {
      res.json({ valid: true });
      return;
    }
    if (!verifyPassword(pin, user.walletPinSalt, user.walletPinHash)) {
      res.status(401).json({ valid: false, error: 'PIN transaksi salah.' });
      return;
    }
    res.json({ valid: true });
  });

  // Check & auto-activate creator monetization when requirements are met
  app.post('/api/monetization/check', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
      return;
    }

    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const platform = readPlatform();
    const user = users[idx];
    const result = evaluateAutoMonetization(user, platform);
    if (result.changed) {
      users[idx] = user;
      writeUsers(users);
      writePlatform(platform);
    }

    res.json({
      justActivated: result.justActivated,
      monetization: ensureUserMonetization(user, platform),
      settings: platform.settings,
      user: sanitizeUser(user, platform),
    });
  });

  // Record ad impression on a creator's short (strictly splits 55% creator / 45% NEXIO after monetization)
  app.post('/api/monetization/record-ad', (req, res) => {
    const { shortId, adsCount } = req.body ?? {};
    const safeAdsCount =
      typeof adsCount === 'number' && Number.isFinite(adsCount)
        ? Math.max(1, Math.min(5, Math.round(adsCount)))
        : 1;

    const platform = readPlatform();
    const users = readUsers();

    let targetIdx = -1;
    let matchedShortId: string | undefined;
    if (typeof shortId === 'string' && shortId.trim()) {
      const short = platform.shorts.find((s) => s.id === shortId.trim());
      if (short && short.authorId) {
        targetIdx = users.findIndex((u) => u.id === short.authorId);
        matchedShortId = short.id;
      }
    }

    // Fallback: if authenticated creator requests impression tracking on own session
    if (targetIdx === -1) {
      const token = extractBearerToken(req);
      const verified = token ? verifyToken(token) : null;
      if (verified && verified.role === 'user' && verified.uid) {
        targetIdx = users.findIndex((u) => u.id === verified.uid);
      }
    }

    if (targetIdx === -1) {
      res.json({ monetized: false, message: 'Kreator belum terdaftar untuk monetisasi.' });
      return;
    }

    const creator = users[targetIdx];
    const m = ensureUserMonetization(creator, platform);
    m.totalViewsCount += safeAdsCount;
    creator.monetization = m;

    const autoCheck = evaluateAutoMonetization(creator, platform);
    if (!creator.monetization.active) {
      users[targetIdx] = creator;
      writeUsers(users);
      if (autoCheck.changed) writePlatform(platform);
      res.json({
        monetized: false,
        justActivated: autoCheck.justActivated,
        monetization: creator.monetization,
        message: 'Views tercatat. Iklan dihitung setelah syarat monetisasi terpenuhi.',
      });
      return;
    }

    const recorded = recordAdRevenueForUser(creator, platform, {
      adsCount: safeAdsCount,
      shortId: matchedShortId,
      source: 'Iklan Shorts',
    });
    if (!recorded.ok) {
      users[targetIdx] = creator;
      writeUsers(users);
      if (autoCheck.changed) writePlatform(platform);
      res.json({ monetized: false, message: recorded.error });
      return;
    }

    users[targetIdx] = creator;
    writeUsers(users);
    writePlatform(platform);

    res.status(201).json({
      monetized: true,
      justActivated: autoCheck.justActivated,
      log: recorded.log,
      monetization: creator.monetization,
      user: sanitizeUser(creator, platform),
    });
  });

  // Server-authoritative QRIS-ONLY Wallet Top Up Request (waits for Admin confirmation)
  app.post('/api/wallet/topup', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk Top Up saldo via QRIS.' });
      return;
    }

    const platform = readPlatform();
    const minTopUp = Math.max(50000, platform.settings.minTopUpAmount || 50000);
    const { amount, paymentNote } = req.body ?? {};
    const parsedAmount =
      typeof amount === 'number' && Number.isFinite(amount) ? Math.round(amount) : 0;
    if (parsedAmount < minTopUp || parsedAmount > 50_000_000) {
      res.status(400).json({
        error: `Nominal Top Up QRIS harus antara ${formatShortRupiah(minTopUp)} dan Rp 50.000.000.`,
      });
      return;
    }

    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const user = users[idx];
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Akun ini sedang dinonaktifkan sementara.' });
      return;
    }

    const reqId = `topup-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const topUpCode = `NXTP-${String(Math.floor(100000 + Math.random() * 900000))}`;
    const transactionId = `trx-topup-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const cleanNote =
      typeof paymentNote === 'string' && paymentNote.trim()
        ? paymentNote.trim().slice(0, 120)
        : '';

    const request: WalletTopUpRequest = {
      id: reqId,
      topUpCode,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      amount: parsedAmount,
      method: 'QRIS',
      paymentNote: cleanNote || undefined,
      status: 'pending',
      transactionId,
      createdAt: new Date().toISOString(),
    };

    platform.topUpRequests = [request, ...(platform.topUpRequests || [])].slice(0, 200);
    writePlatform(platform);

    user.transactions.unshift({
      id: transactionId,
      title: `Top Up Saldo (QRIS · ${topUpCode})`,
      subtitle: 'Menunggu konfirmasi pembayaran QRIS dari admin',
      amount: parsedAmount,
      type: 'credit',
      category: 'topup',
      method: 'QRIS',
      timestamp: 'Baru saja',
      status: 'Diproses',
    });
    user.transactions = user.transactions.slice(0, 120);
    users[idx] = user;
    writeUsers(users);

    res.status(201).json({
      request,
      user: sanitizeUser(user, platform),
    });
  });

  // Server-authoritative Web Promotion Ad (gives points + counts toward daily promote mission)
  app.post('/api/wallet/promote-web', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk promosi web.' });
      return;
    }
    const { campaignTitle, cost } = req.body ?? {};
    const ALLOWED_TIERS = [15000, 35000, 75000];
    const parsedCost = typeof cost === 'number' && Number.isFinite(cost) ? Math.round(cost) : 0;
    if (!ALLOWED_TIERS.includes(parsedCost)) {
      res.status(400).json({ error: 'Paket promosi tidak valid.' });
      return;
    }
    const title = typeof campaignTitle === 'string' ? campaignTitle.trim().slice(0, 100) : '';
    if (title.length < 3) {
      res.status(400).json({ error: 'Nama produk/web promosi minimal 3 karakter.' });
      return;
    }
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const user = users[idx];
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
      return;
    }
    if ((user.walletBalance || 0) < parsedCost) {
      res.status(400).json({ error: 'Saldo Dompet NEXIO tidak mencukupi untuk promosi ini.' });
      return;
    }
    user.walletBalance -= parsedCost;
    user.rewardPoints += 100;
    const ms = ensureUserDailyMissionState(user);
    ms.webPromoted += 1;
    user.transactions.unshift({
      id: `trx-promo-${Date.now()}`,
      title: `Promosi Web: ${title}`,
      subtitle: 'Kampanye iklan aktif di NEXIO (+100 Poin)',
      amount: parsedCost,
      type: 'debit',
      category: 'belanja',
      method: 'Saldo NEXIO',
      timestamp: 'Baru saja',
      status: 'Keluar',
    });
    user.transactions = user.transactions.slice(0, 120);
    user.rewardHistory.unshift({
      id: `rh-promo-${Date.now()}`,
      title: `Promosi Web: ${title}`,
      timestamp: 'Baru saja',
      displayDelta: '+ 100 Poin',
      isPositive: true,
      kind: 'mission',
    });
    user.rewardHistory = user.rewardHistory.slice(0, 120);
    users[idx] = user;
    writeUsers(users);
    const platform = readPlatform();
    appendAuditLog(
      platform,
      'Promosi Web Member',
      `${user.name} · ${title} (${formatShortRupiah(parsedCost)})`
    );
    writePlatform(platform);
    res.json({ user: sanitizeUser(user, platform), bonusPoints: 100 });
  });

  // Daily Coin Mission Claim (buy_web 1x -> 1 koin, upload_shorts 3x -> 1 koin, promote_web 1x -> 1 koin)
  app.post('/api/rewards/claim-daily-mission', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk klaim misi koin.' });
      return;
    }
    const { missionId } = req.body ?? {};
    const validIds = ['buy_web', 'upload_shorts', 'promote_web'] as const;
    if (!validIds.includes(missionId)) {
      res.status(400).json({ error: 'ID misi tidak valid.' });
      return;
    }
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const user = users[idx];
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
      return;
    }
    const platform = readPlatform();
    const rate = Math.max(1, platform.settings.coinValueRupiah ?? 25);
    const ms = ensureUserDailyMissionState(user);

    let title = '';
    if (missionId === 'buy_web') {
      if (ms.claimedBuyWeb) {
        res.status(400).json({ error: 'Misi Beli Web hari ini sudah diklaim.' });
        return;
      }
      if (ms.webBought < 1) {
        res.status(400).json({ error: 'Beli minimal 1 website hari ini untuk mengklaim +1 Koin.' });
        return;
      }
      ms.claimedBuyWeb = true;
      title = 'Misi Harian: Beli Web (1x)';
    } else if (missionId === 'upload_shorts') {
      if (ms.claimedUploadShorts) {
        res.status(400).json({ error: 'Misi Upload 3 Video Shorts hari ini sudah diklaim.' });
        return;
      }
      if (ms.shortsUploaded < 3) {
        res.status(400).json({ error: `Progress upload video baru ${ms.shortsUploaded}/3 hari ini.` });
        return;
      }
      ms.claimedUploadShorts = true;
      title = 'Misi Harian: Upload 3 Video Shorts';
    } else {
      if (ms.claimedPromoteWeb) {
        res.status(400).json({ error: 'Misi Promosi Web hari ini sudah diklaim.' });
        return;
      }
      if (ms.webPromoted < 1) {
        res.status(400).json({ error: 'Promosikan minimal 1 web hari ini untuk mengklaim +1 Koin.' });
        return;
      }
      ms.claimedPromoteWeb = true;
      title = 'Misi Harian: Promosi Web (1x)';
    }

    user.coins = Math.max(0, Math.floor(user.coins || 0)) + 1;
    user.rewardHistory.unshift({
      id: `rh-coin-${Date.now()}`,
      title,
      timestamp: 'Baru saja',
      displayDelta: `+ 1 Koin (${formatShortRupiah(rate)})`,
      isPositive: true,
      kind: 'mission',
    });
    user.rewardHistory = user.rewardHistory.slice(0, 120);
    users[idx] = user;
    writeUsers(users);
    res.json({ user: sanitizeUser(user, platform), coinsAwarded: 1 });
  });

  // Weekly Sunday-Only Two-Way Exchange: Koin <-> Saldo (auto 5% admin fee deduction)
  app.post('/api/rewards/exchange', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk menukar Koin & Saldo.' });
      return;
    }
    const { direction, amount } = req.body ?? {};
    if (direction !== 'coin_to_saldo' && direction !== 'saldo_to_coin') {
      res.status(400).json({ error: 'Arah penukaran tidak valid.' });
      return;
    }
    const parsedAmount =
      typeof amount === 'number' && Number.isFinite(amount) ? Math.floor(amount) : 0;
    if (parsedAmount <= 0) {
      res.status(400).json({ error: 'Masukkan nominal penukaran yang valid.' });
      return;
    }

    const platform = readPlatform();
    const jkt = getJakartaDateInfo();
    const sundayOnly = platform.settings.exchangeSundayOnly !== false;
    if (sundayOnly && !jkt.isSunday) {
      res.status(400).json({
        error: `Penukaran Koin & Saldo hanya dibuka 1 minggu sekali pada hari Minggu. Jadwal berikutnya: ${jkt.nextSundayLabel}.`,
      });
      return;
    }

    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const user = users[idx];
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Akun sedang dinonaktifkan sementara.' });
      return;
    }
    if (user.lastExchangeWeekKey === jkt.weekKey) {
      res.status(400).json({
        error: 'Penukaran hanya bisa dilakukan 1 kali per minggu (khusus hari Minggu). Coba lagi Minggu depan.',
      });
      return;
    }

    const rate = Math.max(1, platform.settings.coinValueRupiah ?? 25);
    const feePct = Math.min(25, Math.max(0, platform.settings.exchangeFeePercent ?? 5));
    const currentCoins = Math.max(0, Math.floor(user.coins || 0));

    if (direction === 'coin_to_saldo') {
      if (parsedAmount < 1 || parsedAmount > currentCoins) {
        res.status(400).json({ error: 'Jumlah Koin tidak mencukupi untuk penukaran ini.' });
        return;
      }
      const grossRp = parsedAmount * rate;
      const feeRp = Math.round((grossRp * feePct) / 100);
      const netRp = Math.max(0, grossRp - feeRp);

      user.coins = currentCoins - parsedAmount;
      user.walletBalance = (user.walletBalance || 0) + netRp;
      user.lastExchangeWeekKey = jkt.weekKey;
      user.transactions.unshift({
        id: `trx-ex-c2s-${Date.now()}`,
        title: `Tukar ${parsedAmount.toLocaleString('id-ID')} Koin ke Saldo`,
        subtitle: `Nilai kotor ${formatShortRupiah(grossRp)} · Potongan admin ${feePct}% (${formatShortRupiah(feeRp)}) · Masuk ${formatShortRupiah(netRp)}`,
        amount: netRp,
        type: 'credit',
        category: 'reward',
        method: 'Tukar Koin NEXIO',
        timestamp: 'Baru saja',
        status: 'Masuk',
      });
      user.rewardHistory.unshift({
        id: `rh-ex-${Date.now()}`,
        title: `Tukar ${parsedAmount} Koin → Saldo (Admin ${feePct}%)`,
        timestamp: 'Baru saja',
        displayDelta: `+ ${formatShortRupiah(netRp)}`,
        isPositive: true,
        kind: 'voucher',
      });
      user.transactions = user.transactions.slice(0, 120);
      user.rewardHistory = user.rewardHistory.slice(0, 120);
      users[idx] = user;
      writeUsers(users);
      appendAuditLog(
        platform,
        'Tukar Koin ke Saldo',
        `${user.name} · ${parsedAmount} Koin → ${formatShortRupiah(netRp)} (Admin ${feePct}%: ${formatShortRupiah(feeRp)})`
      );
      writePlatform(platform);
      res.json({
        user: sanitizeUser(user, platform),
        summary: { direction, input: parsedAmount, grossRp, feePct, feeRp, netRp, coinsReceived: 0 },
      });
      return;
    }

    // saldo_to_coin
    if (parsedAmount > (user.walletBalance || 0)) {
      res.status(400).json({ error: 'Saldo Dompet NEXIO tidak mencukupi untuk penukaran ini.' });
      return;
    }
    const feeRp = Math.round((parsedAmount * feePct) / 100);
    const netRp = Math.max(0, parsedAmount - feeRp);
    const coinsReceived = Math.floor(netRp / rate);
    if (coinsReceived < 1) {
      res.status(400).json({
        error: `Nominal terlalu kecil. Setelah potongan admin ${feePct}%, minimal harus cukup untuk 1 Koin (${formatShortRupiah(Math.ceil(rate / Math.max(0.01, 1 - feePct / 100)))}).`,
      });
      return;
    }

    user.walletBalance -= parsedAmount;
    user.coins = currentCoins + coinsReceived;
    user.lastExchangeWeekKey = jkt.weekKey;
    user.transactions.unshift({
      id: `trx-ex-s2c-${Date.now()}`,
      title: `Tukar Saldo ke ${coinsReceived.toLocaleString('id-ID')} Koin`,
      subtitle: `Bayar ${formatShortRupiah(parsedAmount)} · Potongan admin ${feePct}% (${formatShortRupiah(feeRp)}) · Dapat ${coinsReceived.toLocaleString('id-ID')} Koin`,
      amount: parsedAmount,
      type: 'debit',
      category: 'reward',
      method: 'Saldo NEXIO',
      timestamp: 'Baru saja',
      status: 'Keluar',
    });
    user.rewardHistory.unshift({
      id: `rh-ex-${Date.now()}`,
      title: `Tukar Saldo → ${coinsReceived} Koin (Admin ${feePct}%)`,
      timestamp: 'Baru saja',
      displayDelta: `+ ${coinsReceived} Koin`,
      isPositive: true,
      kind: 'voucher',
    });
    user.transactions = user.transactions.slice(0, 120);
    user.rewardHistory = user.rewardHistory.slice(0, 120);
    users[idx] = user;
    writeUsers(users);
    appendAuditLog(
      platform,
      'Tukar Saldo ke Koin',
      `${user.name} · ${formatShortRupiah(parsedAmount)} → ${coinsReceived} Koin (Admin ${feePct}%: ${formatShortRupiah(feeRp)})`
    );
    writePlatform(platform);
    res.json({
      user: sanitizeUser(user, platform),
      summary: { direction, input: parsedAmount, grossRp: parsedAmount, feePct, feeRp, netRp, coinsReceived },
    });
  });

  // Server-authoritative Transfer between NEXIO users
  app.post('/api/wallet/transfer', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk kirim uang.' });
      return;
    }

    const platform = readPlatform();
    const minTransfer = Math.max(1000, platform.settings.minTransferAmount || 5000);
    const { amount, recipient, pin } = req.body ?? {};
    const parsedAmount =
      typeof amount === 'number' && Number.isFinite(amount) ? Math.round(amount) : 0;
    const cleanRecipient = typeof recipient === 'string' ? recipient.trim().slice(0, 60) : '';
    if (cleanRecipient.length < 3) {
      res.status(400).json({ error: 'Masukkan nomor HP, nama, atau username penerima yang valid.' });
      return;
    }
    if (parsedAmount < minTransfer || parsedAmount > 100_000_000) {
      res.status(400).json({ error: `Minimal transfer adalah ${formatShortRupiah(minTransfer)}.` });
      return;
    }

    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const sender = users[idx];
    if (sender.status === 'suspended') {
      res.status(403).json({ error: 'Akun ini sedang dinonaktifkan sementara.' });
      return;
    }
    if (sender.walletPinEnabled && sender.walletPinHash && sender.walletPinSalt) {
      if (
        typeof pin !== 'string' ||
        !/^\d{6}$/.test(pin) ||
        !verifyPassword(pin, sender.walletPinSalt, sender.walletPinHash)
      ) {
        res.status(401).json({ error: 'PIN transaksi 6 digit tidak sesuai.' });
        return;
      }
    }
    if (sender.walletBalance < parsedAmount) {
      res.status(400).json({ error: 'Saldo dompet tidak mencukupi untuk transfer ini.' });
      return;
    }

    const normRec = cleanRecipient.replace(/^@/, '').toLowerCase();
    const recipientPhoneDigits = cleanRecipient.replace(/\D/g, '');
    const rIdx = users.findIndex(
      (u) =>
        u.id !== sender.id &&
        ((recipientPhoneDigits.length >= 9 &&
          u.phone.replace(/\D/g, '') === recipientPhoneDigits) ||
          u.name.toLowerCase() === normRec ||
          u.referralCode.toLowerCase() === normRec)
    );

    const recipientLabel = rIdx !== -1 ? `${users[rIdx].name} (${users[rIdx].phone})` : cleanRecipient;
    sender.walletBalance -= parsedAmount;
    sender.transactions.unshift({
      id: `trx-tf-out-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title: `Kirim Uang ke ${recipientLabel}`,
      subtitle:
        rIdx !== -1
          ? 'Transfer sesama member NEXIO (terkirim instan)'
          : 'Transfer ke pengguna NEXIO',
      amount: parsedAmount,
      type: 'debit',
      category: 'transfer',
      method: 'Saldo NEXIO',
      timestamp: 'Baru saja',
      status: 'Berhasil',
    });
    sender.transactions = sender.transactions.slice(0, 120);
    users[idx] = sender;

    if (rIdx !== -1) {
      const recUser = users[rIdx];
      recUser.walletBalance += parsedAmount;
      recUser.transactions.unshift({
        id: `trx-tf-in-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        title: `Transfer Masuk dari ${sender.name}`,
        subtitle: `Nomor pengirim ${sender.phone}`,
        amount: parsedAmount,
        type: 'credit',
        category: 'transfer',
        method: 'Saldo NEXIO',
        timestamp: 'Baru saja',
        status: 'Masuk',
      });
      recUser.transactions = recUser.transactions.slice(0, 120);
      users[rIdx] = recUser;
    }

    writeUsers(users);
    res.status(201).json({
      recipientMatched: rIdx !== -1,
      recipientLabel,
      user: sanitizeUser(sender, platform),
    });
  });

  // Submit withdrawal request (requires Admin approval before payout, uses Admin limits & fee)
  app.post('/api/wallet/withdraw-request', (req, res) => {
    const token = extractBearerToken(req);
    const verified = token ? verifyToken(token) : null;
    if (!verified || verified.role !== 'user' || !verified.uid) {
      res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk menarik saldo.' });
      return;
    }

    const platform = readPlatform();
    const minWd = Math.max(150000, platform.settings.minWithdrawAmount || 150000);
    const maxWd = Math.max(minWd, Math.min(10_000_000, platform.settings.maxWithdrawAmount || 10_000_000));
    const feePercent = Math.min(
      25,
      Math.max(0, typeof platform.settings.withdrawFeePercent === 'number' ? platform.settings.withdrawFeePercent : 5)
    );

    const { amount, destination, pin, note } = req.body ?? {};
    const parsedAmount =
      typeof amount === 'number' && Number.isFinite(amount) ? Math.round(amount) : 0;
    const feeAmount = Math.round(parsedAmount * (feePercent / 100));
    const netAmount = Math.max(0, parsedAmount - feeAmount);

    if (parsedAmount < minWd) {
      res.status(400).json({ error: `Minimal penarikan saldo adalah ${formatShortRupiah(minWd)}.` });
      return;
    }
    if (parsedAmount > maxWd) {
      res.status(400).json({ error: `Maksimal penarikan saldo adalah ${formatShortRupiah(maxWd)}.` });
      return;
    }
    if (typeof destination !== 'string' || destination.trim().length < 3 || destination.trim().length > 100) {
      res.status(400).json({ error: 'Pilih atau masukkan rekening tujuan yang valid.' });
      return;
    }

    const users = readUsers();
    const idx = users.findIndex((u) => u.id === verified.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    const user = users[idx];
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'Akun ini sedang dinonaktifkan sementara.' });
      return;
    }

    if (user.walletPinEnabled && user.walletPinHash && user.walletPinSalt) {
      if (typeof pin !== 'string' || !/^\d{6}$/.test(pin) || !verifyPassword(pin, user.walletPinSalt, user.walletPinHash)) {
        res.status(401).json({ error: 'PIN transaksi 6 digit tidak sesuai.' });
        return;
      }
    }

    // 5% admin fee is deducted directly from the withdrawn amount
    const totalDeducted = parsedAmount;
    if (user.walletBalance < totalDeducted) {
      res.status(400).json({
        error: `Saldo dompet tidak mencukupi untuk penarikan ${formatShortRupiah(parsedAmount)}.`,
      });
      return;
    }

    const cleanDest = destination.trim();
    const cleanNote = typeof note === 'string' ? note.trim().slice(0, 120) : '';
    const trxId = `trx-wd-${Date.now()}`;
    const wdId = `wd-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;

    user.walletBalance -= totalDeducted;
    user.transactions.unshift({
      id: trxId,
      title: `Pengajuan Tarik Saldo (${cleanDest})`,
      subtitle: `Potongan admin ${feePercent}% (${formatShortRupiah(feeAmount)}) · Diterima ${formatShortRupiah(netAmount)} · Menunggu Admin`,
      amount: totalDeducted,
      type: 'debit',
      category: 'transfer',
      method: cleanDest,
      timestamp: 'Baru saja',
      status: 'Diproses',
    });

    const withdrawal: WithdrawalRequest = {
      id: wdId,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      amount: parsedAmount,
      feePercent,
      feeAmount,
      netAmount,
      totalDeducted,
      destination: cleanDest,
      note: cleanNote || undefined,
      status: 'pending',
      transactionId: trxId,
      createdAt: new Date().toISOString(),
    };
    platform.withdrawals.unshift(withdrawal);
    platform.withdrawals = platform.withdrawals.slice(0, 200);

    users[idx] = user;
    writeUsers(users);
    writePlatform(platform);

    res.status(201).json({
      user: sanitizeUser(user, platform),
      withdrawal,
    });
  });

  // =========================================================================
  // EMERGENCY / BACKUP ADMIN CONSOLE ROUTES (/api/emergency/*)
  // Always independent from primary Admin; primary Admin CANNOT disable/reset it.
  // =========================================================================

  app.get('/api/emergency/status', (_req, res) => {
    const envPass = (process.env.EMERGENCY_ADMIN_PASSWORD || '').trim();
    const storedCred = readEmergencyAdminCred();
    const usingEnv = envPass.length > 0;
    const configured = usingEnv || storedCred !== null;
    const platform = readPlatform();
    res.json({
      configured,
      needsSetup: !configured,
      usingEnv,
      securityStatus: toPublicSecurityStatus(platform.securityState),
      primaryAdminLocked: platform.securityState.primaryAdminLocked,
    });
  });

  // One-time atomic first-run claim for Emergency Admin password
  app.post('/api/emergency/setup', (req, res) => {
    const envPass = (process.env.EMERGENCY_ADMIN_PASSWORD || '').trim();
    if (envPass.length > 0) {
      res.status(403).json({
        error: 'Kata sandi Admin Darurat sudah dikonfigurasi di server.',
      });
      return;
    }
    const existingCred = readEmergencyAdminCred();
    if (existingCred !== null) {
      res.status(409).json({
        error: 'Admin Darurat sudah pernah diaktifkan. Silakan masuk dengan kata sandi Admin Darurat.',
      });
      return;
    }

    const { password } = req.body ?? {};
    if (typeof password !== 'string' || password.trim().length < 8 || password.length > 100) {
      res.status(400).json({ error: 'Kata sandi Admin Darurat minimal 8 karakter.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const cred: StoredAdminCredential = {
      passwordSalt: salt,
      passwordHash: hash,
      claimedAt: new Date().toISOString(),
    };
    atomicWriteJson(EMERGENCY_ADMIN_FILE, cred);

    const platform = readPlatform();
    appendAuditLog(
      platform,
      'Admin Darurat Diaktifkan',
      'Akun Admin Darurat ke-2 berhasil dibuat untuk perlindungan darurat sistem.'
    );
    writePlatform(platform);

    const token = signToken({ role: 'emergency_admin' });
    res.status(201).json({ token });
  });

  // Emergency Admin login
  app.post('/api/emergency/login', (req, res) => {
    const { password } = req.body ?? {};
    if (typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Masukkan kata sandi Admin Darurat.' });
      return;
    }

    const envPass = (process.env.EMERGENCY_ADMIN_PASSWORD || '').trim();
    if (envPass.length > 0) {
      if (!timingSafeCompareStrings(password, envPass)) {
        const platform = readPlatform();
        appendAuditLog(
          platform,
          'Login Admin Darurat Gagal',
          'Percobaan masuk Admin Darurat dengan kata sandi salah.'
        );
        writePlatform(platform);
        res.status(401).json({ error: 'Kata sandi Admin Darurat salah.' });
        return;
      }
      const platform = readPlatform();
      appendAuditLog(platform, 'Login Admin Darurat', 'Admin Darurat masuk ke pusat kontrol keamanan.');
      writePlatform(platform);
      const token = signToken({ role: 'emergency_admin' });
      res.json({ token });
      return;
    }

    const storedCred = readEmergencyAdminCred();
    if (!storedCred) {
      res.status(409).json({
        error: 'Admin Darurat belum diaktifkan. Buat kata sandi Admin Darurat terlebih dahulu.',
      });
      return;
    }

    if (!verifyPassword(password, storedCred.passwordSalt, storedCred.passwordHash)) {
      const platform = readPlatform();
      appendAuditLog(
        platform,
        'Login Admin Darurat Gagal',
        'Percobaan masuk Admin Darurat dengan kata sandi salah.'
      );
      writePlatform(platform);
      res.status(401).json({ error: 'Kata sandi Admin Darurat salah.' });
      return;
    }

    const platform = readPlatform();
    appendAuditLog(platform, 'Login Admin Darurat', 'Admin Darurat masuk ke pusat kontrol keamanan.');
    writePlatform(platform);
    const token = signToken({ role: 'emergency_admin' });
    res.json({ token });
  });

  // Emergency Admin dashboard
  app.get('/api/emergency/dashboard', requireEmergencyAdmin, (_req, res) => {
    const platform = readPlatform();
    const users = readUsers();
    const envAdminPass = (process.env.ADMIN_PASSCODE || '').trim();
    const storedPrimary = readAdminCred();

    const activeUsers = users.filter((u) => u.status !== 'suspended').length;
    const suspendedUsers = users.length - activeUsers;
    const totalBalance = users.reduce((sum, u) => sum + (u.walletBalance || 0), 0);
    const pendingWithdrawals = platform.withdrawals.filter((w) => w.status === 'pending').length;
    const pendingTopUps = platform.topUpRequests.filter((t) => t.status === 'pending').length;

    res.json({
      securityState: platform.securityState,
      stats: {
        totalUsers: users.length,
        activeUsers,
        suspendedUsers,
        totalBalance,
        pendingWithdrawals,
        pendingTopUps,
      },
      primaryAdminUsingEnv: envAdminPass.length > 0,
      primaryAdminConfigured: envAdminPass.length > 0 || storedPrimary !== null,
      recentWithdrawals: platform.withdrawals.slice(0, 8),
      recentTopUps: platform.topUpRequests.slice(0, 8),
      auditLogs: platform.auditLogs.slice(0, 30),
    });
  });

  // 1-Click Panic Kill Switch: Freeze EVERYTHING & revoke ALL sessions immediately
  app.post('/api/emergency/lockdown', requireEmergencyAdmin, (req, res) => {
    const { reason } = req.body ?? {};
    const customReason =
      typeof reason === 'string' && reason.trim().length > 0
        ? reason.trim().slice(0, 300)
        : 'Sistem NEXIO dibekukan sementara oleh Admin Darurat karena indikasi gangguan keamanan. Seluruh akses & transaksi dihentikan.';

    const platform = readPlatform();
    platform.securityState = {
      globalFreeze: true,
      primaryAdminLocked: true,
      usersLocked: true,
      transactionsFrozen: true,
      lockReason: customReason,
      lockedAt: new Date().toISOString(),
      lockedBy: 'Admin Darurat',
      adminTokenVersion: platform.securityState.adminTokenVersion + 1,
      userTokenVersion: platform.securityState.userTokenVersion + 1,
    };
    appendAuditLog(
      platform,
      'DARURAT: BEKUKAN SEMUA',
      `1-klik penghentian darurat diaktifkan. Admin Utama & User dikunci, seluruh transaksi dibekukan, dan semua sesi aktif dicabut.`
    );
    writePlatform(platform);

    res.json({
      success: true,
      securityState: platform.securityState,
      auditLogs: platform.auditLogs.slice(0, 30),
    });
  });

  // Granular freeze / lock toggles & force logout buttons
  app.post('/api/emergency/toggle', requireEmergencyAdmin, (req, res) => {
    const {
      globalFreeze,
      primaryAdminLocked,
      usersLocked,
      transactionsFrozen,
      lockReason,
      revokeAdminSessions,
      revokeUserSessions,
    } = req.body ?? {};

    const platform = readPlatform();
    const sec = platform.securityState;
    const actions: string[] = [];

    if (typeof globalFreeze === 'boolean' && globalFreeze !== sec.globalFreeze) {
      sec.globalFreeze = globalFreeze;
      actions.push(globalFreeze ? 'Bekukan Semua: AKTIF' : 'Bekukan Semua: NONAKTIF');
    }
    if (typeof primaryAdminLocked === 'boolean' && primaryAdminLocked !== sec.primaryAdminLocked) {
      sec.primaryAdminLocked = primaryAdminLocked;
      if (primaryAdminLocked) {
        sec.adminTokenVersion += 1;
      }
      actions.push(
        primaryAdminLocked
          ? 'Admin Utama: DIKUNCI & sesi dicabut'
          : 'Admin Utama: DIBUKA'
      );
    }
    if (typeof usersLocked === 'boolean' && usersLocked !== sec.usersLocked) {
      sec.usersLocked = usersLocked;
      if (usersLocked) {
        sec.userTokenVersion += 1;
      }
      actions.push(usersLocked ? 'Akses User: DIKUNCI & sesi dicabut' : 'Akses User: DIBUKA');
    }
    if (typeof transactionsFrozen === 'boolean' && transactionsFrozen !== sec.transactionsFrozen) {
      sec.transactionsFrozen = transactionsFrozen;
      actions.push(transactionsFrozen ? 'Transaksi: DIBEKUKAN' : 'Transaksi: DIBUKA');
    }
    if (typeof lockReason === 'string') {
      sec.lockReason = lockReason.trim().slice(0, 300);
      actions.push('Pesan darurat diperbarui');
    }
    if (revokeAdminSessions === true) {
      sec.adminTokenVersion += 1;
      actions.push('Semua sesi Admin Utama diputus paksa');
    }
    if (revokeUserSessions === true) {
      sec.userTokenVersion += 1;
      actions.push('Semua sesi pengguna diputus paksa');
    }

    const anyLockActive =
      sec.globalFreeze || sec.primaryAdminLocked || sec.usersLocked || sec.transactionsFrozen;
    if (anyLockActive) {
      sec.lockedAt = sec.lockedAt || new Date().toISOString();
      sec.lockedBy = 'Admin Darurat';
    } else {
      sec.lockedAt = undefined;
      sec.lockedBy = undefined;
    }

    appendAuditLog(
      platform,
      'Pengaturan Darurat Diubah',
      actions.length > 0 ? actions.join(' • ') : 'Pemeriksaan status darurat.'
    );
    writePlatform(platform);

    res.json({
      success: true,
      securityState: platform.securityState,
      auditLogs: platform.auditLogs.slice(0, 30),
    });
  });

  // Reset Primary Admin password from Emergency Admin (reclaim hacked account)
  app.post('/api/emergency/reset-primary-admin', requireEmergencyAdmin, (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      res.status(409).json({
        error: 'Kata sandi Admin Utama diatur lewat environment server (ADMIN_PASSCODE). Ubah di panel Secrets.',
      });
      return;
    }

    const { newPassword, unlockPrimaryAdmin } = req.body ?? {};
    if (typeof newPassword !== 'string' || newPassword.trim().length < 6 || newPassword.length > 100) {
      res.status(400).json({ error: 'Kata sandi Admin Utama baru minimal 6 karakter.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    atomicWriteJson(ADMIN_FILE, {
      passwordSalt: salt,
      passwordHash: hash,
      claimedAt: new Date().toISOString(),
    });

    const platform = readPlatform();
    platform.securityState.adminTokenVersion += 1;
    if (unlockPrimaryAdmin === true) {
      platform.securityState.primaryAdminLocked = false;
    }
    appendAuditLog(
      platform,
      'Reset Sandi Admin Utama (Darurat)',
      `Admin Darurat mereset kata sandi Admin Utama dan mencabut semua sesi admin lama.${
        unlockPrimaryAdmin ? ' Akses Admin Utama juga dibuka.' : ''
      }`
    );
    writePlatform(platform);

    res.json({
      success: true,
      securityState: platform.securityState,
      auditLogs: platform.auditLogs.slice(0, 30),
    });
  });

  // 1-Click Restore: Unfreeze everything cleanly
  app.post('/api/emergency/restore', requireEmergencyAdmin, (_req, res) => {
    const platform = readPlatform();
    platform.securityState = {
      ...platform.securityState,
      globalFreeze: false,
      primaryAdminLocked: false,
      usersLocked: false,
      transactionsFrozen: false,
      lockReason: '',
      lockedAt: undefined,
      lockedBy: undefined,
    };
    appendAuditLog(
      platform,
      'Sistem Dipulihkan (Darurat)',
      'Admin Darurat membuka kembali semua kunci. Sistem, transaksi, user, dan Admin Utama kembali normal.'
    );
    writePlatform(platform);

    res.json({
      success: true,
      securityState: platform.securityState,
      auditLogs: platform.auditLogs.slice(0, 30),
    });
  });

  // =========================================================================
  // HIDDEN ADMIN CONSOLE AUTHENTICATION & MANAGEMENT ROUTES (/api/ops/*)
  // =========================================================================

  app.get('/api/ops/status', (_req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const storedCred = readAdminCred();
    const usingEnv = envPasscode.length > 0;
    const configured = usingEnv || storedCred !== null;
    res.json({
      configured,
      needsSetup: !configured,
      usingEnv,
      primaryAdminLocked: cachedSecurityState.primaryAdminLocked,
    });
  });

  // One-time atomic first-run admin passcode setup (locked once claimed or env set)
  app.post('/api/ops/setup', (req, res) => {
    if (cachedSecurityState.primaryAdminLocked) {
      res.status(423).json({
        error: 'Akses Admin Utama sedang dikunci oleh Admin Darurat.',
        primaryAdminLocked: true,
      });
      return;
    }
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      res.status(403).json({ error: 'Passcode admin sudah dikonfigurasi di server.' });
      return;
    }
    const existingCred = readAdminCred();
    if (existingCred !== null) {
      res.status(409).json({ error: 'Akun admin sudah pernah diatur. Silakan masuk.' });
      return;
    }

    const { password } = req.body ?? {};
    if (typeof password !== 'string' || password.trim().length < 6 || password.length > 100) {
      res.status(400).json({ error: 'Kata sandi admin minimal 6 karakter.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const cred: StoredAdminCredential = {
      passwordSalt: salt,
      passwordHash: hash,
      claimedAt: new Date().toISOString(),
    };
    atomicWriteJson(ADMIN_FILE, cred);

    const token = signToken({ role: 'admin' });
    res.status(201).json({ token });
  });

  // Admin login
  app.post('/api/ops/login', (req, res) => {
    if (cachedSecurityState.primaryAdminLocked) {
      res.status(423).json({
        error:
          'Akses Admin Utama sedang dikunci oleh Admin Darurat. Silakan buka kembali lewat Panel Admin Darurat.',
        primaryAdminLocked: true,
      });
      return;
    }
    const { password } = req.body ?? {};
    if (typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Masukkan kata sandi admin.' });
      return;
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      if (!timingSafeCompareStrings(password, envPasscode)) {
        res.status(401).json({ error: 'Kata sandi admin salah.' });
        return;
      }
      const token = signToken({ role: 'admin' });
      res.json({ token });
      return;
    }

    const storedCred = readAdminCred();
    if (!storedCred) {
      res.status(409).json({ error: 'Admin belum diatur. Atur kata sandi terlebih dahulu.' });
      return;
    }

    if (!verifyPassword(password, storedCred.passwordSalt, storedCred.passwordHash)) {
      res.status(401).json({ error: 'Kata sandi admin salah.' });
      return;
    }

    const token = signToken({ role: 'admin' });
    res.json({ token });
  });

  // Admin: Change Admin Password
  app.patch('/api/ops/password', requireAdmin, (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
      return;
    }
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      res.status(409).json({
        error: 'Kata sandi admin dikunci oleh environment server (ADMIN_PASSCODE).',
      });
      return;
    }
    const storedCred = readAdminCred();
    if (!storedCred) {
      res.status(404).json({ error: 'Kredensial admin belum diatur.' });
      return;
    }
    if (
      typeof currentPassword !== 'string' ||
      !verifyPassword(currentPassword, storedCred.passwordSalt, storedCred.passwordHash)
    ) {
      res.status(401).json({ error: 'Kata sandi saat ini tidak sesuai.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    atomicWriteJson(ADMIN_FILE, {
      passwordSalt: salt,
      passwordHash: hash,
      updatedAt: new Date().toISOString(),
    });
    const platform = readPlatform();
    platform.securityState.adminTokenVersion += 1;
    appendAuditLog(
      platform,
      'Ubah Kata Sandi Admin',
      'Admin memperbarui kata sandi panel kontrol dan mencabut sesi lama.'
    );
    writePlatform(platform);
    const freshToken = signToken({ role: 'admin' });
    res.json({ success: true, token: freshToken });
  });

  // Protected Admin Dashboard Aggregate
  app.get('/api/ops/dashboard', requireAdmin, (_req, res) => {
    const users = readUsers();
    const platform = readPlatform();

    const totalBalance = users.reduce((sum, u) => sum + (u.walletBalance || 0), 0);
    const totalPoints = users.reduce((sum, u) => sum + (u.rewardPoints || 0), 0);
    const totalReferrals = users.reduce((sum, u) => sum + (u.referralCount || 0), 0);
    const activeUsers = users.filter((u) => u.status !== 'suspended').length;
    const suspendedUsers = users.filter((u) => u.status === 'suspended').length;
    const pendingWithdrawals = platform.withdrawals.filter((w) => w.status === 'pending');

    const recentTransactions = users
      .flatMap((u) =>
        (u.transactions || []).slice(0, 5).map((t) => ({
          ...t,
          userName: u.name,
          userPhone: u.phone,
        }))
      )
      .slice(0, 20);

    const monetizedUsers = users.filter((u) => ensureUserMonetization(u, platform).active);
    const totalGrossAdRevenue = users.reduce(
      (sum, u) => sum + (ensureUserMonetization(u, platform).grossRevenueAfterMonetization || 0),
      0
    );
    const totalCreatorAdEarnings = users.reduce(
      (sum, u) => sum + (ensureUserMonetization(u, platform).creatorEarningsTotal || 0),
      0
    );
    const totalAdsAfterMonetization = users.reduce(
      (sum, u) => sum + (ensureUserMonetization(u, platform).adsAfterMonetization || 0),
      0
    );
    const totalPlatformAdRevenue =
      platform.platformAdRevenueTotal || Math.max(0, totalGrossAdRevenue - totalCreatorAdEarnings);

    const pendingGameOrders = (platform.gameTopUpOrders || []).filter(
      (o) =>
        o.status === 'awaiting_payment_confirmation' ||
        o.status === 'payment_verified' ||
        o.status === 'processing'
    );
    const awaitingQrisCount = (platform.gameTopUpOrders || []).filter(
      (o) => o.status === 'awaiting_payment_confirmation'
    ).length;
    const pendingTopUps = (platform.topUpRequests || []).filter((t) => t.status === 'pending');

    const productCategoryMap = new Map(platform.products.map((p) => [p.id, p.category]));
    const customerOrders = users
      .flatMap((u) =>
        (u.orders || []).map((ord) => {
          const isWebHosting =
            Boolean(ord.isWebHosting) ||
            (ord.productIds || []).some((pid) => productCategoryMap.get(pid) === 'website-hosting') ||
            /web|hosting|domain|landing|portfolio|toko/i.test(ord.productTitle || '');
          return {
            ...ord,
            isWebHosting,
            userId: u.id,
            userName: u.name,
            userPhone: u.phone,
          };
        })
      )
      .sort((a, b) => {
        const ta = Date.parse(a.updatedAt || a.createdAt || '') || 0;
        const tb = Date.parse(b.updatedAt || b.createdAt || '') || 0;
        return tb - ta;
      });
    const pendingWebOrdersCount = customerOrders.filter(
      (o) => o.status === 'Diproses' || o.status === 'Menunggu Verifikasi'
    ).length;

    const totalBosJobs = platform.jobs.filter(
      (j) => Boolean(j.ownerUserId) || (j.postingFeePaid || 0) > 0
    ).length;
    const totalJobPostingFees = platform.jobs.reduce(
      (sum, j) => sum + (j.postingFeePaid || 0),
      0
    );
    const totalJobApplications = platform.jobs.reduce(
      (sum, j) => sum + (Array.isArray(j.applications) ? j.applications.length : 0),
      0
    );
    const totalSalariesPaid = platform.jobs.reduce(
      (sum, j) =>
        sum +
        (Array.isArray(j.applications)
          ? j.applications
              .filter((a) => a.status === 'paid')
              .reduce((aSum, a) => aSum + (a.paidAmount || a.agreedSalary || 0), 0)
          : 0),
      0
    );

    res.json({
      stats: {
        totalUsers: users.length,
        activeUsers,
        suspendedUsers,
        totalBalance,
        totalPoints,
        totalReferrals,
        totalProducts: platform.products.length,
        totalJobs: platform.jobs.length,
        totalBosJobs,
        totalJobPostingFees,
        totalJobApplications,
        totalSalariesPaid,
        totalShorts: platform.shorts.length,
        totalTelecomPackages: platform.telecomPackages.length,
        pendingWithdrawalsCount: pendingWithdrawals.length,
        pendingWithdrawalsAmount: pendingWithdrawals.reduce((sum, w) => sum + w.amount, 0),
        pendingTopUpsCount: pendingTopUps.length,
        pendingTopUpsAmount: pendingTopUps.reduce((sum, t) => sum + t.amount, 0),
        pendingGameOrdersCount: pendingGameOrders.length,
        awaitingQrisGameOrdersCount: awaitingQrisCount,
        pendingGameOrdersAmount: pendingGameOrders.reduce((sum, o) => sum + o.amount, 0),
        pendingWebOrdersCount,
        totalWebOrdersCount: customerOrders.length,
        monetizedCreatorsCount: monetizedUsers.length,
        totalAdsAfterMonetization,
        totalGrossAdRevenue,
        totalCreatorAdEarnings,
        totalPlatformAdRevenue,
      },
      users: users.map((u) => sanitizeAdminUser(u, platform)),
      settings: platform.settings,
      products: platform.products,
      jobs: platform.jobs,
      shorts: platform.shorts,
      telecomPackages: platform.telecomPackages,
      followerPackages: platform.followerPackages || [],
      followerPurchaseLogs: platform.followerPurchaseLogs || [],
      games: platform.games || [],
      gameTopUpPackages: platform.gameTopUpPackages || [],
      gameTopUpOrders: platform.gameTopUpOrders || [],
      gameTopUpSettings: platform.gameTopUpSettings || DEFAULT_GAME_TOPUP_SETTINGS,
      customerOrders,
      broadcasts: platform.broadcasts,
      withdrawals: platform.withdrawals,
      topUpRequests: platform.topUpRequests || [],
      adRevenueLogs: platform.adRevenueLogs || [],
      auditLogs: platform.auditLogs,
      recentTransactions,
    });
  });

  // Admin: Update a customer order's status, admin message, and hosting details
  app.patch('/api/ops/orders/:userId/:orderId', requireAdmin, (req, res) => {
    const userId = String(req.params.userId || '');
    const orderId = String(req.params.orderId || '');
    const { status, adminMessage, hostingInfo, refund } = req.body ?? {};

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === userId);
    if (uIdx === -1) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    const user = users[uIdx];
    const oIdx = (user.orders || []).findIndex((o) => o.id === orderId);
    if (oIdx === -1) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }

    const ord = user.orders![oIdx];
    const allowedStatuses: StoredOrder['status'][] = [
      'Menunggu Verifikasi',
      'Diproses',
      'Selesai',
      'Ditolak',
    ];
    if (typeof status === 'string' && allowedStatuses.includes(status as StoredOrder['status'])) {
      ord.status = status as StoredOrder['status'];
    }
    if (typeof adminMessage === 'string') {
      ord.adminMessage = adminMessage.trim().slice(0, 600) || undefined;
    }
    if (hostingInfo && typeof hostingInfo === 'object') {
      ord.hostingInfo = sanitizeHostingInfoInput(hostingInfo, ord.hostingInfo);
      ord.isWebHosting = true;
    }

    // Optional safe refund if rejected and paid via Saldo NEXIO
    if (
      ord.status === 'Ditolak' &&
      refund === true &&
      !ord.refunded &&
      ord.method === 'Saldo NEXIO' &&
      ord.amount > 0
    ) {
      user.walletBalance = (user.walletBalance || 0) + ord.amount;
      ord.refunded = true;
      user.transactions.unshift({
        id: `trx-refund-${Date.now()}`,
        title: `Refund: ${ord.productTitle}`,
        subtitle: 'Pesanan ditolak oleh admin — saldo dikembalikan',
        amount: ord.amount,
        type: 'credit',
        category: 'belanja',
        method: 'Saldo NEXIO',
        timestamp: 'Baru saja',
        status: 'Masuk',
      });
    }

    ord.updatedAt = new Date().toISOString();
    ord.hasUnreadDelivery = true;
    user.orders![oIdx] = ord;
    users[uIdx] = user;
    writeUsers(users);

    const platform = readPlatform();
    appendAuditLog(
      platform,
      'Perbarui Pesanan Web/Hosting',
      `${user.name} · ${ord.productTitle} -> ${ord.status}${ord.hostingInfo?.domainUrl ? ` (${ord.hostingInfo.domainUrl})` : ''}`
    );
    writePlatform(platform);

    res.json({ order: { ...ord, userId: user.id, userName: user.name, userPhone: user.phone } });
  });

  // Admin: Attach/send an uploaded web file directly to an existing customer order
  app.post('/api/ops/orders/:userId/:orderId/files', requireAdmin, (req, res) => {
    const userId = String(req.params.userId || '');
    const orderId = String(req.params.orderId || '');
    const { deliverableFile, label, note, adminMessage, markCompleted } = req.body ?? {};

    const safeFile = sanitizeDeliverableInput(deliverableFile);
    if (!safeFile) {
      res.status(400).json({ error: 'File belum diunggah atau tidak valid.' });
      return;
    }

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === userId);
    if (uIdx === -1) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    const user = users[uIdx];
    const oIdx = (user.orders || []).findIndex((o) => o.id === orderId);
    if (oIdx === -1) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }

    const ord = user.orders![oIdx];
    const deliveredEntry: StoredOrderDeliveredFile = {
      id: safeFile.id,
      fileName: safeFile.fileName,
      sizeBytes: safeFile.sizeBytes,
      uploadedAt: safeFile.uploadedAt,
      label: typeof label === 'string' && label.trim() ? label.trim().slice(0, 80) : undefined,
      note: typeof note === 'string' && note.trim() ? note.trim().slice(0, 240) : undefined,
    };

    const existingFiles = Array.isArray(ord.deliveredFiles) ? ord.deliveredFiles : [];
    ord.deliveredFiles = [deliveredEntry, ...existingFiles.filter((f) => f.id !== deliveredEntry.id)].slice(0, 20);
    if (typeof adminMessage === 'string' && adminMessage.trim()) {
      ord.adminMessage = adminMessage.trim().slice(0, 600);
    }
    if (markCompleted === true) {
      ord.status = 'Selesai';
    }
    ord.updatedAt = new Date().toISOString();
    ord.hasUnreadDelivery = true;
    user.orders![oIdx] = ord;
    users[uIdx] = user;
    writeUsers(users);

    const platform = readPlatform();
    appendAuditLog(
      platform,
      'Kirim File Web ke User',
      `${user.name} · ${ord.productTitle} (+ ${deliveredEntry.fileName})`
    );
    writePlatform(platform);

    res.status(201).json({
      order: { ...ord, userId: user.id, userName: user.name, userPhone: user.phone },
      deliveredFile: deliveredEntry,
    });
  });

  // Admin: Remove a delivered file reference from a customer order
  app.delete('/api/ops/orders/:userId/:orderId/files/:fileId', requireAdmin, (req, res) => {
    const userId = String(req.params.userId || '');
    const orderId = String(req.params.orderId || '');
    const fileId = String(req.params.fileId || '');

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === userId);
    if (uIdx === -1) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    const user = users[uIdx];
    const oIdx = (user.orders || []).findIndex((o) => o.id === orderId);
    if (oIdx === -1) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    const ord = user.orders![oIdx];
    const before = (ord.deliveredFiles || []).length;
    ord.deliveredFiles = (ord.deliveredFiles || []).filter((f) => f.id !== fileId);
    if (ord.deliveredFiles.length === before) {
      res.status(404).json({ error: 'File tidak ditemukan pada pesanan ini.' });
      return;
    }
    ord.updatedAt = new Date().toISOString();
    user.orders![oIdx] = ord;
    users[uIdx] = user;
    writeUsers(users);

    const platform = readPlatform();
    appendAuditLog(platform, 'Hapus File dari Pesanan', `${user.name} · ${ord.productTitle} (${fileId})`);
    writePlatform(platform);

    res.json({ order: { ...ord, userId: user.id, userName: user.name, userPhone: user.phone } });
  });

  // Admin: Download/verify any delivered file on a customer order
  app.get('/api/ops/orders/:userId/:orderId/files/:fileId/download', requireAdmin, (req, res) => {
    const userId = String(req.params.userId || '');
    const orderId = String(req.params.orderId || '');
    const fileId = String(req.params.fileId || '');
    if (!/^file-[a-zA-Z0-9-]+$/.test(fileId)) {
      res.status(404).json({ error: 'ID file tidak valid.' });
      return;
    }
    const users = readUsers();
    const user = users.find((u) => u.id === userId);
    const ord = user?.orders?.find((o) => o.id === orderId);
    const entry = ord?.deliveredFiles?.find((f) => f.id === fileId);
    if (!entry) {
      res.status(404).json({ error: 'File pesanan tidak ditemukan.' });
      return;
    }
    const diskPath = path.resolve(UPLOAD_FILES_DIR, `${entry.id}.bin`);
    if (!diskPath.startsWith(UPLOAD_FILES_DIR + path.sep) || !fs.existsSync(diskPath)) {
      res.status(404).json({ error: 'Berkas fisik tidak ditemukan di penyimpanan server.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.download(diskPath, entry.fileName);
  });

  // Admin: Send a new Web / Hosting file delivery directly to a user (even if they ordered manually)
  app.post('/api/ops/orders/send-file', requireAdmin, (req, res) => {
    const { userId, title, deliverableFile, label, adminMessage, hostingInfo } = req.body ?? {};
    if (typeof userId !== 'string' || !userId.trim()) {
      res.status(400).json({ error: 'Pilih pengguna penerima terlebih dahulu.' });
      return;
    }
    if (typeof title !== 'string' || title.trim().length < 2) {
      res.status(400).json({ error: 'Judul paket/file minimal 2 karakter.' });
      return;
    }
    const safeFile = sanitizeDeliverableInput(deliverableFile);
    if (!safeFile && (!hostingInfo || typeof hostingInfo !== 'object')) {
      res.status(400).json({ error: 'Lampirkan minimal satu file web atau informasi hosting.' });
      return;
    }

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === userId.trim());
    if (uIdx === -1) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    const user = users[uIdx];
    const nowIso = new Date().toISOString();
    const newOrder: StoredOrder = {
      id: `ord-web-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      productTitle: title.trim().slice(0, 100),
      amount: 0,
      method: 'Kiriman Admin',
      status: 'Selesai',
      timestamp: 'Baru saja',
      createdAt: nowIso,
      updatedAt: nowIso,
      itemsCount: 1,
      isWebHosting: true,
      deliveredFiles: safeFile
        ? [
            {
              id: safeFile.id,
              fileName: safeFile.fileName,
              sizeBytes: safeFile.sizeBytes,
              uploadedAt: safeFile.uploadedAt,
              label:
                typeof label === 'string' && label.trim()
                  ? label.trim().slice(0, 80)
                  : 'File Web dari Admin',
            },
          ]
        : [],
      hostingInfo:
        hostingInfo && typeof hostingInfo === 'object'
          ? sanitizeHostingInfoInput(hostingInfo)
          : undefined,
      adminMessage:
        typeof adminMessage === 'string' && adminMessage.trim()
          ? adminMessage.trim().slice(0, 600)
          : 'Admin telah mengirimkan file website / akses hosting untuk Anda.',
      hasUnreadDelivery: true,
    };

    user.orders = [newOrder, ...(user.orders || [])].slice(0, 100);
    users[uIdx] = user;
    writeUsers(users);

    const platform = readPlatform();
    appendAuditLog(
      platform,
      'Kirim Paket Web Baru ke User',
      `${user.name} · ${newOrder.productTitle}${safeFile ? ` (${safeFile.fileName})` : ''}`
    );
    writePlatform(platform);

    res.status(201).json({
      order: { ...newOrder, userId: user.id, userName: user.name, userPhone: user.phone },
    });
  });

  // Admin: Game Top-Up Payment & Flow Settings
  app.patch('/api/ops/game-settings', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const platform = readPlatform();
    const current = platform.gameTopUpSettings || { ...DEFAULT_GAME_TOPUP_SETTINGS };
    const updated: GameTopUpSettings = {
      requireAdminConfirmQris:
        typeof body.requireAdminConfirmQris === 'boolean'
          ? body.requireAdminConfirmQris
          : current.requireAdminConfirmQris,
      requireAdminConfirmSaldo:
        typeof body.requireAdminConfirmSaldo === 'boolean'
          ? body.requireAdminConfirmSaldo
          : current.requireAdminConfirmSaldo,
      autoProcessOnConfirm:
        typeof body.autoProcessOnConfirm === 'boolean'
          ? body.autoProcessOnConfirm
          : current.autoProcessOnConfirm,
      qrisMerchantName:
        typeof body.qrisMerchantName === 'string' && body.qrisMerchantName.trim()
          ? body.qrisMerchantName.trim().slice(0, 80)
          : current.qrisMerchantName,
      qrisAccountInfo:
        typeof body.qrisAccountInfo === 'string' && body.qrisAccountInfo.trim()
          ? body.qrisAccountInfo.trim().slice(0, 120)
          : current.qrisAccountInfo,
      qrisInstructions:
        typeof body.qrisInstructions === 'string' && body.qrisInstructions.trim()
          ? body.qrisInstructions.trim().slice(0, 300)
          : current.qrisInstructions,
      providerName:
        typeof body.providerName === 'string' && body.providerName.trim()
          ? body.providerName.trim().slice(0, 80)
          : current.providerName,
    };
    platform.gameTopUpSettings = updated;
    appendAuditLog(
      platform,
      'Pengaturan Top Up Game',
      `Konfirmasi QRIS: ${updated.requireAdminConfirmQris ? 'Wajib Admin' : 'Otomatis'}, Saldo: ${
        updated.requireAdminConfirmSaldo ? 'Wajib Admin' : 'Instan'
      }`
    );
    writePlatform(platform);
    res.json({ settings: updated });
  });

  // Admin CRUD: Games Catalog
  const ALLOWED_GAME_ACCENTS = new Set<GameCatalogItem['accent']>([
    'indigo',
    'amber',
    'sky',
    'emerald',
    'rose',
    'violet',
  ]);

  app.post('/api/ops/games', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
    const currencyLabel =
      typeof body.currencyLabel === 'string' ? body.currencyLabel.trim().slice(0, 30) : 'Diamond';
    if (!name) {
      res.status(400).json({ error: 'Nama game wajib diisi.' });
      return;
    }
    const accent: GameCatalogItem['accent'] = ALLOWED_GAME_ACCENTS.has(body.accent)
      ? body.accent
      : 'indigo';
    const platform = readPlatform();
    const newGame: GameCatalogItem = {
      id: `game-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      name,
      publisher:
        typeof body.publisher === 'string' && body.publisher.trim()
          ? body.publisher.trim().slice(0, 40)
          : 'Official Publisher',
      currencyLabel: currencyLabel || 'Diamond',
      idLabel:
        typeof body.idLabel === 'string' && body.idLabel.trim()
          ? body.idLabel.trim().slice(0, 30)
          : 'User ID',
      idPlaceholder:
        typeof body.idPlaceholder === 'string' && body.idPlaceholder.trim()
          ? body.idPlaceholder.trim().slice(0, 30)
          : '123456789',
      requiresZone: Boolean(body.requiresZone),
      zoneLabel:
        typeof body.zoneLabel === 'string' && body.zoneLabel.trim()
          ? body.zoneLabel.trim().slice(0, 24)
          : 'Zone ID',
      zonePlaceholder:
        typeof body.zonePlaceholder === 'string' && body.zonePlaceholder.trim()
          ? body.zonePlaceholder.trim().slice(0, 24)
          : '2145',
      accent,
      active: body.active !== false,
      sortOrder: (platform.games?.length || 0) + 1,
    };
    platform.games = [newGame, ...(platform.games || [])];
    appendAuditLog(platform, 'Tambah Game', `Menambahkan game ${newGame.name} (${newGame.currencyLabel})`);
    writePlatform(platform);
    res.status(201).json({ game: newGame });
  });

  app.patch('/api/ops/games/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const body = req.body ?? {};
    const platform = readPlatform();
    const idx = (platform.games || []).findIndex((g) => g.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    const existing = platform.games[idx];
    const updated: GameCatalogItem = { ...existing };
    if (typeof body.name === 'string' && body.name.trim()) updated.name = body.name.trim().slice(0, 60);
    if (typeof body.publisher === 'string') updated.publisher = body.publisher.trim().slice(0, 40);
    if (typeof body.currencyLabel === 'string' && body.currencyLabel.trim())
      updated.currencyLabel = body.currencyLabel.trim().slice(0, 30);
    if (typeof body.idLabel === 'string' && body.idLabel.trim())
      updated.idLabel = body.idLabel.trim().slice(0, 30);
    if (typeof body.idPlaceholder === 'string' && body.idPlaceholder.trim())
      updated.idPlaceholder = body.idPlaceholder.trim().slice(0, 30);
    if (typeof body.requiresZone === 'boolean') updated.requiresZone = body.requiresZone;
    if (typeof body.zoneLabel === 'string') updated.zoneLabel = body.zoneLabel.trim().slice(0, 24);
    if (typeof body.zonePlaceholder === 'string')
      updated.zonePlaceholder = body.zonePlaceholder.trim().slice(0, 24);
    if (ALLOWED_GAME_ACCENTS.has(body.accent)) updated.accent = body.accent;
    if (typeof body.active === 'boolean') updated.active = body.active;
    platform.games[idx] = updated;
    appendAuditLog(platform, 'Edit Game', `Memperbarui game ${updated.name}`);
    writePlatform(platform);
    res.json({ game: updated });
  });

  app.delete('/api/ops/games/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const target = (platform.games || []).find((g) => g.id === id);
    if (!target) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    platform.games = platform.games.filter((g) => g.id !== id);
    platform.gameTopUpPackages = (platform.gameTopUpPackages || []).filter((p) => p.gameId !== id);
    appendAuditLog(platform, 'Hapus Game', `Menghapus game ${target.name} beserta paket nominalnya`);
    writePlatform(platform);
    res.json({ ok: true });
  });

  // Admin CRUD: Game Top-Up Packages (Nominals)
  app.post('/api/ops/game-packages', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const gameId = typeof body.gameId === 'string' ? body.gameId.trim() : '';
    const label = typeof body.label === 'string' ? body.label.trim().slice(0, 50) : '';
    const price = Math.round(Number(body.price));
    if (!gameId || !label || !Number.isFinite(price) || price < 100) {
      res.status(400).json({ error: 'Game, nama nominal, dan harga valid wajib diisi.' });
      return;
    }
    const platform = readPlatform();
    const game = (platform.games || []).find((g) => g.id === gameId);
    if (!game) {
      res.status(404).json({ error: 'Game tidak ditemukan.' });
      return;
    }
    const origPrice = Number(body.originalPrice);
    const newPkg: GameTopUpPackage = {
      id: `gp-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      gameId,
      label,
      bonusLabel:
        typeof body.bonusLabel === 'string' && body.bonusLabel.trim()
          ? body.bonusLabel.trim().slice(0, 30)
          : undefined,
      tag:
        typeof body.tag === 'string' && body.tag.trim()
          ? body.tag.trim().slice(0, 20)
          : undefined,
      price,
      originalPrice:
        Number.isFinite(origPrice) && origPrice > price ? Math.round(origPrice) : undefined,
      active: body.active !== false,
      sortOrder: (platform.gameTopUpPackages?.length || 0) + 1,
    };
    platform.gameTopUpPackages = [newPkg, ...(platform.gameTopUpPackages || [])];
    appendAuditLog(
      platform,
      'Tambah Nominal Game',
      `${game.name}: ${newPkg.label} (Rp ${newPkg.price.toLocaleString('id-ID')})`
    );
    writePlatform(platform);
    res.status(201).json({ package: newPkg });
  });

  app.patch('/api/ops/game-packages/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const body = req.body ?? {};
    const platform = readPlatform();
    const idx = (platform.gameTopUpPackages || []).findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Paket nominal game tidak ditemukan.' });
      return;
    }
    const existing = platform.gameTopUpPackages[idx];
    const updated: GameTopUpPackage = { ...existing };
    if (typeof body.label === 'string' && body.label.trim())
      updated.label = body.label.trim().slice(0, 50);
    if (typeof body.bonusLabel === 'string')
      updated.bonusLabel = body.bonusLabel.trim() ? body.bonusLabel.trim().slice(0, 30) : undefined;
    if (typeof body.tag === 'string')
      updated.tag = body.tag.trim() ? body.tag.trim().slice(0, 20) : undefined;
    if (body.price !== undefined) {
      const pVal = Math.round(Number(body.price));
      if (!Number.isFinite(pVal) || pVal < 100) {
        res.status(400).json({ error: 'Harga harus minimal Rp 100.' });
        return;
      }
      updated.price = pVal;
    }
    if (body.originalPrice !== undefined) {
      const orig = Math.round(Number(body.originalPrice));
      updated.originalPrice = Number.isFinite(orig) && orig > updated.price ? orig : undefined;
    }
    if (typeof body.active === 'boolean') updated.active = body.active;
    platform.gameTopUpPackages[idx] = updated;
    appendAuditLog(
      platform,
      'Edit Nominal Game',
      `${updated.label} -> Rp ${updated.price.toLocaleString('id-ID')}`
    );
    writePlatform(platform);
    res.json({ package: updated });
  });

  app.delete('/api/ops/game-packages/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const target = (platform.gameTopUpPackages || []).find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'Paket nominal game tidak ditemukan.' });
      return;
    }
    platform.gameTopUpPackages = platform.gameTopUpPackages.filter((p) => p.id !== id);
    appendAuditLog(platform, 'Hapus Nominal Game', `Menghapus nominal ${target.label}`);
    writePlatform(platform);
    res.json({ ok: true });
  });

  // Helper to sync a game order status change back into the user's orders & transactions
  const syncUserGameOrder = (
    order: GameTopUpOrder,
    userOrderStatus: 'Menunggu Verifikasi' | 'Diproses' | 'Selesai' | 'Ditolak',
    trxStatus: 'Berhasil' | 'Diproses' | 'Ditolak',
    options?: { awardPoints?: number; refund?: boolean; reason?: string }
  ) => {
    if (!order.userId) return;
    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === order.userId);
    if (uIdx === -1) return;
    const user = users[uIdx];
    if (Array.isArray(user.orders)) {
      const oIdx = user.orders.findIndex((o) => o.id === order.id);
      if (oIdx !== -1) {
        user.orders[oIdx] = { ...user.orders[oIdx], status: userOrderStatus };
      }
    }
    if (order.transactionId && Array.isArray(user.transactions)) {
      const tIdx = user.transactions.findIndex((t) => t.id === order.transactionId);
      if (tIdx !== -1) {
        user.transactions[tIdx] = { ...user.transactions[tIdx], status: trxStatus };
      }
    }
    if (options?.awardPoints && options.awardPoints > 0) {
      user.rewardPoints += options.awardPoints;
      user.rewardHistory.unshift({
        id: `rh-game-${Date.now()}`,
        title: `Top Up ${order.gameName} Selesai`,
        timestamp: 'Baru saja',
        displayDelta: `+ ${options.awardPoints} Poin`,
        isPositive: true,
        kind: 'mission',
      });
    }
    if (options?.refund) {
      user.walletBalance += order.amount;
      user.transactions.unshift({
        id: `trx-ref-${Date.now()}`,
        title: `Refund Top Up ${order.gameName}`,
        subtitle: `${order.orderCode}${options.reason ? ` · ${options.reason}` : ''}`,
        amount: order.amount,
        type: 'credit',
        category: 'topup',
        method: 'Saldo NEXIO',
        timestamp: 'Baru saja',
        status: 'Masuk',
      });
    }
    users[uIdx] = user;
    writeUsers(users);
  };

  // Admin: Confirm Payment (QRIS / Manual review)
  app.patch('/api/ops/game-orders/:id/confirm-payment', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const adminNote =
      typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim().slice(0, 180) : '';
    const platform = readPlatform();
    const idx = (platform.gameTopUpOrders || []).findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pesanan top up game tidak ditemukan.' });
      return;
    }
    const order = platform.gameTopUpOrders[idx];
    if (order.status !== 'awaiting_payment_confirmation') {
      res.status(400).json({ error: 'Pesanan ini sudah dikonfirmasi atau selesai diproses.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const autoProcess = platform.gameTopUpSettings?.autoProcessOnConfirm !== false;
    order.paymentVerifiedAt = nowIso;
    order.status = autoProcess ? 'processing' : 'payment_verified';
    if (autoProcess) order.processingAt = nowIso;
    if (adminNote) order.adminNote = adminNote;
    platform.gameTopUpOrders[idx] = order;

    syncUserGameOrder(order, 'Diproses', 'Berhasil');
    appendAuditLog(
      platform,
      'Konfirmasi Pembayaran Game',
      `${order.orderCode} (${order.paymentLabel}) · ${order.gameName} ${order.packageLabel}`
    );
    writePlatform(platform);
    res.json({ order });
  });

  // Admin: Mark as Processing by Provider
  app.patch('/api/ops/game-orders/:id/process', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const providerRef =
      typeof req.body?.providerRef === 'string' ? req.body.providerRef.trim().slice(0, 80) : '';
    const adminNote =
      typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim().slice(0, 180) : '';
    const platform = readPlatform();
    const idx = (platform.gameTopUpOrders || []).findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pesanan top up game tidak ditemukan.' });
      return;
    }
    const order = platform.gameTopUpOrders[idx];
    if (order.status !== 'payment_verified' && order.status !== 'processing') {
      res.status(400).json({ error: 'Pembayaran harus diverifikasi terlebih dahulu.' });
      return;
    }
    order.status = 'processing';
    order.processingAt = order.processingAt || new Date().toISOString();
    if (providerRef) order.providerRef = providerRef;
    if (adminNote) order.adminNote = adminNote;
    platform.gameTopUpOrders[idx] = order;

    syncUserGameOrder(order, 'Diproses', 'Berhasil');
    appendAuditLog(platform, 'Proses Top Up Game', `${order.orderCode} diteruskan ke penyedia top up`);
    writePlatform(platform);
    res.json({ order });
  });

  // Admin: Mark Delivered (Diamond / Item masuk ke akun pelanggan)
  app.patch('/api/ops/game-orders/:id/deliver', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const providerRef =
      typeof req.body?.providerRef === 'string' ? req.body.providerRef.trim().slice(0, 80) : '';
    const adminNote =
      typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim().slice(0, 180) : '';
    const platform = readPlatform();
    const idx = (platform.gameTopUpOrders || []).findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pesanan top up game tidak ditemukan.' });
      return;
    }
    const order = platform.gameTopUpOrders[idx];
    if (order.status === 'awaiting_payment_confirmation') {
      res.status(400).json({ error: 'Konfirmasi pembayaran terlebih dahulu sebelum menandai selesai.' });
      return;
    }
    if (order.status === 'rejected' || order.status === 'delivered') {
      res.status(400).json({ error: 'Pesanan ini sudah ditutup.' });
      return;
    }
    const nowIso = new Date().toISOString();
    order.status = 'delivered';
    order.processingAt = order.processingAt || nowIso;
    order.deliveredAt = nowIso;
    if (providerRef) order.providerRef = providerRef;
    if (adminNote) order.adminNote = adminNote;
    platform.gameTopUpOrders[idx] = order;

    syncUserGameOrder(order, 'Selesai', 'Berhasil', { awardPoints: 50 });
    appendAuditLog(
      platform,
      'Top Up Game Selesai',
      `${order.orderCode} · ${order.packageLabel} masuk ke ID ${order.playerId}`
    );
    writePlatform(platform);
    res.json({ order });
  });

  // Admin: Reject Game Top-Up Order (auto-refunds Saldo NEXIO once if deducted)
  app.patch('/api/ops/game-orders/:id/reject', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const adminNote =
      typeof req.body?.adminNote === 'string' && req.body.adminNote.trim()
        ? req.body.adminNote.trim().slice(0, 180)
        : 'Pembayaran tidak dapat diverifikasi oleh admin.';
    const platform = readPlatform();
    const idx = (platform.gameTopUpOrders || []).findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pesanan top up game tidak ditemukan.' });
      return;
    }
    const order = platform.gameTopUpOrders[idx];
    if (order.status === 'delivered' || order.status === 'rejected') {
      res.status(400).json({ error: 'Pesanan ini sudah selesai atau sudah ditolak.' });
      return;
    }
    const shouldRefund = order.paymentMethod === 'saldo' && Boolean(order.userId) && !order.refunded;
    order.status = 'rejected';
    order.rejectedAt = new Date().toISOString();
    order.adminNote = adminNote;
    if (shouldRefund) order.refunded = true;
    platform.gameTopUpOrders[idx] = order;

    syncUserGameOrder(order, 'Ditolak', 'Ditolak', { refund: shouldRefund, reason: adminNote });
    appendAuditLog(
      platform,
      'Tolak Top Up Game',
      `${order.orderCode} ditolak${shouldRefund ? ' (Saldo dikembalikan)' : ''}: ${adminNote}`
    );
    writePlatform(platform);
    res.json({ order });
  });

  // Admin CRUD: Pulsa & Paket Data Packages
  const ALLOWED_OPERATORS = new Set<TelecomOperator>([
    'Semua',
    'Telkomsel',
    'Indosat',
    'XL',
    'Axis',
    'Tri',
    'Smartfren',
  ]);

  app.post('/api/ops/telecom-packages', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const type = body.type === 'pulsa' ? 'pulsa' : body.type === 'data' ? 'data' : null;
    if (!type) {
      res.status(400).json({ error: 'Jenis paket harus pulsa atau data.' });
      return;
    }
    const label = typeof body.label === 'string' ? body.label.trim().slice(0, 40) : '';
    const validityLabel =
      typeof body.validityLabel === 'string' && body.validityLabel.trim()
        ? body.validityLabel.trim().slice(0, 30)
        : '30 Hari';
    const price = Number(body.price);
    if (!label || !Number.isFinite(price) || price < 500) {
      res.status(400).json({ error: 'Nama/nominal paket wajib diisi dan harga minimal Rp 500.' });
      return;
    }
    const origRaw = Number(body.originalPrice);
    const originalPrice =
      Number.isFinite(origRaw) && origRaw > price ? Math.round(origRaw) : undefined;
    const operatorRaw = typeof body.operator === 'string' ? (body.operator as TelecomOperator) : 'Semua';
    const operator: TelecomOperator = ALLOWED_OPERATORS.has(operatorRaw) ? operatorRaw : 'Semua';
    const quotaRaw = Number(body.quotaGb);
    const quotaGb = type === 'data' && Number.isFinite(quotaRaw) && quotaRaw > 0 ? quotaRaw : undefined;
    const subtitle =
      typeof body.subtitle === 'string' && body.subtitle.trim()
        ? body.subtitle.trim().slice(0, 80)
        : type === 'data'
        ? `Paket Data ${label} / ${validityLabel}`
        : `Pulsa Reguler ${label}`;
    const tag = typeof body.tag === 'string' && body.tag.trim() ? body.tag.trim().slice(0, 28) : undefined;
    const description =
      typeof body.description === 'string' && body.description.trim()
        ? body.description.trim().slice(0, 240)
        : undefined;
    const benefits = Array.isArray(body.benefits)
      ? body.benefits
          .filter((b: unknown): b is string => typeof b === 'string' && b.trim().length > 0)
          .map((b: string) => b.trim().slice(0, 80))
          .slice(0, 6)
      : undefined;

    const platform = readPlatform();
    const newPkg: TelecomPackage = {
      id: `${type}-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      type,
      operator,
      label,
      subtitle,
      validityLabel,
      tag,
      quotaGb,
      price: Math.round(price),
      originalPrice,
      description,
      benefits,
      active: body.active !== false,
      sortOrder: platform.telecomPackages.length + 1,
    };

    platform.telecomPackages.unshift(newPkg);
    appendAuditLog(
      platform,
      'Tambah Paket Pulsa/Data',
      `${newPkg.type === 'data' ? 'Data' : 'Pulsa'} ${newPkg.label} (${newPkg.operator}) · ${formatShortRupiah(newPkg.price)}`
    );
    writePlatform(platform);
    res.status(201).json({ telecomPackage: newPkg });
  });

  app.patch('/api/ops/telecom-packages/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const idx = platform.telecomPackages.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Paket tidak ditemukan.' });
      return;
    }

    const body = req.body ?? {};
    const existing = platform.telecomPackages[idx];
    const updated: TelecomPackage = { ...existing };

    if (body.type === 'pulsa' || body.type === 'data') updated.type = body.type;
    if (typeof body.operator === 'string' && ALLOWED_OPERATORS.has(body.operator as TelecomOperator)) {
      updated.operator = body.operator as TelecomOperator;
    }
    if (typeof body.label === 'string' && body.label.trim()) {
      updated.label = body.label.trim().slice(0, 40);
    }
    if (typeof body.subtitle === 'string' && body.subtitle.trim()) {
      updated.subtitle = body.subtitle.trim().slice(0, 80);
    }
    if (typeof body.validityLabel === 'string' && body.validityLabel.trim()) {
      updated.validityLabel = body.validityLabel.trim().slice(0, 30);
    }
    if (body.tag === null || body.tag === '') {
      updated.tag = undefined;
    } else if (typeof body.tag === 'string') {
      updated.tag = body.tag.trim().slice(0, 28);
    }
    if (body.quotaGb === null || body.quotaGb === '') {
      updated.quotaGb = undefined;
    } else if (body.quotaGb !== undefined) {
      const q = Number(body.quotaGb);
      if (Number.isFinite(q) && q > 0) updated.quotaGb = q;
    }
    if (body.price !== undefined) {
      const p = Number(body.price);
      if (!Number.isFinite(p) || p < 500) {
        res.status(400).json({ error: 'Harga minimal Rp 500.' });
        return;
      }
      updated.price = Math.round(p);
    }
    if (body.originalPrice === null || body.originalPrice === '' || body.originalPrice === 0) {
      updated.originalPrice = undefined;
    } else if (body.originalPrice !== undefined) {
      const orig = Number(body.originalPrice);
      updated.originalPrice = Number.isFinite(orig) && orig > updated.price ? Math.round(orig) : undefined;
    }
    if (typeof body.description === 'string') {
      updated.description = body.description.trim().slice(0, 240) || undefined;
    }
    if (Array.isArray(body.benefits)) {
      const cleanBenefits = body.benefits
        .filter((b: unknown): b is string => typeof b === 'string' && b.trim().length > 0)
        .map((b: string) => b.trim().slice(0, 80))
        .slice(0, 6);
      updated.benefits = cleanBenefits.length > 0 ? cleanBenefits : undefined;
    }
    if (typeof body.active === 'boolean') {
      updated.active = body.active;
    }

    platform.telecomPackages[idx] = updated;
    appendAuditLog(
      platform,
      'Perbarui Paket Pulsa/Data',
      `${updated.label} (${updated.operator}) · ${formatShortRupiah(updated.price)}${updated.active ? '' : ' [Nonaktif]'}`
    );
    writePlatform(platform);
    res.json({ telecomPackage: updated });
  });

  app.delete('/api/ops/telecom-packages/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const target = platform.telecomPackages.find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'Paket tidak ditemukan.' });
      return;
    }
    platform.telecomPackages = platform.telecomPackages.filter((p) => p.id !== id);
    appendAuditLog(platform, 'Hapus Paket Pulsa/Data', `${target.label} (${target.operator})`);
    writePlatform(platform);
    res.json({ success: true });
  });

  // Admin CRUD: Follower Packages (Shorts followers only, NEVER viewers)
  app.post('/api/ops/follower-packages', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const followersCount = Math.round(Number(body.followersCount));
    const price = Math.round(Number(body.price));
    if (!Number.isFinite(followersCount) || followersCount < 10 || followersCount > 10_000_000) {
      res.status(400).json({ error: 'Jumlah pengikut minimal 10.' });
      return;
    }
    if (!Number.isFinite(price) || price < 1000) {
      res.status(400).json({ error: 'Harga paket pengikut minimal Rp 1.000.' });
      return;
    }
    const label =
      typeof body.label === 'string' && body.label.trim()
        ? body.label.trim().slice(0, 48)
        : `${followersCount.toLocaleString('id-ID')} Pengikut`;
    const origRaw = Number(body.originalPrice);
    const originalPrice =
      Number.isFinite(origRaw) && origRaw > price ? Math.round(origRaw) : undefined;
    const tag =
      typeof body.tag === 'string' && body.tag.trim() ? body.tag.trim().slice(0, 28) : undefined;
    const description =
      typeof body.description === 'string' && body.description.trim()
        ? body.description.trim().slice(0, 240)
        : `Menambah ${followersCount.toLocaleString('id-ID')} pengikut langsung ke akun Shorts Anda. Catatan: tidak menambah viewer/penonton.`;

    const platform = readPlatform();
    const newPkg: FollowerPackage = {
      id: `fol-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      label,
      followersCount,
      price,
      originalPrice,
      tag,
      description,
      active: body.active !== false,
      sortOrder: (platform.followerPackages?.length || 0) + 1,
    };

    platform.followerPackages = [newPkg, ...(platform.followerPackages || [])];
    appendAuditLog(
      platform,
      'Tambah Paket Pengikut',
      `${newPkg.label} (${newPkg.followersCount.toLocaleString('id-ID')} pengikut) · ${formatShortRupiah(newPkg.price)}`
    );
    writePlatform(platform);
    res.status(201).json({ followerPackage: newPkg });
  });

  app.patch('/api/ops/follower-packages/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const idx = (platform.followerPackages || []).findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Paket pengikut tidak ditemukan.' });
      return;
    }

    const body = req.body ?? {};
    const existing = platform.followerPackages[idx];
    const updated: FollowerPackage = { ...existing };

    if (typeof body.label === 'string' && body.label.trim()) {
      updated.label = body.label.trim().slice(0, 48);
    }
    if (body.followersCount !== undefined) {
      const f = Math.round(Number(body.followersCount));
      if (!Number.isFinite(f) || f < 10 || f > 10_000_000) {
        res.status(400).json({ error: 'Jumlah pengikut minimal 10.' });
        return;
      }
      updated.followersCount = f;
    }
    if (body.price !== undefined) {
      const p = Math.round(Number(body.price));
      if (!Number.isFinite(p) || p < 1000) {
        res.status(400).json({ error: 'Harga minimal Rp 1.000.' });
        return;
      }
      updated.price = p;
    }
    if (body.originalPrice === null || body.originalPrice === '' || body.originalPrice === 0) {
      updated.originalPrice = undefined;
    } else if (body.originalPrice !== undefined) {
      const orig = Math.round(Number(body.originalPrice));
      updated.originalPrice =
        Number.isFinite(orig) && orig > updated.price ? orig : undefined;
    }
    if (body.tag === null || body.tag === '') {
      updated.tag = undefined;
    } else if (typeof body.tag === 'string') {
      updated.tag = body.tag.trim().slice(0, 28);
    }
    if (typeof body.description === 'string') {
      updated.description = body.description.trim().slice(0, 240) || undefined;
    }
    if (typeof body.active === 'boolean') {
      updated.active = body.active;
    }

    platform.followerPackages[idx] = updated;
    appendAuditLog(
      platform,
      'Perbarui Paket Pengikut',
      `${updated.label} (${updated.followersCount.toLocaleString('id-ID')} pengikut) · ${formatShortRupiah(updated.price)}${updated.active ? '' : ' [Nonaktif]'}`
    );
    writePlatform(platform);
    res.json({ followerPackage: updated });
  });

  app.delete('/api/ops/follower-packages/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const target = (platform.followerPackages || []).find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'Paket pengikut tidak ditemukan.' });
      return;
    }
    platform.followerPackages = platform.followerPackages.filter((p) => p.id !== id);
    appendAuditLog(platform, 'Hapus Paket Pengikut', target.label);
    writePlatform(platform);
    res.json({ success: true });
  });

  // Approve pending withdrawal request
  app.patch('/api/ops/withdrawals/:id/approve', requireAdmin, (req, res) => {
    const wdId = String(req.params.id || '');
    const { adminNote } = req.body ?? {};
    const platform = readPlatform();
    const wIdx = platform.withdrawals.findIndex((w) => w.id === wdId);
    if (wIdx === -1) {
      res.status(404).json({ error: 'Pengajuan penarikan tidak ditemukan.' });
      return;
    }
    const withdrawal = platform.withdrawals[wIdx];
    if (withdrawal.status !== 'pending') {
      res.status(409).json({ error: 'Pengajuan penarikan ini sudah diproses sebelumnya.' });
      return;
    }

    const noteText =
      typeof adminNote === 'string' && adminNote.trim()
        ? adminNote.trim().slice(0, 120)
        : 'Dana telah ditransfer oleh Admin';

    withdrawal.status = 'approved';
    withdrawal.processedAt = new Date().toISOString();
    withdrawal.adminNote = noteText;
    platform.withdrawals[wIdx] = withdrawal;

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === withdrawal.userId);
    if (uIdx !== -1) {
      const u = users[uIdx];
      u.transactions = u.transactions.map((t) =>
        t.id === withdrawal.transactionId
          ? {
              ...t,
              status: 'Berhasil',
              subtitle: `Disetujui Admin · ${noteText}`,
            }
          : t
      );
      users[uIdx] = u;
      writeUsers(users);
    }

    appendAuditLog(
      platform,
      'Setujui Penarikan',
      `${withdrawal.userName} (${formatShortRupiah(withdrawal.amount)} -> ${withdrawal.destination})`
    );
    writePlatform(platform);
    res.json({ withdrawal });
  });

  // Reject pending withdrawal request & refund wallet balance
  app.patch('/api/ops/withdrawals/:id/reject', requireAdmin, (req, res) => {
    const wdId = String(req.params.id || '');
    const { reason } = req.body ?? {};
    const platform = readPlatform();
    const wIdx = platform.withdrawals.findIndex((w) => w.id === wdId);
    if (wIdx === -1) {
      res.status(404).json({ error: 'Pengajuan penarikan tidak ditemukan.' });
      return;
    }
    const withdrawal = platform.withdrawals[wIdx];
    if (withdrawal.status !== 'pending') {
      res.status(409).json({ error: 'Pengajuan penarikan ini sudah diproses sebelumnya.' });
      return;
    }

    const cleanReason =
      typeof reason === 'string' && reason.trim()
        ? reason.trim().slice(0, 120)
        : 'Ditolak Admin (rekening atau data belum sesuai)';

    withdrawal.status = 'rejected';
    withdrawal.processedAt = new Date().toISOString();
    withdrawal.adminNote = cleanReason;
    platform.withdrawals[wIdx] = withdrawal;

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === withdrawal.userId);
    const refundAmount =
      typeof withdrawal.totalDeducted === 'number' && withdrawal.totalDeducted > 0
        ? withdrawal.totalDeducted
        : withdrawal.amount;
    if (uIdx !== -1) {
      const u = users[uIdx];
      u.walletBalance += refundAmount;
      u.transactions = u.transactions.map((t) =>
        t.id === withdrawal.transactionId
          ? {
              ...t,
              status: 'Ditolak',
              subtitle: `Ditolak Admin: ${cleanReason}`,
            }
          : t
      );
      u.transactions.unshift({
        id: `trx-refund-${Date.now()}`,
        title: `Pengembalian Dana Penarikan`,
        subtitle: cleanReason,
        amount: refundAmount,
        type: 'credit',
        category: 'transfer',
        method: 'NEXIO Refund',
        timestamp: 'Baru saja',
        status: 'Masuk',
      });
      users[uIdx] = u;
      writeUsers(users);
    }

    appendAuditLog(
      platform,
      'Tolak Penarikan',
      `${withdrawal.userName} (${formatShortRupiah(refundAmount)}) · Alasan: ${cleanReason}`
    );
    writePlatform(platform);
    res.json({ withdrawal });
  });

  // Adjust user wallet balance / reward points
  app.patch('/api/ops/users/:id/balance', requireAdmin, (req, res) => {
    const userId = String(req.params.id || '');
    const { balanceDelta, pointsDelta, reason } = req.body ?? {};
    const bDelta = typeof balanceDelta === 'number' && Number.isFinite(balanceDelta) ? Math.round(balanceDelta) : 0;
    const pDelta = typeof pointsDelta === 'number' && Number.isFinite(pointsDelta) ? Math.round(pointsDelta) : 0;
    if (bDelta === 0 && pDelta === 0) {
      res.status(400).json({ error: 'Masukkan nominal saldo atau poin yang ingin diubah.' });
      return;
    }

    const users = readUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }

    const user = users[idx];
    const nextBalance = Math.max(0, user.walletBalance + bDelta);
    const nextPoints = Math.max(0, user.rewardPoints + pDelta);
    const note =
      typeof reason === 'string' && reason.trim()
        ? reason.trim().slice(0, 80)
        : 'Penyesuaian Saldo Sistem';

    if (bDelta !== 0) {
      user.walletBalance = nextBalance;
      user.transactions.unshift({
        id: `trx-ops-${Date.now()}`,
        title: note,
        subtitle: bDelta > 0 ? 'Penambahan saldo' : 'Koreksi saldo',
        amount: Math.abs(bDelta),
        type: bDelta > 0 ? 'credit' : 'debit',
        category: 'reward',
        method: 'NEXIO Sistem',
        timestamp: 'Baru saja',
        status: bDelta > 0 ? 'Masuk' : 'Keluar',
      });
    }

    if (pDelta !== 0) {
      user.rewardPoints = nextPoints;
      user.rewardHistory.unshift({
        id: `rh-ops-${Date.now()}`,
        title: note,
        timestamp: 'Baru saja',
        displayDelta: `${pDelta > 0 ? '+' : '-'} ${Math.abs(pDelta).toLocaleString('id-ID')} Poin`,
        isPositive: pDelta > 0,
        kind: 'mission',
      });
    }

    users[idx] = user;
    writeUsers(users);
    const platform = readPlatform();
    appendAuditLog(
      platform,
      'Ubah Saldo/Poin Member',
      `${user.name} (${bDelta !== 0 ? `Saldo ${bDelta > 0 ? '+' : '-'}${formatShortRupiah(Math.abs(bDelta))}` : ''}${bDelta !== 0 && pDelta !== 0 ? ', ' : ''}${pDelta !== 0 ? `Poin ${pDelta > 0 ? '+' : ''}${pDelta}` : ''}) · ${note}`
    );
    writePlatform(platform);
    res.json({ user: sanitizeAdminUser(user) });
  });

  // Suspend or activate user account
  app.patch('/api/ops/users/:id/status', requireAdmin, (req, res) => {
    const userId = String(req.params.id || '');
    const { status } = req.body ?? {};
    if (status !== 'active' && status !== 'suspended') {
      res.status(400).json({ error: 'Status akun harus active atau suspended.' });
      return;
    }
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    users[idx].status = status;
    writeUsers(users);
    const platform = readPlatform();
    appendAuditLog(
      platform,
      status === 'suspended' ? 'Blokir Akun Member' : 'Aktifkan Akun Member',
      `${users[idx].name} (${users[idx].phone})`
    );
    writePlatform(platform);
    res.json({ user: sanitizeAdminUser(users[idx]) });
  });

  // Reset member password
  app.patch('/api/ops/users/:id/password', requireAdmin, (req, res) => {
    const userId = String(req.params.id || '');
    const { newPassword } = req.body ?? {};
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 100) {
      res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
      return;
    }
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    users[idx].passwordSalt = salt;
    users[idx].passwordHash = hash;
    writeUsers(users);
    const platform = readPlatform();
    appendAuditLog(platform, 'Reset Sandi Member', `${users[idx].name} (${users[idx].phone})`);
    writePlatform(platform);
    res.json({ success: true });
  });

  // Delete member account
  app.delete('/api/ops/users/:id', requireAdmin, (req, res) => {
    const userId = String(req.params.id || '');
    const users = readUsers();
    const target = users.find((u) => u.id === userId);
    const filtered = users.filter((u) => u.id !== userId);
    if (!target || filtered.length === users.length) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    writeUsers(filtered);
    const platform = readPlatform();
    appendAuditLog(platform, 'Hapus Akun Member', `${target.name} (${target.phone})`);
    writePlatform(platform);
    res.json({ success: true });
  });

  // Update creator monetization metrics & status (Admin Only)
  app.patch('/api/ops/users/:id/monetization', requireAdmin, (req, res) => {
    const userId = String(req.params.id || '');
    const { followersCount, totalViewsCount, active, suspendedByAdmin } = req.body ?? {};
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }

    const platform = readPlatform();
    const user = users[idx];
    const m = ensureUserMonetization(user, platform);

    if (typeof followersCount === 'number' && Number.isFinite(followersCount) && followersCount >= 0) {
      m.followersCount = Math.round(followersCount);
    }
    if (typeof totalViewsCount === 'number' && Number.isFinite(totalViewsCount) && totalViewsCount >= 0) {
      m.totalViewsCount = Math.round(totalViewsCount);
    }
    if (typeof suspendedByAdmin === 'boolean') {
      m.suspendedByAdmin = suspendedByAdmin;
      if (suspendedByAdmin) m.active = false;
    }
    if (typeof active === 'boolean') {
      m.active = active;
      if (active) {
        m.suspendedByAdmin = false;
        if (!m.activatedAt) m.activatedAt = new Date().toISOString();
      } else {
        m.suspendedByAdmin = true;
      }
    }

    user.monetization = m;
    const autoCheck = evaluateAutoMonetization(user, platform);

    users[idx] = user;
    writeUsers(users);
    appendAuditLog(
      platform,
      'Atur Monetisasi Kreator',
      `${user.name} · Follower ${user.monetization.followersCount.toLocaleString('id-ID')} · Views ${user.monetization.totalViewsCount.toLocaleString('id-ID')} · Status: ${user.monetization.active ? 'Aktif' : 'Nonaktif'}${autoCheck.justActivated ? ' (Otomatis)' : ''}`
    );
    writePlatform(platform);
    res.json({
      justActivated: autoCheck.justActivated,
      user: sanitizeAdminUser(user, platform),
    });
  });

  // Record/settle ad revenue for a monetized creator (55% creator / 45% NEXIO) (Admin Only)
  app.post('/api/ops/users/:id/record-ad', requireAdmin, (req, res) => {
    const userId = String(req.params.id || '');
    const { adsCount, grossAmount, source } = req.body ?? {};
    const users = readUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    const parsedAds =
      typeof adsCount === 'number' && Number.isFinite(adsCount) && adsCount >= 1
        ? Math.round(adsCount)
        : 1;
    const parsedGross =
      typeof grossAmount === 'number' && Number.isFinite(grossAmount) && grossAmount > 0
        ? Math.round(grossAmount)
        : undefined;
    const cleanSource =
      typeof source === 'string' && source.trim()
        ? source.trim().slice(0, 60)
        : 'Settlement Iklan Admin';

    const platform = readPlatform();
    const user = users[idx];
    const recorded = recordAdRevenueForUser(user, platform, {
      adsCount: parsedAds,
      source: cleanSource,
      grossAmountOverride: parsedGross,
    });
    if (!recorded.ok || !recorded.log) {
      res.status(400).json({ error: recorded.error || 'Gagal mencatat pendapatan iklan.' });
      return;
    }

    users[idx] = user;
    writeUsers(users);
    appendAuditLog(
      platform,
      'Catat Iklan & Bagi Hasil',
      `${user.name} · ${parsedAds} iklan · Kotor ${formatShortRupiah(recorded.log.grossAmount)} (Kreator ${recorded.log.creatorSharePercent}%: ${formatShortRupiah(recorded.log.creatorAmount)} | NEXIO ${recorded.log.platformSharePercent}%: ${formatShortRupiah(recorded.log.platformAmount)})`
    );
    writePlatform(platform);
    res.status(201).json({
      log: recorded.log,
      user: sanitizeAdminUser(user, platform),
    });
  });

  // Update platform referral, monetization, & e-wallet settings
  app.put('/api/ops/settings', requireAdmin, (req, res) => {
    const body = req.body ?? {};
    const platform = readPlatform();
    const s = platform.settings;

    const assignNonNeg = (key: keyof PlatformSettings, val: unknown, max = 100_000_000) => {
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0 && val <= max) {
        (s[key] as number) = Math.round(val);
      }
    };

    assignNonNeg('welcomeBalance', body.welcomeBalance);
    assignNonNeg('welcomePoints', body.welcomePoints);
    assignNonNeg('referralBonusBalance', body.referralBonusBalance);
    assignNonNeg('referralBonusPoints', body.referralBonusPoints);
    assignNonNeg('dailyBonusBalance', body.dailyBonusBalance);
    assignNonNeg('dailyBonusPoints', body.dailyBonusPoints);

    // Monetization split (always sums to 100%)
    if (typeof body.creatorSharePercent === 'number' && Number.isFinite(body.creatorSharePercent)) {
      const pct = Math.min(99, Math.max(1, Math.round(body.creatorSharePercent)));
      s.creatorSharePercent = pct;
      s.platformSharePercent = 100 - pct;
    }
    assignNonNeg('monetMinFollowers', body.monetMinFollowers, 10_000_000);
    assignNonNeg('monetMinViews', body.monetMinViews, 100_000_000);
    assignNonNeg('adRevenuePerImpression', body.adRevenuePerImpression, 10_000_000);
    if (typeof body.autoMonetizeEnabled === 'boolean') {
      s.autoMonetizeEnabled = body.autoMonetizeEnabled;
    }

    // E-Wallet limits & fees (min top-up Rp 50.000, withdraw Rp 150.000–10.000.000, percentage admin fee)
    if (typeof body.minTopUpAmount === 'number' && Number.isFinite(body.minTopUpAmount)) {
      s.minTopUpAmount = Math.min(50_000_000, Math.max(50_000, Math.round(body.minTopUpAmount)));
    }
    if (typeof body.minWithdrawAmount === 'number' && Number.isFinite(body.minWithdrawAmount)) {
      s.minWithdrawAmount = Math.min(10_000_000, Math.max(150_000, Math.round(body.minWithdrawAmount)));
    }
    if (typeof body.maxWithdrawAmount === 'number' && Number.isFinite(body.maxWithdrawAmount)) {
      s.maxWithdrawAmount = Math.min(10_000_000, Math.max(150_000, Math.round(body.maxWithdrawAmount)));
    }
    if (typeof body.withdrawFeePercent === 'number' && Number.isFinite(body.withdrawFeePercent)) {
      s.withdrawFeePercent = Math.min(25, Math.max(0, Math.round(body.withdrawFeePercent * 10) / 10));
    }
    if (typeof body.coinValueRupiah === 'number' && Number.isFinite(body.coinValueRupiah)) {
      s.coinValueRupiah = Math.min(100_000, Math.max(1, Math.round(body.coinValueRupiah)));
    }
    if (typeof body.exchangeFeePercent === 'number' && Number.isFinite(body.exchangeFeePercent)) {
      s.exchangeFeePercent = Math.min(25, Math.max(0, Math.round(body.exchangeFeePercent * 10) / 10));
    }
    if (typeof body.exchangeSundayOnly === 'boolean') {
      s.exchangeSundayOnly = body.exchangeSundayOnly;
    }
    assignNonNeg('withdrawFeeAmount', body.withdrawFeeAmount, 1_000_000);
    assignNonNeg('minTransferAmount', body.minTransferAmount, 100_000_000);
    if (s.maxWithdrawAmount < s.minWithdrawAmount) {
      s.maxWithdrawAmount = s.minWithdrawAmount;
    }

    if (typeof body.referralEnabled === 'boolean') {
      s.referralEnabled = body.referralEnabled;
    }
    if (typeof body.maintenanceBanner === 'string') {
      s.maintenanceBanner = body.maintenanceBanner.trim().slice(0, 180);
    }
    if (typeof body.walletQrisMerchantName === 'string' && body.walletQrisMerchantName.trim()) {
      s.walletQrisMerchantName = body.walletQrisMerchantName.trim().slice(0, 80);
    }
    if (typeof body.walletQrisInstructions === 'string') {
      s.walletQrisInstructions = body.walletQrisInstructions.trim().slice(0, 300);
    }

    platform.settings = s;

    // Re-evaluate automatic monetization for all eligible users whenever thresholds or auto toggle change
    const users = readUsers();
    let autoActivatedCount = 0;
    for (let i = 0; i < users.length; i++) {
      const resCheck = evaluateAutoMonetization(users[i], platform);
      if (resCheck.justActivated) autoActivatedCount++;
    }
    if (autoActivatedCount > 0) {
      writeUsers(users);
    }

    appendAuditLog(
      platform,
      'Simpan Aturan Platform & Monetisasi',
      `Bagi hasil ${s.creatorSharePercent}%/${s.platformSharePercent}% · Syarat ${s.monetMinFollowers.toLocaleString('id-ID')} follower / ${s.monetMinViews.toLocaleString('id-ID')} views · Tarik ${formatShortRupiah(s.minWithdrawAmount)}–${formatShortRupiah(s.maxWithdrawAmount)} (Potongan ${s.withdrawFeePercent ?? 5}%)${autoActivatedCount > 0 ? ` · ${autoActivatedCount} kreator otomatis aktif` : ''}`
    );
    writePlatform(platform);
    res.json({ settings: platform.settings, autoActivatedCount });
  });

  // Upload Wallet Top-Up QRIS Image (Admin Only, max 5MB)
  app.post('/api/ops/wallet-qris-image', requireAdmin, (req, res) => {
    const { dataUrl, fileName } = req.body ?? {};
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      res.status(400).json({ error: 'Format gambar QRIS tidak valid.' });
      return;
    }
    const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Hanya mendukung gambar PNG, JPG, WEBP, atau GIF.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Ukuran gambar QRIS maksimal 5 MB.' });
      return;
    }
    ensureDataDir();
    const safeName = `qris-wallet-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const dest = path.resolve(UPLOAD_IMAGES_DIR, safeName);
    if (!dest.startsWith(UPLOAD_IMAGES_DIR + path.sep)) {
      res.status(400).json({ error: 'Path penyimpanan tidak valid.' });
      return;
    }
    fs.writeFileSync(dest, buf);

    const platform = readPlatform();
    const imageUrl = `/uploads/images/${safeName}`;
    platform.settings.walletQrisImageUrl = imageUrl;
    appendAuditLog(
      platform,
      'Unggah Gambar QRIS Dompet',
      `Admin memperbarui QRIS Top Up Saldo (${typeof fileName === 'string' && fileName.trim() ? fileName.trim().slice(0, 60) : safeName})`
    );
    writePlatform(platform);
    res.status(201).json({ url: imageUrl, settings: platform.settings });
  });

  // Remove Wallet Top-Up QRIS Image (Admin Only)
  app.delete('/api/ops/wallet-qris-image', requireAdmin, (_req, res) => {
    const platform = readPlatform();
    platform.settings.walletQrisImageUrl = '';
    appendAuditLog(platform, 'Hapus Gambar QRIS Dompet', 'Admin menghapus gambar QRIS Top Up Saldo.');
    writePlatform(platform);
    res.json({ settings: platform.settings });
  });

  // Approve Pending Wallet Top-Up QRIS Request (Admin Only, atomic credit once)
  app.patch('/api/ops/wallet-topups/:id/approve', requireAdmin, (req, res) => {
    const topUpId = req.params.id;
    const { adminNote } = req.body ?? {};
    const platform = readPlatform();
    const list = platform.topUpRequests || [];
    const idx = list.findIndex((t) => t.id === topUpId);
    if (idx === -1) {
      res.status(404).json({ error: 'Permintaan Top Up QRIS tidak ditemukan.' });
      return;
    }
    const item = list[idx];
    if (item.status !== 'pending') {
      res.status(409).json({ error: 'Permintaan Top Up ini sudah diproses sebelumnya.' });
      return;
    }

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === item.userId);
    if (uIdx === -1) {
      res.status(404).json({ error: 'Akun member terkait tidak ditemukan.' });
      return;
    }

    const cleanNote =
      typeof adminNote === 'string' && adminNote.trim()
        ? adminNote.trim().slice(0, 140)
        : 'Pembayaran QRIS terverifikasi Admin';

    users[uIdx].walletBalance = Math.max(0, users[uIdx].walletBalance + item.amount);
    const tIdx = users[uIdx].transactions.findIndex((t) => t.id === item.transactionId);
    if (tIdx !== -1) {
      users[uIdx].transactions[tIdx] = {
        ...users[uIdx].transactions[tIdx],
        subtitle: cleanNote,
        status: 'Masuk',
      };
    } else {
      users[uIdx].transactions.unshift({
        id: `trx-topup-ok-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        title: `Top Up Saldo (QRIS · ${item.topUpCode})`,
        subtitle: cleanNote,
        amount: item.amount,
        type: 'credit',
        category: 'topup',
        method: 'QRIS',
        timestamp: 'Baru saja',
        status: 'Masuk',
      });
      users[uIdx].transactions = users[uIdx].transactions.slice(0, 120);
    }
    writeUsers(users);

    item.status = 'approved';
    item.adminNote = cleanNote;
    item.processedAt = new Date().toISOString();
    list[idx] = item;
    platform.topUpRequests = list;

    appendAuditLog(
      platform,
      'Setujui Top Up QRIS',
      `${item.topUpCode} · ${item.userName} (+${formatShortRupiah(item.amount)})`
    );
    writePlatform(platform);
    res.json({ request: item });
  });

  // Reject Pending Wallet Top-Up QRIS Request (Admin Only, zero balance change)
  app.patch('/api/ops/wallet-topups/:id/reject', requireAdmin, (req, res) => {
    const topUpId = req.params.id;
    const { reason } = req.body ?? {};
    const platform = readPlatform();
    const list = platform.topUpRequests || [];
    const idx = list.findIndex((t) => t.id === topUpId);
    if (idx === -1) {
      res.status(404).json({ error: 'Permintaan Top Up QRIS tidak ditemukan.' });
      return;
    }
    const item = list[idx];
    if (item.status !== 'pending') {
      res.status(409).json({ error: 'Permintaan Top Up ini sudah diproses sebelumnya.' });
      return;
    }

    const cleanReason =
      typeof reason === 'string' && reason.trim()
        ? reason.trim().slice(0, 140)
        : 'Pembayaran QRIS belum diterima atau tidak valid';

    const users = readUsers();
    const uIdx = users.findIndex((u) => u.id === item.userId);
    if (uIdx !== -1) {
      const tIdx = users[uIdx].transactions.findIndex((t) => t.id === item.transactionId);
      if (tIdx !== -1) {
        users[uIdx].transactions[tIdx] = {
          ...users[uIdx].transactions[tIdx],
          subtitle: `Ditolak: ${cleanReason}`,
          status: 'Ditolak',
        };
      }
      writeUsers(users);
    }

    item.status = 'rejected';
    item.adminNote = cleanReason;
    item.processedAt = new Date().toISOString();
    list[idx] = item;
    platform.topUpRequests = list;

    appendAuditLog(
      platform,
      'Tolak Top Up QRIS',
      `${item.topUpCode} · ${item.userName} (${formatShortRupiah(item.amount)}) · ${cleanReason}`
    );
    writePlatform(platform);
    res.json({ request: item });
  });

  // Upload Product Preview Image (Admin Only, max 5MB)
  app.post('/api/ops/upload-image', requireAdmin, (req, res) => {
    const { dataUrl, fileName } = req.body ?? {};
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      res.status(400).json({ error: 'Format gambar tidak valid.' });
      return;
    }
    const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Hanya mendukung gambar PNG, JPG, WEBP, atau GIF.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Ukuran gambar maksimal 5 MB.' });
      return;
    }
    ensureDataDir();
    const safeName = `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const dest = path.resolve(UPLOAD_IMAGES_DIR, safeName);
    if (!dest.startsWith(UPLOAD_IMAGES_DIR + path.sep)) {
      res.status(400).json({ error: 'Path penyimpanan tidak valid.' });
      return;
    }
    fs.writeFileSync(dest, buf);
    res.status(201).json({
      url: `/uploads/images/${safeName}`,
      originalName: typeof fileName === 'string' ? fileName.slice(0, 80) : safeName,
    });
  });

  // Upload Deliverable Web/Digital File (Admin Only, max 10MB)
  app.post('/api/ops/upload-file', requireAdmin, (req, res) => {
    const { dataBase64, fileName } = req.body ?? {};
    if (typeof fileName !== 'string' || !fileName.trim()) {
      res.status(400).json({ error: 'Nama file wajib disertakan.' });
      return;
    }
    if (typeof dataBase64 !== 'string' || !dataBase64.trim()) {
      res.status(400).json({ error: 'Data file kosong.' });
      return;
    }
    const cleanFileName = path.basename(fileName.trim()).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
    const ext = path.extname(cleanFileName).toLowerCase();
    const allowedExts = new Set([
      '.zip',
      '.rar',
      '.7z',
      '.tar',
      '.gz',
      '.html',
      '.htm',
      '.css',
      '.js',
      '.ts',
      '.tsx',
      '.jsx',
      '.json',
      '.txt',
      '.md',
      '.pdf',
      '.svg',
      '.png',
      '.jpg',
      '.jpeg',
      '.webp',
      '.xml',
      '.sql',
      '.csv',
    ]);
    if (!allowedExts.has(ext)) {
      res.status(400).json({
        error: 'Format file belum didukung. Gunakan .zip, .rar, .html, .pdf, .json, .sql, gambar, atau source web.',
      });
      return;
    }

    const base64Clean = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buf = Buffer.from(base64Clean, 'base64');
    if (buf.length === 0 || buf.length > 10 * 1024 * 1024) {
      res.status(400).json({ error: 'Ukuran file web maksimal 10 MB.' });
      return;
    }

    ensureDataDir();
    const fileId = `file-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const diskPath = path.resolve(UPLOAD_FILES_DIR, `${fileId}.bin`);
    if (!diskPath.startsWith(UPLOAD_FILES_DIR + path.sep)) {
      res.status(400).json({ error: 'Path penyimpanan file tidak valid.' });
      return;
    }
    fs.writeFileSync(diskPath, buf);

    const deliverableFile = {
      id: fileId,
      fileName: cleanFileName,
      sizeBytes: buf.length,
      uploadedAt: new Date().toISOString(),
    };
    res.status(201).json({ deliverableFile });
  });

  // Manage Marketplace Products
  app.post('/api/ops/products', requireAdmin, (req, res) => {
    const { title, price, category, seller, description, images, deliverableFile, isFeatured } =
      req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 2) {
      res.status(400).json({ error: 'Nama produk minimal 2 karakter.' });
      return;
    }
    if (typeof price !== 'number' || !Number.isFinite(price) || price < 1000) {
      res.status(400).json({ error: 'Harga produk minimal Rp 1.000.' });
      return;
    }

    const platform = readPlatform();
    const safeImages = sanitizeProductImages(images);
    const safeFile = sanitizeDeliverableInput(deliverableFile);
    const cat = typeof category === 'string' ? (category as ProductItem['category']) : 'produk-digital';

    const newProduct: ProductItem = {
      id: `prod-ops-${Date.now()}`,
      title: title.trim().slice(0, 80),
      category: cat,
      categoryLabel: cat === 'website-hosting' ? 'Website Marketplace' : 'Produk Pilihan Admin',
      price: Math.round(price),
      rating: 5.0,
      reviewsCount: 'Baru',
      seller: typeof seller === 'string' && seller.trim() ? seller.trim().slice(0, 40) : 'NEXIO Official',
      description:
        typeof description === 'string' && description.trim()
          ? description.trim().slice(0, 240)
          : 'Produk digital terverifikasi resmi dari katalog NEXIO.',
      features: safeFile
        ? ['Terverifikasi Resmi', `File Siap Unduh (${safeFile.fileName})`, 'Garansi Layanan']
        : ['Terverifikasi Resmi', 'Pengiriman Instan', 'Garansi Layanan'],
      artwork: cat === 'website-hosting' ? 'toko-modern' : 'saas-kit',
      images: safeImages.length > 0 ? safeImages : undefined,
      deliverableFile: safeFile,
      isFeatured: typeof isFeatured === 'boolean' ? isFeatured : true,
      isWebsiteListing: cat === 'website-hosting',
    };

    platform.products.unshift(newProduct);
    appendAuditLog(
      platform,
      'Tambah Produk Katalog',
      `${newProduct.title} (${formatShortRupiah(newProduct.price)} · ${safeImages.length} foto${safeFile ? ' + File Web' : ''})`
    );
    writePlatform(platform);
    res.status(201).json({ product: newProduct });
  });

  // Update existing Marketplace Product (photos max 6, deliverable file, price, metadata)
  app.patch('/api/ops/products/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const idx = platform.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }

    const existing = platform.products[idx];
    const body = req.body ?? {};
    const updated: ProductItem = { ...existing };

    if (typeof body.title === 'string' && body.title.trim().length >= 2) {
      updated.title = body.title.trim().slice(0, 80);
    }
    if (typeof body.price === 'number' && Number.isFinite(body.price) && body.price >= 1000) {
      updated.price = Math.round(body.price);
    }
    if (typeof body.description === 'string' && body.description.trim()) {
      updated.description = body.description.trim().slice(0, 300);
    }
    if (typeof body.category === 'string') {
      updated.category = body.category as ProductItem['category'];
      updated.isWebsiteListing = updated.category === 'website-hosting';
    }
    if (typeof body.isFeatured === 'boolean') {
      updated.isFeatured = body.isFeatured;
    }
    if (Array.isArray(body.images)) {
      const safeImages = sanitizeProductImages(body.images);
      updated.images = safeImages.length > 0 ? safeImages : undefined;
    }
    if (body.deliverableFile === null) {
      updated.deliverableFile = undefined;
    } else if (body.deliverableFile !== undefined) {
      const safeFile = sanitizeDeliverableInput(body.deliverableFile);
      if (!safeFile) {
        res.status(400).json({ error: 'File web yang dilampirkan tidak valid atau belum diunggah.' });
        return;
      }
      updated.deliverableFile = safeFile;
    }

    platform.products[idx] = updated;
    appendAuditLog(
      platform,
      'Perbarui Produk Katalog',
      `${updated.title} (${updated.images?.length ?? 0} foto${updated.deliverableFile ? ` · File: ${updated.deliverableFile.fileName}` : ''})`
    );
    writePlatform(platform);
    res.json({ product: updated });
  });

  app.delete('/api/ops/products/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const target = platform.products.find((p) => p.id === id);
    const next = platform.products.filter((p) => p.id !== id);
    if (!target || next.length === platform.products.length) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }
    platform.products = next;
    appendAuditLog(platform, 'Hapus Produk Katalog', target.title);
    writePlatform(platform);
    res.json({ success: true });
  });

  // Manage Freelance Jobs
  app.post('/api/ops/jobs', requireAdmin, (req, res) => {
    const { title, client, budgetMin, budgetMax, category, description } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ error: 'Judul proyek minimal 3 karakter.' });
      return;
    }
    const minVal = typeof budgetMin === 'number' && Number.isFinite(budgetMin) ? Math.max(10000, Math.round(budgetMin)) : 250000;
    const maxVal = typeof budgetMax === 'number' && Number.isFinite(budgetMax) ? Math.max(minVal, Math.round(budgetMax)) : minVal;

    const platform = readPlatform();
    const newJob: FreelanceJob = {
      id: `job-ops-${Date.now()}`,
      title: title.trim().slice(0, 80),
      client: typeof client === 'string' && client.trim() ? client.trim().slice(0, 50) : 'NEXIO Partner',
      budgetMin: minVal,
      budgetMax: maxVal,
      budgetLabel: formatShortRupiah(maxVal),
      deadlineLabel: '5 hari lagi',
      locationLabel: 'Remote',
      postedAgo: 'Baru saja',
      category: (typeof category === 'string' ? category : 'Web Developer') as FreelanceJob['category'],
      description:
        typeof description === 'string' && description.trim()
          ? description.trim().slice(0, 240)
          : 'Proyek terkurasi langsung oleh tim NEXIO Kerja.',
      skills: ['Terverifikasi', 'Pembayaran Aman'],
      iconType: 'web',
      applicantsCount: 0,
    };

    platform.jobs.unshift(newJob);
    appendAuditLog(platform, 'Terbitkan Lowongan Kerja', `${newJob.title} (${newJob.budgetLabel})`);
    writePlatform(platform);
    res.status(201).json({ job: newJob });
  });

  app.delete('/api/ops/jobs/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const target = platform.jobs.find((j) => j.id === id);
    const next = platform.jobs.filter((j) => j.id !== id);
    if (!target || next.length === platform.jobs.length) {
      res.status(404).json({ error: 'Lowongan tidak ditemukan.' });
      return;
    }
    platform.jobs = next;
    appendAuditLog(platform, 'Hapus Lowongan Kerja', target.title);
    writePlatform(platform);
    res.json({ success: true });
  });

  // Moderate Shorts
  app.delete('/api/ops/shorts/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const target = platform.shorts.find((s) => s.id === id);
    const next = platform.shorts.filter((s) => s.id !== id);
    if (!target || next.length === platform.shorts.length) {
      res.status(404).json({ error: 'Video Shorts tidak ditemukan.' });
      return;
    }
    platform.shorts = next;
    appendAuditLog(platform, 'Hapus Video Shorts', `${target.handle} · ${target.caption.slice(0, 40)}`);
    writePlatform(platform);
    res.json({ success: true });
  });

  // Broadcast Announcements to all users
  app.post('/api/ops/broadcasts', requireAdmin, (req, res) => {
    const { title, body } = req.body ?? {};
    if (typeof title !== 'string' || title.trim().length < 2) {
      res.status(400).json({ error: 'Judul pengumuman minimal 2 karakter.' });
      return;
    }
    if (typeof body !== 'string' || body.trim().length < 4) {
      res.status(400).json({ error: 'Isi pengumuman minimal 4 karakter.' });
      return;
    }
    const platform = readPlatform();
    const item: AdminBroadcast = {
      id: `bc-${Date.now()}`,
      title: title.trim().slice(0, 70),
      body: body.trim().slice(0, 220),
      createdAt: new Date().toISOString(),
    };
    platform.broadcasts.unshift(item);
    platform.broadcasts = platform.broadcasts.slice(0, 20);
    appendAuditLog(platform, 'Kirim Pengumuman', item.title);
    writePlatform(platform);
    res.status(201).json({ broadcast: item });
  });

  app.delete('/api/ops/broadcasts/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const platform = readPlatform();
    const target = platform.broadcasts.find((b) => b.id === id);
    platform.broadcasts = platform.broadcasts.filter((b) => b.id !== id);
    if (target) {
      appendAuditLog(platform, 'Hapus Pengumuman', target.title);
    }
    writePlatform(platform);
    res.json({ success: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXIO server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NEXIO server:', err);
  process.exit(1);
});
