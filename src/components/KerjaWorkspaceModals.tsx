import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Printer,
  Send,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { JobApplication, JobChatMessage } from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';

export interface PrintableKerjaDocument {
  kind: 'job' | 'receipt';
  title: string;
  subtitle: string;
  bosName: string;
  pegawaiName?: string;
  category: string;
  location?: string;
  deadline?: string;
  salaryAmount: number;
  statusLabel: string;
  referenceId: string;
  description: string;
  skills?: string[];
  paidAt?: string;
  postingFeePaid?: number;
}

interface JobPrintModalProps {
  doc: PrintableKerjaDocument | null;
  onClose: () => void;
}

export const JobPrintModal: React.FC<JobPrintModalProps> = ({ doc, onClose }) => {
  if (!doc) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 nexio-print-overlay">
      <div className="bg-white text-slate-900 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 nexio-no-print">
          <h3 className="font-display font-bold text-sm text-slate-900 inline-flex items-center gap-1.5">
            <Printer className="w-4 h-4 text-amber-600" />
            Pratinjau Cetak
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau cetak"
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 nexio-print-area bg-white text-slate-900">
          <div className="flex items-start justify-between gap-3 border-b-2 border-slate-900 pb-3">
            <div>
              <p className="font-display font-extrabold text-xl tracking-tight text-slate-950">
                NEXIO <span className="text-amber-600">KERJA</span>
              </p>
              <p className="text-xs text-slate-600">
                {doc.kind === 'receipt'
                  ? 'Bukti Konfirmasi & Slip Pembayaran Gaji'
                  : 'Lembar Lowongan Kerja Resmi'}
              </p>
            </div>
            <div className="text-right text-[11px] text-slate-600">
              <p className="font-mono font-bold text-slate-900">{doc.referenceId}</p>
              <p>{new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}</p>
            </div>
          </div>

          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold uppercase tracking-wide">
              {doc.category} · {doc.statusLabel}
            </span>
            <h2 className="font-display font-bold text-lg text-slate-950">{doc.title}</h2>
            <p className="text-xs text-slate-600">{doc.subtitle}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                Bos / Pemberi Kerja
              </p>
              <p className="font-bold text-slate-900 mt-0.5">{doc.bosName}</p>
            </div>
            {doc.pegawaiName && (
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  Pegawai / Pelamar
                </p>
                <p className="font-bold text-slate-900 mt-0.5">{doc.pegawaiName}</p>
              </div>
            )}
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                Harga Gaji
              </p>
              <p className="font-extrabold text-sm text-emerald-700 tabular-nums mt-0.5">
                {formatRupiah(doc.salaryAmount)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                Metode Pembayaran
              </p>
              <p className="font-bold text-slate-900 mt-0.5">Dompet NEXIO</p>
            </div>
            {doc.location && (
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  Lokasi
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">{doc.location}</p>
              </div>
            )}
            {doc.deadline && (
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  Deadline
                </p>
                <p className="font-semibold text-slate-800 mt-0.5">{doc.deadline}</p>
              </div>
            )}
            {doc.paidAt && (
              <div className="col-span-2 pt-2 border-t border-slate-200">
                <p className="text-[10px] uppercase tracking-wider text-emerald-700 font-semibold">
                  Waktu Pembayaran Masuk Dompet Pegawai
                </p>
                <p className="font-bold text-slate-900 mt-0.5">
                  {new Date(doc.paidAt).toLocaleString('id-ID')}
                </p>
              </div>
            )}
            {doc.postingFeePaid && doc.kind === 'job' && (
              <div className="col-span-2 pt-2 border-t border-slate-200">
                <p className="text-[10px] text-slate-600">
                  Biaya pasang lowongan Bos: <strong>{formatRupiah(doc.postingFeePaid)}</strong> (Lunas via Dompet NEXIO)
                </p>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Deskripsi Pekerjaan
            </p>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {doc.description}
            </p>
          </div>

          {doc.skills && doc.skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {doc.skills.map((s) => (
                <span
                  key={s}
                  className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700"
                >
                  {s}
                </span>
              ))}
            </div>
          )}

          <p className="text-[10px] text-slate-500 border-t border-slate-200 pt-3">
            Dokumen ini dicetak langsung dari aplikasi NEXIO Kerja. Semua pembayaran gaji dilakukan melalui Dompet NEXIO.
          </p>
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center gap-2.5 nexio-no-print">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 h-10 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-400 text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Cetak / Simpan PDF
          </button>
        </div>
      </div>
    </div>
  );
};

interface JobChatModalProps {
  open: boolean;
  authToken: string | null;
  role: 'bos' | 'pegawai';
  jobId: string;
  jobTitle: string;
  salaryAmount: number;
  counterpartyName: string;
  application: JobApplication;
  walletBalance: number;
  onClose: () => void;
  onUpdated: () => Promise<void>;
  onBalanceUserUpdated: (user: unknown) => void;
  onPrintReceipt: () => void;
  onToast: (msg: string) => void;
}

export const JobChatModal: React.FC<JobChatModalProps> = ({
  open,
  authToken,
  role,
  jobId,
  jobTitle,
  salaryAmount,
  counterpartyName,
  application,
  walletBalance,
  onClose,
  onUpdated,
  onBalanceUserUpdated,
  onPrintReceipt,
  onToast,
}) => {
  const [messages, setMessages] = useState<JobChatMessage[]>(application.messages || []);
  const [appStatus, setAppStatus] = useState<JobApplication['status']>(application.status);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages(application.messages || []);
    setAppStatus(application.status);
  }, [application.id, application.messages, application.status]);

  useEffect(() => {
    if (!open || !authToken) return;
    const loadMessages = async () => {
      try {
        const res = await fetch(
          `/api/jobs/${encodeURIComponent(jobId)}/applications/${encodeURIComponent(application.id)}/messages`,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );
        if (!res.ok) return;
        const json = await res.json();
        if (Array.isArray(json.messages)) setMessages(json.messages);
        if (json.status) setAppStatus(json.status);
      } catch {
        // silent poll
      }
    };
    loadMessages();
    const timer = window.setInterval(loadMessages, 4000);
    return () => window.clearInterval(timer);
  }, [open, authToken, jobId, application.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!open) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !draft.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(
        `/api/jobs/${encodeURIComponent(jobId)}/applications/${encodeURIComponent(application.id)}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ text: draft.trim() }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(json.error || 'Gagal mengirim pesan.');
        return;
      }
      if (Array.isArray(json.messages)) setMessages(json.messages);
      setDraft('');
      await onUpdated();
    } catch {
      onToast('Koneksi gagal saat mengirim pesan.');
    } finally {
      setSending(false);
    }
  };

  const handleBosStatus = async (status: 'accepted' | 'rejected') => {
    if (!authToken || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await fetch(
        `/api/jobs/${encodeURIComponent(jobId)}/applications/${encodeURIComponent(application.id)}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ status }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(json.error || 'Gagal memperbarui status lamaran.');
        return;
      }
      setAppStatus(status);
      if (json.application?.messages) setMessages(json.application.messages);
      onToast(status === 'accepted' ? 'Lamaran pegawai diterima!' : 'Lamaran ditolak.');
      await onUpdated();
    } catch {
      onToast('Koneksi gagal.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleBosPay = async () => {
    if (!authToken || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await fetch(
        `/api/jobs/${encodeURIComponent(jobId)}/applications/${encodeURIComponent(application.id)}/pay`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        onToast(json.error || 'Gagal membayar gaji pegawai.');
        return;
      }
      setAppStatus('paid');
      if (json.application?.messages) setMessages(json.application.messages);
      if (json.user) onBalanceUserUpdated(json.user);
      onToast(`Gaji ${formatRupiah(salaryAmount)} berhasil dikirim ke Dompet ${counterpartyName}!`);
      await onUpdated();
    } catch {
      onToast('Koneksi gagal saat membayar gaji.');
    } finally {
      setActionBusy(false);
    }
  };

  const statusBadge =
    appStatus === 'paid'
      ? { label: 'Gaji Dibayar', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35' }
      : appStatus === 'accepted'
      ? { label: 'Diterima Bos', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/35' }
      : appStatus === 'rejected'
      ? { label: 'Ditolak', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/35' }
      : { label: 'Menunggu Konfirmasi Bos', cls: 'bg-amber-400/20 text-amber-300 border-amber-400/35' };

  return (
    <div className="fixed inset-0 z-[65] bg-black/80 backdrop-blur-sm flex items-stretch sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-[#111319] text-white border-0 sm:border border-amber-400/35 w-full h-[100dvh] sm:h-[82vh] sm:max-w-lg sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-3.5 sm:p-4 border-b border-white/10 flex items-start justify-between gap-2 shrink-0 bg-[#151821]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 uppercase">
                <MessageCircle className="w-3 h-3" />
                Chat {role === 'bos' ? 'Bos -> Pegawai' : 'Pegawai -> Bos'}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${statusBadge.cls}`}>
                {statusBadge.label}
              </span>
            </div>
            <h3 className="font-display font-bold text-sm sm:text-base text-white truncate mt-0.5">
              {counterpartyName} · {jobTitle}
            </h3>
            <p className="text-[11px] text-emerald-300 font-semibold tabular-nums">
              Gaji: {formatRupiah(salaryAmount)} (Dompet NEXIO)
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onPrintReceipt}
              title="Cetak Bukti / Slip"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-amber-300 flex items-center justify-center"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup chat"
              className="w-8 h-8 rounded-full hover:bg-white/10 text-slate-300 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bos action strip */}
        {role === 'bos' && (appStatus === 'pending' || appStatus === 'accepted') && (
          <div className="px-3.5 py-2.5 bg-amber-400/10 border-b border-amber-400/20 flex flex-wrap items-center gap-2 shrink-0">
            {appStatus === 'pending' && (
              <>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handleBosStatus('accepted')}
                  className="flex-1 h-9 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Terima &amp; Konfirmasi
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => handleBosStatus('rejected')}
                  className="h-9 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/35 text-rose-200 font-bold text-xs inline-flex items-center justify-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Tolak
                </button>
              </>
            )}
            {appStatus === 'accepted' && (
              <div className="w-full space-y-1.5">
                <button
                  type="button"
                  disabled={actionBusy || walletBalance < salaryAmount}
                  onClick={handleBosPay}
                  className="w-full h-9 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  {actionBusy
                    ? 'Memproses...'
                    : `Bayar Gaji ${formatRupiah(salaryAmount)} dari Dompet`}
                </button>
                {walletBalance < salaryAmount && (
                  <p className="text-[10px] text-rose-300 text-center">
                    Saldo dompet Bos ({formatRupiah(walletBalance)}) belum cukup untuk membayar gaji.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {messages.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-8">
              Belum ada pesan. Mulai percakapan untuk membahas detail pekerjaan!
            </p>
          ) : (
            messages.map((m) => {
              if (m.senderRole === 'system') {
                return (
                  <div key={m.id} className="text-center py-1">
                    <span className="inline-block px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[10px] text-amber-200 leading-relaxed">
                      {m.text}
                    </span>
                  </div>
                );
              }
              const mine = m.senderRole === role;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                    {m.senderName} ({m.senderRole === 'bos' ? 'Bos' : 'Pegawai'})
                  </span>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      mine
                        ? 'bg-amber-400 text-slate-950 font-medium rounded-br-sm'
                        : 'bg-white/[0.09] text-white border border-white/10 rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSend}
          className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#151821] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Tulis pesan..."
            className="flex-1 h-10 px-3.5 rounded-xl bg-black/50 border border-white/15 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Kirim pesan"
            className="w-10 h-10 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 flex items-center justify-center shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
