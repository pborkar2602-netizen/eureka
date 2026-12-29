import { useState } from 'react';
import type { Alert } from '@/types/contract';
import type { UseStreamReturn } from '@/hooks/useStream';
import { formatAlertEngines } from '@/data/scenarios';
import { explainAlertInPlainEnglish } from '@/data/plainExplain';

export interface ConsoleAlertsProps {
  stream: UseStreamReturn;
  onInspectAlert?: (alert: Alert) => void;
}

export function ConsoleAlerts({ stream, onInspectAlert }: ConsoleAlertsProps) {
  const { alerts } = stream;
  const [expandedRaw, setExpandedRaw] = useState<Record<string, boolean>>({});

  const toggleRaw = (id: string) => {
    setExpandedRaw((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E89624] font-bold mb-1">
            PLAIN-ENGLISH EXPLAINABILITY
          </div>
          <h2 className="text-2xl font-bold font-display tracking-[-0.02em]">
            Active Security Alerts & XAI
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Every alert explains what the hacker tried, why normal firewalls missed it, and how we caught it — in 5 seconds.
          </p>
        </div>
        <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
          {alerts.length} Active
        </span>
      </div>

      <div className="space-y-4">
        {alerts.length > 0 ? (
          alerts.map((al) => {
            const story = explainAlertInPlainEnglish(al);
            const isRawOpen = Boolean(expandedRaw[al.id]);
            const sevColor =
              al.severity === 'critical'
                ? '#EF4444'
                : al.severity === 'high'
                  ? '#F97316'
                  : al.severity === 'medium'
                    ? '#E89624'
                    : '#22C55E';

            return (
              <div
                key={al.id}
                onClick={() => onInspectAlert?.(al)}
                className={`p-5 sm:p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4 transition-colors ${
                  onInspectAlert ? 'cursor-pointer hover:border-[#E89624]' : ''
                }`}
              >
                {/* Top Human Headline Row */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em]">
                      <span
                        className="px-2 py-0.5 font-bold border"
                        style={{
                          color: sevColor,
                          backgroundColor: `${sevColor}18`,
                          borderColor: `${sevColor}55`,
                        }}
                      >
                        {al.severity}
                      </span>
                      <span className="px-2 py-0.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[#ECEBE6]">
                        {story.caughtLayer}
                      </span>
                      {al.status === 'isolated' && (
                        <span className="px-2 py-0.5 bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-bold">
                          CONTAINED · GRID LIVE
                        </span>
                      )}
                    </div>
                    <h3 className="font-display font-semibold text-lg text-[var(--text-primary)] leading-snug">
                      {story.headline}
                    </h3>
                    <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed max-w-3xl">
                      {story.whatHackerTried}
                    </p>
                  </div>

                  {onInspectAlert && (
                    <span className="px-3.5 py-2 bg-[#ECEBE6] text-[#0A0B0D] font-mono text-[10px] font-bold uppercase tracking-[0.12em] shrink-0">
                      Inspect & Contain →
                    </span>
                  )}
                </div>

                {/* 2-Box Visual Contradiction Proof */}
                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-stretch gap-2.5 bg-[#07080A] border border-[var(--border-subtle)] p-3.5">
                  <div className="p-3 bg-[#0F1115] border border-[#22C55E]/35">
                    <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#22C55E]">
                      {story.visualLeftLabel}
                    </div>
                    <div className="font-display font-semibold text-[14px] text-[#ECEBE6] mt-0.5">
                      {story.visualLeftValue}
                    </div>
                  </div>

                  <div className="flex items-center justify-center px-2 py-1">
                    <span className="px-2.5 py-1 bg-[#EF4444]/15 border border-[#EF4444]/50 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#EF4444] whitespace-nowrap">
                      ⚡ {story.conflictLabel} ⚡
                    </span>
                  </div>

                  <div className="p-3 bg-[#0F1115] border border-[#EF4444]/40">
                    <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#EF4444]">
                      {story.visualRightLabel}
                    </div>
                    <div className="font-display font-semibold text-[14px] text-[#ECEBE6] mt-0.5">
                      {story.visualRightValue}
                    </div>
                  </div>
                </div>

                {/* 1-Line Why Others Missed It + Toggle Raw */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-[12.5px] text-[#9CA0A8]">
                    <span className="text-[#E89624] font-semibold">Why other tools missed it: </span>
                    {story.whyOthersMissed}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleRaw(al.id);
                    }}
                    className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#9CA0A8] hover:text-[#ECEBE6] underline bg-transparent border-0 p-0 cursor-pointer shrink-0"
                  >
                    {isRawOpen ? 'Hide Technical Details ▴' : 'Raw Technical Evidence ▾'}
                  </button>
                </div>

                {/* Collapsed Raw Evidence Drawer */}
                {isRawOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="p-4 bg-[#07080A] border border-[var(--border-subtle)] font-mono text-[11px] space-y-2.5 text-[#9CA0A8]"
                  >
                    <div className="flex flex-wrap gap-4 text-[10.5px]">
                      <span>ID: <strong className="text-[#ECEBE6]">{al.id}</strong></span>
                      <span>Source: <strong className="text-[#ECEBE6]">{al.src_ip}</strong></span>
                      <span>Target: <strong className="text-[#ECEBE6]">{al.dst_ip} (Unit {al.unit_id})</strong></span>
                      <span>Confidence: <strong className="text-[#E89624]">{(al.confidence * 100).toFixed(0)}%</strong></span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {formatAlertEngines(al).map((eng) => (
                        <span
                          key={eng}
                          className="px-2 py-0.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[#E89624] text-[9.5px] uppercase"
                        >
                          {eng}
                        </span>
                      ))}
                    </div>
                    {al.explanation && (
                      <div className="text-[#ECEBE6]/85">{al.explanation}</div>
                    )}
                    {al.evidence && al.evidence.length > 0 && (
                      <ul className="list-disc list-inside space-y-1 text-[#E89624]">
                        {al.evidence.map((ev, i) => (
                          <li key={i} className="break-all">{ev}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="py-20 text-center font-mono text-xs text-[var(--text-muted)] italic border border-dashed border-[var(--border-subtle)]">
            No active alerts right now. Launch a scenario in Attack Lab to see plain-English explanations appear live.
          </div>
        )}
      </div>
    </div>
  );
}
