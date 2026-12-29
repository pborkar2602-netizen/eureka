# Modbus // IDS — Physical-Aware Defense for Industrial Grids

A deterministic, 6-stage **intrusion detection system (IDS)** and **inline surgical write gate** for **Modbus TCP** — the protocol used to monitor and control power substations, water plants, and factory equipment.

Built by **Prajwal Borkar** (`capstone-tier2`).

---

## 1. What We Aim to Do (In Plain English)

Industrial control networks (like power substations) run on a decades-old protocol called **Modbus TCP (Port 502)**. It has **no login, no encryption, and no built-in way to verify whether a command is safe**.

Two big problems happen when teams try to protect these systems with standard cybersecurity tools:

1. **Stealth attacks look "normal" on paper.** An attacker can report a fake sensor reading (say, `4,500`) that is technically within the equipment's overall lifetime range (`0–13,060`), so simple limit checks stay silent — even though a coupled switch says that reading is physically impossible right now.
2. **Normal IT firewalls cause blackouts.** When an office firewall sees an attack, it blocks the entire IP address. On a power grid, blocking a controller or PLC blinds the human operators watching the grid (**self-DoS**).

**Our goal:** Catch both loud protocol attacks and silent physics-breaking attacks with **zero false alarms**, explain every alert down to the exact byte, and **block only malicious write commands while keeping live read monitoring 100% online**.

---

## 2. How We Did It

Instead of relying on a single black-box AI model (which triggers 99–149 false alarms per hour on real substation traffic), we built a **deterministic hybrid pipeline** that checks network packets at every level: from raw TCP bytes all the way up to physical cause-and-effect laws.

Every number reported in the project and interactive dashboard is generated directly from real packet captures (**Frazão testbed** + **CIC Modbus 2023**, 310 PCAP files total) and saved as verifiable JSON artifacts under `results/` with SHA-256 checksums.

```mermaid
flowchart LR
  Wire["Port 502 Traffic"] --> P1["P1: TCP Stream\n& MBAP Parser"]
  P1 --> P2["P2: Protocol Rules\n(R1-R9)"]
  P2 --> P3["P3: Stall-Aware FSM\n& TID Replay"]
  P3 --> P4["P4: L3/L4 Telemetry\n& RTT Drift"]
  P4 --> P5["P5: Physical Laws\n& Huber-CUSUM"]
  P5 --> P6["P6: Surgical Write Gate\n& Safety Interlock"]
  P6 -->|FC 1-4 Reads| IED["Substation IEDs\n(100% Online)"]
  P6 -->|Rogue FC 5/6/15/16| Drop["Dropped + 0x86 0x01\nException ACK"]
```

---

## 3. The 6 Stages of the Pipeline

| Stage | Name | What It Does (Simple Explanation) | Median Latency |
| --- | --- | --- | --- |
| **P1** | **Bounded TCP Byte Stream & MBAP Wire Ingest** | Rebuilds split or out-of-order TCP packets (260B per-flow buffer) and checks that the declared Modbus header length actually matches the bytes on the wire. Catches evasion tricks that confuse packet-by-packet tools. | `54.6 µs` |
| **P2** | **L1: Deterministic Protocol Rules (R1–R9)** | Learns who is allowed to talk to each device, which function codes are normal, valid register ranges, burst limits, and framing integrity (`R9`). | `5.1 µs` |
| **P3** | **L2: Stall-Aware FSM & TID Replay Tracker** | Pairs every request with its matching response. Understands that real PLCs occasionally stall under load (88 real stalls tracked, zero false errors), and flags replayed Transaction IDs. | `9.1 µs` |
| **P4** | **L3: L3/L4 Telemetry & RTT Drift** | Watches below the Modbus layer for TCP SYN floods, ICMP ping floods, ARP spoofing (MITM), and sudden `+500 ms` response delays. | `6.1 µs` |
| **P5** | **L4–L5: Cross-Register Invariants & Huber-CUSUM** | Learns physical cause-and-effect rules (for example: *"when switch `DI[5]` is energized, sensor `IR[5]` must stay in `[9,948, 12,085]`"*). Pairs this with **Huber-Winsorized CUSUM** (`|z| ≤ 4.0σ`, `b = 1.5σ`, `τ = 15.0`) to ignore harmless switching spikes while catching slow, sneaky bias drift. | `4.8 + 2.2 µs` |
| **P6** | **L6: Surgical Write Gate & Safety Interlock** | Sits inline as an `O(1)` enforcement gate (`0.8 µs` p50 policy lookup; `171.2 µs` EXC / `344.4 µs` READ full L7 OS TCP socket proxy RTT). When an attack occurs, it **drops write commands (`FC 5/6/15/16`)**, replies with a valid Modbus Exception (`0x01`) so TCP connections do not hang, **keeps read polling (`FC 1–4`) alive**, and **refuses** full-host blackouts on protected PLCs/IEDs. | `0.8 µs` (policy) / `171–344 µs` (TCP RTT) |

**Combined end-to-end pipeline:** `62.7 µs` median latency (`p99: 407.6 µs`), **`11,302 packets/sec`** single-core, **`0.99 MB`** peak heap (`208.5 B/packet`).

---

## 4. Verified Results

All results below come straight from `results/*.json`:

### Clean Baseline Stability (Lower False Alarms = Better)
| Detector | False Alarms / Hour | Notes |
| --- | --- | --- |
| Autoencoder (MLP 99.5%) | `149.16 FA/h` | Too noisy for control-room operators |
| One-Class SVM (0.5%) | `138.96 FA/h` | Too noisy for control-room operators |
| Isolation Forest (0.5%) | `99.44 FA/h` | `20,134 µs/pkt` (~50 pps) |
| Random Forest (Supervised) | `1.27 FA/h` | `9,679 µs/pkt` (~103 pps) |
| **Modbus // IDS (Ours)** | **`0.0000 FA/h`** | `0` FA across `97,072` OOS clean packets & `30.42` device-hours |

### Stealth Drift & Switching Transients (`185.175.0.5 IR[5]`)
| Method | Clean 10.14h | Benign `-18.4σ` Step | `1.75σ–4.0σ` Stealth Sweep |
| --- | --- | --- | --- |
| Urbina et al. (CCS '16) | `0.3945 FA/h` (4 FA) | `3 FA` (trips on load steps) | Detected (`61 → 6` cycles) |
| PASAD (CCS '18) | `0.0000 FA/h` | `0 FA` | **Missed all** (`null`) |
| **Ours (Huber-CUSUM)** | **`0.0000 FA/h`** | **`0 FA`** | **Detected all (`61 → 7` cycles)** |

### Additional Benchmarks
- **Corpus integrity:** `310/310` PCAPs (`140` Frazão + `170` CIC, `1,655,272` responses exact-accounted); `50/50` exact byte recovery vs. **TShark 4.6.9**; `136/136` automated pytest checks; `0` AST linter violations.
- **Compromised HMI (`No-R1` ablation, 1,307 CIC episodes):** Stateless Rules+FSM collapses to **`87.45%`** (`delay_response: 8.0%`, `compromised-ied: 61.7%`). Our correlated 6-layer engine holds **`99.85%` (`1,305 / 1,307`)** (`compromised-ied: 100.0%`).
- **Stealth horizon reduction:** **`−83.42%`** mean reduction across coupled sensor channels (`−83.64%` max on `185.175.0.5 IR[5]`).
- **Surgical containment (`25,000` real OOS packets):** **`500/500`** rogue writes blocked, **`24,958/24,958` (`100%`)** benign SCADA reads preserved, **`3/3`** Anti-Self-DoS refusals on protected IEDs.
- **Adaptive mimicry red-team:** **`8/10`** scenarios caught with `0` clean false alarms.

---

## 5. Honest Disclosed Limitations

Under a strict zero-false-alarm requirement, two theoretical boundaries remain and are intentionally published:

1. **Sub-allowance pulsed duty-cycle bias:** A duty-cycled bias whose time-averaged drift stays strictly below the CUSUM allowance (`b = 1.5σ`) cannot trigger without also raising false alarms on normal noise.
2. **Full-device co-spoofing:** If an attacker fully compromises a PLC and simultaneously spoofs *every* correlated sensor and actuator consistently, internal physical consistency holds by construction.

---

## 6. Verify It Yourself (Unsupervised White-Box System Identification)

We did **not** train an opaque deep-learning model—grid utilities reject black-box neural nets that cannot explain a trip or guarantee zero false alarms. Instead, the engine performs **Unsupervised White-Box System Identification** directly from clean PCAPs with **zero attack labels**, discovering IED allowlists, valid register ranges, causal actuator–sensor laws, and Huber-CUSUM drift thresholds automatically.

Four tiny (`<85 KB`) Wireshark-inspectable sample PCAPs are bundled in `samples/` so anyone cloning this repo can verify immediately without downloading multi-GB datasets:

| Sample File | Size | Purpose |
| --- | --- | --- |
| `samples/cic_normal15_slice.pcap` | `83.9 KB` | Real CIC Modbus 2023 baseline (discovers 3 IEDs, 6 univariate envelopes, 18 actuator→sensor laws with 0 labels) |
| `samples/frazao_clean_slice.pcap` | `16.3 KB` | Real Frazão ICS testbed clean capture (`172.27.224.250`) |
| `samples/normal_paired_baseline.pcap` | `54.2 KB` | Paired clean baseline for `attack_write_burst_slice.pcap` |
| `samples/attack_write_burst_slice.pcap` | `57.0 KB` | Unauthorized `FC 16` write burst from `192.168.10.45` (5 live alerts when calibrated on the paired baseline) |

### Interactive Testbench Endpoints (also live on `/` and `/console/lab`)
- `POST /api/testbench/learn-pcap` — Upload any clean `.pcap`/`.pcapng` (or select a sample) to mine device profiles & physical laws with **0 labels**.
- `POST /api/testbench/scan-pcap` — Scan any `.pcap`/`.pcapng` through an isolated `HybridDetectionPipeline`.
- `POST /api/testbench/raw-hex` — Paste raw Wireshark hex bytes (e.g. `00 2A 00 00 00 0C 01 06 00 23 27 0F`) for microsecond `P1–P6` stage verdicts and synthesized 9-byte `0x86 0x01` Exception ADUs.
- `POST /api/loopback/start` / `stop` / `status` — Runs a genuine OS TCP socket loopback through `ModbusTCPContainmentProxy` + local PLC socket (replacing synthetic browser heartbeats).

For hosted deployments, set `VITE_API_URL` in `frontend/` to point at your FastAPI backend URL (defaults to `http://127.0.0.1:8000`).

---

## 7. Interactive Web Command Center

The frontend (`frontend/`) connects live to the FastAPI backend (`backend/api/server.py`):

- **`/` — Overview & Interactive Explainers:** 3D 6-layer packet slice, 2D coupled state-space scope (`−83.64%` stealth collapse), 3-way SOTA oscilloscope (with a toggle to overlay the **real** `network-wide-normal-15.pcap` trace), live `P1–P6` micro-schematics, side-by-side surgical containment duel, byte-exact MBAP/PDU hex dissector, and SHA-256 provenance inspector (`9` verified artifacts).
- **`/console` — Live Operations Console:** Real-time `P1–P6` detection fusion strip, traffic feed, alert queue with clickable explainability drawer (`MITRE ATT&CK for ICS` mapping + remediation checklist), and live replay.
- **`/console/lab` — Attack Lab & Live Packet Forger:** Run 4 curated cyber-physical scenarios (`adaptive_mimicry`, `cusum_drift`, `tcp_ooo_evasion`, `surgical_containment`), replay real `.pcap` files from disk, or craft arbitrary packets into `POST /api/forge/packet` and inspect the live Python verdict in microseconds.
- **`/console/topology` — Substation Digital Twin:** 3-zone IEC-62443 substation view and Safety Interlock stress tests.
- **`/benchmarks` — SOTA Explorer:** Interactive charts for ML false alarms, Compromised-HMI (`No-R1`) ablation, stealth reduction, engine latencies, and the canonical audit ledger.

---

## 8. Quickstart

### Prerequisites
- Python 3.11+
- Node.js 18+

### 1. Start the Backend API (`http://127.0.0.1:8000`)
```bash
cd modbus-ids
pip install -r requirements.txt
uvicorn backend.api.server:app --host 127.0.0.1 --port 8000
```

### 2. Start the Frontend (`http://127.0.0.1:5173`)
```bash
cd modbus-ids/frontend
npm install
npm run dev
```

### 3. Run Tests & Production Build
```bash
# Backend tests
pytest tests/test_live_api.py tests/test_contracts_ts_sync.py tests/test_mitigation_and_kb.py -v

# Frontend typecheck, unit tests, and production build
cd frontend
npm run typecheck
npm test
npm run build
```

### Dataset Paths (Optional — for running full PCAP benchmarks)
Configure dataset locations via environment variables:
- `FRAZAO_DIR` — defaults to `data/raw/frazao`
- `CIC_DIR` — defaults to `data/raw/cic`

---

## 9. Repository Layout

```text
modbus-ids/
├── backend/
│   ├── api/server.py            # FastAPI REST + WebSocket server (/api/forge/packet, /api/benchmarks, /api/provenance)
│   ├── parser/                  # Bounded TCP OOO stream assembler & MBAP/PDU decoder
│   ├── profiler/                # Unsupervised per-device baseline profiler
│   ├── detectors/               # Rules (R1–R9), stall-aware FSM, L3/L4 telemetry, invariants, Huber-CUSUM
│   ├── ml/                      # Automated invariant miner & anomaly baselines
│   ├── fusion/pipeline.py       # Unified real-time HybridDetectionPipeline
│   ├── knowledge_base/          # MITRE ATT&CK for ICS mapper
│   ├── mitigation/              # OTQuarantineGateway & Anti-Self-DoS Safety Interlock
│   └── eval/                    # Reproducible benchmark scripts
├── frontend/src/
│   ├── pages/                   # LandingPage, BenchmarksPage, ConsoleOverview/Lab/Topology/Traffic/Alerts
│   ├── components/graphics/     # 3D PacketSlice, DigitalTwin, PhaseSpaceScope, Oscilloscope, Duel, Schematics
│   ├── components/explainability/ # PipelineXRay, MbapHexDissector, ExplainabilityDrawer
│   ├── components/console/      # ConsoleShell, Sidebar, TopBar, RedTeamPacketForger
│   └── data/                    # Verified benchmark snapshot & scenario definitions
├── results/                     # Unmodified JSON benchmark outputs (SHA-256 verified)
├── docs/                        # Paper draft & generated figures
└── tests/                       # Pytest unit, API, contract-sync, and mitigation tests
```
