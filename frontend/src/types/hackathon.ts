import type { Alert, ModbusPacket } from './contract';

export type ScenarioId =
  | 'adaptive_mimicry'
  | 'cusum_drift'
  | 'tcp_ooo_evasion'
  | 'surgical_containment';

export type QuarantinePolicy = 'FULL_HOST_QUARANTINE' | 'SELECTIVE_WRITE_BLOCK';

export interface ScenarioMeta {
  id: ScenarioId;
  code: string;
  title: string;
  shortTitle: string;
  tagline: string;
  judgePitch: string;
  mitreId: string;
  mitreTactic: string;
  targetIed: string;
  targetRegister: string;
  accentColor: 'cyan' | 'amber' | 'crimson' | 'emerald';
  evadesBaselines: string[];
  caughtBy: string[];
  steps: string[];
}

export interface TelemetryPoint {
  step: number;
  label: string;
  actualValue: number;
  expectedValue: number;
  bandLow: number;
  bandHigh: number;
  cusumPos: number;
  cusumNeg: number;
  cusumThreshold: number;
  isTransient: boolean;
  isViolation: boolean;
}

export interface KbEnrichment {
  mitre_ics_id: string;
  tactic: string;
  technique: string;
  impact_summary: string;
  recommended_policy: string;
  safety_note: string;
  protocol_reference: string;
  remediation_steps?: string[];
  is_protected_source?: boolean;
  is_mock?: boolean;
}

export interface MitigationStatusSnapshot {
  is_mock: boolean;
  isolated_hosts: Record<
    string,
    {
      src_ip: string;
      policy: QuarantinePolicy;
      alert_id?: string | null;
      reason?: string | null;
      timestamp?: number;
    }
  >;
  protected_assets: string[];
  dropped_isolated_packets: number;
  dropped_full_packets: number;
  dropped_write_packets: number;
  safety_interlock_refusals: number;
}

export interface InterlockDemoResult {
  protected_target_ip: string;
  blocked_by_safety_interlock: boolean;
  refusal_reason: string;
  rogue_host_ip: string;
  applied_policy: QuarantinePolicy | null;
}

export interface ScenarioRunResult {
  is_mock: boolean;
  scenario_id: ScenarioId;
  packets: ModbusPacket[];
  alerts: Alert[];
  telemetry: TelemetryPoint[];
  interlock_demo: InterlockDemoResult | null;
}

export interface HexByteSegment {
  id: string;
  label: string;
  shortLabel: string;
  offset: string;
  lengthBytes: number;
  bytes: string[];
  colorClass: string;
  badgeBg: string;
  decodedValue: string;
  explanation: string;
  isAnomalous?: boolean;
}

export interface PipelineLayerInfo {
  id: string;
  stage: string;
  title: string;
  shortTitle: string;
  latencyUsP50: number;
  latencyUsP99: number;
  throughputPps: number;
  summary: string;
  formulaOrRule: string;
  traditionalGap: string;
  ourAdvantage: string;
  catches: string[];
  accentVar: string;
}

export interface BenchmarkLatencyPercentiles {
  min_us: number;
  p50_us: number;
  p90_us: number;
  p95_us: number;
  p99_us: number;
  max_us: number;
}

export interface IsolatedEnginePerf {
  name: string;
  packets_evaluated: number;
  total_time_s: number;
  throughput_pps: number;
  bandwidth_mbps: number;
  latency_percentiles_us: BenchmarkLatencyPercentiles;
}

export interface StealthSweepPoint {
  bias_sigma: number;
  bias_counts: number;
  urbina_delay_cycles: number | null;
  pasad_delay_cycles: number | null;
  our_delay_cycles: number | null;
  our_delay_s: number | null;
}

export interface WhiteBoxRegisterEval {
  device_ip: string;
  device_role: string;
  register: number;
  register_label: string;
  clean_envelope: string;
  legacy_stealth_deviation: number;
  our_stealth_deviation: number;
  attack_surface_reduction_pct: number;
  constraint_type: string;
  max_slew_rate_limit: number;
  min_time_to_impact_s: number;
}

export interface CicNoR1ConfigTotal {
  label: string;
  tp_episodes: number;
  covered_episodes: number;
  overall_recall_pct: number;
}

export interface CicNoR1ClassMetrics {
  tp: number;
  recall_pct: number;
  median_ttd_s: number | null;
}

export interface CicNoR1ClassRow {
  episodes_covered: number;
  rule_v1: CicNoR1ClassMetrics;
  fsm_prod: CicNoR1ClassMetrics;
  combined_payload_timing: CicNoR1ClassMetrics;
  step3_correlated_no_r1: CicNoR1ClassMetrics;
  step3_correlated: CicNoR1ClassMetrics;
}

export interface MitigationAndHmiBenchmark {
  cic_compromised_hmi_no_r1: {
    totals: Record<
      'rule_v1' | 'fsm_prod' | 'combined_payload_timing' | 'step3_correlated_no_r1' | 'step3_correlated',
      CicNoR1ConfigTotal
    >;
    by_class: Record<string, CicNoR1ClassRow>;
    by_entry_point: Record<
      string,
      {
        combined_payload_timing: { tp: number; covered: number; recall_pct: number };
        step3_correlated_no_r1: { tp: number; covered: number; recall_pct: number };
      }
    >;
  };
  surgical_mitigation: {
    protected_assets_discovered: string[];
    spoofed_ied_self_dos_attempts: number;
    spoofed_ied_refused_by_interlock: number;
    anti_self_dos_success_pct: number;
    primary_scada_ip_tested: string;
    oos_packets_evaluated: number;
    benign_reads_total: number;
    benign_reads_allowed: number;
    benign_read_continuity_pct: number;
    rogue_writes_injected: number;
    rogue_writes_blocked: number;
    rogue_write_block_pct: number;
    external_quarantine_probes: number;
    external_quarantine_blocked: number;
    gateway_latency_us: {
      samples: number;
      mean: number;
      p50: number;
      p90: number;
      p99: number;
    };
    l7_proxy_rtt_us: {
      read_samples: number;
      read_p50: number;
      read_p99: number;
      exc_samples: number;
      exc_p50: number;
      exc_p99: number;
    };
  };
}

export interface CusumStealthSummary {
  mean: number;
  std: number;
  drift_allowance_sigma: number;
  calibrated_tau: number;
  max_step_sigma: number;
  oos_clean_samples: number;
  oos_clean_device_hours: number;
  oos_clean_false_alarms: number;
  target_device: string;
  target_channel: string;
  injected_value: number;
  bias_sigma: number;
  first_detection_cycles: number;
  first_detection_delay_s: number;
}

export interface RealIr5Slice {
  source_pcap: string;
  device_ip: string;
  register: string;
  slice_start_index: number;
  max_clean_cusum: number;
  timestamps_s: number[];
  ir5_values: number[];
}

export interface BenchmarkBundle {
  is_mock: boolean;
  canonical: {
    anchors: { passed: number; total: number; all_pass: boolean };
    tshark_identity: { binary: string; version_line: string; verified: boolean };
    section_a_pytest: { passed: number; failed: number; errors: number; pass: boolean };
    section_b_clean_hours: { independent_clean_hours: number; strictly_oos_h: number };
    section_c_stalls: { stalls_total: number; non_monotonic: number; pass: boolean };
    section_d_replay: { clean_raw: number; clean_emitted: number; pass: boolean };
    section_e_fsm: {
      accounting_ok: boolean;
      clean_replay_alerts: number;
      independent_clean_hours: number;
      strictly_oos_hours: number;
      remaining_dedup_count: number;
      total_fa_per_hour_independent_dedup: number;
      pass: boolean;
    };
    section_f_g5: {
      coverage: string;
      files_passed_asserts: number;
      files_total: number;
      responses: number;
      identity_exact: boolean;
      pass: boolean;
    };
    section_g_anomalies: {
      total_flagged: number;
      mbap_length_inconsistent: number;
      byte_count_inconsistent: number;
      fdi_matched_rows: number;
      fdi_total_rows: number;
      pass: boolean;
    };
    section_h_byte_recovery: {
      total_sampled: number;
      total_exact_matches: number;
      strata_count: number;
      pass: boolean;
    };
    section_i_smoke: { synth_runs: number; lemay_captures: number; pass: boolean };
    section_j_lint: { violations_count: number; pass: boolean };
  };
  sota_comparison: {
    target_channel: string;
    clean_evaluation: {
      test_duration_h: number;
      test_samples: number;
      urbina_fa: number;
      urbina_fa_per_h: number;
      pasad_fa: number;
      pasad_fa_per_h: number;
      our_fa: number;
      our_fa_per_h: number;
    };
    switching_transient_evaluation: {
      transient_description: string;
      urbina_transient_fa: number;
      pasad_transient_fa: number;
      our_transient_fa: number;
    };
    stealth_attack_sweep: StealthSweepPoint[];
  };
  ml_models: {
    clean_test_packets: number;
    clean_duration_hours: number;
    false_alarm_rates_per_hour: Record<string, number>;
    measured_streaming_latencies: Record<string, { latency_us: number; throughput_pps: number }>;
  };
  systems_performance: {
    total_packets_ingested: number;
    benchmark_packets: number;
    parser_wire_ingest: {
      throughput_pps: number;
      bandwidth_mbps: number;
      latency_percentiles_us: BenchmarkLatencyPercentiles;
      peak_memory_mb: number;
    };
    isolated_engines: IsolatedEnginePerf[];
    hybrid_pipeline: {
      throughput_pps: number;
      bandwidth_mbps: number;
      latency_percentiles_us: BenchmarkLatencyPercentiles;
      peak_memory_mb: number;
      bytes_per_packet: number;
    };
  };
  white_box_impact: {
    total_packets_mined: number;
    mean_scale_normalized_reduction_pct: number;
    mean_sensor_channel_reduction_pct: number;
    max_channel_reduction_pct: number;
    registers_evaluated: WhiteBoxRegisterEval[];
    empirical_attack_studies: Record<
      string,
      {
        ip: string;
        register_label: string;
        injected_value: number;
        rules_alerts: number;
        rules_status: string;
        fsm_alerts: number;
        fsm_status: string;
        inv_alerts: number;
        inv_status: string;
      }
    >;
  };
  adaptive_mimicry: {
    clean_test_packets_evaluated: number;
    clean_false_alarms: number;
    clean_breakdown: {
      frazao_1h_packets: number;
      frazao_1h_false_alarms: number;
      cic_normal15_packets: number;
      cic_normal15_false_alarms: number;
    };
    scenarios_summary: Array<{
      id: string;
      label: string;
      rulesDetected: boolean;
      fsmDetected: boolean;
      markovDetected: boolean;
      oursDetected: boolean;
      oursAlerts: number;
      alertTypes: string[];
      isDisclosedLimit?: boolean;
    }>;
  };
  mitigation_and_hmi: MitigationAndHmiBenchmark;
  cusum_stealth: CusumStealthSummary;
  real_ir5_slice: RealIr5Slice;
}
