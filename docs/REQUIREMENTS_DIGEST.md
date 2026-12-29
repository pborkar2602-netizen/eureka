# Requirements Digest: AI-Based Modbus Traffic Anomaly Detection and Mitigation System

**Academic Year:** 2026–2027  
**Department:** Computer Science and Business Systems, JSPM’s Rajarshi Shahu College of Engineering (RSCOE), Tathawade, Pune  
**Project Group:** Group No. 6  
**Team Members:** Aarya Kashikar (CB053 / RBT24CB053), Jamila Neemuchwala (CB042 / RBT24CB042), Shivraj Mahadik (CB057 / RBT24CB057), Prajwal Borkar (CB046 / RBT24CB046)  
**Project Guide & Batch Coordinator:** Prof. Kirti Deshpande  
**Head of Department:** Dr. K. P. Moholkar  

---

## 1. Aim, Problem Statement, and Objectives

### 1.1 Aim
* **Document Citation:** `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Section 1.2 (Page 4)
* **Definition:** "To design, implement and evaluate an AI-Based Modbus Traffic Anomaly Detection and Mitigation System that combines rule-based, machine-learning and protocol-state (FSM) detection, explains each alert using a Modbus knowledge base, and demonstrates controlled isolation of an anomalous source in a simulated OT environment."

### 1.2 Problem Statement
* **Document Citations:**
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Section 1.1 (Page 4)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 1.3 (Page 2)
  * `Modbus_Anomaly_Detection_Seminar_Redesigned-2.pdf`, Slide 5 & Slide 14
  * `Prajwal_STC_v2.pptx.pdf`, Slide 6 & Slide 15
* **Definition:** Modbus (TCP/RTU) is widely deployed in legacy and modern OT/ICS networks (PLCs, sensors, actuators, HMIs, and SCADA systems), but it transmits commands, function codes, and register values in plaintext without authentication or encryption. Any host on the network can issue unauthorized read/write commands, manipulate industrial processes, and conduct attacks (device spoofing, default register probing, replay, function-code misuse, denial of service / TCP exhaustion). Existing defense solutions are either signature-based (e.g., Snort, Suricata), which cannot detect unknown or zero-day attacks, or closed, costly commercial platforms (Nozomi, Claroty, Dragos) that lack transparency and cannot be acquired by SMEs or academic labs. Hence, there is an urgent need for an affordable, transparent, protocol-aware system that detects anomalies via hybrid analysis (rules, ML, protocol-state FSM), provides explainable alerts via a Modbus knowledge base, and safely mitigates threats via simulated source isolation.

### 1.3 Objectives
* **Document Citations:**
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Section 1.3 (Pages 4–5)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 1.3 (Pages 2–3)
  * `Modbus_Anomaly_Detection_Seminar_Redesigned-2.pdf`, Slide 14
  * `Prajwal_STC_v2.pptx.pdf`, Slide 15
* **Specific Objectives:**
  1. **Automated Traffic Processing:** Ingest and parse Modbus TCP/RTU traffic from offline PCAP files and live traffic sources (passive SPAN/mirror mode and active inline tap mode). Decode MBAP header and PDU fields: Unit ID, Function Code, Register Addresses, Data Payload, Transaction ID, and packet timing.
  2. **Behavioral Profiling:** Build device-specific statistical baselines for individual PLCs and master-slave communication pairs, profiling polling intervals/frequencies, function code distributions, register access ranges, and communication timing.
  3. **Hybrid Detection Engine:** Design, implement, and compare three complementary detection paradigms running concurrently:
     - Rule-based detection (known protocol violations, unauthorized masters, protected register writes, broadcast abuse).
     - Machine-learning-based detection (supervised classification of known attacks and unsupervised outlier detection for statistical baseline deviations).
     - Protocol-state-aware FSM detection (finite-state machine tracking valid Modbus request-response pairs and transition sequences to catch sequence violations and replays).
  4. **Knowledge-Based Classification & Explainability:** Compile a curated Modbus knowledge base mapping anomalies and attack scenarios (reconnaissance, replay, false data injection, function-code misuse, TCP exhaustion) to produce human-readable explanations, contextual evidence, and severity scores (Severity, Confidence, Risk).
  5. **Real-Time Visualization & Controlled Mitigation:** Provide a real-time SOC-style monitoring dashboard displaying traffic streams, engine verdicts, and explainable alerts, integrated with a proof-of-concept (PoC) automated/operator-approved source isolation mechanism in a simulated OT environment.

---

## 2. Scope: In Scope vs. Out of Scope

* **Document Citations:**
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Section 1.4 (Page 5) & Section 7.3 (Page 14)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 1.4 (Table 1.2, Page 3)
  * `Modbus_Anomaly_Detection_Seminar_Redesigned-2.pdf`, Slide 14
  * `Prajwal_STC_v2.pptx.pdf`, Slide 15

### 2.1 Within Scope
1. **Modbus TCP & Simulated Modbus RTU:** Modbus TCP natively, plus Modbus RTU supported via serial-to-TCP gateway emulation or software simulation.
2. **Dual Ingestion Modes:** Offline PCAP file upload/replay and live traffic monitoring (passive SPAN/mirror port and active inline tap).
3. **Deep Packet Parsing & Feature Extraction:** Decoding MBAP and PDU fields; extracting polling frequencies, function-code histograms, register ranges, inter-packet arrival times, and master-slave pairing.
4. **Device-Specific Behavioral Profiling:** Learning distinct normal profiles per PLC/client rather than a single network-wide threshold.
5. **Multi-Layer Hybrid Detection:** Concurrent execution of Rule Engine, ML Engine, and Protocol-State FSM Engine.
6. **Modbus-Specific Anomaly Classification:** Categorizing incidents (reconnaissance/scanning, unauthorized write bursts, false data injection, replay, DoS/TCP exhaustion).
7. **Explainable Alerts:** Generating human-readable context, evidence strings, and multidimensional severity/confidence scoring.
8. **Real-Time Dashboard:** Interactive visual interface for SOC operators and analysts.
9. **Controlled Source Isolation (PoC):** Demonstrating network-level quarantine/blocking of offending sources exclusively in a simulated/lab OT environment.
10. **Benchmark Evaluation:** Evaluating models on public datasets and synthetic testbed traffic using documented metrics.
11. **Open-Source & Laptop-Deployable:** Reproducible deployment on standard laptop/workstation hardware using open-source tools and Docker.

### 2.2 Explicitly Out of Scope
1. **Live Production Industrial Network Deployment:** No deployment on operational power grids, water plants, or real chemical factories.
2. **Automatic Blocking on Critical Infrastructure:** No automated firewall blocking on live critical physical infrastructure (to prevent accidental shutdown from false positives).
3. **Direct Physical Control of Real PLCs:** No proprietary backplane control of physical Siemens, Rockwell, or Schneider PLCs.
4. **Safety Certification / SIL Guarantees:** No formal safety-instrumented system (SIS) certifications (IEC 61508 / IEC 62443 compliance guarantees).
5. **Other Industrial Protocols:** Full protocol stacks for DNP3, IEC 61850, PROFINET, EtherNet/IP, and OPC UA are explicitly out of scope for the core prototype (reserved for future scope).
6. **Enterprise Firewall / SIEM Replacement:** Not intended to replace enterprise SIEMs (Splunk, QRadar) or commercial OT firewalls.
7. **Guaranteed Detection of All Zero-Day Attacks:** No claim of 100% zero-day coverage.
8. **Large-Scale Multi-Plant Fleet Management:** Distributed multi-site management is out of scope.
9. **Production-Grade Active Defense Hardware:** Hardware-based physical bus disruption devices or inline hardware bypass switches.

---

## 3. Deliverables Promised by the Team

* **Document Citations:**
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Section 5.3 (Pages 11–12) & Section 7.1 (Table 8, Page 14)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 1.3 (Page 3) & Section 7 (Page 21)
  * `Prajwal_STC_v2.pptx.pdf`, Slide 25 & Slide 29

The team committed to the following explicit deliverables:
1. **Working Prototype / Software Application:**
   - Full end-to-end software pipeline: Traffic Ingestion (PCAP + Live), Modbus Parser, Baseline Profiler, Rule Engine, ML Engine, FSM Engine, Fusion Scorer, Knowledge Base Mapper, and PoC Source Isolation.
2. **Web Application (Real-Time Dashboard):**
   - Web-based user interface displaying live Modbus traffic streams, anomaly feeds, explainable alert dialogs, baseline health, and simulated isolation controls.
3. **AI/ML Models & Artifacts:**
   - Trained supervised classifiers (e.g., Random Forest, XGBoost) and unsupervised detectors (e.g., Isolation Forest, Autoencoder), serialized model files, and custom Python FSM logic.
4. **Dataset Artifacts:**
   - Curated Modbus attack/benign testbed traffic PCAPs/CSVs, synthetic traffic generator scripts, and the structured Modbus Knowledge Base (JSON/YAML/SQLite).
5. **Comparative Evaluation Report:**
   - Empirical performance report benchmarking Rule-Based vs. ML-Based vs. FSM-Based vs. Hybrid Ensemble across documented metrics (Accuracy, Precision, Recall, F1-score, Latency, FPR).
6. **Research / Survey Paper Draft:**
   - Academic publication manuscript synthesizing the literature review, research gaps, proposed hybrid architecture, and empirical experimental results.
7. **Technical Documentation & Setup Package:**
   - Complete architectural specifications, API contracts, one-command reproducible run scripts (`docker-compose` / setup scripts), test suites, and README.

*(Note: Synopsis Section 5.3 explicitly marks Mobile Application, Hardware Prototype, and separate printed User Manual as NOT delivered / unchecked).*

---

## 4. Architecture and Modules as Described in Documents

* **Document Citations:**
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Section 3.1–3.3 (Pages 8–9, Figure 1, Table 2)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 3.2 (Pages 10–14, Figures 3.1, 3.2, 3.3, 3.4)
  * `Modbus_Anomaly_Detection_Seminar_Redesigned-2.pdf`, Slide 16
  * `Prajwal_STC_v2.pptx.pdf`, Slides 17, 18, 19, 20

The system architecture follows a three-layer hierarchy:

```
+-----------------------------------------------------------------------------------+
|                           1. DATA ACQUISITION LAYER                               |
|  - Traffic Sources: PCAP Uploads / Live Mirrored Traffic (SPAN / Inline Tap)       |
|  - Capture & Filtering Tooling: Scapy / Tshark / Wireshark                         |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                               2. ANALYSIS LAYER                                   |
|  - Modbus TCP/RTU Parser: Decodes Unit ID, Function Code, Register Addresses,     |
|    Transaction ID, Timing, and Payload                                            |
|  - Baseline Profiler: Device-specific normal behavior modeling (polling intervals, |
|    FC distribution, register access bounds, client-server relationships)           |
|  - Tri-Engine Concurrent Detection:                                               |
|    [A] Rule-Based Engine (misuse rules, illegal FCs, unauthorized master, limits)  |
|    [B] ML-Based Engine (supervised RF/XGBoost + unsupervised Isolation Forest)     |
|    [C] Protocol-State FSM Engine (request-response pairing, state transition graph) |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                      3. DECISION AND PRESENTATION LAYER                           |
|  - Anomaly Fusion & Scoring: Multi-engine consensus -> Severity, Confidence, Risk |
|  - Modbus Knowledge Base: Maps signatures/deviations to human-readable explanations|
|  - FastAPI Backend & WebSocket Hub: Async stream distribution & SQLite/Postgres DB |
|  - Real-Time SOC Dashboard: Live packet feed, alerts, explainable modals, controls |
|  - Response Module (PoC): Simulated source isolation / IP quarantine              |
+-----------------------------------------------------------------------------------+
```

### Major Functional Modules:
1. **Module 1: Traffic Capture & Parsing Module**
   - Ingests `.pcap` files or binds to physical/virtual interfaces.
   - Decodes MBAP (Transaction ID, Protocol ID, Length, Unit ID) and PDU (Function Code, Data/Register offsets, Byte count, Values).
2. **Module 2: Baseline Profiling Module**
   - Operates in learning mode (e.g., initial calibration window/grace period).
   - Generates statistical baselines per client-server pair: expected polling frequencies, permitted function codes, valid register address windows.
3. **Module 3: Rule-Based Detection Engine**
   - High-speed deterministic inspection against known misuse rules: reserved/illegal function codes, out-of-bounds register addresses, writes from unlisted IPs, broadcast write abuse.
4. **Module 4: ML-Based Detection Engine**
   - Feature vector generation over packet windows: packet size, inter-packet delay, process time, function code distribution, register write entropy.
   - Classification via supervised models (Random Forest, XGBoost) and anomaly detection via unsupervised models (Isolation Forest / Autoencoder).
5. **Module 5: Protocol-State-Aware FSM Engine**
   - State machine modeling client-server transactions: validates that every response corresponds to a pending request with matching Transaction ID/Unit ID/Function Code, enforces valid request-response transitions, and flags orphan responses or out-of-sequence commands.
6. **Module 6: Anomaly Fusion & Scoring Engine**
   - Combines verdicts from the three engines. Calculates multi-factor scores: Severity (impact of affected register/function code), Confidence (agreement among engines), and Composite Risk Score.
7. **Module 7: Modbus Knowledge Base & Explainer**
   - Curated reference catalog of Modbus function codes (01, 02, 03, 04, 05, 06, 15, 16, diagnostics), attack taxonomies, and remediation advice. Formulates clear English explanations for each alert.
8. **Module 8: Backend API & Real-Time Streaming (FastAPI + WebSockets)**
   - Manages state, session control (PCAP playback vs. live capture), persistence of alerts and packet logs, and pushes real-time event frames via WebSockets.
9. **Module 9: Interactive Dashboard (Frontend)**
   - Dark SOC-themed UI providing real-time telemetry, live packet inspection, alert feeds with expandable explainability drawers, and system topology.
10. **Module 10: Response & Mitigation Module (PoC)**
    - Provides interactive and automated controls to isolate or quarantine the offending IP address in software/simulated firewall tables without impacting benign industrial nodes.

---

## 5. Detection Methods: Detailed Documented Specifications

* **Document Citations:**
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Section 3.1 & 3.3 (Pages 8–9)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 3.1 & 3.2.3 (Pages 9–11)
  * `Prajwal_STC_v2.pptx.pdf`, Slide 4, Slide 7, Slide 18, Slide 19

### 5.1 Rule-Based Detection Engine
- **Purpose:** Fast, deterministic catch of known protocol violations and misuse with zero false negatives for explicit policy breaches.
- **Documented Checks:**
  1. *Illegal / Unsupported Function Codes:* Codes outside standard Modbus specifications or outside device configuration (e.g., diagnostic/restart codes sent to field PLCs).
  2. *Unauthorized Master / Client IP:* Write requests originating from IP addresses not in the provisioned master whitelist.
  3. *Protected Register Violation:* Write attempts to read-only registers or safety-critical register addresses.
  4. *Broadcast Abuse:* Write requests directed to Unit ID 0 / broadcast address beyond established thresholds.
  5. *Malformed Packet / Header Length Anomalies:* Mismatches between MBAP length header and actual TCP payload length.

### 5.2 Machine-Learning-Based Detection Engine
- **Purpose:** Discover statistical deviations and complex multivariate attack patterns that bypass static rule checks.
- **Documented Algorithms:**
  - *Supervised Classification:* Random Forest, XGBoost (for classifying attack types like DoS, TCP exhaustion, reconnaissance, and FDI).
  - *Unsupervised Outlier Detection:* Isolation Forest, Autoencoder (for anomaly scoring against learned normal baseline when unlabelled).
- **Documented Feature Set (from Ghosh et al. 2023, Dobrády et al. 2026, Amer et al. 2025):**
  1. Packet size / frame length
  2. Inter-packet arrival time / delay (IPD)
  3. Packet processing time / round-trip response time (PPT)
  4. Modbus function code value
  5. Protocol overhead / MBAP length
  6. Register address and value / payload entropy
  7. Connection frequency / rate of SYN / connection count per second

### 5.3 Protocol-State FSM Engine
- **Purpose:** Model the valid sequential logic of Modbus transaction dialogues, catching semantic, replay, and sequence violations.
- **Mechanism (Grounded in Amer et al. 2025 Modbus-NFA & Synopsis Section 3.3):**
  - Modbus transactions operate as state pairs: `IDLE -> REQUEST_SENT -> RESPONSE_AWAITING -> COMPLETED`.
  - The FSM tracks transaction state per `(Client IP, Server IP, Unit ID, Transaction ID)`.
  - Flags transitions that violate protocol state logic:
    - Unexpected response without preceding request.
    - Multiple duplicate requests with identical transaction ID (replay).
    - Write command executed without preceding read/status verification.
    - Response function code mismatch or transaction timeout.

### 5.4 Multi-Engine Fusion & Scoring
- **Mechanism:** Engine verdicts are combined into a standardized tuple:
  - `Severity` (Low, Medium, High, Critical) based on asset criticality and operation type (e.g., FC 16 Multiple Register Write = High/Critical; FC 03 Read Holding = Low/Medium).
  - `Confidence` (0.0 to 1.0) derived from agreement across engines (e.g., agreement between Rule + ML + FSM raises confidence to near 1.0; a lone weak unsupervised outlier remains low confidence).
  - `Risk Score` = $f(\text{Severity}, \text{Confidence}, \text{Asset Context})$.

---

## 6. Datasets Named in Documents & Usage

* **Document Citations:**
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Table 3 (Page 10), Table 6 (Page 12), Ref [7] (Page 16)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 2.2–2.5, Section 3.7 (Page 15), Table 3.4
  * `Modbus_Anomaly_Detection_Seminar_Redesigned-2.pdf`, Slide 6, Slide 17
  * `Prajwal_STC_v2.pptx.pdf`, Slide 12, Slide 21

### Datasets Named and Documented Roles:
1. **Frazão et al. Cyber-Security Modbus ICS Dataset (IEEE DataPort 2019 / CRITIS 2018):**
   - *Role in Documents:* Primary benchmark dataset named in the Synopsis (Table 3 & Table 6) for evaluating flooding and man-in-the-middle attacks.
   - *Contents:* Labelled PCAPs covering normal operation, ARP-based man-in-the-middle (MITM), Modbus query flooding, ICMP flooding, and TCP SYN flooding.
   - *Availability:* Confirmed downloadable via the official GitHub repository (`tjcruz-dei/ICS_PCAPS`, Release `MODBUSTCP#1`).
2. **CIC Modbus 2023 Dataset (Canadian Institute for Cybersecurity / Boakye-Boateng et al.):**
   - *Role in Documents:* Named in Prajwal Seminar Report (Ch 2.5) and Slide 21 for testing graph-based and multi-attack substation traffic.
   - *Contents:* Raw `.pcap` files and Zeek connection logs covering benign substation operations and MITRE ICS ATT&CK attack scenarios (query flooding, reconnaissance, FDI, frame stacking, replay).
   - *Availability:* Confirmed downloadable directly from the University of New Brunswick (UNB CIC) dataset repository.
3. **ELECTRA Modbus Dataset (Perales Gómez / Pallakonda et al. 2025):**
   - *Role in Documents:* Named in Prajwal Report (Ch 2.2) and Slide 21; captures railway traction substation SCADA-PLC traffic with FDI, replay, and reconnaissance.
   - *Availability:* Hosted by University of Murcia (`perception.inf.um.es/ICS-datasets/`), accessible upon research request; secondary parsers available via IPAL.
4. **Team-Generated Simulated Testbed Traffic (PyModbus / Virtual PLC):**
   - *Role in Documents:* Explicitly required by Synopsis Section 7.3 and Table 6 to cover attacks missing from public datasets (e.g., unauthorized register write bursts, invalid function code misuse, FSM sequence breaks, and custom TCP exhaustion attacks).

---

## 7. Evaluation Metrics, Targets, and Methods

* **Document Citations:**
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Section 5.2 (Table 4, Page 11)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 3.7 (Page 15), Section 5.1 (Page 18)
  * `Prajwal_STC_v2.pptx.pdf`, Slide 21

### Quantitative Performance Targets (from Synopsis Table 4):
| Metric | Documented Target Value | Documented Method of Evaluation |
| :--- | :--- | :--- |
| **Accuracy** | **> 90%** | Train/test split on labelled Modbus dataset(s) with confusion matrix analysis |
| **Precision** | **> 0.85** | Evaluated per detection engine and on the combined ensemble output |
| **Recall** | **> 0.85** | Evaluated against known attack scenarios replayed on the testbed |
| **F1-Score** | **> 0.85** | Harmonic mean of precision and recall across test scenarios |
| **Detection Latency** | **< 4 seconds** | Measured from packet capture to dashboard alert in live mode |
| **False Positive Rate (FPR)** | **< 5%** | Measured on extended normal-traffic baseline runs |

*Note on Rules:* Per Rule 4, these targets are document-specified design goals; no actual result number will be claimed until verified by executing code on real data.

---

## 8. Tech Stack and Environment

* **Document Citations:**
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Table 3 (Page 10)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Table 3.4 & Table 3.5 (Pages 14–15)
  * `Modbus_Anomaly_Detection_Seminar_Redesigned-2.pdf`, Slide 17
  * `Prajwal_STC_v2.pptx.pdf`, Slide 20

### Tech Stack Specification:
| Component Layer | Documented Technology |
| :--- | :--- |
| **Programming Language** | **Python 3.11** (backend, parsing, ML); **TypeScript / JavaScript** (frontend) |
| **Packet Capture & Analysis** | **Scapy**, **Tshark / Wireshark** |
| **Modbus Protocol Engine** | **PyModbus** (also Conpot or ModbusPal as simulation alternatives) |
| **Data Processing** | **Pandas**, **NumPy** |
| **Machine Learning Framework** | **Scikit-learn**, **XGBoost** (TensorFlow/PyTorch optional for autoencoder) |
| **Protocol Analysis** | **Custom Python Finite State Machine (FSM)** |
| **Backend Framework** | **FastAPI** (with WebSockets for real-time alerting) |
| **Frontend / Dashboard** | **React** (Vite + TypeScript + Tailwind CSS / shadcn/ui; Streamlit noted for quick prototype) |
| **Database** | **SQLite** (early prototyping/local demo) / **PostgreSQL** (production traffic/anomaly logs) |
| **Deployment / Containerization** | **Docker / Docker Compose** |
| **Development & Versioning** | **Git / GitHub**, VS Code, Postman |

### Minimum Hardware / Environment Requirements:
- **Processor:** Intel Core i7 / AMD Ryzen 7 / Apple M-series
- **RAM:** 16 GB minimum
- **Storage:** 256 GB NVMe SSD
- **GPU:** NVIDIA CUDA-compatible GPU (Optional)
- **Network Interface:** Ethernet / Wi-Fi adapter (supporting promiscuous/monitor mode or virtual bridge)

---

## 9. Demo Plan

* **Document Citations:**
  * `Prajwal_STC_v2.pptx.pdf`, Slide 29 ("Demo Plan & Questions")
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Table 8 (Phase 8, Page 14)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 3.2.4 & Section 4.2

The capstone demonstration is structured into a 4-phase sequence:
1. **Phase 1: Normal Baseline Ingestion & Profiling**
   - Replay a clean PCAP or stream benign Modbus polling traffic between a master and virtual PLCs.
   - Show the profiler learning device baselines (polling interval, active function codes, register ranges) and displaying healthy green status on the dashboard.
2. **Phase 2: Attack Injection**
   - Inject realistic Modbus attacks via the synthetic demo generator:
     - Attack A: Unauthorized Write Burst (e.g., FC 16 writing out-of-bounds holding registers from an unknown rogue host).
     - Attack B: Register Address Scanning / Reconnaissance.
     - Attack C: Modbus Query Flooding / TCP Connection Exhaustion (DoS).
     - Attack D: Replay / FSM Sequence Inversion (response without request).
3. **Phase 3: Real-Time Detection & Explainable Alerting**
   - Show instantaneous alerts on the SOC dashboard within < 4 seconds.
   - Inspect the explainable alert modal: shows severity (e.g., HIGH), confidence (e.g., 0.95), triggered engines (Rule + ML + FSM), extracted packet evidence (FC 16, register range 100–109, 14 writes in 3 s), and plain-language explanation from the Modbus knowledge base.
4. **Phase 4: Controlled Mitigation (Simulated Source Isolation)**
   - Demonstrate the operator-approved response action: clicking "Isolate Source" blocks the rogue IP in the simulated environment.
   - Verify that legitimate master-PLC polling continues without interruption while the rogue traffic drops immediately.

---

## 10. Literature & Research Gaps Claimed by the Team

* **Document Citations:**
  * `Modbus_Project_Synopsis_Set2_Jamila_Papers.docx`, Section 2.1 (Pages 7–8)
  * `Prajwal_STC_Seminar_Report_Modbus.docx`, Section 2.7 (Table 2.2, Page 8)
  * `Modbus_Anomaly_Detection_Seminar_Redesigned-2.pdf`, Slide 13
  * `Prajwal_STC_v2.pptx.pdf`, Slide 14

| # | Documented Gap | Observed Limitation in Literature | Project's Proposed Improvement |
| :--- | :--- | :--- | :--- |
| **1** | **Detection Capability** | Fixed-rule approaches miss unseen/zero-day attacks; invariant rules depend heavily on invariant physical process dynamics. | Combine fast rule-based checks with statistical ML behavioral analysis. |
| **2** | **Protocol Awareness** | Generic IT-IDS tools lack awareness of Modbus function codes, register ranges, and MBAP framing. | Build deep Modbus packet decoding and protocol-state FSM validation. |
| **3** | **Real-Time Deployment** | Most ML research is evaluated offline on static CSVs without testing streaming latency. | Support both offline PCAP upload and live streaming capture with < 4 s latency. |
| **4** | **Explainability** | ML detectors output opaque anomaly scores without explaining why a packet was flagged. | Curate a Modbus knowledge base providing human-readable root-cause explanations and contextual evidence. |
| **5** | **Detection Integration & Response** | Rules, ML, and automata are studied in isolation; detection is almost never connected to mitigation. | Integrate all three engines into a unified fusion framework linked to safe simulated source isolation. |

---

## 11. Conflicts and Gaps Between Documents (Identified, Unresolved)

Per Rule 6, the following discrepancies exist across the base documents:

1. **Conflict in Reviewed Literature (The "Two Sets of Papers" Issue):**
   - *Synopsis & Jamila Slide Deck (`Modbus_Project_Synopsis_Set2_Jamila_Papers.docx` & `Modbus_Anomaly_Detection_Seminar_Redesigned-2.pdf`):*
     Review 5 papers:
     1. Q. Zhu et al. (2025) - Invariant Rules in ICS (Control Engineering Practice)
     2. S. Kanwal et al. (2025) - DDoS on Modbus Networks (Computers & Electrical Engineering)
     3. M. Wadinger & M. Kvasnica (2024) - Adaptable Anomaly Detection in SCADA (Expert Systems with Applications)
     4. X. Zhang et al. (2024) - Isomorphic Analysis for FDI (Journal of the Franklin Institute)
     5. J. Li et al. (2025) - Graph-Driven Spatio-Temporal DeSVDD (Expert Systems with Applications)
   - *Prajwal Seminar Report & Prajwal Slide Deck (`Prajwal_STC_Seminar_Report_Modbus.docx` & `Prajwal_STC_v2.pptx.pdf`):*
     Review a completely different set of 5 papers:
     1. D. Benka et al. (2025) - ML Detection on PLC Traffic (IEEE Access)
     2. A. Pallakonda et al. (2025) - ELECTRA Modbus Traffic (IEEE Access)
     3. E. Amer et al. (2025) - Modbus-NFA Behavior Model (J. Information Security and Applications)
     4. Z. Dobrády et al. (2026) - TCP Exhaustion Attacks in Modbus (J. Intelligent Systems)
     5. S. Balaba et al. (2025) - Graph-Based Anomaly Detection on CIC Modbus 2023 (IEEE USBEREIT)
   - *Papers Folder (`E:\MODBUS\Base Doc\papers`):*
     Contains 6 PDFs: Wadinger & Kvasnica (2024), Zhu et al. (2025), Rashid et al. (2025), Bartyś & Włodarczyk (2024), Zhang et al. (2024), and Ghosh et al. (2023). Notice that neither Benka, Pallakonda, Amer, Dobrády, nor Balaba are present as PDFs in the papers folder, though they are thoroughly cited in Prajwal's report.
2. **Discrepancy in Primary Evaluation Dataset:**
   - Synopsis explicitly specifies the *Frazão et al. [7] Cyber-Security Modbus ICS Dataset* (Section 1.4, Table 3, Table 6).
   - Prajwal's report and slide deck emphasize *CIC Modbus 2023* (Balaba et al.) and *ELECTRA* (Pallakonda et al.).
3. **Frontend Dashboard Technology Choice:**
   - Synopsis Table 3 and Report Table 3.4 list "React (or Streamlit for rapid prototyping)".
   - User request mandates a professional dark SOC-style React dashboard (Vite + React + TypeScript, Tailwind, shadcn/ui, Recharts, React Flow, Framer Motion).
4. **Active Ingestion Mode Implementation:**
   - Synopsis Section 3.1 lists live capture in two modes: passive SPAN/mirror port (out-of-band) and active inline tap (real-time inline).
   - How the active inline tap is realized on a single development machine without specialized dual-NIC hardware needs explicit architectural agreement.

---

## 12. Open Questions for User Approval (Ranked by Priority)

1. **Literature Survey Unification:** Which paper set should form the official theoretical foundation for the Capstone Report and paper draft: Set 1 (Zhu, Kanwal, Wadinger, Zhang, Li from the Synopsis), Set 2 (Benka, Pallakonda, Amer, Dobrády, Balaba from Prajwal's Report), or a unified synthesis of both (since both inform the hybrid architecture)?
2. **Primary Benchmark Dataset Selection:** Should we prioritize the **Frazão et al. Modbus ICS dataset** (downloadable from GitHub `tjcruz-dei/ICS_PCAPS`) or the **CIC Modbus 2023 dataset** (from UNB CIC), or evaluate against both to maximize rigor?
3. **Frontend Implementation:** Confirm proceeding directly with the production-grade **React + TypeScript + Vite + Tailwind + shadcn/ui** SOC dashboard (as requested), bypassing a throwaway Streamlit prototype.
4. **Database Selection:** Confirm using **SQLite** for zero-dependency local demo reproducibility, with schema compatibility for PostgreSQL if elevated persistence is required.
5. **Mitigation / Isolation Implementation Mechanism:** In the simulated environment, should source isolation be implemented via simulated network access control (e.g., an in-memory packet filter table in the FastAPI proxy/ingestion engine that rejects blocked client IPs) or via OS-level firewall rules (`netsh` / `iptables`)? (In-memory application-level blocking is safer and cross-platform).
6. **Modbus RTU Simulation Strategy:** Confirm whether Modbus RTU is simulated via TCP encapsulation / gateway simulation (as specified in Synopsis Section 1.4) or if virtual COM ports (`com0com`) are desired.
7. **Baseline Calibration Window:** What should be the default calibration period for normal traffic profiling during the live demo (e.g., first 50–100 packets or 30 seconds of clean traffic before detection is armed)?
8. **Git Repository Initialization:** Confirm initializing the repository structure directly in `E:\MODBUS` using standard `.gitignore` for Python, Node, and PCAP artifacts.
