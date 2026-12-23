import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ImagePlus,
  QrCode,
  Save,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { PlatformSettings, WalletTopUpRequest } from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';

interface AdminWalletTopUpSectionProps {
  token: string;
  settings: PlatformSettings;
  requests: WalletTopUpRequest[];
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export const AdminWalletTopUpSection: React.FC<AdminWalletTopUpSectionProps> = ({
  token,
  settings,
  requests,
  onRefresh,
  notify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [merchantName, setMerchantName] = useState(
    settings.walletQrisMerchantName || 'NEXIO Digital'
  );
  const [instructions, setInstructions] = useState(
    settings.walletQrisInstructions ||
      'Scan QRIS di atas, bayar sesuai nominal Top Up, lalu tekan tombol Saya Sudah Bayar agar admin mengonfirmasi saldo Anda.'
  );
  const [uploading, setUploading] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [removing, setRemoving] = useState(false);

  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const pendingCount = useMemo(
    () => requests.filter((r) => r.status === 'pending').length,
    [requests]
  );
  const pendingAmount = useMemo(
    () => requests.filter((r) => r.status === 'pending').reduce((s, r) => s + r.amount, 0),
    [requests]
  );
  const approvedAmount = useMemo(
    () => requests.filter((r) => r.status === 'approved').reduce((s, r) => s + r.amount, 0),
    [requests]
  );

  const filteredRequests = useMemo(() => {
    if (filter === 'all') return requests;
    return requests.filter((r) => r.status === filter);
  }, [requests, filter]);

  const handleUploadQris = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'].includes(file.type)) {
      notify('Format gambar harus PNG, JPG, WEBP, atau GIF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('Ukuran gambar QRIS maksimal 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await fetch('/api/ops/wallet-qris-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl, fileName: file.name }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal mengunggah gambar QRIS.');
        return;
      }
      await onRefresh();
      notify('Gambar QRIS Top Up Dompet berhasil diperbarui!');
    } catch {
      notify('Terjadi kesalahan saat mengunggah gambar QRIS.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveQris = async () => {
    setRemoving(true);
    try {
      const res = await fetch('/api/ops/wallet-qris-image', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        notify('Gagal menghapus gambar QRIS.');
        return;
      }
      await onRefresh();
      notify('Gambar QRIS Dompet dihapus.');
    } finally {
      setRemoving(false);
    }
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMeta(true);
    try {
      const res = await fetch('/api/ops/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...settings,
          walletQrisMerchantName: merchantName.trim() || 'NEXIO Digital',
          walletQrisInstructions: instructions.trim(),
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        notify(json.error || 'Gagal menyimpan info QRIS.');
        return;
      }
      await onRefresh();
      notify('Nama merchant & petunjuk QRIS berhasil disimpan.');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleApprove = async (reqItem: WalletTopUpRequest) => {
    if (busyId) return;
    setBusyId(reqItem.id);
    try {
      const res = await fetch(`/api/ops/wallet-topups/${encodeURIComponent(reqItem.id)}/approve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          adminNote: noteById[reqItem.id]?.trim() || 'Pembayaran QRIS terverifikasi Admin',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal menyetujui Top Up QRIS.');
        return;
      }
      await onRefresh();
      notify(
        `Top Up ${reqItem.topUpCode} disetujui! Saldo ${reqItem.userName} bertambah ${formatRupiah(reqItem.amount)}.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (reqItem: WalletTopUpRequest) => {
    if (busyId) return;
    setBusyId(reqItem.id);
    try {
      const res = await fetch(`/api/ops/wallet-topups/${encodeURIComponent(reqItem.id)}/reject`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          reason: noteById[reqItem.id]?.trim() || 'Pembayaran QRIS belum diterima atau tidak sesuai',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal menolak Top Up QRIS.');
        return;
      }
      await onRefresh();
      notify(`Top Up ${reqItem.topUpCode} ditolak. Saldo member tidak diubah.`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Quick Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="nexio-admin-card p-4">
          <p className="text-[11px] font-medium text-slate-400">Menunggu Konfirmasi</p>
          <p className="font-display font-extrabold text-2xl text-amber-400 tabular-nums mt-1">
            {pendingCount}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            Total {formatRupiah(pendingAmount)}
          </p>
        </div>
        <div className="nexio-admin-card p-4">
          <p className="text-[11px] font-medium text-slate-400">Status QRIS Dompet</p>
          <p className="font-display font-extrabold text-lg text-white mt-1 flex items-center gap-2">
            {settings.walletQrisImageUrl ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                Aktif
              </>
            ) : (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                Belum Diunggah
              </>
            )}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
            {settings.walletQrisMerchantName || 'NEXIO Digital'}
          </p>
        </div>
        <div className="nexio-admin-card p-4">
          <p className="text-[11px] font-medium text-slate-400">Total Top Up Disetujui</p>
          <p className="font-display font-extrabold text-2xl text-emerald-400 tabular-nums mt-1">
            {formatRupiah(approvedAmount)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {requests.filter((r) => r.status === 'approved').length} transaksi masuk
          </p>
        </div>
      </div>

      {/* Top Card: Upload & Configure Admin QRIS */}
      <div className="nexio-admin-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
              <QrCode className="w-4 h-4 text-amber-400" />
              Gambar QRIS Top Up Dompet (Admin)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Satu-satunya metode Top Up di menu Dompet member adalah QRIS yang Anda unggah di sini.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleUploadQris}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
            >
              {uploading ? <Upload className="w-3.5 h-3.5 animate-pulse" /> : <ImagePlus className="w-3.5 h-3.5" />}
              {uploading
                ? 'Mengunggah...'
                : settings.walletQrisImageUrl
                ? 'Ganti Gambar QRIS'
                : 'Unggah QRIS'}
            </button>
            {settings.walletQrisImageUrl && (
              <button
                type="button"
                disabled={removing}
                onClick={handleRemoveQris}
                className="h-9 px-3 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 items-start">
          {/* White-framed QRIS Preview */}
          <div className="rounded-2xl bg-white p-3.5 shadow-lg border border-white/20 flex flex-col items-center justify-center text-center min-h-[240px]">
            {settings.walletQrisImageUrl ? (
              <>
                <img
                  src={settings.walletQrisImageUrl}
                  alt="QRIS Top Up Dompet NEXIO"
                  referrerPolicy="no-referrer"
                  className="w-full max-w-[200px] aspect-square object-contain rounded-lg"
                />
                <p className="text-[11px] font-bold text-slate-900 mt-2 truncate max-w-full">
                  {merchantName || 'NEXIO Digital'}
                </p>
                <p className="text-[10px] text-slate-500">Tampil langsung di Dompet member</p>
              </>
            ) : (
              <div className="space-y-2 py-8 px-2">
                <QrCode className="w-12 h-12 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">Belum ada gambar QRIS</p>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Klik tombol Unggah QRIS di atas agar member bisa melakukan Top Up saldo.
                </p>
              </div>
            )}
          </div>

          {/* Merchant Name & Instructions Form */}
          <form onSubmit={handleSaveMeta} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                Nama Merchant / Penerima QRIS
              </label>
              <input
                type="text"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                maxLength={80}
                placeholder="Contoh: NEXIO Digital Store"
                className="w-full h-10 px-3.5 rounded-xl nexio-admin-input text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                Petunjuk Pembayaran QRIS untuk Member
              </label>
              <textarea
                rows={4}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                maxLength={300}
                placeholder="Tuliskan instruksi pembayaran singkat dan jelas..."
                className="w-full p-3.5 rounded-xl nexio-admin-input text-xs text-white leading-relaxed resize-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingMeta}
              className="h-10 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs inline-flex items-center gap-2 transition-colors"
            >
              <Save className="w-3.5 h-3.5 text-amber-400" />
              {savingMeta ? 'Menyimpan...' : 'Simpan Info QRIS'}
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Section: Pending Queue */}
      <div className="nexio-admin-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base text-white">
              Antrean Konfirmasi Top Up QRIS
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Saldo member baru bertambah setelah Anda menekan tombol Setujui.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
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
                onClick={() => setFilter(tab.id)}
                className={`h-8 px-3 rounded-lg text-[11px] font-semibold border transition-colors ${
                  filter === tab.id
                    ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold'
                    : 'bg-white/[0.03] text-slate-300 border-white/10 hover:border-white/25'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="rounded-xl bg-black/30 border border-white/10 py-10 px-4 text-center space-y-1.5">
            <Clock className="w-7 h-7 text-slate-500 mx-auto" />
            <p className="text-xs font-semibold text-slate-300">
              Tidak ada permintaan Top Up QRIS pada filter ini.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRequests.map((item) => {
              const isPending = item.status === 'pending';
              const isApproved = item.status === 'approved';
              return (
                <div
                  key={item.id}
                  className="rounded-xl bg-black/35 border border-white/10 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-amber-300">
                          {item.topUpCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            isPending
                              ? 'bg-amber-400/15 text-amber-300'
                              : isApproved
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {isPending ? 'Menunggu Admin' : isApproved ? 'Disetujui' : 'Ditolak'}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-white">
                        {item.userName}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          · {item.userPhone}
                        </span>
                      </p>
                      {item.paymentNote && (
                        <p className="text-xs text-sky-300">
                          Catatan pengirim: &ldquo;{item.paymentNote}&rdquo;
                        </p>
                      )}
                      {item.adminNote && !isPending && (
                        <p className="text-[11px] text-slate-400">Catatan admin: {item.adminNote}</p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-display font-extrabold text-lg text-emerald-400 tabular-nums">
                        {formatRupiah(item.amount)}
                      </p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {new Date(item.createdAt).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>

                  {isPending && (
                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/10">
                      <input
                        type="text"
                        value={noteById[item.id] || ''}
                        onChange={(e) =>
                          setNoteById((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        maxLength={140}
                        placeholder="Catatan admin opsional (mis. mutasi cocok)"
                        className="flex-1 h-9 px-3 rounded-lg nexio-admin-input text-xs text-white"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleApprove(item)}
                          className="h-9 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Setujui & Tambah Saldo
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleReject(item)}
                          className="h-9 px-3 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-50 text-rose-300 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak
                        </button>
                      </div>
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
};
