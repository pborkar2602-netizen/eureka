# Modbus IDS Benchmark Evaluation Plan

## 1. Benchmark Scoring Units
- **CIC Modbus 2023**: Evaluated per discrete ground-truth attack window and target IP (`target_ip`, `[t_start, t_end]`). A window with $\ge 1$ matching alert is a True Positive (TP); an unalerted window is a False Negative (FN); alerts outside all attack windows are False Positives (FP).
- **Frazão et al.**: Evaluated per file. Attack files with $\ge 1$ alert are TP; clean files with 0 alerts are True Negatives (TN).
- **Lemay & Fernandez SCADA**: Evaluated per labelled attack interval derived from ground-truth attack logs.

## 2. Formal Benchmark Exclusions
1. **substation-0.pcap**: Port 1099 Java RMI traffic only (0 port 502 Modbus frames; 22.5 hours post-attack).
2. **veth291ab9a-15.pcap & substation-16.pcap**: Capture windows do not overlap any attack log intervals at shift 0 or +3h.
3. **108 Unlabelled Length Frames**: 96 frames on `185.175.0.5` and 12 on `185.175.0.4` on 2023-03-21 lack ground-truth logs and are excluded from benchmark scoring.
4. **Transport Floods**: Pure network/transport floods (ICMP/SYN) carrying zero Modbus frames are excluded from Modbus application-layer scoring.

## 3. Core Evaluation Metrics
- **Accuracy**: $A = \frac{\text{TP} + \text{TN}}{\text{TP} + \text{TN} + \text{FP} + \text{FN}}$
- **Precision**: $P = \frac{\text{TP}}{\text{TP} + \text{FP}}$
- **Recall (Detection Rate)**: $R = \frac{\text{TP}}{\text{TP} + \text{FN}}$
- **$F_1$-Score**: $F_1 = 2 \cdot \frac{P \cdot R}{P + R}$
- **False Alert Rate**: Emitted false alerts per clean operational hour ($\text{FA/h} = \text{FP} / T_{\text{clean\_hours}}$).

## 4. Candidate Metric Formulations (Mapped to cc1.docx §7.2)
1. **Window-Level Aggregated Classification (Primary / Default)**: Maps alerts into temporal windows aligned with attack intervals and alert cooldown ($T_{\text{cooldown}} = 5.0\text{ s}$). Avoids flood-weight distortion where a single DDoS event produces thousands of redundant TPs.
2. **Strict Transaction-Level Matching (Candidate 2)**: Evaluates every individual reassembled Modbus transaction against packet timestamps; required for fine-grained auditing of single-packet anomalies (e.g. length manipulation, unauthorized write commands).
3. **Continuous Event Tolerance Matching ($\tau = \pm 2.0\text{ s}$, Candidate 3)**: Evaluates continuous-time alert streams against ground-truth boundaries with a 2-second timestamp quantization buffer, penalizing burst false alerts within quiet operational intervals.
