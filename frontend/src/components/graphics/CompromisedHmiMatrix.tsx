import { useState } from 'react';
import type { MitigationAndHmiBenchmark } from '@/types/hackathon';
import { CornerBrackets } from '@/components/common/TacticalGrid';

export interface CompromisedHmiMatrixProps {
  data: MitigationAndHmiBenchmark;
}

const CLASS_LABELS: Record<string, string> = {
  delay_response: 'Delay Response (+500 ms)',
  baseline_replay: 'Baseline TID Replay',
  payload_injection: 'Payload Injection',
  false_data_injection: 'False Data Injection',
  frame_stacking: 'Frame Stacking',
  length_manipulation: 'MBAP Length Manip.',
  brute_force_write: 'Brute-Force Write',
  query_flooding: 'Query Flooding',
  reconnaissance: 'Reconnaissance Scan',
};

export function CompromisedHmiMatrix({ data }: CompromisedHmiMatrixProps) {
  const [noR1Mode, setNoR1Mode] = useState(true);
  const { cic_compromised_hmi_no_r1: cic, surgical_mitigation: sm } = data;

  const totalStateless = noR1Mode
    ? cic.totals.combined_payload_timing
    : cic.totals.rule_v1;
  const totalOurs = noR1Mode
    ? cic.totals.step3_correlated_no_r1
    : cic.totals.step3_correlated;

  const rows = Object.entries(cic.by_class).sort((a, b) => {
    const gapA = a[1].step3_correlated_no_r1.recall_pct - a[1].combined_payload_timing.recall_pct;
    const gapB = b[1].step3_correlated_no_r1.recall_pct - b[1].combined_payload_timing.recall_pct;
    return gapB - gapA;
  });

  return (
    <div className="space-y-5">
      {/* Mode Toggle & Headline Totals */}
      <div className="relative p-5 bg-[var(--bg-surface)] border border-[var(--border-ui)] space-y-5">
        <CornerBrackets color="rgba(236, 235, 230, 0.3)" size={8} />

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#E89624] font-bold">
              CIC MODBUS 2023 // 1,307 EPISODE ABLATION
            </div>
            <h3 className="font-display font-semibold text-lg text-[var(--text-primary)] mt-0.5">
              What Happens When the Authorized HMI Is Compromised?
            </h3>
          </div>

          <div className="flex border border-[var(--border-subtle)] divide-x divide-[var(--border-subtle)] bg-[#0A0B0D]">
            <button
              type="button"
              onClick={() => setNoR1Mode(false)}
              style={{ boxShadow: !noR1Mode ? 'inset 0 -2px 0 0 #E89624' : 'none' }}
              className={`px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                !noR1Mode ? 'bg-[#15181E] text-[#ECEBE6] font-bold' : 'text-[#9CA0A8] hover:text-[#ECEBE6]'
              }`}
            >
              EXTERNAL ROGUE (WITH R1)
            </button>
            <button
              type="button"
              onClick={() => setNoR1Mode(true)}
              style={{ boxShadow: noR1Mode ? 'inset 0 -2px 0 0 #EF4444' : 'none' }}
              className={`px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                noR1Mode ? 'bg-[#15181E] text-[#ECEBE6] font-bold' : 'text-[#9CA0A8] hover:text-[#ECEBE6]'
              }`}
            >
              COMPROMISED HMI (NO-R1)
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 border border-[var(--border-subtle)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] bg-[#0A0B0D] font-mono">
          <div className="p-4">
            <div className="text-[9.5px] tracking-[0.14em] uppercase text-[#5E636E]">
              {noR1Mode ? 'STATELESS RULES+FSM (NO-R1)' : 'RULES V1 (WITH R1)'}
            </div>
            <div
              className="text-2xl font-bold mt-1 tabular-nums"
              style={{ color: noR1Mode ? '#E89624' : '#ECEBE6' }}
            >
              {totalStateless.overall_recall_pct.toFixed(2)}%
            </div>
            <div className="text-[10.5px] text-[#9CA0A8] tabular-nums">
              {totalStateless.tp_episodes} / {totalStateless.covered_episodes} episodes
            </div>
          </div>

          <div className="p-4">
            <div className="text-[9.5px] tracking-[0.14em] uppercase text-[#5E636E]">
              COMPROMISED-IED ENTRY
            </div>
            <div className="text-2xl font-bold mt-1 tabular-nums text-[#22C55E]">
              {noR1Mode
                ? `${cic.by_entry_point['compromised-ied'].step3_correlated_no_r1.recall_pct.toFixed(1)}%`
                : '100.0%'}
            </div>
            <div className="text-[10.5px] text-[#9CA0A8] tabular-nums">
              {noR1Mode
                ? `vs ${cic.by_entry_point['compromised-ied'].combined_payload_timing.recall_pct.toFixed(1)}% stateless (423 ep.)`
                : '423 / 423 caught with IP allowlist'}
            </div>
          </div>

          <div className="p-4 bg-[#111318]">
            <div className="text-[9.5px] tracking-[0.14em] uppercase text-[#22C55E]">
              OUR CORRELATED 6-LAYER ENGINE
            </div>
            <div className="text-2xl font-bold mt-1 tabular-nums text-[#22C55E]">
              {totalOurs.overall_recall_pct.toFixed(2)}%
            </div>
            <div className="text-[10.5px] text-[#9CA0A8] tabular-nums">
              {totalOurs.tp_episodes} / {totalOurs.covered_episodes} episodes caught
            </div>
          </div>
        </div>

        {/* Animated Per-Class Bars */}
        <div className="space-y-3">
          {rows.map(([clsKey, row]) => {
            const basePct = noR1Mode ? row.combined_payload_timing.recall_pct : row.rule_v1.recall_pct;
            const ourPct = noR1Mode ? row.step3_correlated_no_r1.recall_pct : row.step3_correlated.recall_pct;
            const collapsed = basePct < 80;
            return (
              <div key={clsKey} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--text-primary)] font-semibold">
                      {CLASS_LABELS[clsKey] ?? clsKey}
                    </span>
                    <span className="text-[9.5px] text-[var(--text-muted)]">
                      ({row.episodes_covered} ep.)
                    </span>
                    {collapsed && (
                      <span className="px-1.5 py-0.5 bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#EF4444] text-[8.5px] font-bold uppercase tracking-[0.12em]">
                        BLIND COLLAPSE
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 tabular-nums text-[10.5px]">
                    <span className={collapsed ? 'text-[#EF4444] font-bold' : 'text-[#9CA0A8]'}>
                      Base: {basePct.toFixed(1)}%
                    </span>
                    <span className="text-[#22C55E] font-bold">
                      Ours: {ourPct.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-[4px] w-full bg-[#15181E] overflow-hidden">
                    <div
                      className="h-full transition-all duration-700 ease-out"
                      style={{
                        width: `${Math.max(1, basePct)}%`,
                        backgroundColor: collapsed ? '#EF4444' : '#9CA0A8',
                      }}
                    />
                  </div>
                  <div className="h-[4px] w-full bg-[#15181E] overflow-hidden">
                    <div
                      className="h-full transition-all duration-700 ease-out bg-[#22C55E]"
                      style={{ width: `${Math.max(1, ourPct)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Surgical Mitigation Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border-subtle)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono">
        <div className="p-4">
          <div className="text-[9px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
            BENIGN READS PRESERVED
          </div>
          <div className="text-xl font-bold text-[#22C55E] mt-1 tabular-nums">
            {sm.benign_reads_allowed.toLocaleString()}
            <span className="text-[11px] font-normal text-[var(--text-muted)]">
              /{sm.benign_reads_total.toLocaleString()}
            </span>
          </div>
          <div className="text-[10px] text-[var(--text-secondary)]">100.0% SCADA visibility</div>
        </div>
        <div className="p-4">
          <div className="text-[9px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
            ROGUE WRITES BLOCKED
          </div>
          <div className="text-xl font-bold text-[#E89624] mt-1 tabular-nums">
            {sm.rogue_writes_blocked}
            <span className="text-[11px] font-normal text-[var(--text-muted)]">
              /{sm.rogue_writes_injected}
            </span>
          </div>
          <div className="text-[10px] text-[var(--text-secondary)]">FC 5/6/15/16 neutralized</div>
        </div>
        <div className="p-4">
          <div className="text-[9px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
            ANTI-SELF-DOS INTERLOCK
          </div>
          <div className="text-xl font-bold text-[#22C55E] mt-1 tabular-nums">
            {sm.spoofed_ied_refused_by_interlock}/{sm.spoofed_ied_self_dos_attempts}
          </div>
          <div className="text-[10px] text-[var(--text-secondary)]">100.0% protected IED refusals</div>
        </div>
        <div className="p-4">
          <div className="text-[9px] tracking-[0.16em] uppercase text-[var(--text-muted)]">
            GATE DECISION / L7 PROXY RTT
          </div>
          <div className="text-xl font-bold text-[var(--text-primary)] mt-1 tabular-nums">
            {sm.gateway_latency_us.p50}{' '}
            <span className="text-[11px] font-normal text-[var(--text-muted)] normal-case">µs</span>
            <span className="text-[12px] font-normal text-[#9CA0A8]"> / 171–344 </span>
            <span className="text-[10px] font-normal text-[var(--text-muted)] normal-case">µs</span>
          </div>
          <div className="text-[10px] text-[var(--text-secondary)]">
            O(1) lookup ({sm.gateway_latency_us.p99} µs p99) · TCP proxy RTT (&lt;0.4% of 100 ms scan)
          </div>
        </div>
      </div>

      {/* OT Operations Safety Note */}
      <div className="px-4 py-3 border border-[var(--border-subtle)] bg-[#0A0B0D] font-mono text-[10.5px] text-[#9CA0A8] leading-relaxed">
        <strong className="text-[#E89624] uppercase tracking-[0.1em]">OT Fail-Safe Operations Note:</strong>{' '}
        During <span className="text-[#ECEBE6]">SELECTIVE_WRITE_BLOCK</span>, Modbus polling (FC 01–04) stays live while rogue remote writes (FC 05/06/15/16) receive a 9-byte <span className="text-[#ECEBE6]">0x86 0x01</span> Exception ACK. Legitimate emergency breaker trips execute via local bay switchgear or out-of-band authenticated engineering override—never dependent on the compromised IP.
      </div>
    </div>
  );
}
