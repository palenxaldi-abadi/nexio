import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Copy, LogOut, Phone, Settings, ShieldAlert, User, Users, X } from 'lucide-react';
import {
  DEFAULT_GAME_TOPUP_SETTINGS,
  INITIAL_FOLLOWER_PACKAGES,
  INITIAL_GAME_CATALOG,
  INITIAL_GAME_TOPUP_PACKAGES,
  INITIAL_JOBS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRODUCTS,
  INITIAL_REWARD_HISTORY,
  INITIAL_SHORTS,
  INITIAL_TELECOM_PACKAGES,
  INITIAL_TRANSACTIONS,
  formatRupiah,
} from './data/mockCatalog';
import {
  AdminBroadcast,
  AuthUser,
  CartItem,
  CategoryId,
  ExchangeScheduleInfo,
  FollowerPackage,
  FreelanceJob,
  GameCatalogItem,
  GameTopUpOrder,
  GameTopUpPackage,
  GameTopUpSettings,
  NavTab,
  NotificationItem,
  OrderRecord,
  PlatformSettings,
  ProductItem,
  PublicSecurityStatus,
  RewardHistoryItem,
  RewardVoucher,
  SavedDestination,
  ShortItem,
  TelecomPackage,
  TelecomPackageType,
  UserPreferences,
  WalletTransaction,
  WithdrawalRequest,
} from './types/nexio';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { ShortsView } from './components/ShortsView';
import { KerjaView } from './components/KerjaView';
import { RewardView } from './components/RewardView';
import { DompetView } from './components/DompetView';
import { AuthModal } from './components/AuthModal';
import { AdminConsole } from './components/AdminConsole';
import { EmergencyAdminPanel } from './components/EmergencyAdminPanel';
import { SettingsModal, SettingsTab } from './components/SettingsModal';
import { PulsaDataModal } from './components/PulsaDataModal';
import { BuyFollowersModal } from './components/BuyFollowersModal';
import { GameTopUpModal } from './components/GameTopUpModal';
import {
  CartDrawer,
  CheckoutSuccessModal,
  ProductDetailModal,
  PromoAdModal,
  SellWebsiteModal,
} from './components/Modals';

const DEFAULT_PREFERENCES: UserPreferences = {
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

const DEFAULT_DESTINATIONS: SavedDestination[] = [
  { id: 'dest-1', provider: 'DANA', accountNumber: '0812-xxxx-8890', holderName: 'Member NEXIO' },
  { id: 'dest-2', provider: 'Bank BCA', accountNumber: '5210-xxxx-441', holderName: 'Member NEXIO' },
];

function readLocal<T>(key: string, defaultValue: T): T {
  try {
    const saved = window.localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function writeLocal<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function usePersistentState<T>(
  key: string,
  defaultValue: T,
  enabled = true
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => readLocal(key, defaultValue));

  useEffect(() => {
    if (!enabled) return;
    writeLocal(key, state);
  }, [key, state, enabled]);

  return [state, setState];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [flashSaleOnly, setFlashSaleOnly] = useState(false);

  // Session auth token kept strictly in React memory (never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [adminOpen, setAdminOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.hash === '#ops-panel' ||
      window.location.pathname === '/nexio-studio-ops'
    );
  });
  const [emergencyAdminOpen, setEmergencyAdminOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash === '#emergency-panel';
  });
  const [securityStatus, setSecurityStatus] = useState<PublicSecurityStatus>({
    globalFreeze: false,
    usersLocked: false,
    transactionsFrozen: false,
    lockReason: '',
  });
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>({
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
  });
  const [exchangeSchedule, setExchangeSchedule] = useState<ExchangeScheduleInfo | null>(null);
  const skipNextSyncRef = useRef(false);
  const trackedAdShortsRef = useRef<Set<string>>(new Set());
  const logoTapTimestampsRef = useRef<number[]>([]);

  const isGuest = authToken === null;

  const [walletBalance, setWalletBalance] = usePersistentState<number>(
    'nexio_balance_v2',
    482750,
    isGuest
  );
  const [transactions, setTransactions] = usePersistentState<WalletTransaction[]>(
    'nexio_trx_v2',
    INITIAL_TRANSACTIONS,
    isGuest
  );
  const [products, setProducts] = usePersistentState<ProductItem[]>(
    'nexio_products_v2',
    INITIAL_PRODUCTS
  );
  const [telecomPackages, setTelecomPackages] = usePersistentState<TelecomPackage[]>(
    'nexio_telecom_packages_v2',
    INITIAL_TELECOM_PACKAGES
  );
  const [wishlistProductIds, setWishlistProductIds] = usePersistentState<string[]>(
    'nexio_wishlist_v2',
    [],
    isGuest
  );
  const [orders, setOrders] = usePersistentState<OrderRecord[]>(
    'nexio_orders_v2',
    [],
    isGuest
  );
  const [shorts, setShorts] = usePersistentState<ShortItem[]>('nexio_shorts_v2', INITIAL_SHORTS);
  const [likedShortIds, setLikedShortIds] = usePersistentState<string[]>(
    'nexio_liked_shorts_v2',
    [],
    isGuest
  );
  const [bookmarkedShortIds, setBookmarkedShortIds] = usePersistentState<string[]>(
    'nexio_bookmarked_shorts_v2',
    [],
    isGuest
  );
  const [followedHandles, setFollowedHandles] = usePersistentState<string[]>(
    'nexio_followed_v2',
    [],
    isGuest
  );
  const [jobs, setJobs] = usePersistentState<FreelanceJob[]>('nexio_jobs_v2', INITIAL_JOBS);
  const [appliedJobIds, setAppliedJobIds] = usePersistentState<string[]>(
    'nexio_applied_jobs_v2',
    [],
    isGuest
  );
  const [completedJobIds, setCompletedJobIds] = usePersistentState<string[]>(
    'nexio_completed_jobs_v2',
    [],
    isGuest
  );
  const [rewardPoints, setRewardPoints] = usePersistentState<number>(
    'nexio_points_v2',
    12500,
    isGuest
  );
  const [streakDays, setStreakDays] = usePersistentState<number>('nexio_streak_v2', 3, isGuest);
  const [claimedDaily, setClaimedDaily] = usePersistentState<boolean>(
    'nexio_daily_v2',
    false,
    isGuest
  );
  const [redeemedVoucherIds, setRedeemedVoucherIds] = usePersistentState<string[]>(
    'nexio_vouchers_v2',
    [],
    isGuest
  );
  const [completedMissionIds, setCompletedMissionIds] = usePersistentState<string[]>(
    'nexio_completed_missions_v2',
    [],
    isGuest
  );
  const [claimedAchievementIds, setClaimedAchievementIds] = usePersistentState<string[]>(
    'nexio_claimed_achievements_v2',
    [],
    isGuest
  );
  const [rewardHistory, setRewardHistory] = usePersistentState<RewardHistoryItem[]>(
    'nexio_reward_history_v2',
    INITIAL_REWARD_HISTORY,
    isGuest
  );
  const [savedDestinations, setSavedDestinations] = usePersistentState<SavedDestination[]>(
    'nexio_destinations_v2',
    DEFAULT_DESTINATIONS,
    isGuest
  );
  const [preferences, setPreferences] = usePersistentState<UserPreferences>(
    'nexio_prefs_v2',
    DEFAULT_PREFERENCES,
    isGuest
  );
  const [guestPin, setGuestPin] = usePersistentState<string>('nexio_guest_pin_v2', '', isGuest);
  const [walletPinEnabled, setWalletPinEnabled] = usePersistentState<boolean>(
    'nexio_pin_enabled_v2',
    false,
    isGuest
  );
  const [notifications, setNotifications] = usePersistentState<NotificationItem[]>(
    'nexio_notifs_v2',
    INITIAL_NOTIFICATIONS
  );
  const [guestWithdrawals, setGuestWithdrawals] = usePersistentState<WithdrawalRequest[]>(
    'nexio_guest_withdrawals_v2',
    [],
    isGuest
  );
  const [cart, setCart] = usePersistentState<CartItem[]>('nexio_cart_v2', []);

  // UI overlays
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [sellWebsiteOpen, setSellWebsiteOpen] = useState(false);
  const [promoAdOpen, setPromoAdOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('profil');
  const [pulsaDataOpen, setPulsaDataOpen] = useState(false);
  const [pulsaDataTab, setPulsaDataTab] = useState<TelecomPackageType>('data');
  const [followerPackages, setFollowerPackages] = usePersistentState<FollowerPackage[]>(
    'nexio_follower_packages_v1',
    INITIAL_FOLLOWER_PACKAGES
  );
  const [buyFollowersOpen, setBuyFollowersOpen] = useState(false);
  const [games, setGames] = usePersistentState<GameCatalogItem[]>(
    'nexio_games_v1',
    INITIAL_GAME_CATALOG
  );
  const [gameTopUpPackages, setGameTopUpPackages] = usePersistentState<GameTopUpPackage[]>(
    'nexio_game_packages_v1',
    INITIAL_GAME_TOPUP_PACKAGES
  );
  const [gameTopUpSettings, setGameTopUpSettings] = usePersistentState<GameTopUpSettings>(
    'nexio_game_settings_v1',
    DEFAULT_GAME_TOPUP_SETTINGS
  );
  const [gameTopUpOpen, setGameTopUpOpen] = useState(false);
  const [activeShortId, setActiveShortId] = useState<string>(INITIAL_SHORTS[0].id);
  const [selectedJob, setSelectedJob] = useState<FreelanceJob | null>(null);
  const [completedOrderModal, setCompletedOrderModal] = useState<OrderRecord | null>(null);
  const [walletMode, setWalletMode] = useState<'topup' | 'withdraw' | 'history' | 'transfer'>(
    'history'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const openSettings = useCallback((initialTab: SettingsTab = 'profil') => {
    setSettingsTab(initialTab);
    setProfileOpen(false);
    setSettingsOpen(true);
  }, []);

  const syncPlatformBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) setPlatformSettings(data.settings);
      if (data.securityStatus) setSecurityStatus(data.securityStatus);
      if (data.exchangeSchedule) setExchangeSchedule(data.exchangeSchedule);
      if (Array.isArray(data.products)) setProducts(data.products);
      if (Array.isArray(data.telecomPackages)) setTelecomPackages(data.telecomPackages);
      if (Array.isArray(data.followerPackages)) setFollowerPackages(data.followerPackages);
      if (Array.isArray(data.games)) setGames(data.games);
      if (Array.isArray(data.gameTopUpPackages)) setGameTopUpPackages(data.gameTopUpPackages);
      if (data.gameTopUpSettings) setGameTopUpSettings(data.gameTopUpSettings);
      if (Array.isArray(data.jobs)) setJobs(data.jobs);
      if (Array.isArray(data.shorts)) setShorts(data.shorts);
      if (Array.isArray(data.broadcasts) && data.broadcasts.length > 0) {
        const incoming: NotificationItem[] = (data.broadcasts as AdminBroadcast[]).map((b) => ({
          id: b.id,
          title: b.title,
          body: b.body,
          timeAgo: 'Pengumuman',
          read: false,
        }));
        setNotifications((prev) => {
          const existingIds = new Set(prev.map((n) => n.id));
          const fresh = incoming.filter((n) => !existingIds.has(n.id));
          return fresh.length > 0 ? [...fresh, ...prev] : prev;
        });
      }
    } catch {
      // Keep local defaults if network hiccups
    }
  }, [
    setFollowerPackages,
    setGameTopUpPackages,
    setGameTopUpSettings,
    setGames,
    setJobs,
    setNotifications,
    setProducts,
    setShorts,
    setTelecomPackages,
  ]);

  useEffect(() => {
    syncPlatformBootstrap();
  }, [syncPlatformBootstrap]);

  useEffect(() => {
    const onHashChange = () => {
      if (
        window.location.hash === '#ops-panel' ||
        window.location.pathname === '/nexio-studio-ops'
      ) {
        setAdminOpen(true);
      } else if (window.location.hash === '#emergency-panel') {
        setEmergencyAdminOpen(true);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setAdminOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setEmergencyAdminOpen(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleSecretTapLogo = useCallback(() => {
    const now = Date.now();
    const recent = logoTapTimestampsRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    logoTapTimestampsRef.current = recent;
    if (recent.length >= 5) {
      logoTapTimestampsRef.current = [];
      setAdminOpen(true);
    }
  }, []);

  const hydrateFromUser = useCallback(
    (user: AuthUser) => {
      skipNextSyncRef.current = true;
      setCurrentUser(user);
      setWalletBalance(user.walletBalance);
      setTransactions(user.transactions);
      setRewardPoints(user.rewardPoints);
      setStreakDays(user.streakDays);
      setClaimedDaily(user.claimedDaily);
      setRewardHistory(user.rewardHistory);
      setLikedShortIds(user.likedShortIds);
      setBookmarkedShortIds(user.bookmarkedShortIds);
      setFollowedHandles(user.followedHandles);
      setAppliedJobIds(user.appliedJobIds);
      setCompletedJobIds(user.completedJobIds ?? []);
      setRedeemedVoucherIds(user.redeemedVoucherIds);
      setCompletedMissionIds(user.completedMissionIds ?? []);
      setClaimedAchievementIds(user.claimedAchievementIds ?? []);
      setWishlistProductIds(user.wishlistProductIds ?? []);
      setOrders(user.orders ?? []);
      setSavedDestinations(user.savedDestinations ?? DEFAULT_DESTINATIONS);
      setPreferences(user.preferences ?? DEFAULT_PREFERENCES);
      setWalletPinEnabled(Boolean(user.walletPinEnabled));
    },
    [
      setWalletBalance,
      setTransactions,
      setRewardPoints,
      setStreakDays,
      setClaimedDaily,
      setRewardHistory,
      setLikedShortIds,
      setBookmarkedShortIds,
      setFollowedHandles,
      setAppliedJobIds,
      setCompletedJobIds,
      setRedeemedVoucherIds,
      setCompletedMissionIds,
      setClaimedAchievementIds,
      setWishlistProductIds,
      setOrders,
      setSavedDestinations,
      setPreferences,
      setWalletPinEnabled,
    ]
  );

  const handleOpenAuth = useCallback((mode: 'login' | 'register') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const handleAuthSuccess = useCallback(
    (token: string, user: AuthUser, isNewRegistration: boolean) => {
      setAuthToken(token);
      hydrateFromUser(user);
      if (isNewRegistration) {
        const refBonusMsg = user.referredBy ? ' (+Bonus Referal Rp 10.000!)' : '';
        showToast(
          `Selamat datang, ${user.name.split(' ')[0]}! Kode referalmu: ${user.referralCode}${refBonusMsg}`
        );
      } else {
        showToast(`Berhasil masuk sebagai ${user.name} (${user.phone}).`);
      }
    },
    [hydrateFromUser, showToast]
  );

  const handleLogout = useCallback(() => {
    skipNextSyncRef.current = true;
    setAuthToken(null);
    setCurrentUser(null);
    setWalletBalance(readLocal('nexio_balance_v2', 482750));
    setTransactions(readLocal('nexio_trx_v2', INITIAL_TRANSACTIONS));
    setRewardPoints(readLocal('nexio_points_v2', 12500));
    setStreakDays(readLocal('nexio_streak_v2', 3));
    setClaimedDaily(readLocal('nexio_daily_v2', false));
    setRewardHistory(readLocal('nexio_reward_history_v2', INITIAL_REWARD_HISTORY));
    setLikedShortIds(readLocal('nexio_liked_shorts_v2', []));
    setBookmarkedShortIds(readLocal('nexio_bookmarked_shorts_v2', []));
    setFollowedHandles(readLocal('nexio_followed_v2', []));
    setAppliedJobIds(readLocal('nexio_applied_jobs_v2', []));
    setCompletedJobIds(readLocal('nexio_completed_jobs_v2', []));
    setRedeemedVoucherIds(readLocal('nexio_vouchers_v2', []));
    setCompletedMissionIds(readLocal('nexio_completed_missions_v2', []));
    setClaimedAchievementIds(readLocal('nexio_claimed_achievements_v2', []));
    setWishlistProductIds(readLocal('nexio_wishlist_v2', []));
    setOrders(readLocal('nexio_orders_v2', []));
    setSavedDestinations(readLocal('nexio_destinations_v2', DEFAULT_DESTINATIONS));
    setPreferences(readLocal('nexio_prefs_v2', DEFAULT_PREFERENCES));
    setWalletPinEnabled(readLocal('nexio_pin_enabled_v2', false));
    setProfileOpen(false);
    setSettingsOpen(false);
    showToast('Kamu telah keluar dari akun.');
  }, [
    setWalletBalance,
    setTransactions,
    setRewardPoints,
    setStreakDays,
    setClaimedDaily,
    setRewardHistory,
    setLikedShortIds,
    setBookmarkedShortIds,
    setFollowedHandles,
    setAppliedJobIds,
    setCompletedJobIds,
    setRedeemedVoucherIds,
    setCompletedMissionIds,
    setClaimedAchievementIds,
    setWishlistProductIds,
    setOrders,
    setSavedDestinations,
    setPreferences,
    setWalletPinEnabled,
    showToast,
  ]);

  const handleCopyReferral = useCallback(
    (code: string) => {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      showToast(`Kode referal ${code} disalin! Bagikan ke teman saat daftar.`);
    },
    [showToast]
  );

  const refreshCurrentUser = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.user) {
        hydrateFromUser(data.user);
      }
    } catch {
      // Ignore network hiccup
    }
  }, [authToken, hydrateFromUser]);

  // Sync account state back to server when authenticated
  useEffect(() => {
    if (!authToken) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/account/state', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            walletBalance,
            rewardPoints,
            streakDays,
            claimedDaily,
            transactions,
            rewardHistory,
            likedShortIds,
            bookmarkedShortIds,
            followedHandles,
            appliedJobIds,
            completedJobIds,
            redeemedVoucherIds,
            completedMissionIds,
            claimedAchievementIds,
            wishlistProductIds,
            orders,
            savedDestinations,
            walletPinEnabled,
            preferences,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setCurrentUser(data.user);
          }
        }
      } catch {
        // Ignore network hiccup
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    authToken,
    walletBalance,
    rewardPoints,
    streakDays,
    claimedDaily,
    transactions,
    rewardHistory,
    likedShortIds,
    bookmarkedShortIds,
    followedHandles,
    appliedJobIds,
    completedJobIds,
    redeemedVoucherIds,
    completedMissionIds,
    claimedAchievementIds,
    wishlistProductIds,
    orders,
    savedDestinations,
    walletPinEnabled,
    preferences,
  ]);

  const addTransaction = (
    trx: Omit<WalletTransaction, 'id' | 'timestamp' | 'status'>
  ) => {
    const newTrx: WalletTransaction = {
      ...trx,
      id: `trx-${Date.now()}`,
      timestamp: 'Baru saja',
      status: trx.type === 'credit' ? 'Masuk' : 'Keluar',
    };
    setTransactions((prev) => [newTrx, ...prev]);
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistProductIds((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Dihapus dari daftar Disukai.' : 'Produk disimpan ke Disukai!');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const handleAddToCart = (product: ProductItem) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    showToast(`${product.title} ditambahkan ke keranjang.`);
  };

  const handleBuyNow = (product: ProductItem) => {
    handleAddToCart(product);
    setCartOpen(true);
  };

  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleCheckout = async (method: 'saldo' | 'qris') => {
    const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    const discount = appliedPromoCode === 'NEXIO80' ? Math.round(subtotal * 0.25) : 0;
    const total = Math.max(0, subtotal - discount);

    if (method === 'saldo' && walletBalance < total) {
      showToast('Saldo Dompet NEXIO belum mencukupi.');
      return;
    }

    const orderTitle =
      cart.length === 1 ? cart[0].product.title : `Pembelian ${cart.length} Produk Digital`;
    const payLabel = method === 'saldo' ? 'Saldo NEXIO' : 'QRIS / DANA';

    let finalOrder: OrderRecord | null = null;
    try {
      const res = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
          method,
          promoCode: appliedPromoCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Checkout gagal diproses.');
        return;
      }
      if (authToken && data.user) {
        hydrateFromUser(data.user);
        finalOrder = data.order as OrderRecord;
      } else {
        if (method === 'saldo') {
          setWalletBalance((b) => b - total);
        }
        addTransaction({
          title: orderTitle,
          subtitle: 'Pesanan berhasil diproses',
          amount: total,
          type: 'debit',
          category: 'belanja',
          method: payLabel,
        });
        finalOrder = data.order as OrderRecord;
        setOrders((prev) => [finalOrder!, ...prev]);
        setRewardPoints((pts) => pts + 150);
      }
    } catch {
      showToast('Koneksi gagal saat memproses pembayaran.');
      return;
    }

    setCart([]);
    setAppliedPromoCode(null);
    setCartOpen(false);
    if (finalOrder && finalOrder.items?.some((i) => i.fileName)) {
      setCompletedOrderModal(finalOrder);
    }
    showToast(`Pembayaran ${formatRupiah(total)} berhasil! +150 Poin Reward.`);
  };

  const handlePurchaseFollowers = async (
    pkg: FollowerPackage,
    method: 'saldo' | 'qris'
  ): Promise<{
    ok: boolean;
    error?: string;
    justActivated?: boolean;
    newFollowersCount?: number;
  }> => {
    if (!authToken) {
      return {
        ok: false,
        error: 'Silakan masuk terlebih dahulu agar pengikut masuk ke akun Shorts Anda.',
      };
    }
    try {
      const res = await fetch('/api/followers/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ packageId: pkg.id, method }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Pembelian paket pengikut gagal.' };
      }
      if (data.user) {
        hydrateFromUser(data.user);
      }
      const newCount = data.user?.monetization?.followersCount;
      showToast(
        `+${pkg.followersCount.toLocaleString('id-ID')} pengikut masuk ke akun Shorts Anda! (Bukan viewer)`
      );
      return {
        ok: true,
        justActivated: Boolean(data.justActivated),
        newFollowersCount: typeof newCount === 'number' ? newCount : undefined,
      };
    } catch {
      return { ok: false, error: 'Gagal terhubung ke server. Silakan coba lagi.' };
    }
  };

  const handlePurchaseTelecomPackage = async (
    pkg: TelecomPackage,
    phoneNumber: string,
    operator: string,
    method: 'saldo' | 'qris'
  ): Promise<boolean> => {
    const cleanDigits = phoneNumber.replace(/[^0-9]/g, '');
    if (cleanDigits.length < 9 || cleanDigits.length > 15) {
      showToast('Masukkan nomor HP yang valid (9–15 digit).');
      return false;
    }
    if (method === 'saldo' && walletBalance < pkg.price) {
      showToast('Saldo NEXIO tidak mencukupi. Gunakan QRIS / DANA atau Top Up.');
      return false;
    }

    try {
      const res = await fetch('/api/pulsa-data/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          packageId: pkg.id,
          phoneNumber: cleanDigits,
          operator,
          method,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || 'Pembelian Pulsa & Data gagal.');
        return false;
      }

      const finalPkg = (data.package as TelecomPackage | undefined) || pkg;
      const finalOrder = data.order as OrderRecord | undefined;
      if (authToken && data.user) {
        hydrateFromUser(data.user);
      } else {
        if (method === 'saldo') {
          setWalletBalance((b) => Math.max(0, b - finalPkg.price));
        }
        const title =
          finalPkg.type === 'data'
            ? `Paket Data ${finalPkg.label} (${operator})`
            : `Pulsa ${finalPkg.label} (${operator})`;
        addTransaction({
          title,
          subtitle: `Nomor tujuan ${cleanDigits} · ${finalPkg.validityLabel}`,
          amount: finalPkg.price,
          type: 'debit',
          category: 'topup',
          method: method === 'saldo' ? 'Saldo NEXIO' : 'QRIS / DANA',
        });
        if (finalOrder) {
          setOrders((prev) => [finalOrder, ...prev]);
        }
        setRewardPoints((pts) => pts + 50);
        setRewardHistory((prev) => [
          {
            id: `rh-${Date.now()}`,
            title: finalPkg.type === 'data' ? 'Beli Paket Data' : 'Isi Pulsa',
            timestamp: 'Baru saja',
            displayDelta: '+ 50 Poin',
            isPositive: true,
            kind: 'mission',
          },
          ...prev,
        ]);
      }

      showToast(
        `${finalPkg.type === 'data' ? 'Paket Data' : 'Pulsa'} ${finalPkg.label} ke ${cleanDigits} berhasil! +50 Poin Reward.`
      );
      return true;
    } catch {
      showToast('Koneksi gagal saat memproses pembelian Pulsa & Data.');
      return false;
    }
  };

  const handleDownloadProductFile = async (
    productId: string,
    fallbackFileName?: string,
    explicitToken?: string
  ) => {
    let dlToken = explicitToken;
    if (!dlToken) {
      for (const ord of orders) {
        const match = ord.items?.find((i) => i.productId === productId && i.downloadToken);
        if (match?.downloadToken) {
          dlToken = match.downloadToken;
          break;
        }
      }
    }

    try {
      const qs = dlToken ? `?downloadToken=${encodeURIComponent(dlToken)}` : '';
      const res = await fetch(`/api/products/${encodeURIComponent(productId)}/download${qs}`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Gagal mengunduh file web.');
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cd = res.headers.get('content-disposition') || '';
      const match = /filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i.exec(cd);
      a.download = match ? decodeURIComponent(match[1]) : fallbackFileName || 'nexio-web-file.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Mengunduh ${a.download}...`);
    } catch {
      showToast('Gagal mengunduh file dari server.');
    }
  };

  const handleDownloadOrderDeliveredFile = async (
    orderId: string,
    fileId: string,
    fallbackFileName: string
  ) => {
    if (!authToken) {
      showToast('Silakan masuk terlebih dahulu untuk mengunduh file pesanan.');
      return;
    }
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderId)}/files/${encodeURIComponent(fileId)}/download`,
        {
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || 'Gagal mengunduh file dari pesanan.');
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cd = res.headers.get('content-disposition') || '';
      const match = /filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i.exec(cd);
      a.download = match ? decodeURIComponent(match[1]) : fallbackFileName || 'nexio-web-file.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Mengunduh ${a.download}...`);
    } catch {
      showToast('Gagal mengunduh file dari server.');
    }
  };

  const handleUpdateOrderNote = async (
    orderId: string,
    requestedDomain: string,
    customerNote: string
  ): Promise<boolean> => {
    if (!authToken) {
      showToast('Silakan masuk terlebih dahulu.');
      return false;
    }
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/customer-note`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ requestedDomain, customerNote }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(json.error || 'Gagal mengirim domain / catatan ke admin.');
        return false;
      }
      if (json.user) hydrateFromUser(json.user);
      showToast('Domain & catatan berhasil dikirim ke admin!');
      return true;
    } catch {
      showToast('Koneksi gagal saat mengirim catatan.');
      return false;
    }
  };

  const handleMarkOrderRead = async (orderId: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/mark-read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.user) hydrateFromUser(json.user);
    } catch {
      // silent
    }
  };

  const handleTopUp = async (
    amount: number,
    paymentNote?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const minTopUp = Math.max(50000, platformSettings.minTopUpAmount || 50000);
    if (!Number.isFinite(amount) || amount < minTopUp) {
      return { ok: false, error: `Minimal Top Up QRIS adalah ${formatRupiah(minTopUp)}.` };
    }
    if (!authToken) {
      return {
        ok: false,
        error: 'Silakan masuk terlebih dahulu untuk Top Up saldo via QRIS.',
      };
    }
    try {
      const res = await fetch('/api/wallet/topup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ amount, paymentNote }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: json.error || 'Gagal mengirim konfirmasi Top Up QRIS.' };
      }
      if (json.user) {
        hydrateFromUser(json.user);
      }
      showToast(
        `Permintaan Top Up QRIS ${formatRupiah(amount)} dikirim. Menunggu konfirmasi admin.`
      );
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal terhubung ke server saat Top Up QRIS.' };
    }
  };

  const handleRequestWithdraw = async (
    amount: number,
    destination: string,
    pin?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const minWd = Math.max(150000, platformSettings.minWithdrawAmount || 150000);
    const maxWd = Math.max(minWd, Math.min(10000000, platformSettings.maxWithdrawAmount || 10000000));
    const feePercent = Math.min(
      25,
      Math.max(0, typeof platformSettings.withdrawFeePercent === 'number' ? platformSettings.withdrawFeePercent : 5)
    );
    const feeAmount = Math.round((amount * feePercent) / 100);
    const netAmount = Math.max(0, amount - feeAmount);

    if (amount < minWd) {
      return { ok: false, error: `Minimal penarikan saldo adalah ${formatRupiah(minWd)}.` };
    }
    if (amount > maxWd) {
      return { ok: false, error: `Maksimal penarikan saldo adalah ${formatRupiah(maxWd)}.` };
    }
    if (amount > walletBalance) {
      return { ok: false, error: 'Saldo tidak mencukupi untuk penarikan ini.' };
    }

    if (authToken) {
      try {
        const res = await fetch('/api/wallet/withdraw-request', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ amount, destination, pin }),
        });
        const json = await res.json();
        if (!res.ok) {
          return { ok: false, error: json.error || 'Gagal mengajukan penarikan.' };
        }
        if (json.user) {
          hydrateFromUser(json.user);
        }
        showToast(
          `Pengajuan tarik ${formatRupiah(amount)} dikirim (bersih diterima ${formatRupiah(netAmount)}, potongan ${feePercent}%).`
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server.' };
      }
    }

    // Guest mode local recording (deduct percentage fee from withdrawal amount)
    if (walletPinEnabled && guestPin.length === 6 && pin !== guestPin) {
      return { ok: false, error: 'PIN transaksi salah.' };
    }
    const totalDeducted = amount;
    setWalletBalance((b) => b - totalDeducted);
    const trxId = `trx-wd-${Date.now()}`;
    setTransactions((prev) => [
      {
        id: trxId,
        title: `Tarik Saldo (${destination})`,
        subtitle:
          feeAmount > 0
            ? `Potongan admin ${feePercent}% (${formatRupiah(feeAmount)}) · Diterima ${formatRupiah(netAmount)} · Menunggu Admin`
            : `Diterima ${formatRupiah(netAmount)} · Menunggu persetujuan Admin`,
        amount: totalDeducted,
        type: 'debit',
        category: 'transfer',
        method: destination,
        timestamp: 'Baru saja',
        status: 'Diproses',
      },
      ...prev,
    ]);
    setGuestWithdrawals((prev) => [
      {
        id: `wd-guest-${Date.now()}`,
        userId: 'guest',
        userName: 'Pengguna Tamu',
        userPhone: '-',
        amount,
        feePercent,
        feeAmount,
        netAmount,
        totalDeducted,
        destination,
        status: 'pending',
        transactionId: trxId,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    showToast(
      `Pengajuan tarik ${formatRupiah(amount)} dicatat (bersih ${formatRupiah(netAmount)} · Mode Tamu).`
    );
    return { ok: true };
  };

  const handleTransfer = async (
    amount: number,
    recipient: string,
    pin?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const minTf = platformSettings.minTransferAmount || 5000;
    if (recipient.trim().length < 3) {
      return { ok: false, error: 'Masukkan nomor HP, nama, atau kode referal penerima.' };
    }
    if (amount < minTf) {
      return { ok: false, error: `Minimal kirim uang adalah ${formatRupiah(minTf)}.` };
    }
    if (amount > walletBalance) {
      return { ok: false, error: 'Saldo tidak mencukupi untuk transfer ini.' };
    }

    if (authToken) {
      try {
        const res = await fetch('/api/wallet/transfer', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ amount, recipient: recipient.trim(), pin }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: json.error || 'Gagal mengirim uang.' };
        }
        if (json.user) {
          hydrateFromUser(json.user);
        }
        showToast(
          `Berhasil kirim ${formatRupiah(amount)} ke ${json.recipientLabel || recipient}.`
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Gagal terhubung ke server saat transfer.' };
      }
    }

    if (walletPinEnabled && guestPin.length === 6 && pin !== guestPin) {
      return { ok: false, error: 'PIN transaksi salah.' };
    }
    setWalletBalance((b) => b - amount);
    addTransaction({
      title: `Kirim Uang ke ${recipient}`,
      subtitle: 'Transfer sesama pengguna NEXIO',
      amount,
      type: 'debit',
      category: 'transfer',
      method: 'Saldo NEXIO',
    });
    showToast(`Berhasil kirim ${formatRupiah(amount)} ke ${recipient}.`);
    return { ok: true };
  };

  const handleCheckMonetization = useCallback(async () => {
    if (!authToken) {
      showToast('Masuk pakai No. HP untuk mengecek status monetisasi.');
      return;
    }
    try {
      const res = await fetch('/api/monetization/check', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(json.error || 'Gagal memeriksa status monetisasi.');
        return;
      }
      if (json.user) hydrateFromUser(json.user);
      if (json.settings) setPlatformSettings(json.settings);
      if (json.justActivated) {
        showToast(
          `Selamat! Monetisasi otomatis AKTIF (Kreator ${platformSettings.creatorSharePercent}% / NEXIO ${platformSettings.platformSharePercent}%).`
        );
      } else if (json.monetization?.active) {
        showToast(
          `Monetisasi aktif! Pendapatanmu saat ini: ${formatRupiah(json.monetization.creatorEarningsTotal || 0)}.`
        );
      } else {
        showToast('Syarat monetisasi belum terpenuhi. Terus tingkatkan follower & viewers!');
      }
    } catch {
      showToast('Gagal terhubung ke server.');
    }
  }, [authToken, hydrateFromUser, platformSettings.creatorSharePercent, platformSettings.platformSharePercent, showToast]);

  // Automatically record an ad impression politely once per short when viewing Shorts
  useEffect(() => {
    if (activeTab !== 'shorts' || !activeShortId) return;
    if (trackedAdShortsRef.current.has(activeShortId)) return;
    trackedAdShortsRef.current.add(activeShortId);
    const timer = window.setTimeout(() => {
      fetch('/api/monetization/record-ad', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ shortId: activeShortId, adsCount: 1 }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (json?.user && authToken && json.user.id === currentUser?.id) {
            hydrateFromUser(json.user);
          }
        })
        .catch(() => {});
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [activeTab, activeShortId, authToken, currentUser?.id, hydrateFromUser]);

  const handleVerifyPin = useCallback(
    async (pin: string): Promise<boolean> => {
      if (!authToken) {
        return guestPin === pin;
      }
      try {
        const res = await fetch('/api/account/verify-pin', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ pin }),
        });
        const data = await res.json();
        return res.ok && Boolean(data.valid);
      } catch {
        return false;
      }
    },
    [authToken, guestPin]
  );

  const handleSubmitWebsite = (data: { title: string; price: number; description: string }) => {
    const newProd: ProductItem = {
      id: `prod-web-${Date.now()}`,
      title: data.title,
      category: 'website-hosting',
      categoryLabel: 'Website Marketplace',
      price: data.price,
      rating: 5.0,
      reviewsCount: 'Baru',
      seller: 'Toko Kamu',
      description: data.description,
      features: ['Desain Responsif', 'Source Code Lengkap', 'Garansi Dukungan 30 Hari'],
      artwork: 'toko-modern',
      isWebsiteListing: true,
    };
    setProducts((prev) => [newProd, ...prev]);
    setSelectedCategory('website-hosting');
    showToast(`Website "${data.title}" berhasil tayang di Marketplace!`);
  };

  const handleLaunchAd = async (campaignTitle: string, cost: number) => {
    if (walletBalance < cost) return;
    if (authToken) {
      try {
        const res = await fetch('/api/wallet/promote-web', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ campaignTitle, cost }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(json.error || 'Gagal mengaktifkan promosi web.');
          return;
        }
        if (json.user) hydrateFromUser(json.user);
        showToast(`Iklan "${campaignTitle}" aktif! Bonus +100 Poin & misi Promosi Web tercatat.`);
        return;
      } catch {
        showToast('Gagal terhubung ke server.');
        return;
      }
    }
    setWalletBalance((b) => b - cost);
    addTransaction({
      title: `Promosi Iklan: ${campaignTitle}`,
      subtitle: 'Kampanye iklan aktif di NEXIO',
      amount: cost,
      type: 'debit',
      category: 'belanja',
      method: 'Saldo NEXIO',
    });
    showToast(`Iklan "${campaignTitle}" resmi aktif (Mode Tamu)!`);
  };

  const handleClaimDailyCoinMission = async (
    missionId: 'buy_web' | 'upload_shorts' | 'promote_web'
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authToken) {
      return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
    }
    try {
      const res = await fetch('/api/rewards/claim-daily-mission', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ missionId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: json.error || 'Gagal mengklaim misi koin.' };
      }
      if (json.user) hydrateFromUser(json.user);
      const val = exchangeSchedule?.coinValueRupiah ?? platformSettings.coinValueRupiah ?? 25;
      showToast(`Selamat! +1 Koin (${formatRupiah(val)}) masuk ke akunmu.`);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal terhubung ke server.' };
    }
  };

  const handleExchangeCoins = async (
    direction: 'coin_to_saldo' | 'saldo_to_coin',
    amount: number
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authToken) {
      return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
    }
    try {
      const res = await fetch('/api/rewards/exchange', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ direction, amount }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: json.error || 'Penukaran gagal.' };
      }
      if (json.user) hydrateFromUser(json.user);
      showToast(
        direction === 'coin_to_saldo'
          ? `Berhasil menukar ${amount} Koin ke Saldo Dompet!`
          : `Berhasil menukar ${formatRupiah(amount)} menjadi Koin!`
      );
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal terhubung ke server.' };
    }
  };

  const handleToggleLikeShort = (shortId: string) => {
    const currentlyLiked = likedShortIds.includes(shortId);
    const nextLiked = !currentlyLiked;
    setLikedShortIds((prev) =>
      nextLiked ? [...prev, shortId] : prev.filter((id) => id !== shortId)
    );
    setShorts((prev) =>
      prev.map((s) =>
        s.id === shortId
          ? { ...s, likes: Math.max(0, s.likes + (nextLiked ? 1 : -1)) }
          : s
      )
    );
    fetch(`/api/shorts/${encodeURIComponent(shortId)}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ liked: nextLiked }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json && typeof json.likes === 'number') {
          setShorts((prev) =>
            prev.map((s) => (s.id === shortId ? { ...s, likes: json.likes } : s))
          );
        }
      })
      .catch(() => {
        // ignore network error
      });
  };

  const handleToggleBookmarkShort = (shortId: string) => {
    setBookmarkedShortIds((prev) =>
      prev.includes(shortId) ? prev.filter((id) => id !== shortId) : [...prev, shortId]
    );
  };

  const handleToggleFollow = (handle: string) => {
    setFollowedHandles((prev) =>
      prev.includes(handle) ? prev.filter((h) => h !== handle) : [...prev, handle]
    );
  };

  const handleViewShort = async (shortId: string) => {
    try {
      const res = await fetch(`/api/shorts/${encodeURIComponent(shortId)}/view`, {
        method: 'POST',
      });
      if (!res.ok) return;
      const json = await res.json();
      if (typeof json.viewsCount === 'number' && typeof json.viewsLabel === 'string') {
        setShorts((prev) =>
          prev.map((s) =>
            s.id === shortId
              ? { ...s, viewsCount: json.viewsCount, viewsLabel: json.viewsLabel }
              : s
          )
        );
      }
    } catch {
      // silent view telemetry failure
    }
  };

  const handleAddShortComment = async (shortId: string, text: string) => {
    if (!authToken) {
      showToast('Hanya pemilik akun yang dapat berkomentar. Silakan masuk terlebih dahulu.');
      handleOpenAuth('login');
      return;
    }
    try {
      const res = await fetch(`/api/shorts/${encodeURIComponent(shortId)}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ text }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          handleOpenAuth('login');
        }
        showToast(json.error || 'Gagal mengirim komentar.');
        return;
      }
      if (json.short) {
        setShorts((prev) => prev.map((s) => (s.id === shortId ? (json.short as ShortItem) : s)));
      }
    } catch {
      showToast('Gagal terhubung saat mengirim komentar.');
    }
  };

  const handleUploadShort = async (data: {
    caption: string;
    soundTitle: string;
    hashtags: string[];
    artwork: 'cat-cute' | 'nature-id' | 'anime-art' | 'coding-tips';
    mediaFile?: File | null;
    mediaType?: 'image' | 'video';
    coverDataUrl?: string;
    durationSec?: number;
  }): Promise<boolean> => {
    try {
      let uploadedMediaUrl: string | undefined;
      let uploadedMediaType: 'image' | 'video' | undefined = data.mediaType;

      if (data.mediaFile) {
        const upRes = await fetch('/api/shorts/upload-media', {
          method: 'POST',
          headers: {
            'Content-Type': data.mediaFile.type || (data.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
          },
          body: data.mediaFile,
        });
        const upJson = await upRes.json().catch(() => ({}));
        if (!upRes.ok) {
          showToast(upJson.error || 'Gagal mengunggah file video/foto.');
          return false;
        }
        uploadedMediaUrl = upJson.mediaUrl;
        uploadedMediaType = upJson.mediaType;
      }

      const res = await fetch('/api/shorts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          caption: data.caption,
          soundTitle: data.soundTitle,
          hashtags: data.hashtags,
          artwork: data.artwork,
          mediaUrl: uploadedMediaUrl,
          mediaType: uploadedMediaType,
          coverDataUrl: uploadedMediaUrl ? undefined : data.coverDataUrl,
          durationSec: data.durationSec,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Gagal mempublikasikan Shorts.');
        return false;
      }
      const created = json.short as ShortItem;
      setShorts((prev) => [created, ...prev]);
      setActiveShortId(created.id);
      if (authToken && json.user) {
        hydrateFromUser(json.user);
      } else {
        setRewardPoints((p) => p + 50);
      }
      showToast(
        uploadedMediaType === 'image'
          ? 'Foto Shorts berhasil dipublikasikan! +50 Poin Creator.'
          : 'Video Shorts berhasil dipublikasikan! +50 Poin Creator.'
      );
      return true;
    } catch {
      showToast('Gagal terhubung saat upload Shorts.');
      return false;
    }
  };

  const handleEditShort = async (
    shortId: string,
    data: { caption: string; soundTitle: string; hashtags: string[] }
  ): Promise<boolean> => {
    if (!authToken) {
      showToast('Silakan masuk terlebih dahulu.');
      return false;
    }
    try {
      const res = await fetch(`/api/shorts/${encodeURIComponent(shortId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Gagal memperbarui Shorts.');
        return false;
      }
      if (json.short) {
        setShorts((prev) => prev.map((s) => (s.id === shortId ? (json.short as ShortItem) : s)));
      }
      showToast('Video Shorts berhasil diperbarui.');
      return true;
    } catch {
      showToast('Koneksi gagal saat menyimpan perubahan.');
      return false;
    }
  };

  const handleDeleteShort = async (shortId: string): Promise<boolean> => {
    if (!authToken) {
      showToast('Silakan masuk terlebih dahulu.');
      return false;
    }
    try {
      const res = await fetch(`/api/shorts/${encodeURIComponent(shortId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Gagal menghapus video Shorts.');
        return false;
      }
      setShorts((prev) => {
        const next = prev.filter((s) => s.id !== shortId);
        if (activeShortId === shortId && next.length > 0) {
          setActiveShortId(next[0].id);
        }
        return next;
      });
      showToast('Video Shorts kamu berhasil dihapus.');
      return true;
    } catch {
      showToast('Koneksi gagal saat menghapus video.');
      return false;
    }
  };

  const handleShareShort = (short: ShortItem) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${window.location.origin}/#shorts/${short.id}`).catch(() => {});
    }
    fetch(`/api/shorts/${encodeURIComponent(short.id)}/share`, { method: 'POST' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json && typeof json.shares === 'number') {
          setShorts((prev) =>
            prev.map((s) => (s.id === short.id ? { ...s, shares: json.shares } : s))
          );
        }
      })
      .catch(() => {});
    showToast(`Tautan video ${short.handle} disalin!`);
  };

  const handleApplyJob = (jobId: string, _proposalNote: string) => {
    if (!appliedJobIds.includes(jobId)) {
      setAppliedJobIds((prev) => [...prev, jobId]);
      showToast('Proposal lamaran berhasil dikirim ke klien!');
    }
  };

  const handleCompleteJob = (job: FreelanceJob) => {
    if (completedJobIds.includes(job.id)) return;
    const nextCompletedCount = completedJobIds.length + 1;
    setCompletedJobIds((prev) => [...prev, job.id]);
    setWalletBalance((b) => b + job.budgetMin);
    addTransaction({
      title: `Penghasilan Kerja (${job.title})`,
      subtitle: `Pembayaran proyek dari ${job.client}`,
      amount: job.budgetMin,
      type: 'credit',
      category: 'kerja',
      method: 'NEXIO Escrow',
    });

    if (nextCompletedCount === 3) {
      setRewardPoints((p) => p + 500);
      setRewardHistory((prev) => [
        {
          id: `rh-${Date.now()}`,
          title: 'Bonus 3 Proyek Freelance',
          timestamp: 'Baru saja',
          displayDelta: '+ 500 Poin',
          isPositive: true,
          kind: 'mission',
        },
        ...prev,
      ]);
      showToast(
        `Proyek selesai! +${formatRupiah(job.budgetMin)} masuk Dompet & Bonus +500 Poin!`
      );
    } else {
      showToast(`Proyek selesai! +${formatRupiah(job.budgetMin)} masuk ke Dompet NEXIO.`);
    }
  };

  const handleCancelApplication = (jobId: string) => {
    setAppliedJobIds((prev) => prev.filter((id) => id !== jobId));
    showToast('Lamaran proyek dibatalkan.');
  };

  const handlePostJob = (jobData: Omit<FreelanceJob, 'id' | 'postedAgo' | 'applicantsCount'>) => {
    const newJob: FreelanceJob = {
      ...jobData,
      id: `job-${Date.now()}`,
      postedAgo: 'Baru saja',
      applicantsCount: 0,
    };
    setJobs((prev) => [newJob, ...prev]);
    showToast(`Lowongan "${jobData.title}" berhasil dipublikasikan!`);
  };

  const handleClaimDaily = () => {
    if (claimedDaily) return;
    setClaimedDaily(true);
    setRewardPoints((p) => p + 150);
    setStreakDays((d) => (d >= 7 ? 1 : d + 1));
    setWalletBalance((b) => b + 5000);
    addTransaction({
      title: 'Hadiah Reward (Daily Check-in)',
      subtitle: 'Bonus absen harian NEXIO',
      amount: 5000,
      type: 'credit',
      category: 'reward',
      method: 'NEXIO Reward',
    });
    setRewardHistory((prev) => [
      {
        id: `rh-${Date.now()}`,
        title: 'Daily Check-in Bonus',
        timestamp: 'Baru saja',
        displayDelta: '+ Rp 5.000',
        isPositive: true,
        kind: 'mission',
      },
      ...prev,
    ]);
    showToast('Check-in berhasil! +150 Poin & +Rp 5.000 masuk ke Dompet.');
  };

  const handleCompleteMission = (title: string, bonusPoints: number) => {
    if (completedMissionIds.includes(title)) return;
    setCompletedMissionIds((prev) => [...prev, title]);
    setRewardPoints((p) => p + bonusPoints);
    setRewardHistory((prev) => [
      {
        id: `rh-${Date.now()}`,
        title: `Misi: ${title}`,
        timestamp: 'Baru saja',
        displayDelta: `+ ${bonusPoints} Poin`,
        isPositive: true,
        kind: 'mission',
      },
      ...prev,
    ]);
    showToast(`Misi selesai! +${bonusPoints} Poin ditambahkan.`);
  };

  const handleClaimAchievement = (id: string, title: string, bonusPoints: number) => {
    if (claimedAchievementIds.includes(id)) return;
    setClaimedAchievementIds((prev) => [...prev, id]);
    setRewardPoints((p) => p + bonusPoints);
    setRewardHistory((prev) => [
      {
        id: `rh-${Date.now()}`,
        title: `Pencapaian: ${title}`,
        timestamp: 'Baru saja',
        displayDelta: `+ ${bonusPoints} Poin`,
        isPositive: true,
        kind: 'mission',
      },
      ...prev,
    ]);
    showToast(`Selamat! Pencapaian "${title}" memberi +${bonusPoints} Poin!`);
  };

  const handleRedeemVoucher = (voucher: RewardVoucher) => {
    if (rewardPoints < voucher.costPoints || redeemedVoucherIds.includes(voucher.id)) return;
    setRewardPoints((p) => p - voucher.costPoints);
    setRedeemedVoucherIds((prev) => [...prev, voucher.id]);
    setRewardHistory((prev) => [
      {
        id: `rh-${Date.now()}`,
        title: `Tukar Poin (${voucher.title})`,
        timestamp: 'Baru saja',
        displayDelta: `- ${voucher.costPoints.toLocaleString('id-ID')} Poin`,
        isPositive: false,
        kind: 'voucher',
      },
      ...prev,
    ]);
    if (voucher.cashbackAmount) {
      setWalletBalance((b) => b + voucher.cashbackAmount!);
      addTransaction({
        title: `Hadiah Reward (${voucher.code})`,
        subtitle: voucher.title,
        amount: voucher.cashbackAmount,
        type: 'credit',
        category: 'reward',
        method: 'NEXIO Reward',
      });
    }
    showToast(`Voucher "${voucher.title}" berhasil ditukar!`);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const purchasedProductIds = Array.from(
    new Set(
      orders.flatMap((o) => [
        ...(o.productIds ?? []),
        ...(o.items?.map((i) => i.productId) ?? []),
      ])
    )
  );
  const uploadedShortsCount = shorts.filter(
    (s) => !INITIAL_SHORTS.some((init) => init.id === s.id)
  ).length;
  const walletPinSet = currentUser ? Boolean(currentUser.walletPinSet) : guestPin.length === 6;
  const effectivePinEnabled = currentUser
    ? Boolean(currentUser.walletPinEnabled)
    : walletPinEnabled;
  const isDarkTab = activeTab !== 'home';
  const isMobileShortsMode = activeTab === 'shorts';

  return (
    <div
      className={`flex flex-col overflow-x-hidden transition-colors ${
        isMobileShortsMode ? 'h-dvh overflow-hidden lg:h-auto lg:min-h-screen lg:overflow-visible' : 'min-h-screen'
      } ${isDarkTab ? 'bg-[#07080A] text-white' : 'bg-[#FAF8F2] text-slate-900'}`}
    >
      <div className={isMobileShortsMode ? 'hidden lg:block' : ''}>
        <Header
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            if (tab === 'reward' || tab === 'dompet') {
              refreshCurrentUser();
            }
          }}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (q.trim() && activeTab !== 'home' && activeTab !== 'kerja') {
              setActiveTab('home');
            }
          }}
          notifications={notifications}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          cartCount={cartCount}
          onOpenCart={() => setCartOpen(true)}
          onOpenProfile={() => {
            refreshCurrentUser();
            setProfileOpen(true);
          }}
          onOpenSettings={() => openSettings('profil')}
          currentUser={currentUser}
          onOpenAuth={handleOpenAuth}
          onSecretTapLogo={handleSecretTapLogo}
        />

        {platformSettings.maintenanceBanner && (
          <div className="bg-amber-400 text-slate-950 text-xs font-semibold px-3 py-2 text-center">
            {platformSettings.maintenanceBanner}
          </div>
        )}

        {!securityStatus.globalFreeze &&
          (securityStatus.usersLocked || securityStatus.transactionsFrozen) && (
            <div className="bg-rose-600 text-white text-xs font-semibold px-3 py-2.5 flex items-center justify-center gap-2 text-center">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                {securityStatus.lockReason ||
                  (securityStatus.usersLocked
                    ? 'Akses dan aktivitas pengguna sedang dikunci sementara oleh Admin Darurat.'
                    : 'Transaksi, top up, penarikan, dan penukaran sedang dibekukan sementara oleh Admin Darurat.')}
              </span>
            </div>
          )}
      </div>

      <main
        className={`flex-1 w-full ${
          isMobileShortsMode
            ? 'h-[calc(100dvh-4rem)] overflow-hidden p-0 lg:h-auto lg:overflow-visible lg:max-w-7xl lg:mx-auto lg:px-6 lg:pt-6 lg:pb-10'
            : 'max-w-7xl mx-auto px-2 sm:px-6 pt-2.5 sm:pt-6 pb-20 lg:pb-10'
        }`}
      >
        {activeTab === 'home' && (
          <HomeView
            walletBalance={walletBalance}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            flashSaleOnly={flashSaleOnly}
            onToggleFlashSale={setFlashSaleOnly}
            searchQuery={searchQuery}
            products={products}
            wishlistProductIds={wishlistProductIds}
            purchasedProductIds={purchasedProductIds}
            onToggleWishlist={handleToggleWishlist}
            ordersCount={orders.length}
            onOpenOrders={() => openSettings('pesanan')}
            shorts={shorts}
            likedShortIds={likedShortIds}
            jobs={jobs}
            onOpenProduct={setSelectedProduct}
            onBuyNow={handleBuyNow}
            onDownloadProductFile={(p) =>
              handleDownloadProductFile(p.id, p.deliverableFile?.fileName)
            }
            onNavigateTab={setActiveTab}
            onOpenWalletAction={(mode) => {
              setWalletMode(mode);
              setActiveTab('dompet');
              refreshCurrentUser();
            }}
            onOpenSellWebsite={() => setSellWebsiteOpen(true)}
            onOpenPromoAd={() => setPromoAdOpen(true)}
            onOpenPulsaData={(tab = 'data') => {
              setPulsaDataTab(tab);
              setPulsaDataOpen(true);
            }}
            onOpenGameTopUp={() => setGameTopUpOpen(true)}
            onOpenShort={(shortId) => {
              setActiveShortId(shortId);
              setActiveTab('shorts');
            }}
            onToggleLikeShort={handleToggleLikeShort}
            onOpenJob={(job) => {
              setSelectedJob(job);
              setActiveTab('kerja');
            }}
          />
        )}

        {activeTab === 'shorts' && (
          <ShortsView
            shorts={shorts}
            activeShortId={activeShortId}
            onSelectShort={setActiveShortId}
            likedShortIds={likedShortIds}
            bookmarkedShortIds={bookmarkedShortIds}
            followedHandles={followedHandles}
            currentUser={currentUser}
            preferences={preferences}
            onUpdatePreferences={setPreferences}
            onToggleLike={handleToggleLikeShort}
            onToggleBookmark={handleToggleBookmarkShort}
            onToggleFollow={handleToggleFollow}
            onAddComment={handleAddShortComment}
            onViewShort={handleViewShort}
            onShareShort={handleShareShort}
            onUploadShort={handleUploadShort}
            onEditShort={handleEditShort}
            onDeleteShort={handleDeleteShort}
            onOpenAuth={handleOpenAuth}
            onOpenAccountSettings={() => openSettings('profil')}
            onOpenBuyFollowers={() => setBuyFollowersOpen(true)}
            authToken={authToken}
            onSaveShortsProfile={async (payload) => {
              if (!authToken) {
                return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
              }
              try {
                const res = await fetch('/api/account/profile', {
                  method: 'PATCH',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${authToken}`,
                  },
                  body: JSON.stringify(payload),
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) {
                  return { ok: false, error: json.error || 'Gagal menyimpan profil.' };
                }
                if (json.user) hydrateFromUser(json.user);
                if (Array.isArray(json.shorts)) setShorts(json.shorts);
                showToast('Profil Shorts berhasil diperbarui.');
                return { ok: true };
              } catch {
                return { ok: false, error: 'Gagal terhubung ke server.' };
              }
            }}
          />
        )}

        {activeTab === 'kerja' && (
          <KerjaView
            jobs={jobs}
            appliedJobIds={appliedJobIds}
            completedJobIds={completedJobIds}
            searchQuery={searchQuery}
            selectedJob={selectedJob}
            currentUser={currentUser}
            authToken={authToken}
            walletBalance={walletBalance}
            onSelectJob={setSelectedJob}
            onApplyJob={handleApplyJob}
            onCompleteJob={handleCompleteJob}
            onCancelApplication={handleCancelApplication}
            onPostJob={handlePostJob}
            onNavigateTab={setActiveTab}
            onUserUpdated={(user) => hydrateFromUser(user)}
            onRefreshJobs={syncPlatformBootstrap}
            onOpenAuth={() => handleOpenAuth('login')}
            onToast={showToast}
          />
        )}

        {activeTab === 'reward' && (
          <RewardView
            points={rewardPoints}
            walletBalance={walletBalance}
            streakDays={streakDays}
            claimedDaily={claimedDaily}
            redeemedVoucherIds={redeemedVoucherIds}
            completedMissionIds={completedMissionIds}
            claimedAchievementIds={claimedAchievementIds}
            uploadedShortsCount={uploadedShortsCount}
            ordersCount={orders.length}
            completedJobsCount={completedJobIds.length}
            rewardHistory={rewardHistory}
            platformSettings={platformSettings}
            exchangeSchedule={exchangeSchedule}
            onCheckMonetization={handleCheckMonetization}
            onClaimDaily={handleClaimDaily}
            onCompleteMission={handleCompleteMission}
            onClaimDailyCoinMission={handleClaimDailyCoinMission}
            onExchangeCoins={handleExchangeCoins}
            onClaimAchievement={handleClaimAchievement}
            onRedeemVoucher={handleRedeemVoucher}
            onNavigateTab={setActiveTab}
            onOpenPromoAd={() => setPromoAdOpen(true)}
            currentUser={currentUser}
            onOpenAuth={handleOpenAuth}
            onCopyReferral={handleCopyReferral}
            onOpenBuyFollowers={() => setBuyFollowersOpen(true)}
          />
        )}

        {activeTab === 'dompet' && (
          <DompetView
            balance={walletBalance}
            transactions={transactions}
            withdrawals={currentUser ? currentUser.withdrawals ?? [] : guestWithdrawals}
            topUpRequests={currentUser?.topUpRequests ?? []}
            qrisImageUrl={platformSettings.walletQrisImageUrl}
            qrisMerchantName={platformSettings.walletQrisMerchantName}
            qrisInstructions={platformSettings.walletQrisInstructions}
            isLoggedIn={Boolean(currentUser)}
            onOpenAuth={() => handleOpenAuth('login')}
            initialMode={walletMode}
            savedDestinations={savedDestinations}
            walletPinEnabled={effectivePinEnabled}
            walletPinSet={walletPinSet}
            creatorSharePercent={platformSettings.creatorSharePercent}
            minTopUpAmount={platformSettings.minTopUpAmount ?? 50000}
            minWithdrawAmount={platformSettings.minWithdrawAmount}
            maxWithdrawAmount={platformSettings.maxWithdrawAmount}
            withdrawFeeAmount={platformSettings.withdrawFeeAmount}
            withdrawFeePercent={platformSettings.withdrawFeePercent ?? 5}
            minTransferAmount={platformSettings.minTransferAmount}
            onVerifyPin={handleVerifyPin}
            onOpenSecuritySettings={() => openSettings('keamanan')}
            onTopUp={handleTopUp}
            onRequestWithdraw={handleRequestWithdraw}
            onTransfer={handleTransfer}
            onNavigateTab={setActiveTab}
            onOpenBuyFollowers={() => setBuyFollowersOpen(true)}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'reward' || tab === 'dompet') {
            refreshCurrentUser();
          }
        }}
        hasUnclaimedReward={!claimedDaily}
      />

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={selectedProduct}
        isPurchased={Boolean(selectedProduct && purchasedProductIds.includes(selectedProduct.id))}
        onDownloadFile={(p) => handleDownloadProductFile(p.id, p.deliverableFile?.fileName)}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      <CheckoutSuccessModal
        order={completedOrderModal}
        onClose={() => setCompletedOrderModal(null)}
        onDownloadItem={(pid, fname, dlToken) => handleDownloadProductFile(pid, fname, dlToken)}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        walletBalance={walletBalance}
        appliedPromoCode={appliedPromoCode}
        onApplyPromoCode={(code) => {
          if (code === 'NEXIO80') {
            setAppliedPromoCode('NEXIO80');
            showToast('Kode promo NEXIO80 aktif (Diskon 25%)!');
          } else {
            showToast('Kode promo tidak valid. Coba kode NEXIO80.');
          }
        }}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={handleCheckout}
      />

      <SellWebsiteModal
        open={sellWebsiteOpen}
        onClose={() => setSellWebsiteOpen(false)}
        onSubmitWebsite={handleSubmitWebsite}
      />

      <PromoAdModal
        open={promoAdOpen}
        walletBalance={walletBalance}
        onClose={() => setPromoAdOpen(false)}
        onLaunchAd={handleLaunchAd}
      />

      {/* Profile Summary Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 w-full max-w-sm rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-slate-900">Akun NEXIO</h3>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {currentUser ? (
              <>
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="w-12 h-12 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-extrabold text-lg shrink-0">
                    {currentUser.name.trim().charAt(0).toUpperCase() || <User className="w-6 h-6" />}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">{currentUser.name}</p>
                    <p className="text-xs text-slate-600 flex items-center gap-1 tabular-nums mt-0.5">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {currentUser.phone}
                    </p>
                    {currentUser.bio && (
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {currentUser.bio}
                      </p>
                    )}
                    {currentUser.referredBy && (
                      <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                        Direferensikan: {currentUser.referredBy}
                      </p>
                    )}
                  </div>
                </div>

                {/* Referral Code Box */}
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-amber-600" />
                      Kode Referal Saya
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 tabular-nums">
                      {currentUser.referralCount} teman bergabung
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-9 px-3 rounded-lg bg-white border border-amber-300 flex items-center font-mono font-extrabold text-sm text-slate-900 tracking-wider">
                      {currentUser.referralCode}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyReferral(currentUser.referralCode)}
                      className="h-9 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Salin
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Dapat +Rp 10.000 & +500 Poin setiap teman mendaftar dengan kode ini.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3 rounded-xl border border-slate-200">
                    <p className="text-xs text-slate-500">Saldo Dompet</p>
                    <p className="font-bold text-sm text-slate-900 tabular-nums mt-0.5">
                      {formatRupiah(walletBalance)}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-200">
                    <p className="text-xs text-slate-500">Poin Reward</p>
                    <p className="font-bold text-sm text-amber-600 tabular-nums mt-0.5">
                      {rewardPoints.toLocaleString('id-ID')} Poin
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openSettings('profil')}
                  className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Settings className="w-4 h-4" />
                  Pengaturan Akun, PIN & Rekening
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setActiveTab('dompet');
                    }}
                    className="h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs"
                  >
                    Buka Dompet
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="h-10 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Keluar Akun
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
                  <div className="w-12 h-12 mx-auto rounded-full bg-amber-400/20 text-amber-600 flex items-center justify-center">
                    <Phone className="w-6 h-6" />
                  </div>
                  <p className="font-bold text-sm text-slate-900">Belum Masuk Akun</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Daftar atau masuk pakai Nomor HP untuk punya dompet pribadi, poin, dan Kode
                    Referal unik sendiri.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openSettings('preferensi')}
                  className="w-full h-9 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Buka Pengaturan & Bantuan
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      handleOpenAuth('login');
                    }}
                    className="h-10 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-900 font-bold text-xs"
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      handleOpenAuth('register');
                    }}
                    className="h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
                  >
                    Daftar Baru
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        initialTab={settingsTab}
        onClose={() => setSettingsOpen(false)}
        currentUser={currentUser}
        authToken={authToken}
        walletPinSet={walletPinSet}
        walletPinEnabled={effectivePinEnabled}
        savedDestinations={savedDestinations}
        preferences={preferences}
        orders={orders}
        products={products}
        onDownloadOrderFile={(pid, fname, dlToken) => handleDownloadProductFile(pid, fname, dlToken)}
        onDownloadDeliveredFile={handleDownloadOrderDeliveredFile}
        onUpdateOrderNote={handleUpdateOrderNote}
        onMarkOrderRead={handleMarkOrderRead}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
        onUserUpdated={(user) => hydrateFromUser(user)}
        onSaveDestinations={(list) => setSavedDestinations(list)}
        onSavePreferences={(prefs) => setPreferences(prefs)}
        onGuestUpdatePin={(pin, enabled) => {
          if (pin !== null) setGuestPin(pin);
          setWalletPinEnabled(enabled);
        }}
        onToast={showToast}
      />

      <PulsaDataModal
        open={pulsaDataOpen}
        onClose={() => setPulsaDataOpen(false)}
        packages={telecomPackages}
        walletBalance={walletBalance}
        currentUser={currentUser}
        initialTab={pulsaDataTab}
        onPurchase={handlePurchaseTelecomPackage}
      />

      <BuyFollowersModal
        open={buyFollowersOpen}
        onClose={() => setBuyFollowersOpen(false)}
        packages={followerPackages}
        walletBalance={walletBalance}
        currentUser={currentUser}
        onOpenAuth={handleOpenAuth}
        onPurchase={handlePurchaseFollowers}
      />

      <GameTopUpModal
        open={gameTopUpOpen}
        onClose={() => setGameTopUpOpen(false)}
        games={games}
        packages={gameTopUpPackages}
        settings={gameTopUpSettings}
        walletBalance={walletBalance}
        isLoggedIn={Boolean(currentUser)}
        authToken={authToken}
        onOpenAuth={() => handleOpenAuth('login')}
        onOpenWalletTopUp={() => {
          setWalletMode('topup');
          setActiveTab('dompet');
        }}
        onCreateOrder={async (payload): Promise<{ ok: boolean; error?: string; order?: GameTopUpOrder }> => {
          try {
            const headers: Record<string, string> = { 'Content-Type': 'application/json' };
            if (authToken) headers.Authorization = `Bearer ${authToken}`;
            const res = await fetch('/api/game-topup/orders', {
              method: 'POST',
              headers,
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (!res.ok) {
              return { ok: false, error: data.error || 'Pesanan gagal dibuat.' };
            }
            if (data.user) {
              hydrateFromUser(data.user);
            }
            if (data.order?.status === 'awaiting_payment_confirmation') {
              showToast(`Pesanan ${data.order.orderCode} dibuat. Menunggu konfirmasi pembayaran dari admin.`);
            } else {
              showToast(`Pesanan ${data.order.orderCode} diverifikasi & sedang diproses penyedia.`);
            }
            return { ok: true, order: data.order };
          } catch {
            return { ok: false, error: 'Gagal terhubung ke server.' };
          }
        }}
      />

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <AdminConsole
        open={adminOpen}
        onClose={() => {
          setAdminOpen(false);
          if (window.location.hash === '#ops-panel') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
          syncPlatformBootstrap();
          refreshCurrentUser();
        }}
        onPlatformUpdated={syncPlatformBootstrap}
        onOpenEmergencyAdmin={() => setEmergencyAdminOpen(true)}
      />

      <EmergencyAdminPanel
        open={emergencyAdminOpen}
        onClose={() => {
          setEmergencyAdminOpen(false);
          if (window.location.hash === '#emergency-panel') {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
          syncPlatformBootstrap();
          refreshCurrentUser();
        }}
        onStatusChanged={() => {
          syncPlatformBootstrap();
          refreshCurrentUser();
        }}
      />

      {/* Full-Screen Emergency Freeze Overlay (Blocks public app while keeping Admin Darurat reachable) */}
      {securityStatus.globalFreeze && !emergencyAdminOpen && (
        <div className="fixed inset-0 z-[60] bg-[#07080B] text-white flex items-center justify-center p-5">
          <div className="w-full max-w-md rounded-2xl bg-[#111218] border border-rose-500/40 p-6 sm:p-7 text-center space-y-5 shadow-[0_0_60px_rgba(244,63,94,0.2)]">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-400 flex items-center justify-center">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h1 className="font-display font-bold text-xl text-white">
                Sistem NEXIO Sedang Dibekukan
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {securityStatus.lockReason ||
                  'Seluruh aktivitas, login, dan transaksi dihentikan sementara oleh pengelola demi keamanan sistem.'}
              </p>
              {securityStatus.lockedAt && (
                <p className="text-[11px] text-slate-500 pt-1">
                  Waktu penguncian: {new Date(securityStatus.lockedAt).toLocaleString('id-ID')}
                </p>
              )}
            </div>
            <div className="pt-2 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={syncPlatformBootstrap}
                className="w-full h-11 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors"
              >
                Periksa Status Sistem
              </button>
              <button
                type="button"
                onClick={() => setEmergencyAdminOpen(true)}
                className="w-full h-10 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-xs font-bold text-rose-300 flex items-center justify-center gap-2 transition-colors"
              >
                <ShieldAlert className="w-4 h-4" />
                Akses Admin Darurat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm bg-[#111216] text-white border border-amber-400/40 rounded-xl px-4 py-3 shadow-2xl flex items-center gap-2.5 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
