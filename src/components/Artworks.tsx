import React from 'react';
import { ArtworkVariant } from '../types/nexio';

export const NexioLogoMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="nexioGold" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="45%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <path
      d="M7 39L14.5 9H22L28.5 26.5L33 9H41L33.5 39H26L19.5 21.5L15 39H7Z"
      fill="url(#nexioGold)"
    />
    <path d="M27.5 8L37 4L33 13.5L27.5 8Z" fill="#FEF08A" />
  </svg>
);

export const HeroShowcaseArtwork: React.FC = () => (
  <svg
    viewBox="0 0 420 260"
    fill="none"
    className="w-full h-full max-w-[380px] select-none"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="heroGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.85" />
        <stop offset="65%" stopColor="#FACC15" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="screenGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1E293B" />
        <stop offset="100%" stopColor="#090D16" />
      </linearGradient>
      <linearGradient id="shieldGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
      <linearGradient id="serverGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
    </defs>

    <circle cx="220" cy="130" r="115" fill="url(#heroGlow)" />

    {/* Wireframe Globe */}
    <g transform="translate(132 18)" opacity="0.95">
      <circle cx="38" cy="38" r="34" fill="#EFF6FF" fillOpacity="0.25" stroke="#60A5FA" strokeWidth="2.5" />
      <ellipse cx="38" cy="38" rx="16" ry="34" stroke="#60A5FA" strokeWidth="2" />
      <path d="M4 38H72M10 22H66M10 54H66" stroke="#60A5FA" strokeWidth="2" />
    </g>

    {/* Cloud */}
    <g transform="translate(225 14)">
      <path
        d="M18 42H68C76.8 42 84 34.8 84 26C84 18 78 11.4 70.3 10.2C66.8 4.1 60.2 0 52.6 0C41.8 0 33 8.4 32.3 19C30.4 18.4 28.4 18 26.2 18C17.3 18 10 25.3 10 34.2C10 38.6 13.6 42 18 42Z"
        fill="#FFFFFF"
        fillOpacity="0.92"
      />
    </g>

    {/* Server Stack */}
    <g transform="translate(80 98)">
      {[0, 32, 64].map((y, idx) => (
        <g key={idx} transform={`translate(0 ${y})`}>
          <rect x="0" y="0" width="96" height="26" rx="6" fill="url(#serverGrad)" stroke="#93C5FD" strokeWidth="1.2" />
          <circle cx="14" cy="13" r="3.5" fill="#4ADE80" />
          <circle cx="25" cy="13" r="3.5" fill="#FACC15" />
          <rect x="40" y="10" width="44" height="6" rx="3" fill="#1E3A8A" />
        </g>
      ))}
    </g>

    {/* Laptop */}
    <g transform="translate(152 68)">
      <rect x="14" y="0" width="166" height="108" rx="10" fill="#334155" stroke="#CBD5E1" strokeWidth="2.5" />
      <rect x="22" y="8" width="150" height="92" rx="6" fill="url(#screenGrad)" />
      <path d="M80 68L88 34H97L105 54L110 34H119L111 68H102L94 48L89 68H80Z" fill="#FACC15" />
      <text
        x="97"
        y="86"
        textAnchor="middle"
        fill="#F8FAFC"
        fontSize="14"
        fontWeight="800"
        fontFamily="Outfit, sans-serif"
        letterSpacing="1.5"
      >
        NEXIO
      </text>
      <path d="M4 110H190L208 144C210 148 207 152 202 152H-12C-17 152 -20 148 -18 144L4 110Z" fill="#E2E8F0" />
      <path d="M18 116H176L186 136H8L18 116Z" fill="#94A3B8" opacity="0.55" />
      <rect x="74" y="139" width="46" height="8" rx="4" fill="#64748B" opacity="0.45" />
    </g>

    {/* Rocket */}
    <g transform="translate(332 24) rotate(22)">
      <path d="M22 0C32 14 34 32 30 48H14C10 32 12 14 22 0Z" fill="#F8FAFC" />
      <path d="M22 0C26 6 29 12 30 18H14C15 12 18 6 22 0Z" fill="#EF4444" />
      <circle cx="22" cy="28" r="5" fill="#38BDF8" stroke="#0284C7" strokeWidth="2" />
      <path d="M14 38L4 50L14 48V38Z" fill="#EF4444" />
      <path d="M30 38L40 50L30 48V38Z" fill="#EF4444" />
      <path d="M17 50L22 66L27 50H17Z" fill="#F59E0B" />
    </g>

    {/* Security Shield */}
    <g transform="translate(306 140)">
      <path
        d="M42 2L78 16V44C78 68 62 86 42 94C22 86 6 68 6 44V16L42 2Z"
        fill="url(#shieldGrad)"
        stroke="#ECFDF5"
        strokeWidth="3"
      />
      <path
        d="M27 47L37 57L58 35"
        stroke="#FFFFFF"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
);

export const ProductArtwork: React.FC<{ variant: ArtworkVariant }> = ({ variant }) => {
  switch (variant) {
    case 'laptop-rtx':
      return (
        <svg viewBox="0 0 280 175" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bgLaptop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="50%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
            <linearGradient id="rgbScreen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EC4899" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
          <rect width="280" height="175" fill="url(#bgLaptop)" />
          <circle cx="220" cy="40" r="60" fill="#38BDF8" opacity="0.2" />
          <g transform="translate(52 26)">
            <rect x="18" y="0" width="140" height="88" rx="7" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
            <rect x="24" y="6" width="128" height="76" rx="4" fill="url(#rgbScreen)" />
            <path d="M52 72L90 22L126 72H52Z" fill="#0F172A" opacity="0.4" />
            <path d="M16 90H160L178 120H-2L16 90Z" fill="#CBD5E1" />
            <path d="M24 96H152L160 112H16L24 96Z" fill="#334155" />
          </g>
        </svg>
      );
    case 'server-ssd':
      return (
        <svg viewBox="0 0 280 175" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bgServer" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>
          <rect width="280" height="175" fill="url(#bgServer)" />
          <g transform="translate(65 24)">
            {[0, 34, 68, 102].map((y, idx) => (
              <g key={idx} transform={`translate(0 ${y})`}>
                <rect x="0" y="0" width="150" height="28" rx="6" fill="#0F172A" stroke="#60A5FA" strokeWidth="1.5" />
                <circle cx="18" cy="14" r="4" fill={idx % 2 === 0 ? '#38BDF8' : '#4ADE80'} />
                <circle cx="31" cy="14" r="4" fill="#FACC15" />
                <rect x="52" y="10" width="80" height="8" rx="4" fill="#1E293B" />
                <rect x="56" y="12" width="46" height="4" rx="2" fill="#38BDF8" />
              </g>
            ))}
          </g>
        </svg>
      );
    case 'portfolio-web':
      return (
        <svg viewBox="0 0 280 175" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bgPort" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
          </defs>
          <rect width="280" height="175" fill="url(#bgPort)" />
          <g transform="translate(36 22)">
            <rect x="0" y="0" width="208" height="132" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
            <rect x="0" y="0" width="208" height="22" rx="10" fill="#1E293B" />
            <circle cx="14" cy="11" r="3.5" fill="#EF4444" />
            <circle cx="26" cy="11" r="3.5" fill="#FACC15" />
            <circle cx="38" cy="11" r="3.5" fill="#22C55E" />
            <rect x="14" y="34" width="86" height="14" rx="4" fill="#0F172A" />
            <rect x="14" y="54" width="60" height="8" rx="3" fill="#94A3B8" />
            <rect x="14" y="70" width="52" height="18" rx="5" fill="#FACC15" />
            <rect x="114" y="34" width="80" height="40" rx="6" fill="#38BDF8" />
            <rect x="14" y="96" width="56" height="26" rx="5" fill="#F1F5F9" />
            <rect x="76" y="96" width="56" height="26" rx="5" fill="#F1F5F9" />
            <rect x="138" y="96" width="56" height="26" rx="5" fill="#F1F5F9" />
          </g>
        </svg>
      );
    case 'toko-modern':
      return (
        <svg viewBox="0 0 360 175" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bgToko" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
          </defs>
          <rect width="360" height="175" fill="url(#bgToko)" />
          {/* Left Accent Card */}
          <rect x="18" y="24" width="86" height="126" rx="10" fill="#FACC15" />
          <rect x="28" y="38" width="52" height="10" rx="4" fill="#0F172A" />
          <rect x="28" y="56" width="66" height="6" rx="3" fill="#713F12" opacity="0.6" />
          <rect x="28" y="114" width="50" height="22" rx="6" fill="#0F172A" />
          {/* Center Desktop Storefront */}
          <rect x="92" y="14" width="176" height="134" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="92" y="14" width="176" height="20" rx="10" fill="#0F172A" />
          <rect x="104" y="44" width="152" height="44" rx="6" fill="#EFF6FF" />
          <rect x="114" y="54" width="76" height="10" rx="4" fill="#1D4ED8" />
          <rect x="114" y="70" width="50" height="8" rx="4" fill="#FACC15" />
          <rect x="104" y="96" width="46" height="42" rx="6" fill="#F1F5F9" />
          <rect x="157" y="96" width="46" height="42" rx="6" fill="#F1F5F9" />
          <rect x="210" y="96" width="46" height="42" rx="6" fill="#F1F5F9" />
          {/* Right Mobile Mockup */}
          <rect x="256" y="46" width="76" height="114" rx="12" fill="#0F172A" stroke="#475569" strokeWidth="2" />
          <rect x="263" y="56" width="62" height="94" rx="7" fill="#FFFFFF" />
          <rect x="269" y="64" width="50" height="26" rx="5" fill="#FACC15" />
          <rect x="269" y="96" width="50" height="20" rx="4" fill="#E2E8F0" />
          <rect x="269" y="122" width="50" height="18" rx="4" fill="#0F172A" />
        </svg>
      );
    case 'saas-kit':
      return (
        <svg viewBox="0 0 280 175" className="w-full h-full" aria-hidden="true">
          <rect width="280" height="175" fill="#0F172A" />
          <rect x="20" y="20" width="54" height="135" rx="8" fill="#1E293B" />
          <rect x="84" y="20" width="176" height="54" rx="8" fill="#1E293B" />
          <rect x="96" y="34" width="70" height="10" rx="4" fill="#FACC15" />
          <rect x="96" y="52" width="110" height="8" rx="4" fill="#64748B" />
          <rect x="84" y="84" width="84" height="71" rx="8" fill="#1E293B" />
          <path d="M96 140L116 118L134 126L156 100" stroke="#34D399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="176" y="84" width="84" height="71" rx="8" fill="#1E293B" />
          <circle cx="218" cy="120" r="22" stroke="#38BDF8" strokeWidth="8" strokeDasharray="95 45" />
        </svg>
      );
    case 'pulsa-paket':
      return (
        <svg viewBox="0 0 280 175" className="w-full h-full" aria-hidden="true">
          <rect width="280" height="175" fill="#EFF6FF" />
          <circle cx="220" cy="42" r="48" fill="#BFDBFE" opacity="0.6" />
          <rect x="98" y="18" width="84" height="138" rx="16" fill="#0F172A" />
          <rect x="106" y="30" width="68" height="114" rx="10" fill="#FFFFFF" />
          <rect x="114" y="42" width="52" height="34" rx="8" fill="#2563EB" />
          <text x="140" y="64" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="Outfit, sans-serif">
            50 GB
          </text>
          <rect x="114" y="86" width="52" height="10" rx="4" fill="#E2E8F0" />
          <rect x="114" y="102" width="38" height="10" rx="4" fill="#E2E8F0" />
          <rect x="114" y="120" width="52" height="16" rx="6" fill="#FACC15" />
        </svg>
      );
    case 'game-diamond':
      return (
        <svg viewBox="0 0 280 175" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="bgGame" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#4338CA" />
            </linearGradient>
          </defs>
          <rect width="280" height="175" fill="url(#bgGame)" />
          <path d="M140 28L192 66L140 144L88 66L140 28Z" fill="#38BDF8" stroke="#BAE6FD" strokeWidth="3" />
          <path d="M140 28L164 66L140 144L116 66L140 28Z" fill="#7DD3FC" opacity="0.7" />
          <path d="M88 66H192" stroke="#E0F2FE" strokeWidth="2.5" />
        </svg>
      );
    case 'desain-brand':
      return (
        <svg viewBox="0 0 280 175" className="w-full h-full" aria-hidden="true">
          <rect width="280" height="175" fill="#FEFCE8" />
          <circle cx="96" cy="88" r="46" fill="#FACC15" />
          <circle cx="150" cy="88" r="46" fill="#0F172A" opacity="0.9" />
          <path d="M168 42L218 92L196 114L146 64L168 42Z" fill="#EF4444" />
          <circle cx="212" cy="126" r="14" fill="#38BDF8" />
        </svg>
      );
    case 'ebook-bisnis':
    default:
      return (
        <svg viewBox="0 0 280 175" className="w-full h-full" aria-hidden="true">
          <rect width="280" height="175" fill="#18181B" />
          <rect x="82" y="20" width="116" height="136" rx="10" fill="#FACC15" />
          <rect x="82" y="20" width="18" height="136" rx="4" fill="#CA8A04" />
          <rect x="112" y="42" width="70" height="12" rx="4" fill="#0F172A" />
          <rect x="112" y="62" width="54" height="8" rx="3" fill="#0F172A" opacity="0.65" />
          <rect x="112" y="106" width="66" height="28" rx="6" fill="#0F172A" />
        </svg>
      );
  }
};

export const ShortArtwork: React.FC<{
  variant: 'cat-cute' | 'nature-id' | 'anime-art' | 'coding-tips';
}> = ({ variant }) => {
  switch (variant) {
    case 'cat-cute':
      return (
        <svg viewBox="0 0 240 380" className="w-full h-full object-cover" aria-hidden="true">
          <defs>
            <linearGradient id="catBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>
          <rect width="240" height="380" fill="url(#catBg)" />
          <ellipse cx="120" cy="290" rx="110" ry="60" fill="#FFFBEB" opacity="0.7" />
          {/* Cozy Orange Cat */}
          <path d="M56 125L74 68L108 106H132L166 68L184 125V245H56V125Z" fill="#FB923C" />
          <ellipse cx="120" cy="166" rx="74" ry="62" fill="#FDBA74" />
          <ellipse cx="120" cy="186" rx="36" ry="26" fill="#FFF7ED" />
          {/* Closed Happy Eyes */}
          <path d="M78 156Q92 146 104 156" stroke="#7C2D12" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M136 156Q148 146 162 156" stroke="#7C2D12" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* Nose & Mouth */}
          <polygon points="114,174 126,174 120,182" fill="#EA580C" />
          <path d="M108 188Q120 198 132 188" stroke="#7C2D12" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          {/* Paws */}
          <ellipse cx="86" cy="252" rx="22" ry="15" fill="#FFF7ED" />
          <ellipse cx="154" cy="252" rx="22" ry="15" fill="#FFF7ED" />
        </svg>
      );
    case 'nature-id':
      return (
        <svg viewBox="0 0 240 380" className="w-full h-full object-cover" aria-hidden="true">
          <defs>
            <linearGradient id="skyId" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="60%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#FEF08A" />
            </linearGradient>
          </defs>
          <rect width="240" height="380" fill="url(#skyId)" />
          <circle cx="176" cy="78" r="28" fill="#FEF08A" opacity="0.9" />
          <path d="M-10 230L68 122L142 230H-10Z" fill="#1E3A8A" />
          <path d="M74 230L158 106L250 230H74Z" fill="#1D4ED8" />
          <path d="M158 106L180 140L158 134L136 144L158 106Z" fill="#FFFFFF" opacity="0.9" />
          <path d="M0 220Q120 195 240 220V380H0V220Z" fill="#15803D" />
          <path d="M110 212Q135 280 80 380H146Q170 280 128 212Z" fill="#38BDF8" />
        </svg>
      );
    case 'anime-art':
      return (
        <svg viewBox="0 0 240 380" className="w-full h-full object-cover" aria-hidden="true">
          <defs>
            <linearGradient id="animeBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4C1D95" />
              <stop offset="50%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#F472B6" />
            </linearGradient>
          </defs>
          <rect width="240" height="380" fill="url(#animeBg)" />
          <circle cx="120" cy="145" r="88" fill="#DDD6FE" opacity="0.2" />
          {/* Jacket & Collar */}
          <path d="M40 380L72 246H168L200 380H40Z" fill="#0F172A" />
          <path d="M88 246L120 315L152 246H88Z" fill="#F8FAFC" />
          {/* Neck & Face */}
          <rect x="106" y="212" width="28" height="42" fill="#FDE6D8" />
          <path d="M74 134C74 96 166 96 166 134V182C166 212 140 228 120 232C100 228 74 212 74 182V134Z" fill="#FDE6D8" />
          {/* Anime Eyes */}
          <ellipse cx="98" cy="168" rx="10" ry="12" fill="#312E81" />
          <circle cx="101" cy="164" r="3.5" fill="#FFFFFF" />
          <ellipse cx="142" cy="168" rx="10" ry="12" fill="#312E81" />
          <circle cx="145" cy="164" r="3.5" fill="#FFFFFF" />
          {/* Spiky Navy Hair */}
          <path
            d="M58 148L66 92L98 76L124 66L158 84L184 114L174 164L154 128L134 152L118 122L94 150L78 128L58 148Z"
            fill="#1E1B4B"
          />
        </svg>
      );
    case 'coding-tips':
    default:
      return (
        <svg viewBox="0 0 240 380" className="w-full h-full object-cover" aria-hidden="true">
          <rect width="240" height="380" fill="#090D16" />
          <rect x="20" y="48" width="200" height="220" rx="14" fill="#1E293B" stroke="#334155" strokeWidth="2" />
          <rect x="36" y="74" width="90" height="10" rx="5" fill="#FACC15" />
          <rect x="36" y="96" width="145" height="8" rx="4" fill="#38BDF8" />
          <rect x="52" y="116" width="120" height="8" rx="4" fill="#34D399" />
          <rect x="52" y="136" width="136" height="8" rx="4" fill="#A78BFA" />
          <rect x="36" y="156" width="80" height="8" rx="4" fill="#94A3B8" />
          <rect x="36" y="190" width="168" height="54" rx="10" fill="#0F172A" />
          <path d="M56 218L80 206L104 222L144 202" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const FlashSaleArtwork: React.FC = () => (
  <svg viewBox="0 0 120 120" className="w-24 h-24 shrink-0" aria-hidden="true">
    <circle cx="60" cy="60" r="46" fill="#FFFFFF" fillOpacity="0.1" />
    <g transform="translate(36 18) rotate(24)">
      <path d="M22 0C32 14 34 32 30 48H14C10 32 12 14 22 0Z" fill="#F8FAFC" />
      <path d="M22 0C26 6 29 12 30 18H14C15 12 18 6 22 0Z" fill="#F43F5E" />
      <circle cx="22" cy="28" r="5" fill="#38BDF8" />
      <path d="M14 38L4 50L14 48V38Z" fill="#F43F5E" />
      <path d="M30 38L40 50L30 48V38Z" fill="#F43F5E" />
      <path d="M17 50L22 68L27 50H17Z" fill="#FACC15" />
    </g>
  </svg>
);

export const PromoChartArtwork: React.FC = () => (
  <svg viewBox="0 0 100 90" className="w-24 h-20 shrink-0" aria-hidden="true">
    <rect x="8" y="60" width="14" height="22" rx="3" fill="#FACC15" opacity="0.7" />
    <rect x="28" y="48" width="14" height="34" rx="3" fill="#FACC15" opacity="0.82" />
    <rect x="48" y="34" width="14" height="48" rx="3" fill="#FACC15" opacity="0.92" />
    <rect x="68" y="18" width="14" height="64" rx="3" fill="#FEF08A" />
    <path
      d="M10 52L34 36L52 40L84 10M84 10H68M84 10V26"
      stroke="#FACC15"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const RewardGiftCoinsArtwork: React.FC = () => (
  <svg viewBox="0 0 180 140" className="w-36 h-28 shrink-0" aria-hidden="true">
    <defs>
      <radialGradient id="giftGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#FACC15" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="goldRibbon" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <circle cx="90" cy="72" r="65" fill="url(#giftGlow)" />
    {/* Gift Box */}
    <rect x="34" y="48" width="90" height="72" rx="10" fill="#18181B" stroke="#FACC15" strokeWidth="2" />
    <rect x="28" y="34" width="102" height="20" rx="6" fill="#27272A" stroke="#FACC15" strokeWidth="2" />
    <rect x="70" y="34" width="18" height="86" fill="url(#goldRibbon)" />
    <rect x="34" y="70" width="90" height="14" fill="url(#goldRibbon)" opacity="0.9" />
    {/* Ribbon Bow */}
    <path d="M79 34C64 16 44 20 50 34H79Z" fill="url(#goldRibbon)" />
    <path d="M79 34C94 16 114 20 108 34H79Z" fill="url(#goldRibbon)" />
    {/* Star Coin */}
    <circle cx="132" cy="96" r="24" fill="#FACC15" stroke="#FEF08A" strokeWidth="2.5" />
    <circle cx="132" cy="96" r="18" fill="#CA8A04" />
    <path d="M132 84L135.5 91.5L143.5 92.5L137.5 98L139 106L132 102L125 106L126.5 98L120.5 92.5L128.5 91.5L132 84Z" fill="#FEF08A" />
  </svg>
);

export const ClapperboardCoinsArtwork: React.FC = () => (
  <svg viewBox="0 0 180 140" className="w-36 h-28 shrink-0" aria-hidden="true">
    <circle cx="95" cy="70" r="60" fill="#FACC15" opacity="0.16" />
    {/* Clapperboard */}
    <g transform="translate(26 24) rotate(-6)">
      <rect x="0" y="22" width="110" height="72" rx="10" fill="#18181B" stroke="#52525B" strokeWidth="2" />
      <rect x="0" y="6" width="110" height="18" rx="5" fill="#27272A" stroke="#71717A" strokeWidth="1.5" />
      <path d="M18 6L28 24M44 6L54 24M70 6L80 24M96 6L106 24" stroke="#E4E4E7" strokeWidth="5" />
      <circle cx="55" cy="58" r="16" fill="#27272A" stroke="#FACC15" strokeWidth="2" />
      <path d="M51 51L63 58L51 65V51Z" fill="#FACC15" />
    </g>
    {/* Red Play Badge */}
    <rect x="108" y="62" width="44" height="32" rx="8" fill="#EF4444" />
    <path d="M126 71L138 78L126 85V71Z" fill="#FFFFFF" />
    {/* Gold Coins */}
    <ellipse cx="44" cy="116" rx="18" ry="6" fill="#FACC15" />
    <ellipse cx="44" cy="110" rx="18" ry="6" fill="#FEF08A" />
    <ellipse cx="102" cy="118" rx="18" ry="6" fill="#D97706" />
    <ellipse cx="102" cy="112" rx="18" ry="6" fill="#FACC15" />
  </svg>
);

export const FreelancerHeroArtwork: React.FC = () => (
  <svg viewBox="0 0 260 190" className="w-full h-full max-w-[240px]" aria-hidden="true">
    <circle cx="130" cy="95" r="80" fill="#FACC15" opacity="0.22" />
    {/* Character */}
    <path d="M62 175C68 130 92 114 126 114C160 114 182 132 188 175H62Z" fill="#18181B" stroke="#FACC15" strokeWidth="2" />
    <rect x="114" y="92" width="24" height="26" fill="#FDE6D8" />
    <path d="M96 58C96 36 156 36 156 58V84C156 102 142 110 126 110C110 110 96 102 96 84V58Z" fill="#FDE6D8" />
    {/* Hair */}
    <path d="M88 64L96 32L128 24L158 36L164 68L148 52L126 48L104 54L88 64Z" fill="#0F172A" />
    {/* Eyes & Smile */}
    <circle cx="114" cy="74" r="3.5" fill="#0F172A" />
    <circle cx="138" cy="74" r="3.5" fill="#0F172A" />
    <path d="M118 90Q126 96 134 90" stroke="#9A3412" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    {/* Laptop */}
    <rect x="44" y="132" width="96" height="54" rx="6" fill="#334155" stroke="#94A3B8" strokeWidth="2" />
    <path d="M84 168L88 148H95L99 160L103 148H109L105 168H99L95 156L91 168H84Z" fill="#FACC15" />
    {/* Briefcase & Gold Coin Stack */}
    <rect x="166" y="134" width="52" height="38" rx="7" fill="#1E293B" stroke="#FACC15" strokeWidth="2" />
    <ellipse cx="228" cy="166" rx="16" ry="5" fill="#D97706" />
    <ellipse cx="228" cy="159" rx="16" ry="5" fill="#FACC15" />
    <ellipse cx="228" cy="152" rx="16" ry="5" fill="#FEF08A" />
  </svg>
);

export const WalletCoinsArtwork: React.FC = () => (
  <svg viewBox="0 0 210 150" className="w-40 h-28 shrink-0" aria-hidden="true">
    <circle cx="110" cy="75" r="64" fill="#FACC15" opacity="0.2" />
    {/* Floating Coins */}
    <circle cx="52" cy="42" r="14" fill="#FACC15" stroke="#FEF08A" strokeWidth="2" />
    <circle cx="164" cy="36" r="16" fill="#FACC15" stroke="#FEF08A" strokeWidth="2" />
    <circle cx="176" cy="86" r="12" fill="#D97706" stroke="#FEF08A" strokeWidth="1.5" />
    {/* Wallet Body */}
    <rect x="52" y="42" width="104" height="74" rx="14" fill="#18181B" stroke="#FACC15" strokeWidth="2.5" />
    <rect x="64" y="28" width="76" height="22" rx="6" fill="#FACC15" />
    {/* Gold Clasp & N mark */}
    <rect x="128" y="68" width="32" height="22" rx="7" fill="#27272A" stroke="#FACC15" strokeWidth="2" />
    <circle cx="142" cy="79" r="4" fill="#FACC15" />
    <path d="M84 94L89 66H96L101 83L105 66H112L107 94H100L95 77L91 94H84Z" fill="#FACC15" />
    {/* Stacked Coins Front */}
    <ellipse cx="70" cy="122" rx="18" ry="6" fill="#D97706" />
    <ellipse cx="70" cy="116" rx="18" ry="6" fill="#FACC15" />
    <ellipse cx="70" cy="110" rx="18" ry="6" fill="#FEF08A" />
  </svg>
);

export const JobThumbArtwork: React.FC<{ iconType: 'web' | 'design' | 'video' | 'mobile' }> = ({
  iconType,
}) => {
  if (iconType === 'video') {
    return (
      <svg viewBox="0 0 120 80" className="w-full h-full" aria-hidden="true">
        <rect width="120" height="80" fill="#0F172A" />
        <rect x="10" y="10" width="66" height="40" rx="4" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.5" />
        <path d="M38 24L50 30L38 36V24Z" fill="#38BDF8" />
        <rect x="82" y="10" width="28" height="40" rx="4" fill="#1E293B" />
        <rect x="10" y="56" width="100" height="14" rx="3" fill="#1E293B" />
        <rect x="14" y="60" width="34" height="6" rx="2" fill="#22D3EE" />
        <rect x="52" y="60" width="44" height="6" rx="2" fill="#A855F7" />
      </svg>
    );
  }
  if (iconType === 'design') {
    return (
      <svg viewBox="0 0 120 80" className="w-full h-full" aria-hidden="true">
        <rect width="120" height="80" fill="#1E1B4B" />
        <rect x="18" y="48" width="14" height="22" rx="2" fill="#FACC15" opacity="0.7" />
        <rect x="38" y="38" width="14" height="32" rx="2" fill="#FACC15" opacity="0.85" />
        <rect x="58" y="26" width="14" height="44" rx="2" fill="#FACC15" />
        <rect x="78" y="16" width="14" height="54" rx="2" fill="#FEF08A" />
        <path d="M16 44L46 28L66 32L98 10" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 80" className="w-full h-full" aria-hidden="true">
      <rect width="120" height="80" fill="#E2E8F0" />
      <rect x="22" y="14" width="76" height="46" rx="5" fill="#0F172A" stroke="#64748B" strokeWidth="2" />
      <rect x="28" y="20" width="64" height="34" rx="3" fill="#1D4ED8" />
      <rect x="36" y="28" width="32" height="6" rx="2" fill="#FACC15" />
      <rect x="36" y="38" width="46" height="5" rx="2" fill="#BAE6FD" />
      <path d="M14 62H106L114 72H6L14 62Z" fill="#94A3B8" />
    </svg>
  );
};

