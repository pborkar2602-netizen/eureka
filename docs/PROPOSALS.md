# Anomaly to AttackType Mapping Proposals

**Document Status:** PROPOSAL / FOR APPROVAL  
**Author:** Workstream 1 (Detection Engine)  
**Date:** 2026-11-15  

Per project contract rules, all protocol state machine violations currently emit `attack_type="unclassified_anomaly"` with the specific semantic anomaly name recorded in `evidence=[f"anomaly={name}", ...]`. This document proposes domain-specific mappings to standard taxonomy categories for review and formal approval before any contract migration.

---

## 1. Proposal: `orphan_response` -> `response_injection` (or `unclassified_anomaly`)

- **Current Assignment:** `unclassified_anomaly` (`evidence=["anomaly=orphan_response", ...]`)
- **Proposed Taxonomy Mapping:** `response_injection`
- **Wire Semantics & Empirical Evidence:**
  - An orphan response is an unsolicited server response arriving on port 502 with a Transaction ID (TID) for which no pending request exists in the connection FIFO queue.
  - In adversarial telemetry (e.g. MSU Gas Pipeline injection traces and man-in-the-middle exploits), an attacker injects fabricated sensor measurements directly towards the SCADA master without waiting for polling requests.
  - In benign telemetry, orphan responses occur predominantly at capture start before the flow's first request (gated structurally by Rule (i) requiring a prior observed request on the flow and Rule (ii) requiring no prior `response_timeout` on the same `(flow, tid)` without any fixed 60-second global warm-up exclusion).
- **Recommendation:** Maintain `unclassified_anomaly` by default, or introduce `response_injection` once verified against active injection datasets.

---

## 2. Proposal: `duplicate_tid` -> `transaction_collision` / `replay_attack`

- **Current Assignment:** `unclassified_anomaly` (`evidence=["anomaly=duplicate_tid", ...]`)
- **Proposed Taxonomy Mapping:** `replay_attack` (when payload is identical) vs `transaction_collision` (when payload differs)
- **Wire Semantics & Empirical Evidence:**
  - A duplicate TID occurs when a client re-issues an active TID before the prior transaction has completed or timed out.
  - When the payload is byte-identical, it represents either a retransmission or command replay.
  - When the payload differs, it indicates TID reuse collision or pipelined ambiguity under non-compliant masters.
- **Recommendation:** Keep byte-identical repeated requests classified as `replay_attack` (Task H.1), while overlapping uncompleted requests with conflicting payloads map to `unclassified_anomaly` (evidence `duplicate_tid`).

---

## 3. Proposal: `fc_mismatch` -> `protocol_violation` / `function_code_misuse`

- **Current Assignment:** `unclassified_anomaly` (`evidence=["anomaly=fc_mismatch", ...]`)
- **Proposed Taxonomy Mapping:** `function_code_misuse`
- **Wire Semantics & Empirical Evidence:**
  - Modbus Application Protocol Specification V1.1b3 §4 defines that every valid response must echo the request's function code, or echo `FC + 0x80` for exception frames.
  - When a server returns an unrelated function code (e.g. request FC 03 followed by response FC 04 or FC 16), the flow violates the fundamental deterministic state model of Modbus.
- **Recommendation:** Map to `function_code_misuse` if allowed in taxonomy, otherwise retain `unclassified_anomaly`.

---

## 4. Proposal: `response_timeout` -> `dos_flooding` / `availability_loss`

- **Current Assignment:** `unclassified_anomaly` (`evidence=["anomaly=response_timeout", ...]`)
- **Proposed Taxonomy Mapping:** `dos_flooding`
- **Wire Semantics & Empirical Evidence:**
  - In Frazão `tcpSYNFloodDDoS` captures, pending transactions exceed $T_{\text{response}}$ strictly during the active attack interval ($t \in [1800, 3600]\text{ s}$), where exactly 216 requests time out due to TCP socket saturation at the PLC.
  - In clean telemetry across 28.4233 independent clean hours (27.4234 h strictly non-overlapping OOS), using stall-aware active-clock timeouts (excluding capture-wide silent gaps > 5.0 s) and per-type deduplication across overlapping CIC interfaces yields 57 remaining timeout alerts (2.0054 FA/h across union independent clean hours, 2.0785 FA/h strictly OOS), down from 63 before capture-stall reclassification.
- **Recommendation:** Map prolonged timeout bursts (> 5 consecutive timeouts) to `dos_flooding`.

---

## 5. Proposal: `illegal_transition` -> `unauthorized_command_sequence`

- **Current Assignment:** `unclassified_anomaly` (`evidence=["anomaly=illegal_transition", ...]`)
- **Proposed Taxonomy Mapping:** `unauthorized_command_sequence`
- **Wire Semantics & Empirical Evidence:**
  - Modbus polling in critical infrastructure follows fixed deterministic cycles (e.g. FC 03 -> FC 03 -> FC 06 in Frazão electrical substations).
  - In Lemay SCADA fake command attacks, the attacker injects an unauthorized FC 05 coil write into an otherwise pure FC 03/04 telemetry stream.
- **Recommendation:** Map to `unauthorized_command_sequence` (or `function_code_misuse`), with minimum observation threshold $N \ge 100$ transitions.

---

## 6. Proposal: `byte_count_inconsistent` -> `false_data_injection`

- **Current Assignment:** `length_manipulation` (`length_inconsistent=True` / parser byte-count consistency diagnostic in `results/section_g_anomalies_logs.json`)
- **Proposed Taxonomy Mapping:** `false_data_injection` (currently distinct from `mbap_length_inconsistent` at the semantic audit layer)
- **Wire Semantics & Empirical Evidence (`results/section_g_anomalies_logs.json`):**
  - Modbus/TCP read responses (`FC 01`–`04`) encode a 1-byte PDU `byte_count` field (wire offset 8) alongside MBAP `length`. All **106** `byte_count_inconsistent` frames across the 310-file corpus occur in CIC `compromised-ied` (`FC 01` / `FC 02` responses with declared `mbap_len == 4`, PDU `byte_count == 171`, `0` occurrences across `28.4233` independent clean hours).
  - Directionality and log keying: Traffic originates from compromised IED `185.175.0.5:502` (`ied1b`) targeting victim SCADA HMI `185.175.0.2`. In CIC ground-truth CSVs (`TargetIP` records the victim), all **106/106** frames match a `False Data Injection Attack` log row within `< 1 s` when joined on `dst_ip == TargetIP` (`185.175.0.2`), compared to **0/106** within `60 s` when joined on `src_ip` (`185.175.0.5`).
  - Bidirectional audit: All **53/54** `False Data Injection Attack` rows in `compromised-ied` match exactly 2 `byte_count_inconsistent` frames within `5 s` (one in `ied1b` `vethc76bd3f-*.pcap` and its mirrored copy in `trust-scada-hmi` `veth3efd353-*.pcap`), with `1` unmatched row on `2023-03-28`.
- **Recommendation:** Separate `byte_count_inconsistent` from `mbap_length_inconsistent` under `false_data_injection` once contract schema changes are authorized, while retaining `0` false alerts across `28.4233` independent clean hours (`27.4234` strictly non-overlapping OOS independent clean hours).

---

## 7. Proposal: `mbap_length_inconsistent` -> `length_manipulation`

- **Current Assignment:** `length_manipulation` (`length_inconsistent=True`)
- **Proposed Taxonomy Mapping:** `length_manipulation` (confirmed for MBAP `length` contradictions)
- **Wire Semantics & Empirical Evidence (`results/section_g_anomalies_logs.json`):**
  - Across all 310 files, **1,551** frames trigger `mbap_length_inconsistent`: **1,549** in CIC (`compromised-ied` `142`, `compromised-scada` `1,404`, `external` `3`) and **2** in Frazão (`tcpSYNFloodDDoS` `2`), with **0** across `28.4233` independent clean hours (`27.4234` strictly OOS).
  - Under Rule (b) interval + proximity reconciliation across all `1,657` flagged frames (`1,551` MBAP + `106` byte-count), **0** frames fall `outside_everything` (`655` inside length interval, `534` inside other interval, `352` within `5 s` of length row, `6` within `5 s` of other row, `108` in CIC `2023-03-11` where no log exists for `(target_ip, date)`, `2` in Frazão with no attack logs).
  - Non-exclusive Venn analysis of all **1,549** CIC `mbap_length_inconsistent` frames (at unpartnered interval fallback timeout `120.0 s`): Set A (`<= 5 s` of length row) = **1,441**, Set B (inside length interval) = **655**, `A ∩ B` = **655**, `A-only` = **786**, `B-only` = **0**, `neither` = **0**, `no_log_target_date` = **108**. In `compromised-ied`, all `127` inside-other-interval frames fall inside partnered `Starting Query flooding..` intervals (`ied1b`).
- **Recommendation:** Retain `length_manipulation` for MBAP declared-length vs PDU-layout violations; all `1,549` CIC frames and all `1,657` total flagged frames are completely accounted for.
