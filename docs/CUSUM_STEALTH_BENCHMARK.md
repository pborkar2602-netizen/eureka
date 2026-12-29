# Stateful CUSUM Low-and-Slow Stealth Drift Benchmark

**Generated:** 2026-11-23T13:14:06+00:00  
**Out-of-Sample Clean Trace:** `network-wide-normal-15.pcap` (`20,549` readings across 3 IEDs, `10.14h` network-hours, `30.42` device-hours)  

## 1. Fourth Adaptive Mimicry Class: Sub-Threshold Stealth Bias

An adversary targeting `185.175.0.5` (`Input Reg 5`, `DI 5 == False`) injects a persistent `-3.50 sigma` bias (`11258.3`), remaining strictly inside the regime-conditioned measurement envelope `[9948.0, 12085.0]`, univariate bounds, and slew-rate limit.

| Detection Architecture | Alerts on Stealth Bias | Verdict | OOS Clean FA/h (10.14h) |
|---|---:|---|---:|
| **Rules Engine v1** | 0 | BLIND (EVADED) | -- |
| **FSM Engine** | 0 | BLIND (EVADED) | -- |
| **Markov Sequence Model** | 0 | BLIND (EVADED) | -- |
| **Stateless Physical Invariants** | 0 | BLIND (EVADED) | -- |
| **Stateful CUSUM Monitor (Ours)** | **9** | **DETECTED (10 cycles / 45.02s)** | **0.0000** |

## 2. Hyperparameter Sensitivity Sweep (`b` vs Safety Factor `eta`)

| Drift Allowance `b` (sigma) | Safety Factor `eta` | Calibrated `tau` | OOS Clean FA | OOS FA/h | Stealth Detected | Detection Delay |
|---:|---:|---:|---:|---:|---|---:|
| 1.00 | 1.25 | 42.79 | 4 | 0.3945 | YES | 19 cyc (95.0s) |
| 1.00 | 1.35 | 46.21 | 3 | 0.2959 | YES | 20 cyc (100.0s) |
| 1.00 | 1.50 | 51.34 | 3 | 0.2959 | YES | 22 cyc (110.0s) |
| 1.00 | 2.00 | 68.46 | 2 | 0.1973 | YES | 29 cyc (145.0s) |
| 1.50 | 1.25 | 15.00 | 0 | 0.0000 | YES | 10 cyc (50.0s) |
| 1.50 | 1.35 | 15.00 | 0 | 0.0000 | YES | 10 cyc (50.0s) |
| 1.50 | 1.50 | 15.00 | 0 | 0.0000 | YES | 10 cyc (50.0s) |
| 1.50 | 2.00 | 20.00 | 0 | 0.0000 | YES | 12 cyc (60.0s) |
| 1.75 | 1.25 | 15.00 | 0 | 0.0000 | YES | 11 cyc (55.0s) |
| 1.75 | 1.35 | 15.00 | 0 | 0.0000 | YES | 11 cyc (55.0s) |
| 1.75 | 1.50 | 15.00 | 0 | 0.0000 | YES | 11 cyc (55.0s) |
| 1.75 | 2.00 | 18.00 | 0 | 0.0000 | YES | 12 cyc (60.0s) |
| 2.00 | 1.25 | 15.00 | 0 | 0.0000 | YES | 12 cyc (60.0s) |
| 2.00 | 1.35 | 15.00 | 0 | 0.0000 | YES | 12 cyc (60.0s) |
| 2.00 | 1.50 | 15.00 | 0 | 0.0000 | YES | 12 cyc (60.0s) |
| 2.00 | 2.00 | 16.00 | 0 | 0.0000 | YES | 13 cyc (65.0s) |
| 2.50 | 1.25 | 15.00 | 0 | 0.0000 | YES | 17 cyc (85.0s) |
| 2.50 | 1.35 | 15.00 | 0 | 0.0000 | YES | 17 cyc (85.0s) |
| 2.50 | 1.50 | 15.00 | 0 | 0.0000 | YES | 17 cyc (85.0s) |
| 2.50 | 2.00 | 15.00 | 0 | 0.0000 | YES | 17 cyc (85.0s) |

## 3. Continuous Bias Magnitude Sweep vs. Detection Probability & Delay

Evaluates the transition across the zero-drift deadband boundary `b = 1.50 sigma` under empirical ADC noise over 30 Monte Carlo trials per bias level:

| Injected Bias `delta` | Physical Bias (Counts) | Expected Drift Regime | Detection Probability `P_det` | Mean Delay (Cycles) | Mean Delay (s) | Asymptotic Model `tau/(delta-b)` |
|---:|---:|---|---:|---:|---:|---:|
| 0.50 sigma | 35.5 | zero/negative (deadband) | 0.00 | Infinite / Horizon Exceeded | -- | -- |
| 1.00 sigma | 70.9 | zero/negative (deadband) | 0.00 | Infinite / Horizon Exceeded | -- | -- |
| 1.50 sigma | 106.4 | zero/negative (deadband) | 0.53 | 52.1 | 260.5 | -- |
| 1.75 sigma | 124.1 | positive (deterministic alarm) | 0.73 | 42.8 | 214.0 | 62.0 cyc |
| 2.00 sigma | 141.8 | positive (deterministic alarm) | 0.83 | 32.3 | 161.5 | 32.0 cyc |
| 2.50 sigma | 177.3 | positive (deterministic alarm) | 0.93 | 21.8 | 109.0 | 17.0 cyc |
| 3.00 sigma | 212.7 | positive (deterministic alarm) | 1.00 | 14.1 | 70.5 | 12.0 cyc |
| 3.50 sigma | 248.2 | positive (deterministic alarm) | 1.00 | 10.1 | 50.5 | 9.5 cyc |
| 4.00 sigma | 283.6 | positive (deterministic alarm) | 1.00 | 8.7 | 43.5 | 8.0 cyc |
| 5.00 sigma | 354.6 | positive (deterministic alarm) | 1.00 | 7.6 | 38.0 | 6.3 cyc |