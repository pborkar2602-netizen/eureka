import type { Alert, ModbusPacket } from '@/types/contract';
import type {
  KbEnrichment,
  ScenarioId,
  ScenarioMeta,
  ScenarioRunResult,
  TelemetryPoint,
} from '@/types/hackathon';

export const SCENARIOS: ScenarioMeta[] = [
  {
    id: 'adaptive_mimicry',
    code: 'SCN-01',
    title: 'Adaptive Semantic Mimicry',
    shortTitle: 'Semantic Mimicry',
    tagline: 'Inside single-register bounds — violates physical actuator–sensor law.',
    judgePitch:
      'An attacker spoofs Input Register 5 to 4,500 counts while Discrete Input 5 reports FALSE (energized). Rules, FSM, and Markov models stay completely silent because 4,500 is inside the univariate envelope [0, 13,060]. Our Cross-Register Invariant Monitor flags it immediately.',
    mitreId: 'T0856',
    mitreTactic: 'Spoof Reporting Message',
    targetIed: '185.175.0.5 (Bus / Transformer IED)',
    targetRegister: 'DI[5] = FALSE ↔ IR[5] = 4,500',
    accentColor: 'crimson',
    evadesBaselines: ['Protocol Rules', 'FSM Baseline', 'Markov Sequence', 'Univariate Bounds'],
    caughtBy: ['Cross-Register Invariant Monitor', 'Incident Correlator'],
    steps: [
      'SCADA polls DI[5] → returns FALSE (circuit energized, expected IR[5] ∈ [9,948, 12,085]).',
      'Attacker injects false sensor value IR[5] = 4,500 (still valid within global [0, 13,060] range).',
      'Invariant law DI[5]=0 ⇒ IR[5]≥9,948 breaks immediately → confirmed critical alert.',
    ],
  },
  {
    id: 'cusum_drift',
    code: 'SCN-02',
    title: 'Stealth CUSUM Bias Drift',
    shortTitle: 'CUSUM Drift',
    tagline: 'Contrasts benign -18.4σ switching transients vs sustained -3.5σ stealth bias.',
    judgePitch:
      'Unclipped CUSUM (Urbina CCS’16) suffers 3 false alarms on legitimate 3-cycle load steps (-18.4σ), while PASAD misses subtle constant biases completely. Our Huber-Winsorized CUSUM clamps step innovations to |z| ≤ 4.0σ (S = 7.5 < τ = 15.0 → 0 FA) and integrates sustained drift past τ = 15.0 in 10 cycles.',
    mitreId: 'T0856',
    mitreTactic: 'Huber-Winsorized CUSUM',
    targetIed: '185.175.0.5 (Bus / Transformer IED)',
    targetRegister: 'IR[5] (FC 4) • τ = 15.0',
    accentColor: 'amber',
    evadesBaselines: ['PASAD (Missed All 1.75–4.0σ)', 'Urbina CCS’16 (3 Transient FA)'],
    caughtBy: ['Huber-Winsorized CUSUM Drift Monitor'],
    steps: [
      'Normal load baseline holds IR[5] ≈ 11,506 counts (σ = 70.91).',
      'Benign 3-cycle load step (-18.4σ → 10,202) is Huber-clamped to |z| ≤ 4.0σ → S = 7.5 < τ = 15.0 (0 FA).',
      'Subtle downward bias (-3.5σ → 11,258) accumulates past τ = 15.0 (allowance b = 1.5σ).',
    ],
  },
  {
    id: 'tcp_ooo_evasion',
    code: 'SCN-03',
    title: 'TCP Out-of-Order & MBAP Evasion',
    shortTitle: 'TCP Evasion',
    tagline: 'Overlapping fragments, forged MBAP Length, and Transaction ID replay.',
    judgePitch:
      'Inspired by Ptacek & Newsham evasion attacks: the attacker sends a malformed MBAP Length (12 vs actual 6), replays Transaction ID 0x1092, and probes diagnostics via FC 43. Our stream reassembler + parser + FSM catch every layer.',
    mitreId: 'T0866 / T0843',
    mitreTactic: 'Evasion / Frame Replay',
    targetIed: '185.175.0.5 (Bus / Transformer IED)',
    targetRegister: 'TID 0x1092 • HR[35] (FC 6 / FC 43)',
    accentColor: 'cyan',
    evadesBaselines: ['Stateless Packet IDS', 'Naive Length-Trusting Parsers'],
    caughtBy: ['TCP OOO Reassembler', 'MBAP Parser', 'FSM Replay Tracker', 'Rules R1–R9'],
    steps: [
      'Rogue host 185.175.0.99 sends FC 6 frame with forged MBAP Length = 12 (mismatch).',
      'Replays identical Transaction ID 4242 across non-retransmission segments.',
      'Probes encapsulated device identification via unauthorized Function Code 43.',
    ],
  },
  {
    id: 'surgical_containment',
    code: 'SCN-04',
    title: 'OT-Safe Surgical Containment',
    shortTitle: 'Surgical Defense',
    tagline: 'Drops rogue writes while keeping SCADA reads alive + Safety Interlock proof.',
    judgePitch:
      'Standard IT IPS blocks the entire host — blinding grid operators (self-DoS). Watch our inline gateway enforce SELECTIVE_WRITE_BLOCK on rogue host 185.175.0.99 (writes dropped, reads preserved) AND refuse FULL_HOST_QUARANTINE against protected PLC 185.175.0.5.',
    mitreId: 'T0836 / T0855',
    mitreTactic: 'Active Containment & Resilience',
    targetIed: '185.175.0.99 → 185.175.0.5',
    targetRegister: 'FC 5/6 Blocked • FC 4 Preserved',
    accentColor: 'emerald',
    evadesBaselines: ['Full-Host Quarantine (Self-DoS Risk)', 'Alert-Only Passive IDS'],
    caughtBy: ['OTQuarantineGateway', 'Protected Asset Safety Interlock'],
    steps: [
      'Rogue host 185.175.0.99 launches unauthorized FC 5/6 write burst to coil/register 1.',
      'Operator tests FULL_HOST_QUARANTINE on PLC 185.175.0.5 → Safety Interlock REFUSES.',
      'Gateway applies SELECTIVE_WRITE_BLOCK on 185.175.0.99 → writes dropped, SCADA reads flow uninterrupted.',
    ],
  },
];

export const SCENARIO_MAP: Record<ScenarioId, ScenarioMeta> = SCENARIOS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<ScenarioId, ScenarioMeta>
);

/**
 * Accurate sub-engine attribution mapper so alerts emitted by Huber-CUSUM,
 * Cross-Register Invariants, FSM, or Rule R9 display their exact layer badge
 * instead of generic ['rule'] / ['ml'] labels.
 */
export function formatAlertEngines(alert: Alert): string[] {
  const id = (alert.id || '').toLowerCase();
  const atk = alert.attack_type as string;
  const labels: string[] = [];

  if (id.startsWith('alt-cusum') || id.startsWith('sim-cus')) labels.push('L5 · HUBER-CUSUM');
  else if (id.startsWith('alt-freeze')) labels.push('L5 · DWELL FREEZE');
  else if (id.startsWith('alt-act-sens') || id.startsWith('alt-coil') || id.startsWith('sim-mim')) labels.push('L4 · CAUSAL INVARIANT');
  else if (id.startsWith('alt-pair')) labels.push('L4 · PAIRWISE LAW');
  else if (id.startsWith('alt-slew')) labels.push('L4 · SLEW INERTIA');
  else if (id.startsWith('alt-range')) labels.push('L4 · PHYSICAL BOUNDS');
  else if (id.startsWith('alt-r9') || atk === 'length_manipulation') labels.push('L0/L1 · RULE R9 MBAP');
  else if (atk === 'replay_attack' || id.startsWith('alt-fsm-dup')) labels.push('L2 · STALL-FSM TID');
  else if (atk === 'delay_response' || atk === 'tcp_exhaustion' || atk === 'mitm') {
    labels.push('L3 · L3/L4 TELEMETRY');
  }

  if (labels.length > 0) return labels;

  return (alert.engines_triggered || []).map((e) => {
    const low = e.toLowerCase();
    if (low.includes('cusum')) return 'L5 · HUBER-CUSUM';
    if (low.includes('invariant') || low === 'ml') return 'L4/L5 · PHYSICS ENGINE';
    if (low.includes('fsm')) return 'L2 · STALL-FSM';
    if (low.includes('transport') || low.includes('rtt')) return 'L3 · L3/L4 TELEMETRY';
    if (low.includes('rule')) return 'L1 · RULES R1–R9';
    return e.toUpperCase();
  });
}

export function classifyAlertLayer(alert: Alert): 'P1' | 'P2' | 'P3' | 'P4' | 'P5' {
  const id = (alert.id || '').toLowerCase();
  const atk = alert.attack_type as string;
  if (id.startsWith('alt-r9') || atk === 'length_manipulation') return 'P1';
  if (
    id.startsWith('alt-cusum') ||
    id.startsWith('alt-freeze') ||
    id.startsWith('alt-act-sens') ||
    id.startsWith('alt-coil') ||
    id.startsWith('alt-pair') ||
    id.startsWith('alt-slew') ||
    id.startsWith('alt-range') ||
    id.startsWith('sim-mim') ||
    id.startsWith('sim-cus') ||
    alert.engines_triggered.some((e) => e === 'ml' || e.includes('invariant') || e.includes('cusum'))
  ) {
    return 'P5';
  }
  if (atk === 'delay_response' || atk === 'tcp_exhaustion' || atk === 'mitm' || alert.engines_triggered.some((e) => e.includes('transport') || e.includes('rtt'))) {
    return 'P4';
  }
  if (atk === 'replay_attack' || id.startsWith('alt-fsm') || alert.engines_triggered.some((e) => e.includes('fsm'))) {
    return 'P3';
  }
  return 'P2';
}

export function getSimulatedKbEnrichment(alert: Alert, isProtectedSource = false): KbEnrichment {
  const base: Record<string, Omit<KbEnrichment, 'is_protected_source' | 'is_mock'>> = {
    false_data_injection: {
      mitre_ics_id: 'T0856 — Spoof Reporting Message',
      tactic: 'Evasion / Impair Process Control',
      technique: 'Physical telemetry violates cross-register equations, actuator–sensor regime bounds, or Huber-Winsorized CUSUM drift bounds.',
      impact_summary: 'Misleads SCADA operators or masks physical state changes while staying inside single-register bounds.',
      recommended_policy: 'SELECTIVE_WRITE_BLOCK on offending source; cross-check physical backup IED.',
      safety_note: isProtectedSource
        ? 'Source IP matches Protected Critical Asset allowlist; full quarantine forbidden to prevent self-DoS.'
        : 'Verify redundant telemetry before tripping feeder breakers.',
      protocol_reference: 'Modbus Application Protocol v1.1b3 — FC 3/4/6/16',
      remediation_steps: [
        'Cross-check field transmitter readings locally via out-of-band I/O or historian before operator actuation.',
        'Apply SELECTIVE_WRITE_BLOCK on upstream relay/HMI path if compromised master is rewriting holding registers.',
      ],
    },
    length_manipulation: {
      mitre_ics_id: 'T0866 — Exploitation of Remote Services',
      tactic: 'Initial Access / Execution',
      technique: 'MBAP Header Length field or PDU byte_count conflicts with deterministic Modbus ADU framing (Rule R9).',
      impact_summary: 'Hides pipelined malicious commands or crashes brittle legacy PLC TCP stacks.',
      recommended_policy: 'FULL_HOST_QUARANTINE (unless protected IED triggers safety interlock).',
      safety_note: 'Safe to drop structurally invalid frames without disrupting valid polling.',
      protocol_reference: 'Modbus Messaging on TCP/IP v1.0b §4.1 (MBAP Header)',
      remediation_steps: [
        'Isolate offending host via FULL_HOST_QUARANTINE (unless protected IED triggers safety interlock).',
        'Inspect Layer 0 overlap/length counters for transport or framing exploit probes.',
      ],
    },
    replay_attack: {
      mitre_ics_id: 'T0843 — Program Download / Frame Replay',
      tactic: 'Lateral Movement / Impair Process Control',
      technique: 'Asynchronous FSM detected duplicate active/recent MBAP Transaction IDs or illegal request–response sequences.',
      impact_summary: 'Re-executes stale actuator commands or injects forged state transitions.',
      recommended_policy: 'SELECTIVE_WRITE_BLOCK on source IP & validate master TID sequence.',
      safety_note: 'Stall-aware FSM distinguishes real PLC timeouts from hostile replays.',
      protocol_reference: 'Modbus TCP Transaction Identifier (Bytes 0–1)',
      remediation_steps: [
        'Validate master sequence counter / TID progression on active TCP flow.',
        'Engage SELECTIVE_WRITE_BLOCK to stop replayed write commands.',
      ],
    },
    unauthorized_write_burst: {
      mitre_ics_id: 'T0836 — Modify Parameter',
      tactic: 'Impair Process Control',
      technique: 'Burst of FC 05/06/15/16 coil or holding-register write commands exceeding calibrated baseline ceilings.',
      impact_summary: 'Immediate risk of unauthorized breaker open/close or setpoint tampering.',
      recommended_policy: 'SELECTIVE_WRITE_BLOCK (read-preserving) immediately on rogue source.',
      safety_note: 'Never apply FULL_HOST_QUARANTINE to protected SCADA masters or PLCs.',
      protocol_reference: 'Modbus FC 5 (Write Single Coil) / FC 6 (Write Single Register)',
      remediation_steps: [
        'Immediately engage SELECTIVE_WRITE_BLOCK to neutralize FC 05/06/15/16 writes while keeping telemetry reads live.',
        'Restore PLC setpoints from signed golden project backup.',
      ],
    },
    function_code_misuse: {
      mitre_ics_id: 'T0855 — Unauthorized Command Message',
      tactic: 'Impair Process Control',
      technique: 'Restricted Modbus function code or diagnostic sub-function (e.g., FC 43 MEI) outside calibrated device baseline.',
      impact_summary: 'Enumerates PLC firmware/layout or triggers unauthorized control diagnostics.',
      recommended_policy: 'SELECTIVE_WRITE_BLOCK & enforce function code allowlists.',
      safety_note: 'Verify if legitimate engineering workstation maintenance.',
      protocol_reference: 'Modbus FC 43/14 (Read Device Identification)',
      remediation_steps: [
        'Enforce allowlisted function codes at the inline gateway.',
        'Verify PLC keyswitch is set to RUN where applicable.',
      ],
    },
    delay_response: {
      mitre_ics_id: 'T0814 — Denial of Service (Timing Manipulation)',
      tactic: 'Inhibit Response Function',
      technique: 'Transaction RTT shifted ≥ 500 ms above calibrated rolling median/IQR (RTTDriftDetector).',
      impact_summary: 'Delays operator visibility and trips stale protection cycles.',
      recommended_policy: 'FULL_HOST_QUARANTINE on intercepting peer.',
      safety_note: 'Compare wire capture RTT between tap and PLC edge port.',
      protocol_reference: 'Modbus TCP Port 502 Timing Telemetry',
      remediation_steps: [
        'Inspect intermediate OT switch/bridge for transparent MITM proxy or ARP spoofing.',
        'Compare wire capture RTT between tap and PLC edge port.',
      ],
    },
    mitm: {
      mitre_ics_id: 'T0830 — Adversary-in-the-Middle',
      tactic: 'Collection / Impair Process Control',
      technique: 'Gratuitous ARP MAC-to-IP rebinding or conflicting overlapping TCP retransmission bytes.',
      impact_summary: 'Allows silent inline command tampering or reporting spoofing.',
      recommended_policy: 'FULL_HOST_QUARANTINE on rogue intercepting host.',
      safety_note: 'Preserve protected PLC communications.',
      protocol_reference: 'L2 ARP / L4 TCP Stream Overlap Telemetry',
      remediation_steps: [
        'Verify ARP tables on SCADA HMI and substation PLCs against static MAC golden inventory.',
        'Quarantine rogue intercepting host while preserving protected PLC communications.',
      ],
    },
    reconnaissance: {
      mitre_ics_id: 'T0846 — Remote System Discovery',
      tactic: 'Discovery',
      technique: 'Systematic multi-register or unit sweep outside normal polling cadence (Rule R6).',
      impact_summary: 'Maps OT topology and register layout prior to payload delivery.',
      recommended_policy: 'SELECTIVE_WRITE_BLOCK',
      safety_note: 'Review bastion and engineering jump-host authentication logs.',
      protocol_reference: 'Modbus TCP Port 502',
      remediation_steps: [
        'Contain potential lateral-movement staging with SELECTIVE_WRITE_BLOCK.',
        'Review bastion and engineering jump-host authentication logs.',
      ],
    },
  };

  const entry = base[alert.attack_type] ?? {
    mitre_ics_id: 'T0831 — Manipulation of Control',
    tactic: 'Impair Process Control',
    technique: `Hybrid engine anomaly (${alert.attack_type.replace(/_/g, ' ')}) detected on FC ${alert.function_code}.`,
    impact_summary: 'Deviates from calibrated clean baseline behavior on industrial Port 502.',
    recommended_policy: 'SELECTIVE_WRITE_BLOCK',
    safety_note: 'Preserve read telemetry to maintain grid situational awareness.',
    protocol_reference: 'Modbus TCP Port 502',
    remediation_steps: [
      'Escalate raw alert evidence to ICS SOC analyst and inspect preceding 10 packets on the flow.',
      'Prefer SELECTIVE_WRITE_BLOCK to prevent state manipulation without blinding HMI telemetry.',
    ],
  };

  return {
    ...entry,
    is_protected_source: isProtectedSource,
    is_mock: Boolean(alert.is_mock),
  };
}

/**
 * Generates realistic telemetry points (Invariant Envelope + Huber-Winsorized CUSUM, τ = 15.0)
 * tailored to the selected scenario for real-time visualization.
 */
export function buildScenarioTelemetry(scenarioId: ScenarioId): TelemetryPoint[] {
  const pts: TelemetryPoint[] = [];
  const threshold = 15.0;

  if (scenarioId === 'adaptive_mimicry') {
    for (let i = 0; i < 18; i++) {
      const attacked = i >= 8;
      const expected = 11506 + Math.sin(i * 0.6) * 45;
      const actual = attacked ? 4500 + (i - 8) * 50 : expected + Math.cos(i * 0.9) * 30;
      const cusumNeg = attacked ? Math.min(26, 2.5 + (i - 7) * 2.5) : 0.4 + (i % 3) * 0.3;
      pts.push({
        step: i + 1,
        label: `T+${(i * 0.5).toFixed(1)}s`,
        actualValue: Math.round(actual),
        expectedValue: Math.round(expected),
        bandLow: 9948,
        bandHigh: 12085,
        cusumPos: Number(cusumNeg.toFixed(1)),
        cusumNeg: 0,
        cusumThreshold: threshold,
        isTransient: false,
        isViolation: attacked,
      });
    }
  } else if (scenarioId === 'cusum_drift') {
    let sNeg = 0;
    for (let i = 0; i < 20; i++) {
      const isTransient = i >= 3 && i <= 5; // Benign -18.4 sigma switching transient (10,202)
      const isDrift = i >= 8; // Sustained -3.5 sigma bias (11,258)
      const expected = 11506;
      const actual = isTransient ? 10202 : isDrift ? 11258 : 11506;
      const rawZ = (actual - expected) / 70.91;
      const clippedZ = Math.max(-4.0, Math.min(4.0, rawZ));
      sNeg = Math.max(0, sNeg - clippedZ - 1.5);
      pts.push({
        step: i + 1,
        label: `C${i + 1}`,
        actualValue: actual,
        expectedValue: expected,
        bandLow: 9948,
        bandHigh: 12085,
        cusumPos: Number(Math.min(26, sNeg).toFixed(1)),
        cusumNeg: 0,
        cusumThreshold: threshold,
        isTransient,
        isViolation: sNeg >= threshold,
      });
    }
  } else if (scenarioId === 'tcp_ooo_evasion') {
    for (let i = 0; i < 16; i++) {
      const attacked = i >= 6 && i <= 11;
      const expected = 11506 + Math.sin(i * 0.4) * 35;
      pts.push({
        step: i + 1,
        label: `P${i + 1}`,
        actualValue: Math.round(attacked ? expected - 380 : expected),
        expectedValue: Math.round(expected),
        bandLow: 9948,
        bandHigh: 12085,
        cusumPos: attacked ? Math.min(22, 6 + (i - 5) * 2.5) : 1.2,
        cusumNeg: 0,
        cusumThreshold: threshold,
        isTransient: false,
        isViolation: attacked && i >= 8,
      });
    }
  } else {
    // surgical_containment
    for (let i = 0; i < 18; i++) {
      const burst = i >= 5 && i <= 10;
      const contained = i >= 11;
      const expected = 11506 + Math.sin(i * 0.5) * 30;
      const actual = burst ? 11506 - (i - 4) * 260 : expected;
      pts.push({
        step: i + 1,
        label: `T+${(i * 0.4).toFixed(1)}s`,
        actualValue: Math.round(actual),
        expectedValue: Math.round(expected),
        bandLow: 9948,
        bandHigh: 12085,
        cusumPos: contained ? 3.5 : burst ? Math.min(21, 5 + (i - 4) * 2.8) : 0.8,
        cusumNeg: 0,
        cusumThreshold: threshold,
        isTransient: false,
        isViolation: burst && i >= 8,
      });
    }
  }

  return pts;
}

/**
 * Deterministic client-side simulation used ONLY when the live FastAPI backend is offline.
 * Every packet and alert carries `is_mock: true` so the UI clearly badges SIMULATED DEMO.
 */
export function simulateScenarioRun(scenarioId: ScenarioId): ScenarioRunResult {
  const now = Date.now() / 1000;
  const telemetry = buildScenarioTelemetry(scenarioId);

  if (scenarioId === 'adaptive_mimicry') {
    const packets: ModbusPacket[] = [
      {
        timestamp: now,
        src_ip: '185.175.0.2',
        dst_ip: '185.175.0.5',
        src_port: 50120,
        dst_port: 502,
        transaction_id: 9001,
        unit_id: 1,
        function_code: 2,
        is_request: false,
        is_exception: false,
        payload_len: 4,
        start_address: 5,
        quantity: 1,
        decoded_values: [false],
        is_mock: true,
      },
      ...[0, 1, 2, 3, 4].map((i) => ({
        timestamp: now + 0.2 + i * 0.35,
        src_ip: '185.175.0.5',
        dst_ip: '185.175.0.2',
        src_port: 502,
        dst_port: 50120,
        transaction_id: 9010 + i,
        unit_id: 1,
        function_code: 4,
        is_request: false,
        is_exception: false,
        payload_len: 5,
        start_address: 5,
        quantity: 1,
        decoded_values: [4500 + i * 65],
        is_mock: true,
      })),
    ];
    const alerts: Alert[] = [
      {
        id: `SIM-MIM-${Math.floor(now % 10000)}`,
        timestamp: now + 0.6,
        severity: 'critical',
        confidence: 0.98,
        risk_score: 94.5,
        engines_triggered: ['cross_register_invariant_monitor', 'incident_correlator'],
        src_ip: '185.175.0.5',
        dst_ip: '185.175.0.2',
        unit_id: 1,
        function_code: 4,
        attack_type: 'false_data_injection',
        explanation:
          'Actuator–Sensor causal invariant violated on Bus/Transformer IED 185.175.0.5: DI[5]=FALSE expects IR[5] ∈ [9,948, 12,085], observed 4,500 (residual Δ = -5,448 counts). Value passes univariate envelope [0, 13,060] so Rules/FSM/Markov stayed silent.',
        evidence: [
          'Invariant rule: DI[5] (FC 2) == FALSE ⇒ IR[5] (FC 4) ∈ [9,948, 12,085]',
          'Observed IR[5] = 4,500 counts (inside global [0, 13,060] — semantic mimicry)',
          'Rules Frozen v1: 0 alerts | FSM baseline-v1: 0 alerts | Markov: 0 alerts',
          'White-box stealth horizon reduced by 83.64% on this channel',
        ],
        recommended_action: '[T0856] Verify backup IED telemetry & isolate spoofed channel',
        engine_scores: { rules: 0.0, fsm: 0.0, invariant_monitor: 0.98, cusum: 0.71 },
        status: 'open',
        is_mock: true,
      },
    ];
    return { is_mock: true, scenario_id: scenarioId, packets, alerts, telemetry, interlock_demo: null };
  }

  if (scenarioId === 'cusum_drift') {
    const packets: ModbusPacket[] = [0, 1, 2, 3, 4, 5].map((i) => ({
      timestamp: now + i * 0.4,
      src_ip: '185.175.0.5',
      dst_ip: '185.175.0.2',
      src_port: 502,
      dst_port: 50120,
      transaction_id: 9100 + i,
      unit_id: 1,
      function_code: 4,
      is_request: false,
      is_exception: false,
      payload_len: 5,
      start_address: 5,
      quantity: 1,
      decoded_values: [11258],
      is_mock: true,
    }));
    const alerts: Alert[] = [
      {
        id: `SIM-CUS-${Math.floor(now % 10000)}`,
        timestamp: now + 1.8,
        severity: 'high',
        confidence: 0.93,
        risk_score: 82.0,
        engines_triggered: ['cusum_drift_monitor'],
        src_ip: '185.175.0.5',
        dst_ip: '185.175.0.2',
        unit_id: 1,
        function_code: 4,
        attack_type: 'false_data_injection',
        explanation:
          'Huber-Winsorized CUSUM accumulator S⁻ crossed threshold τ = 15.0 on IR[5] (reached S⁻ = 16.5) due to sustained -3.5σ bias drift (11,258 counts vs μ = 11,506). Preceding -18.4σ switching transient at C4–C6 was Huber-clamped (|z| ≤ 4.0σ → S = 7.5 < 15.0, 0 FA).',
        evidence: [
          'Sustained bias estimate: -248.2 counts/cycle (-3.5σ shift inside [9,948, 12,085])',
          'CUSUM decision statistic S⁻ = 16.5 ≥ τ = 15.0 (allowance b = 1.5σ, clip = ±4.0σ)',
          'Switching transient C4–C6 (-18.4σ) Huber-clamped → 0 FA (vs 3 FA on Urbina)',
          'SOTA comparison: PASAD missed 100% of 1.75σ–4.0σ bias sweep',
        ],
        recommended_action: '[T0856] Audit calibration offset & compare neighbor bus IEDs',
        engine_scores: { rules: 0.0, fsm: 0.0, invariant_monitor: 0.42, cusum: 0.93 },
        status: 'open',
        is_mock: true,
      },
    ];
    return { is_mock: true, scenario_id: scenarioId, packets, alerts, telemetry, interlock_demo: null };
  }

  if (scenarioId === 'tcp_ooo_evasion') {
    const packets: ModbusPacket[] = [
      {
        timestamp: now,
        src_ip: '185.175.0.99',
        dst_ip: '185.175.0.5',
        src_port: 49152,
        dst_port: 502,
        transaction_id: 4242,
        unit_id: 1,
        function_code: 6,
        is_request: true,
        is_exception: false,
        payload_len: 6,
        mbap_length: 12,
        length_inconsistent: true,
        start_address: 35,
        quantity: 1,
        decoded_values: [9999],
        is_mock: true,
      },
      {
        timestamp: now + 0.35,
        src_ip: '185.175.0.99',
        dst_ip: '185.175.0.5',
        src_port: 49152,
        dst_port: 502,
        transaction_id: 4242,
        unit_id: 1,
        function_code: 6,
        is_request: true,
        is_exception: false,
        payload_len: 6,
        is_retransmission: false,
        start_address: 35,
        quantity: 1,
        decoded_values: [16],
        is_mock: true,
      },
      {
        timestamp: now + 0.85,
        src_ip: '185.175.0.99',
        dst_ip: '185.175.0.5',
        src_port: 49152,
        dst_port: 502,
        transaction_id: 4250,
        unit_id: 1,
        function_code: 43,
        is_request: true,
        is_exception: false,
        payload_len: 5,
        start_address: 14,
        quantity: 1,
        is_mock: true,
      },
    ];
    const alerts: Alert[] = [
      {
        id: `SIM-LEN-${Math.floor(now % 10000)}`,
        timestamp: now + 0.05,
        severity: 'critical',
        confidence: 0.99,
        risk_score: 96.0,
        engines_triggered: ['tcp_ooo_reassembler', 'mbap_parser', 'rule_engine'],
        src_ip: '185.175.0.99',
        dst_ip: '185.175.0.5',
        unit_id: 1,
        function_code: 6,
        attack_type: 'length_manipulation',
        explanation:
          'MBAP header Length declared 12 bytes, but reassembled TCP PDU contained only 6 bytes — classic parser-desynchronization evasion attempt from unauthorized host 185.175.0.99.',
        evidence: [
          'MBAP bytes [4..5] = 0x00 0x0C (declared 12B) vs actual wire PDU 6B',
          'Ptacek–Newsham overlapping TCP segment normalized before parsing',
          'Source 185.175.0.99 is NOT in learned master allowlist {185.175.0.2}',
        ],
        recommended_action: '[T0866] Drop malformed frame & apply FULL_HOST_QUARANTINE',
        engine_scores: { rules: 0.95, fsm: 0.72, invariant_monitor: 0.0, transport: 0.99 },
        status: 'open',
        is_mock: true,
      },
      {
        id: `SIM-REP-${Math.floor((now + 1) % 10000)}`,
        timestamp: now + 0.4,
        severity: 'high',
        confidence: 0.94,
        risk_score: 86.5,
        engines_triggered: ['fsm_engine', 'rule_engine'],
        src_ip: '185.175.0.99',
        dst_ip: '185.175.0.5',
        unit_id: 1,
        function_code: 6,
        attack_type: 'replay_attack',
        explanation:
          'Duplicate Transaction ID 0x1092 (4242) injected outside TCP retransmission window targeting Holding Register 35.',
        evidence: [
          'TID 0x1092 previously committed within active replay horizon',
          'TCP sequence number advanced (NOT a benign link retransmission)',
        ],
        recommended_action: '[T0843] Enforce SELECTIVE_WRITE_BLOCK on 185.175.0.99',
        engine_scores: { rules: 0.88, fsm: 0.94, invariant_monitor: 0.0 },
        status: 'open',
        is_mock: true,
      },
    ];
    return { is_mock: true, scenario_id: scenarioId, packets, alerts, telemetry, interlock_demo: null };
  }

  // surgical_containment
  const packets: ModbusPacket[] = [
    {
      timestamp: now,
      src_ip: '185.175.0.2',
      dst_ip: '185.175.0.5',
      src_port: 50120,
      dst_port: 502,
      transaction_id: 9501,
      unit_id: 1,
      function_code: 4,
      is_request: true,
      is_exception: false,
      payload_len: 6,
      start_address: 5,
      quantity: 1,
      is_mock: true,
    },
    {
      timestamp: now + 0.15,
      src_ip: '185.175.0.99',
      dst_ip: '185.175.0.5',
      src_port: 49999,
      dst_port: 502,
      transaction_id: 9601,
      unit_id: 1,
      function_code: 6,
      is_request: true,
      is_exception: false,
      payload_len: 6,
      start_address: 1,
      quantity: 1,
      decoded_values: [1],
      is_mock: true,
    },
    {
      timestamp: now + 0.3,
      src_ip: '185.175.0.99',
      dst_ip: '185.175.0.5',
      src_port: 49999,
      dst_port: 502,
      transaction_id: 9602,
      unit_id: 1,
      function_code: 5,
      is_request: true,
      is_exception: false,
      payload_len: 6,
      start_address: 1,
      quantity: 1,
      decoded_values: [true],
      is_mock: true,
    },
  ];
  const alerts: Alert[] = [
    {
      id: `SIM-SRG-${Math.floor(now % 10000)}`,
      timestamp: now + 0.35,
      severity: 'critical',
      confidence: 0.99,
      risk_score: 97.2,
      engines_triggered: ['rule_engine', 'ot_quarantine_gateway'],
      src_ip: '185.175.0.99',
      dst_ip: '185.175.0.5',
      unit_id: 1,
      function_code: 6,
      attack_type: 'unauthorized_write_burst',
      explanation:
        'Unauthorized FC 5/6 write burst from rogue host 185.175.0.99 to Bus/Transformer IED 185.175.0.5. Surgical gateway enforced SELECTIVE_WRITE_BLOCK: malicious writes dropped while SCADA FC 4 reads remain 100% online.',
      evidence: [
        'Write function codes FC 5 & FC 6 disallowed for untrusted source 185.175.0.99',
        'Safety Interlock REFUSED FULL_HOST_QUARANTINE on protected PLC 185.175.0.5',
        'Applied SELECTIVE_WRITE_BLOCK on 185.175.0.99 — read telemetry preserved',
      ],
      recommended_action: '[T0836] SELECTIVE_WRITE_BLOCK active on 185.175.0.99',
      engine_scores: { rules: 0.99, fsm: 0.65, invariant_monitor: 0.55 },
      status: 'isolated',
      is_mock: true,
    },
  ];
  return {
    is_mock: true,
    scenario_id: scenarioId,
    packets,
    alerts,
    telemetry,
    interlock_demo: {
      protected_target_ip: '185.175.0.5',
      blocked_by_safety_interlock: true,
      refusal_reason:
        'Safety Interlock: 185.175.0.5 is a calibrated protected OT asset (Bus/Transformer IED). FULL_HOST_QUARANTINE refused to prevent self-DoS blackout.',
      rogue_host_ip: '185.175.0.99',
      applied_policy: 'SELECTIVE_WRITE_BLOCK',
    },
  };
}
