import React from 'react';
import { Briefcase, Gift, Home, PlaySquare, Wallet } from 'lucide-react';
import { NavTab } from '../types/nexio';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  hasUnclaimedReward: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  hasUnclaimedReward,
}) => {
  const tabs: { id: NavTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'shorts', label: 'Shorts', Icon: PlaySquare },
    { id: 'kerja', label: 'Kerja', Icon: Briefcase },
    { id: 'reward', label: 'Reward', Icon: Gift },
    { id: 'dompet', label: 'Dompet', Icon: Wallet },
  ];

  return (
    <nav
      aria-label="Navigasi mobile"
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-[#0B0C0E]/95 backdrop-blur-lg border-t border-white/10 shadow-[0_-8px_28px_rgba(0,0,0,0.45)]"
    >
      <div className="grid grid-cols-5 h-16 max-w-xl mx-auto">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-all active:scale-95 ${
                isActive ? 'text-amber-400' : 'text-slate-400 hover:text-white'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-4 right-4 h-0.5 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(250,204,21,0.7)]" />
              )}
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                {id === 'reward' && hasUnclaimedReward && (
                  <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#0B0C0E]" />
                )}
              </div>
              <span
                className={`text-[11px] leading-none whitespace-nowrap ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
