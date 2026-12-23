import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileArchive,
  Globe,
  MessageSquare,
  Plus,
  Search,
  Send,
  Server,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AdminCustomerOrder,
  AdminUserRecord,
  OrderHostingInfo,
  OrderRecord,
  ProductDeliverableFile,
} from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';

interface AdminWebOrdersSectionProps {
  adminToken: string;
  orders: AdminCustomerOrder[];
  users: AdminUserRecord[];
  onRefresh: () => Promise<void>;
  notify: (msg: string) => void;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

const STATUS_BADGE: Record<OrderRecord['status'], string> = {
  Selesai: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35',
  Diproses: 'bg-amber-400/20 text-amber-300 border-amber-400/35',
  'Menunggu Verifikasi': 'bg-sky-500/20 text-sky-300 border-sky-500/35',
  Ditolak: 'bg-rose-500/20 text-rose-300 border-rose-500/35',
};

const HOSTING_BADGE: Record<NonNullable<OrderHostingInfo['hostingStatus']>, string> = {
  Aktif: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35',
  'Menunggu Setup': 'bg-amber-400/15 text-amber-300 border-amber-400/30',
  Ditangguhkan: 'bg-rose-500/20 text-rose-300 border-rose-500/35',
};

export const AdminWebOrdersSection: React.FC<AdminWebOrdersSectionProps> = ({
  adminToken,
  orders,
  users,
  onRefresh,
  notify,
}) => {
  const [filter, setFilter] = useState<'all' | 'web' | 'pending' | 'done' | 'rejected'>('web');
  const [query, setQuery] = useState('');

  // Selected order drawer/modal
  const [selectedOrderKey, setSelectedOrderKey] = useState<string | null>(null);
  const [editorTab, setEditorTab] = useState<'files' | 'hosting' | 'status'>('files');

  // Upload & send file state (for existing order)
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [stagedFile, setStagedFile] = useState<ProductDeliverableFile | null>(null);
  const [fileLabel, setFileLabel] = useState('');
  const [fileNote, setFileNote] = useState('');
  const [fileAdminMsg, setFileAdminMsg] = useState('');
  const [markCompleted, setMarkCompleted] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Hosting info form
  const [hostingForm, setHostingForm] = useState<OrderHostingInfo>({
    hostingStatus: 'Menunggu Setup',
    sslActive: false,
  });

  // Status form
  const [statusValue, setStatusValue] = useState<OrderRecord['status']>('Diproses');
  const [statusMsg, setStatusMsg] = useState('');
  const [refundOnReject, setRefundOnReject] = useState(false);

  // Send New File Modal state
  const [newModalOpen, setNewModalOpen] = useState(false);
  const newFileInputRef = useRef<HTMLInputElement | null>(null);
  const [newUserId, setNewUserId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [newStagedFile, setNewStagedFile] = useState<ProductDeliverableFile | null>(null);
  const [newDomainUrl, setNewDomainUrl] = useState('');
  const [newPanelUrl, setNewPanelUrl] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newExpiresAt, setNewExpiresAt] = useState('');
  const [newSsl, setNewSsl] = useState(true);
  const [newHostingStatus, setNewHostingStatus] =
    useState<NonNullable<OrderHostingInfo['hostingStatus']>>('Aktif');

  const selectedOrder = useMemo(() => {
    if (!selectedOrderKey) return null;
    return orders.find((o) => `${o.userId}:${o.id}` === selectedOrderKey) ?? null;
  }, [orders, selectedOrderKey]);

  const openEditor = (order: AdminCustomerOrder, initialTab: 'files' | 'hosting' | 'status' = 'files') => {
    setSelectedOrderKey(`${order.userId}:${order.id}`);
    setEditorTab(initialTab);
    setStagedFile(null);
    setFileLabel('');
    setFileNote('');
    setFileAdminMsg(order.adminMessage || '');
    setMarkCompleted(true);
    setHostingForm({
      domainUrl: order.hostingInfo?.domainUrl || '',
      panelUrl: order.hostingInfo?.panelUrl || '',
      username: order.hostingInfo?.username || '',
      serverIp: order.hostingInfo?.serverIp || '',
      expiresAt: order.hostingInfo?.expiresAt || '',
      notes: order.hostingInfo?.notes || '',
      sslActive: Boolean(order.hostingInfo?.sslActive),
      hostingStatus: order.hostingInfo?.hostingStatus || 'Menunggu Setup',
    });
    setStatusValue(order.status);
    setStatusMsg(order.adminMessage || '');
    setRefundOnReject(false);
  };

  const stats = useMemo(() => {
    const webOrders = orders.filter((o) => o.isWebHosting);
    const pending = orders.filter(
      (o) => o.status === 'Diproses' || o.status === 'Menunggu Verifikasi'
    );
    const delivered = orders.filter((o) => (o.deliveredFiles?.length ?? 0) > 0);
    const activeHosting = orders.filter((o) => o.hostingInfo?.hostingStatus === 'Aktif');
    return {
      total: orders.length,
      web: webOrders.length,
      pending: pending.length,
      delivered: delivered.length,
      activeHosting: activeHosting.length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === 'web' && !o.isWebHosting) return false;
      if (filter === 'pending' && o.status !== 'Diproses' && o.status !== 'Menunggu Verifikasi')
        return false;
      if (filter === 'done' && o.status !== 'Selesai') return false;
      if (filter === 'rejected' && o.status !== 'Ditolak') return false;
      if (!q) return true;
      return (
        o.productTitle.toLowerCase().includes(q) ||
        o.userName.toLowerCase().includes(q) ||
        o.userPhone.toLowerCase().includes(q) ||
        (o.requestedDomain || '').toLowerCase().includes(q) ||
        (o.hostingInfo?.domainUrl || '').toLowerCase().includes(q)
      );
    });
  }, [orders, filter, query]);

  const uploadFileToServer = async (
    file: File,
    onDone: (f: ProductDeliverableFile) => void
  ) => {
    if (file.size > 10 * 1024 * 1024) {
      notify('Ukuran file maksimal 10 MB.');
      return;
    }
    setUploading(true);
    try {
      const dataBase64 = await fileToBase64(file);
      const res = await fetch('/api/ops/upload-file', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ dataBase64, fileName: file.name }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal mengunggah file.');
        return;
      }
      if (json.deliverableFile) {
        onDone(json.deliverableFile as ProductDeliverableFile);
        notify(`File "${json.deliverableFile.fileName}" siap dikirim.`);
      }
    } catch {
      notify('Koneksi gagal saat mengunggah file.');
    } finally {
      setUploading(false);
    }
  };

  const handleAttachFileToOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !stagedFile) {
      notify('Pilih dan unggah file terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/ops/orders/${encodeURIComponent(selectedOrder.userId)}/${encodeURIComponent(selectedOrder.id)}/files`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            deliverableFile: stagedFile,
            label: fileLabel.trim() || undefined,
            note: fileNote.trim() || undefined,
            adminMessage: fileAdminMsg.trim() || undefined,
            markCompleted,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal mengirim file ke pesanan.');
        return;
      }
      setStagedFile(null);
      setFileLabel('');
      setFileNote('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      notify(`File "${stagedFile.fileName}" berhasil dikirim ke ${selectedOrder.userName}!`);
      await onRefresh();
    } catch {
      notify('Koneksi gagal saat mengirim file.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveOrderFile = async (order: AdminCustomerOrder, fileId: string) => {
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/ops/orders/${encodeURIComponent(order.userId)}/${encodeURIComponent(order.id)}/files/${encodeURIComponent(fileId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal menghapus file.');
        return;
      }
      notify('File dihapus dari pesanan.');
      await onRefresh();
    } catch {
      notify('Koneksi gagal saat menghapus file.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminDownloadFile = async (
    order: AdminCustomerOrder,
    fileId: string,
    fileName: string
  ) => {
    try {
      const res = await fetch(
        `/api/ops/orders/${encodeURIComponent(order.userId)}/${encodeURIComponent(order.id)}/files/${encodeURIComponent(fileId)}/download`,
        { headers: { Authorization: `Bearer ${adminToken}` } }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        notify(err.error || 'Gagal mengunduh file.');
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      notify('Koneksi gagal saat mengunduh file.');
    }
  };

  const handleSaveHosting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/ops/orders/${encodeURIComponent(selectedOrder.userId)}/${encodeURIComponent(selectedOrder.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            hostingInfo: hostingForm,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal menyimpan info hosting.');
        return;
      }
      notify(`Info hosting untuk ${selectedOrder.userName} diperbarui.`);
      await onRefresh();
    } catch {
      notify('Koneksi gagal saat menyimpan info hosting.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/ops/orders/${encodeURIComponent(selectedOrder.userId)}/${encodeURIComponent(selectedOrder.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            status: statusValue,
            adminMessage: statusMsg,
            refund: statusValue === 'Ditolak' ? refundOnReject : false,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal memperbarui status pesanan.');
        return;
      }
      notify(`Status pesanan ${selectedOrder.userName} diubah menjadi ${statusValue}.`);
      await onRefresh();
    } catch {
      notify('Koneksi gagal saat memperbarui status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendNewPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserId) {
      notify('Pilih user penerima terlebih dahulu.');
      return;
    }
    if (!newTitle.trim()) {
      notify('Isi judul paket / file website.');
      return;
    }
    const hasHosting = Boolean(newDomainUrl.trim() || newPanelUrl.trim() || newUsername.trim());
    if (!newStagedFile && !hasHosting) {
      notify('Unggah minimal 1 file web atau isi info hosting.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/ops/orders/send-file', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          userId: newUserId,
          title: newTitle.trim(),
          label: newLabel.trim() || undefined,
          adminMessage: newMessage.trim() || undefined,
          deliverableFile: newStagedFile || undefined,
          hostingInfo: hasHosting
            ? {
                domainUrl: newDomainUrl.trim() || undefined,
                panelUrl: newPanelUrl.trim() || undefined,
                username: newUsername.trim() || undefined,
                expiresAt: newExpiresAt.trim() || undefined,
                sslActive: newSsl,
                hostingStatus: newHostingStatus,
              }
            : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal mengirim file ke user.');
        return;
      }
      setNewModalOpen(false);
      setNewUserId('');
      setNewTitle('');
      setNewLabel('');
      setNewMessage('');
      setNewStagedFile(null);
      setNewDomainUrl('');
      setNewPanelUrl('');
      setNewUsername('');
      setNewExpiresAt('');
      if (newFileInputRef.current) newFileInputRef.current.value = '';
      notify('Paket file website & info hosting berhasil dikirim ke user!');
      await onRefresh();
    } catch {
      notify('Koneksi gagal saat mengirim paket baru.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header + Action */}
      <div className="nexio-admin-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
            <Server className="w-5 h-5 text-yellow-400" />
            Pesanan Web Hosting & Pengiriman File
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Kelola pembeli web/hosting, kirim file website (.zip/.html/.sql/pdf), atur domain & panel hosting, serta balas catatan pelanggan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewModalOpen(true)}
          className="h-10 px-4 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Kirim File Baru ke User
        </button>
      </div>

      {/* Compact Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="nexio-admin-card p-3.5">
          <p className="text-[11px] text-slate-400">Total Pesanan</p>
          <p className="text-xl font-display font-extrabold text-white tabular-nums mt-0.5">
            {stats.total}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">{stats.web} Web & Hosting</p>
        </div>
        <div className="nexio-admin-card p-3.5 border-amber-400/30">
          <p className="text-[11px] text-slate-400">Perlu Diproses</p>
          <p className="text-xl font-display font-extrabold text-amber-300 tabular-nums mt-0.5">
            {stats.pending}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Menunggu kirim file / setup</p>
        </div>
        <div className="nexio-admin-card p-3.5">
          <p className="text-[11px] text-slate-400">Sudah Ada File</p>
          <p className="text-xl font-display font-extrabold text-emerald-300 tabular-nums mt-0.5">
            {stats.delivered}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Siap diunduh pembeli</p>
        </div>
        <div className="nexio-admin-card p-3.5">
          <p className="text-[11px] text-slate-400">Hosting Aktif</p>
          <p className="text-xl font-display font-extrabold text-sky-300 tabular-nums mt-0.5">
            {stats.activeHosting}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Sudah dikonfigurasi admin</p>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="nexio-admin-card p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'web', label: `Web & Hosting (${stats.web})` },
              { id: 'pending', label: `Perlu Diproses (${stats.pending})` },
              { id: 'all', label: `Semua (${stats.total})` },
              { id: 'done', label: 'Selesai' },
              { id: 'rejected', label: 'Ditolak' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`h-8 px-3 rounded-lg text-[11px] font-bold transition-colors ${
                filter === t.id
                  ? 'bg-yellow-400 text-slate-950'
                  : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.09]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari user, produk, domain..."
            className="w-full h-8 pl-8 pr-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="nexio-admin-card p-8 text-center space-y-2">
          <Server className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm font-bold text-white">Belum ada pesanan pada filter ini</p>
          <p className="text-xs text-slate-400">
            Saat pengguna membeli layanan Web Hosting atau produk digital, pesanan muncul di sini agar Anda bisa mengirim file dan info hosting.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
          {filteredOrders.map((ord) => {
            const fileCount = ord.deliveredFiles?.length ?? 0;
            const hostStatus = ord.hostingInfo?.hostingStatus;
            return (
              <div
                key={`${ord.userId}:${ord.id}`}
                className="nexio-admin-card p-4 space-y-3 hover:border-yellow-400/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE[ord.status]}`}
                      >
                        {ord.status}
                      </span>
                      {ord.isWebHosting && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          Web / Hosting
                        </span>
                      )}
                      {hostStatus && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${HOSTING_BADGE[hostStatus]}`}
                        >
                          Hosting: {hostStatus}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display font-bold text-sm text-white mt-1.5 truncate">
                      {ord.productTitle}
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      {ord.userName} ({ord.userPhone}) · {ord.method} · {ord.timestamp}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold text-yellow-400 tabular-nums">
                      {ord.amount > 0 ? formatRupiah(ord.amount) : 'Kiriman Admin'}
                    </p>
                    <p className="text-[10px] text-slate-400 tabular-nums">
                      {fileCount} file terkirim
                    </p>
                  </div>
                </div>

                {/* Customer requested domain / note */}
                {(ord.requestedDomain || ord.customerNote) && (
                  <div className="rounded-xl bg-white/[0.03] border border-white/10 p-2.5 space-y-1 text-[11px]">
                    {ord.requestedDomain && (
                      <p className="text-sky-300 flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span>Request domain: <strong>{ord.requestedDomain}</strong></span>
                      </p>
                    )}
                    {ord.customerNote && (
                      <p className="text-slate-300 flex items-start gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
                        <span>{ord.customerNote}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* Delivered files preview chips */}
                {fileCount > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {(ord.deliveredFiles || []).slice(0, 3).map((f) => (
                      <span
                        key={f.id}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-[10px] font-semibold max-w-full"
                      >
                        <FileArchive className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[160px]">{f.fileName}</span>
                      </span>
                    ))}
                    {fileCount > 3 && (
                      <span className="px-2 py-1 rounded-lg bg-white/10 text-slate-300 text-[10px] font-semibold">
                        +{fileCount - 3} file lainnya
                      </span>
                    )}
                  </div>
                )}

                {/* Active domain link */}
                {ord.hostingInfo?.domainUrl && isSafeHttpUrl(ord.hostingInfo.domainUrl) && (
                  <a
                    href={ord.hostingInfo.domainUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] text-yellow-300 hover:underline"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span className="truncate">{ord.hostingInfo.domainUrl}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => openEditor(ord, 'files')}
                    className="flex-1 h-9 px-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Kirim File ({fileCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditor(ord, 'hosting')}
                    className="h-9 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-semibold text-xs inline-flex items-center gap-1.5"
                  >
                    <Server className="w-3.5 h-3.5 text-sky-300" />
                    Hosting
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditor(ord, 'status')}
                    className="h-9 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-semibold text-xs inline-flex items-center gap-1.5"
                  >
                    Status
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ORDER EDITOR MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-[#0e1015] border border-yellow-400/35 w-full max-w-2xl rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-yellow-400 uppercase tracking-wider">
                  Kelola Pesanan Pembeli
                </p>
                <h3 className="font-display font-bold text-base text-white truncate">
                  {selectedOrder.productTitle}
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedOrder.userName} ({selectedOrder.userPhone}) ·{' '}
                  {selectedOrder.amount > 0 ? formatRupiah(selectedOrder.amount) : 'Kiriman Admin'} ·{' '}
                  <span className="text-slate-200">{selectedOrder.status}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderKey(null)}
                className="w-8 h-8 rounded-full hover:bg-white/10 text-slate-300 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="px-4 pt-3 flex items-center gap-2 border-b border-white/10 pb-3">
              {(
                [
                  { id: 'files', label: `File Web (${selectedOrder.deliveredFiles?.length ?? 0})`, Icon: FileArchive },
                  { id: 'hosting', label: 'Info Hosting', Icon: Server },
                  { id: 'status', label: 'Status & Pesan', Icon: MessageSquare },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setEditorTab(id)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    editorTab === id
                      ? 'bg-yellow-400 text-slate-950'
                      : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto nexio-admin-scroll p-4 space-y-4">
              {editorTab === 'files' && (
                <>
                  {/* Existing delivered files */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-white">
                      File Terkirim ke {selectedOrder.userName}
                    </p>
                    {(selectedOrder.deliveredFiles || []).length === 0 ? (
                      <div className="p-4 rounded-xl bg-white/[0.03] border border-dashed border-white/15 text-xs text-slate-400 text-center">
                        Belum ada file dikirim untuk pesanan ini. Unggah file website di bawah.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {(selectedOrder.deliveredFiles || []).map((f) => (
                          <div
                            key={f.id}
                            className="p-3 rounded-xl bg-black/50 border border-white/10 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {f.label || f.fileName}
                              </p>
                              <p className="text-[11px] text-emerald-300 truncate">
                                {f.fileName} · {formatFileSize(f.sizeBytes)}
                              </p>
                              {f.note && (
                                <p className="text-[11px] text-slate-400 mt-0.5">{f.note}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  handleAdminDownloadFile(selectedOrder, f.id, f.fileName)
                                }
                                title="Unduh untuk cek file"
                                className="w-8 h-8 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 flex items-center justify-center"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => handleRemoveOrderFile(selectedOrder, f.id)}
                                title="Hapus file dari pesanan"
                                className="w-8 h-8 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 flex items-center justify-center"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Upload new file form */}
                  <form
                    onSubmit={handleAttachFileToOrder}
                    className="p-4 rounded-xl bg-yellow-400/[0.05] border border-yellow-400/25 space-y-3"
                  >
                    <p className="text-xs font-bold text-yellow-300 flex items-center gap-1.5">
                      <Upload className="w-4 h-4" />
                      Tambah & Kirim File Web Baru (Maks 10 MB)
                    </p>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".zip,.rar,.7z,.tar,.gz,.html,.htm,.css,.js,.ts,.tsx,.jsx,.json,.txt,.md,.pdf,.svg,.png,.jpg,.jpeg,.webp,.xml,.sql,.csv"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadFileToServer(file, setStagedFile);
                      }}
                      className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-yellow-400 file:text-slate-950 hover:file:bg-yellow-300"
                    />

                    {uploading && (
                      <p className="text-[11px] text-amber-300 font-semibold">
                        Mengunggah file ke server...
                      </p>
                    )}

                    {stagedFile && (
                      <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-between gap-2 text-xs text-emerald-300">
                        <span className="truncate font-semibold">
                          Siap dikirim: {stagedFile.fileName} ({formatFileSize(stagedFile.sizeBytes)})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setStagedFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="text-slate-300 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={fileLabel}
                        onChange={(e) => setFileLabel(e.target.value)}
                        placeholder="Label / Versi (mis. Source Web v1.0)"
                        className="h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={fileNote}
                        onChange={(e) => setFileNote(e.target.value)}
                        placeholder="Catatan file (mis. Extract ke public_html)"
                        className="h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                      />
                    </div>

                    <textarea
                      rows={2}
                      value={fileAdminMsg}
                      onChange={(e) => setFileAdminMsg(e.target.value)}
                      placeholder="Pesan untuk user (opsional, tampil di Pesanan Saya)..."
                      className="w-full p-2.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                    />

                    <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={markCompleted}
                        onChange={(e) => setMarkCompleted(e.target.checked)}
                        className="accent-yellow-400"
                      />
                      Tandai pesanan menjadi &quot;Selesai&quot; setelah file dikirim
                    </label>

                    <button
                      type="submit"
                      disabled={submitting || uploading || !stagedFile}
                      className="w-full h-10 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {submitting ? 'Mengirim...' : 'Kirim File ke User'}
                    </button>
                  </form>
                </>
              )}

              {editorTab === 'hosting' && (
                <form onSubmit={handleSaveHosting} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Status Hosting
                      </label>
                      <select
                        value={hostingForm.hostingStatus || 'Menunggu Setup'}
                        onChange={(e) =>
                          setHostingForm((prev) => ({
                            ...prev,
                            hostingStatus: e.target.value as OrderHostingInfo['hostingStatus'],
                          }))
                        }
                        className="w-full h-9 px-3 rounded-lg bg-[#08090c] border border-white/15 text-xs text-white"
                      >
                        <option value="Menunggu Setup">Menunggu Setup</option>
                        <option value="Aktif">Aktif</option>
                        <option value="Ditangguhkan">Ditangguhkan</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Masa Aktif Sampai
                      </label>
                      <input
                        type="date"
                        value={hostingForm.expiresAt || ''}
                        onChange={(e) =>
                          setHostingForm((prev) => ({ ...prev, expiresAt: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        URL Website / Domain
                      </label>
                      <input
                        type="text"
                        value={hostingForm.domainUrl || ''}
                        onChange={(e) =>
                          setHostingForm((prev) => ({ ...prev, domainUrl: e.target.value }))
                        }
                        placeholder="https://tokokamu.com"
                        className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        URL Panel Hosting (cPanel / dll)
                      </label>
                      <input
                        type="text"
                        value={hostingForm.panelUrl || ''}
                        onChange={(e) =>
                          setHostingForm((prev) => ({ ...prev, panelUrl: e.target.value }))
                        }
                        placeholder="https://cpanel.tokokamu.com"
                        className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Username / Email Akun Hosting
                      </label>
                      <input
                        type="text"
                        value={hostingForm.username || ''}
                        onChange={(e) =>
                          setHostingForm((prev) => ({ ...prev, username: e.target.value }))
                        }
                        placeholder="user_tokokamu"
                        className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        IP Server / Nameserver (opsional)
                      </label>
                      <input
                        type="text"
                        value={hostingForm.serverIp || ''}
                        onChange={(e) =>
                          setHostingForm((prev) => ({ ...prev, serverIp: e.target.value }))
                        }
                        placeholder="ns1.nexiohost.id / 103.x.x.x"
                        className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(hostingForm.sslActive)}
                      onChange={(e) =>
                        setHostingForm((prev) => ({ ...prev, sslActive: e.target.checked }))
                      }
                      className="accent-emerald-400"
                    />
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    SSL HTTPS sudah aktif
                  </label>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Panduan Setup / Catatan Hosting (jangan tulis password mentah)
                    </label>
                    <textarea
                      rows={3}
                      value={hostingForm.notes || ''}
                      onChange={(e) =>
                        setHostingForm((prev) => ({ ...prev, notes: e.target.value }))
                      }
                      placeholder="Contoh: Arahkan A record domain ke IP di atas. Akses login dikirim terpisah atau lewat reset email."
                      className="w-full p-2.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-10 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {submitting ? 'Menyimpan...' : 'Simpan & Kirim Info Hosting'}
                  </button>
                </form>
              )}

              {editorTab === 'status' && (
                <form onSubmit={handleSaveStatus} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Status Pesanan
                    </label>
                    <select
                      value={statusValue}
                      onChange={(e) => setStatusValue(e.target.value as OrderRecord['status'])}
                      className="w-full h-10 px-3 rounded-lg bg-[#08090c] border border-white/15 text-xs text-white"
                    >
                      <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                      <option value="Diproses">Diproses</option>
                      <option value="Selesai">Selesai</option>
                      <option value="Ditolak">Ditolak</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Pesan Admin ke Pembeli
                    </label>
                    <textarea
                      rows={3}
                      value={statusMsg}
                      onChange={(e) => setStatusMsg(e.target.value)}
                      placeholder="Tulis info progres pengerjaan atau jawaban atas catatan user..."
                      className="w-full p-2.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                    />
                  </div>

                  {statusValue === 'Ditolak' &&
                    selectedOrder.method === 'Saldo NEXIO' &&
                    !selectedOrder.refunded && (
                      <label className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={refundOnReject}
                          onChange={(e) => setRefundOnReject(e.target.checked)}
                          className="accent-rose-400"
                        />
                        Kembalikan saldo {formatRupiah(selectedOrder.amount)} ke dompet user (refund)
                      </label>
                    )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-10 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-slate-950 font-bold text-xs"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Status & Pesan'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SEND NEW FILE TO ANY USER MODAL */}
      {newModalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <form
            onSubmit={handleSendNewPackage}
            className="bg-[#0e1015] border border-yellow-400/35 w-full max-w-lg rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  Kirim File Web / Hosting ke User
                </h3>
                <p className="text-[11px] text-slate-400">
                  Langsung masuk ke menu Pesanan Saya milik user yang dipilih.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-white/10 text-slate-300 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto nexio-admin-scroll p-4 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Pilih Pengguna Penerima *
                </label>
                <select
                  required
                  value={newUserId}
                  onChange={(e) => setNewUserId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#08090c] border border-white/15 text-xs text-white"
                >
                  <option value="">-- Pilih User --</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Judul Paket / Web *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Web Toko Online + Hosting"
                    className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Label File (opsional)
                  </label>
                  <input
                    type="text"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="Source Final v1.0"
                    className="w-full h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  Unggah File Web (Maks 10 MB)
                </label>
                <input
                  ref={newFileInputRef}
                  type="file"
                  accept=".zip,.rar,.7z,.tar,.gz,.html,.htm,.css,.js,.ts,.tsx,.jsx,.json,.txt,.md,.pdf,.svg,.png,.jpg,.jpeg,.webp,.xml,.sql,.csv"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadFileToServer(file, setNewStagedFile);
                  }}
                  className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-yellow-400 file:text-slate-950"
                />
                {uploading && (
                  <p className="text-[11px] text-amber-300 mt-1">Mengunggah file...</p>
                )}
                {newStagedFile && (
                  <p className="text-[11px] text-emerald-300 mt-1 font-semibold">
                    Siap dikirim: {newStagedFile.fileName} ({formatFileSize(newStagedFile.sizeBytes)})
                  </p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5">
                <p className="text-[11px] font-bold text-sky-300">
                  Info Hosting (opsional)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newDomainUrl}
                    onChange={(e) => setNewDomainUrl(e.target.value)}
                    placeholder="Domain (https://...)"
                    className="h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newPanelUrl}
                    onChange={(e) => setNewPanelUrl(e.target.value)}
                    placeholder="URL Panel (opsional)"
                    className="h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="Username Hosting"
                    className="h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                  />
                  <input
                    type="date"
                    value={newExpiresAt}
                    onChange={(e) => setNewExpiresAt(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                  <select
                    value={newHostingStatus}
                    onChange={(e) =>
                      setNewHostingStatus(
                        e.target.value as NonNullable<OrderHostingInfo['hostingStatus']>
                      )
                    }
                    className="h-8 px-2.5 rounded-lg bg-[#08090c] border border-white/15 text-[11px] text-white"
                  >
                    <option value="Aktif">Hosting: Aktif</option>
                    <option value="Menunggu Setup">Hosting: Menunggu Setup</option>
                    <option value="Ditangguhkan">Hosting: Ditangguhkan</option>
                  </select>
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px]">
                    <input
                      type="checkbox"
                      checked={newSsl}
                      onChange={(e) => setNewSsl(e.target.checked)}
                      className="accent-emerald-400"
                    />
                    SSL Aktif
                  </label>
                </div>
              </div>

              <textarea
                rows={2}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Pesan / instruksi untuk user..."
                className="w-full p-2.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white"
              />
            </div>

            <div className="p-4 border-t border-white/10 flex gap-2">
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="h-10 px-4 rounded-xl border border-white/15 text-xs font-bold text-slate-300"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting || uploading}
                className="flex-1 h-10 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Mengirim...' : 'Kirim Sekarang'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
