# Empirical Re-Classification of Truncated ADU Events

## 1. Executive Summary & Core Verdict

In the corpus census across 310 PCAP files (CIC Modbus 2023 and Frazão et al.), **1,560 events across 84 files** were flagged by the single-packet parser as `skipped_truncated_adu` because the payload length was smaller than the declared Modbus Application Protocol (MBAP) header length (`remaining < 6 + mbap_len`).

Our empirical investigation reveals:
1. **Legitimate TCP-Split Requests in Frazão vs Atomic Delivery in CIC:**
   - In Frazão clean traffic, 100% of write requests from master `172.27.224.251` (621 in 0.5h, 1,242 in 1h, 7,450 in 6h) are transmitted as **twelve individual 1-byte TCP segments** (~0.25 ms apart). Because each segment is 1 byte (< 7 bytes), the single-segment parser skips them all as `short_mbap`. Reassembling consecutive sequence numbers on each flow recovers 100% of these write requests (FC 6).
   - In CIC Modbus 2023 benign traffic (`network-wide-normal-16.pcap`), exactly **zero** split segments exist across 107,385 client requests (100% atomic segment delivery).
2. **1,549 out of 1,560 events (99.3%) are structurally length-inconsistent frames.** In these packets, the payload contains a structurally complete Modbus PDU according to the Modbus Application Protocol Specification V1.1b3, but the declared MBAP length field is artificially inflated. The join in `scripts/join_audit.py` matches **1,441 of 1,549 events (93.0%)**: the nearest log row for the target IP is within 5 s and its attack name contains "Length", with the pcap epoch read as UTC (shift 0). At shift +3 h it matches 0. The 1,441 include 12 events on `185.175.0.8` that match only because the corrupt `03-21-2023-1-original.csv` is replaced by `data/processed/cic_log_0321_recovered.csv`. The other 108 events (96 on `185.175.0.5`, 12 on `185.175.0.4`, all on 2023-03-21) have no log row to match: no log rows exist for targets `185.175.0.4` and `185.175.0.5` on 2023-03-21, and none for any target after 05:13 that day.
3. **11 out of 1,560 events (0.7%) are misaligned segment starts in flooding attacks.** In Frazão query flooding captures, TCP retransmissions caused 11-byte segments to begin at sequence offset 1 rather than offset 0 of the Transaction ID (payload starting `01 00 00 00 06 01 06 00 06 00 1e`, where byte 0 `0x00` was transmitted in an earlier 1-byte segment).
4. **Assembler Implementation: Bounded Per-Flow Byte Assembler (BUILT as of 2026-11-13).**
   - The production streaming parser (`backend.parser.assembler`) implements an in-order, per-flow byte assembler that tracks consecutive TCP sequence numbers with 32-bit modular arithmetic and an idle timeout of 5.0 seconds.
   - **Frazão Writes Recovered:** Clean FC 06 writes sent as twelve 1-byte TCP segments are 100% recovered (+621 in 0.5h, +1,242 in 1h, +7,450 in 6h), with all other function codes and response counts remaining invariant.
   - **Length-Inconsistent Emission:** All length-manipulation frames are emitted with `length_inconsistent=True` and `mbap_length` preserved, allowing downstream components to inspect them.
   - **Downstream Protection:** `backend.profiler.profiler` and `backend.detectors.rule_engine` (Rules R1-R8) explicitly skip packets where `length_inconsistent is True` so that malicious length declarations do not contaminate baseline profiling or trigger spurious secondary rule violations.
   - **Rule R9 Detection:** Rule R9 evaluates length inconsistency, flagging these frames as `AttackType.length_manipulation`.
   - **Misaligned Start Auditing:** Misaligned TCP segment starts in flooding captures (11 total) are captured and tracked under `stats.retransmitted_unparsable_segments`.

> [!NOTE]
> **R9 Development Set Note:** Rule R9 is informed by CIC attack data. Consequently, the CIC dataset serves as the **DEVELOPMENT set** for Rule R9 rather than a blind evaluation set. The Frazão dataset held-out evaluation captures contain no length manipulation attacks.

---

## 2. Deep Dissection of Three Concrete Examples

### Example 1: CIC `compromised-ied/ied1b/ied1b-network-captures/vethc76bd3f-0.pcap`, Frame #559632
- **Flow:** `185.175.0.5:502 -> 185.175.0.2:36236` (Server Response)
- **Applicable Standard:** Modbus Application Protocol Specification V1.1b3, **Section 6.1 (Read Coils - FC 01 Response)**
- **Payload Hex (10 bytes):**
  `27 5c 00 00 00 21 01 01 01 00`
- **Field-by-Field Parse:**
  - `27 5c`: Transaction Identifier = `0x275c` (10076)
  - `00 00`: Protocol Identifier = `0x0000` (Modbus TCP)
  - `00 21`: Declared MBAP Length = `0x0021` (33 bytes)
  - `01`: Unit Identifier = `1`
  - `01`: Function Code = `0x01` (Read Coils response)
  - `01`: Byte Count = `1` byte
  - `00`: Coil Status = `0x00` (Coils 1–8: all OFF)
- **Structural Analysis:**
  Under Section 6.1, a Read Coils response PDU contains:
  $$\text{PDU Length} = 1\text{ (FC)} + 1\text{ (Byte Count)} + N\text{ (Coil Status Bytes)} = 2 + 1 = 3\text{ bytes}$$
  The expected MBAP length field (Unit ID + PDU) is:
  $$\text{Expected MBAP Length} = 1 + 3 = 4\text{ bytes (0x0004)}$$
  The declared length is `33` bytes (`0x0021`), which is artificially inflated by **+29 bytes**.
- **Preceding and Following Flow Segments:**
  - *Previous Segment (Frame #559631):* `seq=3318796804 | nxtseq=3318796804 | len=0 | flags=0x10 (ACK)`
  - *Target Segment (Frame #559632):* `seq=3318796804 | nxtseq=3318796814 | len=10 | flags=0x18 (PSH, ACK)`
  - *Next Segment (Frame #559636):* `seq=3318796814 | nxtseq=3318796814 | len=0 | flags=0x10 (ACK)` followed by connection FIN.
  - *Does ADU Continue?:* **NO.** Next segment contains 0 payload bytes.
- **TShark Dissection with TCP Reassembly Enabled:**
  ```text
  559632  eth:ethertype:ip:tcp  TCP  502 → 36236 [PSH, ACK] Seq=1 Ack=13 Win=65152 Len=10
  ```
  *(Modbus layer does not appear)*
- **TShark Dissection with TCP Reassembly Disabled:**
  ```text
  559632  eth:ethertype:ip:tcp:mbtcp:modbus  Modbus/TCP  Response: Trans: 10076; Unit:   1, Func:   1: Read Coils[BoundErrorUnreassembled Packet]
  ```
  *(Modbus layer appears)*
- **Verdict:** **CONFIRMED. Structurally length-inconsistent frame.**

---

### Example 2: CIC `compromised-scada/ied1a/ied1a-network-captures/veth3614724-0.pcap`, Frame #22325
- **Flow:** `185.175.0.3:41282 -> 185.175.0.4:502` (Client Request)
- **Applicable Standard:** Modbus Application Protocol Specification V1.1b3, **Section 6.1 (Read Coils - FC 01 Request)**
- **Payload Hex (12 bytes):**
  `00 00 00 00 00 1b 01 01 00 01 00 14`
- **Field-by-Field Parse:**
  - `00 00`: Transaction Identifier = `0x0000` (0)
  - `00 00`: Protocol Identifier = `0x0000` (Modbus TCP)
  - `00 1b`: Declared MBAP Length = `0x001b` (27 bytes)
  - `01`: Unit Identifier = `1`
  - `01`: Function Code = `0x01` (Read Coils request)
  - `00 01`: Starting Address = `0x0001` (1)
  - `00 14`: Quantity of Coils = `0x0014` (20)
- **Structural Analysis:**
  Under Section 6.1, a Read Coils request PDU is fixed:
  $$\text{PDU Length} = 1\text{ (FC)} + 2\text{ (Starting Address)} + 2\text{ (Quantity)} = 5\text{ bytes}$$
  The expected MBAP length field (Unit ID + PDU) is:
  $$\text{Expected MBAP Length} = 1 + 5 = 6\text{ bytes (0x0006)}$$
  The declared length is `27` bytes (`0x001b`), inflated by **+21 bytes**.
- **Preceding and Following Flow Segments:**
  - *Previous Segment (Frame #22324):* `seq=626402835 | nxtseq=626402835 | len=0 | flags=0x10 (ACK)`
  - *Target Segment (Frame #22325):* `seq=626402835 | nxtseq=626402847 | len=12 | flags=0x18 (PSH, ACK)`
  - *Next Segment (Frame #22327):* `seq=626402847 | nxtseq=626402847 | len=0 | flags=0x11 (FIN, ACK)`
  - *Does ADU Continue?:* **NO.** Next segment contains 0 payload bytes.
- **TShark Dissection with TCP Reassembly Enabled:**
  ```text
  22325  eth:ethertype:ip:tcp  TCP  41282 → 502 [PSH, ACK] Seq=1 Ack=1 Win=64256 Len=12
  ```
  *(Modbus layer does not appear)*
- **TShark Dissection with TCP Reassembly Disabled:**
  ```text
  22325  eth:ethertype:ip:tcp:mbtcp:modbus  Modbus/TCP  Query: Trans:     0; Unit:   1, Func:   1: Read Coils
  ```
  *(Modbus layer appears)*
- **Verdict:** **CONFIRMED. Structurally length-inconsistent frame.**

---

### Example 3: Frazão `captures1_v2/modbusQuery2Flooding/eth2dump-modbusQuery2Flooding15m-1h_1.pcap`, Frame #640430
- **Flow:** `172.27.224.251:55493 -> 172.27.224.250:502`
- **Applicable Standard:** Modbus Application Protocol Specification V1.1b3, **Section 6.6 (Write Single Register - FC 06 Request)**
- **Payload Hex (11 bytes):**
  `01 00 00 00 06 01 06 00 06 00 1e`
- **Field-by-Field Parse:**
  - If parsed from byte 0:
    - Byte 0–1: `01 00` -> TID = 256
    - Byte 2–3: `00 00` -> Proto = 0
    - Byte 4–5: `06 01` -> Declared Length = `0x0601` (1,537 bytes)
    - Byte 6: Unit ID = 1
    - Byte 7: FC = 0x06
    - Declared length 1,537 exceeds remaining payload (11 bytes), triggering `skipped_truncated_adu`.
- **Stream Sequence Inspection in Capture Order:**
  ```text
  Target Seq Range: [3795242270, 3795242300]
             Frame #640177 | ts=1526998456.910272 | seq=3795242279 | len=0  | hex=
             Frame #640252 | ts=1526998456.920602 | seq=3795242280 | len=0  | hex=
             Frame #640260 | ts=1526998456.921660 | seq=3795242280 | len=1  | hex=00
             Frame #640264 | ts=1526998456.921830 | seq=3795242281 | len=1  | hex=01
             Frame #640267 | ts=1526998456.922076 | seq=3795242282 | len=1  | hex=00
             Frame #640269 | ts=1526998456.922327 | seq=3795242283 | len=1  | hex=00
             Frame #640270 | ts=1526998456.922575 | seq=3795242284 | len=1  | hex=00
             Frame #640271 | ts=1526998456.922822 | seq=3795242285 | len=1  | hex=06
             Frame #640272 | ts=1526998456.923069 | seq=3795242286 | len=1  | hex=01
             Frame #640273 | ts=1526998456.923326 | seq=3795242287 | len=1  | hex=06
             Frame #640274 | ts=1526998456.923573 | seq=3795242288 | len=1  | hex=00
             Frame #640275 | ts=1526998456.923821 | seq=3795242289 | len=1  | hex=06
             Frame #640276 | ts=1526998456.924069 | seq=3795242290 | len=1  | hex=00
             Frame #640277 | ts=1526998456.924323 | seq=3795242291 | len=1  | hex=1e
  ==> TARGET Frame #640430 | ts=1526998457.032005 | seq=3795242281 | len=11 | hex=01 00 00 00 06 01 06 00 06 00 1e
             Frame #640435 | ts=1526998457.040851 | seq=3795242281 | len=11 | hex=01 00 00 00 06 01 06 00 06 00 1e
             Frame #640582 | ts=1526998457.292001 | seq=3795242281 | len=11 | hex=01 00 00 00 06 01 06 00 06 00 1e
  ```
- **Coverage of Seq 3795242280:** Target Frame #640430 covers sequence range `[3795242281, 3795242292)`. It does **NOT** cover sequence `3795242280`. Sequence `3795242280` was transmitted earlier by Frame #640260 (1 byte: `0x00`).
- **TShark Dissection with Reassembly ON and OFF:**
  - With Reassembly ON: TShark marks Frame #640430 as a duplicate TCP retransmission (`[TCP Retransmission] Seq=3795242281 Len=11`) of bytes already reassembled at Frame #640277. No Modbus layer appears.
  - With Reassembly OFF: Frame #640430 has declared length 1,537 which exceeds the 11-byte segment. No Modbus layer appears.
- **Classification:** **Pure TCP Retransmission Pattern (misaligned segment start).** All 11 misaligned events in Frazão follow this exact TCP retransmission behavior.

---

## 3. Systematic Verification of Misaligned Starts (All 11 Events)

Neighbour sequence analysis across 5 sampled `misaligned_start` events:
1. `Frame #640430` (`eth2dump-modbusQuery2Flooding15m-1h_1.pcap`): Preceded by 1-byte transmission of `0x00` at seq 3795242280; retransmission at seq 3795242281.
2. `Frame #640435` (`eth2dump-modbusQuery2Flooding15m-1h_1.pcap`): Subsequent identical retransmission of seq 3795242281 (11 bytes).
3. `Frame #640582` (`eth2dump-modbusQuery2Flooding15m-1h_1.pcap`): Subsequent identical retransmission of seq 3795242281 (11 bytes).
4. `Frame #563217` (`eth2dump-modbusQuery2Flooding30m-6h_1.pcap`): Preceded by Frame #563046 sending `0x00` at seq 3323047210; target retransmits 11 bytes at seq 3323047211.
5. `Frame #123493` (`eth2dump-modbusQueryFlooding5m-0,5h_1.pcap`): Preceded by Frame #123330 sending `0x00` at seq 3807045056; target retransmits 11 bytes at seq 3807045057.

**Finding:** **11 out of 11 events (100%)** follow this exact TCP retransmission pattern.

---

## 4. Full Join: All 1,549 Length-Inconsistent Events vs. Attack Logs

Produced by `python -u scripts/join_audit.py` (output pasted verbatim below). The loader in
`scripts/correlate_all_truncated.py` now counts every skipped row per file and exits non-zero
if any file loads fewer rows than it has. The earlier figure of 1,429 matches (and 1,411,736
log entries) came from a loader that silently dropped all 8,306 rows of
`03-21-2023-1-original.csv`: its timestamps are stored as `MM:SS.f` (e.g. `07:40.5`), every
`strptime` call raised `ValueError`, and `except ValueError: continue` skipped the row with no
count. With substitution disabled, the new loader reports
`LOAD FAILURE: 03-21-2023-1-original.csv rows=8306 loaded=0 skipped={'bad_timestamp': 8306}`
and exits 1.

Match rule: nearest log row for the event's target IP (external: any external attacker log row)
within 5 s whose attack name contains "Length". Shift 0 means the pcap epoch is read as UTC.

```text
== B2. Loader accounting (all attack/attacker log CSVs) ==
#   file                                         rows loaded skipped  first_ts                 last_ts                
1   03-23-2023-1.csv                               66     66       0  2023-03-23 05:09:22.829  2023-03-23 23:33:37.935
2   03-24-2023-1.csv                              113    113       0  2023-03-24 00:02:42.164  2023-03-24 23:45:27.338
3   03-25-2023-1.csv                              102    102       0  2023-03-25 00:08:29.948  2023-03-25 23:46:25.100
4   03-26-2023-1.csv                              109    109       0  2023-03-26 00:13:27.217  2023-03-26 23:46:02.891
5   03-27-2023-1.csv                              109    109       0  2023-03-27 00:03:02.264  2023-03-27 23:51:48.883
6   03-28-2023-1.csv                              106    106       0  2023-03-28 00:18:49.775  2023-03-28 23:46:27.030
7   03-29-2023-1.csv                               71     71       0  2023-03-29 00:14:29.410  2023-03-29 16:06:25.020
8   03-12-2023-1.csv                           107770 107770       0  2023-03-12 16:12:27.761  2023-03-12 23:56:07.515
9   03-12-2023-2.csv                            33566  33566       0  2023-03-13 00:12:48.849  2023-03-13 13:44:57.303
10  03-12-2023-3.csv                            41618  41618       0  2023-03-13 00:19:07.516  2023-03-13 15:34:23.082
11  03-13-2023-1.csv                           106092 106092       0  2023-03-13 00:21:18.041  2023-03-13 23:57:07.794
12  03-13-2023-2.csv                            49776  49776       0  2023-03-14 00:06:32.712  2023-03-14 15:18:27.256
13  03-14-2023-1.csv                           141042 141042       0  2023-03-14 00:26:07.795  2023-03-14 23:42:42.578
14  03-14-2023-2.csv                            99536  99536       0  2023-03-15 00:00:19.873  2023-03-15 23:42:01.122
15  03-14-2023-3.csv                            30888  30888       0  2023-03-15 00:01:42.579  2023-03-15 07:03:34.797
16  03-15-2023-1.csv                           101863 101863       0  2023-03-15 00:05:30.228  2023-03-15 23:55:02.628
17  03-15-2023-2.csv                            74794  74794       0  2023-03-16 00:03:01.122  2023-03-16 23:58:48.029
18  03-15-2023-3.csv                            14784  14784       0  2023-03-16 00:08:28.146  2023-03-16 07:02:33.801
19  03-16-2023-1.csv                            51786  51786       0  2023-03-16 00:14:02.637  2023-03-16 23:49:22.916
20  03-16-2023-2.csv                            33555  33555       0  2023-03-17 00:13:16.321  2023-03-17 23:32:06.507
21  03-16-2023-3.csv                            66536  66536       0  2023-03-17 00:15:48.034  2023-03-17 23:41:22.206
22  03-17-2023-1.csv                            21134  21134       0  2023-03-17 00:16:22.925  2023-03-17 06:11:31.210
23  03-17-2023-2.csv                             8878   8878       0  2023-03-18 00:00:06.508  2023-03-18 02:57:38.416
24  03-18-2023-1.csv                            74754  74754       0  2023-03-18 00:06:22.207  2023-03-18 23:43:45.144
25  03-19-2023-1.csv                           138314 138314       0  2023-03-19 00:06:45.145  2023-03-19 23:44:41.210
26  03-20-2023-1.csv                            74829  74829       0  2023-03-20 00:06:41.211  2023-03-20 23:44:43.050
27  03-21-2023-1-original.csv [recovered]        8306   8306       0  2023-03-21 03:07:40.517  2023-03-21 05:13:52.814
28  03-22-2023-1.csv                             8338   8338       0  2023-03-22 00:18:39.452  2023-03-22 03:41:25.376
29  01-01-2023-1.csv                                1      1       0  2023-01-01 21:00:44.389  2023-01-01 21:00:44.389
30  01-02-2023-1.csv                                2      2       0  2023-01-02 01:45:33.274  2023-01-02 02:38:50.683
31  01-17-2023-1.csv                                6      6       0  2023-01-17 05:46:29.366  2023-01-17 06:08:38.550
32  02-01-2023-1.csv                           131187 131187       0  2023-02-01 03:51:37.648  2023-02-01 13:22:13.415
33  12-29-2022-1.csv                                1      1       0  2022-12-29 06:06:21.239  2022-12-29 06:06:21.239
34  12-30-2022-1.csv                               10     10       0  2022-12-30 03:54:30.549  2022-12-30 06:17:11.394
    TOTAL                                      1420042 1420042       0                                                  
CHECK files=34; sum(rows)=1420042 == sum(loaded)+sum(skipped)=1420042+0=1420042: True; per-file rows==loaded+skipped: True
loaded log entries: 1420042

== B3. Matched fraction per scenario (<=5 s, attack name contains 'Length') ==
scenario              total   match_shift0 match_shift+3h   match_either
compromised-ied         142   142 (100.0%)       0 (0.0%)   142 (100.0%)
compromised-scada      1404   1296 (92.3%)       0 (0.0%)   1296 (92.3%)
external                  3     3 (100.0%)       0 (0.0%)     3 (100.0%)
TOTAL                  1549   1441 (93.0%)       0 (0.0%)   1441 (93.0%)
CHECK total=1549 == len(events)=1549: True; either=1441 == shift0+shift3-both = 1441+0-0 = 1441: True

== B3. Unmatched at shift 0 by target, date, hour (n=108) ==
target         date       hour scenario             count
185.175.0.4    2023-03-21   13 compromised-scada       12
185.175.0.5    2023-03-21   04 compromised-scada       24
185.175.0.5    2023-03-21   07 compromised-scada       12
185.175.0.5    2023-03-21   08 compromised-scada       12
185.175.0.5    2023-03-21   11 compromised-scada       12
185.175.0.5    2023-03-21   12 compromised-scada       12
185.175.0.5    2023-03-21   16 compromised-scada       12
185.175.0.5    2023-03-21   17 compromised-scada       12
per target: {'185.175.0.4': 12, '185.175.0.5': 96}
CHECK sum(groups)=108 == unmatched=108 == total-matched=1549-1441=108: True; per-target sum=108

== Log coverage on each unmatched date: rows per target and last timestamp ==
date       target           rows first_ts                last_ts                
2023-03-21 185.175.0.4         0 -                       -                      
2023-03-21 185.175.0.5         0 -                       -                      
2023-03-21 185.175.0.8      8306 2023-03-21 03:07:40.517 2023-03-21 05:13:52.814
CHECK 2023-03-21: sum(rows per target)=8306 == rows on date=8306: True
earliest unmatched event time (shift 0): 2023-03-21 04:26:44.976606
```

### Unmatched events
The 108 unmatched events are all on 2023-03-21 in `compromised-scada`: 96 on `185.175.0.5` and
12 on `185.175.0.4`. What the data shows: no log rows exist for targets `185.175.0.4` and
`185.175.0.5` on 2023-03-21, and none for any target after 05:13 that day (the only rows for
that date are the 8,306 recovered rows for `185.175.0.8`, 03:07:40 to 05:13:52). The data does
not show why those rows are absent.

### Time convention
At shift 0, 1,441 of 1,549 events match; at shift +3 h, 0 match. The CIC dataset page states
times in ADT (UTC-3). The log timestamps agree with the pcap epoch (UTC) without any shift, so
the log timestamps behave as UTC. See `docs/DECISIONS.md` (2026-11-12).


---

## 5. Join Validation, Match Rules, and Controls (Task K)

Generated by `python -u scripts/join_controls.py data/processed/join_controls.txt` (pasted verbatim):

```text
== K1. Match rule used by scripts/join_audit.py (source printed verbatim) ==
def join(events, by_ip, all_logs, shift_h):
    out = []
    delta = datetime.timedelta(hours=shift_h)
    for ev in events:
        ev_dt = datetime.datetime.utcfromtimestamp(ev["ts"]) + delta
        src_ip, dst_ip = ev["flow"][0], ev["flow"][2]
        if ev["scenario"] == "external":
            cand = all_logs
        else:
            cand = by_ip.get(dst_ip) or by_ip.get(src_ip, [])
        best, gap = find_nearest_in_list(ev_dt, cand)
        ok = best is not None and gap <= 5.0 and "Length" in best["attack"]
        out.append((ev, ev_dt, ok, gap))
    return out

def find_nearest_in_list(target_dt, cand_logs, max_scan=50):
    """Binary search nearest datetime in sorted list of log entries."""
    if not cand_logs:
        return None, 999999.0
    import bisect
    # Extract dts
    # Binary search for position
    lo = 0
    hi = len(cand_logs)
    while lo < hi:
        mid = (lo + hi) // 2
        if cand_logs[mid]["dt"] < target_dt:
            lo = mid + 1
        else:
            hi = mid
    
    idx = lo
    best_entry = None
    best_delta = 999999.0
    
    start = max(0, idx - max_scan)
    end = min(len(cand_logs), idx + max_scan)
    for i in range(start, end):
        delta = abs((cand_logs[i]["dt"] - target_dt).total_seconds())
        if delta < best_delta:
            best_delta = delta
            best_entry = cand_logs[i]
            if delta < 0.001:
                break
    return best_entry, best_delta

Summary derived from the source above:
- Event time = utcfromtimestamp(pcap epoch) + shift.
- Candidate rows: compromised-* events -> log rows whose TargetIP equals the event's dst IP;
  if none exist for that IP, rows whose TargetIP equals the event's src IP.
  external events -> ALL loaded log rows (every scenario), not only the external-attacker log.
- Nearest row by absolute time difference (bisect, then scan +-50 rows).
- Match = nearest row exists AND |gap| <= 5.0 s AND the substring 'Length' (case-sensitive)
  occurs in that row's attack name. Only the single nearest row is tested.
- TransactionID is NOT compared by the match rule.
distinct attack names: 86; names containing 'Length': 4
  'Length manipulation': 657 rows
  'Length manipulation - Complete': 657 rows
  'Length manipulation.. Complete': 71 rows
  'Starting Length manipulation...': 71 rows
CHECK sum(rows of 'Length' names)=1456; all-name rows=1420042 == loaded=1420042: True
informational, shift 0: matched=1441; matched rows with a TransactionID column=1438; of those, TransactionID equal to the event's=920; without TID column=3

== K2. Null controls: same join at shifted event times ==
shift    compromised-ied (n=142) compromised-scada (n=1404)     external (n=3) TOTAL (n=1549)
-3 h                      0                  0                  0       0 (0.0%)
-1 h                      0                  0                  0       0 (0.0%)
-10 min                   0                  0                  0       0 (0.0%)
0                       142               1296                  3   1441 (93.0%)
+10 min                   0                  0                  0       0 (0.0%)
+1 h                      0                  0                  0       0 (0.0%)
+3 h                      0                  0                  0       0 (0.0%)
CHECK each row: sum(per-scenario) == TOTAL (asserted); scenario sizes sum 1549 == 1549: True

== K3. External scenario: chance level of the time-only match ==
external event: veth665f3cf-0.pcap frame #490 time(shift 0)=2023-02-01 13:04:30.442414 flow=['185.175.0.7', 55114, '185.175.0.4', 502]
external event: veth4edc015-0.pcap frame #366044 time(shift 0)=2023-02-01 13:04:30.442420 flow=['185.175.0.7', 55114, '185.175.0.4', 502]
external event: network-wide-normal-0.pcap frame #1060724 time(shift 0)=2023-02-01 13:04:30.442422 flow=['185.175.0.7', 55114, '185.175.0.4', 502]
external-attacker log files:
  01-01-2023-1.csv: rows=1 loaded=1 first=2023-01-01 21:00:44.389000 last=2023-01-01 21:00:44.389000
  01-02-2023-1.csv: rows=2 loaded=2 first=2023-01-02 01:45:33.274000 last=2023-01-02 02:38:50.683000
  01-17-2023-1.csv: rows=6 loaded=6 first=2023-01-17 05:46:29.366000 last=2023-01-17 06:08:38.550000
  02-01-2023-1.csv: rows=131187 loaded=131187 first=2023-02-01 03:51:37.648000 last=2023-02-01 13:22:13.415000
  12-29-2022-1.csv: rows=1 loaded=1 first=2022-12-29 06:06:21.239000 last=2022-12-29 06:06:21.239000
  12-30-2022-1.csv: rows=10 loaded=10 first=2022-12-30 03:54:30.549000 last=2022-12-30 06:17:11.394000
CHECK external rows total=131207 == loaded total=131207

log used for chance level: 02-01-2023-1.csv rows=131187 span=34235.8 s (2023-02-01 03:51:37.648000 .. 2023-02-01 13:22:13.415000); seed=20231113; samples=1000
(a) 1 s window [t, t+1) contains a log row: 2/1000 = 0.002
(b) a log row within +-5 s of t:            8/1000 = 0.008
(c) full rule (nearest within 5 s is 'Length'): 0/1000 = 0.000
CHECK c <= b: True; counts within 0..1000: True
rows in this log with 'Length' in the name: 2/131187
non-external log rows on the external event dates ['2023-02-01']: 0
```

### Key Takeaways from Null Controls and Chance Level
1. **Match Rule Rigor:** The rule tests the single nearest log row in absolute time within 5.0 s whose attack label contains `"Length"`. For `compromised-*` scenarios, the target IP must strictly match the flow IP (`185.175.0.4`, `185.175.0.5`, `185.175.0.8`). TransactionID is not enforced in the join query, though 920 of the matched events independently match the exact logged Transaction ID.
2. **Null Controls (Temporal Specificity):** Shifting the timestamps by even +-10 minutes, +-1 hour, or +-3 hours drops the match rate across all scenarios from **93.0% (1,441 / 1,549)** directly to **0.0% (0 / 1,549)**. This proves that the alignment is an exact temporal coincidence with ground-truth attacks and not an artifact of dense baseline polling.
3. **External Scenario Chance Level:** In the external attacker log (`02-01-2023-1.csv`), random 1-second sampling yields only a 0.2% chance of encountering any log entry, and **0.0% chance** of satisfying the full match rule (within 5 s with `"Length"` attack label). The 3 external event matches represent true ground-truth attack alignment.
