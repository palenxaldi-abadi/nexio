import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileCode2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
  Star,
  ShieldCheck,
  TrendingUp,
  Globe,
} from 'lucide-react';
import { CartItem, OrderRecord, ProductItem } from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';
import { ProductArtwork } from './Artworks';
import { ProductMediaSlider } from './ProductMediaSlider';

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

interface ProductDetailModalProps {
  product: ProductItem | null;
  isPurchased?: boolean;
  onDownloadFile?: (product: ProductItem) => void;
  onClose: () => void;
  onAddToCart: (product: ProductItem) => void;
  onBuyNow: (product: ProductItem) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isPurchased = false,
  onDownloadFile,
  onClose,
  onAddToCart,
  onBuyNow,
}) => {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] sm:max-w-xl rounded-none sm:rounded-2xl overflow-hidden shadow-2xl flex flex-col">
        {/* Android-friendly single-product focus top bar */}
        <div className="h-13 px-3 border-b border-slate-100 bg-white flex items-center justify-between gap-2 shrink-0 sm:hidden">
          <button
            type="button"
            onClick={onClose}
            aria-label="Kembali ke daftar produk"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-900 flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <p className="text-xs font-bold text-slate-900 truncate">
            {product.categoryLabel}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="w-9 h-9 rounded-full text-slate-500 hover:bg-slate-100 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable focused single-product content */}
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <div className="relative bg-slate-950">
            <ProductMediaSlider
              product={product}
              aspectClass="aspect-[4/3] sm:aspect-auto sm:h-64"
              showThumbnails
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail produk"
              className="hidden sm:flex absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/65 text-white items-center justify-center hover:bg-black/85"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{product.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{product.seller}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-amber-600 font-semibold tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {product.rating} ({product.reviewsCount})
                </span>
              </div>
              <h3 className="font-display font-bold text-lg sm:text-xl text-slate-900 leading-snug mt-1.5">
                {product.title}
              </h3>
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl font-extrabold text-slate-950 tabular-nums">
                {formatRupiah(product.price)}
              </span>
              {product.originalPrice && (
                <span className="text-sm text-slate-400 line-through tabular-nums">
                  {formatRupiah(product.originalPrice)}
                </span>
              )}
              {product.discountPercent && product.discountPercent > 0 && (
                <span className="px-2 py-0.5 rounded bg-red-50 text-red-600 text-[11px] font-bold tabular-nums">
                  -{product.discountPercent}%
                </span>
              )}
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

            {product.deliverableFile && (
              <div
                className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
                  isPurchased
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold flex items-center gap-1.5 ${
                      isPurchased ? 'text-emerald-800' : 'text-amber-900'
                    }`}
                  >
                    <FileCode2 className="w-4 h-4 shrink-0" />
                    {isPurchased ? 'Sudah Dibeli · File Web Siap Diunduh' : 'Termasuk File Web Digital'}
                  </p>
                  <p className="text-[11px] text-slate-700 truncate mt-0.5">
                    {product.deliverableFile.fileName} ({formatFileSize(product.deliverableFile.sizeBytes)})
                  </p>
                </div>
                {isPurchased && onDownloadFile && (
                  <button
                    type="button"
                    onClick={() => onDownloadFile(product)}
                    className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                )}
              </div>
            )}

            <div className="bg-slate-50 rounded-xl p-3.5 space-y-2 border border-slate-100">
              <p className="text-xs font-semibold text-slate-800">Keunggulan Produk</p>
              <ul className="space-y-1.5">
                {product.features.map((feat) => (
                  <li key={feat} className="text-xs text-slate-600 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Sticky thumb-friendly Android bottom action bar */}
        <div className="px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:p-4 border-t border-slate-200 bg-white flex items-center gap-2.5 shrink-0 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
          <button
            type="button"
            onClick={() => {
              onAddToCart(product);
              onClose();
            }}
            className="flex-1 h-12 sm:h-11 rounded-xl border border-slate-300 text-slate-900 font-semibold text-sm hover:bg-slate-50 transition-colors"
          >
            + Keranjang
          </button>
          {isPurchased && product.deliverableFile && onDownloadFile ? (
            <button
              type="button"
              onClick={() => onDownloadFile(product)}
              className="flex-[1.3] h-12 sm:h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Download File
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onBuyNow(product);
                onClose();
              }}
              className="flex-[1.3] h-12 sm:h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors"
            >
              Beli Sekarang
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  walletBalance: number;
  appliedPromoCode: string | null;
  onApplyPromoCode: (code: string) => void;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: (method: 'saldo' | 'qris') => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  walletBalance,
  appliedPromoCode,
  onApplyPromoCode,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}) => {
  const [promoInput, setPromoInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'saldo' | 'qris'>('saldo');

  if (!open) return null;

  const subtotal = items.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const discount = appliedPromoCode === 'NEXIO80' ? Math.round(subtotal * 0.25) : 0;
  const total = Math.max(0, subtotal - discount);
  const insufficientSaldo = paymentMethod === 'saldo' && walletBalance < total;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-slate-900" />
            <h2 className="font-display font-bold text-lg text-slate-900">Keranjang & Checkout</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="font-semibold text-slate-900">Keranjang masih kosong</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Pilih hosting, template website, atau produk digital unggulan dari halaman utama.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex gap-3 p-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-100">
                      <ProductArtwork variant={product.artwork} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {product.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {formatRupiah(product.price)}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <div className="inline-flex items-center border border-slate-200 rounded-lg">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, -1)}
                            aria-label="Kurangi jumlah"
                            className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, 1)}
                            aria-label="Tambah jumlah"
                            className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label="Hapus item"
                          className="text-slate-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="pt-2">
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Kode Promo (coba: NEXIO80)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Masukkan kode promo"
                    className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => onApplyPromoCode(promoInput)}
                    className="px-4 h-10 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
                  >
                    Pakai
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold text-slate-700">Metode Pembayaran</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('saldo')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      paymentMethod === 'saldo'
                        ? 'border-amber-500 bg-amber-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900">Saldo NEXIO</p>
                    <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                      {formatRupiah(walletBalance)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('qris')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      paymentMethod === 'qris'
                        ? 'border-amber-500 bg-amber-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900">QRIS / DANA</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">Bayar instan otomatis</p>
                  </button>
                </div>
                {insufficientSaldo && (
                  <p className="text-xs text-red-600 font-medium">
                    Saldo NEXIO belum cukup. Silakan Top Up atau gunakan QRIS / DANA.
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRupiah(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Diskon Promo ({appliedPromoCode})</span>
                  <span className="tabular-nums">-{formatRupiah(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1">
                <span>Total Bayar</span>
                <span className="tabular-nums">{formatRupiah(total)}</span>
              </div>
            </div>
            <button
              type="button"
              disabled={insufficientSaldo}
              onClick={() => onCheckout(paymentMethod)}
              className="w-full h-12 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-bold text-sm transition-colors flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              Bayar Sekarang
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

interface SellWebsiteModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitWebsite: (data: { title: string; price: number; description: string }) => void;
}

export const SellWebsiteModal: React.FC<SellWebsiteModalProps> = ({
  open,
  onClose,
  onSubmitWebsite,
}) => {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('500000');
  const [description, setDescription] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(50000, Number(price) || 500000);
    if (!title.trim()) return;
    onSubmitWebsite({
      title: title.trim(),
      price: numericPrice,
      description:
        description.trim() ||
        'Website siap pakai lengkap dengan desain responsif dan optimasi kecepatan.',
    });
    setTitle('');
    setPrice('500000');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-600" />
            <h3 className="font-display font-bold text-lg text-slate-900">
              Jual Website Anda Sekarang
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Nama Website / Template
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Landing Page Travel Modern"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Harga Jual (Rp)
            </label>
            <input
              type="number"
              min={50000}
              step={10000}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Deskripsi Singkat
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan fitur utama dan teknologi yang dipakai..."
              className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors"
          >
            Publikasikan ke Marketplace
          </button>
        </form>
      </div>
    </div>
  );
};

interface PromoAdModalProps {
  open: boolean;
  walletBalance: number;
  onClose: () => void;
  onLaunchAd: (campaignTitle: string, cost: number) => void;
}

export const PromoAdModal: React.FC<PromoAdModalProps> = ({
  open,
  walletBalance,
  onClose,
  onLaunchAd,
}) => {
  const [campaignTitle, setCampaignTitle] = useState('');
  const [selectedBudget, setSelectedBudget] = useState(15000);

  if (!open) return null;

  const tiers = [
    { cost: 15000, label: 'Starter · 3 Hari', reach: '± 2.500 tayangan' },
    { cost: 35000, label: 'Populer · 7 Hari', reach: '± 8.000 tayangan' },
    { cost: 75000, label: 'Bisnis · 14 Hari', reach: '± 22.000 tayangan' },
  ];

  const canPay = walletBalance >= selectedBudget && campaignTitle.trim().length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#121316] text-white border border-white/10 w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-400" />
            <h3 className="font-display font-bold text-lg">Pasang Iklan NEXIO</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal promosi"
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Nama Produk atau Layanan yang Dipromosikan
            </label>
            <input
              type="text"
              value={campaignTitle}
              onChange={(e) => setCampaignTitle(e.target.value)}
              placeholder="Contoh: Jasa Pembuatan Web UMKM"
              className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-300">Pilih Paket Boost</p>
            {tiers.map((t) => (
              <button
                key={t.cost}
                type="button"
                onClick={() => setSelectedBudget(t.cost)}
                className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-colors ${
                  selectedBudget === t.cost
                    ? 'border-amber-400 bg-amber-400/15'
                    : 'border-white/10 bg-white/5 hover:border-white/25'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-white">{t.label}</p>
                  <p className="text-xs text-slate-400">{t.reach}</p>
                </div>
                <span className="font-bold text-amber-400 text-sm tabular-nums">
                  {formatRupiah(t.cost)}
                </span>
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-400 tabular-nums">
            Saldo tersedia: <strong className="text-white">{formatRupiah(walletBalance)}</strong>
          </p>

          <button
            type="button"
            disabled={!canPay}
            onClick={() => {
              onLaunchAd(campaignTitle.trim(), selectedBudget);
              setCampaignTitle('');
              onClose();
            }}
            className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-bold text-sm transition-colors"
          >
            Aktifkan Iklan Sekarang
          </button>
        </div>
      </div>
    </div>
  );
};

interface CheckoutSuccessModalProps {
  order: OrderRecord | null;
  onClose: () => void;
  onDownloadItem: (productId: string, fileName?: string, downloadToken?: string) => void;
}

export const CheckoutSuccessModal: React.FC<CheckoutSuccessModalProps> = ({
  order,
  onClose,
  onDownloadItem,
}) => {
  if (!order) return null;
  const downloadableItems = (order.items ?? []).filter((item) => item.fileName);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#111216] text-white border border-emerald-500/35 w-full max-w-md rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-white">Pembayaran Berhasil!</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {order.productTitle} · {formatRupiah(order.amount)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {downloadableItems.length > 0 ? (
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-amber-300">
              File Web / Produk Digital Anda sudah terbuka & siap diunduh:
            </p>
            {downloadableItems.map((item) => (
              <div
                key={item.productId}
                className="p-3 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{item.title}</p>
                  <p className="text-[11px] text-emerald-300 truncate">{item.fileName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDownloadItem(item.productId, item.fileName, item.downloadToken)}
                  className="h-9 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </div>
            ))}
          </div>
        ) : order.isWebHosting || order.status === 'Diproses' ? (
          <p className="text-xs text-slate-300 leading-relaxed">
            Pesanan Web Hosting Anda sedang <strong className="text-amber-300">diproses oleh admin</strong>. File website, domain, dan info hosting akan dikirim langsung ke menu <strong className="text-white">Pesanan Saya</strong>. Anda juga dapat mengirim nama domain atau catatan kebutuhan dari sana.
          </p>
        ) : (
          <p className="text-xs text-slate-300">
            Pesanan Anda tercatat di menu Pesanan Saya dan +150 Poin Reward telah ditambahkan.
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
        >
          Selesai
        </button>
      </div>
    </div>
  );
};

