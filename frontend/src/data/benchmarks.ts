import type { BenchmarkBundle, PipelineLayerInfo } from '@/types/hackathon';

/**
 * Verified empirical snapshot derived directly from `e:\MODBUS\modbus-ids\results\*.json`.
 * Used immediately on load and as offline fallback; refreshed live from GET /api/benchmarks
 * whenever the FastAPI backend is reachable.
 */
export const VERIFIED_BENCHMARKS: BenchmarkBundle = {
  is_mock: false,
  canonical: {
    anchors: { passed: 24, total: 24, all_pass: true },
    tshark_identity: {
      binary: 'E:\\Wireshark\\tshark.exe',
      version_line: 'TShark (Wireshark) 4.6.9 (v4.6.9-0-g2d548b197c75).',
      verified: true,
    },
    section_a_pytest: { passed: 136, failed: 0, errors: 0, pass: true },
    section_b_clean_hours: { independent_clean_hours: 28.4233, strictly_oos_h: 27.4234 },
    section_c_stalls: { stalls_total: 88, non_monotonic: 0, pass: true },
    section_d_replay: { clean_raw: 0, clean_emitted: 0, pass: true },
    section_e_fsm: {
      accounting_ok: true,
      clean_replay_alerts: 0,
      independent_clean_hours: 28.4233,
      strictly_oos_hours: 27.4234,
      remaining_dedup_count: 90,
      total_fa_per_hour_independent_dedup: 3.1664,
      pass: true,
    },
    section_f_g5: {
      coverage: '310/310 (140 Frazao + 170 CIC)',
      files_passed_asserts: 310,
      files_total: 310,
      responses: 1655272,
      identity_exact: true,
      pass: true,
    },
    section_g_anomalies: {
      total_flagged: 1657,
      mbap_length_inconsistent: 1551,
      byte_count_inconsistent: 106,
      fdi_matched_rows: 53,
      fdi_total_rows: 54,
      pass: true,
    },
    section_h_byte_recovery: {
      total_sampled: 50,
      total_exact_matches: 50,
      strata_count: 3,
      pass: true,
    },
    section_i_smoke: { synth_runs: 12, lemay_captures: 3, pass: true },
    section_j_lint: { violations_count: 0, pass: true },
  },
  sota_comparison: {
    target_channel: '185.175.0.5 IR 5',
    clean_evaluation: {
      test_duration_h: 10.14,
      test_samples: 6864,
      urbina_fa: 4,
      urbina_fa_per_h: 0.3945,
      pasad_fa: 0,
      pasad_fa_per_h: 0.0,
      our_fa: 0,
      our_fa_per_h: 0.0,
    },
    switching_transient_evaluation: {
      transient_description: '3-cycle load step within regime envelope (delta_z = -18.4 sigma)',
      urbina_transient_fa: 3,
      pasad_transient_fa: 0,
      our_transient_fa: 0,
    },
    stealth_attack_sweep: [
      { bias_sigma: 1.75, bias_counts: 124.1, urbina_delay_cycles: 61, pasad_delay_cycles: null, our_delay_cycles: 61, our_delay_s: 274.5 },
      { bias_sigma: 2.0, bias_counts: 141.8, urbina_delay_cycles: 31, pasad_delay_cycles: null, our_delay_cycles: 31, our_delay_s: 139.5 },
      { bias_sigma: 2.5, bias_counts: 177.3, urbina_delay_cycles: 15, pasad_delay_cycles: null, our_delay_cycles: 15, our_delay_s: 67.5 },
      { bias_sigma: 3.0, bias_counts: 212.7, urbina_delay_cycles: 10, pasad_delay_cycles: null, our_delay_cycles: 10, our_delay_s: 45.0 },
      { bias_sigma: 3.5, bias_counts: 248.2, urbina_delay_cycles: 8, pasad_delay_cycles: null, our_delay_cycles: 8, our_delay_s: 36.0 },
      { bias_sigma: 4.0, bias_counts: 283.6, urbina_delay_cycles: 6, pasad_delay_cycles: null, our_delay_cycles: 7, our_delay_s: 31.5 },
    ],
  },
  ml_models: {
    clean_test_packets: 20000,
    clean_duration_hours: 0.7844,
    false_alarm_rates_per_hour: {
      'Isolation Forest (0.5%)': 99.44,
      'One-Class SVM (0.5%)': 138.96,
      'Autoencoder (MLP 99.5%)': 149.16,
      'One-Class SVM (Zero-FA)': 2.55,
      'Autoencoder (MLP Zero-FA)': 1.27,
      'Random Forest (Supervised)': 1.27,
      'Markov Sequence Model': 0.0,
      'Hybrid Engine (Ours)': 0.0,
    },
    measured_streaming_latencies: {
      'Isolation Forest (0.5%)': { latency_us: 20134.46, throughput_pps: 49.7 },
      'One-Class SVM (0.5%)': { latency_us: 385.32, throughput_pps: 2595.2 },
      'Autoencoder (MLP 99.5%)': { latency_us: 320.88, throughput_pps: 3116.5 },
      'Markov Sequence Model': { latency_us: 11.02, throughput_pps: 90762.8 },
      'Random Forest (Supervised)': { latency_us: 9678.83, throughput_pps: 103.3 },
      'Hybrid Engine (Ours)': { latency_us: 177.97, throughput_pps: 5618.8 },
    },
  },
  systems_performance: {
    total_packets_ingested: 25000,
    benchmark_packets: 20000,
    parser_wire_ingest: {
      throughput_pps: 14816.3,
      bandwidth_mbps: 9.48,
      latency_percentiles_us: { min_us: 25.4, p50_us: 54.6, p90_us: 94.3, p95_us: 104.8, p99_us: 171.1, max_us: 51548.8 },
      peak_memory_mb: 18.11,
    },
    isolated_engines: [
      {
        name: 'Layer 1: Modbus Rule Engine',
        packets_evaluated: 20000,
        total_time_s: 0.096,
        throughput_pps: 208320.3,
        bandwidth_mbps: 133.33,
        latency_percentiles_us: { min_us: 0.6, p50_us: 5.1, p90_us: 10.1, p95_us: 10.8, p99_us: 15.8, max_us: 150.4 },
      },
      {
        name: 'Layer 2: Modbus FSM Engine',
        packets_evaluated: 20000,
        total_time_s: 0.234,
        throughput_pps: 85472.1,
        bandwidth_mbps: 54.7,
        latency_percentiles_us: { min_us: 5.1, p50_us: 9.1, p90_us: 16.8, p95_us: 21.5, p99_us: 45.1, max_us: 1169.8 },
      },
      {
        name: 'Layer 3: Physical Invariant Monitor',
        packets_evaluated: 20000,
        total_time_s: 0.2851,
        throughput_pps: 70156.2,
        bandwidth_mbps: 44.9,
        latency_percentiles_us: { min_us: 2.0, p50_us: 4.8, p90_us: 55.3, p95_us: 59.5, p99_us: 93.7, max_us: 718.5 },
      },
      {
        name: 'Layer 4: Transport Telemetry Detector',
        packets_evaluated: 20000,
        total_time_s: 0.1364,
        throughput_pps: 146606.6,
        bandwidth_mbps: 93.83,
        latency_percentiles_us: { min_us: 4.9, p50_us: 6.1, p90_us: 7.5, p95_us: 10.2, p99_us: 12.4, max_us: 646.9 },
      },
      {
        name: 'Layer 5: CUSUM Drift Monitor',
        packets_evaluated: 20000,
        total_time_s: 0.2975,
        throughput_pps: 67227.4,
        bandwidth_mbps: 43.03,
        latency_percentiles_us: { min_us: 0.3, p50_us: 2.2, p90_us: 39.6, p95_us: 44.2, p99_us: 67.1, max_us: 3848.8 },
      },
      {
        name: 'Layer 6: Unsupervised ML Engine',
        packets_evaluated: 20000,
        total_time_s: 0.1883,
        throughput_pps: 106206.4,
        bandwidth_mbps: 67.97,
        latency_percentiles_us: { min_us: 4.0, p50_us: 9.0, p90_us: 11.1, p95_us: 11.7, p99_us: 14.3, max_us: 852.8 },
      },
    ],
    hybrid_pipeline: {
      throughput_pps: 11301.5,
      bandwidth_mbps: 7.23,
      latency_percentiles_us: { min_us: 22.3, p50_us: 62.7, p90_us: 167.9, p95_us: 234.1, p99_us: 407.6, max_us: 45177.1 },
      peak_memory_mb: 0.99,
      bytes_per_packet: 208.53,
    },
  },
  white_box_impact: {
    total_packets_mined: 216716,
    mean_scale_normalized_reduction_pct: 41.71,
    mean_sensor_channel_reduction_pct: 83.42,
    max_channel_reduction_pct: 83.64,
    registers_evaluated: [
      {
        device_ip: '185.175.0.4',
        device_role: 'Feeder Switchgear IED',
        register: 8,
        register_label: 'Holding Reg 8 (FC 3)',
        clean_envelope: '[1.0, 16.0]',
        legacy_stealth_deviation: 15.0,
        our_stealth_deviation: 15.0,
        attack_surface_reduction_pct: 0.0,
        constraint_type: 'univariate_envelope',
        max_slew_rate_limit: 2.0,
        min_time_to_impact_s: 7.5,
      },
      {
        device_ip: '185.175.0.4',
        device_role: 'Feeder Switchgear IED',
        register: 30008,
        register_label: 'Input Reg 8 (FC 4)',
        clean_envelope: '[0.0, 13019.0]',
        legacy_stealth_deviation: 13019.0,
        our_stealth_deviation: 2164.0,
        attack_surface_reduction_pct: 83.38,
        constraint_type: 'causal_actuator_sensor',
        max_slew_rate_limit: 3191.74,
        min_time_to_impact_s: 0.678,
      },
      {
        device_ip: '185.175.0.5',
        device_role: 'Bus / Transformer IED',
        register: 35,
        register_label: 'Holding Reg 35 (FC 3)',
        clean_envelope: '[2.0, 16.0]',
        legacy_stealth_deviation: 14.0,
        our_stealth_deviation: 14.0,
        attack_surface_reduction_pct: 0.0,
        constraint_type: 'univariate_envelope',
        max_slew_rate_limit: 2.0,
        min_time_to_impact_s: 7.0,
      },
      {
        device_ip: '185.175.0.5',
        device_role: 'Bus / Transformer IED',
        register: 30005,
        register_label: 'Input Reg 5 (FC 4)',
        clean_envelope: '[0.0, 13060.0]',
        legacy_stealth_deviation: 13060.0,
        our_stealth_deviation: 2137.0,
        attack_surface_reduction_pct: 83.64,
        constraint_type: 'causal_actuator_sensor',
        max_slew_rate_limit: 3205.63,
        min_time_to_impact_s: 0.6666,
      },
      {
        device_ip: '185.175.0.8',
        device_role: 'Generation Protection IED',
        register: 8,
        register_label: 'Holding Reg 8 (FC 3)',
        clean_envelope: '[1.0, 16.0]',
        legacy_stealth_deviation: 15.0,
        our_stealth_deviation: 15.0,
        attack_surface_reduction_pct: 0.0,
        constraint_type: 'univariate_envelope',
        max_slew_rate_limit: 2.0,
        min_time_to_impact_s: 7.5,
      },
      {
        device_ip: '185.175.0.8',
        device_role: 'Generation Protection IED',
        register: 30008,
        register_label: 'Input Reg 8 (FC 4)',
        clean_envelope: '[0.0, 12896.0]',
        legacy_stealth_deviation: 12896.0,
        our_stealth_deviation: 2161.0,
        attack_surface_reduction_pct: 83.24,
        constraint_type: 'causal_actuator_sensor',
        max_slew_rate_limit: 3163.95,
        min_time_to_impact_s: 0.683,
      },
    ],
    empirical_attack_studies: {
      bus_transformer_ied: {
        ip: '185.175.0.5',
        register_label: 'Input Reg 5 (FC 4)',
        injected_value: 4500.0,
        rules_alerts: 0,
        rules_status: 'BLIND (EVADED)',
        fsm_alerts: 0,
        fsm_status: 'BLIND (EVADED)',
        inv_alerts: 1,
        inv_status: 'DETECTED (CONFIRMED)',
      },
      generation_protection_ied: {
        ip: '185.175.0.8',
        register_label: 'Input Reg 8 (FC 4)',
        injected_value: 5000.0,
        rules_alerts: 0,
        rules_status: 'BLIND (EVADED)',
        fsm_alerts: 0,
        fsm_status: 'BLIND (EVADED)',
        inv_alerts: 1,
        inv_status: 'DETECTED (CONFIRMED)',
      },
      feeder_switchgear_ied: {
        ip: '185.175.0.4',
        register_label: 'Input Reg 8 (FC 4)',
        injected_value: 0.0,
        rules_alerts: 0,
        rules_status: 'BLIND (EVADED)',
        fsm_alerts: 0,
        fsm_status: 'BLIND (EVADED)',
        inv_alerts: 1,
        inv_status: 'DETECTED (CONFIRMED)',
      },
    },
  },
  adaptive_mimicry: {
    clean_test_packets_evaluated: 97072,
    clean_false_alarms: 0,
    clean_breakdown: {
      frazao_1h_packets: 25504,
      frazao_1h_false_alarms: 0,
      cic_normal15_packets: 71568,
      cic_normal15_false_alarms: 0,
    },
    scenarios_summary: [
      { id: 'mimicry_cross_register_contradiction', label: 'Cross-Register Contradiction', rulesDetected: false, fsmDetected: false, markovDetected: false, oursDetected: true, oursAlerts: 15, alertTypes: ['pair'] },
      { id: 'mimicry_actuator_sensor_desync', label: 'Actuator-Sensor Desync', rulesDetected: false, fsmDetected: false, markovDetected: false, oursDetected: true, oursAlerts: 10, alertTypes: ['act', 'cusum'] },
      { id: 'mimicry_dynamic_inertia_evasion', label: 'Dynamic Inertia / Slew Evasion', rulesDetected: false, fsmDetected: false, markovDetected: false, oursDetected: true, oursAlerts: 13, alertTypes: ['cusum', 'slew'] },
      { id: 'mimicry_low_and_slow_drift', label: 'Low-and-Slow Bias Drift', rulesDetected: false, fsmDetected: false, markovDetected: false, oursDetected: true, oursAlerts: 2, alertTypes: ['cusum'] },
      { id: 'mimicry_slow_ramp', label: 'Gradual Slow Ramp', rulesDetected: false, fsmDetected: false, markovDetected: false, oursDetected: true, oursAlerts: 1, alertTypes: ['cusum'] },
      { id: 'mimicry_toggle_freeze_bypass', label: 'Toggle-Freeze Bypass', rulesDetected: false, fsmDetected: false, markovDetected: false, oursDetected: true, oursAlerts: 2, alertTypes: ['cusum'] },
      { id: 'mimicry_transient_window_exploit', label: 'Transient Window Exploit', rulesDetected: false, fsmDetected: true, markovDetected: true, oursDetected: true, oursAlerts: 3, alertTypes: ['act'] },
      { id: 'mimicry_pulsed_duty_cycle_detected', label: 'Pulsed Duty-Cycle (Above k)', rulesDetected: false, fsmDetected: false, markovDetected: false, oursDetected: true, oursAlerts: 1, alertTypes: ['cusum'] },
      { id: 'mimicry_pulsed_duty_cycle_evaded', label: 'Pulsed Duty-Cycle (Below k)*', rulesDetected: false, fsmDetected: false, markovDetected: false, oursDetected: false, oursAlerts: 0, alertTypes: [], isDisclosedLimit: true },
      { id: 'mimicry_full_device_co_spoofing', label: 'Full-Device Co-Spoofing*', rulesDetected: false, fsmDetected: false, markovDetected: false, oursDetected: false, oursAlerts: 0, alertTypes: [], isDisclosedLimit: true },
    ],
  },
  mitigation_and_hmi: {
    cic_compromised_hmi_no_r1: {
      totals: {
        rule_v1: { label: 'Rules v1 (With R1)', tp_episodes: 1307, covered_episodes: 1307, overall_recall_pct: 100.0 },
        fsm_prod: { label: 'FSM Only', tp_episodes: 906, covered_episodes: 1307, overall_recall_pct: 69.32 },
        combined_payload_timing: { label: 'Stateless Rules+FSM (No-R1)', tp_episodes: 1143, covered_episodes: 1307, overall_recall_pct: 87.45 },
        step3_correlated_no_r1: { label: 'Full Correlated (No-R1)', tp_episodes: 1305, covered_episodes: 1307, overall_recall_pct: 99.85 },
        step3_correlated: { label: 'Full Correlated (With R1)', tp_episodes: 1307, covered_episodes: 1307, overall_recall_pct: 100.0 },
      },
      by_class: {
        baseline_replay: {
          episodes_covered: 199,
          rule_v1: { tp: 199, recall_pct: 100.0, median_ttd_s: 0.0 },
          fsm_prod: { tp: 119, recall_pct: 59.8, median_ttd_s: 0.0 },
          combined_payload_timing: { tp: 122, recall_pct: 61.31, median_ttd_s: 0.0 },
          step3_correlated_no_r1: { tp: 198, recall_pct: 99.5, median_ttd_s: 0.0 },
          step3_correlated: { tp: 199, recall_pct: 100.0, median_ttd_s: 0.0 },
        },
        brute_force_write: {
          episodes_covered: 211,
          rule_v1: { tp: 211, recall_pct: 100.0, median_ttd_s: 0.0006 },
          fsm_prod: { tp: 209, recall_pct: 99.05, median_ttd_s: 0.0005 },
          combined_payload_timing: { tp: 211, recall_pct: 100.0, median_ttd_s: 0.0005 },
          step3_correlated_no_r1: { tp: 211, recall_pct: 100.0, median_ttd_s: 0.0005 },
          step3_correlated: { tp: 211, recall_pct: 100.0, median_ttd_s: 0.0005 },
        },
        delay_response: {
          episodes_covered: 50,
          rule_v1: { tp: 50, recall_pct: 100.0, median_ttd_s: 0.0 },
          fsm_prod: { tp: 0, recall_pct: 0.0, median_ttd_s: null },
          combined_payload_timing: { tp: 4, recall_pct: 8.0, median_ttd_s: 0.0 },
          step3_correlated_no_r1: { tp: 50, recall_pct: 100.0, median_ttd_s: 0.0 },
          step3_correlated: { tp: 50, recall_pct: 100.0, median_ttd_s: 0.0 },
        },
        false_data_injection: {
          episodes_covered: 54,
          rule_v1: { tp: 54, recall_pct: 100.0, median_ttd_s: 0.0 },
          fsm_prod: { tp: 0, recall_pct: 0.0, median_ttd_s: null },
          combined_payload_timing: { tp: 53, recall_pct: 98.15, median_ttd_s: 0.001 },
          step3_correlated_no_r1: { tp: 54, recall_pct: 100.0, median_ttd_s: 0.0 },
          step3_correlated: { tp: 54, recall_pct: 100.0, median_ttd_s: 0.0 },
        },
        frame_stacking: {
          episodes_covered: 176,
          rule_v1: { tp: 176, recall_pct: 100.0, median_ttd_s: 0.0004 },
          fsm_prod: { tp: 175, recall_pct: 99.43, median_ttd_s: 0.0006 },
          combined_payload_timing: { tp: 175, recall_pct: 99.43, median_ttd_s: 0.0006 },
          step3_correlated_no_r1: { tp: 175, recall_pct: 99.43, median_ttd_s: 0.0003 },
          step3_correlated: { tp: 176, recall_pct: 100.0, median_ttd_s: 0.0003 },
        },
        length_manipulation: {
          episodes_covered: 177,
          rule_v1: { tp: 177, recall_pct: 100.0, median_ttd_s: 0.0003 },
          fsm_prod: { tp: 8, recall_pct: 4.52, median_ttd_s: 0.0 },
          combined_payload_timing: { tp: 177, recall_pct: 100.0, median_ttd_s: 0.0007 },
          step3_correlated_no_r1: { tp: 177, recall_pct: 100.0, median_ttd_s: 0.0002 },
          step3_correlated: { tp: 177, recall_pct: 100.0, median_ttd_s: 0.0002 },
        },
        payload_injection: {
          episodes_covered: 156,
          rule_v1: { tp: 156, recall_pct: 100.0, median_ttd_s: 0.0004 },
          fsm_prod: { tp: 111, recall_pct: 71.15, median_ttd_s: 0.0006 },
          combined_payload_timing: { tp: 117, recall_pct: 75.0, median_ttd_s: 0.0006 },
          step3_correlated_no_r1: { tp: 156, recall_pct: 100.0, median_ttd_s: 0.0004 },
          step3_correlated: { tp: 156, recall_pct: 100.0, median_ttd_s: 0.0004 },
        },
        query_flooding: {
          episodes_covered: 182,
          rule_v1: { tp: 182, recall_pct: 100.0, median_ttd_s: 0.001 },
          fsm_prod: { tp: 182, recall_pct: 100.0, median_ttd_s: 0.0013 },
          combined_payload_timing: { tp: 182, recall_pct: 100.0, median_ttd_s: 0.0013 },
          step3_correlated_no_r1: { tp: 182, recall_pct: 100.0, median_ttd_s: 0.0007 },
          step3_correlated: { tp: 182, recall_pct: 100.0, median_ttd_s: 0.0007 },
        },
        reconnaissance: {
          episodes_covered: 102,
          rule_v1: { tp: 102, recall_pct: 100.0, median_ttd_s: 0.0005 },
          fsm_prod: { tp: 102, recall_pct: 100.0, median_ttd_s: 0.0005 },
          combined_payload_timing: { tp: 102, recall_pct: 100.0, median_ttd_s: 0.0005 },
          step3_correlated_no_r1: { tp: 102, recall_pct: 100.0, median_ttd_s: 0.0005 },
          step3_correlated: { tp: 102, recall_pct: 100.0, median_ttd_s: 0.0005 },
        },
      },
      by_entry_point: {
        'compromised-ied': {
          combined_payload_timing: { tp: 261, covered: 423, recall_pct: 61.7 },
          step3_correlated_no_r1: { tp: 423, covered: 423, recall_pct: 100.0 },
        },
        'compromised-scada': {
          combined_payload_timing: { tp: 876, covered: 876, recall_pct: 100.0 },
          step3_correlated_no_r1: { tp: 876, covered: 876, recall_pct: 100.0 },
        },
        external: {
          combined_payload_timing: { tp: 6, covered: 8, recall_pct: 75.0 },
          step3_correlated_no_r1: { tp: 6, covered: 8, recall_pct: 75.0 },
        },
      },
    },
    surgical_mitigation: {
      protected_assets_discovered: ['185.175.0.4', '185.175.0.5', '185.175.0.8'],
      spoofed_ied_self_dos_attempts: 3,
      spoofed_ied_refused_by_interlock: 3,
      anti_self_dos_success_pct: 100.0,
      primary_scada_ip_tested: '185.175.0.3',
      oos_packets_evaluated: 25000,
      benign_reads_total: 24958,
      benign_reads_allowed: 24958,
      benign_read_continuity_pct: 100.0,
      rogue_writes_injected: 500,
      rogue_writes_blocked: 500,
      rogue_write_block_pct: 100.0,
      external_quarantine_probes: 8,
      external_quarantine_blocked: 8,
      gateway_latency_us: { samples: 24500, mean: 0.818, p50: 0.8, p90: 1.1, p99: 1.9 },
      l7_proxy_rtt_us: { read_samples: 500, read_p50: 344.4, read_p99: 1134.5, exc_samples: 100, exc_p50: 171.2, exc_p99: 519.4 },
    },
  },
  cusum_stealth: {
    mean: 11506.44,
    std: 70.91,
    drift_allowance_sigma: 1.5,
    calibrated_tau: 15.0,
    max_step_sigma: 4.0,
    oos_clean_samples: 20549,
    oos_clean_device_hours: 30.42,
    oos_clean_false_alarms: 0,
    target_device: '185.175.0.5',
    target_channel: 'Input Reg 5 (FC 4) | DI 5 == False',
    injected_value: 11258.3,
    bias_sigma: 3.5,
    first_detection_cycles: 10,
    first_detection_delay_s: 45.02,
  },
  real_ir5_slice: {
    source_pcap: 'network-wide-normal-15.pcap',
    device_ip: '185.175.0.5',
    register: 'Input Reg 5 (FC 4, DI 5 == False)',
    slice_start_index: 1259,
    max_clean_cusum: 2.5,
    timestamps_s: [
      0.0, 5.091, 10.18, 15.271, 20.362, 25.455, 30.546, 35.637, 40.728, 45.82,
      50.911, 56.003, 61.092, 66.183, 71.275, 76.365, 81.457, 86.548, 91.639, 96.73,
      101.821, 106.912, 112.001, 117.093, 122.185, 127.273, 132.365, 137.453, 142.544, 147.636,
      152.728, 157.82, 162.912, 168.0, 173.089,
    ],
    ir5_values: [
      11499, 11499, 11499, 11499, 11499, 11499, 11499, 11499, 11499, 11499,
      11499, 11499, 11499, 11499, 11499, 11499, 11499, 11499, 11499, 11499,
      11499, 11499, 11499, 11499, 11499, 11499, 11499, 11499, 11499, 11499,
      11499, 11499, 11499, 11499, 10425,
    ],
  },
};

export const PIPELINE_LAYERS: PipelineLayerInfo[] = [
  {
    id: 'tcp-reassembler',
    stage: 'STAGE 01',
    title: 'Bounded TCP Byte Stream & MBAP Wire Ingest',
    shortTitle: 'TCP + MBAP',
    latencyUsP50: 54.6,
    latencyUsP99: 171.1,
    throughputPps: 14816.3,
    summary:
      '260B bounded per-flow TCP stream assembler with out-of-order segment queuing, Ptacek–Newsham overlap conflict telemetry, and early MBAP length & byte-count verification.',
    formulaOrRule: 'seq_overlap(S_i, S_j) => flag conflict; assert mbap_len == expected(fc, byte_count)',
    traditionalGap:
      'Stateless packet-by-packet IDS split fragmented FC 5/6 writes across segments and trust declared MBAP Length fields, allowing parser desynchronization.',
    ourAdvantage:
      '310/310 PCAPs exact-accounted (1,655,272 responses), 1,551 MBAP + 106 byte-count anomalies flagged, and 50/50 stratified byte recovery vs TShark 4.6.9.',
    catches: ['Fragmented PDU splits', 'Overlapping TCP evasion', 'MBAP length desync'],
    accentVar: '#E89624',
  },
  {
    id: 'rules-engine',
    stage: 'STAGE 02',
    title: 'L1: Deterministic Protocol Rules (R1–R9)',
    shortTitle: 'Rules R1–R9',
    latencyUsP50: 5.1,
    latencyUsP99: 15.8,
    throughputPps: 208320.3,
    summary:
      'Enforces learned per-device allowlists for masters (R1), write auth (R2), function codes (R3), register bounds (R4), write bursts (R5), scans (R6), rate floods (R7), protected ranges (R8), and MBAP framing (R9).',
    formulaOrRule: 'allow(src_ip ∈ M_d, fc ∈ FC_d, addr ∈ [a_min, a_max], rate ≤ λ_max) ∧ R9_len_ok',
    traditionalGap:
      'Static hand-written Suricata signatures require manual maintenance per PLC and miss unauthorized writes using valid function codes.',
    ourAdvantage:
      'Zero-config profiling directly from clean captures with 5.1 µs p50 latency (208,320 pkts/s single-core).',
    catches: ['Device spoofing (R1)', 'Unauthorized writes (R2/R5/R8)', 'Recon & floods (R6/R7)'],
    accentVar: '#ECEBE6',
  },
  {
    id: 'fsm-engine',
    stage: 'STAGE 03',
    title: 'L2: Stall-Aware FSM & TID Replay Tracker',
    shortTitle: 'FSM & Replay',
    latencyUsP50: 9.1,
    latencyUsP99: 45.1,
    throughputPps: 85472.1,
    summary:
      'Tracks request–response state transitions with PLC stall awareness (88 real stalls, 0 non-monotonic errors) and duplicate Transaction ID replay detection.',
    formulaOrRule: 'TID_seen(src, dst, uid, tid) ∧ ¬retrans ⇒ ReplayAlert',
    traditionalGap:
      'Legacy FSMs fire false alarms whenever legitimate PLCs stall under load or misclassify TCP retransmissions as attacks.',
    ourAdvantage:
      '0 false alarms on clean replay verification while isolating forged/replayed Transaction IDs and restoring 99.5% No-R1 replay recall.',
    catches: ['TID replay attacks', 'Unsolicited responses', 'Session hijacking'],
    accentVar: '#E89624',
  },
  {
    id: 'transport-telemetry',
    stage: 'STAGE 04',
    title: 'L3: Transport & L3/L4 Telemetry Detector',
    shortTitle: 'L3/L4 & RTT',
    latencyUsP50: 6.1,
    latencyUsP99: 12.4,
    throughputPps: 146606.6,
    summary:
      'Monitors TCP SYN/RST exhaustion, ICMP floods, gratuitous ARP MAC-IP rebinding, and +500 ms rolling IQR RTT drift indicative of transparent MITM proxies.',
    formulaOrRule: 'RTT_t − med(RTT) ≥ 500 ms  ∨  SYN/ACK ratio > θ  ∨  ARP_mac_change',
    traditionalGap:
      'Application-layer Modbus rules are completely blind (0.0% recall) to ping floods, TCP SYN floods, and silent MITM delay injection.',
    ourAdvantage:
      '66/66 (100%) held-out DDoS recall vs 33.3% Rules alone, and restores delay_response No-R1 recall from 8.0% to 100.0%.',
    catches: ['TCP SYN / ICMP floods', 'MITM ARP rebinding', 'Delay response (+500 ms)'],
    accentVar: '#9CA0A8',
  },
  {
    id: 'physical-invariants',
    stage: 'STAGE 05',
    title: 'L4–L5: Cross-Register Invariants & Huber-CUSUM',
    shortTitle: 'Physics + CUSUM',
    latencyUsP50: 4.8,
    latencyUsP99: 93.7,
    throughputPps: 70156.2,
    summary:
      'Mines causal laws coupling discrete actuators and analog sensors (DI[5]=0 ⇒ IR[5] ∈ [9,948, 12,085]), paired with Huber-Winsorized CUSUM (|z| ≤ 4.0σ, b=1.5σ, τ=15.0) at 2.2 µs p50.',
    formulaOrRule: 'S_k = max(0, S_{k-1} ± clip(z_k, −4, +4) − 1.5) ≥ 15.0  ∧  y_t ∉ [y_min, y_max]',
    traditionalGap:
      'Black-box ML triggers 99–149 FA/h; PASAD misses all 1.75σ–4.0σ biases; unclipped Urbina CUSUM suffers 3 FA on −18.4σ switching transients.',
    ourAdvantage:
      '8/10 red-team mimicry caught, 0.0000 FA/h across 97,072 OOS clean packets & 30.42 device-hours, and −83.42% coupled-channel stealth cut.',
    catches: ['Semantic mimicry', 'Actuator-sensor desync', 'Low-and-slow bias drift'],
    accentVar: '#EF4444',
  },
  {
    id: 'surgical-containment',
    stage: 'STAGE 06',
    title: 'L6: OT Surgical Write Gate & Safety Interlock',
    shortTitle: 'Surgical Gate',
    latencyUsP50: 0.8,
    latencyUsP99: 1.9,
    throughputPps: 1222493.9,
    summary:
      'O(1) inline Modbus gateway enforcing SELECTIVE_WRITE_BLOCK (drops FC 5/6/15/16, ACKs L7 Exception 0x01 to avoid TCP head-of-line blocking) while refusing FULL_HOST_QUARANTINE on protected PLCs.',
    formulaOrRule: 'if ip ∈ ProtectedAssets ⇒ REFUSE; else drop FC ∈ {5,6,15,16} & pass FC ∈ {1..4}',
    traditionalGap:
      'Traditional IT IPS drops the entire host IP, blinding SCADA operators or triggering cascading substation trips (self-DoS).',
    ourAdvantage:
      '0.8 µs p50 (1.9 µs p99) inline decision: 500/500 rogue writes blocked, 24,958/24,958 (100%) benign reads preserved, 3/3 Anti-Self-DoS refusals.',
    catches: ['Prevents self-DoS', 'Blocks rogue FC 5/6/15/16', 'Preserves 100% SCADA reads'],
    accentVar: '#22C55E',
  },
];

/**
 * Hydrates a partial backend /api/benchmarks response over the verified static snapshot
 * so every chart stays intact even if an individual artifact field differs.
 */
export function mergeBenchmarkBundle(apiData: Record<string, unknown> | null): BenchmarkBundle {
  if (!apiData) return VERIFIED_BENCHMARKS;
  const canonical = (apiData.canonical as BenchmarkBundle['canonical']) ?? VERIFIED_BENCHMARKS.canonical;
  const sota = (apiData.sota_comparison as BenchmarkBundle['sota_comparison']) ?? VERIFIED_BENCHMARKS.sota_comparison;
  const mlRaw = apiData.ml_models as Partial<BenchmarkBundle['ml_models']> | null;
  const sys = (apiData.systems_performance as BenchmarkBundle['systems_performance']) ?? VERIFIED_BENCHMARKS.systems_performance;
  const wb = (apiData.white_box_impact as BenchmarkBundle['white_box_impact']) ?? VERIFIED_BENCHMARKS.white_box_impact;

  const mhRaw = apiData.mitigation_and_hmi as Partial<BenchmarkBundle['mitigation_and_hmi']> | null;
  const csRaw = apiData.cusum_stealth as Partial<BenchmarkBundle['cusum_stealth']> | null;
  const rsRaw = apiData.real_ir5_slice as Partial<BenchmarkBundle['real_ir5_slice']> | null;

  return {
    is_mock: Boolean(apiData.is_mock ?? false),
    canonical,
    sota_comparison: sota,
    ml_models: mlRaw?.false_alarm_rates_per_hour
      ? {
          clean_test_packets: mlRaw.clean_test_packets ?? VERIFIED_BENCHMARKS.ml_models.clean_test_packets,
          clean_duration_hours: mlRaw.clean_duration_hours ?? VERIFIED_BENCHMARKS.ml_models.clean_duration_hours,
          false_alarm_rates_per_hour: mlRaw.false_alarm_rates_per_hour,
          measured_streaming_latencies:
            mlRaw.measured_streaming_latencies ?? VERIFIED_BENCHMARKS.ml_models.measured_streaming_latencies,
        }
      : VERIFIED_BENCHMARKS.ml_models,
    systems_performance: sys,
    white_box_impact: wb,
    adaptive_mimicry: VERIFIED_BENCHMARKS.adaptive_mimicry,
    mitigation_and_hmi: mhRaw?.cic_compromised_hmi_no_r1
      ? {
          cic_compromised_hmi_no_r1: mhRaw.cic_compromised_hmi_no_r1,
          surgical_mitigation:
            (mhRaw as unknown as { surgical_mitigation_and_kb?: BenchmarkBundle['mitigation_and_hmi']['surgical_mitigation'] })
              .surgical_mitigation_and_kb ??
            mhRaw.surgical_mitigation ??
            VERIFIED_BENCHMARKS.mitigation_and_hmi.surgical_mitigation,
        }
      : VERIFIED_BENCHMARKS.mitigation_and_hmi,
    cusum_stealth: csRaw?.calibrated_tau
      ? { ...VERIFIED_BENCHMARKS.cusum_stealth, ...csRaw }
      : VERIFIED_BENCHMARKS.cusum_stealth,
    real_ir5_slice: rsRaw?.ir5_values?.length
      ? { ...VERIFIED_BENCHMARKS.real_ir5_slice, ...rsRaw }
      : VERIFIED_BENCHMARKS.real_ir5_slice,
  };
}
