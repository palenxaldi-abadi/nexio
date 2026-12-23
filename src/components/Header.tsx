import React, { useState } from 'react';
import { Bell, Search, Settings, ShoppingBag, User, X, CheckCheck } from 'lucide-react';
import { AuthUser, NavTab, NotificationItem } from '../types/nexio';
import { NexioLogoMark } from './Artworks';

interface HeaderProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  currentUser: AuthUser | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onSecretTapLogo?: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'kerja', label: 'Kerja' },
  { id: 'reward', label: 'Reward' },
  { id: 'dompet', label: 'Dompet' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  notifications,
  onMarkAllRead,
  cartCount,
  onOpenCart,
  onOpenProfile,
  onOpenSettings,
  currentUser,
  onOpenAuth,
  onSecretTapLogo,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-40 bg-[#0B0C0E] text-white border-b border-white/10">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-5">
        {/* Brand */}
        <button
          type="button"
          onClick={() => {
            onSelectTab('home');
            onSecretTapLogo?.();
          }}
          className="flex items-center gap-1.5 sm:gap-2 shrink-0 text-left focus-visible:outline-2 focus-visible:outline-amber-400 rounded-lg py-1"
        >
          <NexioLogoMark className="w-6 h-6 sm:w-8 sm:h-8 shrink-0" />
          <div className="leading-none">
            <span className="font-display font-extrabold text-sm sm:text-xl tracking-tight text-white block whitespace-nowrap">
              NEXIO
            </span>
            <span className="hidden sm:block text-[10px] text-slate-400 whitespace-nowrap">
              One Platform, All Digital Needs
            </span>
          </div>
        </button>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-6 shrink-0" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 ${
                  isActive
                    ? 'text-amber-400 border-amber-400'
                    : 'text-slate-300 border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Search Input */}
        <div className="flex-1 max-w-md min-w-[68px]">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 absolute left-2.5 sm:left-3 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari..."
              aria-label="Cari produk, video, atau layanan"
              className="w-full h-8 sm:h-10 pl-7 sm:pl-10 pr-6 rounded-full bg-white text-slate-900 placeholder:text-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Hapus pencarian"
                className="absolute right-2 text-slate-400 hover:text-slate-700 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0 relative">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Keranjang belanja"
            className="relative w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors shrink-0"
          >
            <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-slate-200" />
            {cartCount > 0 && (
              <span className="absolute top-0 right-0 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifikasi"
              className="relative w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors shrink-0"
            >
              <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-slate-200" />
              {unreadCount > 0 && (
                <span className="absolute top-0 right-0 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-24px)] rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-semibold text-sm">Notifikasi</span>
                  <button
                    type="button"
                    onClick={() => {
                      onMarkAllRead();
                      setNotifOpen(false);
                    }}
                    className="text-xs font-medium text-amber-700 hover:text-amber-800 flex items-center gap-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Tandai dibaca
                  </button>
                </div>
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 text-left ${n.read ? 'bg-white' : 'bg-amber-50/60'}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                        <span className="text-[11px] text-slate-400 shrink-0">{n.timeAgo}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Pengaturan Akun"
            className="hidden sm:flex w-9 h-9 items-center justify-center rounded-full hover:bg-white/10 transition-colors shrink-0"
          >
            <Settings className="w-4 h-4 text-slate-200" />
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Profil akun"
              className="h-8 sm:h-9 px-2 sm:px-3 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center gap-1.5 font-bold border border-white/20 hover:brightness-105 transition-all shrink-0"
            >
              <span className="w-5 h-5 rounded-full bg-slate-950/15 flex items-center justify-center text-xs font-extrabold">
                {currentUser.name.trim().charAt(0).toUpperCase() || <User className="w-3.5 h-3.5" />}
              </span>
              <span className="hidden md:inline text-xs max-w-[90px] truncate">
                {currentUser.name.split(' ')[0]}
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="h-8 sm:h-9 px-2 sm:px-3 rounded-lg border border-white/25 text-white hover:bg-white/10 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors"
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="h-8 sm:h-9 px-2 sm:px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors"
              >
                Daftar
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
