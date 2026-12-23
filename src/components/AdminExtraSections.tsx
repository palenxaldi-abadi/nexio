import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Download,
  KeyRound,
  Lock,
  Save,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AdminAuditLog,
  AdminUserRecord,
  GameTopUpOrder,
  PlatformSettings,
  WalletTopUpRequest,
  WalletTransaction,
  WithdrawalRequest,
} from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';
import {
  BreakdownDonutChart,
  EcosystemBarChart,
  MemberBalanceLeaderboard,
  TransactionFlowChart,
} from './AdminCharts';

interface GlobalTx extends WalletTransaction {
  userName: string;
  userPhone: string;
}

/* ============================================================
   1. Kelola Transaksi — Unified Ledger (Wallet + QRIS + Game + WD)
   ============================================================ */
interface AdminTransactionsSectionProps {
  transactions: GlobalTx[];
  topUps: WalletTopUpRequest[];
  withdrawals: WithdrawalRequest[];
  gameOrders: GameTopUpOrder[];
}

export const AdminTransactionsSection: React.FC<AdminTransactionsSectionProps> = ({
  transactions,
  topUps,
  withdrawals,
  gameOrders,
}) => {
  const [kind, setKind] = useState<'all' | 'topup' | 'withdraw' | 'game' | 'wallet'>('all');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const unified: {
      id: string;
      kind: 'topup' | 'withdraw' | 'game' | 'wallet';
      label: string;
      user: string;
      detail: string;
      method: string;
      status: string;
      amount: number;
      isCredit: boolean;
      dateLabel: string;
      sortTime: number;
    }[] = [];

    topUps.forEach((t) => {
      unified.push({
        id: `tp-${t.id}`,
        kind: 'topup',
        label: 'Top Up QRIS',
        user: t.userName,
        detail: `${t.topUpCode}${t.paymentNote ? ` · ${t.paymentNote}` : ''}`,
        method: 'QRIS',
        status:
          t.status === 'pending'
            ? 'Menunggu Admin'
            : t.status === 'approved'
            ? 'Disetujui'
            : 'Ditolak',
        amount: t.amount,
        isCredit: true,
        dateLabel: new Date(t.createdAt).toLocaleString('id-ID', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        sortTime: Date.parse(t.createdAt) || 0,
      });
    });

    withdrawals.forEach((w) => {
      const pct = typeof w.feePercent === 'number' ? w.feePercent : 5;
      const net =
        typeof w.netAmount === 'number'
          ? w.netAmount
          : Math.max(0, w.amount - Math.round((w.amount * pct) / 100));
      unified.push({
        id: `wd-${w.id}`,
        kind: 'withdraw',
        label: 'Penarikan Saldo',
        user: w.userName,
        detail: `${w.destination} · Potongan ${pct}% · Bersih ${formatRupiah(net)}`,
        method: w.destination.split('·')[0].trim() || 'Transfer',
        status:
          w.status === 'pending'
            ? 'Menunggu Admin'
            : w.status === 'approved'
            ? 'Dicairkan'
            : 'Ditolak',
        amount: w.amount,
        isCredit: false,
        dateLabel: new Date(w.createdAt).toLocaleString('id-ID', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        sortTime: Date.parse(w.createdAt) || 0,
      });
    });

    gameOrders.forEach((g) => {
      unified.push({
        id: `gm-${g.id}`,
        kind: 'game',
        label: 'Top Up Game',
        user: g.userName || g.playerId,
        detail: `${g.gameName} · ${g.packageLabel}`,
        method: g.paymentMethod,
        status:
          g.status === 'delivered'
            ? 'Selesai'
            : g.status === 'rejected'
            ? 'Ditolak'
            : g.status === 'awaiting_payment_confirmation'
            ? 'Tunggu QRIS'
            : 'Diproses',
        amount: g.amount,
        isCredit: true,
        dateLabel: new Date(g.createdAt).toLocaleString('id-ID', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        sortTime: Date.parse(g.createdAt) || 0,
      });
    });

    transactions.forEach((tx) => {
      unified.push({
        id: `wx-${tx.id}`,
        kind: 'wallet',
        label: 'Dompet Member',
        user: tx.userName,
        detail: tx.title,
        method: tx.method,
        status: tx.status,
        amount: tx.amount,
        isCredit: tx.type === 'credit',
        dateLabel: tx.timestamp,
        sortTime: 0,
      });
    });

    unified.sort((a, b) => b.sortTime - a.sortTime);
    const q = query.trim().toLowerCase();
    return unified.filter((r) => {
      if (kind !== 'all' && r.kind !== kind) return false;
      if (!q) return true;
      return (
        r.user.toLowerCase().includes(q) ||
        r.detail.toLowerCase().includes(q) ||
        r.label.toLowerCase().includes(q) ||
        r.method.toLowerCase().includes(q)
      );
    });
  }, [transactions, topUps, withdrawals, gameOrders, kind, query]);

  const handleExportCsv = () => {
    const header = ['Jenis', 'Member', 'Detail', 'Metode', 'Status', 'Nominal', 'Waktu'];
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = [
      header.map(escape).join(','),
      ...rows.map((r) =>
        [r.label, r.user, r.detail, r.method, r.status, r.amount, r.dateLabel].map(escape).join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexio-transaksi-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-amber-400" />
            Kelola Transaksi Terpadu
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Gabungan seluruh Top Up QRIS, Penarikan Saldo, Top Up Game, dan mutasi Dompet member.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="h-9 px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Ekspor CSV
        </button>
      </div>

      <div className="nexio-admin-card p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'Semua'],
              ['topup', 'Top Up QRIS'],
              ['withdraw', 'Penarikan'],
              ['game', 'Top Up Game'],
              ['wallet', 'Mutasi Dompet'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setKind(id)}
              className={`h-8 px-3 rounded-lg text-[11px] font-semibold border transition-colors ${
                kind === id
                  ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold'
                  : 'bg-black/30 text-slate-300 border-white/10 hover:border-white/25'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative md:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, kode, metode..."
            className="w-full h-9 pl-8 pr-3 text-xs nexio-admin-input"
          />
        </div>
      </div>

      <div className="nexio-admin-card overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Belum ada transaksi yang sesuai filter.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[540px] overflow-y-auto nexio-admin-scroll">
            <table className="w-full text-xs nexio-admin-table">
              <thead>
                <tr className="bg-black/30">
                  <th className="text-left px-4 py-3">Jenis &amp; Member</th>
                  <th className="text-left px-3 py-3">Detail</th>
                  <th className="text-left px-3 py-3 hidden sm:table-cell">Metode</th>
                  <th className="text-left px-3 py-3">Status</th>
                  <th className="text-right px-4 py-3">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-white">{r.user}</p>
                      <p className="text-[11px] text-amber-300/90">{r.label}</p>
                    </td>
                    <td className="px-3 py-3 max-w-[260px]">
                      <p className="text-slate-200 truncate">{r.detail}</p>
                      <p className="text-[10px] text-slate-500">{r.dateLabel}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-300 hidden sm:table-cell whitespace-nowrap">
                      {r.method}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          r.status.includes('Menunggu') || r.status.includes('Tunggu') || r.status === 'Diproses'
                            ? 'bg-amber-400/20 text-amber-300'
                            : r.status.includes('Ditolak')
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap ${
                        r.isCredit ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {r.isCredit ? '+' : '-'} {formatRupiah(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   2. Laporan — Analytics & Financial Charts Suite
   ============================================================ */
interface AdminReportsSectionProps {
  stats: {
    totalUsers: number;
    totalBalance: number;
    totalProducts: number;
    totalJobs: number;
    totalShorts: number;
    totalTelecomPackages?: number;
    totalCreatorAdEarnings?: number;
    totalPlatformAdRevenue?: number;
    pendingWithdrawalsAmount: number;
    pendingTopUpsAmount?: number;
  };
  users: AdminUserRecord[];
  gamesCount: number;
  settings: PlatformSettings;
  transactions: GlobalTx[];
  withdrawals: WithdrawalRequest[];
  gameOrders: GameTopUpOrder[];
  onInspectUser: (u: AdminUserRecord) => void;
}

export const AdminReportsSection: React.FC<AdminReportsSectionProps> = ({
  stats,
  users,
  gamesCount,
  settings,
  transactions,
  withdrawals,
  gameOrders,
  onInspectUser,
}) => {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-amber-400" />
          Laporan &amp; Grafik Keuangan
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Ringkasan menyeluruh arus kas, komposisi layanan, bagi hasil iklan, dan peringkat member.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="nexio-admin-card p-4">
          <p className="text-[11px] text-slate-400">Total Saldo Member</p>
          <p className="font-display font-extrabold text-xl text-amber-300 tabular-nums mt-1">
            {formatRupiah(stats.totalBalance)}
          </p>
        </div>
        <div className="nexio-admin-card p-4">
          <p className="text-[11px] text-slate-400">Pendapatan Iklan NEXIO</p>
          <p className="font-display font-extrabold text-xl text-emerald-400 tabular-nums mt-1">
            {formatRupiah(stats.totalPlatformAdRevenue ?? 0)}
          </p>
        </div>
        <div className="nexio-admin-card p-4">
          <p className="text-[11px] text-slate-400">Top Up QRIS Tertunda</p>
          <p className="font-display font-extrabold text-xl text-sky-400 tabular-nums mt-1">
            {formatRupiah(stats.pendingTopUpsAmount ?? 0)}
          </p>
        </div>
        <div className="nexio-admin-card p-4">
          <p className="text-[11px] text-slate-400">Penarikan Tertunda</p>
          <p className="font-display font-extrabold text-xl text-rose-400 tabular-nums mt-1">
            {formatRupiah(stats.pendingWithdrawalsAmount)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8">
          <TransactionFlowChart
            transactions={transactions}
            withdrawals={withdrawals}
            gameOrders={gameOrders}
          />
        </div>
        <div className="xl:col-span-4">
          <BreakdownDonutChart
            withdrawals={withdrawals}
            gameOrders={gameOrders}
            creatorAdEarnings={stats.totalCreatorAdEarnings ?? 0}
            platformAdRevenue={stats.totalPlatformAdRevenue ?? 0}
            creatorSharePercent={settings.creatorSharePercent}
            platformSharePercent={settings.platformSharePercent}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6">
          <EcosystemBarChart
            items={[
              { label: 'Member', value: stats.totalUsers, color: '#38bdf8', hint: 'Akun terdaftar' },
              { label: 'Produk', value: stats.totalProducts, color: '#facc15', hint: 'Website & produk' },
              { label: 'Kerja', value: stats.totalJobs, color: '#a855f7', hint: 'Lowongan aktif' },
              { label: 'Shorts', value: stats.totalShorts, color: '#f43f5e', hint: 'Video & foto Shorts' },
              {
                label: 'Pulsa/Data',
                value: stats.totalTelecomPackages ?? 0,
                color: '#10b981',
                hint: 'Paket telekomunikasi',
              },
              { label: 'Game', value: gamesCount, color: '#f97316', hint: 'Game top up aktif' },
            ]}
          />
        </div>
        <div className="lg:col-span-6">
          <MemberBalanceLeaderboard users={users} onInspectUser={onInspectUser} />
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   3. Pengaturan — Unified Platform Settings
   ============================================================ */
interface AdminSettingsSectionProps {
  settingsForm: PlatformSettings;
  setSettingsForm: React.Dispatch<React.SetStateAction<PlatformSettings | null>>;
  onSave: (e: React.FormEvent) => Promise<void>;
}

export const AdminSettingsSection: React.FC<AdminSettingsSectionProps> = ({
  settingsForm,
  setSettingsForm,
  onSave,
}) => {
  return (
    <form onSubmit={onSave} className="space-y-5 max-w-4xl">
      <div>
        <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-amber-400" />
          Pengaturan Platform NEXIO
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Atur batas penarikan, biaya admin, spanduk pengumuman, dan aturan sistem dari satu halaman.
        </p>
      </div>

      <div className="nexio-admin-card p-5 space-y-4">
        <h3 className="font-display font-bold text-sm text-amber-300">Umum &amp; Tampilan</h3>
        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
            Banner Informasi / Pemeliharaan (tampil di atas aplikasi user jika diisi)
          </label>
          <input
            type="text"
            maxLength={180}
            value={settingsForm.maintenanceBanner || ''}
            onChange={(e) =>
              setSettingsForm({ ...settingsForm, maintenanceBanner: e.target.value })
            }
            placeholder="Kosongkan jika tidak ada pengumuman penting..."
            className="w-full h-10 px-3.5 text-sm nexio-admin-input"
          />
        </div>
        <label className="flex items-center justify-between gap-3 rounded-xl bg-black/30 border border-white/10 px-4 py-3 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-white">Aktifkan Program Referal</p>
            <p className="text-[11px] text-slate-400">
              Izinkan member mendapatkan komisi saldo/poin saat mengundang teman baru.
            </p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(settingsForm.referralEnabled)}
            onChange={(e) =>
              setSettingsForm({ ...settingsForm, referralEnabled: e.target.checked })
            }
            className="w-4 h-4 accent-amber-400"
          />
        </label>
      </div>

      <div className="nexio-admin-card p-5 space-y-4">
        <h3 className="font-display font-bold text-sm text-amber-300">Aturan Dompet &amp; Penarikan</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">Minimal Tarik Saldo (Rp)</label>
            <input
              type="number"
              min={150000}
              max={10000000}
              value={settingsForm.minWithdrawAmount}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  minWithdrawAmount: Math.max(150000, Number(e.target.value) || 150000),
                })
              }
              className="w-full h-10 px-3.5 text-sm nexio-admin-input tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">Maksimal Tarik Saldo (Rp)</label>
            <input
              type="number"
              min={150000}
              max={10000000}
              value={settingsForm.maxWithdrawAmount}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  maxWithdrawAmount: Math.min(10000000, Math.max(150000, Number(e.target.value) || 10000000)),
                })
              }
              className="w-full h-10 px-3.5 text-sm nexio-admin-input tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">
              Potongan Admin Tarik (%)
            </label>
            <input
              type="number"
              min={0}
              max={25}
              step={0.5}
              value={settingsForm.withdrawFeePercent ?? 5}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  withdrawFeePercent: Math.min(25, Math.max(0, Number(e.target.value) || 0)),
                })
              }
              className="w-full h-10 px-3.5 text-sm nexio-admin-input tabular-nums"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              Dipotong langsung dari nominal tarik (misal tarik Rp 200.000 dengan 5% = terima Rp 190.000).
            </p>
          </div>
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">Minimal Kirim Uang (Rp)</label>
            <input
              type="number"
              min={1000}
              value={settingsForm.minTransferAmount}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  minTransferAmount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full h-10 px-3.5 text-sm nexio-admin-input tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">Minimal Top Up QRIS (Rp)</label>
            <input
              type="number"
              min={50000}
              step={5000}
              value={settingsForm.minTopUpAmount ?? 50000}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  minTopUpAmount: Math.max(50000, Number(e.target.value) || 50000),
                })
              }
              className="w-full h-10 px-3.5 text-sm nexio-admin-input tabular-nums"
            />
          </div>
        </div>
      </div>

      <div className="nexio-admin-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-sm text-amber-300">
            Aturan Koin &amp; Penukaran Mingguan
          </h3>
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settingsForm.exchangeSundayOnly !== false}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  exchangeSundayOnly: e.target.checked,
                })
              }
              className="w-4 h-4 accent-amber-400"
            />
            <span>Khusus Hari Minggu (1x/minggu)</span>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">Harga 1 Koin (Rp)</label>
            <input
              type="number"
              min={1}
              value={settingsForm.coinValueRupiah ?? 25}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  coinValueRupiah: Math.max(1, Number(e.target.value) || 25),
                })
              }
              className="w-full h-10 px-3.5 text-sm nexio-admin-input tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-300 mb-1">
              Potongan Admin Tukar Koin ↔ Saldo (%)
            </label>
            <input
              type="number"
              min={0}
              max={25}
              step={0.5}
              value={settingsForm.exchangeFeePercent ?? 5}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  exchangeFeePercent: Math.min(25, Math.max(0, Number(e.target.value) || 0)),
                })
              }
              className="w-full h-10 px-3.5 text-sm nexio-admin-input tabular-nums"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        className="h-11 px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition-colors"
      >
        <Save className="w-4 h-4" />
        Simpan Semua Pengaturan
      </button>
    </form>
  );
};

/* ============================================================
   4. Keamanan — Change Admin Password & Audit Log Viewer
   ============================================================ */
interface AdminSecuritySectionProps {
  token: string;
  auditLogs: AdminAuditLog[];
  notify: (msg: string) => void;
  onRefresh: () => Promise<void>;
  onTokenRefreshed?: (newToken: string) => void;
}

export const AdminSecuritySection: React.FC<AdminSecuritySectionProps> = ({
  token,
  auditLogs,
  notify,
  onRefresh,
  onTokenRefreshed,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [logSearch, setLogSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (l) => l.action.toLowerCase().includes(q) || l.detail.toLowerCase().includes(q)
    );
  }, [auditLogs, logSearch]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (newPassword.length < 6) {
      setErr('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErr('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/ops/password', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(json.error || 'Gagal mengganti kata sandi admin.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (typeof json.token === 'string' && onTokenRefreshed) {
        onTokenRefreshed(json.token);
      } else {
        await onRefresh();
      }
      notify('Kata sandi Admin berhasil diperbarui & sesi lama dicabut.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-5 space-y-4">
        <div className="nexio-admin-card p-5 space-y-4">
          <h2 className="font-display font-bold text-base text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-400" />
            Ubah Kata Sandi Admin
          </h2>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <div>
              <label className="block text-[11px] text-slate-300 mb-1">Kata Sandi Saat Ini</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Masukkan sandi lama"
                className="w-full h-10 px-3.5 text-sm nexio-admin-input"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-300 mb-1">Kata Sandi Baru</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full h-10 px-3.5 text-sm nexio-admin-input"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-300 mb-1">Ulangi Kata Sandi Baru</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Konfirmasi sandi baru"
                className="w-full h-10 px-3.5 text-sm nexio-admin-input"
              />
            </div>
            {err && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 px-3 py-2 text-xs text-rose-200">
                {err}
              </div>
            )}
            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              {saving ? 'Menyimpan...' : 'Perbarui Kata Sandi'}
            </button>
          </form>
        </div>

        <div className="nexio-admin-card p-5 space-y-2.5 text-xs">
          <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Perlindungan Panel Admin
          </h3>
          {[
            'Token sesi admin hanya tersimpan di memori (hilang saat ditutup).',
            'Semua aksi saldo, QRIS, dan penarikan membutuhkan verifikasi admin.',
            'Setiap perubahan penting tercatat otomatis di log audit.',
          ].map((item) => (
            <p key={item} className="flex items-start gap-2 text-slate-300 leading-snug">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>{item}</span>
            </p>
          ))}
        </div>
      </div>

      <div className="lg:col-span-7 nexio-admin-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-sm text-white">Riwayat Log Audit Admin</h2>
            <p className="text-[11px] text-slate-400">{filteredLogs.length} catatan tersimpan</p>
          </div>
          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Cari aktivitas..."
              className="w-full h-8 pl-8 pr-3 text-xs nexio-admin-input"
            />
          </div>
        </div>
        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Belum ada catatan aktivitas admin.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.07] max-h-[520px] overflow-y-auto nexio-admin-scroll">
            {filteredLogs.map((log) => (
              <div key={log.id} className="px-5 py-3 text-xs space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-amber-300">{log.action}</span>
                  <span className="text-[10px] text-slate-500 font-mono tabular-nums shrink-0">
                    {new Date(log.createdAt).toLocaleString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">{log.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   5. Guide Modal — Panduan Penggunaan Panel Admin
   ============================================================ */
interface AdminGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const AdminGuideModal: React.FC<AdminGuideModalProps> = ({ open, onClose }) => {
  if (!open) return null;
  const steps = [
    { title: '1. Kelola Dompet & Top Up QRIS', desc: 'Unggah gambar QRIS resmi Anda. Setiap member yang Top Up akan masuk ke antrean untuk Anda setujui sebelum saldonya bertambah.' },
    { title: '2. Penarikan Saldo Member', desc: 'Periksa nomor rekening tujuan, transfer dana, lalu klik Setujui. Jika ditolak, dana otomatis kembali ke saldo member.' },
    { title: '3. Kelola Game & Konfirmasi QRIS', desc: 'Atur katalog game, harga nominal, lalu verifikasi pembayaran QRIS pelanggan sampai status Diamond/item terkirim.' },
    { title: '4. Kelola Website, Pulsa & Kerja', desc: 'Tambah/edit produk website digital, harga pulsa & paket data, serta lowongan kerja freelance yang tampil di aplikasi user.' },
    { title: '5. Kelola Iklan, Reward & Pengikut', desc: 'Atur bagi hasil kreator Shorts, harga paket pengikut (5rb/10rb), bonus harian, dan komisi referal.' },
    { title: '6. Laporan & Keamanan', desc: 'Pantau grafik arus kas di menu Laporan dan ganti kata sandi admin secara berkala di menu Keamanan.' },
  ];
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-[#111319] border border-amber-400/40 p-5 sm:p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            Panduan Panel Admin NEXIO
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan"
            className="w-8 h-8 rounded-full hover:bg-white/10 text-slate-300 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-2.5 max-h-[60vh] overflow-y-auto nexio-admin-scroll pr-1">
          {steps.map((s) => (
            <div key={s.title} className="rounded-xl bg-black/35 border border-white/10 p-3">
              <p className="font-display font-bold text-xs text-amber-300">{s.title}</p>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs"
        >
          Mengerti
        </button>
      </div>
    </div>
  );
};
