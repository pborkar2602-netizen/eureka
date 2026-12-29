# Corpus Census Report

**Generated:** 2026-11-08  
**Scope:** Complete census of all PCAP captures across the CIC Modbus 2023 dataset and the Frazão et al. dataset.  
**Execution Command:** `python scripts/corpus_census.py`  
**Execution Runtime:** 1,246.70 seconds (~20.78 minutes) across 3 worker processes (4-core host).  
**Output Dataset:** `data/processed/corpus_census.csv` (git-ignored, 310 records).  

---

## 1. Corpus Summary Totals

| Metric | CIC Modbus 2023 | Frazão et al. | Combined Corpus |
|---|---|---|---|
| **Total PCAP Files** | 170 | 140 | 310 |
| **Total Packets Processed** | 174,723,458 | 53,090,926 | 227,814,384 |
| **Total Size on Disk** | 15,650,015,783 bytes (14.5752 GiB) | 4,483,593,561 bytes (4.1757 GiB) | 20,133,609,344 bytes (18.7509 GiB) |
| **Parsed Modbus ADUs** | 30,796,788 | 11,291,084 | 42,087,872 |
| **Mean ADUs / Packet Ratio** | 0.1763 | 0.2127 | 0.1847 |
| **Distinct Modbus Source IPs** | 6 | 7 | 13 |

---

## 2. Packet Count Cross-Check (Task B.4)

- **CIC Modbus 2023:** Cross-checked every PCAP packet count against `data/processed/cic_pcap_index.csv`.  
  **Result:** **100% MATCH** across all 170 files (0 discrepancies).
- **Frazão et al.:** Cross-checked every PCAP packet count against `E:\Wireshark\capinfos.exe -c -T -m`.  
  **Result:** **100% MATCH** across all 140 files (0 discrepancies).

---

## 3. Breakdown by Dataset & Scenario (Task B.5)

### A. CIC Modbus 2023 Scenarios

#### 1. `benign` (62 files)
- **Packets:** 67,651,642 | **Parsed ADUs:** 12,434,439 | **ADU/Pkt Ratio:** 0.1838
- **Skip Breakdown:**
  - `non_ip`: 170,794
  - `non_tcp`: 4,396
  - `non_502`: 1,153,153
  - `empty_payload`: 53,888,860
  - `short_mbap`: 0
  - `bad_proto`: 0
  - `trunc_adu`: 0
- **Function Code Distribution:** FC 01: 4,932,729 | FC 02: 2,466,320 | FC 03: 2,521,345 | FC 04: 2,466,527 | FC 05: 12,576 | FC 06: 34,942
- **Distinct Source IPs (4):** `185.175.0.3`, `185.175.0.4`, `185.175.0.5`, `185.175.0.8`

#### 2. `compromised-ied` (43 files)
- **Packets:** 42,143,688 | **Parsed ADUs:** 6,698,984 | **ADU/Pkt Ratio:** 0.1590
- **Skip Breakdown:**
  - `non_ip`: 75,358
  - `non_tcp`: 2,404
  - `non_502`: 5,242,371
  - `empty_payload`: 30,126,129
  - `short_mbap`: 90
  - `bad_proto`: 0
  - `trunc_adu`: 142
- **Function Code Distribution:** FC 01: 2,669,914 | FC 02: 1,333,850 | FC 03: 1,333,136 | FC 04: 1,333,140 | FC 05: 6,452 | FC 06: 22,492
- **Distinct Source IPs (4):** `185.175.0.2`, `185.175.0.4`, `185.175.0.5`, `185.175.0.8`

#### 3. `compromised-scada` (57 files)
- **Packets:** 59,795,925 | **Parsed ADUs:** 10,817,010 | **ADU/Pkt Ratio:** 0.1809
- **Skip Breakdown:**
  - `non_ip`: 77,110
  - `non_tcp`: 3,053
  - `non_502`: 2,169,293
  - `empty_payload`: 46,760,498
  - `short_mbap`: 1,452
  - `bad_proto`: 0
  - `trunc_adu`: 1,404
- **Function Code Distribution:** FC 01: 3,428,988 | FC 02: 1,720,922 | FC 03: 1,846,858 | FC 04: 1,722,652 | FC 05: 1,666,407 | FC 06: 27,530 | Exception 0x81: 315 | Exception 0x82: 173 | Exception 0x83: 161 | Exception 0x84: 152 | Exception 0x85: 402,852
- **Distinct Source IPs (4):** `185.175.0.3`, `185.175.0.4`, `185.175.0.5`, `185.175.0.8`

#### 4. `external` (8 files)
- **Packets:** 5,132,203 | **Parsed ADUs:** 846,355 | **ADU/Pkt Ratio:** 0.1649
- **Skip Breakdown:**
  - `non_ip`: 7,525
  - `non_tcp`: 224
  - `non_502`: 45,845
  - `empty_payload`: 4,232,317
  - `short_mbap`: 0
  - `bad_proto`: 0
  - `trunc_adu`: 3
- **Function Code Distribution:** FC 01: 259,061 | FC 02: 129,586 | FC 03: 129,621 | FC 04: 129,667 | FC 05: 197,412 | FC 06: 1,008
- **Distinct Source IPs (5):** `185.175.0.3`, `185.175.0.4`, `185.175.0.5`, `185.175.0.7`, `185.175.0.8`

---

### B. Frazão et al. Scenarios

#### 1. `clean` (3 files)
- **Packets:** 535,422 | **Parsed ADUs:** 180,061 | **ADU/Pkt Ratio:** 0.3363
- **Skip Breakdown:**
  - `non_ip`: 41,228
  - `non_tcp`: 4,996
  - `non_502`: 0
  - `empty_payload`: 197,530
  - `short_mbap`: 111,756
  - `bad_proto`: 0
  - `trunc_adu`: 0
- **Function Code Distribution:** FC 03: 170,748 | FC 06: 9,313
- **Distinct Source IPs (2):** `172.27.224.250`, `172.27.224.70`

#### 2. `mitm` (11 files)
- **Packets:** 2,069,563 | **Parsed ADUs:** 701,408 | **ADU/Pkt Ratio:** 0.3389
- **Skip Breakdown:**
  - `non_ip`: 144,299
  - `non_tcp`: 11,487
  - `non_502`: 0
  - `empty_payload`: 773,570
  - `short_mbap`: 439,439
  - `bad_proto`: 0
  - `trunc_adu`: 0
- **Function Code Distribution:** FC 03: 664,788 | FC 06: 36,620
- **Distinct Source IPs (2):** `172.27.224.250`, `172.27.224.70`

#### 3. `modbusQuery2Flooding` (15 files)
- **Packets:** 8,833,453 | **Parsed ADUs:** 1,817,391 | **ADU/Pkt Ratio:** 0.2057
- **Skip Breakdown:**
  - `non_ip`: 375,313
  - `non_tcp`: 37,372
  - `non_502`: 283,970
  - `empty_payload`: 5,135,075
  - `short_mbap`: 1,149,585
  - `bad_proto`: 35,987
  - `trunc_adu`: 6
- **Function Code Distribution:** FC 02: 96 | FC 03: 1,722,112 | FC 06: 95,105 | FC 17: 32 | FC 43: 14 | FC 90: 12 | FC 126: 2 | Exception 0x91: 16 | Exception 0xAB: 1 | Exception 0xFE: 1
- **Distinct Source IPs (5):** `172.27.224.250`, `172.27.224.251`, `172.27.224.50`, `172.27.224.55`, `172.27.224.70`

#### 4. `modbusQueryFlooding` (37 files)
- **Packets:** 17,754,860 | **Parsed ADUs:** 3,284,940 | **ADU/Pkt Ratio:** 0.1850
- **Skip Breakdown:**
  - `non_ip`: 648,089
  - `non_tcp`: 47,456
  - `non_502`: 0
  - `empty_payload`: 11,743,389
  - `short_mbap`: 2,032,357
  - `bad_proto`: 24
  - `trunc_adu`: 5
- **Function Code Distribution:** FC 03: 1,543,558 | FC 06: 1,741,382
- **Distinct Source IPs (5):** `172.27.224.250`, `172.27.224.251`, `172.27.224.50`, `172.27.224.70`, `172.27.224.80`

#### 5. `pingFloodDDoS` (37 files)
- **Packets:** 13,691,123 | **Parsed ADUs:** 2,876,665 | **ADU/Pkt Ratio:** 0.2101
- **Skip Breakdown:**
  - `non_ip`: 674,339
  - `non_tcp`: 4,461,348
  - `non_502`: 252,727
  - `empty_payload`: 3,395,700
  - `short_mbap`: 2,033,195
  - `bad_proto`: 32
  - `trunc_adu`: 0
- **Function Code Distribution:** FC 03: 2,707,313 | FC 06: 169,340 | FC 43: 8 | FC 90: 4
- **Distinct Source IPs (3):** `172.27.224.250`, `172.27.224.70`, `172.27.224.99`

#### 6. `tcpSYNFloodDDoS` (37 files)
- **Packets:** 10,206,505 | **Parsed ADUs:** 2,430,619 | **ADU/Pkt Ratio:** 0.2381
- **Skip Breakdown:**
  - `non_ip`: 659,238
  - `non_tcp`: 62,105
  - `non_502`: 920,076
  - `empty_payload`: 3,265,112
  - `short_mbap`: 1,975,975
  - `bad_proto`: 895,641
  - `trunc_adu`: 0
- **Function Code Distribution:** FC 02: 96 | FC 03: 2,275,518 | FC 06: 154,926 | FC 17: 32 | FC 43: 15 | FC 90: 12 | FC 126: 2 | Exception 0x91: 16 | Exception 0xAB: 1 | Exception 0xFE: 1
- **Distinct Source IPs (6):** `172.27.224.250`, `172.27.224.251`, `172.27.224.50`, `172.27.224.55`, `172.27.224.70`, `172.27.224.99`

---

## 4. Special Categories Listing

### 1. Files with 0 ADUs (10 Total, all in CIC Modbus 2023)
All 10 captures were taken on virtual network interfaces attached to central-agent nodes:
1. `attack/compromised-ied/central-agent/central-agent-network-captures/vethffb308b-0.pcap` (550,065 pkts; Top Ports: 1099: 343,818; 58678: 179,771)
2. `attack/compromised-ied/central-agent/central-agent-network-captures/vethffb308b-1.pcap` (554,552 pkts; Top Ports: 1099: 347,883; 58678: 180,593)
3. `attack/compromised-ied/central-agent/central-agent-network-captures/vethffb308b-2.pcap` (550,232 pkts; Top Ports: 1099: 342,705; 58678: 184,316)
4. `attack/compromised-ied/central-agent/central-agent-network-captures/vethffb308b-3.pcap` (551,137 pkts; Top Ports: 1099: 343,299; 58678: 184,126)
5. `attack/compromised-ied/central-agent/central-agent-network-captures/vethffb308b-4.pcap` (451,699 pkts; Top Ports: 1099: 282,321; 58678: 147,263)
6. `attack/compromised-scada/central-agent/central-agent-network-captures/vethffb308b-0.pcap` (582,554 pkts; Top Ports: 1099: 375,378; 50844: 14,823)
7. `attack/compromised-scada/central-agent/central-agent-network-captures/vethffb308b-1.pcap` (172,056 pkts; Top Ports: 1099: 110,099; 39106: 28,137)
8. `attack/compromised-scada/substation-wide-capture/substation-0.pcap` (164 pkts; Top Ports: 1099: 90; 57120: 8)
9. `attack/external/central-agent/central-agent-network-capture/veth460b141-0.pcap` (17,618 pkts; Top Ports: 1099: 10,079; 60958: 744)
10. `benign/central-agent/central-agent-network-capture/veth460b141-normal.pcap` (573,382 pkts; Top Ports: 1099: 325,402; 45478: 3,713)

### 2. Files with `skipped_truncated_adu > 0` (84 Total)
- **CIC (79 files):** Primarily in `compromised-scada` (51 files), `compromised-ied` (25 files), and `external` (3 files). 1,549 of the 1,560 truncated events are single-segment frames whose declared MBAP length is larger than the PDU they carry (length manipulation); see `docs/TRUNCATED_ADUS.md`.
- **Frazão (5 files):** `captures1_v2/modbusQuery2Flooding/eth2dump-modbusQuery2Flooding15m-1h_1.pcap` (3), `captures1_v2/modbusQuery2Flooding/eth2dump-modbusQuery2Flooding30m-6h_1.pcap` (3), `captures1_v2/modbusQueryFlooding/eth2dump-modbusQueryFlooding5m-0,5h_1.pcap` (3), `captures2/modbusQueryFlooding/eth2dump-modbusQueryFlooding15m-0,5h_1.pcap` (1), `captures3/modbusQueryFlooding/eth2dump-modbusQueryFlooding15m-0,5h_1.pcap` (1).

### 3. Files with `skipped_bad_protocol_id > 0` (51 Total, all in Frazão)
- **CIC:** 0 files.
- **Frazão:** 51 files, predominantly in `tcpSYNFloodDDoS` (34 files with up to 179,879 bad protocol ID packets) and `modbusQuery2Flooding` (4 files with up to 35,977 bad protocol ID packets). Occurs when random payload packets target destination port 502 with `protocol_id != 0`.

---

## 5. Zero-ADU CIC File Analysis (`vethffb308b-0.pcap`) (Task C)

- **File Location:** `E:\MODBUS\Modbus Dataset\Modbus Dataset\attack\compromised-ied\central-agent\central-agent-network-captures\vethffb308b-0.pcap`
- **TShark Conversation Output:** `tshark -r <file> -q -z conv,tcp` confirmed 484,319 frames exchanged between `185.175.0.2:58678` and `185.175.0.6:1099` (TCP port 1099).
- **TShark Modbus Filter:** `tshark -r <file> -Y "mbtcp"` matched **0** frames.
- **Modbus Presence:** Wireshark decodes the port 1099 traffic as Java RMI (Remote Method Invocation) Continuation frames. Only 1 packet in the entire capture targets port 502 (`185.175.0.2:49222 -> 185.175.0.5:502 [SYN]`), with no payload and no response. There is **no Modbus payload** on port 502 or on any other port.

---

## 6. Field-Level TShark Parity Comparison (Task D)

Executed `scripts/compare_tshark.py --mode field` on two candidate captures with $\ge 1,000$ ADUs:

1. **`compromised-scada`:** `vethc76bd3f-7.pcap`
   - Total TShark Frames Decoded: **32,186**
   - Total Native Parser Frames Decoded: **32,186**
   - Total Frames Joined by Key: **32,186**
   - Mismatches: `transaction_id`: 0, `unit_id`: 0, `function_code`: 0, `start_address`: 0, `quantity`: 0
   - **Result:** **100% agreement**.

2. **`compromised-ied`:** `vethc76bd3f-5.pcap`
   - Total TShark Frames Decoded: **42,874**
   - Total Native Parser Frames Decoded: **42,874**
   - Total Frames Joined by Key: **42,874**
   - Mismatches: `transaction_id`: 0, `unit_id`: 0, `function_code`: 0, `start_address`: 0, `quantity`: 0
   - **Result:** **100% agreement**.

---

## 7. Throughput Benchmark on Highest ADU Density File (Task E)

- **Target File:** `data/raw/frazao/captures1_v2/modbusQueryFlooding/eth2dump-modbusQueryFlooding30m-1h_1.pcap`
- **File Size:** 32,817,194 bytes (31.30 MB)
- **Total Packets Processed:** 407,414
- **Parsed Modbus ADUs:** 172,401
- **ADU / Packet Ratio:** 0.423159 (highest in the entire corpus)
- **Wall-Clock Time:** 4.3850 seconds
- **Throughput:** **92,910.9 packets/second**

---

## 8. Verification of Prior Claims (Task F)

1. **Claim: 7,452 1-byte packets are TCP keep-alives:**
   - Command: `tshark -r eth2dump-clean-0,5h_1.pcap -Y "tcp.analysis.keep_alive"`
   - Output: `Count: 0`.
   - Inspection: The 7,452 packets carry TCP flags `0x18` (`PSH, ACK`) and application payload bytes `0x00`, `0x06`, `0x01`, `0x1e`, `0x1f`. Standard TCP keep-alives (RFC 1122 §4.2.3.6) use `ACK` without `PSH` and out-of-order `SEQ = SND.NXT - 1`. The claim is **empirically refuted**; the packets are unverified application byte fragments and are correctly skipped under `skipped_short_mbap`.
2. **Claim: Libpcap magic numbers in global file header:**
   - Source: `https://www.tcpdump.org/manpages/pcap-savefile.5.html` and libpcap header `pcap/pcap.h`:
     - `0xa1b2c3d4`: Standard Big-Endian, microsecond timestamp resolution (`TCPDUMP_MAGIC`)
     - `0xd4c3b2a1`: Standard Little-Endian, microsecond timestamp resolution
     - `0xa1b23c4d`: Nanosecond Big-Endian, nanosecond timestamp resolution (`NSEC_TCPDUMP_MAGIC`)
     - `0x4d3cb2a1`: Nanosecond Little-Endian, nanosecond timestamp resolution
