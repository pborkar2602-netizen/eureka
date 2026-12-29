# Modbus Rule Engine Specification (Workstream 1)

**Project:** AI-Based Modbus Traffic Anomaly Detection and Mitigation System  
**Component:** Rule-Based Detection Engine (`backend/detectors/rule_engine.py`)  
**Status:** Implemented (Workstream 1, Slice 1) — Thresholds **UNCALIBRATED**

---

## 1. Overview and Architecture

The Modbus Rule Detection Engine operates strictly at the Modbus Application Layer (Layer 7), evaluating streaming `ModbusPacket` records against calibrated device behavioral baselines (`DeviceProfile`) and operational state invariants.

### Key Architectural Characteristics
1. **Request-Oriented Evaluation:**
   Device profiles and traffic rules evaluate Modbus requests (`is_request == True`). Requests represent commands issued by master hosts targeting PLC/slave device keys `(dst_ip, unit_id)`. Server responses represent data returned by PLCs to masters; evaluating responses against device rules would misattribute PLC responses to master identities.
2. **Sliding-Window State:**
   Volumetric and behavioral rules (R5 write burst, R6 scan, R7 DoS flood) track timestamped sliding windows per `(src_ip, (dst_ip, unit_id))` pair, automatically purging expired entries.
3. **Per-(Rule, Source) Cooldown:**
   To prevent packet-level flooding during sustained attacks, an alert cooldown (`alert_cooldown_s = 5.0s` by default) suppresses duplicate alerts for the same `(rule_id, src_ip)` tuple.
4. **Contract-Compliant Alerts:**
   Every detected rule hit produces a standard Pydantic V2 `Alert` carrying `engines_triggered=["rule"]`, `engine_scores={"rule": 1.0}`, empirical evidence strings, human-readable explanations, and operator recommended actions.

---

## 2. Rule Taxonomy & Specification

All attack classifications strictly use the project taxonomy defined in `backend/schemas/contracts.py` (`AttackType`).

| Rule ID | Rule Name | Attack Type | Default Threshold `[UNCALIBRATED]` | Severity | Citation / Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **R1** | Unwhitelisted Master | `device_spoofing` | `src_ip not in profile.known_masters` | `high` | Synopsis §3.3 ("master-slave pairs"), Report §3.2.2 ("master-slave relation") |
| **R2** | Unauthorized Write Command | `unauthorized_write_burst` | `fc in {5, 6, 15, 16}` and `src_ip not in profile.known_masters` | `high` | Synopsis §1.3 (p. 5), §5.3 Module 3; Report §3.2.3 |
| **R3** | Function Code Misuse | `function_code_misuse` | `fc not in profile.allowed_function_codes` | `medium` | Synopsis §5.3 Module 3, Table 2 Module 3; Report §3.2.3 |
| **R4** | Register Address Probing | `register_probing` | Request span `[start, start+qty-1]` (FC 5/6: `[start, start]`) outside family baseline `profile.address_ranges[family]`. If family is unprofiled, R4 does NOT fire. Legacy fallback applies only when `address_ranges` is empty. | `medium` | Synopsis §5.3 Module 3; Report §3.2.3 |
| **R5** | Write Burst | `unauthorized_write_burst` | $> 5$ writes within $2.0\text{ s}$ from single source. Retransmissions ignored by default (`count_retransmissions=False`). | `high` | Synopsis §5.3 Module 3; Slide 19 ("Explainable Alerts"); Report §3.2.3 |
| **R6** | Reconnaissance / Scan | `reconnaissance` | $> 5$ distinct unit IDs or register addresses within $5.0\text{ s}$. Retransmissions ignored by default (`count_retransmissions=False`). | `medium` | Report §3.2.4 (p. 11), Slide 7 |
| **R7** | Modbus Query Flood | `dos_flooding` | Source rate $> \max(10.0\text{ req/s}, 3.0 \times \text{baseline\_max\_rps})$ over $2.0\text{ s}$. Retransmissions ignored by default (`count_retransmissions=False`). | `high` | Synopsis Table 3 (p. 10); Report §2.1 (p. 4) |
| **R8** | Protected Register Access | `unauthorized_write_burst` | Write request span `[start, start+qty-1]` overlaps any configured `(start_p, end_p)` in `config.protected_ranges[family]`. | `critical` | Synopsis §5.3 Module 3 |

---

## 3. Justifications & Deferred Rules

### 3.1 R2 Attack Type Justification (`unauthorized_write_burst`)
In Modbus SCADA environments, write function codes (FC 05, 06, 15, 16) command physical actuators, change safety setpoints, and manipulate coils. An unwhitelisted host sending write commands represents an unauthorized attempt to alter physical industrial processes. While R1 flags any unwhitelisted request as `device_spoofing`, R2 isolates the higher-risk write action as `unauthorized_write_burst` per Synopsis §1.3 and §5.3. Conversely, `function_code_misuse` (R3) is reserved for requests invoking illegal or disabled function codes regardless of master identity.

### 3.2 Per-Family Address Range Enforcement (R4 and R8)
Modbus memory consists of four independent address spaces with distinct function codes:
1. `coils` (0x, 1-bit read/write, FC 01, 05, 15)
2. `discrete_inputs` (1x, 1-bit read-only, FC 02)
3. `input_registers` (3x, 16-bit read-only, FC 04)
4. `holding_registers` (4x, 16-bit read/write, FC 03, 06, 16)

Because address numbers restart at 0 in each family (e.g. coil 10 is physically distinct from holding register 10), checking addresses across families causes false alarms.
- **Rule R4 (Register Address Probing):** Maps the packet's function code to its memory family via `get_function_code_family(fc)`. If `profile.address_ranges` contains an entry for that family, R4 checks whether the request span `[start, start + quantity - 1]` (FC 05/06: `[start, start]`) falls outside `[fam_min, fam_max]`. If a family was not observed during baseline profiling and has no range in `profile.address_ranges`, R4 does **NOT** fire (unprofiled family). Legacy fallback to `allowed_read_*` / `allowed_write_*` applies only when `profile.address_ranges` is completely empty.
- **Rule R8 (Protected Register Access):** Checks whether the write target's family is configured in `config.protected_ranges[family]`. If configured, R8 alerts if the write request span overlaps any `(start_p, end_p)` critical range.

### 3.3 TCP Retransmission Filtering (R5, R6, R7)
Network glitches, TCP retransmissions, or duplicate packets can artificially spike short sliding-window counters.
- By default (`RuleEngineConfig.count_retransmissions = False`), packets flagged with `is_retransmission = True` by the fast reader are excluded from sliding-window updates and rule evaluations in R5 (write burst), R6 (reconnaissance scan), and R7 (query flood).
- The baseline profiler (`backend/profiler/profiler.py`) likewise ignores retransmitted packets to ensure empirical polling intervals and peak request rates reflect genuine application behavior.

### 3.4 Deferred: Broadcast Abuse
Modbus serial protocols (RTU/ASCII) define Unit ID 0 as a broadcast address. However, Modbus/TCP operates over unicast TCP streams (RFC 793 / RFC 9293). The official Modbus Application Protocol Specification V1.1b3 specifies that broadcast behavior is transport-dependent and unsupported in standard TCP implementations. Mapping "broadcast abuse" to Modbus/TCP is deferred per project instructions.

---

## 4. Known Blind Spots & Limitations

> [!WARNING]
> The rule engine provides deterministic, zero-training-latency detection for known structural anomalies, but possesses specific architectural blind spots that necessitate downstream ML and FSM fusion.

1. **TCP-Level Transport Invisibility:**
   Transport-layer volumetric attacks—such as TCP SYN floods, TCP RST injection, and connection state table exhaustion—occur below the Modbus Application Data Unit (ADU) layer. Because the parser dissects Modbus frames from individual TCP segment payloads (it does not reassemble TCP streams), incomplete or malformed TCP handshakes are invisible to the Modbus rule engine (see `docs/KNOWN_LIMITATIONS.md`).
2. **Stealth Attacks Mimicking Normal Traffic ("Low-and-Slow"):**
   An adversary who spoofs an authorized master IP and polls authorized registers at the normal 1.0-second baseline cadence will evade all volumetric rules (R5, R7), address limits (R4), and scan detectors (R6). Detecting such stealthy deviations requires statistical ML anomaly detection and FSM state transition validation.
3. **UNCALIBRATED Detection Thresholds:**
   All default sliding-window durations ($2.0\text{ s}, 5.0\text{ s}$), count limits ($5\text{ writes}, 5\text{ targets}$), and rate multipliers ($3.0\times$) are conservative first-principles defaults. They have **NOT** been empirically calibrated on real-world ICS benchmark datasets (e.g. CIC-Modbus 2023 or Frazao 2024). Operational deployment requires tuning against site-specific process dynamics to minimize false alarms.
4. **Synthetic Test Data Idealization:**
   The reproducible synthetic captures (`data/synthetic/*.pcap`) feature clean network timing, fixed single-master/single-slave topologies, and zero background noise. Real industrial SCADA networks encounter packet jitter, TCP retransmissions, out-of-order delivery, and multi-master polling gateways, which can induce false positives in uncalibrated rule engines without multi-engine consensus.
5. **Synthetic Attacker Topology Blind Spot (Unknown Host Bias):**
   In all generated synthetic attack scenarios (`attack_write_burst.pcap`, `attack_scan.pcap`, `attack_query_flood.pcap`), every attacker originates from an unwhitelisted host (`192.168.10.45`, `192.168.10.99`, `192.168.10.77`). Consequently, rule R1 (`device_spoofing`) flags every synthetic scenario, and the synthetic results say nothing about insider attacks or compromised credentials originating from an authorized known master.
6. **Rule R3 (`function_code_misuse`) Incomplete-Profile False Alerts:**
   Because `R3` checks `fc not in profile.allowed_function_codes`, building a device profile from a polling-only baseline capture omits infrequent legitimate supervisory operations (such as operator coil writes). In the cross-domain Lemay SCADA evaluation (`results/section_i_smoke_tests.json`), profiling from `Moving_two_files_Modbus_6RTU.pcap` learns `allowed_function_codes = [1, 2, 3]` across all six RTUs (`192.168.1.101`–`106`). When evaluated on `send_a_fake_command_Modbus_6RTU_with_operate.pcap`, R1, R2, and R3 correctly catch the true attack at frame `4785`, while benign `FC 5` operator writes trigger **8** false R3 alerts (frames `330, 991, 1487, 3316, 5448, 6918, 8560, 9703`) solely because `FC 5` was absent from the baseline profile. Operational profiles must either include infrequent write FCs observed in maintenance windows or treat `R3` alerts from whitelisted masters with write-capable IEDs as advisory unless paired with `R1`/`R2`/`R5`/`R8`.
