# Head-to-Head Machine Learning Anomaly Detection Benchmark

**Generated:** 2026-11-22T14:13:07+00:00  
**Execution Runtime:** `83.61s`  

## 1. Scientific Objective & Motivation

Standard unsupervised ML detectors (Isolation Forest, One-Class SVM, Autoencoders) trained on industrial feature vectors either suffer severe operational false alarm fatigue at default sensitivity (`0.5%` / `99.5th` pct) or lose attack recall when tightened to zero clean false alarms. Here we measure real out-of-sample false alarm rates on `eth2dump-clean-1h_1.pcap`, true per-packet streaming inference latency via `time.perf_counter_ns()`, and real end-to-end detection across Frazão and CIC Modbus 2023 scenarios.

---

## 2. False Alarm Rate & Measured Streaming Latency Comparison (Clean OOS Telemetry)

| Detection Architecture | Model Type | Feature Representation | Clean False Alarm Rate (FA/h) | Measured Inference Latency |
|---|---|---|---:|---:|
| **Isolation Forest (0.5%)** | Unsupervised Trees | 9-D Temporal/PDU Vector | **99.44 FA/h** | 20134.46 µs (0.0k pkts/s) |
| **Isolation Forest (Zero-FA Cal.)** | Unsupervised Trees | 9-D Temporal/PDU Vector | **0.00 FA/h** | 20134.46 µs (0.0k pkts/s) |
| **One-Class SVM (0.5%)** | Unsupervised Kernel | 9-D Temporal/PDU Vector | **138.96 FA/h** | 385.32 µs (2.6k pkts/s) |
| **One-Class SVM (Zero-FA Cal.)** | Unsupervised Kernel | 9-D Temporal/PDU Vector | **2.55 FA/h** | 385.32 µs (2.6k pkts/s) |
| **Autoencoder (MLP 99.5%)** | Deep Reconstruction | 9-D Temporal/PDU Vector | **149.16 FA/h** | 320.88 µs (3.1k pkts/s) |
| **Autoencoder (MLP Zero-FA Cal.)** | Deep Reconstruction | 9-D Temporal/PDU Vector | **1.27 FA/h** | 320.88 µs (3.1k pkts/s) |
| **Markov Sequence Model** | Discrete Automaton | Request Flow Transitions | **0.00 FA/h** | 11.02 µs (90.8k pkts/s) |
| **Random Forest (Supervised Ref.)** | Supervised Upper Bound | Verified Burst + Clean | **1.27 FA/h** | 9678.83 µs (0.1k pkts/s) |
| **Hybrid Detection Engine (Ours)** | Multi-Signal Fusion | Protocol + FSM + Telemetry + Invariants | **0.0000 FA/h** | **177.97 µs (5.6k pkts/s)** |

> [!NOTE]
> **Latency Measurement Nuances & Cross-Benchmark Consistency:**
> 1. **Scikit-Learn `batch=1` Streaming Overhead:** Scikit-Learn models (`IsolationForest`, `OneClassSVM`, `RandomForestClassifier`) evaluated in single-packet streaming mode (`predict(X[i:i+1])`) incur significant Python-level validation wrapper overhead (~10–20 ms per row for tree ensembles due to repeated numpy array conversions and OpenMP thread dispatch). In batched vectorized inference, Isolation Forest achieves ~16 µs/row (~62.5k pkts/s).
> 2. **Evaluation Telemetry Density (Frazão vs CIC):** The Hybrid Detection Engine latency reported above is measured on Frazão `eth2dump-clean-1h_1.pcap`, which contains dense industrial polling responses carrying **11 decoded registers per packet** (requiring 11 physical envelope verifications, multiple pairwise invariant evaluations, and slew-rate state updates per packet). In contrast, the systems line-rate benchmark in `docs/SYSTEMS_PERFORMANCE.md` evaluates the CIC Modbus 2023 substation corpus (`normal-14.pcap`), where packets carry **1 register per packet**, yielding an end-to-end median latency of 62.70 microseconds at 11,302 pkts/s. Both measurements reflect real deterministic execution.

---

## 3. Attack Detection Breakdown across Scenarios

| Scenario | Dataset Corpus | IsoForest (0.5% / ZFA) | OCSVM (0.5% / ZFA) | Autoencoder (99.5% / ZFA) | Markov | Random Forest | Hybrid Engine (Ours) |
|---|---|---|---|---|---|---|---|
| `modbusQueryFlooding` | Frazao Testbed | DET / MISS | DET / DET | DET / DET | MISSED | DETECTED | **DETECTED (49 conf.)** |
| `modbusQuery2Flooding` | Frazao Testbed | DET / MISS | DET / DET | DET / DET | MISSED | DETECTED | **DETECTED (23 conf.)** |
| `mitm` | Frazao Testbed | DET / MISS | DET / DET | DET / DET | MISSED | DETECTED | **DETECTED (46 conf.)** |
| `cic_compromised_ied` | CIC Modbus 2023 (Compromised IED) | DET / MISS | DET / DET | DET / DET | DETECTED | DETECTED | **DETECTED (528 conf.)** |
| `cic_compromised_scada` | CIC Modbus 2023 (Compromised SCADA) | DET / MISS | DET / DET | DET / DET | DETECTED | DETECTED | **DETECTED (275 conf.)** |