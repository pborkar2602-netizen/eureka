# Known Limitations

**Project:** AI-Based Modbus Traffic Anomaly Detection and Mitigation System  
**Component:** Ingestion & Streaming Parser (`backend.parser.fast_reader` & `backend.parser.modbus_parser`)  
**Status:** Documented architectural limitations as of Step 2.9  

---

## 1. Scope of Emitted Traffic (Modbus Application Layer Only)
- The streaming parser decodes and yields only valid Modbus Application Data Units (ADUs) carried over TCP port 502 with `protocol_id == 0`.
- **Pure TCP-level traffic is ignored and not forwarded to detection engines:**
  - TCP SYN floods and handshake-only traffic (packets with empty TCP payloads).
  - TCP connection exhaustion attempts (e.g., rapid connect/disconnect bursts).
  - Non-Modbus protocol traffic arriving on port 502 or other industrial ports.
- **Impact on Detection Engines:** All downstream engines (Rule Engine, ML Engine, and Protocol FSM) inspect only application-level Modbus parameters (`function_code`, register offsets, transaction timing, unit IDs, and payload lengths). Network/transport-layer volumetric anomalies are invisible to them unless separate TCP/flow metrics are gathered.

> Decision on transport-level counters sequencing: DECIDED on 2026-11-08 (deferred until after FSM and ML engines).

---

## 2. Bounded Per-Flow Byte Assembly vs Full TCP Stack Reassembly
- The production streaming parser (`backend.parser.assembler`) implements a bounded, in-order, per-flow byte assembler on port-502 TCP flows.
- **Capabilities & Scope:**
  - **In-Order Byte Assembly:** Maintains an LRU-bounded flow table (up to 200,000 flows) tracking consecutive TCP sequence numbers with 32-bit modular arithmetic. Each flow buffer is strictly capped at 260 bytes (the maximum theoretical Modbus TCP ADU length: 7B MBAP + 253B PDU; Modbus Application Protocol Specification V1.1b3 Section 4).
  - **Split Write Assembly:** Successfully recovers segmented client requests transmitted across multiple TCP segments. Specifically, in Frazão clean traffic where master `172.27.224.251` transmits clean FC 06 write requests as twelve individual 1-byte TCP segments, the assembler recovers 100% of these writes (+621 in 0.5h, +1,242 in 1h, +7,450 in 6h), timestamped at the arrival of the final completing segment.
  - **Length-Inconsistent Anomaly Emission:** When an MBAP declared length is outside [2, 254] or contradicts the expected PDU layout for standard function codes (e.g. FC 01-04 requests with inflated MBAP length 27), the parser emits the frame with `length_inconsistent=True` and records the declared `mbap_length`, preserving the frame for downstream inspection rather than discarding it.
  - **Connection Lifecycle & Idle Timeout:** Bounded assembler state resets when a flow is idle for > 5.0 seconds (`STALE_TIMEOUT_S`), preventing stale sequence offsets across new TCP connections that reuse ephemeral client ports.
- **Explicit Exclusions (What is NOT implemented):**
  - **No Out-of-Order Buffering:** Segments arriving ahead of `next_seq` (gaps) are not buffered in an reassembly queue. Any gap discards the current partial buffer (`stats.discarded_partial_adus`) and resynchronizes `next_seq` to the newly arrived segment.
  - **No Selective Acknowledgment (SACK) Handling:** TCP SACK options are not tracked.
  - **No IP Defragmentation:** IPv4 fragmentation across MTU boundaries is not assembled; fragmented IP packets are not defragmented.
  - **No TCP Stack Emulation:** Window management, congestion control, and TCP retransmission timers are deliberately omitted to guarantee bounded memory ($O(1)$ per flow, max 260 bytes) and strict immunity to algorithmic complexity DoS attacks.

---

## 3. Ethernet Trailer Zero-Padding and Parser Skip Categories
- **Mechanism:** Standard Ethernet frames have a minimum length requirement of 64 bytes (including 4-byte Frame Check Sequence) or 60 bytes on the wire. When a TCP packet (such as a 54-byte TCP ACK: 14B Eth + 20B IPv4 + 20B TCP) is transmitted, the operating system / NIC pads the frame with 6 trailing zero bytes.
- **Scapy Reference Behavior:** Scapy's `packet[TCP].payload` treats raw Ethernet trailer padding as TCP payload. Because 6 bytes is less than the 7-byte MBAP header, Scapy categorized all padded ACKs as `skipped_short_mbap`.
- **Production Fast Reader Behavior:** The struct-based fast reader derives actual TCP payload length from the IPv4 header total length:
  $$\text{actual\_tcp\_len} = \text{ip\_total\_length} - (\text{ip\_header\_len} + \text{tcp\_data\_offset})$$
- **Impact on Skip Counters:**
  - `skipped_empty_tcp_payload`: Increases significantly (on `eth2dump-clean-0,5h_1.pcap`, increases from 0 to 13,223) because pure TCP ACKs containing padding are correctly recognized as having 0 actual payload bytes.
  - `skipped_short_mbap`: Decreases correspondingly (on `eth2dump-clean-0,5h_1.pcap`, drops from 20,675 to 7,452). Note: An earlier draft claimed these 7,452 1-byte packets were TCP keep-alives. Empirical verification with TShark (`-Y tcp.analysis.keep_alive`) yielded **0** matching frames. Inspection reveals these packets carry TCP flags `0x18` (`PSH, ACK`) with payload bytes `0x00`, `0x06`, `0x01`, `0x1e`, and `0x1f`. Their exact semantic role in the benchmark setup is **unverified**, but because their payload is < 7 bytes, they are correctly handled as `skipped_short_mbap`.
  - `parsed_frames`, `unique_source_ips`, and function code distributions remain **100% invariant** between both readers.

---

## 4. TCP Retransmission Tracking & Flow Table Cap
- **Mechanism:** The fast reader tracks TCP sequence numbers per directed 4-tuple `(src_ip, src_port, dst_ip, dst_port)` for all port-502 segments with non-empty payload using 32-bit modular arithmetic. A segment is flagged as a retransmission (`is_retransmission=True`) if and only if all of its payload bytes were already covered by previously observed intervals.
- **Handling of Duplicates:** ADUs decoded from retransmitted segments are flagged (`is_retransmission=True`) and forwarded downstream; they are **never dropped** by the parser.
- **Partial Overlaps:** Segments that only partially overlap previously seen sequence ranges are not flagged as retransmissions; they are counted under `stats.partial_overlap_segments`.
- **Flow Table Cap:** The flow tracking state is capped at **200,000 flows** (default, configurable via `max_tracked_flows`). When capacity is reached, the least recently seen flow is evicted using an LRU policy and tracked in `stats.flow_table_evictions`. If an evicted flow resumes, its sequence tracking reinitializes.
- **Scapy Reference Behavior:** Scapy reference parser does not track TCP sequence state and always leaves `is_retransmission=False`. Parity tests explicitly compare all decoded Modbus fields while acknowledging this intentional transport enhancement.

---

## 5. Idle Reset and Retransmission After >5s Flow Inactivity
- **Mechanism:** When a flow experiences an inactivity gap exceeding `STALE_TIMEOUT_S` (5.0 seconds of capture timestamp time), the assembler flushes any existing partial buffer (`stats.stale_partial_adus += 1`) and resets `flow.next_seq` to the sequence number of the new segment.
- **Handling of Late Retransmissions:** If a retransmission arrives after an inactivity gap > 5 seconds, the partial buffer is flushed. The segment is then evaluated:
  - If it forms one or more complete, self-contained Modbus ADUs starting from its own first byte, it is parsed and emitted downstream with `is_retransmission=True` (`stats.retransmitted_adus += 1`).
  - If its payload is a truncated fragment or mid-stream slice (such as the 11-byte misaligned writes in Frazao flooding scenarios), `_parse_self_contained_adus` fails and it is accounted for under `stats.retransmitted_unparsable_segments`.
- **Corpus Evidence:**
  - Across the entire 310-file benchmark, `stale_partial_adus` total **1,133** events.
  - On the MITM benchmark (`eth2dump-mitm-change-15m-0,5h_1.pcap`), `stale_partial_adus` is **0**, with exactly **2** retransmissions correctly captured and emitted with `is_retransmission=True`.

---

## 6. Modbus Single-Write Register Value Contract Scope
- **Specification vs Parser Convention:** The `ModbusPacket` contract schema specifies `quantity: Optional[int]`. In the official Modbus Application Protocol Specification V1.1b3 (Sections 6.5 & 6.6), the wire PDU contains starting address (2 bytes) followed by register/coil value (2 bytes); there is no "quantity" field on the wire. Setting `quantity = 1` for FC 05 and FC 06 is strictly OUR parser convention (see `docs/API_CONTRACT.md`) to represent the count of written entities uniformly for downstream detectors, not a specification design.
- **Contract Scope & Omission of Register Value:** Under this parser convention, the written scalar register value itself (wire bytes 10–11) is not retained as a separate field in `ModbusPacket`. Downstream detectors evaluate starting address and request frequency; payloads are validated for structural integrity. A formal contract amendment proposal to add `ModbusPacket.value` has been specified in `docs/PROPOSALS.md`.

---

## 7. Retraction & Correction: CIC Modbus 2023 Label Format
- **Prior Incorrect Statement:** An earlier summary incorrectly stated that the CIC Modbus 2023 dataset provides "5-tuple, time window, and class label flow labels" (conflating the dataset format with CICFlowMeter flow exports from earlier CIC benchmarks).
- **Correction & Retraction:** The actual ground-truth log files in the official CIC Modbus 2023 dataset (e.g. `03-21-2023-1-original.csv`) contain strictly four columns: `Timestamp`, `TargetIP`, `Attack`, and `TransactionID`. They do **NOT** contain full 5-tuples (source IP, source port, and destination port are absent). Ground-truth alignment between packets and attack labels must therefore rely on transaction ID, target IP, and timestamps.

---

## 8. Independent Clean Hours, Cross-Interface Mirroring & Train-Test Overlap
- **Interface Mirroring in CIC Modbus 2023 (`results/section_b_clean_hours.json`):** Eight benign captures (`network-wide-normal-14..17` and `veth5bbeaa2-normal-13..16`) record overlapping time intervals across two network capture points. Across the seven overlapping CIC pairs, `99.95%` to `100.00%` of port-502 packets match identically `(src, dst, ports, seq, payload)` within `1 ms`. Summing file durations naively inflated CIC test duration to `41.3466 h`; computing the time-interval union yields **26.9235 independent clean hours** (with `0.0 s` overlap between the 3-file CIC train set and 4-file CIC test set).
- **Frazão Train-Test Capture Overlap:** In Frazão `captures1_v2/clean/`, `eth2dump-clean-1h_1.pcap` (`0.9999 h`, `65,601/65,601` TCP/port-502 packets) is 100% contained within training capture `eth2dump-clean-6h_1.pcap`. Thus Frazão test files span `1.4998 h` union (`eth2dump-clean-0,5h_1.pcap` + `1h_1`), of which **0.4999 h** (`clean-0,5h`) is strictly non-overlapping out-of-sample (OOS).
- **Independent Clean Hours Standard:** Combined clean test exposure is **28.4233 independent clean hours** (union) and **27.4234 strictly non-overlapping OOS independent clean hours** (vs `42.8464 h` earlier naive sum). All clean false-alarm rates (FA/h) are deduplicated across mirrored interface copies `(same 4-tuple flow, |dt| <= 1 ms, same alert type)` and normalized by both `28.4233` union independent clean hours and `27.4234` strictly OOS independent clean hours.

---

## 9. Static-TID Masters & Replay Detection Applicability (`results/section_d_replay.json`)
- **Learned Per-Pair TID Mode (`FSMConfig.tid_incrementing_min_share = 0.90`):** During FSM baseline calibration, each `(client_ip, server_ip, unit_id)` pair is classified from its request sequence transitions `(next_tid == (prev_tid + 1) & 0xFFFF)`:
  - **Incrementing pairs (`share_increasing >= 0.90`):** CIC 3-file training pairs (`185.175.0.3 -> .4/.5/.8`, `share_increasing = 0.999830` to `0.999964`) and Lemay pairs (`192.168.1.100 -> .101..106`, `share_increasing = 1.000000`) use bounded 64k half-space TID regression + timestamped completed-request hash tracking (`replay_candidate`).
  - **Static-TID pairs (`share_increasing < 0.90`):** Frazão training pairs (`172.27.224.251 -> .250`, `172.27.224.70 -> .250`) transmit constant `TID = 1` on every polling cycle (`share_increasing = 0.0`). On static-TID pairs, TID-regression replay detection is explicitly marked `"not applicable (static TID)"` and skipped, yielding **0** clean `replay_candidate` false alerts across all `28.4233` independent clean hours while retaining `replay_candidate` sensitivity on incrementing-TID ICS networks.
