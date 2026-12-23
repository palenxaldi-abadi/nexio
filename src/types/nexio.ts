export type NavTab = 'home' | 'shorts' | 'kerja' | 'reward' | 'dompet';

export type CategoryId =
  | 'all'
  | 'website-hosting'
  | 'pulsa-data'
  | 'topup-game'
  | 'jasa-desain'
  | 'produk-digital'
  | 'freelance'
  | 'lowongan-kerja'
  | 'lainnya';

export type ArtworkVariant =
  | 'laptop-rtx'
  | 'server-ssd'
  | 'portfolio-web'
  | 'toko-modern'
  | 'saas-kit'
  | 'pulsa-paket'
  | 'game-diamond'
  | 'desain-brand'
  | 'ebook-bisnis'
  | 'cat-cute'
  | 'nature-id'
  | 'anime-art'
  | 'coding-tips';

export interface ProductDeliverableFile {
  id: string;
  fileName: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface ProductItem {
  id: string;
  title: string;
  category: CategoryId;
  categoryLabel: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  rating: number;
  reviewsCount: string;
  seller: string;
  description: string;
  features: string[];
  artwork: ArtworkVariant;
  images?: string[];
  deliverableFile?: ProductDeliverableFile;
  isFeatured?: boolean;
  isWebsiteListing?: boolean;
}

export type TelecomOperator =
  | 'Semua'
  | 'Telkomsel'
  | 'Indosat'
  | 'XL'
  | 'Axis'
  | 'Tri'
  | 'Smartfren';

export type TelecomPackageType = 'pulsa' | 'data';

export type DataQuotaRange = 'lt1' | '1to5' | '6to10' | 'gt10';

export interface TelecomPackage {
  id: string;
  type: TelecomPackageType;
  operator: TelecomOperator;
  label: string; // e.g. "10 GB", "1,5 GB", "2rb", "10rb"
  subtitle: string; // e.g. "Data Flash 10GB / 30Hari" or "Pulsa Reguler Telkomsel"
  validityLabel: string; // e.g. "30 Hari", "7 Hari", "1 Hari"
  tag?: string; // e.g. "Kuota Utama", "Promo", "Terlaris"
  quotaGb?: number; // numeric GB value for Data range filtering
  price: number;
  originalPrice?: number;
  description?: string;
  benefits?: string[];
  active: boolean;
  sortOrder?: number;
}

export interface FollowerPackage {
  id: string;
  label: string; // e.g. "5.000 Pengikut"
  followersCount: number; // Strictly adds to followersCount only (NOT viewers)
  price: number;
  originalPrice?: number;
  tag?: string; // e.g. "Populer", "Hemat"
  description?: string;
  active: boolean;
  sortOrder?: number;
}

export interface FollowerPurchaseLog {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  packageId: string;
  packageLabel: string;
  followersAdded: number;
  amount: number;
  method: string;
  createdAt: string;
}

export interface GameCatalogItem {
  id: string;
  name: string;
  publisher: string;
  currencyLabel: string; // e.g. "Diamond", "UC", "Genesis Crystal", "VP"
  idLabel: string; // e.g. "User ID", "Player ID", "Riot ID"
  idPlaceholder: string; // e.g. "123456789"
  requiresZone: boolean;
  zoneLabel?: string; // e.g. "Zone ID", "Server"
  zonePlaceholder?: string; // e.g. "2145"
  accent: 'indigo' | 'amber' | 'sky' | 'emerald' | 'rose' | 'violet';
  active: boolean;
  sortOrder?: number;
}

export interface GameTopUpPackage {
  id: string;
  gameId: string;
  label: string; // e.g. "86 Diamond"
  bonusLabel?: string; // e.g. "+8 Bonus"
  tag?: string; // e.g. "Terlaris", "Hemat"
  price: number;
  originalPrice?: number;
  active: boolean;
  sortOrder?: number;
}

export type GameTopUpOrderStatus =
  | 'awaiting_payment_confirmation' // QRIS/manual menunggu konfirmasi admin
  | 'payment_verified' // Pembayaran berhasil diverifikasi
  | 'processing' // Pesanan diproses oleh penyedia top up
  | 'delivered' // Diamond atau item masuk ke akun pelanggan
  | 'rejected'; // Pembayaran/pesanan ditolak (refund jika Saldo)

export interface GameTopUpOrder {
  id: string;
  orderCode: string; // e.g. "NXG-842910"
  userId: string | null;
  userName: string;
  userPhone: string;
  gameId: string;
  gameName: string;
  currencyLabel: string;
  playerId: string;
  zoneId?: string;
  packageId: string;
  packageLabel: string;
  bonusLabel?: string;
  amount: number;
  paymentMethod: 'saldo' | 'qris';
  paymentLabel: string;
  paymentRef: string; // kode referensi QRIS / catatan transfer pelanggan
  status: GameTopUpOrderStatus;
  adminNote?: string;
  providerRef?: string;
  refunded?: boolean;
  transactionId?: string;
  createdAt: string;
  paymentVerifiedAt?: string;
  processingAt?: string;
  deliveredAt?: string;
  rejectedAt?: string;
}

export interface GameTopUpSettings {
  requireAdminConfirmQris: boolean;
  requireAdminConfirmSaldo: boolean;
  autoProcessOnConfirm: boolean;
  qrisMerchantName: string;
  qrisAccountInfo: string;
  qrisInstructions: string;
  providerName: string;
}

export interface ShortComment {
  id: string;
  author: string;
  text: string;
  timeAgo: string;
}

export interface ShortItem {
  id: string;
  authorId?: string;
  handle: string;
  creatorName: string;
  creatorAvatarUrl?: string;
  verified?: boolean;
  caption: string;
  soundTitle: string;
  hashtags: string[];
  viewsLabel: string;
  viewsCount?: number;
  likes: number;
  bookmarks: number;
  comments: ShortComment[];
  shares: number;
  artwork: 'cat-cute' | 'nature-id' | 'anime-art' | 'coding-tips';
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  dateLabel: string;
  durationSec?: number;
  isTrending?: boolean;
}

export type KerjaCategory =
  | 'Semua'
  | 'Web Developer'
  | 'Desain Grafis'
  | 'Penulis Konten'
  | 'Editor Video'
  | 'Digital Marketing'
  | 'Admin Online'
  | 'Lainnya';

export interface JobChatMessage {
  id: string;
  senderUserId: string;
  senderName: string;
  senderRole: 'bos' | 'pegawai' | 'system';
  text: string;
  createdAt: string;
}

export interface JobApplication {
  id: string;
  jobId: string;
  applicantUserId: string;
  applicantName: string;
  applicantPhone: string;
  coverMessage: string;
  status: 'pending' | 'accepted' | 'rejected' | 'paid';
  bosNote?: string;
  agreedSalary: number;
  paidAmount?: number;
  paidAt?: string;
  createdAt: string;
  updatedAt?: string;
  messages: JobChatMessage[];
}

export interface FreelanceJob {
  id: string;
  title: string;
  client: string;
  budgetMin: number;
  budgetMax: number;
  budgetLabel: string;
  salaryAmount?: number;
  postingFeePaid?: number;
  ownerUserId?: string;
  ownerName?: string;
  ownerPhone?: string;
  deadlineLabel: string;
  locationLabel: string;
  postedAgo: string;
  createdAt?: string;
  category: KerjaCategory;
  description: string;
  skills: string[];
  iconType: 'web' | 'design' | 'video' | 'mobile';
  applicantsCount: number;
  applications?: JobApplication[];
}

export interface WalletTransaction {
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

export interface RewardHistoryItem {
  id: string;
  title: string;
  timestamp: string;
  displayDelta: string;
  isPositive: boolean;
  kind: 'shorts' | 'voucher' | 'mission';
}

export interface RewardVoucher {
  id: string;
  title: string;
  description: string;
  costPoints: number;
  discountPercent?: number;
  cashbackAmount?: number;
  code: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeAgo: string;
  read: boolean;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
}

export interface PurchasedOrderItem {
  productId: string;
  title: string;
  fileName?: string;
  downloadToken?: string;
}

export interface OrderDeliveredFile {
  id: string;
  fileName: string;
  label?: string;
  note?: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface OrderHostingInfo {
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

export interface OrderRecord {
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
  items?: PurchasedOrderItem[];
  deliveredFiles?: OrderDeliveredFile[];
  hostingInfo?: OrderHostingInfo;
  requestedDomain?: string;
  customerNote?: string;
  adminMessage?: string;
  refunded?: boolean;
  hasUnreadDelivery?: boolean;
}

export interface AdminCustomerOrder extends OrderRecord {
  userId: string;
  userName: string;
  userPhone: string;
}

export interface SavedDestination {
  id: string;
  provider: string;
  accountNumber: string;
  holderName: string;
}

export interface UserPreferences {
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

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  amount: number;
  feePercent?: number;
  feeAmount?: number;
  netAmount?: number;
  totalDeducted?: number;
  destination: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  transactionId?: string;
  createdAt: string;
  processedAt?: string;
}

export interface WalletTopUpRequest {
  id: string;
  topUpCode: string;
  userId: string;
  userName: string;
  userPhone: string;
  amount: number;
  method: 'QRIS';
  paymentNote?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  transactionId?: string;
  createdAt: string;
  processedAt?: string;
}

export interface MonetizationState {
  eligible: boolean;
  active: boolean;
  suspendedByAdmin?: boolean;
  followersCount: number;
  totalViewsCount: number;
  activatedAt?: string;
  adsAfterMonetization: number;
  grossRevenueAfterMonetization: number;
  creatorEarningsTotal: number;
  platformRevenueTotal: number;
}

export interface AdRevenueLog {
  id: string;
  creatorUserId: string;
  creatorName: string;
  shortId?: string;
  adsCount: number;
  grossAmount: number;
  creatorSharePercent: number;
  platformSharePercent: number;
  creatorAmount: number;
  platformAmount: number;
  source: string;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface DailyMissionState {
  dateKey: string;
  webBought: number;
  shortsUploaded: number;
  webPromoted: number;
  claimedBuyWeb: boolean;
  claimedUploadShorts: boolean;
  claimedPromoteWeb: boolean;
}

export interface ExchangeScheduleInfo {
  isSunday: boolean;
  dateKey: string;
  weekKey: string;
  nextSundayLabel: string;
  coinValueRupiah: number;
  exchangeFeePercent: number;
  exchangeSundayOnly: boolean;
}

export interface AuthUser {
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
  referralCode: string;
  referredBy: string | null;
  referralCount: number;
  walletBalance: number;
  rewardPoints: number;
  coins?: number;
  lastExchangeWeekKey?: string;
  dailyMissionState?: DailyMissionState;
  streakDays: number;
  claimedDaily: boolean;
  transactions: WalletTransaction[];
  rewardHistory: RewardHistoryItem[];
  likedShortIds: string[];
  bookmarkedShortIds: string[];
  followedHandles: string[];
  appliedJobIds: string[];
  completedJobIds?: string[];
  redeemedVoucherIds: string[];
  completedMissionIds?: string[];
  claimedAchievementIds?: string[];
  wishlistProductIds?: string[];
  orders?: OrderRecord[];
  savedDestinations?: SavedDestination[];
  withdrawals?: WithdrawalRequest[];
  topUpRequests?: WalletTopUpRequest[];
  walletPinSet?: boolean;
  walletPinEnabled?: boolean;
  preferences?: UserPreferences;
  monetization?: MonetizationState;
}


export interface PlatformSettings {
  welcomeBalance: number;
  welcomePoints: number;
  referralBonusBalance: number;
  referralBonusPoints: number;
  dailyBonusBalance: number;
  dailyBonusPoints: number;
  referralEnabled: boolean;
  maintenanceBanner: string;
  // Monetization (default 55% creator / 45% NEXIO)
  creatorSharePercent: number;
  platformSharePercent: number;
  monetMinFollowers: number;
  monetMinViews: number;
  adRevenuePerImpression: number;
  autoMonetizeEnabled: boolean;
  // E-Wallet limits & fee
  minTopUpAmount?: number;
  minWithdrawAmount: number;
  maxWithdrawAmount: number;
  withdrawFeeAmount: number;
  withdrawFeePercent?: number;
  minTransferAmount: number;
  // Coin & Sunday exchange rules
  coinValueRupiah?: number;
  exchangeFeePercent?: number;
  exchangeSundayOnly?: boolean;
  // Admin-provided QRIS for Wallet Top Up
  walletQrisImageUrl?: string;
  walletQrisMerchantName?: string;
  walletQrisInstructions?: string;
}

export interface AdminBroadcast {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  phone: string;
  bio?: string;
  status: 'active' | 'suspended';
  referralCode: string;
  referredBy: string | null;
  referralCount: number;
  walletBalance: number;
  rewardPoints: number;
  transactionsCount: number;
  ordersCount?: number;
  savedDestinations?: SavedDestination[];
  recentTransactions?: WalletTransaction[];
  monetization?: MonetizationState;
  createdAt: string;
}

export interface PublicSecurityStatus {
  globalFreeze: boolean;
  usersLocked: boolean;
  transactionsFrozen: boolean;
  lockReason: string;
  lockedAt?: string;
}

export interface SecurityState extends PublicSecurityStatus {
  primaryAdminLocked: boolean;
  lockedBy?: string;
  adminTokenVersion: number;
  userTokenVersion: number;
}
