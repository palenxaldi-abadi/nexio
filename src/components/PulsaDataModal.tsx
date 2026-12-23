import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Contact,
  CreditCard,
  Info,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import {
  AuthUser,
  DataQuotaRange,
  TelecomOperator,
  TelecomPackage,
  TelecomPackageType,
} from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';

interface PulsaDataModalProps {
  open: boolean;
  onClose: () => void;
  packages: TelecomPackage[];
  walletBalance: number;
  currentUser: AuthUser | null;
  initialTab?: TelecomPackageType;
  onPurchase: (
    pkg: TelecomPackage,
    phoneNumber: string,
    operator: string,
    method: 'saldo' | 'qris'
  ) => Promise<boolean>;
}

interface OperatorMeta {
  name: Exclude<TelecomOperator, 'Semua'>;
  shortCode: string;
  badgeClass: string;
}

const OPERATOR_META_MAP: Record<Exclude<TelecomOperator, 'Semua'>, OperatorMeta> = {
  Telkomsel: { name: 'Telkomsel', shortCode: 'T', badgeClass: 'bg-red-600 text-white' },
  Indosat: { name: 'Indosat', shortCode: 'I', badgeClass: 'bg-amber-500 text-slate-950' },
  XL: { name: 'XL', shortCode: 'XL', badgeClass: 'bg-blue-700 text-white' },
  Axis: { name: 'Axis', shortCode: 'AX', badgeClass: 'bg-purple-600 text-white' },
  Tri: { name: 'Tri', shortCode: '3', badgeClass: 'bg-orange-500 text-white' },
  Smartfren: { name: 'Smartfren', shortCode: 'SF', badgeClass: 'bg-pink-600 text-white' },
};

function detectOperator(rawPhone: string): OperatorMeta | null {
  const digits = rawPhone.replace(/[^0-9]/g, '');
  const normalized = digits.startsWith('62') ? '0' + digits.slice(2) : digits;
  if (normalized.length < 4) return null;
  const p4 = normalized.slice(0, 4);
  if (/^(0811|0812|0813|0821|0822|0823|0851|0852|0853)$/.test(p4)) {
    return OPERATOR_META_MAP.Telkomsel;
  }
  if (/^(0814|0815|0816|0855|0856|0857|0858)$/.test(p4)) {
    return OPERATOR_META_MAP.Indosat;
  }
  if (/^(0817|0818|0819|0859|0877|0878)$/.test(p4)) {
    return OPERATOR_META_MAP.XL;
  }
  if (/^(0831|0832|0833|0838)$/.test(p4)) {
    return OPERATOR_META_MAP.Axis;
  }
  if (/^(0895|0896|0897|0898|0899)$/.test(p4)) {
    return OPERATOR_META_MAP.Tri;
  }
  if (/^(0881|0882|0883|0884|0885|0886|0887|0888|0889)$/.test(p4)) {
    return OPERATOR_META_MAP.Smartfren;
  }
  return null;
}

function formatPhoneDisplay(raw: string): string {
  const d = raw.replace(/[^0-9]/g, '').slice(0, 14);
  if (d.length <= 4) return d;
  if (d.length <= 8) return `${d.slice(0, 4)} ${d.slice(4)}`;
  return `${d.slice(0, 4)} ${d.slice(4, 8)} ${d.slice(8)}`;
}

function parseQuotaRangeMatch(pkg: TelecomPackage, range: DataQuotaRange | 'all'): boolean {
  if (range === 'all') return true;
  const gb = pkg.quotaGb ?? 0;
  if (range === 'lt1') return gb > 0 && gb < 1;
  if (range === '1to5') return gb >= 1 && gb <= 5;
  if (range === '6to10') return gb > 5 && gb <= 10;
  if (range === 'gt10') return gb > 10;
  return true;
}

const DATA_FILTERS: { id: DataQuotaRange | 'all'; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'lt1', label: '< 1GB' },
  { id: '1to5', label: '1GB - 5GB' },
  { id: '6to10', label: '6GB - 10GB' },
  { id: 'gt10', label: '> 10GB' },
];

export const PulsaDataModal: React.FC<PulsaDataModalProps> = ({
  open,
  onClose,
  packages,
  walletBalance,
  currentUser,
  initialTab = 'data',
  onPurchase,
}) => {
  const [activeTab, setActiveTab] = useState<TelecomPackageType>(initialTab);
  const [phoneInput, setPhoneInput] = useState('');
  const [quotaFilter, setQuotaFilter] = useState<DataQuotaRange | 'all'>('all');
  const [showOperatorFilter, setShowOperatorFilter] = useState(false);
  const [manualOperator, setManualOperator] = useState<TelecomOperator>('Semua');
  const [selectedPkg, setSelectedPkg] = useState<TelecomPackage | null>(null);
  const [payMethod, setPayMethod] = useState<'saldo' | 'qris'>('saldo');
  const [submitting, setSubmitting] = useState(false);
  const [postpaidInfoOpen, setPostpaidInfoOpen] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setSelectedPkg(null);
    setInlineError(null);
    if (!phoneInput && currentUser?.phone) {
      setPhoneInput(currentUser.phone);
    }
  }, [open, initialTab, currentUser?.phone, phoneInput]);

  const detectedOp = useMemo(() => detectOperator(phoneInput), [phoneInput]);
  const activeOpName =
    manualOperator !== 'Semua' ? manualOperator : detectedOp?.name ?? 'Semua Operator';

  const activePackages = useMemo(() => {
    return packages
      .filter((p) => p.active !== false && p.type === activeTab)
      .filter((p) => {
        if (manualOperator !== 'Semua') {
          return p.operator === 'Semua' || p.operator === manualOperator;
        }
        if (detectedOp) {
          return p.operator === 'Semua' || p.operator === detectedOp.name;
        }
        return true;
      })
      .filter((p) => (activeTab === 'data' ? parseQuotaRangeMatch(p, quotaFilter) : true))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99) || a.price - b.price);
  }, [packages, activeTab, manualOperator, detectedOp, quotaFilter]);

  if (!open) return null;

  const cleanDigits = phoneInput.replace(/[^0-9]/g, '');
  const isPhoneValid = cleanDigits.length >= 9 && cleanDigits.length <= 15;

  const handleOpenPackage = (pkg: TelecomPackage) => {
    setInlineError(null);
    setSelectedPkg(pkg);
    setPayMethod(walletBalance >= pkg.price ? 'saldo' : 'qris');
  };

  const handleConfirmPurchase = async () => {
    if (!selectedPkg || submitting) return;
    if (!isPhoneValid) {
      setInlineError('Masukkan nomor HP tujuan yang valid terlebih dahulu (min. 9 digit).');
      return;
    }
    if (payMethod === 'saldo' && walletBalance < selectedPkg.price) {
      setInlineError('Saldo NEXIO belum cukup. Pilih metode QRIS / DANA atau Top Up dulu.');
      return;
    }
    setInlineError(null);
    setSubmitting(true);
    try {
      const ok = await onPurchase(selectedPkg, cleanDigits, activeOpName, payMethod);
      if (ok) {
        setSelectedPkg(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4">
      <div className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-lg sm:rounded-3xl bg-[#F4F6FA] text-slate-900 flex flex-col overflow-hidden shadow-2xl">
        {/* Top Blue Header Band (DANA-inspired clarity harmonized cleanly) */}
        <div className="bg-gradient-to-b from-[#0E88F0] to-[#1296FF] text-white px-4 pt-3.5 pb-4 space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Kembali"
              className="w-9 h-9 -ml-1.5 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="font-display font-bold text-lg flex-1">Pulsa & Data</h2>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm tabular-nums">
              {formatRupiah(walletBalance)}
            </span>
          </div>

          {/* Phone Number Card */}
          <div className="rounded-2xl bg-white text-slate-900 shadow-md overflow-hidden">
            <div className="flex items-center gap-3 px-3.5 py-3">
              {/* Auto-detected Operator Emblem */}
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0 ${
                  detectedOp ? detectedOp.badgeClass : 'bg-sky-100 text-sky-600'
                }`}
                title={detectedOp ? detectedOp.name : 'Deteksi otomatis dari nomor'}
              >
                {detectedOp ? detectedOp.shortCode : <Smartphone className="w-5 h-5" />}
              </div>

              <div className="flex-1 min-w-0">
                <label
                  htmlFor="nexio-pulsa-phone"
                  className="text-[11px] font-medium text-slate-500 block leading-tight"
                >
                  {detectedOp ? `Nomor ${detectedOp.name}` : 'Nomor HP Tujuan'}
                </label>
                <input
                  id="nexio-pulsa-phone"
                  type="tel"
                  inputMode="numeric"
                  value={formatPhoneDisplay(phoneInput)}
                  onChange={(e) => {
                    setPhoneInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 14));
                    setInlineError(null);
                  }}
                  placeholder="08xx xxxx xxxx"
                  className="w-full font-display font-extrabold text-xl sm:text-2xl tracking-tight text-slate-900 placeholder:text-slate-300 bg-transparent focus:outline-none tabular-nums"
                />
              </div>

              {phoneInput && (
                <button
                  type="button"
                  onClick={() => setPhoneInput('')}
                  aria-label="Hapus nomor"
                  className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (currentUser?.phone) {
                    setPhoneInput(currentUser.phone);
                  } else {
                    setPhoneInput('082129843657');
                  }
                }}
                title={currentUser?.phone ? 'Gunakan nomor akun saya' : 'Isi contoh nomor'}
                className="w-9 h-9 pl-2 border-l border-slate-200 text-sky-600 hover:text-sky-700 flex items-center justify-center shrink-0"
              >
                <Contact className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPostpaidInfoOpen(true)}
              className="w-full px-3.5 py-2 bg-[#EEF6FF] hover:bg-[#E1F0FF] border-t border-sky-100 flex items-center justify-between text-xs font-semibold text-[#0E74C9] transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                Bayar tagihan Pascabayar
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Pulsa / Data Segmented Switch */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-black/15">
            <button
              type="button"
              onClick={() => setActiveTab('pulsa')}
              className={`h-9 rounded-lg text-sm font-bold transition-all ${
                activeTab === 'pulsa'
                  ? 'bg-[#3BA9FF] text-white shadow-sm'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              Pulsa
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('data')}
              className={`h-9 rounded-lg text-sm font-bold transition-all ${
                activeTab === 'data'
                  ? 'bg-[#3BA9FF] text-white shadow-sm'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              Data
            </button>
          </div>
        </div>

        {/* Scrollable Package Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3">
          {/* DATA FILTER BAR (wrapped neatly so zero horizontal scroll on phones!) */}
          {activeTab === 'data' && (
            <>
              <div className="rounded-2xl bg-white border border-slate-200/80 p-2.5 space-y-2 shadow-sm">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowOperatorFilter((s) => !s)}
                    aria-label="Filter operator"
                    className={`h-8 px-2.5 rounded-full border inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
                      showOperatorFilter || manualOperator !== 'Semua'
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </button>
                  {DATA_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setQuotaFilter(f.id)}
                      className={`h-8 px-3 rounded-full border text-[11px] font-semibold transition-colors ${
                        quotaFilter === f.id
                          ? 'bg-sky-600 border-sky-600 text-white font-bold'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-sky-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {showOperatorFilter && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                    {(
                      ['Semua', 'Telkomsel', 'Indosat', 'XL', 'Axis', 'Tri', 'Smartfren'] as const
                    ).map((op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setManualOperator(op)}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
                          manualOperator === op
                            ? 'bg-amber-400 text-slate-950 font-bold'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Operator Promo Banner */}
              <button
                type="button"
                onClick={() => {
                  setQuotaFilter('all');
                  setManualOperator('Semua');
                }}
                className="w-full rounded-2xl bg-white border border-slate-200/80 p-3 flex items-center justify-between gap-3 text-left shadow-sm hover:border-sky-300 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-extrabold text-sm ${
                      detectedOp ? detectedOp.badgeClass : 'bg-sky-600 text-white'
                    }`}
                  >
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-slate-900 truncate">
                      Pilihan paket data lain
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Cek penawaran terbaik dari {activeOpName}
                    </p>
                  </div>
                </div>
                <span className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>
            </>
          )}

          {/* EMPTY STATE */}
          {activePackages.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
              <p className="font-display font-bold text-sm text-slate-900">
                Belum ada paket pada filter ini
              </p>
              <p className="text-xs text-slate-500">
                Coba ubah filter kuota/operator atau tambahkan paket baru melalui Konsol Admin.
              </p>
              {(quotaFilter !== 'all' || manualOperator !== 'Semua') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuotaFilter('all');
                    setManualOperator('Semua');
                  }}
                  className="mt-2 h-8 px-3.5 rounded-full bg-sky-600 text-white text-xs font-bold"
                >
                  Tampilkan Semua Paket
                </button>
              )}
            </div>
          ) : activeTab === 'pulsa' ? (
            /* PULSA 2-COLUMN GRID */
            <div className="rounded-2xl bg-white border border-slate-200/80 p-3 shadow-sm">
              <div className="grid grid-cols-2 gap-2.5">
                {activePackages.map((pkg) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => handleOpenPackage(pkg)}
                    className="rounded-xl border border-slate-200 hover:border-sky-500 hover:bg-sky-50/40 p-3.5 text-left transition-all flex flex-col justify-between min-h-[106px] active:scale-[0.98]"
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="font-display font-bold text-xl text-slate-900 leading-none">
                        {pkg.label}
                      </span>
                      {pkg.tag && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                          {pkg.tag}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 my-2">
                      {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                        <span className="text-[11px] text-slate-400 line-through tabular-nums">
                          Rp{pkg.originalPrice.toLocaleString('id-ID')}
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium">
                        {pkg.validityLabel}
                      </span>
                    </div>

                    <span className="font-display font-extrabold text-base text-[#0E88F0] tabular-nums leading-none">
                      Rp{pkg.price.toLocaleString('id-ID')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* DATA VERTICAL PACKAGE LIST */
            <div className="space-y-2.5">
              {activePackages.map((pkg) => (
                <div
                  key={pkg.id}
                  onClick={() => handleOpenPackage(pkg)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') handleOpenPackage(pkg);
                  }}
                  className="rounded-2xl bg-white border border-slate-200/80 hover:border-sky-500 p-4 shadow-sm cursor-pointer transition-all space-y-2.5 active:scale-[0.99]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display font-bold text-lg text-slate-900 leading-tight">
                        {pkg.label}{' '}
                        <span className="text-slate-300 font-normal">·</span>{' '}
                        {pkg.validityLabel}
                      </p>
                      <p className="text-xs text-slate-500 mt-1 truncate">{pkg.subtitle}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-display font-extrabold text-lg text-[#0E88F0] tabular-nums leading-tight">
                        Rp{pkg.price.toLocaleString('id-ID')}
                      </p>
                      {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                        <p className="text-xs text-slate-400 line-through tabular-nums mt-0.5">
                          Rp{pkg.originalPrice.toLocaleString('id-ID')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
                        {pkg.tag || 'Kuota Utama'}
                      </span>
                      {pkg.operator !== 'Semua' && (
                        <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[10px] font-semibold">
                          {pkg.operator}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-[#0E88F0]">Lihat detail</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* PACKAGE DETAIL & CHECKOUT BOTTOM SHEET */}
        {selectedPkg && (
          <div
            onClick={() => setSelectedPkg(null)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white text-slate-900 p-5 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-[10px] font-bold uppercase">
                    {selectedPkg.type === 'data' ? 'Paket Data' : 'Pulsa Reguler'} ·{' '}
                    {selectedPkg.operator === 'Semua' ? activeOpName : selectedPkg.operator}
                  </span>
                  <h3 className="font-display font-bold text-lg text-slate-900 mt-1.5">
                    {selectedPkg.label} · {selectedPkg.validityLabel}
                  </h3>
                  <p className="text-xs text-slate-500">{selectedPkg.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPkg(null)}
                  className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedPkg.description && (
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 rounded-xl p-3 border border-slate-100">
                  {selectedPkg.description}
                </p>
              )}

              {selectedPkg.benefits && selectedPkg.benefits.length > 0 && (
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {selectedPkg.benefits.map((b, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between text-xs">
                <div>
                  <p className="text-slate-500">Nomor Tujuan</p>
                  <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                    {phoneInput ? formatPhoneDisplay(phoneInput) : 'Belum diisi'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-slate-500">Harga</p>
                  <p className="font-display font-extrabold text-base text-[#0E88F0] tabular-nums">
                    {formatRupiah(selectedPkg.price)}
                  </p>
                </div>
              </div>

              {/* Payment Method */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPayMethod('saldo');
                    setInlineError(null);
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    payMethod === 'saldo'
                      ? 'border-sky-600 bg-sky-50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Wallet className="w-4 h-4 text-sky-600" />
                    Saldo NEXIO
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    {formatRupiah(walletBalance)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPayMethod('qris');
                    setInlineError(null);
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    payMethod === 'qris'
                      ? 'border-sky-600 bg-sky-50'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <QrCode className="w-4 h-4 text-sky-600" />
                    QRIS / DANA
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Bayar Instan</p>
                </button>
              </div>

              {inlineError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium">
                  {inlineError}
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmPurchase}
                className="w-full h-11 rounded-xl bg-[#0E88F0] hover:bg-[#0A75D1] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                {submitting
                  ? 'Memproses Pembelian...'
                  : `Bayar Sekarang · ${formatRupiah(selectedPkg.price)}`}
              </button>
              <p className="text-[11px] text-center text-slate-500">
                Bonus +50 Poin Reward otomatis masuk setelah transaksi berhasil.
              </p>
            </div>
          </div>
        )}

        {/* Postpaid / Pascabayar Info Modal */}
        {postpaidInfoOpen && (
          <div
            onClick={() => setPostpaidInfoOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-white text-slate-900 p-5 space-y-3 shadow-2xl"
            >
              <div className="flex items-center gap-2 text-[#0E88F0]">
                <Info className="w-5 h-5" />
                <h3 className="font-display font-bold text-base text-slate-900">
                  Tagihan Pascabayar
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Layanan cek & bayar tagihan pascabayar (Halo, Matrix, XL Prioritas) dapat diakses
                melalui menu Dompet NEXIO atau hubungi layanan dukungan jika membutuhkan aktivasi
                pembayaran bulanan otomatis.
              </p>
              <button
                type="button"
                onClick={() => setPostpaidInfoOpen(false)}
                className="w-full h-9 rounded-xl bg-[#0E88F0] text-white font-bold text-xs"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
