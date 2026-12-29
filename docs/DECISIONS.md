# Project Architecture & Engineering Decisions Log

This document records architectural, algorithmic, and engineering decisions made during project development, along with their justifications and statuses.

---

## 2026-11-08: Struct-Based Fast Reader as Production Parser (DECIDED)

- **Status:** **DECIDED** (by user)
- **Decision:** The zero-copy struct-based classic libpcap parser (`backend.parser.fast_reader`) replaces Scapy as the production PCAP reader for all ingestion, profiling, detection, and dataset benchmarking pipelines.
- **Reference Path:** Scapy is retained strictly as the reference path (`--reader scapy`) and for synthetic testbed traffic generation.
- **Justification:**
  - Benchmark measurements demonstrate a **52.03x speedup** over Scapy (102,315.6 pkts/s vs 1,966.3 pkts/s on the 2.78 MB clean capture).
  - High-throughput processing verified at **165,529.7 pkts/s** on the largest 186 MB Frazão capture (1.52M packets parsed in 9.17 s) and **236,941.5 pkts/s** on 100 MB CIC captures.
  - Zero-copy parsing using Python's standard library `struct` eliminates Scapy's high per-packet Python object allocation overhead.
  - 100% record-level equality verified against Scapy on all synthetic PCAPs and real clean captures.
  - Resolves Scapy's misclassification of Ethernet trailer zero-padding as short MBAP headers by stripping padding via IPv4 total length.

---

## 2026-11-08: Transport-Level Counters Sequencing (DECIDED)

- **Status:** **DECIDED** (by user)
- **Decision:** Transport-level counters (SYN flag tracking, ICMP echo request tracking, packets-per-second per source IP) are deferred and will be implemented **AFTER** the Modbus-level Finite State Machine (FSM) and Machine Learning (ML) engines.
- **Justification:**
  - Empirical verification of the Frazão et al. dataset reveals that out of 137 attack captures, 37 are ICMP ping floods (`pingFloodDDoS`) and 37 are TCP SYN floods (`tcpSYNFloodDDoS`). Together, these network/transport-layer flooding captures represent 74 of 137 attack files (54.01%).
  - Network-layer and transport-layer floods carry no Modbus ADUs or valid application data and are therefore completely invisible to application-layer Modbus parsers.
  - Prioritizing Modbus protocol semantics (FSM transitions, payload validation, register profiling, ML sequence modeling) ensures the core OT application detection engine is robust before adding high-throughput transport-layer volumetric metric counters.

---

## 2026-11-08: Approved Dataset & Architecture Decisions (DECIDED)

All decisions below marked **DECIDED** on 2026-11-08 by user:

1. **Substation-0 Capture Exclusion:** `substation-0.pcap` is excluded from labelled `compromised-scada` evaluation but stays in the census. `scripts/substation0_reconcile.py` shows 164 frames = 14 ARP + 2 IGMP (to 224.0.0.22) + 148 TCP; all 148 TCP frames use port 1099 (Java RMI registry), 90 towards port 1099 and 58 from it, between `185.175.0.4` and `185.175.0.6`/`8`; 0 frames use port 502, so it has 0 Modbus packets and 0 TransactionIDs. (An earlier audit printed 148 as "Total Packets"; that was the TCP-only count. The census top-port list `1099:90` counts destination ports only.) Its timestamp (2023-03-23 02:12:00 UTC) is 22.5 hours after `compromised-scada` logs ended (2023-03-22 03:41:25 UTC). Its window (02:12:00 to 02:15:43 UTC) overlaps no attack-log window at shift 0 or shift +3 h (`scripts/pcap_log_overlap.py`). All CIC PCAP series with Modbus traffic use Direct UTC (shift 0).
2. **Excel Timestamp Recovery Validation:** 03-21-2023-1-formatted.xlsx is read with openpyxl only after a row-count and non-timestamp-column check against the original CSV (implemented in a later step).
3. **Frazão Dataset Split by Pack:** Frazao split by pack: captures1_v2 = development; captures2 and captures3 = held out for the final test. Held-out packs contain no clean files, so clean false alarms are measured on CIC benign traffic. Independence of the packs is NOT verified.
4. **False Alarm Metric Standard:** Metric: false alerts per clean hour (not per-file FPR).
5. **Retransmission Flagging Policy:** Retransmissions are flagged, not dropped; the contract gets only is_retransmission (no tcp_seq).
6. **Per-Family Address Ranges Architecture:** Address ranges are per function-code family in one dict.

## 2026-11-12: CIC Time Convention Conflict (RECORDED)

- **Source A (CIC dataset page):** times are ADT (UTC-3), which would require adding 3 h to log times to compare with pcap epochs.
- **Source B (data):** `scripts/join_audit.py` joins the 1,549 length-inconsistent events to the 34 attack/attacker log CSVs (1,420,042 rows, 0 skipped). Shift 0: 1,441 / 1,549 match (93.0%). Shift +3 h: 0 / 1,549 match. (An earlier note said "shift +3 h: 12"; that is not reproduced. The 12 are the `185.175.0.8` events that match at shift 0 once the recovered 2023-03-21 log is loaded.)
- **Window check:** `scripts/pcap_log_overlap.py` compares each of the 108 CIC attack pcap windows with same-scenario log windows. At shift 0, 105 overlap at least one log window and 3 overlap none (`veth291ab9a-15.pcap`, `substation-0.pcap`, `substation-16.pcap`). At +3 h, 103 overlap. Log files span hours, so this window test does not separate the two shifts; the event-level join does.
- **Decision:** treat CIC pcap epochs and CIC log timestamps as the same clock (shift 0). The ADT statement on the page is recorded, not used.

---

## 2026-11-13: Assembler Architecture, Log Join Protocol, and Evaluation Scope (DECIDED)

All decisions below marked **DECIDED** on 2026-11-13 by user:

1. **Exclusion of 108 Unlabelled Length-Inconsistent Events from Scoring:**
   - On 2023-03-21, UNB only released attack logs for target `185.175.0.8` (up to 05:13 UTC). No attack logs exist for targets `185.175.0.4` and `185.175.0.5`, nor for any target after 05:13 UTC that day.
   - Consequently, exactly 108 length-inconsistent frames (96 on `185.175.0.5`, 12 on `185.175.0.4`) cannot be corroborated by ground-truth log records.
   - **Decision:** These 108 events are excluded from benchmark detection scoring (neither false positive nor false negative).

2. **Join Wording Clarification (Time & Target Proximity):**
   - The join between ground-truth attack logs and PCAP frames executed by `scripts/join_audit.py` matches records based on **timestamp proximity (within $\pm 5.0$ seconds) and target IP address**, not by TCP frame number or transaction ID (since transaction IDs wrap and log rows do not record frame numbers).

3. **External Scenario Log Status (Uninformative for Per-Frame Labelling):**
   - The external-attacker log CSV covers only a single attack window of minimal duration. While random time sampling confirms that chance-level collision is negligible, the external scenario log lacks granular per-transaction mapping and is declared uninformative for per-frame validation.

4. **Rule R9 Window-Based Evaluation Protocol:**
   - Because the CIC attack logs record aggregate attack windows rather than deterministic per-packet traces, detection performance for Rule R9 (Length Inconsistency) is evaluated per attack time-window, asserting that each window with length manipulation triggers at least one verified R9 alert without false alerts during benign periods.

5. **Bounded In-Order Per-Flow Byte Assembler:**
   - Single-packet dissection is replaced by a bounded per-flow byte assembler (`backend.parser.assembler`).
   - **Parameters:** Flow table capped at 200,000 flows (LRU eviction); maximum per-flow buffer capped at 260 bytes; flow idle timeout of 5.0 seconds (`STALE_TIMEOUT_S`) to handle connection reuse on ephemeral client ports.
   - **Rejection of Full TCP Reassembly:** Out-of-order segment buffering, TCP window tracking, SACK options, and IP defragmentation are explicitly rejected as unnecessary for industrial SCADA networks and intrinsically vulnerable to state-exhaustion DoS attacks.

---

## 2026-11-15: Dual Anomaly Taxonomy for Length Inconsistencies (Task E) (DECIDED)

- **Classification of 1,657 Flagged Frames:** Empirical audit of all flagged frames partitioned the phenomena into two distinct categories:
  1. `mbap_length_inconsistent` (1,551 frames): The declared MBAP length header differs from the real wire bytes and Modbus Application Protocol Specification V1.1b3 (§§6.1–6.6, 7). 1,284 frames match CIC ground-truth attack logs within 5.0 s (at shift 0); 100.00% (1,284/1,284) of matched entries are logged as "Length manipulation".
  2. `byte_count_inconsistent` (106 frames in `compromised-ied`): The declared MBAP length (4) matches the wire bytes, but the PDU byte-count field contains `0xAB` (171), contradicting the payload length. 100.00% (106/106) match ground-truth attack logs within 5.0 s; exactly 0.00% contain "Length", and 100.00% are logged as "False Data Injection Attack".
- **Decision:** Rule R9 continues to detect both classes at the network layer. Evaluation scoring will report them separately, and records the byte_count class as unlabelled regarding length manipulation attacks.

---

## 2026-11-15: Clean-Only Threshold Calibration and Frozen Config v1 (Task G) (DECIDED)

- **Baseline Derivation:** All production thresholds in `config/rule_config_v1_frazao.json` and `config/rule_config_v1_cic.json` are derived strictly from benign clean captures (`clean-6h` on Frazão; `normal-14` and `normal-13` on CIC).
- **Unified Headroom Multiplier:** $k = 2.0$ (100% headroom margin over peak observed clean metric). The unexplained $k=3.0$ is removed.
- **Arbitrary Floors:** Minimum threshold floors (write burst floor 3, distinct scan floor 5, rate floor 10.0 req/s, window durations 2.0s/5.0s, alert cooldown 5.0s) are designated as arbitrary engineering floors.
- **Recall Policy:** Recall will be reported as measured against benchmark attack datasets without tuning against held-out packs.

---

## 2026-11-15: Dataset Roles, Baseline Profiles, and Rejection of LLM Triage (Task J) (DECIDED)

- **Held-Out Datasets:** Lemay SCADA (École Polytechnique de Montréal, CSET 2016) and Factory I/O (Zenodo 2022) are designated as strictly held-out cross-domain evaluation datasets. Training or tuning thresholds against held-out sets is prohibited (`FINAL_EVAL` flag strictly guarded).
- **Baseline Profiling Scope:** Baseline profiles are constructed per `(master, device, FC)` tuples.
- **Rejection of LLM Triage:** Large Language Model (LLM) or generative AI inference in the real-time detection path or alert triage loop is explicitly rejected. Industrial Modbus intrusion detection requires deterministic, sub-millisecond, bounded-memory verification without non-deterministic hallucinations, unbounded latencies, or token API dependencies.
