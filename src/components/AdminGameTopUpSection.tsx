import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Gamepad2,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  GameCatalogItem,
  GameTopUpOrder,
  GameTopUpPackage,
  GameTopUpSettings,
} from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';

interface AdminGameTopUpSectionProps {
  token: string;
  games: GameCatalogItem[];
  packages: GameTopUpPackage[];
  orders: GameTopUpOrder[];
  settings: GameTopUpSettings;
  onRefresh: () => Promise<void> | void;
  notify: (msg: string, isError?: boolean) => void;
}

const STATUS_BADGE: Record<GameTopUpOrder['status'], { label: string; cls: string }> = {
  awaiting_payment_confirmation: {
    label: 'Menunggu Konfirmasi QRIS / Admin',
    cls: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
  },
  payment_verified: {
    label: 'Pembayaran Terverifikasi',
    cls: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
  },
  processing: {
    label: 'Diproses Penyedia',
    cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/35',
  },
  delivered: {
    label: 'Selesai · Item Masuk',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  },
  rejected: {
    label: 'Ditolak',
    cls: 'bg-red-500/15 text-red-300 border-red-400/35',
  },
};

export const AdminGameTopUpSection: React.FC<AdminGameTopUpSectionProps> = ({
  token,
  games,
  packages,
  orders,
  settings,
  onRefresh,
  notify,
}) => {
  const [subTab, setSubTab] = useState<'orders' | 'catalog' | 'settings'>('orders');
  const [orderFilter, setOrderFilter] = useState<'all' | GameTopUpOrder['status']>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [providerRefs, setProviderRefs] = useState<Record<string, string>>({});

  // Game form
  const [gName, setGName] = useState('');
  const [gPublisher, setGPublisher] = useState('');
  const [gCurrency, setGCurrency] = useState('Diamond');
  const [gIdLabel, setGIdLabel] = useState('User ID');
  const [gRequiresZone, setGRequiresZone] = useState(false);
  const [gZoneLabel, setGZoneLabel] = useState('Zone ID');
  const [gAccent, setGAccent] = useState<GameCatalogItem['accent']>('indigo');

  // Package form
  const [selectedGameFilter, setSelectedGameFilter] = useState<string>('all');
  const [pGameId, setPGameId] = useState<string>(games[0]?.id || '');
  const [pLabel, setPLabel] = useState('');
  const [pBonus, setPBonus] = useState('');
  const [pTag, setPTag] = useState('');
  const [pPrice, setPPrice] = useState('');
  const [pOrigPrice, setPOrigPrice] = useState('');

  // Settings form
  const [sQrisConfirm, setSQrisConfirm] = useState(settings.requireAdminConfirmQris !== false);
  const [sSaldoConfirm, setSSaldoConfirm] = useState(Boolean(settings.requireAdminConfirmSaldo));
  const [sAutoProcess, setSAutoProcess] = useState(settings.autoProcessOnConfirm !== false);
  const [sMerchant, setSMerchant] = useState(settings.qrisMerchantName);
  const [sAccount, setSAccount] = useState(settings.qrisAccountInfo);
  const [sInstructions, setSInstructions] = useState(settings.qrisInstructions);
  const [sProvider, setSProvider] = useState(settings.providerName);
  const [savingSettings, setSavingSettings] = useState(false);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const awaitingCount = useMemo(
    () => orders.filter((o) => o.status === 'awaiting_payment_confirmation').length,
    [orders]
  );

  const filteredPackages = useMemo(() => {
    if (selectedGameFilter === 'all') return packages;
    return packages.filter((p) => p.gameId === selectedGameFilter);
  }, [packages, selectedGameFilter]);

  const callOrderAction = async (
    order: GameTopUpOrder,
    action: 'confirm-payment' | 'process' | 'deliver' | 'reject',
    body: Record<string, string> = {}
  ) => {
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/ops/game-orders/${order.id}/${action}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Aksi gagal diproses.', true);
        return;
      }
      const msgMap = {
        'confirm-payment': `Pembayaran ${order.orderCode} berhasil dikonfirmasi.`,
        process: `${order.orderCode} diteruskan ke penyedia top up.`,
        deliver: `${order.orderCode} selesai · ${order.packageLabel} masuk ke akun pelanggan.`,
        reject: `${order.orderCode} ditolak.`,
      };
      notify(msgMap[action]);
      await onRefresh();
    } catch {
      notify('Gagal terhubung ke server.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim()) return;
    setBusyId('add-game');
    try {
      const res = await fetch('/api/ops/games', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: gName.trim(),
          publisher: gPublisher.trim() || 'Official Publisher',
          currencyLabel: gCurrency.trim() || 'Diamond',
          idLabel: gIdLabel.trim() || 'User ID',
          requiresZone: gRequiresZone,
          zoneLabel: gZoneLabel.trim() || 'Zone ID',
          accent: gAccent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Gagal menambah game.', true);
        return;
      }
      setGName('');
      setGPublisher('');
      if (data.game?.id) setPGameId(data.game.id);
      notify(`Game ${data.game?.name || ''} ditambahkan.`);
      await onRefresh();
    } catch {
      notify('Gagal terhubung ke server.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleGame = async (game: GameCatalogItem) => {
    setBusyId(game.id);
    try {
      const res = await fetch(`/api/ops/games/${game.id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ active: !game.active }),
      });
      if (!res.ok) {
        notify('Gagal mengubah status game.', true);
        return;
      }
      notify(`${game.name} ${game.active ? 'dinonaktifkan' : 'diaktifkan'}.`);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteGame = async (game: GameCatalogItem) => {
    setBusyId(game.id);
    try {
      const res = await fetch(`/api/ops/games/${game.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      if (!res.ok) {
        notify('Gagal menghapus game.', true);
        return;
      }
      notify(`Game ${game.name} dihapus.`);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetGameId = pGameId || games[0]?.id;
    if (!targetGameId || !pLabel.trim() || !pPrice) {
      notify('Pilih game, nama nominal, dan harga.', true);
      return;
    }
    setBusyId('add-pkg');
    try {
      const res = await fetch('/api/ops/game-packages', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          gameId: targetGameId,
          label: pLabel.trim(),
          bonusLabel: pBonus.trim() || undefined,
          tag: pTag.trim() || undefined,
          price: Number(pPrice),
          originalPrice: pOrigPrice ? Number(pOrigPrice) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Gagal menambah nominal.', true);
        return;
      }
      setPLabel('');
      setPBonus('');
      setPTag('');
      setPPrice('');
      setPOrigPrice('');
      notify(`Nominal ${data.package?.label || ''} ditambahkan.`);
      await onRefresh();
    } catch {
      notify('Gagal terhubung ke server.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleTogglePackage = async (pkg: GameTopUpPackage) => {
    setBusyId(pkg.id);
    try {
      await fetch(`/api/ops/game-packages/${pkg.id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ active: !pkg.active }),
      });
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePackage = async (pkg: GameTopUpPackage) => {
    setBusyId(pkg.id);
    try {
      await fetch(`/api/ops/game-packages/${pkg.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      notify(`Nominal ${pkg.label} dihapus.`);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/ops/game-settings', {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({
          requireAdminConfirmQris: sQrisConfirm,
          requireAdminConfirmSaldo: sSaldoConfirm,
          autoProcessOnConfirm: sAutoProcess,
          qrisMerchantName: sMerchant.trim(),
          qrisAccountInfo: sAccount.trim(),
          qrisInstructions: sInstructions.trim(),
          providerName: sProvider.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Gagal menyimpan pengaturan.', true);
        return;
      }
      notify('Pengaturan alur Top Up Game disimpan.');
      await onRefresh();
    } catch {
      notify('Gagal terhubung ke server.', true);
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              {
                id: 'orders' as const,
                label: `Antrean Pesanan (${orders.length})`,
                badge: awaitingCount,
              },
              { id: 'catalog' as const, label: `Game & Nominal (${games.length})` },
              { id: 'settings' as const, label: 'Pengaturan QRIS & Alur' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                subTab === tab.id
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'bg-white/[0.04] border border-white/10 text-slate-300 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {tab.label}
              {'badge' in tab && tab.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                    subTab === tab.id ? 'bg-slate-950 text-amber-300' : 'bg-rose-500 text-white'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-slate-400">
          QRIS: {sQrisConfirm ? 'Konfirmasi Admin Wajib' : 'Verifikasi Otomatis'}
        </span>
      </div>

      {/* TAB 1: ORDERS QUEUE & ADMIN APPROVAL */}
      {subTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Semua'],
                ['awaiting_payment_confirmation', `Tunggu QRIS (${awaitingCount})`],
                ['payment_verified', 'Terverifikasi'],
                ['processing', 'Diproses Penyedia'],
                ['delivered', 'Selesai'],
                ['rejected', 'Ditolak'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setOrderFilter(key)}
                className={`h-8 px-3 rounded-lg text-[11px] font-semibold transition-colors ${
                  orderFilter === key
                    ? 'bg-white text-slate-950'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="nexio-admin-card p-10 text-center text-xs text-slate-400">
              Belum ada pesanan top up game pada filter ini.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((ord) => {
                const badge = STATUS_BADGE[ord.status];
                const isBusy = busyId === ord.id;
                return (
                  <div
                    key={ord.id}
                    className="nexio-admin-card p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-xs text-amber-300">
                            {ord.orderCode}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="font-display font-bold text-sm text-white">
                          {ord.gameName} · {ord.packageLabel}
                          {ord.bonusLabel ? ` (${ord.bonusLabel})` : ''}
                        </p>
                        <p className="text-xs text-slate-400 tabular-nums">
                          ID Akun: <strong className="text-slate-200">{ord.playerId}</strong>
                          {ord.zoneId ? ` (${ord.zoneId})` : ''} · {ord.userName} ({ord.userPhone})
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-display font-extrabold text-base text-white tabular-nums">
                          {formatRupiah(ord.amount)}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {ord.paymentLabel} · Ref: {ord.paymentRef}
                        </p>
                      </div>
                    </div>

                    {ord.adminNote && (
                      <p className="text-[11px] text-slate-300 bg-white/5 rounded-lg px-3 py-1.5">
                        Catatan admin: {ord.adminNote}
                      </p>
                    )}

                    {/* Action Controls */}
                    {ord.status !== 'delivered' && ord.status !== 'rejected' && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                        <input
                          type="text"
                          value={providerRefs[ord.id] || ''}
                          onChange={(e) =>
                            setProviderRefs((prev) => ({ ...prev, [ord.id]: e.target.value }))
                          }
                          placeholder="No. Ref penyedia / catatan (opsional)"
                          className="flex-1 min-w-[180px] h-9 px-3 nexio-admin-input text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
                        />

                        {ord.status === 'awaiting_payment_confirmation' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              callOrderAction(ord, 'confirm-payment', {
                                adminNote: providerRefs[ord.id] || '',
                              })
                            }
                            className="h-9 px-3.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Konfirmasi Pembayaran
                          </button>
                        )}

                        {ord.status === 'payment_verified' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              callOrderAction(ord, 'process', {
                                providerRef: providerRefs[ord.id] || '',
                              })
                            }
                            className="h-9 px-3.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white font-bold text-xs"
                          >
                            Proses ke Penyedia
                          </button>
                        )}

                        {(ord.status === 'payment_verified' || ord.status === 'processing') && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              callOrderAction(ord, 'deliver', {
                                providerRef: providerRefs[ord.id] || '',
                              })
                            }
                            className="h-9 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Tandai Item Masuk
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            callOrderAction(ord, 'reject', {
                              adminNote:
                                providerRefs[ord.id] || 'Pembayaran belum masuk / ditolak admin.',
                            })
                          }
                          className="h-9 px-3 rounded-lg bg-red-500/15 hover:bg-red-500/25 disabled:opacity-50 text-red-300 font-semibold text-xs inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GAMES & NOMINALS CRUD */}
      {subTab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Games Management */}
          <div className="space-y-4">
            <form
              onSubmit={handleCreateGame}
              className="nexio-admin-card p-4 space-y-3"
            >
              <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-amber-400" />
                Tambah Game Baru
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  placeholder="Nama game (mis. Call of Duty)"
                  className="col-span-2 h-9 px-3 nexio-admin-input text-xs text-white"
                />
                <input
                  type="text"
                  value={gPublisher}
                  onChange={(e) => setGPublisher(e.target.value)}
                  placeholder="Publisher"
                  className="h-9 px-3 nexio-admin-input text-xs text-white"
                />
                <input
                  type="text"
                  value={gCurrency}
                  onChange={(e) => setGCurrency(e.target.value)}
                  placeholder="Mata uang (Diamond/UC)"
                  className="h-9 px-3 nexio-admin-input text-xs text-white"
                />
                <input
                  type="text"
                  value={gIdLabel}
                  onChange={(e) => setGIdLabel(e.target.value)}
                  placeholder="Label ID (User ID)"
                  className="h-9 px-3 nexio-admin-input text-xs text-white"
                />
                <select
                  value={gAccent}
                  onChange={(e) => setGAccent(e.target.value as GameCatalogItem['accent'])}
                  className="h-9 px-3 rounded-lg bg-[#0B0C0E] border border-white/10 text-xs text-white"
                >
                  <option value="indigo">Indigo</option>
                  <option value="amber">Amber</option>
                  <option value="emerald">Emerald</option>
                  <option value="sky">Sky</option>
                  <option value="rose">Rose</option>
                  <option value="violet">Violet</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gRequiresZone}
                    onChange={(e) => setGRequiresZone(e.target.checked)}
                    className="rounded"
                  />
                  Wajib isi Zone / Server ID
                </label>
                {gRequiresZone && (
                  <input
                    type="text"
                    value={gZoneLabel}
                    onChange={(e) => setGZoneLabel(e.target.value)}
                    placeholder="Zone ID"
                    className="w-28 h-8 px-2 nexio-admin-input text-xs text-white"
                  />
                )}
              </div>
              <button
                type="submit"
                disabled={busyId === 'add-game'}
                className="w-full h-9 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Simpan Game
              </button>
            </form>

            <div className="nexio-admin-card divide-y divide-white/10 overflow-hidden">
              {games.map((game) => (
                <div key={game.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-white truncate">
                      {game.name}{' '}
                      <span className="text-slate-400 font-normal">({game.currencyLabel})</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {game.publisher} · {game.requiresZone ? `${game.idLabel} + ${game.zoneLabel}` : game.idLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === game.id}
                      onClick={() => handleToggleGame(game)}
                      className={`h-7 px-2.5 rounded-lg text-[10px] font-bold ${
                        game.active
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {game.active ? 'Aktif' : 'Nonaktif'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === game.id}
                      onClick={() => handleDeleteGame(game)}
                      aria-label={`Hapus ${game.name}`}
                      className="w-7 h-7 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25 flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Nominal Packages Management */}
          <div className="space-y-4">
            <form
              onSubmit={handleCreatePackage}
              className="nexio-admin-card p-4 space-y-3"
            >
              <h3 className="font-display font-bold text-sm text-white">
                Tambah Nominal Top Up
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={pGameId || games[0]?.id || ''}
                  onChange={(e) => setPGameId(e.target.value)}
                  className="col-span-2 h-9 px-3 rounded-lg bg-[#0B0C0E] border border-white/10 text-xs text-white"
                >
                  {games.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={pLabel}
                  onChange={(e) => setPLabel(e.target.value)}
                  placeholder="Nominal (mis. 86 Diamond)"
                  className="h-9 px-3 nexio-admin-input text-xs text-white"
                />
                <input
                  type="text"
                  value={pBonus}
                  onChange={(e) => setPBonus(e.target.value)}
                  placeholder="Bonus (opsional)"
                  className="h-9 px-3 nexio-admin-input text-xs text-white"
                />
                <input
                  type="number"
                  required
                  min={100}
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  placeholder="Harga jual (Rp)"
                  className="h-9 px-3 nexio-admin-input text-xs text-white"
                />
                <input
                  type="number"
                  min={0}
                  value={pOrigPrice}
                  onChange={(e) => setPOrigPrice(e.target.value)}
                  placeholder="Harga coret (opsional)"
                  className="h-9 px-3 nexio-admin-input text-xs text-white"
                />
                <input
                  type="text"
                  value={pTag}
                  onChange={(e) => setPTag(e.target.value)}
                  placeholder="Label promo (mis. Terlaris)"
                  className="col-span-2 h-9 px-3 nexio-admin-input text-xs text-white"
                />
              </div>
              <button
                type="submit"
                disabled={busyId === 'add-pkg'}
                className="w-full h-9 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Simpan Nominal
              </button>
            </form>

            <div className="space-y-2">
              <select
                value={selectedGameFilter}
                onChange={(e) => setSelectedGameFilter(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#12141A] border border-white/10 text-xs text-white"
              >
                <option value="all">Semua Game ({packages.length} nominal)</option>
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>

              <div className="nexio-admin-card divide-y divide-white/10 max-h-96 overflow-y-auto">
                {filteredPackages.map((pkg) => {
                  const g = games.find((x) => x.id === pkg.gameId);
                  return (
                    <div key={pkg.id} className="p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-white truncate">
                          {pkg.label}{' '}
                          {pkg.bonusLabel && (
                            <span className="text-emerald-400 font-normal">{pkg.bonusLabel}</span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {g?.name || 'Game'} · {formatRupiah(pkg.price)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePackage(pkg)}
                          className={`h-7 px-2 rounded-lg text-[10px] font-bold ${
                            pkg.active
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {pkg.active ? 'Aktif' : 'Off'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePackage(pkg)}
                          aria-label={`Hapus ${pkg.label}`}
                          className="w-7 h-7 rounded-lg bg-red-500/15 text-red-300 flex items-center justify-center"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: QRIS & APPROVAL FLOW SETTINGS */}
      {subTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="nexio-admin-card p-5 space-y-4 max-w-2xl"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-white/10">
            <Settings className="w-4 h-4 text-amber-400" />
            <h3 className="font-display font-bold text-sm text-white">
              Aturan Konfirmasi Pembayaran &amp; Penyedia Top Up
            </h3>
          </div>

          <div className="divide-y divide-white/10">
            <div className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">
                  Pembayaran QRIS wajib dikonfirmasi Admin
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Pesanan QRIS akan berhenti di tahap menunggu verifikasi sampai Admin menekan Konfirmasi.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sQrisConfirm}
                onClick={() => setSQrisConfirm((v) => !v)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  sQrisConfirm ? 'bg-amber-400' : 'bg-white/15'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    sQrisConfirm ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">
                  Pembayaran Saldo NEXIO wajib dikonfirmasi Admin
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Jika nonaktif, pembayaran dengan Saldo langsung terverifikasi otomatis.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sSaldoConfirm}
                onClick={() => setSSaldoConfirm((v) => !v)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  sSaldoConfirm ? 'bg-amber-400' : 'bg-white/15'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    sSaldoConfirm ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-white">
                  Otomatis proses ke penyedia setelah diverifikasi
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Begitu pembayaran dikonfirmasi, status langsung berpindah ke &ldquo;Diproses oleh penyedia top up&rdquo;.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sAutoProcess}
                onClick={() => setSAutoProcess((v) => !v)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  sAutoProcess ? 'bg-amber-400' : 'bg-white/15'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    sAutoProcess ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Nama Merchant QRIS
              </label>
              <input
                type="text"
                value={sMerchant}
                onChange={(e) => setSMerchant(e.target.value)}
                className="w-full h-9 px-3 nexio-admin-input text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Nama Penyedia Top Up
              </label>
              <input
                type="text"
                value={sProvider}
                onChange={(e) => setSProvider(e.target.value)}
                className="w-full h-9 px-3 nexio-admin-input text-xs text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Info Tujuan QRIS / DANA
              </label>
              <input
                type="text"
                value={sAccount}
                onChange={(e) => setSAccount(e.target.value)}
                className="w-full h-9 px-3 nexio-admin-input text-xs text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Petunjuk Pembayaran QRIS untuk Pelanggan
              </label>
              <textarea
                rows={3}
                value={sInstructions}
                onChange={(e) => setSInstructions(e.target.value)}
                className="w-full p-3 nexio-admin-input text-xs text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="h-10 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Alur'}
          </button>
        </form>
      )}
    </div>
  );
};
