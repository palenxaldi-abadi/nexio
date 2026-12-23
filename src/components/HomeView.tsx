import React, { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  ChevronRight,
  Code2,
  CreditCard,
  Flame,
  Gamepad2,
  Globe,
  Grid,
  Heart,
  History,
  LayoutGrid,
  MessageCircle,
  Package,
  Palette,
  Play,
  Plus,
  Receipt,
  Share2,
  Smartphone,
  Star,
  UserCheck,
  Video,
  Wallet,
  Crown,
  Megaphone,
  ArrowDownToLine,
} from 'lucide-react';
import { CATEGORIES, formatCompactCount, formatRupiah } from '../data/mockCatalog';
import { CategoryId, FreelanceJob, NavTab, ProductItem, ShortItem } from '../types/nexio';
import {
  FlashSaleArtwork,
  PromoChartArtwork,
  ShortArtwork,
} from './Artworks';
import { ProductMediaSlider } from './ProductMediaSlider';
import nexioHeroEcosystem from '../assets/images/nexio_hero_ecosystem_1797954650301.jpg';
import nexioWebHosting from '../assets/images/nexio_web_hosting_1797954651075.jpg';
import nexioKerjaCollab from '../assets/images/nexio_kerja_collab_1797954652662.jpg';
import nexioRewardsGold from '../assets/images/nexio_rewards_gold_1797954648616.jpg';

interface HomeViewProps {
  walletBalance: number;
  selectedCategory: CategoryId;
  onSelectCategory: (cat: CategoryId) => void;
  flashSaleOnly: boolean;
  onToggleFlashSale: (val: boolean) => void;
  searchQuery: string;
  products: ProductItem[];
  wishlistProductIds: string[];
  purchasedProductIds: string[];
  onToggleWishlist: (productId: string) => void;
  ordersCount: number;
  onOpenOrders: () => void;
  shorts: ShortItem[];
  likedShortIds: string[];
  jobs: FreelanceJob[];
  onOpenProduct: (product: ProductItem) => void;
  onBuyNow: (product: ProductItem) => void;
  onDownloadProductFile: (product: ProductItem) => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenWalletAction: (mode: 'topup' | 'withdraw' | 'history') => void;
  onOpenSellWebsite: () => void;
  onOpenPromoAd: () => void;
  onOpenShort: (shortId: string) => void;
  onToggleLikeShort: (shortId: string) => void;
  onOpenJob: (job: FreelanceJob) => void;
  onOpenPulsaData: (initialTab?: 'pulsa' | 'data') => void;
  onOpenGameTopUp: () => void;
}

const CATEGORY_ICON_MAP: Record<CategoryId, React.FC<{ className?: string }>> = {
  all: LayoutGrid,
  'website-hosting': Globe,
  'pulsa-data': Smartphone,
  'topup-game': Gamepad2,
  'jasa-desain': Palette,
  'produk-digital': Package,
  freelance: UserCheck,
  'lowongan-kerja': Briefcase,
  lainnya: Grid,
};

const CATEGORY_COLOR_MAP: Record<CategoryId, string> = {
  all: 'text-slate-700 bg-slate-100',
  'website-hosting': 'text-blue-600 bg-blue-50',
  'pulsa-data': 'text-sky-600 bg-sky-50',
  'topup-game': 'text-indigo-600 bg-indigo-50',
  'jasa-desain': 'text-amber-600 bg-amber-50',
  'produk-digital': 'text-orange-600 bg-orange-50',
  freelance: 'text-emerald-600 bg-emerald-50',
  'lowongan-kerja': 'text-amber-700 bg-amber-50',
  lainnya: 'text-blue-700 bg-blue-50',
};

export const HomeView: React.FC<HomeViewProps> = ({
  walletBalance,
  selectedCategory,
  onSelectCategory,
  flashSaleOnly,
  onToggleFlashSale,
  searchQuery,
  products,
  wishlistProductIds,
  purchasedProductIds,
  onToggleWishlist,
  ordersCount,
  onOpenOrders,
  shorts,
  likedShortIds,
  jobs,
  onOpenProduct,
  onBuyNow,
  onDownloadProductFile,
  onNavigateTab,
  onOpenWalletAction,
  onOpenSellWebsite,
  onOpenPromoAd,
  onOpenShort,
  onToggleLikeShort,
  onOpenJob,
  onOpenPulsaData,
  onOpenGameTopUp,
}) => {
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'rating'>('default');

  const q = searchQuery.trim().toLowerCase();

  const filteredProducts = products
    .filter((p) => {
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.seller.toLowerCase().includes(q);
      const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
      const matchesFlash = !flashSaleOnly || (p.discountPercent ?? 0) >= 50;
      const matchesWishlist = !wishlistOnly || wishlistProductIds.includes(p.id);
      return matchesSearch && matchesCategory && matchesFlash && matchesWishlist;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      return 0;
    });

  const isFiltered =
    selectedCategory !== 'all' || flashSaleOnly || wishlistOnly || showAllProducts || q.length > 0;
  const displayedProducts = isFiltered
    ? filteredProducts
    : products.filter((p) => p.isFeatured).slice(0, 3);

  const featuredWebsite =
    products.find((p) => p.isWebsiteListing) ?? products[3] ?? products[0];

  const filteredJobs = jobs.filter(
    (j) =>
      !q ||
      j.title.toLowerCase().includes(q) ||
      j.category.toLowerCase().includes(q) ||
      j.client.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 animate-fade-up">
      {/* Row 1: Hero Banner + Saldo Wallet Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
        <div className="lg:col-span-8 relative overflow-hidden rounded-2xl bg-[#0B0C0E] text-white p-5 sm:p-7 flex flex-col justify-between gap-4 shadow-lg border border-amber-400/25 min-h-[210px] sm:min-h-[256px]">
          <img
            src={nexioHeroEcosystem}
            alt="Ekosistem digital NEXIO"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-right opacity-85 sm:opacity-95"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0C0E] via-[#0B0C0E]/88 to-[#0B0C0E]/20" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0C0E]/75 via-transparent to-transparent" />

          <div className="relative z-10 max-w-md space-y-2.5 sm:space-y-3 min-w-0">
            <p className="font-display font-extrabold text-2xl sm:text-4xl tracking-tight text-amber-300 leading-none">
              NEX<span className="text-white">IO</span>
            </p>
            <h1 className="font-display font-bold text-base sm:text-2xl leading-snug text-white text-balance">
              Belanja Digital, <span className="text-amber-300">Kerja Online</span>, dan Bangun{' '}
              <span className="text-amber-300">Bisnismu</span> di Satu Tempat!
            </h1>
            <p className="text-[11px] sm:text-sm text-slate-200/90 leading-relaxed max-w-md">
              Marketplace Web Hosting siap pakai, Top Up QRIS cepat, Kerja Bos &amp; Pegawai, hingga Shorts ber-reward.
            </p>
            <div className="pt-0.5 flex flex-wrap items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('produk-unggulan-section');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm transition-all active:scale-95 shadow-md whitespace-nowrap"
              >
                Jelajahi Produk
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('kerja')}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 text-white font-semibold text-xs sm:text-sm transition-all whitespace-nowrap"
              >
                <Briefcase className="w-3.5 h-3.5 text-amber-300" />
                Coba Kerja
              </button>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-3 border-t border-white/10 text-[11px] sm:text-xs text-slate-300 tabular-nums">
            <span>
              <strong className="text-amber-300 font-bold">{products.length}</strong> Produk Digital
            </span>
            <span>
              <strong className="text-amber-300 font-bold">{jobs.length}</strong> Lowongan Kerja
            </span>
            <span>
              <strong className="text-amber-300 font-bold">{shorts.length}</strong> Video Shorts
            </span>
          </div>
        </div>

        {/* Saldo Anda Card */}
        <div className="lg:col-span-4 rounded-2xl bg-gradient-to-b from-[#16181F] to-[#0E1014] text-white p-4 sm:p-5 flex flex-col justify-between shadow-md border border-amber-400/25">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-medium text-slate-200">Saldo Anda</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('dompet')}
              className="text-xs text-amber-400 hover:text-amber-300 font-medium whitespace-nowrap"
            >
              Detail Dompet
            </button>
          </div>

          <div className="my-2.5 sm:my-4 flex sm:block items-center justify-between gap-3">
            <p className="font-display font-extrabold text-2xl sm:text-4xl text-white tabular-nums tracking-tight">
              {formatRupiah(walletBalance)}
            </p>
            <div className="sm:mt-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenWalletAction('topup')}
                className="px-4 sm:w-full h-9 sm:h-10 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
              >
                Top Up
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/10 pt-2.5 border-t border-white/10">
            <button
              type="button"
              onClick={() => onOpenWalletAction('withdraw')}
              className="flex flex-col items-center gap-1 py-0.5 text-slate-200 hover:text-amber-400 transition-colors"
            >
              <ArrowDownToLine className="w-4 h-4" />
              <span className="text-[11px] sm:text-xs font-medium">Tarik</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenWalletAction('history')}
              className="flex flex-col items-center gap-1 py-0.5 text-slate-200 hover:text-amber-400 transition-colors"
            >
              <History className="w-4 h-4" />
              <span className="text-[11px] sm:text-xs font-medium">Riwayat</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('dompet')}
              className="flex flex-col items-center gap-1 py-0.5 text-slate-200 hover:text-amber-400 transition-colors"
            >
              <CreditCard className="w-4 h-4" />
              <span className="text-[11px] sm:text-xs font-medium">Dompet</span>
            </button>
          </div>
        </div>
      </section>

      {/* Row 2: Kategori Populer */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-red-500 fill-red-500" />
            <h2 className="font-display font-bold text-lg text-slate-900">Kategori Populer</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('all');
              onToggleFlashSale(false);
            }}
            className="text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap"
          >
            {selectedCategory !== 'all' || flashSaleOnly ? 'Reset Filter' : 'Lihat Semua'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-4 lg:grid-cols-8 gap-1.5 sm:gap-3">
          {CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICON_MAP[cat.id];
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  if (cat.id === 'freelance' || cat.id === 'lowongan-kerja') {
                    onNavigateTab('kerja');
                    return;
                  }
                  if (cat.id === 'pulsa-data') {
                    onOpenPulsaData('data');
                    return;
                  }
                  if (cat.id === 'topup-game') {
                    onOpenGameTopUp();
                    return;
                  }
                  onToggleFlashSale(false);
                  onSelectCategory(isActive ? 'all' : cat.id);
                }}
                className={`group rounded-xl sm:rounded-2xl p-2 sm:p-3 bg-white border text-center transition-all flex flex-col items-center justify-center gap-1.5 min-h-[76px] sm:min-h-[88px] ${
                  isActive
                    ? 'border-amber-500 ring-2 ring-amber-400/50 shadow-sm'
                    : 'border-slate-200/80 hover:border-amber-400 hover:-translate-y-0.5'
                }`}
              >
                <div
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                    CATEGORY_COLOR_MAP[cat.id]
                  }`}
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <span className="text-[10px] sm:text-xs font-semibold text-slate-800 leading-tight line-clamp-2">
                  {cat.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Row 3: Produk Unggulan + Website Marketplace */}
      <section id="produk-unggulan-section" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Produk Unggulan */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-500 fill-amber-400" />
                <h2 className="font-display font-bold text-base sm:text-lg text-slate-900">
                  {wishlistOnly
                    ? 'Produk Disukai'
                    : flashSaleOnly
                    ? 'Flash Sale Produk Digital'
                    : selectedCategory !== 'all'
                    ? CATEGORIES.find((c) => c.id === selectedCategory)?.label
                    : showAllProducts
                    ? 'Semua Produk Digital'
                    : 'Produk Unggulan'}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setWishlistOnly((w) => !w)}
                  className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                    wishlistOnly
                      ? 'bg-red-50 border-red-300 text-red-600'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Heart className={`w-3 h-3 ${wishlistOnly ? 'fill-red-500 text-red-500' : ''}`} />
                  <span>Disukai ({wishlistProductIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenOrders}
                  className="h-7 px-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <Receipt className="w-3 h-3 text-amber-600" />
                  <span>Pesanan ({ordersCount})</span>
                </button>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Urutkan produk"
                  className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-700 font-medium"
                >
                  <option value="default">Urutkan</option>
                  <option value="price-asc">Termurah</option>
                  <option value="price-desc">Termahal</option>
                  <option value="rating">Rating</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (isFiltered) {
                      onSelectCategory('all');
                      onToggleFlashSale(false);
                      setWishlistOnly(false);
                      setShowAllProducts(false);
                    } else {
                      setShowAllProducts(true);
                    }
                  }}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap ml-1"
                >
                  {isFiltered ? 'Ringkas' : 'Lihat Semua'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {displayedProducts.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-800">
                  Produk tidak ditemukan untuk filter saat ini
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('all');
                    onToggleFlashSale(false);
                    setWishlistOnly(false);
                  }}
                  className="text-xs font-semibold text-amber-700 hover:underline"
                >
                  Tampilkan kembali semua produk
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
                {displayedProducts.map((product) => {
                  const isWishlisted = wishlistProductIds.includes(product.id);
                  const isPurchased = purchasedProductIds.includes(product.id);
                  return (
                    <article
                      key={product.id}
                      className="rounded-xl border border-slate-200/90 bg-white overflow-hidden flex flex-col justify-between card-interactive relative"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label={isWishlisted ? 'Hapus dari disukai' : 'Simpan ke disukai'}
                        className="absolute top-1.5 right-1.5 z-20 w-7 h-7 rounded-full bg-white/90 hover:bg-white shadow-sm flex items-center justify-center"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            isWishlisted ? 'fill-red-500 text-red-500' : 'text-slate-600'
                          }`}
                        />
                      </button>

                      <div>
                        <div className="relative">
                          <ProductMediaSlider
                            product={product}
                            aspectClass="aspect-[16/10]"
                            onOpen={() => onOpenProduct(product)}
                          />
                          {product.discountPercent && product.discountPercent >= 50 && (
                            <span className="pointer-events-none absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold tabular-nums">
                              -{product.discountPercent}%
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenProduct(product)}
                          className="w-full text-left p-2.5 sm:p-3 space-y-1 focus-visible:outline-2 focus-visible:outline-amber-400"
                        >
                          <div className="flex items-center gap-1 text-[11px] sm:text-xs text-slate-600 tabular-nums">
                            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                            <span className="font-semibold text-slate-800">{product.rating}</span>
                            <span className="text-slate-400">({product.reviewsCount})</span>
                          </div>
                          <h3 className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[2.2rem]">
                            {product.title}
                          </h3>
                          <p className="font-display font-extrabold text-sm sm:text-base text-slate-950 tabular-nums">
                            {formatRupiah(product.price)}
                          </p>
                        </button>
                      </div>

                      <div className="px-2.5 pb-2.5 sm:px-3 sm:pb-3">
                        {isPurchased && product.deliverableFile ? (
                          <button
                            type="button"
                            onClick={() => onDownloadProductFile(product)}
                            className="w-full h-8 sm:h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] sm:text-xs transition-colors"
                          >
                            Download File Web
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onBuyNow(product)}
                            className="w-full h-8 sm:h-9 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] sm:text-xs transition-colors"
                          >
                            Beli Sekarang
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Website Marketplace */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-600" />
                <h2 className="font-display font-bold text-lg text-slate-900">Website Marketplace</h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectCategory('website-hosting')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap"
              >
                Lihat Semua
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {featuredWebsite && (
              <div className="w-full group rounded-xl border border-slate-200 overflow-hidden hover:border-amber-400 transition-colors">
                <ProductMediaSlider
                  product={featuredWebsite}
                  aspectClass="h-40"
                  onOpen={() => onOpenProduct(featuredWebsite)}
                />
                <button
                  type="button"
                  onClick={() => onOpenProduct(featuredWebsite)}
                  className="w-full text-left p-3.5"
                >
                  <h3 className="font-display font-bold text-base text-slate-900 group-hover:text-blue-700 transition-colors">
                    {featuredWebsite.title}
                  </h3>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="font-display font-extrabold text-base text-blue-600 tabular-nums">
                      {formatRupiah(featuredWebsite.price)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {featuredWebsite.rating}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                    Solusi Website Bisnis & Toko Online siap pakai
                  </p>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenSellWebsite}
            className="w-full p-3.5 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-slate-950 flex items-center justify-between gap-3 text-left transition-colors"
          >
            <div>
              <p className="font-display font-bold text-sm leading-tight">
                Jual Website Anda Sekarang!
              </p>
              <p className="text-[11px] text-slate-800 mt-0.5">
                Dapatkan penghasilan dari aset digital Anda.
              </p>
            </div>
            <ArrowRight className="w-5 h-5 shrink-0" />
          </button>
        </div>
      </section>

      {/* Row 4: NEXIO Shorts Strip */}
      <section className="rounded-2xl bg-[#0B0C0E] text-white p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center">
              <Play className="w-4 h-4 fill-slate-950 ml-0.5" />
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl">
              NEXIO <span className="text-amber-400">Shorts</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('shorts')}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 whitespace-nowrap"
          >
            Buka Feed Shorts
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {shorts.slice(0, 3).map((short) => {
            const isLiked = likedShortIds.includes(short.id);
            return (
              <div
                key={short.id}
                className="relative aspect-[9/14] rounded-xl overflow-hidden bg-slate-900 group border border-white/10"
              >
                <button
                  type="button"
                  onClick={() => onOpenShort(short.id)}
                  className="absolute inset-0 w-full h-full text-left"
                  aria-label={`Tonton ${short.caption}`}
                >
                  {short.mediaUrl && short.mediaType === 'image' ? (
                    <img
                      src={short.mediaUrl}
                      alt={short.caption}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ShortArtwork variant={short.artwork} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/20" />
                </button>

                {/* Right Vertical Action Rail */}
                <div className="absolute right-2 bottom-14 z-10 flex flex-col items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleLikeShort(short.id)}
                    aria-label="Sukai video"
                    className="flex flex-col items-center gap-0.5 text-white"
                  >
                    <Heart
                      className={`w-5 h-5 transition-transform active:scale-125 ${
                        isLiked ? 'fill-red-500 text-red-500' : 'fill-white/20 text-white'
                      }`}
                    />
                    <span className="text-[10px] font-semibold tabular-nums">
                      {formatCompactCount(short.likes + (isLiked ? 1 : 0))}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenShort(short.id)}
                    aria-label="Buka komentar"
                    className="flex flex-col items-center gap-0.5 text-white"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span className="text-[10px] font-semibold tabular-nums">
                      {short.comments.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenShort(short.id)}
                    aria-label="Bagikan video"
                    className="flex flex-col items-center gap-0.5 text-white"
                  >
                    <Share2 className="w-5 h-5" />
                    <span className="text-[10px] font-semibold tabular-nums">
                      {formatCompactCount(short.shares)}
                    </span>
                  </button>
                </div>

                {/* Bottom Caption */}
                <button
                  type="button"
                  onClick={() => onOpenShort(short.id)}
                  className="absolute left-2.5 right-11 bottom-2.5 z-10 text-left"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                    <Play className="w-3 h-3 fill-amber-300 shrink-0" />
                    <span className="tabular-nums">{short.viewsLabel}</span>
                    <span className="truncate">{short.handle}</span>
                  </div>
                  <p className="text-xs font-semibold text-white line-clamp-2 mt-0.5 leading-snug">
                    {short.caption}
                  </p>
                  <p className="text-[10px] text-slate-300 truncate mt-0.5">
                    {short.hashtags.join(' ')}
                  </p>
                </button>
              </div>
            );
          })}

          {/* Partner E-Wallet Top Up Card (replaces static DANA banner with interactive Top Up) */}
          <div className="relative aspect-[9/14] rounded-xl overflow-hidden bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#0369A1] p-4 flex flex-col justify-between text-white border border-sky-300/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-white text-sky-600 flex items-center justify-center font-extrabold text-xs">
                  N
                </div>
                <span className="font-display font-bold text-sm">NEXIO Pay</span>
              </div>
              <span className="text-[10px] text-sky-100 font-medium">Partner</span>
            </div>

            <div className="space-y-2 my-auto">
              <p className="font-display font-bold text-lg sm:text-xl leading-tight">
                Bayar Apa Saja Lebih Mudah Pakai Saldo Instan
              </p>
              <p className="text-xs text-sky-100 leading-relaxed">
                Top up saldo cepat dan aman cukup via QRIS resmi admin tanpa antre.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenWalletAction('topup')}
              className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-md"
            >
              Top Up Sekarang
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Editorial Feature Spotlight — Inviting Try-It Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            onSelectCategory('website-hosting');
            const el = document.getElementById('produk-unggulan-section');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="group relative overflow-hidden rounded-2xl bg-[#0E1014] border border-white/10 hover:border-amber-400/50 text-left h-44 sm:h-48 transition-all"
        >
          <img
            src={nexioWebHosting}
            alt="Web Hosting dan File Website Siap Pakai"
            className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0E] via-[#0B0C0E]/55 to-transparent" />
          <div className="relative z-10 h-full p-4 flex flex-col justify-end gap-1">
            <span className="text-[11px] font-bold text-amber-300">Web Hosting</span>
            <h3 className="font-display font-bold text-base text-white leading-snug">
              Website &amp; File Dikirim Langsung oleh Admin
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-200 group-hover:text-amber-300 mt-0.5">
              Lihat Paket <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('kerja')}
          className="group relative overflow-hidden rounded-2xl bg-[#0E1014] border border-white/10 hover:border-amber-400/50 text-left h-44 sm:h-48 transition-all"
        >
          <img
            src={nexioKerjaCollab}
            alt="Fitur Kerja Bos dan Pegawai"
            className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0E] via-[#0B0C0E]/55 to-transparent" />
          <div className="relative z-10 h-full p-4 flex flex-col justify-end gap-1">
            <span className="text-[11px] font-bold text-amber-300">Kerja Bos &amp; Pegawai</span>
            <h3 className="font-display font-bold text-base text-white leading-snug">
              Buka Lowongan Rp 10rb, Chat &amp; Gaji via Dompet
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-200 group-hover:text-amber-300 mt-0.5">
              Masuk Ruang Kerja <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('reward')}
          className="group relative overflow-hidden rounded-2xl bg-[#0E1014] border border-white/10 hover:border-amber-400/50 text-left h-44 sm:h-48 transition-all"
        >
          <img
            src={nexioRewardsGold}
            alt="Program Reward dan Monetisasi Kreator"
            className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0E] via-[#0B0C0E]/55 to-transparent" />
          <div className="relative z-10 h-full p-4 flex flex-col justify-end gap-1">
            <span className="text-[11px] font-bold text-amber-300">Reward &amp; Kreator</span>
            <h3 className="font-display font-bold text-base text-white leading-snug">
              Check-in Harian, Misi &amp; Bagi Hasil Iklan
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-200 group-hover:text-amber-300 mt-0.5">
              Ambil Reward <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>
      </section>

      {/* Row 5: Lowongan Kerja + Promo & Event + Pembayaran Promosi */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Lowongan Kerja (Freelance) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-amber-500" />
                <h2 className="font-display font-bold text-base text-slate-900">
                  Lowongan Kerja (Freelance)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('kerja')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap"
              >
                Lihat Semua
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredJobs.slice(0, 3).map((job) => {
                const JobIcon =
                  job.iconType === 'web'
                    ? Code2
                    : job.iconType === 'design'
                    ? Palette
                    : Video;
                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => onOpenJob(job)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-lg px-1.5 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                        <JobIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{job.title}</p>
                        <p className="text-xs font-semibold text-emerald-700 tabular-nums mt-0.5">
                          {job.budgetLabel}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
                      <span>{job.postedAgo}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Promo & Event */}
        <div className="lg:col-span-4 rounded-2xl bg-gradient-to-br from-[#4F46E5] via-[#3730A3] to-[#1E1B4B] text-white p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-indigo-200">Promo & Event</span>
            </div>
            <h2 className="font-display font-extrabold text-xl leading-tight">
              Flash Sale Produk Digital
            </h2>
            <p className="text-xs text-indigo-100">Diskon hingga</p>
            <div className="flex items-center gap-3 pt-1">
              <span className="font-display font-extrabold text-3xl text-amber-400 tabular-nums">
                80%
              </span>
              <button
                type="button"
                onClick={() => {
                  onToggleFlashSale(true);
                  const el = document.getElementById('produk-unggulan-section');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-3.5 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              >
                Belanja Sekarang
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <FlashSaleArtwork />
        </div>

        {/* Pembayaran Promosi */}
        <div className="lg:col-span-4 rounded-2xl bg-[#111216] text-white p-4 sm:p-5 flex items-center justify-between gap-3 border border-white/10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-semibold text-amber-300">Pembayaran Promosi</span>
            </div>
            <h2 className="font-display font-bold text-lg leading-tight">
              Promosikan Produkmu!
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tingkatkan penjualan dengan iklan berbayar di NEXIO.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenPromoAd}
                className="px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                Pasang Iklan Sekarang
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <PromoChartArtwork />
        </div>
      </section>
    </div>
  );
};
