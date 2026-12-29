# Attack Detection Benchmark — Step 3 Scorecard (Unsupervised ML & L2/L3 Telemetry Hardening)

**Generated:** 2026-11-21T19:59:46+00:00  
**Runtime:** `210.8s` across `182` PCAPs (`71` Frazão `captures1_v2` attack, `105` CIC non-excluded attack, `6` clean test; `captures2/` and `captures3/` held-out untouched).

---

## 1. Clean False-Alarm Baseline (Independent Clean Hours)

Union clean test duration = **28.4233h** (strictly OOS = **27.4234h**).

| Detector Configuration | Raw Clean Alerts | Cross-IF Dups Removed | Dedup Clean Alerts | Union FA/h | OOS FA/h | Breakdown |
|---|---:|---:|---:|---:|---:|---|
| Rules Bare (Default) | 0 | 0 | **0** | **0.0000** | 0.0000 | `{}` |
| Rules Frozen v1 | 0 | 0 | **0** | **0.0000** | 0.0000 | `{}` |
| FSM baseline-v1 | 99 | 9 | **90** | **3.1664** | 3.2819 | `{'response_timeout': 57, 'illegal_transition': 4, 'orphan_response': 29}` |
| Combined Baseline (Rules v1 ∪ FSM) | 99 | 9 | **90** | **3.1664** | 3.2819 | `{'response_timeout': 57, 'illegal_transition': 4, 'orphan_response': 29}` |
| Combined Payload+Timing (No R1) | 99 | 9 | **90** | **3.1664** | 3.2819 | `{'response_timeout': 57, 'illegal_transition': 4, 'orphan_response': 29}` |
| Transport Telemetry (L3/L4 Only) | 0 | 0 | **0** | **0.0000** | 0.0000 | `{}` |
| Step 2 Hardened (Rules ∪ FSM ∪ Step 2 Engines) | 281 | 57 | **224** | **7.8809** | 8.1682 | `{'delay_response': 134, 'response_timeout': 57, 'illegal_transition': 4, 'orphan_response': 29}` |
| Step 2 Payload+Timing (Step 2 Hardened, No R1) | 281 | 57 | **224** | **7.8809** | 8.1682 | `{'delay_response': 134, 'response_timeout': 57, 'illegal_transition': 4, 'orphan_response': 29}` |
| Step 2 Correlated (Incident Correlator On) | 12 | 1 | **11** | **0.3870** | 0.4011 | `{'delay_response': 11}` |
| Step 3 Unified (Rules ∪ FSM ∪ Transport ∪ Process ∪ Drift ∪ ML) | 265 | 57 | **208** | **7.3179** | 7.5848 | `{'delay_response': 114, 'response_timeout': 57, 'illegal_transition': 4, 'unclassified_anomaly': 4, 'orphan_response': 29}` |
| Step 3 Payload+Timing (Step 3 Unified, No R1) | 265 | 57 | **208** | **7.3179** | 7.5848 | `{'delay_response': 114, 'response_timeout': 57, 'illegal_transition': 4, 'unclassified_anomaly': 4, 'orphan_response': 29}` |
| Step 3 Correlated (Incident Correlator On) | 10 | 1 | **9** | **0.3166** | 0.3282 | `{'delay_response': 9}` |
| Step 3 Correlated (No R1 — Honest Operating Point) | 10 | 1 | **9** | **0.3166** | 0.3282 | `{'delay_response': 9}` |
| Legacy Naive FSM (fast_v1) | 2,086 | 31 | **2,055** | **72.2998** | 74.9360 | `{'replay_candidate': 1028, 'orphan_response': 971, 'response_timeout': 52, 'illegal_transition': 4}` |

---

## 2. CIC Modbus 2023 Episode Recall & Time-to-Detect (All 9 Canonical Attack Classes)

Ground truth: `1,420,042` CSV rows across `34` files -> `710,134` paired intervals -> **`1,867`** `5.0s`-coalesced episodes (**`1,307`** covered by non-excluded attack PCAPs). Matching tolerance `tau = ±5.0s`, victim/bidirectional keyed.

| Attack Class (CIC) | Covered Eps | Rules Bare | Rules v1 | FSM v1 | Baseline Combined | Step 2 Correlated | Step 3 Unified | Step 3 Correlated | Step 3 Correlated (No R1) | Med TTD (Step 3) | Dominant Triggers |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `baseline_replay` | 199 | 100.0% (199/199) | 100.0% (199/199) | 59.8% (119/199) | 100.0% (199/199) | 100.0% (199/199) | **100.0% (199/199)** | **100.0% (199/199)** | **99.5% (198/199)** | 0.000s | `{'unclassified_anomaly': 441, 'R1': 404, 'replay_candidate': 117, 'R4': 116, 'illegal_transition': 69, 'R2': 3}` |
| `brute_force_write` | 211 | 100.0% (211/211) | 100.0% (211/211) | 99.1% (209/211) | 100.0% (211/211) | 100.0% (211/211) | **100.0% (211/211)** | **100.0% (211/211)** | **100.0% (211/211)** | 0.001s | `{'replay_candidate': 971, 'R4': 955, 'illegal_transition': 878, 'tcp_exhaustion': 820, 'R5': 800, 'R7': 295}` |
| `delay_response` | 50 | 100.0% (50/50) | 100.0% (50/50) | 0.0% (0/50) | 100.0% (50/50) | 100.0% (50/50) | **100.0% (50/50)** | **100.0% (50/50)** | **100.0% (50/50)** | 0.000s | `{'R1': 480, 'unclassified_anomaly': 479, 'delay_response': 50, 'R2': 11}` |
| `false_data_injection` | 54 | 100.0% (54/54) | 100.0% (54/54) | 0.0% (0/54) | 100.0% (54/54) | 100.0% (54/54) | **100.0% (54/54)** | **100.0% (54/54)** | **100.0% (54/54)** | 0.000s | `{'R1': 264, 'unclassified_anomaly': 264, 'R9': 53, 'R2': 3, 'false_data_injection': 1}` |
| `frame_stacking` | 176 | 100.0% (176/176) | 100.0% (176/176) | 99.4% (175/176) | 100.0% (176/176) | 100.0% (176/176) | **100.0% (176/176)** | **100.0% (176/176)** | **99.4% (175/176)** | 0.000s | `{'unclassified_anomaly': 292, 'R1': 288, 'R4': 117, 'illegal_transition': 114, 'replay_candidate': 104, 'false_data_injection': 58}` |
| `length_manipulation` | 177 | 100.0% (177/177) | 100.0% (177/177) | 4.5% (8/177) | 100.0% (177/177) | 100.0% (177/177) | **100.0% (177/177)** | **100.0% (177/177)** | **100.0% (177/177)** | 0.000s | `{'unclassified_anomaly': 459, 'R1': 353, 'R9': 177, 'delay_response': 34, 'replay_candidate': 10, 'R2': 4}` |
| `payload_injection` | 156 | 100.0% (156/156) | 100.0% (156/156) | 71.2% (111/156) | 100.0% (156/156) | 100.0% (156/156) | **100.0% (156/156)** | **100.0% (156/156)** | **100.0% (156/156)** | 0.000s | `{'unclassified_anomaly': 226, 'R1': 225, 'R4': 111, 'illegal_transition': 108, 'replay_candidate': 100, 'R2': 8}` |
| `query_flooding` | 182 | 100.0% (182/182) | 100.0% (182/182) | 100.0% (182/182) | 100.0% (182/182) | 100.0% (182/182) | **100.0% (182/182)** | **100.0% (182/182)** | **100.0% (182/182)** | 0.001s | `{'unclassified_anomaly': 2834, 'R1': 2831, 'response_timeout': 211, 'replay_candidate': 131, 'R4': 119, 'illegal_transition': 116}` |
| `reconnaissance` | 102 | 100.0% (102/102) | 100.0% (102/102) | 100.0% (102/102) | 100.0% (102/102) | 100.0% (102/102) | **100.0% (102/102)** | **100.0% (102/102)** | **100.0% (102/102)** | 0.001s | `{'illegal_transition': 103, 'R4': 102, 'replay_candidate': 90, 'unclassified_anomaly': 3, 'response_timeout': 3}` |
| **OVERALL CIC (9 Classes)** | **1,307** | 100.0% (1307/1307) | 100.0% (1307/1307) | 69.3% (906/1307) | 100.0% (1307/1307) | 100.0% (1307/1307) | **100.0% (1307/1307)** | **100.0% (1307/1307)** | **99.8% (1305/1307)** | — | — |

---

## 3. Frazão `captures1_v2` Scenario Detection Rate (`71` Dev Attack PCAPs)

| Attack Scenario | Files | Rules Bare | Rules v1 | FSM v1 | Baseline Combined | Step 2 Correlated | Step 3 Unified | Step 3 Correlated | Med 1st Alert Offset | Top Triggers |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `mitm` | 11 | 0.0% (0/11) | 0.0% (0/11) | 45.5% (5/11) | 45.5% (5/11) | 45.5% (5/11) | **100.0% (11/11)** | **100.0% (11/11)** | 300.7s | `{'mitm': 738, 'duplicate_tid': 411}` |
| `modbusQuery2Flooding` | 15 | 73.3% (11/15) | 73.3% (11/15) | 100.0% (15/15) | 100.0% (15/15) | 100.0% (15/15) | **100.0% (15/15)** | **100.0% (15/15)** | 299.2s | `{'tcp_exhaustion': 1418, 'response_timeout': 1354, 'R1': 1140, 'replay_candidate': 1122, 'R7': 1091, 'duplicate_tid': 105}` |
| `modbusQueryFlooding` | 15 | 73.3% (11/15) | 73.3% (11/15) | 100.0% (15/15) | 100.0% (15/15) | 100.0% (15/15) | **100.0% (15/15)** | **100.0% (15/15)** | 299.2s | `{'response_timeout': 1185, 'R1': 941, 'R2': 941, 'false_data_injection': 935, 'R7': 889, 'tcp_exhaustion': 881}` |
| `pingFloodDDoS` | 15 | 0.0% (0/15) | 0.0% (0/15) | 53.3% (8/15) | 53.3% (8/15) | 73.3% (11/15) | **100.0% (15/15)** | **100.0% (15/15)** | 301.0s | `{'dos_flooding': 1484, 'duplicate_tid': 366, 'response_timeout': 37}` |
| `tcpSYNFloodDDoS` | 15 | 6.7% (1/15) | 6.7% (1/15) | 46.7% (7/15) | 46.7% (7/15) | 80.0% (12/15) | **80.0% (12/15)** | **80.0% (12/15)** | 300.1s | `{'response_timeout': 3536, 'tcp_exhaustion': 1517, 'duplicate_tid': 349, 'R1': 73, 'replay_candidate': 61, 'R7': 42}` |
| **OVERALL FRAZÃO (`captures1_v2`)** | **71** | 32.4% (23/71) | 32.4% (23/71) | 70.4% (50/71) | 70.4% (50/71) | 81.7% (58/71) | **95.8% (68/71)** | **95.8% (68/71)** | — | — |

---

## 4. Pitfall Impact Ablation (Naive Evaluation vs. Corrected Evaluation)

| Pitfall Audited | Before (Naive / Legacy) | After (Corrected `baseline-v1`) | Quantitative Delta |
|---|---|---|---|
| **1. Split-Write & LI Parser Blindness (`fast_v1` -> `assembler` on Rules)** | CIC `length_manipulation`: `40.1%`, `false_data_injection`: `100.0%`; Frazão `tcpSYNFloodDDoS`: `6.7%` | CIC `length_manipulation`: `100.0%`, `false_data_injection`: `100.0%`; Frazão `tcpSYNFloodDDoS`: `6.7%` | +`59.9` pp len, +`0.0` pp FDI |
| **2. CIC Log Victim-Keying Reversal (`src_ip` -> `dst_ip`)** | `compromised-ied` FDI recall: `100.0%`; overall CIC recall: `32.4%` | `compromised-ied` FDI recall: `100.0%`; overall CIC recall: `100.0%` | +`0.0` pp FDI recall restored |
| **3. Clean FSM Calibration (`fast_v1` wall-clock naive vs. stall/TID-mode)** | `2,086` raw / `2,055` dedup clean alerts (`72.30` FA/h) | `99` raw / `90` dedup clean alerts (`3.17` FA/h) | `1,965` FPs eliminated |
| **4. Testbed Container IP Drift Artifact (`compromised-ied`)** | Operational deployment flagging drifted container `185.175.0.2` as unauthorized master (R1: `444,883` alerts): `100.0%` episode recall | Pure Modbus payload & stateful timing inspection (`combined_payload_timing`, zero R1 mask): `87.5%` episode recall | Transparently separates unauthorized master detection from Modbus protocol anomaly detection |

---

## 5. Step 2 IDS Blind Spot Closure Scorecard

| Blind Spot Audited | Baseline-v1 Gap | Step 2 Hardened Implementation | Empirical Benchmark Delta |
|---|---|---|---|
| **1. L3/L4 Transport Floods (SYN / ICMP / Ping)** | Modbus L7 parsers silently drop non-Modbus packets: `pingFloodDDoS` was 53.3% (8/15), `tcpSYNFloodDDoS` was 46.7% (7/15) | `TransportTelemetryDetector` taps L3/L4 demuxing, tracking SYN/RST bursts & ICMP floods directly at packet ingestion | Correlated recall: `pingFloodDDoS` **73.3% (11/15)**, `tcpSYNFloodDDoS` **80.0% (12/15)** |
| **2. PDU Value Decoding & Process Semantic Monitor** | Modbus payloads treated as opaque bytes; blind to physical register drift and unsafe valve/breaker transitions | Contracts sync with `decoded_values`, `ProcessMonitor` bounds checking, slew-rate limiters, and mutual exclusion invariants | CIC `false_data_injection` recall: **100.0% (54/54)** without crashing parser |
| **3. Sub-Second RTT Drift Detector** | Static FSM timeout threshold blind to response delay injection & sub-second timing manipulation | `RTTDriftDetector` device-pair rolling median & IQR tracking flags latency drift >= 500ms | CIC `delay_response` recall: baseline 100.0% (50/50) -> correlated **100.0% (50/50)** |
| **4. Incident Correlator & Multi-Signal Confirmation** | Isolated FSM singletons generate clean false alarms (90 clean FPs, 3.17 FA/h) | `IncidentCorrelator` passes deterministic signals; gates only soft FSM timing anomalies | Clean alerts reduced to **11 (0.3870 FA/h)**; unified recall: CIC **100.0%**, Frazão **81.7%** |

---

## 6. Step 3 Unsupervised ML & L2/L3 Telemetry Hardening Scorecard

| Component Audited | Step 2 Baseline | Step 3.5 Hardened Implementation | Empirical Benchmark Delta |
|---|---|---|---|
| **1. Static Clean ARP Baseline & MITM Detection** | Frazão `mitm` was 45.5% (5/11) | `TransportTelemetryDetector` seeded strictly from clean baseline `arp_profile` (`clean-6h`, `normal-13,14`); ignores unmonitored ephemeral IP churn | Correlated recall: **100.0% (11/11)** (zero spurious MITM alerts on `pingFloodDDoS`) |
| **2. Discrete Markov Sequence Transition Engine (Honest Operating Point)** | CIC `No-R1` pure payload/timing was 91.0% | `MarkovSequenceModel` (alpha=1e-4) + 10.0s correlation window spanning two 5.1s polling cycles | Correlated (No-R1) recall: **99.8% (1305/1307)** (raw No-R1: 100.0%) |
| **3. Clean Test False-Alarm Stability** | Clean Union FA/h was 0.3870 FA/h | Unsupervised models trained strictly on clean splits; same-packet bursts deduplicated | Clean Union FA/h: **0.3166 FA/h** (Correlated with R1: 0.3166 FA/h; zero ML/ARP FPs) |
