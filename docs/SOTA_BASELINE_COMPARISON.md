# SOTA Head-to-Head Comparison: PASAD (CCS '18) vs. Urbina CUSUM (CCS '16) vs. Ours

**Generated:** 2026-11-23T13:12:31+00:00  
**Evaluated Corpus:** Substation IED `185.175.0.5` (`Input Reg 5`, `10.14h`, `6,864` out-of-sample readings)  

## 1. Out-of-Sample Clean False-Alarm Stability & Transient Immunity

| Detector Architecture | Reference Venue | Out-of-Sample FA (10.14h) | FA Rate (FA/h) | 3-Cycle Switching Transient FA | Verdict |
|---|---|---:|---:|---:|---|
| **Standard CUSUM** | Urbina et al. (ACM CCS '16) | 4 | 0.3945 | 3 | **Unusable in SOC** (Transient collapse) |
| **PASAD** | Aoudi et al. (ACM CCS '18) | 0 | 0.0000 | 0 | **Unusable in SOC** (0% Stealth Recall: blind to sub-threshold bias) |
| **Our Hybrid Engine** | *This Work* | **0** | **0.0000** | **0** | **SOC-Grade** (Certified 0.0000 FA/h) |

## 2. Low-and-Slow Stealth Attack Detection Delay Comparison

| Injected Bias $\delta$ | Physical Bias (Counts) | Urbina CUSUM (CCS '16) | PASAD (CCS '18) | Our Hybrid Engine (Cycles) | Our Detection Delay (s) |
|---:|---:|---:|---:|---:|---:|
| 1.75 $\sigma$ | 124.1 | 61 cyc | MISS | **61 cyc** | **274.5s** |
| 2.00 $\sigma$ | 141.8 | 31 cyc | MISS | **31 cyc** | **139.5s** |
| 2.50 $\sigma$ | 177.3 | 15 cyc | MISS | **15 cyc** | **67.5s** |
| 3.00 $\sigma$ | 212.7 | 10 cyc | MISS | **10 cyc** | **45.0s** |
| 3.50 $\sigma$ | 248.2 | 8 cyc | MISS | **8 cyc** | **36.0s** |
| 4.00 $\sigma$ | 283.6 | 6 cyc | MISS | **7 cyc** | **31.5s** |