# White-Box Stealth Attack Residual Impact Benchmark (Multi-IED Substation)

**Generated:** 2026-11-22T14:16:03+00:00  
**Evaluation Corpus:** Real Electrical Power Substation Network (CIC Modbus 2023)  
**Substation Architecture:** 3 Monitored Physical IEDs (`185.175.0.5`, `185.175.0.8`, `185.175.0.4`)  
**Training Capture:** `network-wide-normal-14.pcap` (216,716 packets across substation)  
**Held-Out Generalization Capture:** `network-wide-normal-15.pcap` (214,127 packets across substation, 10.14h duration)  
**Execution Runtime:** `52.17s`  

## 1. Problem Formulation & Top-Venue Scientific Claim

In industrial control systems (ICS), binary detection benchmarks (Recall / Precision) do not capture the **physical consequence** of stealthy attacks. A sophisticated white-box adversary who knows the syntactic rules and protocol grammar can inject false data that evades legacy IDSes completely. We formulate the **Residual Physical Attack Surface**:

$$\Delta = \max_{V \in \mathbb{R}^k} \| V - V_{\text{clean}} \|_\infty \quad \text{s.t. } \text{IDS}(V) = \text{No Alert}$$

We compute the **Scale-Normalized Process Surface Reduction** across all $K$ monitored channels:

$$\bar{\rho} = \frac{1}{K} \sum_{k=1}^K \left(1 - \frac{\Delta_{\text{ours}}(k)}{\Delta_{\text{legacy}}(k)}\right)$$

All response packets (`FC 01–04`) are resolved against their pending request `start_address` via `transaction_id`, ensuring strict separation between Discrete Inputs (`1xxxx`), Coils (`0xxxx`), Holding Registers (`FC 3`), and Input Registers (`FC 4`).

---

## 2. Multi-IED Residual Attack Surface Comparison

| Substation Controller | Process Channel | Clean Operating Envelope | Legacy Max Stealth Deviation | Constrained Deviation (Ours) | Attack Surface Reduction |
|---|---|---|---:|---:|---:|
| `185.175.0.4` (Feeder Switchgear IED) | Holding Reg 8 (FC 3) | [1.0, 16.0] | **15.0 units** | **15.0 units** | **-0.00%** |
| `185.175.0.4` (Feeder Switchgear IED) | Input Reg 8 (FC 4) | [0.0, 13019.0] | **13019.0 units** | **2164.0 units** | **-83.38%** |
| `185.175.0.5` (Bus / Transformer IED) | Holding Reg 35 (FC 3) | [2.0, 16.0] | **14.0 units** | **14.0 units** | **-0.00%** |
| `185.175.0.5` (Bus / Transformer IED) | Input Reg 5 (FC 4) | [0.0, 13060.0] | **13060.0 units** | **2137.0 units** | **-83.64%** |
| `185.175.0.8` (Generation Protection IED) | Holding Reg 8 (FC 3) | [1.0, 16.0] | **15.0 units** | **15.0 units** | **-0.00%** |
| `185.175.0.8` (Generation Protection IED) | Input Reg 8 (FC 4) | [0.0, 12896.0] | **12896.0 units** | **2161.0 units** | **-83.24%** |

- **Mean Scale-Normalized Process Surface Reduction**: **-41.71%** (Across all 6 monitored substation channels)
- **Coupled Sensor Channel Surface Reduction**: **-83.42%** (Across active physical-coupled channels, up to **-83.64%**)

---

## 3. Empirical Attack Case Studies: Wire-Format Physical Spoofing

### Case A: Substation Transformer Spoofing (Bus IED `185.175.0.5`)
- **Injected Wire Attack**: Legitimate `FC 2` (`DI 5 == False`) followed by `FC 4` (`Input Reg 5 (FC 4)`) response with `start_address=None` reporting spoofed value `4500.0` (within global range).

| Detection Engine | Alerts Emitted | Status | Explanation |
|---|---:|---|---|
| **Legacy Modbus Rules** | **0 alerts** | **BLIND (EVADED)** | Valid FC 4, valid unit ID 1, address in allowed range |
| **Legacy FSM Engine** | **0 alerts** | **BLIND (EVADED)** | Valid request/response sequence and nominal RTT |
| **Cross-Register Invariant Monitor (Ours)** | **1 alerts** | **DETECTED (CONFIRMED)** | Paired causal physical contradiction (`alt-act-sens-100-8e0a50`) |

### Case B: Generation Line Protection Spoofing (Gen IED `185.175.0.8`)
- **Injected Wire Attack**: Legitimate `FC 2` (`DI 8 == True`) followed by `FC 4` (`Input Reg 8 (FC 4)`) response with `start_address=None` reporting spoofed value `5000.0` (within global range).

| Detection Engine | Alerts Emitted | Status | Explanation |
|---|---:|---|---|
| **Legacy Modbus Rules** | **0 alerts** | **BLIND (EVADED)** | Valid FC 4, valid unit ID 1, address in allowed range |
| **Legacy FSM Engine** | **0 alerts** | **BLIND (EVADED)** | Valid request/response sequence and nominal RTT |
| **Cross-Register Invariant Monitor (Ours)** | **1 alerts** | **DETECTED (CONFIRMED)** | Paired causal physical contradiction (`alt-act-sens-200-687c99`) |

### Case C: Feeder Switchgear Spoofing (Feeder IED `185.175.0.4`)
- **Injected Wire Attack**: Legitimate `FC 2` (`DI 8 == False`) followed by `FC 4` (`Input Reg 8 (FC 4)`) response with `start_address=None` reporting spoofed value `0.0` (within global range).

| Detection Engine | Alerts Emitted | Status | Explanation |
|---|---:|---|---|
| **Legacy Modbus Rules** | **0 alerts** | **BLIND (EVADED)** | Valid FC 4, valid unit ID 1, address in allowed range |
| **Legacy FSM Engine** | **0 alerts** | **BLIND (EVADED)** | Valid request/response sequence and nominal RTT |
| **Cross-Register Invariant Monitor (Ours)** | **1 alerts** | **DETECTED (CONFIRMED)** | Paired causal physical contradiction (`alt-act-sens-300-4db925`) |

---

## 4. Dynamical Multi-Step Stateful Attack Surface Formulation (Urbina CCS '16)

Under the dynamical formulation of Urbina et al. (ACM CCS '16), predictive channels with an active estimator $\hat{y}_k$ face dynamic slew-rate limits and two-sided CUSUM cumulative residual bounds:
$$\Delta_T = \min\left(\Delta_{\text{legacy}},\; \text{slew}_{\max} \cdot T,\; \Delta_{\text{steady}} + \frac{\tau}{\max(1, T / \Delta t_{\text{poll}})}\right)$$
Uncoupled registers without an inter-channel predictor $\hat{y}_k$ converge only to $\min(\Delta_{\text{legacy}}, \text{slew}_{\max} \cdot T)$.

| Channel | Legacy $\Delta_T$ | $T=1\text{s}$ | $T=10\text{s}$ | $T=60\text{s}$ | $T=300\text{s}$ | Stationary Bound ($T\to\infty$) |
|---|---:|---:|---:|---:|---:|---:|
| `185.175.0.4:Holding Reg 8 (FC 3)` | **15.0** | 2.00 | 15.00 | 15.00 | 15.00 | **15.00** |
| `185.175.0.4:Input Reg 8 (FC 4)` | **13019.0** | 2169.00 | 2166.50 | 2164.42 | 2164.08 | **2164.00** |
| `185.175.0.5:Holding Reg 35 (FC 3)` | **14.0** | 2.00 | 14.00 | 14.00 | 14.00 | **14.00** |
| `185.175.0.5:Input Reg 5 (FC 4)` | **13060.0** | 2142.00 | 2139.50 | 2137.42 | 2137.08 | **2137.00** |
| `185.175.0.8:Holding Reg 8 (FC 3)` | **15.0** | 2.00 | 15.00 | 15.00 | 15.00 | **15.00** |
| `185.175.0.8:Input Reg 8 (FC 4)` | **12896.0** | 2166.00 | 2163.50 | 2161.42 | 2161.08 | **2161.00** |

---

## 5. Out-of-Sample Clean Generalization (Single Shared Monitor)

A single shared `CrossRegisterInvariantMonitor` calibrated on `network-wide-normal-14.pcap` evaluated `214,127` packets across all 3 physical IEDs in untouched `network-wide-normal-15.pcap` (10.14 hours):

| Metric | Standard | Achieved Substation Performance |
|---|---|---|
| **Evaluated Operational Packets** | Full multi-IED stream | **214,127 packets** |
| **Monitored Physical Controllers** | Single shared monitor | **3 IEDs** (`185.175.0.5`, `185.175.0.8`, `185.175.0.4`) |
| **Continuous Operational Duration** | Multi-hour OOS trace | **10.14 hours** |
| **Substation False Alarms** | 0 allowed | **0 alerts** |
| **Substation False Alarm Rate** | Zero-FA target | **0.0000 FA/h** |

---

## 6. Key Scientific Conclusion

Mining request–response paired physical invariants across `216,716` packets reduces the white-box adversary's stealth deviation by **-41.71%** across all channels and **-83.42%** across coupled channels (up to **-83.64%**), while achieving **0.0000 FA/h** out-of-sample.