import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/context/ThemeContext';
import { SCENARIOS } from '@/data/scenarios';

interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint: string;
  action: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const items: CommandItem[] = useMemo(
    () => [
      { id: 'home', label: 'Hero & 3D Packet Slice', group: 'Navigation', hint: '/', action: () => navigate('/') },
      { id: 'lab', label: 'Interactive Attack Lab (4 Scenarios)', group: 'Command Center', hint: '/console/lab', action: () => navigate('/console/lab') },
      { id: 'console', label: 'Live Operator Console Overview', group: 'Command Center', hint: '/console', action: () => navigate('/console') },
      { id: 'topology', label: 'Full-Screen Substation Digital Twin', group: 'Command Center', hint: '/console/topology', action: () => navigate('/console/topology') },
      { id: 'alerts', label: 'Security Alerts & XAI Drawer', group: 'Command Center', hint: '/console/alerts', action: () => navigate('/console/alerts') },
      { id: 'traffic', label: 'Live Modbus Traffic & Hex Dissector', group: 'Command Center', hint: '/console/traffic', action: () => navigate('/console/traffic') },
      { id: 'benchmarks', label: 'SOTA Benchmarks & Verification Ledger', group: 'Proof & Evaluation', hint: '/benchmarks', action: () => navigate('/benchmarks') },
      ...SCENARIOS.map((s) => ({
        id: `scn-${s.id}`,
        label: `Launch ${s.code}: ${s.title}`,
        group: 'Quick-Launch Scenarios',
        hint: s.mitreId,
        action: () => navigate(`/console/lab?scenario=${s.id}`),
      })),
      {
        id: 'theme',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`,
        group: 'Preferences',
        hint: 'UI',
        action: () => toggleTheme(),
      },
    ],
    [navigate, theme, toggleTheme]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const groups = Array.from(new Set(filtered.map((i) => i.group)));

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4">
      <div
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        className="relative w-full max-w-xl bg-[var(--bg-surface)] border border-[var(--border-ui)] shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center gap-3">
          <span className="font-mono text-sm text-[#E89624]">⌘</span>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view, scenario, or benchmark..."
            className="flex-1 bg-transparent outline-none font-mono text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[10px] text-[var(--text-muted)] cursor-pointer"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-3">
          {filtered.length === 0 ? (
            <div className="p-6 text-center font-mono text-xs text-[var(--text-muted)]">
              No matching command found.
            </div>
          ) : (
            groups.map((group) => (
              <div key={group}>
                <div className="px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] font-semibold">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {filtered
                    .filter((i) => i.group === group)
                    .map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          item.action();
                          onClose();
                        }}
                        className="w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer group"
                      >
                        <span className="font-body text-sm text-[var(--text-primary)] group-hover:text-[#E89624] transition-colors">
                          {item.label}
                        </span>
                        <span className="font-mono text-[10px] px-2 py-0.5 bg-[var(--bg-base)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                          {item.hint}
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
