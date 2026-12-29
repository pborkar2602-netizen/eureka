import { NavLink, Link } from 'react-router-dom';
import {
  OverviewIcon,
  TrafficIcon,
  AlertsIcon,
  ExitIcon,
  TopologyIcon,
  ReplayIcon,
  EvaluationIcon,
} from '@/components/common/Icons';

interface ConsoleSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function ConsoleSidebar({ collapsed, onToggleCollapse }: ConsoleSidebarProps) {
  const activeNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors no-underline border-l-2 ${
      isActive
        ? 'border-[#E89624] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold'
        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/50'
    }`;

  return (
    <aside
      className={`hidden sm:flex sticky top-0 h-screen overflow-y-auto flex-col justify-between transition-all duration-200 border-r border-[var(--border-subtle)] bg-[var(--bg-base)] shrink-0 ${
        collapsed ? 'w-14' : 'w-60'
      }`}
    >
      <div>
        <div className="h-[52px] px-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          {!collapsed && (
            <Link to="/" className="flex items-center gap-2.5 no-underline">
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <rect x="0.75" y="0.75" width="12.5" height="12.5" stroke="var(--text-primary)" strokeWidth="1.2" />
                <path d="M7 3V11M3 7H11" stroke="#E89624" strokeWidth="1.4" />
              </svg>
              <span className="font-display font-bold text-[12px] tracking-[0.06em] uppercase text-[var(--text-primary)]">
                MODBUS // IDS
              </span>
            </Link>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-7 h-7 mx-auto border border-[var(--border-subtle)] bg-transparent flex items-center justify-center font-mono text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-ui)] transition-colors cursor-pointer"
          >
            {collapsed ? '»' : '«'}
          </button>
        </div>

        <nav className="py-3 space-y-px">
          {!collapsed && (
            <div className="px-4 py-2 font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              01 // Operations
            </div>
          )}

          <NavLink to="/console" end className={activeNavClass}>
            <OverviewIcon className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Overview</span>}
          </NavLink>

          <NavLink to="/console/lab" className={activeNavClass}>
            <ReplayIcon className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Live Lab</span>}
          </NavLink>

          <NavLink to="/console/topology" className={activeNavClass}>
            <TopologyIcon className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Topology</span>}
          </NavLink>

          {!collapsed && (
            <div className="pt-5 px-4 py-2 font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              02 // Telemetry
            </div>
          )}

          <NavLink to="/console/traffic" className={activeNavClass}>
            <TrafficIcon className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Live Traffic</span>}
          </NavLink>

          <NavLink to="/console/alerts" className={activeNavClass}>
            <AlertsIcon className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Alerts & XAI</span>}
          </NavLink>

          <NavLink to="/console/benchmarks" className={activeNavClass}>
            <EvaluationIcon className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Benchmarks</span>}
          </NavLink>
        </nav>
      </div>

      <div className="border-t border-[var(--border-subtle)] p-2">
        <Link
          to="/"
          className={`flex items-center gap-2.5 px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors no-underline ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <ExitIcon className="w-3.5 h-3.5 shrink-0" />
          {!collapsed && <span>Exit Console</span>}
        </Link>
      </div>
    </aside>
  );
}
