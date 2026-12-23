import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Crown,
  Gift,
  Headphones,
  History,
  LayoutGrid,
  MapPin,
  Megaphone,
  MessageCircle,
  Palette,
  PenTool,
  Plus,
  Printer,
  Search,
  Send,
  Star,
  Trash2,
  Users,
  Video,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { KERJA_CATEGORIES, formatRupiah } from '../data/mockCatalog';
import {
  AuthUser,
  FreelanceJob,
  JobApplication,
  KerjaCategory,
  NavTab,
} from '../types/nexio';
import { FreelancerHeroArtwork, JobThumbArtwork } from './Artworks';
import {
  JobChatModal,
  JobPrintModal,
  PrintableKerjaDocument,
} from './KerjaWorkspaceModals';

interface PegawaiApplicationRow extends JobApplication {
  jobTitle: string;
  client: string;
  ownerName: string;
  salaryAmount: number;
  category: string;
  description: string;
  deadlineLabel: string;
  locationLabel: string;
}

interface KerjaViewProps {
  jobs: FreelanceJob[];
  appliedJobIds: string[];
  completedJobIds: string[];
  searchQuery: string;
  selectedJob: FreelanceJob | null;
  currentUser?: AuthUser | null;
  authToken?: string | null;
  walletBalance?: number;
  onSelectJob: (job: FreelanceJob | null) => void;
  onApplyJob: (jobId: string, proposalNote: string) => void;
  onCompleteJob: (job: FreelanceJob) => void;
  onCancelApplication: (jobId: string) => void;
  onPostJob: (job: Omit<FreelanceJob, 'id' | 'postedAgo' | 'applicantsCount'>) => void;
  onNavigateTab: (tab: NavTab) => void;
  onUserUpdated?: (user: AuthUser) => void;
  onRefreshJobs?: () => Promise<void>;
  onOpenAuth?: () => void;
  onToast?: (msg: string) => void;
}

const JOB_POSTING_FEE = 10000;

const KERJA_CAT_ICONS: Record<string, React.FC<{ className?: string }>> = {
  'Web Developer': Code2,
  'Desain Grafis': Palette,
  'Penulis Konten': PenTool,
  'Editor Video': Video,
  'Digital Marketing': Megaphone,
  'Admin Online': Headphones,
  Lainnya: LayoutGrid,
};

export const KerjaView: React.FC<KerjaViewProps> = ({
  jobs,
  appliedJobIds,
  completedJobIds,
  searchQuery,
  selectedJob,
  currentUser = null,
  authToken = null,
  walletBalance = 0,
  onSelectJob,
  onApplyJob,
  onCompleteJob,
  onCancelApplication,
  onNavigateTab,
  onUserUpdated,
  onRefreshJobs,
  onOpenAuth,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'cari' | 'pegawai' | 'bos' | 'portofolio'>('cari');
  const [catFilter, setCatFilter] = useState<KerjaCategory>('Semua');
  const [proposalText, setProposalText] = useState('');
  const [applying, setApplying] = useState(false);

  // Bos: Buka Lowongan Rp 10.000
  const [postOpen, setPostOpen] = useState(false);
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newClient, setNewClient] = useState('');
  const [newSalary, setNewSalary] = useState('250000');
  const [newLocation, setNewLocation] = useState('Remote');
  const [newDeadline, setNewDeadline] = useState('7 hari');
  const [newCategory, setNewCategory] = useState<KerjaCategory>('Web Developer');
  const [newDesc, setNewDesc] = useState('');

  // Authenticated workspace data
  const [bosJobs, setBosJobs] = useState<FreelanceJob[]>([]);
  const [pegawaiApps, setPegawaiApps] = useState<PegawaiApplicationRow[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  // Chat & Print modals
  const [chatCtx, setChatCtx] = useState<{
    role: 'bos' | 'pegawai';
    jobId: string;
    jobTitle: string;
    salaryAmount: number;
    counterpartyName: string;
    application: JobApplication;
    doc: PrintableKerjaDocument;
  } | null>(null);
  const [printDoc, setPrintDoc] = useState<PrintableKerjaDocument | null>(null);

  const [portfolioItems, setPortfolioItems] = useState([
    { title: 'Toko Online Kopi Senja', role: 'Web Developer', year: '2026' },
    { title: 'Redesign UI Aplikasi Kasir', role: 'Desain Grafis', year: '2026' },
  ]);
  const [portfolioInput, setPortfolioInput] = useState('');

  const notify = (msg: string) => {
    if (onToast) onToast(msg);
  };

  const fetchWorkspace = useCallback(async () => {
    if (!authToken) {
      setBosJobs([]);
      setPegawaiApps([]);
      return;
    }
    setLoadingWorkspace(true);
    try {
      const res = await fetch('/api/jobs/my-workspace', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.bosJobs)) setBosJobs(json.bosJobs);
      if (Array.isArray(json.pegawaiApplications)) setPegawaiApps(json.pegawaiApplications);
    } catch {
      // silent
    } finally {
      setLoadingWorkspace(false);
    }
  }, [authToken]);

  useEffect(() => {
    fetchWorkspace();
  }, [fetchWorkspace]);

  const q = searchQuery.trim().toLowerCase();
  const filteredJobs = jobs.filter((j) => {
    const matchCat = catFilter === 'Semua' || j.category === catFilter;
    const matchQ =
      !q ||
      j.title.toLowerCase().includes(q) ||
      j.client.toLowerCase().includes(q) ||
      j.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const totalPendingBosApplicants = bosJobs.reduce(
    (sum, j) => sum + (j.applications || []).filter((a) => a.status === 'pending').length,
    0
  );

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostError(null);
    if (!authToken || !currentUser) {
      setPostOpen(false);
      onOpenAuth?.();
      notify('Silakan masuk terlebih dahulu sebagai Bos untuk membuka lowongan.');
      return;
    }
    const salaryNum = Math.round(Number(newSalary) || 0);
    if (newTitle.trim().length < 3) {
      setPostError('Judul lowongan minimal 3 karakter.');
      return;
    }
    if (salaryNum < 10000) {
      setPostError('Harga gaji minimal Rp 10.000.');
      return;
    }
    if (newDesc.trim().length < 10) {
      setPostError('Deskripsi pekerjaan minimal 10 karakter.');
      return;
    }
    if (walletBalance < JOB_POSTING_FEE) {
      setPostError(
        `Saldo dompet tidak cukup (${formatRupiah(walletBalance)}). Biaya buka lowongan Bos adalah ${formatRupiah(JOB_POSTING_FEE)}.`
      );
      return;
    }

    setPosting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: newTitle.trim(),
          client: newClient.trim() || currentUser.name,
          salaryAmount: salaryNum,
          category: newCategory,
          description: newDesc.trim(),
          locationLabel: newLocation.trim() || 'Remote',
          deadlineLabel: newDeadline.trim() || 'Fleksibel',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPostError(json.error || 'Gagal membuka lowongan.');
        return;
      }
      if (json.user && onUserUpdated) onUserUpdated(json.user as AuthUser);
      setNewTitle('');
      setNewClient('');
      setNewSalary('250000');
      setNewDesc('');
      setPostOpen(false);
      setSubTab('bos');
      notify(`Lowongan "${json.job?.title || newTitle}" tayang! Biaya Rp 10.000 dipotong dari Dompet.`);
      await Promise.all([fetchWorkspace(), onRefreshJobs ? onRefreshJobs() : Promise.resolve()]);
    } catch {
      setPostError('Koneksi gagal saat membuka lowongan.');
    } finally {
      setPosting(false);
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    if (!authToken || !currentUser) {
      onSelectJob(null);
      onOpenAuth?.();
      notify('Silakan masuk terlebih dahulu untuk melamar pekerjaan & chat Bos.');
      return;
    }
    if (proposalText.trim().length < 5) {
      notify('Tulis pesan lamaran minimal 5 karakter.');
      return;
    }
    setApplying(true);
    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(selectedJob.id)}/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ coverMessage: proposalText.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        // Fallback for legacy starter jobs if needed
        if (res.status === 404) {
          onApplyJob(selectedJob.id, proposalText.trim());
        } else {
          notify(json.error || 'Gagal mengirim lamaran.');
        }
        return;
      }
      if (json.user && onUserUpdated) onUserUpdated(json.user as AuthUser);
      setProposalText('');
      onSelectJob(null);
      setSubTab('pegawai');
      notify('Lamaran terkirim! Menunggu konfirmasi dari Bos.');
      await Promise.all([fetchWorkspace(), onRefreshJobs ? onRefreshJobs() : Promise.resolve()]);
    } catch {
      notify('Koneksi gagal saat mengirim lamaran.');
    } finally {
      setApplying(false);
    }
  };

  const handleBosDecision = async (jobId: string, appId: string, status: 'accepted' | 'rejected') => {
    if (!authToken) return;
    try {
      const res = await fetch(
        `/api/jobs/${encodeURIComponent(jobId)}/applications/${encodeURIComponent(appId)}/status`,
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
        notify(json.error || 'Gagal memperbarui status lamaran.');
        return;
      }
      notify(status === 'accepted' ? 'Lamaran pegawai diterima!' : 'Lamaran ditolak.');
      await fetchWorkspace();
    } catch {
      notify('Koneksi gagal.');
    }
  };

  const handleBosPaySalary = async (
    jobId: string,
    appId: string,
    applicantName: string,
    amount: number
  ) => {
    if (!authToken) return;
    if (walletBalance < amount) {
      notify(`Saldo dompet Bos tidak mencukupi (${formatRupiah(walletBalance)}). Top Up dulu di Dompet.`);
      return;
    }
    try {
      const res = await fetch(
        `/api/jobs/${encodeURIComponent(jobId)}/applications/${encodeURIComponent(appId)}/pay`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal membayar gaji.');
        return;
      }
      if (json.user && onUserUpdated) onUserUpdated(json.user as AuthUser);
      notify(`Gaji ${formatRupiah(amount)} langsung masuk ke Dompet ${applicantName}!`);
      await fetchWorkspace();
    } catch {
      notify('Koneksi gagal saat membayar gaji.');
    }
  };

  const handleCancelAppServer = async (jobId: string, appId: string) => {
    if (!authToken) {
      onCancelApplication(jobId);
      return;
    }
    try {
      const res = await fetch(
        `/api/jobs/${encodeURIComponent(jobId)}/applications/${encodeURIComponent(appId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(json.error || 'Gagal membatalkan lamaran.');
        return;
      }
      if (json.user && onUserUpdated) onUserUpdated(json.user as AuthUser);
      notify('Lamaran dibatalkan.');
      await Promise.all([fetchWorkspace(), onRefreshJobs ? onRefreshJobs() : Promise.resolve()]);
    } catch {
      notify('Koneksi gagal.');
    }
  };

  const openJobPrint = (job: FreelanceJob) => {
    setPrintDoc({
      kind: 'job',
      title: job.title,
      subtitle: `${job.client} · ${job.postedAgo}`,
      bosName: job.ownerName || job.client,
      category: job.category,
      location: job.locationLabel,
      deadline: job.deadlineLabel,
      salaryAmount: job.salaryAmount || job.budgetMin,
      statusLabel: 'Lowongan Aktif',
      referenceId: job.id.toUpperCase(),
      description: job.description,
      skills: job.skills,
      postingFeePaid: job.postingFeePaid,
    });
  };

  const paidEarningsTotal = pegawaiApps
    .filter((a) => a.status === 'paid')
    .reduce((sum, a) => sum + (a.paidAmount || a.agreedSalary || a.salaryAmount || 0), 0);

  return (
    <div className="rounded-2xl sm:rounded-3xl bg-[#0B0C0E] text-white p-2.5 sm:p-6 space-y-3.5 sm:space-y-5 border border-white/10">
      {/* Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-[#16181E] via-[#1B170A] to-[#4A3406] border border-amber-400/35 p-3.5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-center">
        <div className="lg:col-span-6 space-y-2 sm:space-y-3">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-bold text-[11px] sm:text-xs">
            NEXIO Kerja · Bos &amp; Pegawai
          </span>
          <h1 className="font-display font-extrabold text-xl sm:text-3xl leading-tight text-balance">
            Buka Lowongan &amp; <span className="text-amber-400">Kerja Dibayar via Dompet!</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-md">
            Bos bisa buka lowongan (biaya <strong>Rp 10.000</strong> dari Dompet), terima lamaran, chat langsung dengan pegawai, cetak dokumen, dan bayar gaji langsung masuk ke Dompet pegawai.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => {
                if (!currentUser) {
                  onOpenAuth?.();
                  return;
                }
                setPostError(null);
                setPostOpen(true);
              }}
              className="h-9 sm:h-10 px-4 sm:px-5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
            >
              <Crown className="w-4 h-4" />
              Buka Lowongan (Rp 10rb)
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab('cari');
                document.getElementById('proyek-terbaru-list')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="h-9 sm:h-10 px-4 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors"
            >
              Cari Kerja
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="hidden lg:flex lg:col-span-3 justify-center">
          <FreelancerHeroArtwork />
        </div>

        <div className="lg:col-span-3 rounded-xl sm:rounded-2xl bg-black/45 border border-white/10 p-2.5 sm:p-4 grid grid-cols-3 lg:grid-cols-1 gap-1.5 sm:gap-2.5">
          {['Buka Lowongan 10rb', 'Chat Bos & Pegawai', 'Gaji Masuk Dompet'].map((item) => (
            <div key={item} className="flex items-center gap-1.5 sm:gap-2.5 text-[10px] sm:text-sm font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
              <span className="truncate">{item}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Role Sub-Tabs */}
      <section className="grid grid-cols-4 rounded-2xl bg-[#14151A] border border-white/10 overflow-hidden divide-x divide-white/10">
        {[
          { id: 'cari' as const, label: 'Cari Kerja', Icon: Search, badge: 0 },
          { id: 'pegawai' as const, label: 'Lamaran Saya', Icon: Send, badge: pegawaiApps.filter((a) => a.status === 'accepted').length },
          { id: 'bos' as const, label: 'Panel Bos', Icon: Crown, badge: totalPendingBosApplicants },
          { id: 'portofolio' as const, label: 'Portofolio', Icon: Star, badge: 0 },
        ].map(({ id, label, Icon, badge }) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`relative py-2.5 sm:py-3.5 px-1 sm:px-2 flex flex-col items-center justify-center gap-1 sm:gap-1.5 transition-colors ${
                active ? 'bg-amber-400/15 text-amber-400' : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-[10px] sm:text-xs font-semibold text-center leading-tight">
                {label}
              </span>
              {badge > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </section>

      {/* Wallet Earnings Summary */}
      <section className="rounded-2xl bg-gradient-to-br from-[#16181F] via-[#1B1912] to-[#3B2A06] border border-amber-400/35 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 text-amber-400 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-white">Dompet &amp; Gaji Kerja</h2>
              <p className="text-xs text-slate-300">
                Saldo aktif: <strong className="text-amber-300 tabular-nums">{formatRupiah(walletBalance)}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('dompet')}
            className="h-9 px-4 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0"
          >
            Buka Dompet
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 divide-x divide-white/10 pt-2 border-t border-white/10 text-center">
          <div className="px-2">
            <Users className="w-4 h-4 text-amber-400 mx-auto mb-1" />
            <p className="text-[11px] text-slate-300">Lowongan Bos</p>
            <p className="font-display font-extrabold text-sm sm:text-base text-white tabular-nums mt-0.5">
              {bosJobs.length}
            </p>
          </div>
          <div className="px-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <p className="text-[11px] text-slate-300">Gaji Diterima</p>
            <p className="font-display font-extrabold text-sm sm:text-base text-emerald-300 tabular-nums mt-0.5">
              {formatRupiah(paidEarningsTotal)}
            </p>
          </div>
          <div className="px-2">
            <Clock className="w-4 h-4 text-sky-300 mx-auto mb-1" />
            <p className="text-[11px] text-slate-300">Lamaran Aktif</p>
            <p className="font-display font-extrabold text-sm sm:text-base text-amber-300 tabular-nums mt-0.5">
              {pegawaiApps.filter((a) => a.status === 'pending' || a.status === 'accepted').length}
            </p>
          </div>
        </div>
      </section>

      {/* PANEL BOS (Lowongan yang dibuka + Konfirmasi Pegawai + Chat + Bayar Gaji) */}
      {subTab === 'bos' && (
        <section className="space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                Panel Bos — Kelola Lowongan &amp; Pegawai
              </h2>
              <p className="text-xs text-slate-400">
                Terima lamaran pegawai, chat langsung, cetak bukti, dan bayar gaji langsung dari Dompet.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!currentUser) {
                  onOpenAuth?.();
                  return;
                }
                setPostError(null);
                setPostOpen(true);
              }}
              className="h-9 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              Buka Lowongan (Rp 10.000)
            </button>
          </div>

          {!currentUser ? (
            <div className="rounded-2xl bg-[#14151A] border border-white/10 p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-white">Masuk akun untuk menjadi Bos</p>
              <button
                type="button"
                onClick={() => onOpenAuth?.()}
                className="h-10 px-5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
              >
                Masuk / Daftar
              </button>
            </div>
          ) : loadingWorkspace && bosJobs.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">Memuat lowongan Bos...</p>
          ) : bosJobs.length === 0 ? (
            <div className="rounded-2xl bg-[#14151A] border border-white/10 p-8 text-center space-y-2">
              <Crown className="w-8 h-8 text-amber-400/70 mx-auto" />
              <p className="text-sm font-semibold text-white">Belum ada lowongan yang kamu buka</p>
              <p className="text-xs text-slate-400">
                Bayar biaya pasang <strong>Rp 10.000</strong> dari Dompet NEXIO untuk mencari pegawai!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {bosJobs.map((job) => {
                const apps = job.applications || [];
                const salary = job.salaryAmount || job.budgetMin;
                return (
                  <div
                    key={job.id}
                    className="rounded-2xl bg-[#14151A] border border-amber-400/25 p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-bold">
                          {job.category} · Gaji {formatRupiah(salary)}
                        </span>
                        <h3 className="font-display font-bold text-base text-white mt-1">
                          {job.title}
                        </h3>
                        <p className="text-xs text-slate-400 line-clamp-2">{job.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openJobPrint(job)}
                        className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 self-start"
                      >
                        <Printer className="w-3.5 h-3.5 text-amber-300" />
                        Cetak Lowongan
                      </button>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-white/10">
                      <p className="text-[11px] font-bold text-slate-300">
                        Daftar Lamaran Pegawai ({apps.length})
                      </p>
                      {apps.length === 0 ? (
                        <p className="text-xs text-slate-400 py-2">Belum ada pelamar masuk.</p>
                      ) : (
                        apps.map((app) => (
                          <div
                            key={app.id}
                            className="rounded-xl bg-black/45 border border-white/10 p-3 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white">{app.applicantName}</p>
                                <p className="text-[11px] text-slate-400 line-clamp-2">
                                  &quot;{app.coverMessage}&quot;
                                </p>
                              </div>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                  app.status === 'paid'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : app.status === 'accepted'
                                    ? 'bg-sky-500/20 text-sky-300'
                                    : app.status === 'rejected'
                                    ? 'bg-rose-500/20 text-rose-300'
                                    : 'bg-amber-400/20 text-amber-300'
                                }`}
                              >
                                {app.status === 'paid'
                                  ? 'Lunas'
                                  : app.status === 'accepted'
                                  ? 'Diterima'
                                  : app.status === 'rejected'
                                  ? 'Ditolak'
                                  : 'Menunggu'}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setChatCtx({
                                    role: 'bos',
                                    jobId: job.id,
                                    jobTitle: job.title,
                                    salaryAmount: app.agreedSalary || salary,
                                    counterpartyName: app.applicantName,
                                    application: app,
                                    doc: {
                                      kind: 'receipt',
                                      title: job.title,
                                      subtitle: `Bukti Kerja Bos & Pegawai`,
                                      bosName: job.ownerName || currentUser.name,
                                      pegawaiName: app.applicantName,
                                      category: job.category,
                                      location: job.locationLabel,
                                      deadline: job.deadlineLabel,
                                      salaryAmount: app.paidAmount || app.agreedSalary || salary,
                                      statusLabel:
                                        app.status === 'paid'
                                          ? 'Gaji Sudah Dibayar'
                                          : app.status === 'accepted'
                                          ? 'Lamaran Diterima Bos'
                                          : app.status === 'rejected'
                                          ? 'Ditolak'
                                          : 'Menunggu Konfirmasi',
                                      referenceId: app.id.toUpperCase(),
                                      description: job.description,
                                      paidAt: app.paidAt,
                                    },
                                  })
                                }
                                className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <MessageCircle className="w-3.5 h-3.5 text-amber-300" />
                                Chat ({app.messages?.length || 0})
                              </button>

                              {app.status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleBosDecision(job.id, app.id, 'accepted')}
                                    className="h-8 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Terima
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleBosDecision(job.id, app.id, 'rejected')}
                                    className="h-8 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    Tolak
                                  </button>
                                </>
                              )}

                              {app.status === 'accepted' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleBosPaySalary(
                                      job.id,
                                      app.id,
                                      app.applicantName,
                                      app.agreedSalary || salary
                                    )
                                  }
                                  className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1"
                                >
                                  <Wallet className="w-3.5 h-3.5" />
                                  Bayar Gaji {formatRupiah(app.agreedSalary || salary)}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  setPrintDoc({
                                    kind: 'receipt',
                                    title: job.title,
                                    subtitle: 'Slip & Bukti Konfirmasi Kerja',
                                    bosName: job.ownerName || currentUser.name,
                                    pegawaiName: app.applicantName,
                                    category: job.category,
                                    location: job.locationLabel,
                                    deadline: job.deadlineLabel,
                                    salaryAmount: app.paidAmount || app.agreedSalary || salary,
                                    statusLabel:
                                      app.status === 'paid'
                                        ? 'Gaji Lunas (Masuk Dompet Pegawai)'
                                        : app.status === 'accepted'
                                        ? 'Diterima Bos'
                                        : app.status === 'rejected'
                                        ? 'Ditolak'
                                        : 'Menunggu Konfirmasi',
                                    referenceId: app.id.toUpperCase(),
                                    description: job.description,
                                    paidAt: app.paidAt,
                                  })
                                }
                                className="h-8 px-2.5 rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <Printer className="w-3 h-3" />
                                Cetak
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* LAMARAN SAYA (Pegawai) */}
      {subTab === 'pegawai' && (
        <section className="space-y-3">
          <h2 className="font-display font-bold text-base sm:text-lg text-white flex items-center gap-2">
            <Send className="w-4 h-4 text-amber-400" />
            Lamaran Saya (Pegawai)
          </h2>

          {!currentUser ? (
            <div className="rounded-2xl bg-[#14151A] border border-white/10 p-6 text-center space-y-3">
              <p className="text-sm font-semibold text-white">Masuk akun untuk melihat lamaran &amp; chat Bos</p>
              <button
                type="button"
                onClick={() => onOpenAuth?.()}
                className="h-10 px-5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs"
              >
                Masuk / Daftar
              </button>
            </div>
          ) : pegawaiApps.length === 0 ? (
            <div className="rounded-2xl bg-[#14151A] border border-white/10 p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-white">Belum ada lamaran dikirim</p>
              <button
                type="button"
                onClick={() => setSubTab('cari')}
                className="text-xs font-bold text-amber-400 hover:underline"
              >
                Cari lowongan kerja sekarang
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {pegawaiApps.map((app) => (
                <div
                  key={app.id}
                  className="rounded-2xl bg-[#14151A] border border-white/10 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-1 ${
                          app.status === 'paid'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : app.status === 'accepted'
                            ? 'bg-sky-500/20 text-sky-300'
                            : app.status === 'rejected'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-amber-400/20 text-amber-300'
                        }`}
                      >
                        {app.status === 'paid'
                          ? 'Gaji Masuk Dompet!'
                          : app.status === 'accepted'
                          ? 'Diterima Bos'
                          : app.status === 'rejected'
                          ? 'Ditolak Bos'
                          : 'Menunggu Konfirmasi Bos'}
                      </span>
                      <h3 className="font-display font-bold text-sm sm:text-base text-white">
                        {app.jobTitle}
                      </h3>
                      <p className="text-xs text-slate-400">
                        Bos: {app.ownerName} · Gaji:{' '}
                        <strong className="text-amber-300 tabular-nums">
                          {formatRupiah(app.paidAmount || app.agreedSalary || app.salaryAmount)}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setChatCtx({
                          role: 'pegawai',
                          jobId: app.jobId,
                          jobTitle: app.jobTitle,
                          salaryAmount: app.paidAmount || app.agreedSalary || app.salaryAmount,
                          counterpartyName: app.ownerName,
                          application: app,
                          doc: {
                            kind: 'receipt',
                            title: app.jobTitle,
                            subtitle: 'Slip Kerja & Bukti Lamaran',
                            bosName: app.ownerName,
                            pegawaiName: currentUser.name,
                            category: app.category,
                            location: app.locationLabel,
                            deadline: app.deadlineLabel,
                            salaryAmount: app.paidAmount || app.agreedSalary || app.salaryAmount,
                            statusLabel:
                              app.status === 'paid'
                                ? 'Gaji Lunas (Masuk Dompet)'
                                : app.status === 'accepted'
                                ? 'Diterima Bos'
                                : app.status === 'rejected'
                                ? 'Ditolak'
                                : 'Menunggu Konfirmasi',
                            referenceId: app.id.toUpperCase(),
                            description: app.description,
                            paidAt: app.paidAt,
                          },
                        })
                      }
                      className="h-8 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Chat Bos ({app.messages?.length || 0})
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPrintDoc({
                          kind: 'receipt',
                          title: app.jobTitle,
                          subtitle: 'Slip Kerja & Bukti Lamaran',
                          bosName: app.ownerName,
                          pegawaiName: currentUser.name,
                          category: app.category,
                          location: app.locationLabel,
                          deadline: app.deadlineLabel,
                          salaryAmount: app.paidAmount || app.agreedSalary || app.salaryAmount,
                          statusLabel:
                            app.status === 'paid'
                              ? 'Gaji Lunas (Masuk Dompet)'
                              : app.status === 'accepted'
                              ? 'Diterima Bos'
                              : app.status === 'rejected'
                              ? 'Ditolak'
                              : 'Menunggu Konfirmasi',
                          referenceId: app.id.toUpperCase(),
                          description: app.description,
                          paidAt: app.paidAt,
                        })
                      }
                      className="h-8 px-3 rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Cetak Slip
                    </button>

                    {app.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => handleCancelAppServer(app.jobId, app.id)}
                        className="h-8 px-3 rounded-lg border border-rose-500/35 text-rose-300 hover:bg-rose-500/15 text-[11px] font-semibold"
                      >
                        Batalkan
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* PORTOFOLIO */}
      {subTab === 'portofolio' && (
        <section className="rounded-2xl bg-[#16181F] border border-white/10 p-4 sm:p-5 space-y-4">
          <h2 className="font-display font-bold text-lg">Portofolio Saya</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!portfolioInput.trim()) return;
              setPortfolioItems((prev) => [
                { title: portfolioInput.trim(), role: 'Freelancer NEXIO', year: '2026' },
                ...prev,
              ]);
              setPortfolioInput('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={portfolioInput}
              onChange={(e) => setPortfolioInput(e.target.value)}
              placeholder="Tambah judul karya atau tautan proyek..."
              className="flex-1 h-10 px-3.5 rounded-xl bg-white/10 border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              className="px-4 h-10 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs whitespace-nowrap"
            >
              + Tambah
            </button>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {portfolioItems.map((p, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-black/40 border border-white/10 flex items-start justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-sm text-white">{p.title}</p>
                  <p className="text-xs text-amber-400 mt-1">
                    {p.role} · {p.year}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPortfolioItems((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                  }
                  aria-label="Hapus portofolio"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/15"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CARI KERJA */}
      {subTab === 'cari' && (
        <>
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-1 h-5 rounded-full bg-amber-400" />
                <h2 className="font-display font-bold text-base sm:text-lg text-white">
                  Kategori Kerja
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCatFilter('Semua')}
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1"
              >
                {catFilter === 'Semua' ? 'Lihat Semua' : 'Reset Filter'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-2.5">
              {KERJA_CATEGORIES.map((cat) => {
                const Icon = KERJA_CAT_ICONS[cat] ?? LayoutGrid;
                const active = catFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatFilter(active ? 'Semua' : cat)}
                    className={`rounded-xl p-2 sm:p-3 border text-center flex flex-col items-center justify-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-amber-400/15 border-amber-400 text-amber-300'
                        : 'bg-[#14151A] border-white/10 text-slate-200 hover:border-amber-400/50'
                    }`}
                  >
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
                    <span className="text-[10px] sm:text-[11px] font-semibold leading-tight line-clamp-2">
                      {cat}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section id="proyek-terbaru-list" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-amber-400" />
                <h2 className="font-display font-bold text-base sm:text-lg text-white">
                  Lowongan Tersedia ({filteredJobs.length})
                </h2>
              </div>
            </div>

            <div className="space-y-2.5 sm:space-y-3">
              {filteredJobs.map((job) => {
                const isOwner = Boolean(currentUser && job.ownerUserId === currentUser.id);
                const myApp = pegawaiApps.find((a) => a.jobId === job.id);
                const isApplied = Boolean(myApp) || appliedJobIds.includes(job.id);
                const isCompleted = completedJobIds.includes(job.id);
                const salary = job.salaryAmount || job.budgetMin;

                return (
                  <article
                    key={job.id}
                    className="rounded-2xl bg-[#14151A] border border-white/10 p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-amber-400/40 transition-colors"
                  >
                    <div className="flex items-start gap-2.5 sm:gap-3.5 min-w-0">
                      <div className="w-16 h-12 sm:w-24 sm:h-16 rounded-xl overflow-hidden shrink-0 border border-white/10">
                        <JobThumbArtwork iconType={job.iconType} />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <h3 className="font-display font-bold text-xs sm:text-base text-white line-clamp-2 sm:truncate">
                          {job.title}
                        </h3>
                        <p className="text-[11px] text-slate-400 line-clamp-2">{job.description}</p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] sm:text-xs text-slate-300">
                          <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-semibold text-[10px]">
                            {job.category}
                          </span>
                          <span className="text-slate-300 font-medium">
                            Bos: {job.ownerName || job.client}
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <MapPin className="w-3 h-3" />
                            {job.locationLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
                      <div className="text-left sm:text-right">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-xs font-bold tabular-nums">
                          Gaji: {formatRupiah(salary)}
                        </span>
                        <p className="text-[11px] text-slate-400 mt-1 inline-flex items-center gap-1 sm:ml-2">
                          <Clock className="w-3 h-3" />
                          {job.deadlineLabel}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openJobPrint(job)}
                          title="Cetak lowongan"
                          aria-label="Cetak lowongan"
                          className="h-9 w-9 rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 text-slate-200 flex items-center justify-center shrink-0"
                        >
                          <Printer className="w-4 h-4" />
                        </button>

                        {isOwner ? (
                          <button
                            type="button"
                            onClick={() => setSubTab('bos')}
                            className="h-9 px-3.5 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 font-bold text-xs whitespace-nowrap"
                          >
                            Kelola Pelamar
                          </button>
                        ) : isCompleted || myApp?.status === 'paid' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 px-2 py-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                            Dibayar
                          </span>
                        ) : isApplied ? (
                          <button
                            type="button"
                            onClick={() => (myApp ? setSubTab('pegawai') : onCompleteJob(job))}
                            className="h-9 px-3.5 rounded-xl bg-sky-500/20 border border-sky-500/35 text-sky-300 font-bold text-xs whitespace-nowrap inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            {myApp ? 'Lihat / Chat Bos' : 'Selesaikan'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectJob(job)}
                            className="h-9 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                          >
                            Lamar
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Bonus Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-[#16181F] via-[#261D07] to-[#16181F] border border-amber-400/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-red-500/15 text-amber-400 flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <p className="font-display font-bold text-sm text-amber-300">
              Transaksi Aman Melalui Dompet NEXIO
            </p>
            <p className="text-xs text-slate-200 mt-0.5">
              Buka lowongan Rp 10.000 &amp; pembayaran gaji pegawai otomatis tercatat rapi dan bisa dicetak.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('dompet')}
          className="h-9 px-4 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0"
        >
          Ke Dompet
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Apply Modal (Pegawai -> Bos) */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16181F] text-white border border-amber-400/30 w-full max-w-md rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-amber-400" />
                <h3 className="font-display font-bold text-lg">Kirim Lamaran ke Bos</h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectJob(null)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-black/40 border border-white/10 p-3.5 space-y-1">
              <p className="font-bold text-sm text-white">{selectedJob.title}</p>
              <p className="text-xs text-amber-400 tabular-nums font-semibold">
                Bos: {selectedJob.ownerName || selectedJob.client} · Gaji{' '}
                {formatRupiah(selectedJob.salaryAmount || selectedJob.budgetMin)}
              </p>
              <p className="text-[11px] text-slate-300 leading-relaxed pt-1">
                {selectedJob.description}
              </p>
            </div>

            <form onSubmit={handleSubmitApplication} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Pesan Lamaran (akan menjadi pesan pertama ke Bos)
                </label>
                <textarea
                  required
                  rows={4}
                  value={proposalText}
                  onChange={(e) => setProposalText(e.target.value)}
                  placeholder="Perkenalkan dirimu, pengalaman, dan kesiapan mengerjakan tugas ini..."
                  className="w-full p-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                disabled={applying}
                className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                {applying ? 'Mengirim Lamaran...' : 'Kirim Lamaran ke Bos'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Bos: Buka Lowongan Baru (Biaya Rp 10.000 dari Dompet) */}
      {postOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-[#16181F] text-white border border-amber-400/35 w-full max-w-md rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <h3 className="font-display font-bold text-lg">Buka Lowongan (Bos)</h3>
              </div>
              <button
                type="button"
                onClick={() => setPostOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-amber-400/10 border border-amber-400/30 p-3 text-xs text-amber-200 leading-relaxed">
              Biaya pasang lowongan: <strong>Rp 10.000</strong> (dipotong otomatis dari Dompet NEXIO).
              Saldo Dompet kamu: <strong className="tabular-nums">{formatRupiah(walletBalance)}</strong>.
            </div>

            {postError && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 p-3 text-xs text-rose-200">
                {postError}
              </div>
            )}

            <form onSubmit={handleCreateJob} className="space-y-3">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Judul pekerjaan (contoh: Admin Toko Online)"
                className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <input
                type="text"
                value={newClient}
                onChange={(e) => setNewClient(e.target.value)}
                placeholder="Nama usaha / nama Bos"
                className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Harga Gaji (Rp)</label>
                  <input
                    type="number"
                    required
                    min={10000}
                    value={newSalary}
                    onChange={(e) => setNewSalary(e.target.value)}
                    placeholder="250000"
                    className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Kategori</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as KerjaCategory)}
                    className="w-full h-10 px-3 rounded-xl bg-[#0B0C0E] border border-white/15 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                  >
                    {KERJA_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="Lokasi (Remote / Jakarta)"
                  className="h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-xs"
                />
                <input
                  type="text"
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  placeholder="Deadline (7 hari)"
                  className="h-10 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-xs"
                />
              </div>
              <textarea
                required
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Deskripsi lengkap pekerjaan, syarat, dan cara kerja..."
                className="w-full p-3 rounded-xl bg-white/10 border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button
                type="submit"
                disabled={posting || walletBalance < JOB_POSTING_FEE}
                className="w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-bold text-sm"
              >
                {posting ? 'Memproses...' : 'Bayar Rp 10.000 & Buka Lowongan'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Live Chat Modal (Bos <-> Pegawai) */}
      {chatCtx && (
        <JobChatModal
          open={Boolean(chatCtx)}
          authToken={authToken}
          role={chatCtx.role}
          jobId={chatCtx.jobId}
          jobTitle={chatCtx.jobTitle}
          salaryAmount={chatCtx.salaryAmount}
          counterpartyName={chatCtx.counterpartyName}
          application={chatCtx.application}
          walletBalance={walletBalance}
          onClose={() => setChatCtx(null)}
          onUpdated={fetchWorkspace}
          onBalanceUserUpdated={(u) => {
            if (onUserUpdated) onUserUpdated(u as AuthUser);
          }}
          onPrintReceipt={() => setPrintDoc(chatCtx.doc)}
          onToast={notify}
        />
      )}

      {/* Safe Print Preview Modal */}
      <JobPrintModal doc={printDoc} onClose={() => setPrintDoc(null)} />
    </div>
  );
};
