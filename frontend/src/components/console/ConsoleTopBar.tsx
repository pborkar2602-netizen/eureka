import { useTheme } from '@/context/ThemeContext';
import type { ConnectionState } from '@/hooks/useStream';

interface ConsoleTopBarProps {
  connectionState: ConnectionState;
  isMock: boolean;
  totalPackets: number;
  totalAlerts: number;
  onReconnect: () => void;
  onClear: () => void;
  autoStream?: boolean;
  onToggleAutoStream?: () => void;
  onOpenCommandPalette?: () => void;
}

export function ConsoleTopBar({
  connectionState,
  isMock,
  totalPackets,
  totalAlerts,
  onReconnect,
  onClear,
  autoStream = true,
  onToggleAutoStream,
  onOpenCommandPalette,
}: ConsoleTopBarProps) {
  const { theme, toggleTheme } = useTheme();

  const statusMeta =
    connectionState === 'connected'
      ? { dot: 'bg-[#22C55E]', label: 'CONNECTED', text: 'text-[var(--text-primary)]' }
      : connectionState === 'connecting'
        ? { dot: 'bg-[#E89624] animate-pulse', label: 'CONNECTING', text: 'text-[var(--text-secondary)]' }
        : connectionState === 'error'
          ? { dot: 'bg-[#EF4444]', label: 'ERROR', text: 'text-[#EF4444]' }
          : { dot: 'bg-[var(--text-muted)]', label: 'OFFLINE', text: 'text-[var(--text-muted)]' };

  return (
    <header className="sticky top-0 z-30 h-[52px] border-b border-[var(--border-subtle)] bg-[var(--bg-base)]/95 backdrop-blur-md flex items-center justify-between max-w-full">
      <div className="flex items-center h-full min-w-0 divide-x divide-[var(--border-subtle)]">
        <div
          data-testid="connection-status"
          className={`h-full px-3.5 sm:px-5 flex items-center gap-2 font-mono text-[10.5px] tracking-[0.14em] uppercase font-bold shrink-0 whitespace-nowrap ${statusMeta.text}`}
        >
          <span className={`w-1.5 h-1.5 ${statusMeta.dot}`} />
          <span>{statusMeta.label}</span>
        </div>

        {isMock ? (
          <span
            data-testid="mock-badge"
            className="h-full px-3 flex items-center bg-[#E89624]/15 text-[#E89624] font-mono text-[10px] tracking-[0.14em] uppercase font-bold shrink-0 whitespace-nowrap"
          >
            SIMULATED
          </span>
        ) : totalPackets > 0 || totalAlerts > 0 ? (
          <span
            data-testid="live-badge"
            className="h-full px-3 flex items-center bg-[#22C55E]/15 text-[#22C55E] font-mono text-[10px] tracking-[0.14em] uppercase font-bold shrink-0 whitespace-nowrap"
          >
            LIVE
          </span>
        ) : null}

        <div className="hidden lg:flex h-full items-center divide-x divide-[var(--border-subtle)] font-mono text-[10.5px] tracking-[0.1em] text-[var(--text-muted)] tabular-nums shrink-0 whitespace-nowrap">
          <span className="h-full px-4 flex items-center gap-2">
            PKTS <strong className="text-[var(--text-primary)]">{totalPackets.toLocaleString()}</strong>
          </span>
          <span className="h-full px-4 flex items-center gap-2">
            ALERTS{' '}
            <strong className={totalAlerts > 0 ? 'text-[#EF4444]' : 'text-[var(--text-primary)]'}>
              {totalAlerts.toLocaleString()}
            </strong>
          </span>
        </div>
      </div>

      <div className="flex items-center h-full divide-x divide-[var(--border-subtle)] shrink-0">
        {onToggleAutoStream && (
          <button
            type="button"
            onClick={onToggleAutoStream}
            className={`hidden sm:flex h-full px-3.5 items-center gap-2 font-mono text-[10px] tracking-[0.12em] uppercase transition-colors cursor-pointer bg-transparent border-l border-[var(--border-subtle)] ${
              autoStream ? 'text-[#22C55E]' : 'text-[var(--text-muted)]'
            }`}
          >
            <span className={`w-1.5 h-1.5 ${autoStream ? 'bg-[#22C55E] animate-pulse' : 'bg-[var(--text-muted)]'}`} />
            <span>{autoStream ? 'FEED: ON' : 'FEED: OFF'}</span>
          </button>
        )}

        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Command Palette (Ctrl+K)"
            className="hidden sm:flex h-full px-3.5 items-center font-mono text-[10px] tracking-[0.1em] text-[var(--text-secondary)] hover:text-[#E89624] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer bg-transparent"
          >
            [⌘K]
          </button>
        )}

        {connectionState !== 'connected' && (
          <button
            type="button"
            onClick={onReconnect}
            className="h-full px-3.5 font-mono text-[10px] tracking-[0.12em] uppercase text-[#E89624] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer bg-transparent"
          >
            Reconnect
          </button>
        )}

        <button
          type="button"
          onClick={onClear}
          aria-label="Clear Buffers"
          className="h-full px-3.5 font-mono text-[10px] tracking-[0.12em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer bg-transparent"
        >
          Clear
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="h-full w-11 flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer bg-transparent"
        >
          {theme === 'dark' ? (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>
      </div>
    </header>
  );
}
