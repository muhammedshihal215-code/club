import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { ViewKey } from '../types/club';

interface NavbarProps {
  activeView: ViewKey;
  onNavigate: (view: ViewKey) => void;
  cartCount: number;
}

const PRIMARY_LINKS: { key: ViewKey; label: string }[] = [
  { key: 'squad', label: 'Squad' },
  { key: 'tactics', label: 'Tactics' },
  { key: 'stadium', label: 'Stadium' },
  { key: 'matches', label: 'Matches' },
  { key: 'market', label: 'Transfers' },
];

const MOBILE_ALL_LINKS: { key: ViewKey; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'squad', label: 'Squad' },
  { key: 'tactics', label: 'Tactics Board' },
  { key: 'leadership', label: 'Leadership' },
  { key: 'stadium', label: 'NEXORA Dome' },
  { key: 'matches', label: 'Match Centre' },
  { key: 'market', label: 'Transfer Market' },
  { key: 'media', label: 'News & Media' },
  { key: 'shop', label: 'Club Shop' },
];

export function Navbar({ activeView, onNavigate, cartCount }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (view: ViewKey) => {
    onNavigate(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#060609]/92 border-b border-white/[0.08] backdrop-blur-md">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={() => go('home')}
          className="font-display text-xl sm:text-2xl font-bold tracking-[0.06em] text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d91e36] rounded-sm"
        >
          NEXORA FC
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {PRIMARY_LINKS.map((item) => {
            const active = activeView === item.key;
            return (
              <button
                key={item.key}
                onClick={() => go(item.key)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d91e36] rounded-sm ${
                  active ? 'text-white' : 'text-[#8a92a0] hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#d91e36]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => go('shop')}
            className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold tracking-wide text-white bg-[#d91e36] hover:bg-[#ef2e48] rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {cartCount > 0 ? `Club Shop (${cartCount})` : 'Club Shop'}
          </button>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#c8cdd6] hover:text-white border border-white/10 rounded-sm cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-[#0a0a0f] px-5 py-4">
          <nav className="grid grid-cols-2 gap-1.5" aria-label="Mobile navigation">
            {MOBILE_ALL_LINKS.map((item) => (
              <button
                key={item.key}
                onClick={() => go(item.key)}
                className={`text-left px-3 py-2.5 text-sm font-medium rounded-sm transition-colors whitespace-nowrap ${
                  activeView === item.key
                    ? 'bg-[#d91e36]/15 text-white'
                    : 'text-[#8a92a0] hover:text-white hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
