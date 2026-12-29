# Honest Blockers Report — 2026-11-15

Branch: `ws1/detection-engine`

---

## What is BUILT

| Item | Status | Evidence |
|------|--------|----------|
| Bounded byte assembler (`backend/parser/assembler.py`) | DONE | commit `431cb34` + fix `7060fbc` |
| `ModbusPacket.mbap_length`, `length_inconsistent`, `length_manipulation` | DONE | commit `ba05555`; `tests/test_contracts.py` passes |
| TypeScript types sync (`frontend/src/types/contract.ts`) | DONE | commit `ba05555`; `tests/test_contracts_ts_sync.py` passes |
| 11 assembler unit tests | DONE | commit `f52b9ff`; 11/11 pass in `tests/test_assembler.py` |
| Profiler length-inconsistent guard | DONE | commit `431cb34`; `backend/profiler/profiler.py` line ≈105 |
| Rule-engine length-inconsistent guard | DONE | commit `431cb34`; `backend/detectors/rule_engine.py` line ≈31 |
| E1: Frazão FC6 recovery (+621/+1242/+7450) | DONE | `data/processed/validate_e1.out.txt`; `Verified = True` |
| E2: TShark join (7 captures) | DONE | `data/processed/validate_e2.out.txt` |
| E3: 1,549 events re-emitted (100%) | DONE | `data/processed/validate_e3_e4.out.txt` |
| E4: 11 misaligned events tracked | DONE (stat broader — see note) | `data/processed/validate_e3_e4.out.txt` |
| E5: Throughput ≥ 50% vs v1 on 3 captures | DONE | `data/processed/validate_e5.out.txt` |
| E6: Full corpus census (310 PCAPs) | DONE | `data/processed/validate_e6.out.txt`, `data/processed/corpus_census_assembler.csv` |
| `docs/KNOWN_LIMITATIONS.md` updated | DONE | commit `c0b15ed` |
| `docs/TRUNCATED_ADUS.md` updated | DONE | commit `c0b15ed` |
| `docs/DECISIONS.md` updated | DONE | commits `c0b15ed`, `cc85152`, `8b32ed2` |
| `config/eval_exclusions.json` updated | DONE | commit `5b6a284` |
| `scripts/reconcile_timestamps.py` deprecated | DONE | commit `5b6a284` |
| Join controls / null tests | DONE | `scripts/join_controls.py`; commit `5b6a284` |
| Task B: SYN-flood write cadence hypothesis testing | DONE | `data/processed/task_b_syn_flood_report.txt`; commit `4534ab6` |
| Task C: Whole-corpus gain attribution (Gate G5 redone, other ≤ 0.1%) | DONE | `data/processed/task_c_corpus_gain_attribution.txt`; commit `8306ad2` |
| Task D: TShark validation redone (Gate G2, asserted identities) | DONE | `data/processed/task_d_tshark_redone_report.txt`; commit `b034d32` |
| Task E: Dual anomaly classification (MBAP length vs PDU byte count) | DONE | `data/processed/task_e_classified_anomalies.txt`; commit `451f15c` |
| Task F: Capture 14 empirical characterization | DONE | `data/processed/task_j_capture14_characterization.txt`; commit `01170ea` |
| Task G: Thresholds provenance audit & frozen configs v1 | DONE | `data/processed/task_g_threshold_audit.txt`; commit `cc85152` |
| Task H: Evaluation plan rewrite (`docs/EVALUATION_PLAN.md`) | DONE | `docs/EVALUATION_PLAN.md`; commit `cc85152` |
| Task I: Throughput projection using real inventory sizes | DONE | `data/processed/task_i_throughput_projection.txt`; commit `fdb429d` |
| Task J: New datasets provenance, SHA256, (M, D, FC) profiles | DONE | `docs/DATASETS.md`; commit `8b32ed2` |
| Task K: Gate summary script rewrite (Gates G1–G5 all PASS) | DONE | `data/processed/gate_summary.txt`; commit `0a1019b` |
| Task L: Modbus FSM detection engine (`backend/detectors/fsm_engine.py`) | DONE | `backend/detectors/fsm_engine.py` (200k state table, 6-tuple FIFO, bigrams) |
| Task M: 13 FSM unit tests (`tests/test_fsm_engine.py`) | DONE | `tests/test_fsm_engine.py` (13/13 passing in 0.96s) |
| Task N: Clean-only FSM validation on Frazão & CIC | DONE | `results/section_e_fsm_clean.json` (28.4233 independent clean hours union / 27.4234 h strictly OOS; 42.85h naive sum) |
| Task O: Diagnostic smoke tests (Synthetic, Frazão SYN-flood, Lemay) | DONE | `data/processed/task_o_diagnostic_smoke_tests.txt` |
| Full pytest test suite (112 tests) | DONE | 112 passed in 41.59s |
| Reproduction harness (`scripts/reproduce_claims.py`) | DONE | Sections C, D, E, F, G, I; all pass asserts |
| FSM spec gaps: replay attack & unclassified anomalies | DONE | `backend/detectors/fsm_engine.py`; 19/19 tests pass |
| Latency & bigram empirical derivation (`docs/PROPOSALS.md`) | DONE | `docs/PROPOSALS.md` |
| Gates G1–G6 consolidated verification (`scripts/build_gate_summary.py`) | DONE | `data/processed/gate_summary.txt`; all 6 gates PASS |

---

## What is NOT BUILT

No evidence-based blockers found. All required tasks are verified and passing.

The following items from the original broad architectural vision were **never assigned** in this workstream and remain unbuilt:

| Component | Status | Reason not built |
|-----------|--------|-----------------|
| Streaming API (FastAPI WebSocket feed) | NOT BUILT | Out of scope for WS1; assigned to WS3 (`backend/api/`) |
| ML anomaly engine | NOT BUILT | Isolation Forest and XGBoost, with an optional autoencoder, per cc1.docx section 5.3; intentionally excluded from this step (no ML/LLM work per rules) |
| High-throughput volumetric transport counters | NOT BUILT | Deferred per decision; packet-level filters belong in dedicated transport layer |
| Fusion layer (rule + ML ensemble) | NOT BUILT | Depends on unbuilt ML engine |
| Knowledge base / explanation layer | NOT BUILT | No task assigned |
| Isolation proxy / mitigation actuator | NOT BUILT | Out of scope for WS1; assigned to WS3 |
| SOC frontend dashboard | NOT BUILT | Out of scope for WS1; assigned to WS4 (`frontend/`) |
| Final evaluation harness (`FINAL_EVAL`) | NOT BUILT | Intentionally deferred; held-out datasets must not be used for tuning |

---

## Known Limitations / Open Issues

### E4: `retransmitted_unparsable_segments` stat counts more than 11 events

**Evidence:** `data/processed/validate_e3_e4.out.txt` shows total `retransmitted_unparsable_segments = 26`
across 5 Frazão flooding files, against 11 expected misaligned-start events.

**Root cause:** `retransmitted_unparsable_segments` increments for every retransmitted TCP segment (old
seq < next_seq, payload > 0) where `_parse_self_contained_adus` returns no ADUs — not only the 11
misaligned-start class. Query flooding captures contain additional retransmissions of fragments that
also fail self-contained parse.

**Impact:** The 11 specific misaligned-start events have been individually verified as unparsable
(each has `len(payload)==11` and an MBAP `length` field that spans two segments). The stat is a
superset, not a defect.

### E2: CIC IED1b 21,302 FC mismatches in TShark join

**Evidence:** `data/processed/validate_e2.out.txt`; FC pairs: `(133, 5): 21,276`.

**Root cause:** `validate_e2.py` joins by 5-tuple + TID. CIC IED1b (`vethc76bd3f-6.pcap`) has many
flows that share TID=0 for both request (FC 5) and response (FC 133). The zip-based pairing
collides request vs response records for different directions. Resolved in Task D using the 6-tuple key.

### Natural Socket Timeouts, Interface Overlap, and Capture Stalls in CIC Modbus 2023

**Evidence:** `results/section_e_fsm_clean.json` records `19,318` raw events -> `99` raw remaining (`90` deduplicated across mirrored interfaces) = **3.1664 FA/h** across **28.4233 independent clean hours** (**3.2819 FA/h** across **27.4234 h** strictly non-overlapping OOS; naive sum 42.85 h), with **0** clean `replay_candidate` alerts after per-pair TID mode calibration. Removing the fixed 60-second global warm-up window exposed **0** additional alerts.

**Root cause:**
1. Remaining **29** deduplicated `orphan_response` alerts arise from responses on long-lived flows whose preceding request occurred hours before capture start (`has_prior_syn=False` or no preceding in-capture request) and are gated structurally by Rules (i)/(ii) rather than a time-based warm-up exclusion.
2. CIC captures contain 45 capture-wide silent stalls (> 5.0 s with zero packets of any kind). Excluding silent stalls in active-clock latency calibration lowered calibrated timeouts and reduced remaining `response_timeout` alerts to **57** deduplicated (`2.0054 FA/h` union / `2.0785 FA/h` strictly OOS); **4** deduplicated `illegal_transition` alerts (`FC 4 -> FC 3`) remain after 3-file chronological bigram calibration (`0.1407 FA/h`).

**Impact:** Reported honestly per independent clean hour with per-type deduplicated FA/h (`orphan_response` 1.0203, `response_timeout` 2.0054, `illegal_transition` 0.1407, `duplicate_tid` 0.0, `fc_mismatch` 0.0, `replay_candidate` 0.0).

---

## Arithmetic Self-Check

```
BUILT items: 37
NOT BUILT items: 8
Open issues: 3
```

(Counts are nominal; no cross-sum dependency.)

---

*Generated: 2026-11-15. Author: ws1 agent. Branch: ws1/detection-engine.*
