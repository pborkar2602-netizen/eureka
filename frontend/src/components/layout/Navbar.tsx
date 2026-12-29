import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '@/context/ThemeContext';

export interface NavbarProps {
  onOpenCommandPalette?: () => void;
}

/**
 * Detached floating glass capsule navbar.
 * On the landing page (/), it stays hidden until the cursor approaches the top
 * edge (<= 48px), springing smoothly down as a centered floating island rather
 * than a full-width ribbon.
 */
export function Navbar({ onOpenCommandPalette }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [revealed, setRevealed] = useState(!isHome);
  const [hoveringNav, setHoveringNav] = useState(false);

  useEffect(() => {
    if (!isHome) {
      setRevealed(true);
      return;
    }
    setRevealed(false);

    const onMove = (e: MouseEvent) => {
      if (e.clientY <= 48) {
        setRevealed(true);
      } else if (e.clientY > 110 && !hoveringNav) {
        setRevealed(false);
      }
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [isHome, hoveringNav]);

  const show = !isHome || revealed || hoveringNav;

  return (
    <>
      {/* Minimal top-center floating trigger pill when tucked away on / */}
      {isHome && !show && (
        <div
          onMouseEnter={() => setRevealed(true)}
          className="fixed top-0 left-0 right-0 h-11 z-40 flex items-start justify-center pt-2.5 pointer-events-auto"
        >
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="px-3.5 py-1 rounded-full bg-white/[0.04] hover:bg-white/[0.09] backdrop-blur-xl border border-white/[0.12] font-mono text-[9px] tracking-[0.22em] uppercase text-[#ECEBE6]/65 hover:text-[#ECEBE6] shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-all cursor-pointer flex items-center gap-2"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#E89624]" />
            MENU
          </button>
        </div>
      )}

      {/* Detached Centered Floating Glass Capsule */}
      <header
        onMouseEnter={() => setHoveringNav(true)}
        onMouseLeave={() => {
          setHoveringNav(false);
          if (isHome) setRevealed(false);
        }}
        className={`fixed top-3.5 left-1/2 -translate-x-1/2 z-50 w-fit max-w-[calc(100vw-24px)] rounded-full px-2.5 py-1.5 bg-[#12151C]/65 backdrop-blur-2xl border border-white/[0.12] shadow-[0_18px_50px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300 ease-out ${
          show
            ? 'translate-y-0 scale-100 opacity-100 pointer-events-auto'
            : '-translate-y-8 scale-95 opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* Brand Pill */}
          <Link
            to="/"
            className="px-3 py-1.5 rounded-full flex items-center gap-2 no-underline hover:bg-white/[0.07] transition-colors shrink-0"
          >
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <rect x="0.75" y="0.75" width="12.5" height="12.5" stroke="#ECEBE6" strokeWidth="1.2" />
              <path d="M7 3V11M3 7H11" stroke="#E89624" strokeWidth="1.5" />
            </svg>
            <span className="font-display font-bold text-[12px] tracking-[0.06em] uppercase text-[#ECEBE6]">
              MODBUS // IDS
            </span>
          </Link>

          <span className="hidden md:block w-px h-4 bg-white/10 mx-0.5" />

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-0.5 font-mono text-[10px] tracking-[0.12em] uppercase text-[#ECEBE6]/75">
            {isHome ? (
              <>
                <a href="#stakes" className="px-3 py-1.5 rounded-full no-underline hover:text-white hover:bg-white/[0.08] transition-colors">
                  Stakes
                </a>
                <a href="#aha" className="px-3 py-1.5 rounded-full no-underline hover:text-white hover:bg-white/[0.08] transition-colors">
                  How It Works
                </a>
                <a href="#credibility" className="px-3 py-1.5 rounded-full no-underline hover:text-white hover:bg-white/[0.08] transition-colors">
                  Bug #7612
                </a>
                <a href="#sandbox" className="px-3 py-1.5 rounded-full no-underline hover:text-[#E89624] hover:bg-white/[0.08] transition-colors">
                  Try Live
                </a>
              </>
            ) : (
              <Link to="/" className="px-3 py-1.5 rounded-full no-underline hover:text-white hover:bg-white/[0.08] transition-colors">
                Overview
              </Link>
            )}
            <Link
              to="/benchmarks"
              className={`px-3 py-1.5 rounded-full no-underline transition-colors ${
                location.pathname === '/benchmarks'
                  ? 'text-[#E89624] bg-white/[0.09] font-bold'
                  : 'hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              Benchmarks
            </Link>
          </nav>

          <span className="w-px h-4 bg-white/10 mx-0.5" />

          {/* Utility Pills */}
          <div className="flex items-center gap-1">
            {onOpenCommandPalette && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Command Palette (Ctrl+K)"
                className="hidden sm:flex px-2.5 py-1.5 rounded-full font-mono text-[10px] text-[#ECEBE6]/70 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer bg-transparent border-0"
              >
                ⌘K
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-1.5 rounded-full text-[#ECEBE6]/75 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer bg-transparent border-0"
            >
              {theme === 'dark' ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l1.41 1.41" />
                </svg>
              ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            <Link
              to="/console"
              className="px-3.5 py-1.5 rounded-full bg-[#ECEBE6] text-[#0A0B0D] font-mono text-[10px] font-bold uppercase tracking-[0.12em] no-underline hover:bg-[#E89624] transition-colors shrink-0"
            >
              Console →
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
