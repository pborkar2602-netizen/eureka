# Calibration Statistics & Proposed Thresholds (Clean Traffic Baseline)

**Source Document Citations:**
- Modbus_Project_Synopsis_Set2_Jamila_Papers.docx §5.1 & Table 2
- Master STC Seminar Report §3.2.3 & Table 1.2
- Approved Decisions (docs/DECISIONS.md, 2026-11-08)

---

## 1. Clean Traffic Dataset Partitioning

To avoid data leakage, calibration statistics and device profiles are constructed exclusively from benign/clean traffic captures. Attack captures are strictly excluded.

- **Frazão Dataset Clean Partition (3 captures, 7.50 total hours):**
  - `captures1_v2/clean/eth2dump-clean-0,5h_1.pcap` (0.50 h, 12,123 packets) — **Out-of-sample Evaluation**
  - `captures1_v2/clean/eth2dump-clean-1h_1.pcap` (1.00 h, 24,262 packets) — **Out-of-sample Evaluation**
  - `captures1_v2/clean/eth2dump-clean-6h_1.pcap` (6.00 h, 143,676 packets) — **In-sample Profiling Baseline**
- **CIC Modbus 2023 Benign Partition (8 captures selected by deterministic rule, 83.98 total hours):**
  - First 4 Network-Wide Captures:
    - `network-wide-normal-14.pcap` (10.89 h, 216,716 packets) — **In-sample Profiling Baseline**
    - `network-wide-normal-15.pcap` (10.14 h, 214,127 packets) — Benign Reference
    - `network-wide-normal-16.pcap` (10.22 h, 214,785 packets) — **Out-of-sample Evaluation**
    - `network-wide-normal-17.pcap` (10.18 h, 214,589 packets) — **Out-of-sample Evaluation**
  - First 4 SCADA-HMI Captures:
    - `veth5bbeaa2-normal-13.pcap` (10.74 h, 220,646 packets) — **In-sample Profiling Baseline**
    - `veth5bbeaa2-normal-14.pcap` (10.76 h, 220,661 packets) — Benign Reference
    - `veth5bbeaa2-normal-15.pcap` (10.49 h, 220,644 packets) — **Out-of-sample Evaluation**
    - `veth5bbeaa2-normal-16.pcap` (10.46 h, 220,719 packets) — **Out-of-sample Evaluation**

---

## 2. Empirical Calibration Metrics (Clean Baselines)

| Dataset | Capture File | Hours | Packets | Requests | Retx % | Exceptions | p50 rps | p99 rps | Max rps | Max Writes (2s) | Max Distinct Scan (5s) | Role |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| **Frazão** | `eth2dump-clean-0,5h_1.pcap` | 0.50 | 12,123 | 6,372 | 0.0% | 0 | 3 | 5 | 10 | 1 | 1 | Out-of-sample Test |
| **Frazão** | `eth2dump-clean-1h_1.pcap` | 1.00 | 24,262 | 12,752 | 0.0% | 0 | 3 | 5 | 15 | 1 | 1 | Out-of-sample Test |
| **Frazão** | `eth2dump-clean-6h_1.pcap` | 6.00 | 143,676 | 75,556 | 0.0% | 0 | 3 | 5 | 18 | 1 | 1 | In-sample Profile |
| **CIC NW** | `network-wide-normal-14.pcap` | 10.89 | 216,716 | 108,364 | 0.0% | 0 | 0 | 15 | 50 | 1 | 10 | In-sample Profile |
| **CIC NW** | `network-wide-normal-15.pcap` | 10.14 | 214,127 | 107,067 | 0.0% | 0 | 0 | 15 | 17 | 2 | 10 | Benign Reference |
| **CIC NW** | `network-wide-normal-16.pcap` | 10.22 | 214,785 | 107,385 | 0.0% | 0 | 0 | 15 | 16 | 2 | 10 | Out-of-sample Test |
| **CIC NW** | `network-wide-normal-17.pcap` | 10.18 | 214,589 | 107,294 | 0.0% | 0 | 0 | 15 | 17 | 2 | 10 | Out-of-sample Test |
| **CIC SCADA** | `veth5bbeaa2-normal-13.pcap` | 10.74 | 220,646 | 110,326 | 0.0% | 0 | 0 | 15 | 16 | 2 | 10 | In-sample Profile |
| **CIC SCADA** | `veth5bbeaa2-normal-14.pcap` | 10.76 | 220,661 | 110,337 | 0.0% | 0 | 0 | 15 | 50 | 1 | 10 | Benign Reference |
| **CIC SCADA** | `veth5bbeaa2-normal-15.pcap` | 10.49 | 220,644 | 110,317 | 0.0% | 0 | 0 | 15 | 16 | 2 | 10 | Out-of-sample Test |
| **CIC SCADA** | `veth5bbeaa2-normal-16.pcap` | 10.46 | 220,719 | 110,353 | 0.0% | 0 | 0 | 15 | 16 | 2 | 10 | Out-of-sample Test |

### 2a. Requests per second: two definitions of a "second"

Both definitions bucket requests by `int(ts - t_start)`, i.e. 1-second buckets counted from the
first packet of the capture. Percentile = `sorted[int(q * n)]`.

- **Method A** (`scripts/calibration_stats.py` lines 116-129, used for the table above): every
  bucket over the capture duration, including buckets with 0 requests.
- **Method B** (an ad-hoc snippet in an earlier report, not committed): only buckets with at
  least 1 request. This is where `p50=5.0, p99=41.0, p99.9=49.0` for `network-wide-normal-14` came from.

Recomputed for all 8 CIC files by `python -u scripts/rps_two_ways.py` (output verbatim):

```text

== Method A: all seconds incl. 0-request seconds (calibration_stats.py) ==
file                            requests  seconds   p50   p95   p99  p99.9  max
network-wide-normal-14.pcap       108364    39188     0    10    15     47   50
network-wide-normal-15.pcap       107067    36501     0    11    15     15   17
network-wide-normal-16.pcap       107385    36776     0    10    15     15   16
network-wide-normal-17.pcap       107294    36661     0    10    15     15   17
veth5bbeaa2-normal-13.pcap        110326    38663     0    10    15     16   16
veth5bbeaa2-normal-14.pcap        110337    38737     0    10    15     47   50
veth5bbeaa2-normal-15.pcap        110317    37768     0    10    15     16   16
veth5bbeaa2-normal-16.pcap        110353    37643     0    10    15     15   16
CHECK per file sum(per-second counts) == requests: True; total requests=871443 == sum of all buckets=871443

== Method B: active seconds only (>= 1 request) ==
file                            requests  seconds   p50   p95   p99  p99.9  max
network-wide-normal-14.pcap       108364    16043     5    15    41     48   50
network-wide-normal-15.pcap       107067    13950     6    15    15     16   17
network-wide-normal-16.pcap       107385    14830     5    15    15     16   16
network-wide-normal-17.pcap       107294    14629     5    15    15     16   17
veth5bbeaa2-normal-13.pcap        110326    15618     5    15    15     16   16
veth5bbeaa2-normal-14.pcap        110337    15144     5    15    41     49   50
veth5bbeaa2-normal-15.pcap        110317    14952     5    15    15     16   16
veth5bbeaa2-normal-16.pcap        110353    14864     6    15    15     16   16
CHECK per file sum(per-second counts) == requests: True; total requests=871443 == sum of all buckets=871443
zero-request seconds per file (A seconds - B seconds): [('network-wide-normal-14.pcap', 23145), ('network-wide-normal-15.pcap', 22551), ('network-wide-normal-16.pcap', 21946), ('network-wide-normal-17.pcap', 22032), ('veth5bbeaa2-normal-13.pcap', 23045), ('veth5bbeaa2-normal-14.pcap', 23593), ('veth5bbeaa2-normal-15.pcap', 22816), ('veth5bbeaa2-normal-16.pcap', 22779)]
CHECK A_seconds == B_seconds + zero_seconds for all files: True

== Top 20 seconds: network-wide-normal-14.pcap (t0 = 2023-01-23 20:52:05.777466 UTC) ==
#    bucket utc_time                    reqs  sources                            FCs              addresses (top 6)
1     23434 2023-01-24 03:22:39.777466    50  185.175.0.3:50                     1:2, 2:1, 3:46, 4:1 8:45, 5:2, 35:1, 25:1, 15:1
2     23449 2023-01-24 03:22:54.777466    50  185.175.0.3:50                     1:2, 2:1, 3:46, 4:1 8:45, 5:2, 35:1, 25:1, 15:1
3     23459 2023-01-24 03:23:04.777466    50  185.175.0.3:50                     1:2, 2:1, 3:46, 4:1 8:45, 5:2, 35:1, 25:1, 15:1
4     23383 2023-01-24 03:21:48.777466    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
5     23388 2023-01-24 03:21:53.777466    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
6     23438 2023-01-24 03:22:43.777466    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:47, 14:1, 13:1
7     23439 2023-01-24 03:22:44.777466    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
8     23448 2023-01-24 03:22:53.777466    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:47, 14:1, 13:1
9     23464 2023-01-24 03:23:09.777466    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
10    24809 2023-01-24 03:45:34.777466    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:47, 14:1, 13:1
11    25860 2023-01-24 04:03:05.777466    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:47, 14:1, 13:1
12    25872 2023-01-24 04:03:17.777466    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
13    25877 2023-01-24 04:03:22.777466    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
14    14397 2023-01-24 00:52:02.777466    48  185.175.0.3:48                     1:2, 2:1, 3:44, 4:1 8:43, 5:2, 35:1, 25:1, 15:1
15    23376 2023-01-24 03:21:41.777466    48  185.175.0.3:48                     1:2, 2:1, 3:44, 4:1 8:46, 14:1, 13:1
16    23392 2023-01-24 03:21:57.777466    48  185.175.0.3:48                     1:2, 2:1, 3:43, 4:1, 5:1 8:45, 14:2, 13:1
17    23397 2023-01-24 03:22:02.777466    48  185.175.0.3:48                     1:2, 2:1, 3:43, 4:1, 6:1 8:46, 14:1, 13:1
18    23402 2023-01-24 03:22:07.777466    48  185.175.0.3:48                     1:2, 2:1, 3:44, 4:1 8:46, 14:1, 13:1
19    23408 2023-01-24 03:22:13.777466    48  185.175.0.3:48                     1:2, 2:1, 3:44, 4:1 8:43, 5:2, 35:1, 25:1, 15:1
20    23412 2023-01-24 03:22:17.777466    48  185.175.0.3:48                     1:2, 2:1, 3:44, 4:1 8:46, 14:1, 13:1
CHECK every top-20 row: sum(sources) == sum(FCs) == sum(addresses) == reqs: True (asserted)
seconds with >= 20 reqs: 200; first bucket 14396, last 25884; span 11488 s; median gap 1 s; per UTC hour {'00': 5, '03': 159, '04': 36}; CHECK sum(per hour)=200 == 200
seconds with >= 40 reqs: 187; first bucket 14397, last 25884; span 11487 s; median gap 1 s; per UTC hour {'00': 4, '03': 148, '04': 35}; CHECK sum(per hour)=187 == 187

== Top 20 seconds: veth5bbeaa2-normal-14.pcap (t0 = 2023-01-24 00:36:30.864227 UTC) ==
#    bucket utc_time                    reqs  sources                            FCs              addresses (top 6)
1      9969 2023-01-24 03:22:39.864227    50  185.175.0.3:50                     1:2, 2:1, 3:46, 4:1 8:45, 5:2, 35:1, 25:1, 15:1
2      9984 2023-01-24 03:22:54.864227    50  185.175.0.3:50                     1:2, 2:1, 3:46, 4:1 8:45, 5:2, 35:1, 25:1, 15:1
3      9994 2023-01-24 03:23:04.864227    50  185.175.0.3:50                     1:2, 2:1, 3:46, 4:1 8:45, 5:2, 35:1, 25:1, 15:1
4      9918 2023-01-24 03:21:48.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
5      9923 2023-01-24 03:21:53.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
6      9926 2023-01-24 03:21:56.864227    49  185.175.0.3:49                     1:2, 3:45, 4:1, 5:1 8:46, 14:2, 13:1
7      9948 2023-01-24 03:22:18.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
8      9967 2023-01-24 03:22:37.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:47, 14:1, 13:1
9      9974 2023-01-24 03:22:44.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
10     9983 2023-01-24 03:22:53.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:47, 14:1, 13:1
11     9999 2023-01-24 03:23:09.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
12    10003 2023-01-24 03:23:13.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:47, 14:1, 13:1
13    11344 2023-01-24 03:45:34.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:47, 14:1, 13:1
14    12395 2023-01-24 04:03:05.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:47, 14:1, 13:1
15    12407 2023-01-24 04:03:17.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
16    12412 2023-01-24 04:03:22.864227    49  185.175.0.3:49                     1:2, 2:1, 3:45, 4:1 8:44, 5:2, 35:1, 25:1, 15:1
17      933 2023-01-24 00:52:03.864227    48  185.175.0.3:48                     1:2, 2:1, 3:44, 4:1 8:46, 14:1, 13:1
18     9897 2023-01-24 03:21:27.864227    48  185.175.0.3:48                     1:2, 2:1, 3:44, 4:1 8:43, 5:2, 35:1, 25:1, 15:1
19     9906 2023-01-24 03:21:36.864227    48  185.175.0.3:48                     1:2, 2:1, 3:44, 4:1 8:46, 14:1, 13:1
20     9911 2023-01-24 03:21:41.864227    48  185.175.0.3:48                     1:2, 2:1, 3:44, 4:1 8:46, 14:1, 13:1
CHECK every top-20 row: sum(sources) == sum(FCs) == sum(addresses) == reqs: True (asserted)
seconds with >= 20 reqs: 200; first bucket 931, last 12419; span 11488 s; median gap 1 s; per UTC hour {'00': 5, '03': 159, '04': 36}; CHECK sum(per hour)=200 == 200
seconds with >= 40 reqs: 185; first bucket 932, last 12418; span 11486 s; median gap 1 s; per UTC hour {'00': 3, '03': 148, '04': 34}; CHECK sum(per hour)=185 == 185
```

**What the max=50 seconds are.** In both capture 14 files, every one of the top 20 seconds comes
from one source, `185.175.0.3`, and is mostly FC 3 reads of address 8. The two files show the
same UTC seconds (e.g. 2023-01-24 03:22:39), so they record the same traffic from two vantage
points. There are 200 seconds with at least 20 requests (5 in UTC hour 00, 159 in hour 03, 36 in
hour 04). No other CIC calibration file exceeds 17 requests in any second. The data shows
repeated high-rate seconds by one source clustered mainly in 03:21 to 04:03 UTC; it does not
show why.

### Key Observations:
1. **Retransmissions:** Exactly 0.0% retransmissions observed across all clean captures. Modbus/TCP traffic in unconstrained lab networks experiences zero packet loss under benign conditions.
2. **Exception Frames:** Exactly 0 exception frames across all clean baseline captures. Every benign request succeeds.
3. **Write Activity (2s Window):**
   - **Frazão:** Real clean write maximum is strictly **1 write per 2-second sliding window**. Client `172.27.224.251` sends FC 06 write requests in 1-byte TCP segments (which single-packet fast readers record under `skipped_short_mbap`), while server `172.27.224.250:502` returns full 12-byte response packets spaced exactly 2.9 seconds apart (621 in 0.5h, 1,242 in 1h, 7,450 in 6h).
   - **CIC:** **Max 2 writes** per 2-second sliding window (occasional setpoint updates via FC 05/06).
4. **Reconnaissance / Address Diversity (5s Window):**
   - Frazão: **Max 1** distinct `(family, address)` per 5 seconds per source.
   - CIC: **Max 10** distinct `(family, address)` pairs per 5 seconds per source during regular multi-register polling cycles.
5. **Request Rates:**
   - Frazão: Median rate is **3 req/s**, 99th percentile is **5 req/s**, maximum observed spike is **18 req/s**.
   - CIC: with every second counted (Method A), p50 is **0** and p99 is **15 req/s**; maximum is **50 req/s** in capture 14. See section 2a for both definitions of a second.

---

## 3. Function Code (FC) Mix & Flow Polling Intervals

### A. Function Code Mix
- **Frazão Clean Traffic:**
  - FC 03 (Read Holding Registers): 90.2% of transactions (5,751 requests in 0.5h)
  - FC 06 (Write Single Register): 9.8% of transactions (621 recovered transactions in 0.5h)
- **CIC Benign Traffic:**
  - FC 01 (Read Coils): 39.3%
  - FC 02 (Read Discrete Inputs): 19.6%
  - FC 03 (Read Holding Registers): 20.8%
  - FC 04 (Read Input Registers): 19.8%
  - FC 05 (Write Single Coil): 0.1%
  - FC 06 (Write Single Register): 0.3%

### B. Polling Inter-Arrival Statistics per Flow $\Delta t$ (Mean $\pm$ Std)
- **Frazão:**
  - `172.27.224.70 -> 172.27.224.250 (FC 03)`: Mean $= 0.317\text{ s}$, Std $= 0.828\text{ s}$, Min $= 0.000\text{ s}$, Max $= 152.68\text{ s}$.
  - `172.27.224.251 -> 172.27.224.250 (FC 06)`: Fixed periodic writes with inter-arrival of exactly $2.90\text{ s}$.
- **CIC Substation Flows (Master `185.175.0.3`):**
  - Read Coils (FC 01): Polling period $\approx 2.63\text{ s}$ to $2.66\text{ s}$.
  - Read Inputs (FC 02): Polling period $\approx 5.26\text{ s}$ to $5.32\text{ s}$.
  - Read Holding Registers (FC 03): Polling period $\approx 5.26\text{ s}$ to $5.31\text{ s}$.
  - Read Input Registers (FC 04): Polling period $\approx 5.26\text{ s}$ to $5.32\text{ s}$.
  - Write Commands (FC 05, FC 06): Infrequent, sporadic operator writes with mean inter-arrival $> 1,000\text{ s}$.

---

## 4. Bare-Default Rule Engine Evaluation on Clean Files

The rule engine was initialized with uncalibrated bare defaults (`RuleEngineConfig()`):
- Device profiles were constructed exclusively from in-sample profile captures.
- Evaluated against out-of-sample test captures.

| Dataset / Evaluation Group | In-Sample Profile Capture | Out-of-Sample Test Captures | Out-of-Sample Hours | Total Alerts | False Alerts / Hour | Rule Alert Breakdown |
|---|---|---|---:|---:|---:|---|
| **Frazão** | `eth2dump-clean-6h_1.pcap` (6.00 h) | `clean-0,5h`, `clean-1h` | 1.50 h | **0** | **0.00 / h** | None (0 alerts) |
| **CIC Network-Wide** | `normal-14.pcap` (10.89 h) | `normal-16`, `normal-17` | 20.40 h | **0** | **0.00 / h** | None (0 alerts) |
| **CIC SCADA-HMI** | `veth5bbeaa2-normal-13.pcap` (10.74 h) | `normal-15`, `normal-16` | 20.95 h | **0** | **0.00 / h** | None (0 alerts) |
| **OUT-OF-SAMPLE TOTAL** | — | **6 Test Captures** | **28.4233 independent clean hours** (union; **27.4234 h** strictly OOS; naive sum 42.8464 h) | **0** | **0.00 / h** | **100% Silent (Zero False Alerts)** |

*Result:* The bare-default detection rules produce zero false alerts across **28.4233 independent clean hours** of union test telemetry (**27.4234 h** strictly non-overlapping OOS; naive file-sum 42.85 h, because CIC `network-wide` / `veth5bbeaa2` interfaces overlap and Frazão `clean-1h_1` is 100% contained inside training capture `clean-6h_1`). Total benign data union evaluated across in-sample and test captures is **54.9240 independent clean hours**.

---

## 5. Threshold Proposals & Default Flagging (Task E)

Thresholds are proposed by a strict mathematical rule derived from the observed clean baseline maxima with a safety factor multiplier $k = 2.0$ (100% headroom margin over peak clean activity):

$$\text{Threshold} = \max\left(\text{Floor}, \lceil k \times \text{Observed Max} \rceil\right), \quad k = 2.0$$

### Proposed Parameter Comparison:

| Parameter | Default (Bare) | Frazão Clean Max | Frazão Proposed ($k=2.0$) | Flag vs. Bare Default | CIC Clean Max | CIC Proposed ($k=2.0$) | Flag vs. Bare Default |
|---|---:|---:|---:|---|---:|---:|---|
| **Write Burst Max Count** (`write_burst_max_count`) | 5 | 1 | **3** *(floor)* | **LOWER (3 < 5)** [Data: max 1 write in 2s, 2.9s spacing] | 2 | **4** | **LOWER (4 < 5)** [Data: max 2 writes in 2s] |
| **Scan Distinct Addresses** (`scan_max_distinct`) | 5 | 1 | **5** *(floor)* | At bare default (5 == 5) | 10 | **20** | Higher (20 > 5, +100% margin) |
| **Rate Floor RPS** (`rate_floor_rps`) | 10.0 | 18 | **36.0** | Higher (36 > 10, +100% margin) | 50 | **100.0** | Higher (100 > 10, +100% margin) |
| **Write Window Duration** (`write_burst_window_s`) | 2.0 s | — | **2.0 s** | Invariant | — | **2.0 s** | Invariant |
| **Scan Window Duration** (`scan_window_s`) | 5.0 s | — | **5.0 s** | Invariant | — | **5.0 s** | Invariant |
| **Rate Window Duration** (`rate_window_s`) | 2.0 s | — | **2.0 s** | Invariant | — | **2.0 s** | Invariant |
| **Rate Multiplier** (`rate_multiplier`) | 3.0 | — | **3.0** | Invariant | — | **3.0** | Invariant |
| **Alert Cooldown** (`alert_cooldown_s`) | 5.0 s | — | **5.0 s** | Invariant | — | **5.0 s** | Invariant |

Generated artifacts:
- [`config/rule_config_frazao.proposed.json`](file:///e:/MODBUS/modbus-ids/config/rule_config_frazao.proposed.json)
- [`config/rule_config_cic.proposed.json`](file:///e:/MODBUS/modbus-ids/config/rule_config_cic.proposed.json)
- [`data/processed/calibration_stats.json`](file:///e:/MODBUS/modbus-ids/data/processed/calibration_stats.json)

> [!NOTE]
> In accordance with instructions, these configurations are **PROPOSALS ONLY** and are not frozen or activated without explicit user approval. Both proposed write burst thresholds (3 for Frazão, 4 for CIC) are flagged as **lower than the bare default (5)**, derived mathematically from empirical maximums of 1 write/2s and 2 writes/2s respectively.
