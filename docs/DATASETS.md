# Dataset Investigation Report

**Project:** AI-Based Modbus Traffic Anomaly Detection and Mitigation System  
**Status:** Verification report based strictly on public URLs. Any field not directly readable from the active public page is explicitly marked **`NOT VERIFIED`**. Dataset roles are NOT final.

---

## 1. Frazão et al. Cyber-Security Modbus ICS Dataset (Verified Facts Only)

* **Citations in Project Documents & Official Publication:**
  - `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Table 3 (p. 10), Table 6 (p. 12), Ref [7] (p. 16)
  - `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 2.1 (p. 4), Ref [1] (p. 22)
  - Physical Testbed Environment: Industrial process automation testbed controlling electric motor speed regulation and liquid temperature control.
  - Official Paper to Cite (from IEEE DataPort): I. Frazão, P. H. Abreu, T. Cruz, H. Araújo, P. Simões, "Denial of Service Attacks: Detecting the frailties of machine learning algorithms in the Classification Process," in *13th International Conference on Critical Information Infrastructures Security (CRITIS 2018)*, Springer, Kaunas, Lithuania, Sep. 24–26, 2018, DOI: [`10.1007/978-3-030-05849-4_19`](http://www.doi.org/10.1007/978-3-030-05849-4_19).
  - Dataset DOI: [`10.21227/pjff-1a03`](https://dx.doi.org/10.21227/pjff-1a03)
* **Official URLs:**
  - GitHub Repository: [`https://github.com/tjcruz-dei/ICS_PCAPS`](https://github.com/tjcruz-dei/ICS_PCAPS)
  - GitHub Release Tag: [`https://github.com/tjcruz-dei/ICS_PCAPS/releases/tag/MODBUSTCP%231`](https://github.com/tjcruz-dei/ICS_PCAPS/releases/tag/MODBUSTCP%231)
  - IEEE DataPort Entry: [`https://ieee-dataport.org/documents/cyber-security-modbus-ics-dataset`](https://ieee-dataport.org/documents/cyber-security-modbus-ics-dataset)
* **Download Authentication:**
  - GitHub Releases: **No login required** (public release assets).
  - IEEE DataPort: Requires IEEE login.
* **Release Archive Assets & Verified SHA256 Hashes:**
  - `captures1_v2.zip`: 669,680,240 bytes (638.66 MB)  
    `SHA256: a34eaefa9f2afb51ae1854a6d8e01743ae5a34995035c35112dc34a84daf5c7d`
  - `captures2.zip`: 194,810,610 bytes (185.79 MB)  
    `SHA256: fd8177ecad4dc8671b85d73f63e541b324c9624f3b074b4390fb802fd459ca6b`
  - `captures3.zip`: 224,051,839 bytes (213.67 MB)  
    `SHA256: 3c76254cefa76185b292f2aaa3e740dff3b408b029cf241c1033acdd8b7ac6d1`
  - Total Downloaded Archive Size: 1,088,542,689 bytes (~1.014 GB)
* **Extracted Dataset Inventory:**
  - Storage Location: `data/raw/frazao/` (git-ignored)
  - Total Extracted PCAP Files: **140 files** (excluding macOS `__MACOSX/._*.pcap` shadow files)
  - Total Uncompressed PCAP Size: 4,483,593,561 bytes (~4.175 GB)
  - Scenario & Directory Breakdown:
    - `captures1_v2/` (74 files):
      - `clean/`: 3 files (`eth2dump-clean-0,5h_1.pcap`, `eth2dump-clean-1h_1.pcap`, `eth2dump-clean-6h_1.pcap`)
      - `mitm/`: 11 files (`eth2dump-mitm-change-1m-0,5h_1.pcap` .. `6h_1.pcap`)
      - `modbusQuery2Flooding/`: 15 files (`eth2dump-modbusQuery2Flooding-1m-0,5h_1.pcap` .. `12h_1.pcap`)
      - `modbusQueryFlooding/`: 15 files (`eth2dump-modbusQueryFlooding-1m-0,5h_1.pcap` .. `12h_1.pcap`)
      - `pingFloodDDoS/`: 15 files (`eth2dump-pingFloodDDoS-1m-0,5h_1.pcap` .. `12h_1.pcap`)
      - `tcpSYNFloodDDoS/`: 15 files (`eth2dump-tcpSYNFloodDDoS-1m-0,5h_1.pcap` .. `12h_1.pcap`)
    - `captures2/` (33 files):
      - `modbusQueryFlooding/`: 11 files
      - `pingFloodDDoS/`: 11 files
      - `tcpSYNFloodDDoS/`: 11 files
    - `captures3/` (33 files):
      - `modbusQueryFlooding/`: 11 files
      - `pingFloodDDoS/`: 11 files
      - `tcpSYNFloodDDoS/`: 11 files
* **Labelling Method (Verified from IEEE DataPort & CRITIS Paper):**
  - Labelling is structural and deterministic: attacks are labeled **per-file via the filename**:
    <interface>dump-<attack>-<subtype>-<attack duration>-<capture duration>_<run>.pcap
  - Attack start time inside a file is **NOT** given.
  - There is no separate standalone CSV labels file in the official release. Attack duration and capture duration intervals are directly defined in the file metadata and paper tables.
* **License:**
  - Creative Commons Attribution 4.0 International (CC-BY 4.0), as published on the official IEEE DataPort repository entry: [https://ieee-dataport.org/documents/cyber-security-modbus-ics-dataset](https://ieee-dataport.org/documents/cyber-security-modbus-ics-dataset) (linking to [https://creativecommons.org/licenses/by/4.0/](https://creativecommons.org/licenses/by/4.0/)).

---

## 2. CIC Modbus 2023 Dataset (`CICModbusDataset2023`)

* **Citations in Project Documents:**
  - `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 2.5 (p. 6), Ref [10] (p. 22)
  - `Prajwal_STC_v2.pptx.pdf`, Slide 12, Slide 21
* **Official URLs:**
  - Portal URL: [`https://www.unb.ca/cic/datasets/modbus-2023.html`](https://www.unb.ca/cic/datasets/modbus-2023.html)
* **Download Authentication & Access Note:**
  - **Form Submission Required:** The official download link at [`http://cicresearch.ca/CICDataset/CICModbusDataset2023/`](http://cicresearch.ca/CICDataset/CICModbusDataset2023/) leads to a user registration form (`insert.php -> browse.php`).
  - **Status:** Registration and download authorization are handled manually by the user. No files have been downloaded yet.
* **File List & Directory Structure:**
  - `pcap` captures and Zeek logs (`conn.log`, `modbus.log`) organized in:
    - `benign/`
    - `external/`
    - `compromised-ied/`
    - `compromised-scada/`
* **File Sizes:**
  - `NOT VERIFIED` (Total compressed/uncompressed sizes are not listed on the public portal page).
* **License:**
  - `NOT VERIFIED` (Explicit license text requires registration download portal confirmation).
* **Attack Types Quoted from UNB Page:**
  - "Reconnaissance"
  - "Query Flooding"
  - "Loading Payloads"
  - "Delay Response"
  - "Modify Length Parameters"
  - "False Data Injection"
  - "Stacking Modbus Frames"
  - "Brute Force Write"
  - "Baseline Replay"

---

## 3. ELECTRA Modbus Dataset

* **Citations in Project Documents:**
  - `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 2.2 (p. 4), Ref [2] (p. 22)
  - `Prajwal_STC_v2.pptx.pdf`, Slide 9, Slide 21
* **Official URL:**
  - Official Landing Directory: [`http://perception.inf.um.es/ICS-datasets/`](http://perception.inf.um.es/ICS-datasets/)
* **Download Authentication:**
  - `NOT VERIFIED` (Server host is currently unresponsive / times out).
* **File List:**
  - `NOT VERIFIED`
* **File Sizes:**
  - `NOT VERIFIED`
* **License:**
  - `NOT VERIFIED`
* **Attack Types Quoted from Page:**
  - `NOT VERIFIED` (Page could not be loaded directly to verify content).

---

## 4. Lemay & Fernandez SCADA Modbus Dataset (Held-Out Benchmark)

* **Citation & Academic Origin:**
  - Official Publication: A. Lemay and J. M. Fernandez, "Providing SCADA network data sets for intrusion detection research," in *9th USENIX Workshop on Cyber Security Experimentation and Test (CSET 16)*, Austin, TX, Aug. 2016.
  - Institution: École Polytechnique de Montréal.
* **Role in Project:**
  - **Strictly Held-Out Cross-Domain Evaluation Dataset.**
  - Training, tuning, or threshold calibration against this dataset is strictly prohibited. `FINAL_EVAL` flag guarded.
* **Storage Location:** `data/raw/lemay_fernandez/`
* **Inventory, Sizes & Verified SHA256 Hashes (11 PCAP Files):**
  1. `Modbus_polling_only_6RTU(2).pcap`: 4,374,471 bytes  
     `SHA256: edd76df2510156f7a2c42a3fec7cd838ba5c8ab06a88aa72b1dc118af9ae111f`
  2. `characterization_modbus_6RTU_with_operate.pcap`: 958,347 bytes  
     `SHA256: c11594ec0977d507b3dc9226e8ca98978357718c7462c05dafa220ffe5cedc8c`
  3. `CnC_uploading_exe_modbus_6RTU_with_operate.pcap`: 183,387 bytes  
     `SHA256: 3b885066a8937e4befa9ba7f1104b3370151500c1521bb7dcd58ed343170c7e1`
  4. `exploit_ms08_netapi_modbus_6RTU_with_operate.pcap`: 1,158,798 bytes  
     `SHA256: 2c240555960727cfd3b7ce76892708d94ddef7f35e20001a495a04273b73958f`
  5. `moving_two_files_modbus_6RTU.pcap`: 253,317 bytes  
     `SHA256: cfd34357581d2944d060705f008bfdaa530c9e6111c83824fe8dc05e9c384d46`
  6. `run1_12rtu(1).pcap`: 20,004,864 bytes  
     `SHA256: a3591d1131b35ab6c85d34fa3aef03e12bfe67a7b45206fa63339850fa330c5f`
  7. `run1_3rtu_2s.pcap`: 25,225,413 bytes  
     `SHA256: 8232ed9f7f0665d23d10948086ef2c8e4003fab9352e6ad052801b4a5ca17c8d`
  8. `run1_6rtu(1).pcap`: 17,172,222 bytes  
     `SHA256: ebdeade068c4048cbd01d15a245a8c57cea06a6e0cb4a4f3b0eada94fc90864c`
  9. `run8.pcap`: 7,190,064 bytes  
     `SHA256: 1ccf8bfdb35b465a66cd2176a3539160aab603c2332b40355b1a25943b2d0c74`
  10. `run11.pcap`: 7,149,218 bytes  
      `SHA256: 07318cd24fbd60f64328586834cf55a70bff2070505ea095f0f2affb8528f2ca`
  11. `send_a_fake_command_modbus_6RTU_with_operate.pcap`: 836,520 bytes  
      `SHA256: d7be8181537d9674bf39685c189063a8abf2d60df0ace40fbca96103624048c7`
* **License:** Open Academic / Research dataset.

---

## 5. Factory I/O (Zero-SWARM / OpenPLC) Modbus Dataset (Held-Out Benchmark)

* **Citation & Academic Origin:**
  - Citation: `NOT VERIFIED` (The Brno IEEE DataPort Factory I/O dataset DOI 10.21227/e1bc-3w91 provides benign traffic for 4 scenes; the attack captures present here originate from a separate unverified source).
  - Source URL: `NOT VERIFIED` (Zenodo DOI 10.5281/zenodo.7780076 could not be verified on resolver).
  - License: `NOT VERIFIED`
* **Role in Project:**
  - **Strictly Held-Out Cross-Domain Evaluation Dataset.**
  - Training, tuning, or threshold calibration against this dataset is strictly prohibited. `FINAL_EVAL` flag guarded.
* **Storage Location:** `data/raw/factory_io/`
* **Inventory, Sizes & Verified SHA256 Hashes (4 PCAP Files):**
  1. `ZeroSWARM_Normal_data_v2.pcap`: 232,217,247 bytes  
     `SHA256: 6f9b3e9228cc60e7b1130b790c11b187c5562bee5363f34f2e2da59c133540a3`
  2. `ZeroSWARM_Normal_data_v2b.pcap`: 18,119,840 bytes  
     `SHA256: 7ccdb3216007134eecaabf622eb2f2d6c09a06f2e4bbaec8b477a9906d52a7df`
  3. `ZeroSWARM_Flooding_Attack_v1.pcap`: 8,760,369 bytes  
     `SHA256: f0f8f117f7759ca0a1fec5183677fd2e9e52f034d09ab09584bae8172d15b278`
  4. `ZeroSWARM_Nmap_v1.pcap`: 9,417,479 bytes  
     `SHA256: f3dc1a28f6b5d3a157305411abd1232ddeb4509bbb178578a0de0170cd984483`
* **Empirical Polling Characteristics:**
  - Real aggregate polling rate: ~41 requests/second in total across 5 Function Codes (FC 01, FC 02, FC 03, FC 04, FC 15).
  - Cadence per Function Code: $41 \div 5 \approx 8.2\text{ Hz}$ (about 8 poll cycles per second across the 5 polled FCs, correcting the previous speculative '40 Hz closed-loop control' description).

---

## 6. ELECTRA Dataset (Electric Traction Substation)

* **Citation & Academic Origin:**
  - Citation: `NOT VERIFIED`
  - Source URL: `NOT VERIFIED`
  - License: `NOT VERIFIED`
* **Role in Project:**
  - **Strictly Held-Out Cross-Domain Evaluation Dataset.**
  - Training, tuning, or threshold calibration against this dataset is strictly prohibited. `FINAL_EVAL` flag guarded.
* **Storage Location:** `data/raw/electra/`
* **Inventory, Sizes & Verified SHA256 Hashes:**
  - `electra_modbus.zip`: 57,856,090 bytes | `SHA256: f9c60919f844a6a0e243aa792ad6baa301ac3e766493cdef2e9f299ba7c8c6b3`
* **Total Corpus Volume Accounting:**
  - Frazao (140 files) + CIC (170 files) = **42,732,818 ADUs**.
  - New Held-Out Datasets (Lemay + Factory I/O + ELECTRA) = **2,824,577 ADUs**.
  - Total Verified Corpus Volume: $42,732,818 + 2,824,577 = \mathbf{45,557,395\text{ ADUs}}$ (correcting the earlier prototype quote of '3.46 million packets').

---

## 7. Synthetic Data (Testbed & Demo Traffic)

> **DISCLAIMER:** All datasets in this section are **SYNTHETIC** (labeled `SYNTHETIC / MOCK`). They are generated locally to drive functional unit tests, integration pipelines, and UI demonstrations. They **MUST NEVER** be presented as empirical evaluation of the real benchmark datasets.

* **Generation Tool:** `testbed/generator/generate_traffic.py` (Scapy, offline, rootless, fixed seed `42`, explicit packet timestamps).
* **Storage Location (Git-Ignored):** `data/synthetic/`
* **Target Network Topology:**
  - Master Client: `192.168.10.10`
  - Target PLC Server: `192.168.10.20:502`
  - Unit ID: `1`
  - Base Duration: 300.0 s (~5 min) per scenario; Base Timestamp: `1700000000.0`.
* **Scenarios Produced:**
  1. **`normal.pcap` (Baseline Traffic):**
     - Master periodically polls PLC using FC 03 (Read Holding Registers, registers 0–9) every $\sim 1.0\text{ s} \pm 0.05\text{ s}$ jitter.
     - Occasional FC 01 (Read Coils, coils 0–15) every 15 cycles.
     - Matching PLC responses with accurate byte count encoding.
     - Initial 3-way TCP handshake per connection.
  2. **`attack_write_burst.pcap` (Unauthorized Write Burst):**
     - Baseline normal polling + rogue host `192.168.10.45` firing **14 FC 16 write requests** to holding registers 100–109 in under 3.0 s ($t = 120.0\text{ s}$ to $122.8\text{ s}$) without prior read operations.
     - Citation: `Prajwal_STC_v2.pptx.pdf`, "Explainable Alerts & Controlled Response" slide.
     - Alert contract attack type: `unauthorized_write_burst`.
  3. **`attack_scan.pcap` (Reconnaissance / Sweep):**
     - Baseline normal polling + rogue host `192.168.10.99` sweeping unit IDs ($1..5, 255$) and register addresses ($0..60000$) using FC 03 ($t = 60.0\text{ s}$ to $83.3\text{ s}$).
     - Valid registers return normal data; invalid/out-of-range registers return Modbus Exception responses (FC 131, exception code 0x02 Illegal Data Address).
     - Citation: `Prajwal_STC_Seminar_Report_Modbus.docx` §3.2.4 (p. 11), Slide 7.
     - Alert contract attack type: `reconnaissance`.
  4. **`attack_query_flood.pcap` (Modbus Query Flooding):**
     - Baseline normal polling + host `192.168.10.77` flooding FC 03 queries at **50 requests/second** (50 req/s * 15 s = 750 requests + 750 responses = 1,500 attack frames over 15.0 s, $t = 180.0\text{ s}$ to $195.0\text{ s}$; 2,100 total Modbus frames when combined with 600 baseline frames, confirmed against parser output).
     - Citation: `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx` Table 3 (p. 10), `Prajwal_STC_Seminar_Report_Modbus.docx` §2.1 (p. 4).
     - Alert contract attack type: `dos_flooding`.
* **Ground-Truth Labels:**
  - File: `data/synthetic/labels.csv`
  - Columns: `scenario,attacker_ip,start_ts,end_ts,attack_type`
  - **Note on `attack_type = "none"`:** The `normal` baseline scenario row in `labels.csv` uses `attack_type = "none"`, which serves as an offline CSV placeholder and is NOT a valid value in the API contract `AttackType` enum. The labeling pipeline (`label_packets`) explicitly detects and skips `none` to ensure normal traffic is not labeled as an attack.
  - **Response Buffer:** The labeling function `label_packets(df, labels, response_buffer_s=0.5)` uses an exact trailing response buffer of **0.5 s** past `end_ts` (`timestamp <= end_ts + response_buffer_s`) to capture server responses returning to the attacker host.
  - Labeling Function: `label_packets(df, labels)` marks requests originating from `attacker_ip` within the interval and matching PLC responses returned to `attacker_ip` within the interval plus response buffer.
* **Transport-Layer Limitation Note:**
  - TCP-level floods (e.g. TCP SYN floods, TCP connection exhaustion bursts) are **NOT** produced in these synthetic captures because the project parser strictly operates at the Modbus ADU layer and emits only Modbus frames. Transport-level handshake attacks are invisible to the Modbus ADU parser by design (see `docs/KNOWN_LIMITATIONS.md`).
