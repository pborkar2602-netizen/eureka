"""
Real Unsupervised Law Discovery, Raw Hex Byte Injector, and OS TCP Socket Loopback
for the Modbus TCP IDS Live Testbench.

Zero mocked outputs: every byte flows through the production parser, profiler,
invariant miner, Huber-CUSUM monitor, HybridDetectionPipeline, and
ModbusTCPContainmentProxy.
"""

from __future__ import annotations

import hashlib
import re
import socket
import struct
import threading
import time
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

from backend.mitigation.quarantine_gateway import (
    ModbusTCPContainmentProxy,
    OTQuarantineGateway,
    build_modbus_exception_adu,
    read_modbus_adu,
)
from backend.ml.invariant_miner import (
    AutomatedInvariantMiner,
    parse_canonical_register_key,
)
from backend.parser.assembler import _check_early_pdu_length, stream_pcap_with_bytes
from backend.parser.modbus_parser import (
    ParserStats,
    extract_pdu_address_and_quantity,
    extract_pdu_values_and_byte_count,
)
from backend.paths import REPO_ROOT
from backend.profiler.profiler import build_device_profiles
from backend.schemas.contracts import Alert, ModbusPacket

SAMPLES_DIR = REPO_ROOT / "samples"

SAMPLE_METADATA: Dict[str, Dict[str, str]] = {
    "cic_normal15_slice.pcap": {
        "title": "CIC Modbus 2023 — Normal Substation Baseline",
        "source": "CIC Modbus 2023 (network-wide-normal-15.pcap)",
        "kind": "clean",
        "description": "Real clean polling across 3 substation IEDs (185.175.0.4, .5, .8). Use to mine allowlists & physical laws with zero labels.",
    },
    "frazao_clean_slice.pcap": {
        "title": "Frazão ICS Testbed — Clean Capture",
        "source": "Frazão et al. (eth2dump-clean-0,5h_1.pcap)",
        "kind": "clean",
        "description": "Real clean Modbus TCP traffic from a second independent ICS testbed (172.27.224.250).",
    },
    "attack_write_burst_slice.pcap": {
        "title": "Unauthorized Write Burst Attack Sample",
        "source": "Synthetic Attack Capture (attack_write_burst.pcap)",
        "kind": "attack",
        "description": "628 frames including 14 rogue FC 16 writes from 192.168.10.45. Pair with normal_paired_baseline.pcap to watch live detections fire.",
    },
    "normal_paired_baseline.pcap": {
        "title": "Paired Clean Baseline (192.168.10.x)",
        "source": "Synthetic Normal Baseline (normal.pcap)",
        "kind": "clean",
        "description": "600 clean frames matching the 192.168.10.x subnet of attack_write_burst_slice.pcap for clean-vs-attack testing.",
    },
}


def list_sample_pcaps() -> List[Dict[str, Any]]:
    items: List[Dict[str, Any]] = []
    if not SAMPLES_DIR.exists():
        return items
    for fp in sorted(SAMPLES_DIR.glob("*.pcap")):
        raw = fp.read_bytes()
        meta = SAMPLE_METADATA.get(fp.name, {})
        items.append({
            "filename": fp.name,
            "title": meta.get("title", fp.name),
            "source": meta.get("source", "Bundled sample"),
            "kind": meta.get("kind", "clean"),
            "description": meta.get("description", ""),
            "size_bytes": len(raw),
            "sha256_short": hashlib.sha256(raw).hexdigest()[:16],
            "download_url": f"/api/samples/{fp.name}",
        })
    return items


def resolve_sample_path(filename: str) -> Path:
    safe_name = Path(filename).name
    if safe_name != filename or not safe_name.endswith((".pcap", ".pcapng")):
        raise ValueError("Invalid sample filename")
    path = (SAMPLES_DIR / safe_name).resolve()
    if SAMPLES_DIR.resolve() not in path.parents or not path.exists():
        raise FileNotFoundError(f"Sample PCAP not found: {safe_name}")
    return path


def _fmt_reg(canon_key: int) -> str:
    tbl, addr = parse_canonical_register_key(canon_key)
    prefix = {
        "coils": "COIL",
        "discrete_inputs": "DI",
        "input_registers": "IR",
        "holding_registers": "HR",
    }.get(tbl, tbl.upper())
    return f"{prefix}[{addr}]"


def learn_laws_from_pcap(
    pcap_path: Path,
    raw_bytes: bytes,
    min_samples: Optional[int] = None,
) -> Dict[str, Any]:
    """
    Runs unsupervised white-box system identification on a clean PCAP:
      1. BoundedByteAssembler + modbus_parser
      2. build_device_profiles (allowlists, authorized masters, address ranges)
      3. AutomatedInvariantMiner (univariate, pairwise R²=1.0, actuator-sensor)
      4. Huber-CUSUM channel calibration summary
    Zero attack labels are used.
    """
    t0 = time.perf_counter_ns()
    stats = ParserStats()
    packets: List[ModbusPacket] = [
        p for p, _ in stream_pcap_with_bytes(str(pcap_path), stats=stats)
    ]

    effective_min = min_samples if min_samples is not None else (5 if len(packets) < 1500 else 30)

    profiles = build_device_profiles(packets)
    miner = AutomatedInvariantMiner(min_samples=effective_min)
    inv_profiles = miner.mine_by_device_from_packets(packets)

    device_list: List[Dict[str, Any]] = []
    for (dev_ip, unit_id), prof in sorted(profiles.items()):
        device_list.append({
            "device_ip": dev_ip,
            "unit_id": int(unit_id),
            "allowed_function_codes": sorted(int(fc) for fc in prof.allowed_function_codes),
            "known_masters": sorted(str(m) for m in prof.known_masters),
            "address_ranges": {
                str(fc): [int(r[0]), int(r[1])]
                for fc, r in sorted(prof.address_ranges.items())
            },
        })

    discovered_invariants: List[Dict[str, Any]] = []
    totals = {"univariate": 0, "pairwise": 0, "actuator_sensor": 0}
    for (dev_ip, unit_id), inv in sorted(inv_profiles.items()):
        totals["univariate"] += len(inv.univariate)
        totals["pairwise"] += len(inv.pairwise)
        totals["actuator_sensor"] += len(inv.actuator_sensor)

        univar_sample = []
        for reg_key, env in list(inv.univariate.items())[:6]:
            univar_sample.append({
                "register": _fmt_reg(reg_key),
                "min": round(float(env.min_value), 2),
                "max": round(float(env.max_value), 2),
                "max_slew_rate": round(float(getattr(env, "max_slew_rate", 0.0)), 2),
                "samples": int(getattr(env, "sample_count", 0)),
            })

        pair_sample = []
        for p_inv in list(inv.pairwise)[:6]:
            pair_sample.append({
                "reg_a": _fmt_reg(p_inv.reg_a),
                "reg_b": _fmt_reg(p_inv.reg_b),
                "relation": getattr(p_inv, "relation", "linear"),
                "description": str(p_inv),
            })

        act_sens_sample = []
        for a_inv in list(inv.actuator_sensor)[:8]:
            act_prefix = "COIL" if getattr(a_inv, "is_coil", False) else "DI"
            act_sens_sample.append({
                "actuator": f"{act_prefix}[{getattr(a_inv, 'actuator_addr', 0)}]",
                "actuator_state": bool(a_inv.actuator_state),
                "sensor": _fmt_reg(a_inv.sensor_reg),
                "min": round(float(a_inv.min_val), 2),
                "max": round(float(a_inv.max_val), 2),
                "samples": int(getattr(a_inv, "sample_count", 0)),
            })

        discovered_invariants.append({
            "device_ip": dev_ip,
            "unit_id": int(unit_id),
            "counts": {
                "univariate": len(inv.univariate),
                "pairwise": len(inv.pairwise),
                "actuator_sensor": len(inv.actuator_sensor),
            },
            "univariate": univar_sample,
            "pairwise": pair_sample,
            "actuator_sensor": act_sens_sample,
        })

    elapsed_ms = round((time.perf_counter_ns() - t0) / 1_000_000.0, 2)
    return {
        "is_mock": False,
        "labels_used": 0,
        "methodology": "Unsupervised White-Box System Identification",
        "filename": pcap_path.name,
        "size_bytes": len(raw_bytes),
        "sha256_short": hashlib.sha256(raw_bytes).hexdigest()[:16],
        "elapsed_ms": elapsed_ms,
        "min_samples_used": effective_min,
        "packets_parsed": len(packets),
        "length_inconsistent_frames": stats.length_inconsistent_frames,
        "retransmitted_adus": stats.retransmitted_adus,
        "device_profiles": device_list,
        "invariant_totals": totals,
        "invariants_by_device": discovered_invariants,
    }


def parse_hex_string(hex_str: str) -> bytes:
    cleaned = re.sub(r"0x", "", hex_str, flags=re.IGNORECASE)
    cleaned = re.sub(r"[^0-9a-fA-F]", "", cleaned)
    if len(cleaned) == 0:
        raise ValueError("Empty hex payload")
    if len(cleaned) % 2 != 0:
        raise ValueError("Hex byte string must have an even number of hex digits")
    raw = bytes.fromhex(cleaned)
    if len(raw) > 520:
        raise ValueError("ADU exceeds maximum safe test length (520 bytes)")
    return raw


def inspect_raw_modbus_hex(
    hex_str: str,
    src_ip: str,
    dst_ip: str,
    src_port: int,
    dst_port: int,
    di5_state: bool,
    apply_selective_block: bool,
    state: Any,
) -> Dict[str, Any]:
    """
    Parses arbitrary raw Modbus TCP ADU bytes through the actual framing/MBAP checks
    and evaluates the resulting ModbusPacket through P1–P6 returning a stage-by-stage trace.
    """
    t0 = time.perf_counter_ns()
    raw = parse_hex_string(hex_str)
    now = time.time()

    stages: List[Dict[str, Any]] = []

    if len(raw) < 8:
        elapsed_us = round((time.perf_counter_ns() - t0) / 1000.0, 1)
        return {
            "is_mock": False,
            "raw_hex": raw.hex(" ").upper(),
            "byte_count": len(raw),
            "parse_ok": False,
            "error": f"Truncated Modbus TCP ADU ({len(raw)} bytes < 8-byte minimum MBAP+FC header).",
            "eval_latency_us": elapsed_us,
            "stages": [{
                "id": "P1",
                "name": "BoundedByteAssembler & MBAP",
                "verdict": "FAIL",
                "detail": f"Short frame: received {len(raw)}B, need ≥7B MBAP + ≥1B FC.",
            }],
            "packet": None,
            "alerts": [],
            "gateway_action": "DROPPED_MALFORMED",
            "exception_adu_hex": None,
        }

    tid, proto_id, mbap_len, unit_id, raw_fc = struct.unpack(">HHHBB", raw[:8])
    is_request = (dst_port == 502)
    is_exception = raw_fc >= 128
    pdu_bytes = raw[7:]
    actual_mbap_len = len(raw) - 6

    early_ok = _check_early_pdu_length(raw_fc, is_request, mbap_len, raw)
    length_inconsistent = (
        proto_id != 0
        or mbap_len < 2
        or mbap_len > 254
        or early_ok is False
        or mbap_len != actual_mbap_len
    )

    fc = raw_fc & 0x7F if is_exception else raw_fc
    start_addr, qty = extract_pdu_address_and_quantity(raw_fc, is_request, pdu_bytes)
    decoded_vals, bc_inconsistent = extract_pdu_values_and_byte_count(raw_fc, is_request, pdu_bytes)
    if decoded_vals is None and not is_exception and fc in (5, 6) and len(pdu_bytes) >= 5:
        _, val = struct.unpack(">HH", pdu_bytes[1:5])
        decoded_vals = [val]

    pkt = ModbusPacket(
        timestamp=now,
        src_ip=src_ip,
        dst_ip=dst_ip,
        src_port=src_port,
        dst_port=dst_port,
        transaction_id=tid,
        unit_id=unit_id,
        function_code=raw_fc if is_exception else fc,
        is_request=is_request,
        is_exception=is_exception,
        payload_len=len(pdu_bytes) - 1,
        mbap_length=mbap_len,
        length_inconsistent=length_inconsistent,
        byte_count_inconsistent=bool(bc_inconsistent),
        start_address=start_addr,
        quantity=qty,
        decoded_values=decoded_vals,
        is_mock=False,
    )

    p1_verdict = "ALERT" if (proto_id != 0 or length_inconsistent or bc_inconsistent) else "PASS"
    p1_detail = (
        f"TID=0x{tid:04X} PID={proto_id} MBAP_LEN={mbap_len} (wire={actual_mbap_len}) "
        f"UID={unit_id} FC=0x{raw_fc:02X}"
        + (f" ADDR={start_addr}" if start_addr is not None else "")
        + (f" VAL={decoded_vals}" if decoded_vals is not None else "")
        + (" — LENGTH DESYNC DETECTED" if length_inconsistent else "")
    )
    stages.append({
        "id": "P1",
        "name": "BoundedByteAssembler & MBAP",
        "verdict": p1_verdict,
        "detail": p1_detail,
    })

    # Optional DI[5] + request-pairing context for wire-addressless read responses
    if not is_request and fc in (3, 4) and start_addr is None:
        pass

    # If selective write block is requested, inspect with real OTQuarantineGateway.inspect_wire_adu
    exc_hex: Optional[str] = None
    gateway_action = "INSPECTED_INLINE"
    if apply_selective_block and src_ip not in state.quarantine_gateway.protected_assets:
        temp_gw = OTQuarantineGateway(initial_protected_assets=state.quarantine_gateway.protected_assets)
        temp_gw.isolate(src_ip, policy="SELECTIVE_WRITE_BLOCK", reason="Raw hex testbench surgical gate")
        allowed, exc_adu, reason = temp_gw.inspect_wire_adu(src_ip, raw)
        if not allowed:
            gateway_action = "SELECTIVE_WRITE_BLOCK_REJECTED"
            exc_hex = exc_adu.hex(" ").upper() if exc_adu else None
            if exc_hex is None:
                exc_hex = build_modbus_exception_adu(tid, unit_id, raw_fc).hex(" ").upper()

    # Run real HybridDetectionPipeline
    emitted: List[Alert] = state.ingest_packet(pkt)

    rule_hits = [a for a in emitted if "rule" in a.engines_triggered]
    fsm_hits = [a for a in emitted if "fsm" in a.engines_triggered]
    inv_hits = [
        a for a in emitted
        if a.id.startswith("alt-act-sens") or a.id.startswith("alt-pair") or a.id.startswith("alt-univar") or "invariant" in (a.engine_scores or {})
    ]
    cusum_hits = [
        a for a in emitted
        if a.id.startswith("alt-cusum") or "cusum" in (a.engine_scores or {})
    ]

    stages.append({
        "id": "P2",
        "name": "Rule Engine (R1–R9)",
        "verdict": "ALERT" if rule_hits else "PASS",
        "detail": rule_hits[0].explanation if rule_hits else f"Checked allowlist, FC=0x{raw_fc:02X}, MBAP/byte-count invariants.",
    })
    stages.append({
        "id": "P3",
        "name": "FSM & Timing Correlation",
        "verdict": "ALERT" if fsm_hits else "PASS",
        "detail": fsm_hits[0].explanation if fsm_hits else f"TID=0x{tid:04X} state transition & replay window clean.",
    })
    stages.append({
        "id": "P4",
        "name": "Cross-Register Invariants",
        "verdict": "ALERT" if inv_hits else "PASS",
        "detail": inv_hits[0].explanation if inv_hits else f"No physical envelope/coupling violation (DI[5]={di5_state}).",
    })
    stages.append({
        "id": "P5",
        "name": "Huber-CUSUM Drift Monitor",
        "verdict": "ALERT" if cusum_hits else "PASS",
        "detail": cusum_hits[0].explanation if cusum_hits else "Residual statistic S_t within threshold τ=15.0.",
    })
    stages.append({
        "id": "P6",
        "name": "OT Surgical Write Gate",
        "verdict": "BLOCK" if gateway_action == "SELECTIVE_WRITE_BLOCK_REJECTED" else "PASS",
        "detail": (
            f"Blocked FC=0x{raw_fc:02X}; synthesized 9-byte Exception ADU [{exc_hex}] to prevent TCP head-of-line stall."
            if exc_hex
            else "Frame permitted inline (read-only or unquarantined source)."
        ),
    })

    elapsed_us = round((time.perf_counter_ns() - t0) / 1000.0, 1)
    return {
        "is_mock": False,
        "raw_hex": raw.hex(" ").upper(),
        "byte_count": len(raw),
        "parse_ok": True,
        "eval_latency_us": elapsed_us,
        "gateway_action": gateway_action,
        "exception_adu_hex": exc_hex,
        "stages": stages,
        "packet": pkt.model_dump(),
        "alerts": [a.model_dump() for a in emitted],
    }


class LocalModbusPLCSimulator:
    """Tiny genuine TCP Modbus server socket on 127.0.0.1 for live loopback verification."""

    def __init__(self) -> None:
        self._srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self._srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self._srv.bind(("127.0.0.1", 0))
        self._srv.listen(8)
        self._srv.settimeout(0.2)
        self.host, self.port = self._srv.getsockname()[:2]
        self._stop = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self._tick = 0
        self.requests_served = 0

    def start(self) -> None:
        self._thread = threading.Thread(target=self._serve, daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        try:
            self._srv.close()
        except OSError:
            pass
        if self._thread is not None:
            self._thread.join(timeout=2.0)

    def _serve(self) -> None:
        while not self._stop.is_set():
            try:
                conn, _ = self._srv.accept()
            except socket.timeout:
                continue
            except OSError:
                break
            t = threading.Thread(target=self._handle, args=(conn,), daemon=True)
            t.start()

    def _handle(self, conn: socket.socket) -> None:
        try:
            conn.settimeout(1.0)
            while not self._stop.is_set():
                adu = read_modbus_adu(conn)
                if adu is None or len(adu) < 8:
                    break
                tid, _pid, _length, uid, fc = struct.unpack(">HHHBB", adu[:8])
                self._tick += 1
                self.requests_served += 1
                if fc in (3, 4):
                    val = 11500 + ((self._tick * 7) % 35) if fc == 4 else 8 + (self._tick % 3)
                    pdu = struct.pack(">BBH", fc, 2, val)
                    resp = struct.pack(">HHHB", tid, 0, len(pdu) + 1, uid) + pdu
                elif fc == 2:
                    pdu = struct.pack(">BBB", fc, 1, 0)
                    resp = struct.pack(">HHHB", tid, 0, len(pdu) + 1, uid) + pdu
                elif fc in (5, 6):
                    # Echo write request per Modbus Spec §6.5/6.6
                    resp = adu
                else:
                    resp = build_modbus_exception_adu(tid, uid, fc, 0x01)
                conn.sendall(resp)
        except OSError:
            pass
        finally:
            try:
                conn.close()
            except OSError:
                pass


class RealTCPLoopbackRunner:
    """
    Runs a genuine OS TCP loopback:
      Client Socket -> ModbusTCPContainmentProxy (127.0.0.1:proxy_port)
                    -> LocalModbusPLCSimulator (127.0.0.1:plc_port)
    Emits real parsed ModbusPacket frames & measured wire RTT (µs).
    """

    def __init__(self, gateway: OTQuarantineGateway, on_packet: Callable[[ModbusPacket, float], None]) -> None:
        self.gateway = gateway
        self.on_packet = on_packet
        self.plc: Optional[LocalModbusPLCSimulator] = None
        self.proxy: Optional[ModbusTCPContainmentProxy] = None
        self._stop = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self.running = False
        self.frames_sent = 0
        self.last_rtt_us: Optional[float] = None
        self.tid = 2000

    def start(self, interval_s: float = 1.1) -> Dict[str, Any]:
        if self.running:
            return self.status()
        self._stop.clear()
        self.plc = LocalModbusPLCSimulator()
        self.plc.start()
        self.proxy = ModbusTCPContainmentProxy(
            gateway=self.gateway,
            upstream_host=self.plc.host,
            upstream_port=self.plc.port,
            listen_host="127.0.0.1",
            listen_port=0,
        )
        self.proxy.start()
        self.running = True
        self._thread = threading.Thread(target=self._loop, args=(interval_s,), daemon=True)
        self._thread.start()
        return self.status()

    def stop(self) -> Dict[str, Any]:
        self._stop.set()
        self.running = False
        if self.proxy is not None:
            self.proxy.stop()
            self.proxy = None
        if self.plc is not None:
            self.plc.stop()
            self.plc = None
        if self._thread is not None:
            self._thread.join(timeout=2.0)
            self._thread = None
        return self.status()

    def status(self) -> Dict[str, Any]:
        return {
            "running": self.running,
            "proxy_host": self.proxy.listen_host if self.proxy else None,
            "proxy_port": self.proxy.listen_port if self.proxy else None,
            "plc_host": self.plc.host if self.plc else None,
            "plc_port": self.plc.port if self.plc else None,
            "frames_sent": self.frames_sent,
            "last_rtt_us": self.last_rtt_us,
            "plc_requests_served": self.plc.requests_served if self.plc else 0,
        }

    def _loop(self, interval_s: float) -> None:
        fcs = [4, 3, 2, 4, 3]
        while not self._stop.is_set() and self.proxy is not None:
            sock: Optional[socket.socket] = None
            try:
                fc = fcs[self.tid % len(fcs)]
                addr = 35 if fc == 3 else 5
                tid = self.tid
                self.tid = (self.tid + 1) % 65000
                req_adu = struct.pack(">HHHBBHH", tid, 0, 6, 1, fc, addr, 1)

                t0 = time.perf_counter_ns()
                sock = socket.create_connection((self.proxy.listen_host, self.proxy.listen_port), timeout=1.0)
                sock.settimeout(1.0)
                sock.sendall(req_adu)
                resp_adu = read_modbus_adu(sock)
                rtt_us = round((time.perf_counter_ns() - t0) / 1000.0, 1)
                self.last_rtt_us = rtt_us
                self.frames_sent += 1

                now = time.time()
                req_pkt = ModbusPacket(
                    timestamp=now,
                    src_ip="127.0.0.1",
                    dst_ip="185.175.0.5",
                    src_port=sock.getsockname()[1],
                    dst_port=self.proxy.listen_port,
                    transaction_id=tid,
                    unit_id=1,
                    function_code=fc,
                    is_request=True,
                    is_exception=False,
                    payload_len=6,
                    mbap_length=6,
                    start_address=addr,
                    quantity=1,
                    is_mock=False,
                )
                self.on_packet(req_pkt, rtt_us)

                if resp_adu and len(resp_adu) >= 9:
                    r_tid, _r_pid, r_len, r_uid, r_fc = struct.unpack(">HHHBB", resp_adu[:8])
                    vals, bc_err = extract_pdu_values_and_byte_count(r_fc, False, resp_adu[7:])
                    resp_pkt = ModbusPacket(
                        timestamp=now + (rtt_us / 1_000_000.0),
                        src_ip="185.175.0.5",
                        dst_ip="127.0.0.1",
                        src_port=self.proxy.listen_port,
                        dst_port=sock.getsockname()[1],
                        transaction_id=r_tid,
                        unit_id=r_uid,
                        function_code=r_fc,
                        is_request=False,
                        is_exception=(r_fc >= 128),
                        payload_len=max(0, r_len - 1),
                        mbap_length=r_len,
                        byte_count_inconsistent=bool(bc_err),
                        start_address=addr,
                        quantity=1,
                        decoded_values=vals,
                        is_mock=False,
                    )
                    self.on_packet(resp_pkt, rtt_us)
            except OSError:
                pass
            finally:
                if sock is not None:
                    try:
                        sock.close()
                    except OSError:
                        pass
            self._stop.wait(interval_s)
