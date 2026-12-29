# API & WebSocket Contract Specification

**Project:** AI-Based Modbus Traffic Anomaly Detection and Mitigation System  
**Version:** 1.2.0-draft (Step 2.9 Contract Amendments Applied)  
**Protocol:** HTTP/1.1 REST + WebSockets (RFC 6455)  
**Default Base URL:** `http://127.0.0.1:8000`  
**WebSocket URL:** `ws://127.0.0.1:8000/ws/stream`  

> [!NOTE]
> Per project guidelines, any endpoint, parameter, or schema field not directly named in the team's base research documents is explicitly marked as **`[Proposed]`**. All documented capabilities cite their exact base document location.

---

## 1. REST Endpoints Overview

| Method | Endpoint | Origin | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | **`[Proposed]`** | Service health status, uptime, and mock mode indicator |
| `GET` | `/api/alerts` | Base Docs (Synopsis Table 2, Report §3.2.4) | Retrieve historical and active alerts |
| `GET` | `/api/alerts/{alert_id}` | Base Docs (Report §3.2.4, Slide 19) | Retrieve single explainable alert with full evidence |
| `POST` | `/api/mitigation/isolate` | Base Docs (Synopsis §1.3, Slide 19) | Trigger application-level block in simulated inline gateway |
| `POST` | `/api/mitigation/release` | **`[Proposed]`** | Unquarantine host in simulated inline gateway |
| `GET` | `/api/mitigation/status` | **`[Proposed]`** | List currently quarantined IPs in simulated gateway |
| `GET` | `/api/profiles` | Base Docs (Synopsis Table 2 Module 2) | Retrieve learned device-specific behavioral profiles |
| `GET` | `/api/stats` | **`[Proposed]`** | Telemetry summary (packets processed, alert counts) |

---

## 2. REST Endpoints Detail & Example JSON

### 2.1 `GET /api/health` `[Proposed]`
```json
{
  "status": "online",
  "version": "1.0.0",
  "is_mock": true,
  "uptime_seconds": 128.4
}
```

---

### 2.2 `GET /api/alerts`
* **Origin:** Documented in Synopsis Table 2 (Module 6) and Report Section 3.2.4.
* **Fields marked `[Proposed]`:**
  - `recommended_action` `[Proposed]`: Suggested operator action from knowledge base (v2 deck Slide 19).
  - `engine_scores` `[Proposed]`: Per-engine scores `{rule, ml, fsm}` in `[0.0, 1.0]` (Synopsis Section 3.3).
  - `attack_type = "unclassified_anomaly"` `[Proposed]`: User design addition for novel anomalies without known taxonomy matches (Synopsis Abstract).
* **Response `(200 OK)`:**
```json
[
  {
    "id": "alt-9821-4f12",
    "timestamp": 1794042805.12,
    "severity": "high",
    "confidence": 0.94,
    "risk_score": 85.5,
    "engines_triggered": ["rule", "ml", "fsm"],
    "src_ip": "192.168.10.45",
    "dst_ip": "192.168.10.100",
    "unit_id": 1,
    "function_code": 16,
    "attack_type": "unauthorized_write_burst",
    "explanation": "Multiple register write burst detected from an unverified master host violating normal polling intervals and FSM state order.",
    "evidence": [
      "FC 16 writes to registers 100-109 from host never seen before in baseline",
      "14 write requests in 3 seconds (baseline threshold for device: 0 writes)",
      "Write command executed without prior read or state verification breaks FSM dialogue"
    ],
    "recommended_action": "Isolate source IP and review PLC register state.",
    "engine_scores": {
      "rule": 1.0,
      "ml": 0.88,
      "fsm": 0.95
    },
    "status": "open",
    "is_mock": true
  }
]
```

---

### 2.3 `POST /api/mitigation/isolate`
* **Origin:** Documented in Synopsis Section 1.3 (p. 5) & Slide 19 ("3 Isolate: Simulated source only, operator-approved").
* **Implementation Definition:** Application-level block in a simulated inline gateway proxy. It drops traffic from the quarantined source IP without modifying operating system firewall tables.
* **Request Body:**
```json
{
  "src_ip": "192.168.10.45",
  "alert_id": "alt-9821-4f12",
  "reason": "Operator-confirmed unauthorized write burst to PLC"
}
```
* **Response `(200 OK)`:**
```json
{
  "success": true,
  "isolated_ip": "192.168.10.45",
  "mechanism": "application-level block in simulated inline gateway",
  "timestamp": 1794042810.0,
  "is_mock": true
}
```

---

### 2.4 `POST /api/mitigation/release` `[Proposed]`
```json
{
  "src_ip": "192.168.10.45"
}
```
* **Response `(200 OK)`:**
```json
{
  "success": true,
  "released_ip": "192.168.10.45",
  "is_mock": true
}
```

---

### 2.5 `GET /api/profiles`
* **Origin:** Documented in Synopsis Table 2 (Module 2) and Report Section 3.2.2.
* **Field `function_code_distribution` `[Proposed]`:** Function code frequency map `{fc: count}` (Synopsis Section 5.1).
* **Field `known_masters` `[Proposed]`:** List of authorized Modbus master IP addresses for this device (Synopsis §3.3 "master-slave pairs", Report §3.2.2 "master-slave relation").
* **Field `address_ranges` `[Proposed]`:** Per-family address boundaries `{family: [min, max]}` with keys `coils`, `discrete_inputs`, `input_registers`, `holding_registers`. Boundaries must satisfy `0 <= min <= max <= 65535`.
* **Fields `allowed_read_*` / `allowed_write_*` `[Legacy]`:** Retained for backward compatibility; superseded by per-family `address_ranges`.
* **Response `(200 OK)`:**
```json
[
  {
    "device_ip": "192.168.10.100",
    "unit_id": 1,
    "is_master": false,
    "allowed_function_codes": [1, 3, 5, 16],
    "function_code_distribution": {
      "1": 250,
      "3": 1200,
      "5": 40,
      "16": 15
    },
    "known_masters": ["192.168.10.10"],
    "address_ranges": {
      "coils": [0, 50],
      "holding_registers": [0, 200]
    },
    "allowed_read_address_min": 0,
    "allowed_read_address_max": 200,
    "allowed_write_address_min": 50,
    "allowed_write_address_max": 120,
    "mean_polling_interval_ms": 250.4,
    "std_polling_interval_ms": 12.1,
    "max_requests_per_second": 10.0,
    "total_samples_observed": 1505,
    "last_seen_timestamp": 1794042804.8,
    "is_calibrated": true,
    "is_mock": true
  }
]
```

---

### 2.6 Modbus Memory Family Mapping `[Proposed]`
Derived from Modbus Application Protocol Specification V1.1b3 request layouts:
- **`coils`**: FC 01 (§6.1 Read Coils), FC 05 (§6.5 Write Single Coil), FC 15 (§6.11 Write Multiple Coils)
- **`discrete_inputs`**: FC 02 (§6.2 Read Discrete Inputs)
- **`input_registers`**: FC 04 (§6.4 Read Input Registers)
- **`holding_registers`**: FC 03 (§6.3 Read Holding Registers), FC 06 (§6.6 Write Single Register), FC 16 (§6.12 Write Multiple Registers)
Function codes without a confirmed request layout have no memory family (`null`).

---

## 3. Real-Time WebSocket Contract: `/ws/stream`

* **Origin:** Documented in Synopsis Table 2 (Module 6: "WebSockets, FastAPI, React") and Report Section 3.4.
* **Connection:** `ws://127.0.0.1:8000/ws/stream`
* **Behavior:** Backend emits JSON envelopes (`StreamMessage`) carrying real-time packets, alerts, and system stats.

### 3.1 Packet Message (`type: "packet"`)

> [!NOTE]
> **Modbus Specification vs Parser Convention for FC 05 & 06 (`quantity`):**  
> In the official Modbus Application Protocol Specification V1.1b3 (§6.5 Write Single Coil, §6.6 Write Single Register), the request PDU defines an Output/Register Address (2 bytes) and an Output/Register Value (2 bytes); there is no "Quantity" field on the wire. For uniform downstream processing across single and multiple write function codes, our internal `ModbusPacket` parser and schema normalize `quantity = 1` for FC 05 and FC 06. This is strictly an internal parser convention, not a Modbus specification or wire field.

* **Fields marked `[Proposed]`:**
  - `is_retransmission` `[Proposed]`: Boolean flag set to `true` when the underlying TCP transport segment was detected as an exact payload retransmission (via 32-bit modular sequence tracking).
  - `mbap_length` `[Proposed]`: Declared 16-bit MBAP length field (`0..65535`).
  - `length_inconsistent` `[Proposed]`: Boolean tag indicating whether declared MBAP length violates the PDU layout or bounds.
  - `AttackType = "length_manipulation"` `[Proposed]`: Attack taxonomy value for Modbus length field manipulation (CIC Modbus 2023 dataset attack logs).

```json
{
  "type": "packet",
  "timestamp": 1794042805.01,
  "is_mock": true,
  "payload": {
    "timestamp": 1794042805.01,
    "src_ip": "192.168.10.20",
    "dst_ip": "192.168.10.100",
    "src_port": 54321,
    "dst_port": 502,
    "transaction_id": 1042,
    "unit_id": 1,
    "function_code": 3,
    "is_request": true,
    "is_exception": false,
    "payload_len": 6,
    "start_address": 100,
    "quantity": 10,
    "is_mock": true,
    "is_retransmission": false,
    "mbap_length": 6,
    "length_inconsistent": false
  }
}
```

### 3.2 Alert Message (`type: "alert"`)
```json
{
  "type": "alert",
  "timestamp": 1794042805.12,
  "is_mock": true,
  "payload": {
    "id": "alt-9821-4f12",
    "timestamp": 1794042805.12,
    "severity": "high",
    "confidence": 0.94,
    "risk_score": 85.5,
    "engines_triggered": ["rule", "ml", "fsm"],
    "src_ip": "192.168.10.45",
    "dst_ip": "192.168.10.100",
    "unit_id": 1,
    "function_code": 16,
    "attack_type": "unauthorized_write_burst",
    "explanation": "Multiple register write burst detected from an unverified master host violating normal polling intervals and FSM state order.",
    "evidence": [
      "FC 16 writes to registers 100-109 from host never seen before in baseline",
      "14 write requests in 3 seconds (baseline threshold for device: 0 writes)",
      "Write command executed without prior read or state verification breaks FSM dialogue"
    ],
    "recommended_action": "Isolate source IP and review PLC register state.",
    "engine_scores": {
      "rule": 1.0,
      "ml": 0.88,
      "fsm": 0.95
    },
    "status": "open",
    "is_mock": true
  }
}
```

### 3.3 Telemetry Stats Message (`type: "stats"`) `[Proposed]`
```json
{
  "type": "stats",
  "timestamp": 1794042805.5,
  "is_mock": true,
  "payload": {
    "packets_per_sec": 42.0,
    "total_packets": 5420,
    "total_alerts": 7,
    "active_quarantines": 1
  }
}
```

### 3.4 Isolation Notice Message (`type: "isolation"`)
```json
{
  "type": "isolation",
  "timestamp": 1794042810.0,
  "is_mock": true,
  "payload": {
    "src_ip": "192.168.10.45",
    "action": "quarantined",
    "mechanism": "application-level block in simulated inline gateway"
  }
}
```
