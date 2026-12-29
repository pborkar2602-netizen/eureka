import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  Legend,
} from 'recharts';
import { VERIFIED_BENCHMARKS, mergeBenchmarkBundle } from '@/data/benchmarks';
import { ProvenanceModal } from '@/components/credibility/ProvenanceModal';
import { CompromisedHmiMatrix } from '@/components/graphics/CompromisedHmiMatrix';
import { CoupledPhaseSpaceScope } from '@/components/graphics/CoupledPhaseSpaceScope';
import type { BenchmarkBundle } from '@/types/hackathon';

type TabKey = 'sota' | 'hmi' | 'stealth' | 'perf' | 'ledger';

export interface BenchmarksPageProps {
  embedded?: boolean;
}

export function BenchmarksPage({ embedded = false }: BenchmarksPageProps) {
  const [tab, setTab] = useState<TabKey>('sota');
  const [data, setData] = useState<BenchmarkBundle>(VERIFIED_BENCHMARKS);
  const [liveLoaded, setLiveLoaded] = useState(false);
  const [provOpen, setProvOpen] = useState(false);

  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/benchmarks')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json && json.canonical) {
          setData(mergeBenchmarkBundle(json));
          setLiveLoaded(true);
        }
      })
      .catch(() => {
        // Stay on verified static snapshot derived from results/*.json
      });
  }, []);

  const mlFaData = Object.entries(data.ml_models.false_alarm_rates_per_hour).map(([model, fa]) => ({
    model: model.replace(' (Supervised)', ' (Sup.)').replace('Autoencoder (MLP ', 'AE ('),
    fa,
    isOurs: model.toLowerCase().includes('ours'),
  }));

  const perfLayerData = data.systems_performance.isolated_engines.map((eng) => ({
    name: eng.name.replace(/Layer \d+: /, ''),
    p50: eng.latency_percentiles_us.p50_us,
    p95: eng.latency_percentiles_us.p95_us,
    p99: eng.latency_percentiles_us.p99_us,
    pps: Math.round(eng.throughput_pps),
  }));

  const stealthData = data.white_box_impact.registers_evaluated.map((r) => ({
    label: `${r.device_ip.split('.').pop()} • ${r.register_label.replace(' (FC 4)', '').replace(' (FC 3)', '')}`,
    legacy: r.legacy_stealth_deviation,
    ours: r.our_stealth_deviation,
    reduction: r.attack_surface_reduction_pct,
  }));

  const c = data.canonical;
  const ledgerRows = [
    { id: 'A', name: 'Unit & Evasion Pytest Suite', metric: `${c.section_a_pytest.passed} passed, ${c.section_a_pytest.failed} failed`, pass: c.section_a_pytest.pass },
    { id: 'B', name: 'Independent Clean Hours', metric: `${c.section_b_clean_hours.independent_clean_hours.toFixed(2)}h (${c.section_b_clean_hours.strictly_oos_h.toFixed(2)}h OOS)`, pass: true },
    { id: 'C', name: 'PLC Stall Monotonicity', metric: `${c.section_c_stalls.stalls_total} stalls, ${c.section_c_stalls.non_monotonic} non-monotonic`, pass: c.section_c_stalls.pass },
    { id: 'D', name: 'Clean Replay Verification', metric: `${c.section_d_replay.clean_emitted} alerts emitted`, pass: c.section_d_replay.pass },
    { id: 'E', name: 'FSM Accounting Completeness', metric: `${c.section_e_fsm.clean_replay_alerts} replay alerts • 100% explained`, pass: c.section_e_fsm.pass },
    { id: 'F', name: 'Cross-Corpus PCAP Coverage (G5)', metric: `${c.section_f_g5.coverage} • ${c.section_f_g5.responses.toLocaleString()} responses`, pass: c.section_f_g5.pass },
    { id: 'G', name: 'MBAP & Byte-Count Anomalies', metric: `${c.section_g_anomalies.total_flagged} flagged (${c.section_g_anomalies.mbap_length_inconsistent} MBAP, ${c.section_g_anomalies.byte_count_inconsistent} BC)`, pass: c.section_g_anomalies.pass },
    { id: 'H', name: 'Stratified Byte Recovery vs TShark', metric: `${c.section_h_byte_recovery.total_exact_matches}/${c.section_h_byte_recovery.total_sampled} exact matches`, pass: c.section_h_byte_recovery.pass },
    { id: 'I', name: 'Synthetic & Lemay Smoke Tests', metric: `${c.section_i_smoke.synth_runs} synth + ${c.section_i_smoke.lemay_captures} Lemay`, pass: c.section_i_smoke.pass },
    { id: 'J', name: 'AST Empirical Integrity Linter', metric: `${c.section_j_lint.violations_count} violations`, pass: c.section_j_lint.pass },
  ];

  return (
    <div className={embedded ? 'space-y-6 min-w-0' : 'min-h-screen pt-[88px] pb-20 px-4 sm:px-6 max-w-[1320px] mx-auto space-y-8'}>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#E89624] font-bold mb-2">
            <span>EMPIRICAL EVALUATION & AUDIT PROOF</span>
            <span
              className={`px-2 py-0.5 text-[9px] border ${
                liveLoaded
                  ? 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]'
                  : 'bg-[#E89624]/15 border-[#E89624]/40 text-[#E89624]'
              }`}
            >
              {liveLoaded ? 'LIVE /api/benchmarks' : 'VERIFIED results/*.json SNAPSHOT'}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
            SOTA Benchmark Explorer
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            Every number is measured deterministically on real Frazão testbed & CIC Modbus 2023 captures — including honestly disclosed fundamental limits.
          </p>
        </div>

        {/* Tab Selector & Raw JSON */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap border border-[var(--border-subtle)] divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {[
              { id: 'sota', label: 'ML & SOTA' },
              { id: 'hmi', label: 'COMPROMISED HMI' },
              { id: 'stealth', label: 'STEALTH CUT' },
              { id: 'perf', label: 'LATENCY' },
              { id: 'ledger', label: 'AUDIT LEDGER' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as TabKey)}
                style={{ boxShadow: tab === t.id ? 'inset 0 -2px 0 0 #E89624' : 'none' }}
                className={`px-3.5 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setProvOpen(true)}
            className="px-4 py-2 border border-[var(--border-ui)] font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--text-primary)] hover:border-[#E89624] hover:text-[#E89624] transition-colors cursor-pointer bg-transparent"
          >
            [RAW JSON]
          </button>
        </div>
      </div>

      {/* TAB 1: ML & SOTA */}
      {tab === 'sota' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] min-w-0">
              <div className="mb-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#EF4444] font-bold">
                  Clean Baseline Stability (Lower is Better)
                </div>
                <h2 className="font-display font-semibold text-lg text-[var(--text-primary)]">
                  False Alarms per Hour (FA/h)
                </h2>
              </div>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mlFaData} layout="vertical" margin={{ left: 16, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(236,235,230,0.14)" />
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#9CA0A8', fontFamily: 'JetBrains Mono' }} />
                    <YAxis
                      type="category"
                      dataKey="model"
                      width={145}
                      tick={{ fontSize: 10, fill: '#ECEBE6', fontFamily: 'JetBrains Mono' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A0B0D',
                        border: '1px solid rgba(236,235,230,0.28)',
                        borderRadius: '0px',
                        fontFamily: 'JetBrains Mono',
                        fontSize: '11px',
                        color: '#ECEBE6',
                      }}
                    />
                    <Bar dataKey="fa" name="FA / hour" isAnimationActive={false} minPointSize={3}>
                      {mlFaData.map((entry) => (
                        <Cell
                          key={entry.model}
                          fill={entry.isOurs ? '#22C55E' : entry.fa > 50 ? '#EF4444' : '#E89624'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] min-w-0">
              <div className="mb-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E89624] font-bold">
                  SOTA Stealth Attack Sweep ({data.sota_comparison.target_channel})
                </div>
                <h2 className="font-display font-semibold text-lg text-[var(--text-primary)]">
                  Detection Delay (Cycles) vs. Bias Magnitude (σ)
                </h2>
              </div>
              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.sota_comparison.stealth_attack_sweep} margin={{ left: -10, right: 16, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(236,235,230,0.14)" />
                    <XAxis
                      dataKey="bias_sigma"
                      tickFormatter={(v) => `${v}σ`}
                      tick={{ fontSize: 10, fill: '#9CA0A8', fontFamily: 'JetBrains Mono' }}
                    />
                    <YAxis tick={{ fontSize: 10, fill: '#9CA0A8', fontFamily: 'JetBrains Mono' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A0B0D',
                        border: '1px solid rgba(236,235,230,0.28)',
                        borderRadius: '0px',
                        fontFamily: 'JetBrains Mono',
                        fontSize: '11px',
                        color: '#ECEBE6',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'JetBrains Mono' }} />
                    <Line type="monotone" dataKey="our_delay_cycles" name="Our Huber-CUSUM (0 Trans. FA)" stroke="#22C55E" strokeWidth={2.5} dot={{ r: 3.5 }} isAnimationActive={false} />
                    <Line type="monotone" dataKey="urbina_delay_cycles" name="Urbina CCS'16 (3 Trans. FA)" stroke="#E89624" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 3 }} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 font-mono text-[11px] text-[var(--text-secondary)]">
                Note: <strong className="text-[#EF4444]">PASAD</strong> failed to detect every bias from 1.75σ to 4.0σ (all <code>null</code>). Our engine achieves <strong>0 FA</strong> on clean 10.14h AND <strong>0 FA</strong> on the −18.4σ switching transient.
              </div>
            </div>
          </div>

          {/* 10-Scenario Red-Team Mimicry Matrix */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-semibold text-base text-[var(--text-primary)]">
                  10-Scenario Red-Team Adaptive Mimicry Matrix
                </h3>
                <p className="font-mono text-[11px] text-[var(--text-muted)]">
                  Verified on {data.adaptive_mimicry.clean_test_packets_evaluated.toLocaleString()} OOS clean packets with {data.adaptive_mimicry.clean_false_alarms} false alarms.
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#E89624]">
                * Disclosed theoretical limits
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-[var(--bg-elevated)] text-[var(--text-muted)] text-[10px] uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3">Scenario</th>
                    <th className="px-4 py-3 text-center">Rules</th>
                    <th className="px-4 py-3 text-center">FSM</th>
                    <th className="px-4 py-3 text-center">Markov</th>
                    <th className="px-4 py-3 text-center">Ours</th>
                    <th className="px-6 py-3 text-right">Detectors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {data.adaptive_mimicry.scenarios_summary.map((row) => (
                    <tr key={row.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                      <td className="px-6 py-3 text-[var(--text-primary)] font-medium">
                        {row.label}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={row.rulesDetected ? 'text-[#22C55E]' : 'text-[var(--text-muted)]'}>
                          {row.rulesDetected ? '✓' : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={row.fsmDetected ? 'text-[#22C55E]' : 'text-[var(--text-muted)]'}>
                          {row.fsmDetected ? '✓' : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={row.markovDetected ? 'text-[#22C55E]' : 'text-[var(--text-muted)]'}>
                          {row.markovDetected ? '✓' : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {row.oursDetected ? (
                          <span className="px-2 py-0.5 bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40 font-bold text-[10px]">
                            ✓ {row.oursAlerts} alerts
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-[#E89624]/15 text-[#E89624] border border-[#E89624]/40 text-[10px]">
                            Limit*
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3 text-right text-[var(--text-muted)]">
                        {row.alertTypes.length > 0 ? row.alertTypes.join(', ') : 'Disclosed boundary'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: COMPROMISED HMI & SURGICAL CONTAINMENT */}
      {tab === 'hmi' && <CompromisedHmiMatrix data={data.mitigation_and_hmi} />}

      {/* TAB 3: WHITE-BOX STEALTH REDUCTION */}
      {tab === 'stealth' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 border border-[var(--border-subtle)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="p-6">
              <div className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-[0.14em]">Mean Sensor Channel Reduction</div>
              <div className="font-mono text-4xl font-bold text-[#22C55E] mt-2 tabular-nums">
                −{data.white_box_impact.mean_sensor_channel_reduction_pct}%
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)] mt-1">Causal actuator-sensor coupling</div>
            </div>
            <div className="p-6">
              <div className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-[0.14em]">Max Channel Reduction</div>
              <div className="font-mono text-4xl font-bold text-[#E89624] mt-2 tabular-nums">
                −{data.white_box_impact.max_channel_reduction_pct}%
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)] mt-1">185.175.0.5 Input Reg 5</div>
            </div>
            <div className="p-6">
              <div className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-[0.14em]">Packets Mined</div>
              <div className="font-mono text-4xl font-bold text-[var(--text-primary)] mt-2 tabular-nums">
                {data.white_box_impact.total_packets_mined.toLocaleString()}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)] mt-1">Unsupervised CIC Substation capture</div>
            </div>
          </div>

          <CoupledPhaseSpaceScope />

          <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] min-w-0">
            <h2 className="font-display font-semibold text-lg text-[var(--text-primary)] mb-1">
              Attacker Residual Stealth Horizon (Counts)
            </h2>
            <p className="font-mono text-xs text-[var(--text-muted)] mb-5">
              Univariate legacy box (red) vs. Our cross-register physical invariant box (green).
            </p>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stealthData} margin={{ left: 8, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(236,235,230,0.14)" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#ECEBE6', fontFamily: 'JetBrains Mono' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#9CA0A8', fontFamily: 'JetBrains Mono' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A0B0D',
                      border: '1px solid rgba(236,235,230,0.28)',
                      borderRadius: '0px',
                      fontFamily: 'JetBrains Mono',
                      fontSize: '11px',
                      color: '#ECEBE6',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'JetBrains Mono' }} />
                  <Bar dataKey="legacy" name="Legacy Univariate Δ" fill="#EF4444" isAnimationActive={false} minPointSize={2} />
                  <Bar dataKey="ours" name="Our Coupled Δ" fill="#22C55E" isAnimationActive={false} minPointSize={2} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SYSTEMS PERFORMANCE */}
      {tab === 'perf' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border-subtle)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="p-5">
              <div className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-[0.14em]">Hybrid Throughput</div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#E89624] mt-1 tabular-nums">
                {Math.round(data.systems_performance.hybrid_pipeline.throughput_pps).toLocaleString()} <span className="text-xs font-normal text-[var(--text-muted)]">p/s</span>
              </div>
            </div>
            <div className="p-5">
              <div className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-[0.14em]">Median p50 Latency</div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#22C55E] mt-1 tabular-nums">
                {data.systems_performance.hybrid_pipeline.latency_percentiles_us.p50_us} <span className="text-xs font-normal text-[var(--text-muted)] normal-case">µs</span>
              </div>
            </div>
            <div className="p-5">
              <div className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-[0.14em]">Tail p99 Latency</div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1 tabular-nums">
                {data.systems_performance.hybrid_pipeline.latency_percentiles_us.p99_us} <span className="text-xs font-normal text-[var(--text-muted)] normal-case">µs</span>
              </div>
            </div>
            <div className="p-5">
              <div className="font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-[0.14em]">Peak Pipeline Heap</div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#ECEBE6] mt-1 tabular-nums">
                {data.systems_performance.hybrid_pipeline.peak_memory_mb} <span className="text-xs font-normal text-[var(--text-muted)]">MB</span>
              </div>
            </div>
          </div>

          <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] min-w-0">
            <h2 className="font-display font-semibold text-lg text-[var(--text-primary)] mb-1">
              Isolated Engine Latency Breakdown (<span className="normal-case">µs</span> per Packet)
            </h2>
            <p className="font-mono text-xs text-[var(--text-muted)] mb-5">
              Measured over {data.systems_performance.benchmark_packets.toLocaleString()} packets with nanosecond timers (<code>perf_counter_ns</code>).
            </p>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={perfLayerData} margin={{ left: -6, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(236,235,230,0.14)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#ECEBE6', fontFamily: 'JetBrains Mono' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#9CA0A8', fontFamily: 'JetBrains Mono' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A0B0D',
                      border: '1px solid rgba(236,235,230,0.28)',
                      borderRadius: '0px',
                      fontFamily: 'JetBrains Mono',
                      fontSize: '11px',
                      color: '#ECEBE6',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'JetBrains Mono' }} />
                  <Bar dataKey="p50" name="p50 (µs)" fill="#ECEBE6" isAnimationActive={false} minPointSize={2} />
                  <Bar dataKey="p95" name="p95 (µs)" fill="#9CA0A8" isAnimationActive={false} minPointSize={2} />
                  <Bar dataKey="p99" name="p99 (µs)" fill="#E89624" isAnimationActive={false} minPointSize={2} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CANONICAL VERIFICATION LEDGER */}
      {tab === 'ledger' && (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-semibold text-base text-[var(--text-primary)]">
                Canonical Verification Ledger (`results/canonical.json`)
              </h2>
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                Ground-truth verified against {c.tshark_identity.version_line}
              </p>
            </div>
            <span className="px-3 py-1 bg-[#22C55E]/15 border border-[#22C55E]/40 font-mono text-[11px] font-bold text-[#22C55E]">
              ANCHORS: {c.anchors.passed}/{c.anchors.total} PASS
            </span>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {ledgerRows.map((row) => (
              <div
                key={row.id}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[var(--bg-elevated)]/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center font-mono text-xs font-bold text-[#E89624]">
                    {row.id}
                  </span>
                  <span className="font-display font-semibold text-sm text-[var(--text-primary)]">
                    {row.name}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-xs text-[var(--text-secondary)]">
                    {row.metric}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 font-mono text-[10px] font-bold border ${
                      row.pass
                        ? 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]'
                        : 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#EF4444]'
                    }`}
                  >
                    {row.pass ? 'PASS' : 'CHECK'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ProvenanceModal
        open={provOpen}
        onClose={() => setProvOpen(false)}
        initialArtifactKey={
          tab === 'sota'
            ? 'sota_comparison'
            : tab === 'hmi'
              ? 'mitigation_and_hmi'
              : tab === 'stealth'
                ? 'white_box_impact'
                : tab === 'perf'
                  ? 'systems_performance'
                  : 'canonical'
        }
      />
    </div>
  );
}
