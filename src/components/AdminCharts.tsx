import React, { useMemo, useState } from 'react';
import { BarChart3, PieChart, TrendingUp, Users } from 'lucide-react';
import {
  AdminUserRecord,
  GameTopUpOrder,
  WalletTransaction,
  WithdrawalRequest,
} from '../types/nexio';
import { formatRupiah } from '../data/mockCatalog';

interface GlobalTx extends WalletTransaction {
  userName: string;
  userPhone: string;
}

function formatCompactRp(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}jt`;
  if (abs >= 1_000) return `${Math.round(value / 1_000)}rb`;
  return `${Math.round(value)}`;
}

/* ============================================================
   1. Interactive Area / Line Chart — Arus Transaksi Member
   ============================================================ */
interface TransactionFlowChartProps {
  transactions: GlobalTx[];
  withdrawals: WithdrawalRequest[];
  gameOrders: GameTopUpOrder[];
}

export const TransactionFlowChart: React.FC<TransactionFlowChartProps> = ({
  transactions,
  withdrawals,
  gameOrders,
}) => {
  const [seriesFilter, setSeriesFilter] = useState<'both' | 'credit' | 'debit'>('both');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chartData = useMemo(() => {
    // Group real platform transactions into clean chronological buckets (max 8 points)
    const buckets: { label: string; credit: number; debit: number; count: number }[] = [];

    // Take latest up to 24 real transactions and reverse to oldest->newest
    const ordered = [...transactions].slice(0, 24).reverse();

    if (ordered.length > 0) {
      const bucketSize = Math.max(1, Math.ceil(ordered.length / 8));
      for (let i = 0; i < ordered.length; i += bucketSize) {
        const chunk = ordered.slice(i, i + bucketSize);
        let credit = 0;
        let debit = 0;
        chunk.forEach((tx) => {
          if (tx.type === 'credit') credit += tx.amount;
          else debit += tx.amount;
        });
        const label =
          chunk.length === 1
            ? chunk[0].userName.split(' ')[0].slice(0, 8)
            : `Grup ${buckets.length + 1}`;
        buckets.push({ label, credit, debit, count: chunk.length });
      }
    }

    // Add real withdrawal & game totals if transactions list is sparse
    if (buckets.length === 0) {
      const approvedWd = withdrawals
        .filter((w) => w.status === 'approved')
        .reduce((s, w) => s + w.amount, 0);
      const pendingWd = withdrawals
        .filter((w) => w.status === 'pending')
        .reduce((s, w) => s + w.amount, 0);
      const gameDone = gameOrders
        .filter((o) => o.status === 'delivered')
        .reduce((s, o) => s + o.amount, 0);
      const gameQueue = gameOrders
        .filter((o) => o.status !== 'delivered' && o.status !== 'rejected')
        .reduce((s, o) => s + o.amount, 0);

      if (approvedWd > 0 || pendingWd > 0 || gameDone > 0 || gameQueue > 0) {
        buckets.push(
          { label: 'Game Selesai', credit: gameDone, debit: 0, count: 1 },
          { label: 'Game Antrean', credit: gameQueue, debit: 0, count: 1 },
          { label: 'Tarik Cair', credit: 0, debit: approvedWd, count: 1 },
          { label: 'Tarik Pending', credit: 0, debit: pendingWd, count: 1 }
        );
      }
    }

    // Compute headline totals across ALL recent transactions
    const totalCredit = transactions
      .filter((t) => t.type === 'credit')
      .reduce((s, t) => s + t.amount, 0);
    const totalDebit = transactions
      .filter((t) => t.type === 'debit')
      .reduce((s, t) => s + t.amount, 0);

    const maxVal = Math.max(
      1,
      ...buckets.map((b) =>
        seriesFilter === 'credit'
          ? b.credit
          : seriesFilter === 'debit'
          ? b.debit
          : Math.max(b.credit, b.debit)
      )
    );

    return { buckets, totalCredit, totalDebit, maxVal };
  }, [transactions, withdrawals, gameOrders, seriesFilter]);

  const width = 620;
  const height = 220;
  const padL = 52;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const { buckets, totalCredit, totalDebit, maxVal } = chartData;

  const points = useMemo(() => {
    if (buckets.length === 0) return [];
    const step = buckets.length > 1 ? plotW / (buckets.length - 1) : 0;
    return buckets.map((b, i) => {
      const x = buckets.length === 1 ? padL + plotW / 2 : padL + i * step;
      const yCredit = padT + plotH - (b.credit / maxVal) * plotH;
      const yDebit = padT + plotH - (b.debit / maxVal) * plotH;
      return { ...b, x, yCredit, yDebit };
    });
  }, [buckets, maxVal, plotW, plotH]);

  const buildSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const cx = (prev.x + curr.x) / 2;
      d += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
    }
    return d;
  };

  const creditPts = points.map((p) => ({ x: p.x, y: p.yCredit }));
  const debitPts = points.map((p) => ({ x: p.x, y: p.yDebit }));
  const creditLine = buildSmoothPath(creditPts);
  const debitLine = buildSmoothPath(debitPts);
  const baseBottom = padT + plotH;

  const creditArea =
    creditPts.length > 1
      ? `${creditLine} L ${creditPts[creditPts.length - 1].x} ${baseBottom} L ${creditPts[0].x} ${baseBottom} Z`
      : '';
  const debitArea =
    debitPts.length > 1
      ? `${debitLine} L ${debitPts[debitPts.length - 1].x} ${baseBottom} L ${debitPts[0].x} ${baseBottom} Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="nexio-admin-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            Grafik Arus Transaksi Member
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            Masuk <span className="text-emerald-400 font-semibold">{formatRupiah(totalCredit)}</span>
            <span className="mx-1.5 text-slate-600">·</span>
            Keluar <span className="text-rose-400 font-semibold">{formatRupiah(totalDebit)}</span>
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-black/35 border border-white/10">
          {(
            [
              ['both', 'Semua'],
              ['credit', 'Masuk'],
              ['debit', 'Keluar'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSeriesFilter(id)}
              className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                seriesFilter === id
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="h-[220px] rounded-xl bg-black/25 border border-dashed border-white/10 flex flex-col items-center justify-center text-center px-6 gap-2">
          <BarChart3 className="w-7 h-7 text-slate-600" />
          <p className="text-xs font-semibold text-slate-300">Belum ada data transaksi tercatat</p>
          <p className="text-[11px] text-slate-500 max-w-xs">
            Grafik garis akan otomatis tergambar saat member mulai melakukan top up, pembelian, atau penarikan saldo.
          </p>
        </div>
      ) : (
        <div className="relative">
          {/* Interactive Hover Tooltip */}
          {hovered && (
            <div className="absolute top-1 right-2 z-10 pointer-events-none rounded-xl bg-[#0B0E16]/95 border border-white/15 px-3 py-2 text-[11px] shadow-xl backdrop-blur-sm">
              <p className="font-bold text-white mb-1">
                {hovered.label} · {hovered.count} trx
              </p>
              {(seriesFilter === 'both' || seriesFilter === 'credit') && (
                <p className="text-emerald-400 tabular-nums flex items-center justify-between gap-3">
                  <span>Masuk</span>
                  <span className="font-bold">{formatRupiah(hovered.credit)}</span>
                </p>
              )}
              {(seriesFilter === 'both' || seriesFilter === 'debit') && (
                <p className="text-rose-400 tabular-nums flex items-center justify-between gap-3">
                  <span>Keluar</span>
                  <span className="font-bold">{formatRupiah(hovered.debit)}</span>
                </p>
              )}
            </div>
          )}

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-[220px] overflow-visible select-none"
            role="img"
            aria-label="Grafik arus transaksi masuk dan keluar member"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="admCreditGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="admDebitGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal gridlines + Y labels */}
            {yTicks.map((t) => {
              const y = padT + plotH - t * plotH;
              const val = maxVal * t;
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="rgba(148,163,184,0.1)"
                    strokeDasharray={t === 0 ? undefined : '4 4'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#64748b"
                    fontSize="10"
                    className="tabular-nums font-mono"
                  >
                    {formatCompactRp(val)}
                  </text>
                </g>
              );
            })}

            {/* Area fills */}
            {(seriesFilter === 'both' || seriesFilter === 'credit') && creditArea && (
              <path d={creditArea} fill="url(#admCreditGrad)" />
            )}
            {(seriesFilter === 'both' || seriesFilter === 'debit') && debitArea && (
              <path d={debitArea} fill="url(#admDebitGrad)" />
            )}

            {/* Smooth lines */}
            {(seriesFilter === 'both' || seriesFilter === 'credit') && creditLine && (
              <path
                d={creditLine}
                fill="none"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeLinecap="round"
                pathLength="1"
                className="adm-line-draw"
              />
            )}
            {(seriesFilter === 'both' || seriesFilter === 'debit') && debitLine && (
              <path
                d={debitLine}
                fill="none"
                stroke="#f43f5e"
                strokeWidth="2.5"
                strokeLinecap="round"
                pathLength="1"
                className="adm-line-draw"
              />
            )}

            {/* Vertical hover crosshair */}
            {hovered && (
              <line
                x1={hovered.x}
                x2={hovered.x}
                y1={padT}
                y2={baseBottom}
                stroke="rgba(245,158,11,0.45)"
                strokeDasharray="3 3"
              />
            )}

            {/* Data points & hit zones */}
            {points.map((p, idx) => {
              const isHover = hoveredIdx === idx;
              return (
                <g
                  key={idx}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => setHoveredIdx(isHover ? null : idx)}
                  className="cursor-pointer"
                >
                  <rect
                    x={p.x - plotW / Math.max(2, points.length * 2)}
                    y={padT}
                    width={plotW / Math.max(1, points.length)}
                    height={plotH + padB}
                    fill="transparent"
                  />
                  {(seriesFilter === 'both' || seriesFilter === 'credit') && (
                    <circle
                      cx={p.x}
                      cy={p.yCredit}
                      r={isHover ? 5.5 : 3.5}
                      fill="#10b981"
                      stroke="#07090e"
                      strokeWidth="2"
                    />
                  )}
                  {(seriesFilter === 'both' || seriesFilter === 'debit') && (
                    <circle
                      cx={p.x}
                      cy={p.yDebit}
                      r={isHover ? 5.5 : 3.5}
                      fill="#f43f5e"
                      stroke="#07090e"
                      strokeWidth="2"
                    />
                  )}
                  <text
                    x={p.x}
                    y={height - 10}
                    textAnchor="middle"
                    fill={isHover ? '#fbbf24' : '#94a3b8'}
                    fontSize="10"
                    className="font-medium"
                  >
                    {p.label}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                Uang Masuk (Credit)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                Uang Keluar (Debit)
              </span>
            </div>
            <span className="hidden sm:inline text-slate-500">Arahkan kursor untuk detail</span>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================
   2. Interactive Donut Chart — Status Antrean & Bagi Hasil Iklan
   ============================================================ */
interface BreakdownDonutChartProps {
  withdrawals: WithdrawalRequest[];
  gameOrders: GameTopUpOrder[];
  creatorAdEarnings: number;
  platformAdRevenue: number;
  creatorSharePercent: number;
  platformSharePercent: number;
}

export const BreakdownDonutChart: React.FC<BreakdownDonutChartProps> = ({
  withdrawals,
  gameOrders,
  creatorAdEarnings,
  platformAdRevenue,
  creatorSharePercent,
  platformSharePercent,
}) => {
  const [mode, setMode] = useState<'withdrawals' | 'games' | 'ads'>('withdrawals');
  const [activeSlice, setActiveSlice] = useState<number | null>(null);

  const dataset = useMemo(() => {
    if (mode === 'withdrawals') {
      return {
        unit: 'Pengajuan',
        isCurrency: false,
        slices: [
          {
            label: 'Menunggu',
            value: withdrawals.filter((w) => w.status === 'pending').length,
            color: '#f59e0b',
          },
          {
            label: 'Disetujui',
            value: withdrawals.filter((w) => w.status === 'approved').length,
            color: '#10b981',
          },
          {
            label: 'Ditolak',
            value: withdrawals.filter((w) => w.status === 'rejected').length,
            color: '#f43f5e',
          },
        ],
      };
    }
    if (mode === 'games') {
      return {
        unit: 'Pesanan',
        isCurrency: false,
        slices: [
          {
            label: 'Tunggu QRIS',
            value: gameOrders.filter((o) => o.status === 'awaiting_payment_confirmation').length,
            color: '#f59e0b',
          },
          {
            label: 'Diproses',
            value: gameOrders.filter(
              (o) => o.status === 'payment_verified' || o.status === 'processing'
            ).length,
            color: '#38bdf8',
          },
          {
            label: 'Selesai',
            value: gameOrders.filter((o) => o.status === 'delivered').length,
            color: '#10b981',
          },
          {
            label: 'Ditolak',
            value: gameOrders.filter((o) => o.status === 'rejected').length,
            color: '#f43f5e',
          },
        ],
      };
    }
    return {
      unit: 'Total Iklan',
      isCurrency: true,
      slices: [
        {
          label: `Kreator (${creatorSharePercent}%)`,
          value: creatorAdEarnings,
          color: '#38bdf8',
        },
        {
          label: `NEXIO (${platformSharePercent}%)`,
          value: platformAdRevenue,
          color: '#f59e0b',
        },
      ],
    };
  }, [
    mode,
    withdrawals,
    gameOrders,
    creatorAdEarnings,
    platformAdRevenue,
    creatorSharePercent,
    platformSharePercent,
  ]);

  const total = dataset.slices.reduce((s, x) => s + x.value, 0);
  const radius = 56;
  const strokeW = 18;
  const circ = 2 * Math.PI * radius;

  let offsetAcc = 0;
  const segments = dataset.slices.map((sl) => {
    const frac = total > 0 ? sl.value / total : 0;
    const dashLen = frac * circ;
    const dashOffset = -offsetAcc;
    offsetAcc += dashLen;
    return { ...sl, frac, dashLen, dashOffset };
  });

  const focused = activeSlice !== null ? segments[activeSlice] : null;

  return (
    <div className="nexio-admin-card p-5 flex flex-col justify-between gap-4 h-full">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
            <PieChart className="w-4 h-4 text-sky-400" />
            Distribusi &amp; Proporsi
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Pilih kategori data di bawah</p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/35 border border-white/10">
        {(
          [
            ['withdrawals', 'Penarikan'],
            ['games', 'Game'],
            ['ads', 'Iklan'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMode(id);
              setActiveSlice(null);
            }}
            className={`h-7 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              mode === id
                ? 'bg-white text-slate-950 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Donut SVG */}
      <div className="flex items-center justify-center py-1">
        <div className="relative w-40 h-40">
          <svg
            viewBox="0 0 150 150"
            className="w-full h-full -rotate-90"
            role="img"
            aria-label="Grafik donat distribusi data admin"
            onMouseLeave={() => setActiveSlice(null)}
          >
            <circle
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke="rgba(148,163,184,0.12)"
              strokeWidth={strokeW}
            />
            {total > 0 &&
              segments.map((seg, idx) => (
                <circle
                  key={seg.label}
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={activeSlice === idx ? strokeW + 3 : strokeW}
                  strokeDasharray={`${Math.max(0, seg.dashLen - 1.5)} ${circ}`}
                  strokeDashoffset={seg.dashOffset}
                  onMouseEnter={() => setActiveSlice(idx)}
                  className="transition-all duration-200 cursor-pointer"
                />
              ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
            <span className="font-display font-extrabold text-lg text-white tabular-nums leading-tight">
              {focused
                ? dataset.isCurrency
                  ? formatCompactRp(focused.value)
                  : focused.value
                : dataset.isCurrency
                ? formatCompactRp(total)
                : total}
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[90px]">
              {focused ? focused.label : dataset.unit}
            </span>
          </div>
        </div>
      </div>

      {/* Clear Legend with Explicit Counts & Percentages */}
      <div className="space-y-2 pt-1 border-t border-white/10">
        {segments.map((seg, idx) => {
          const pct = total > 0 ? Math.round(seg.frac * 100) : 0;
          return (
            <button
              key={seg.label}
              type="button"
              onMouseEnter={() => setActiveSlice(idx)}
              onMouseLeave={() => setActiveSlice(null)}
              onClick={() => setActiveSlice(activeSlice === idx ? null : idx)}
              className={`w-full flex items-center justify-between text-xs px-2 py-1 rounded-lg transition-colors ${
                activeSlice === idx ? 'bg-white/10' : 'hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-2 text-slate-200 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate">{seg.label}</span>
              </span>
              <span className="tabular-nums text-slate-300 font-semibold shrink-0 ml-2">
                {dataset.isCurrency ? formatCompactRp(seg.value) : seg.value}{' '}
                <span className="text-slate-500 font-normal">({pct}%)</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================
   3. Vertical Bar Chart — Ringkasan Ekosistem NEXIO
   ============================================================ */
interface EcosystemBarChartProps {
  items: { label: string; value: number; color: string; hint: string }[];
}

export const EcosystemBarChart: React.FC<EcosystemBarChartProps> = ({ items }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxVal = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="nexio-admin-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            Grafik Komposisi Ekosistem
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Jumlah data aktif pada setiap layanan NEXIO
          </p>
        </div>
        {hoverIdx !== null && items[hoverIdx] && (
          <span className="text-xs font-semibold text-amber-300 tabular-nums shrink-0">
            {items[hoverIdx].label}: {items[hoverIdx].value.toLocaleString('id-ID')}
          </span>
        )}
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 items-end h-[180px] pt-6 px-1">
        {items.map((item, idx) => {
          const heightPct = Math.max(8, Math.round((item.value / maxVal) * 100));
          const isHover = hoverIdx === idx;
          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="flex flex-col items-center justify-end h-full gap-2 group cursor-default"
            >
              <span
                className={`text-[11px] font-bold tabular-nums transition-colors ${
                  isHover ? 'text-white' : 'text-slate-300'
                }`}
              >
                {item.value.toLocaleString('id-ID')}
              </span>
              <div className="w-full flex-1 flex items-end justify-center">
                <div
                  className="w-full max-w-[44px] rounded-t-xl adm-bar-grow transition-opacity"
                  style={{
                    height: `${heightPct}%`,
                    background: `linear-gradient(180deg, ${item.color} 0%, ${item.color}55 100%)`,
                    opacity: hoverIdx === null || isHover ? 1 : 0.45,
                    animationDelay: `${idx * 45}ms`,
                  }}
                  title={`${item.label}: ${item.value} (${item.hint})`}
                />
              </div>
              <span className="text-[11px] text-slate-400 text-center truncate w-full font-medium">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================
   4. Horizontal Bar Leaderboard — Member Saldo Teratas
   ============================================================ */
interface MemberLeaderboardProps {
  users: AdminUserRecord[];
  onInspectUser: (user: AdminUserRecord) => void;
}

export const MemberBalanceLeaderboard: React.FC<MemberLeaderboardProps> = ({
  users,
  onInspectUser,
}) => {
  const [metric, setMetric] = useState<'balance' | 'referral'>('balance');

  const top = useMemo(() => {
    const sorted = [...users].sort((a, b) =>
      metric === 'balance'
        ? b.walletBalance - a.walletBalance
        : b.referralCount - a.referralCount
    );
    return sorted.slice(0, 5);
  }, [users, metric]);

  const maxVal = Math.max(
    1,
    ...top.map((u) => (metric === 'balance' ? u.walletBalance : u.referralCount))
  );

  return (
    <div className="nexio-admin-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-sm text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-400" />
            Peringkat Member Teratas
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">Klik nama member untuk lihat detail</p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-black/35 border border-white/10">
          <button
            type="button"
            onClick={() => setMetric('balance')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
              metric === 'balance' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Saldo
          </button>
          <button
            type="button"
            onClick={() => setMetric('referral')}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
              metric === 'referral' ? 'bg-amber-400 text-slate-950' : 'text-slate-400 hover:text-white'
            }`}
          >
            Referal
          </button>
        </div>
      </div>

      {top.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          Belum ada member terdaftar.
        </div>
      ) : (
        <div className="space-y-3">
          {top.map((u, idx) => {
            const val = metric === 'balance' ? u.walletBalance : u.referralCount;
            const pct = Math.max(4, Math.round((val / maxVal) * 100));
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => onInspectUser(u)}
                className="w-full text-left group space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-5 text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                      0{idx + 1}.
                    </span>
                    <span className="font-semibold text-slate-100 group-hover:text-amber-300 transition-colors truncate">
                      {u.name}
                    </span>
                  </span>
                  <span className="font-bold tabular-nums text-white shrink-0">
                    {metric === 'balance'
                      ? formatRupiah(u.walletBalance)
                      : `${u.referralCount} undangan`}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full adm-bar-h"
                    style={{
                      width: `${pct}%`,
                      background:
                        metric === 'balance'
                          ? 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)'
                          : 'linear-gradient(90deg, #10b981 0%, #34d399 100%)',
                      animationDelay: `${idx * 50}ms`,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================
   5. Glowing Gold Activity Chart — Grafik Aktivitas (Mockup Match)
   ============================================================ */
interface GoldActivityChartProps {
  transactions: GlobalTx[];
  withdrawals: WithdrawalRequest[];
  topUps: { amount: number; createdAt: string; status: string }[];
  gameOrders: GameTopUpOrder[];
}

export const GoldActivityChart: React.FC<GoldActivityChartProps> = ({
  transactions,
  withdrawals,
  topUps,
  gameOrders,
}) => {
  const [range, setRange] = useState<'7d' | 'all'>('7d');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const now = new Date();
    const buckets: { label: string; value: number; count: number; dateKey: string }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      buckets.push({
        label: dayNames[d.getDay()],
        value: 0,
        count: 0,
        dateKey: d.toISOString().slice(0, 10),
      });
    }

    const addEvent = (iso?: string, amount = 0) => {
      if (!iso) return;
      const key = String(iso).slice(0, 10);
      const found = buckets.find((b) => b.dateKey === key);
      if (found) {
        found.value += Math.max(0, Number(amount) || 0);
        found.count += 1;
      } else if (range === 'all') {
        buckets[buckets.length - 1].value += Math.max(0, Number(amount) || 0);
        buckets[buckets.length - 1].count += 1;
      }
    };

    withdrawals.forEach((w) => addEvent(w.createdAt, w.amount));
    topUps.forEach((t) => addEvent(t.createdAt, t.amount));
    gameOrders.forEach((g) => addEvent(g.createdAt, g.amount));

    // Also include recent wallet transactions without ISO timestamp into today/recent buckets smoothly
    const txValues = transactions.map((t) => Math.max(0, Number(t.amount) || 0));
    if (txValues.length > 0 && buckets.every((b) => b.value === 0)) {
      const sliced = [...txValues].slice(0, 7).reverse();
      sliced.forEach((val, i) => {
        const idx = Math.max(0, buckets.length - sliced.length + i);
        buckets[idx].value += val;
        buckets[idx].count += 1;
      });
    } else if (range === 'all') {
      const totalTx = txValues.reduce((s, v) => s + v, 0);
      if (totalTx > 0) {
        buckets[buckets.length - 1].value += totalTx;
        buckets[buckets.length - 1].count += txValues.length;
      }
    }

    const total = buckets.reduce((s, b) => s + b.value, 0);
    const maxVal = Math.max(1000, ...buckets.map((b) => b.value));
    let peakIdx = 0;
    buckets.forEach((b, idx) => {
      if (b.value >= buckets[peakIdx].value) peakIdx = idx;
    });

    return { buckets, total, maxVal, peakIdx };
  }, [transactions, withdrawals, topUps, gameOrders, range]);

  const width = 620;
  const height = 225;
  const padL = 52;
  const padR = 20;
  const padT = 30;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const baseBottom = padT + plotH;

  const points = series.buckets.map((b, i) => {
    const x = padL + (i / Math.max(1, series.buckets.length - 1)) * plotW;
    const y = padT + plotH - (b.value / series.maxVal) * plotH;
    return { ...b, x, y };
  });

  let linePath = '';
  if (points.length > 0) {
    linePath = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      const cx = (p0.x + p1.x) / 2;
      linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
  }
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${baseBottom} L ${points[0].x} ${baseBottom} Z`
      : '';

  const yTicks = [0, 0.33, 0.66, 1];
  const activePoint =
    hoveredIdx !== null ? points[hoveredIdx] : series.total > 0 ? points[series.peakIdx] : null;

  return (
    <div className="nexio-admin-card p-5 h-full flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/30 text-amber-400 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm sm:text-base text-white truncate">
              Grafik Aktivitas
            </h2>
            <p className="text-[11px] text-slate-400 tabular-nums truncate">
              Total volume: <span className="text-amber-300 font-semibold">{formatRupiah(series.total)}</span>
            </p>
          </div>
        </div>

        <select
          value={range}
          onChange={(e) => setRange(e.target.value as '7d' | 'all')}
          aria-label="Pilih rentang waktu grafik"
          className="h-8 px-3 rounded-xl bg-black/50 border border-white/15 text-xs font-semibold text-slate-100 focus:outline-none focus:border-amber-400/60"
        >
          <option value="7d">7 Hari</option>
          <option value="all">Semua</option>
        </select>
      </div>

      <div className="relative flex-1 flex items-center">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[215px] overflow-visible select-none"
          role="img"
          aria-label="Grafik aktivitas platform NEXIO"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="nexioGoldArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#facc15" stopOpacity="0.42" />
              <stop offset="65%" stopColor="#eab308" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#eab308" stopOpacity="0" />
            </linearGradient>
            <filter id="nexioGoldGlow" x="-15%" y="-20%" width="130%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {yTicks.map((t) => {
            const y = padT + plotH - t * plotH;
            return (
              <g key={t}>
                <line
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="rgba(255,255,255,0.08)"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#9ca3af"
                  fontSize="11"
                  className="tabular-nums"
                >
                  {formatCompactRp(series.maxVal * t)}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#nexioGoldArea)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#facc15"
              strokeWidth="3"
              strokeLinecap="round"
              filter="url(#nexioGoldGlow)"
              pathLength="1"
              className="adm-line-draw"
            />
          )}

          {/* Vertical subtle dashed crosshair on active point */}
          {activePoint && (
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={activePoint.y}
              y2={baseBottom}
              stroke="rgba(250,204,21,0.35)"
              strokeDasharray="3 3"
            />
          )}

          {points.map((p, idx) => {
            const isActive = activePoint?.dateKey === p.dateKey;
            return (
              <g
                key={p.dateKey}
                onMouseEnter={() => setHoveredIdx(idx)}
                onClick={() => setHoveredIdx(idx)}
                className="cursor-pointer"
              >
                <rect
                  x={p.x - plotW / 14}
                  y={padT - 12}
                  width={plotW / 7}
                  height={plotH + padB + 12}
                  fill="transparent"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isActive ? 6 : 4.2}
                  fill={isActive ? '#fef08a' : '#facc15'}
                  stroke="#0b0c10"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={height - 10}
                  textAnchor="middle"
                  fill={isActive ? '#fde047' : '#9ca3af'}
                  fontSize="11"
                  fontWeight={isActive ? '700' : '500'}
                >
                  {p.label}
                </text>
              </g>
            );
          })}

          {/* Floating Peak / Active Callout Pill */}
          {activePoint && (
            <g
              transform={`translate(${Math.min(
                width - 96,
                Math.max(padL, activePoint.x - 42)
              )}, ${Math.max(2, activePoint.y - 30)})`}
            >
              <rect
                width="84"
                height="22"
                rx="11"
                fill="rgba(20, 22, 29, 0.96)"
                stroke="rgba(250, 204, 21, 0.45)"
              />
              <text
                x="42"
                y="14.5"
                textAnchor="middle"
                fill="#fef08a"
                fontSize="10.5"
                fontWeight="700"
                className="tabular-nums"
              >
                {formatCompactRp(activePoint.value)}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

