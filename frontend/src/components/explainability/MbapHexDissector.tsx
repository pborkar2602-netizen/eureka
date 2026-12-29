import { useEffect, useMemo, useState } from 'react';
import type { ModbusPacket } from '@/types/contract';
import type { HexByteSegment } from '@/types/hackathon';

function toHex(n: number, bytes: number): string[] {
  const clamped = Math.max(0, Math.floor(n)) & (bytes === 1 ? 0xff : 0xffff);
  if (bytes === 1) return [clamped.toString(16).toUpperCase().padStart(2, '0')];
  return [
    ((clamped >> 8) & 0xff).toString(16).toUpperCase().padStart(2, '0'),
    (clamped & 0xff).toString(16).toUpperCase().padStart(2, '0'),
  ];
}

function toBits(hexBytes: string[]): string {
  return hexBytes
    .map((h) => parseInt(h, 16).toString(2).padStart(8, '0'))
    .join(' ');
}

const FC_NAMES: Record<number, string> = {
  1: 'Read Coils',
  2: 'Read Discrete Inputs',
  3: 'Read Holding Registers',
  4: 'Read Input Registers',
  5: 'Write Single Coil',
  6: 'Write Single Register',
  15: 'Write Multiple Coils',
  16: 'Write Multiple Registers',
  43: 'Encapsulated Interface Transport (MEI)',
};

export function buildMbapSegments(packet: ModbusPacket): HexByteSegment[] {
  const fc = packet.function_code;
  const isException = Boolean(packet.is_exception) || fc >= 128;
  const isReadResp = !packet.is_request && !isException && [1, 2, 3, 4].includes(fc);
  const isCoilRead = fc === 1 || fc === 2;
  const isMei43 = fc === 43 && packet.is_request && !isException;
  const isWrite = [5, 6, 15, 16].includes(fc);
  const addr = packet.start_address ?? 0;

  const valRaw =
    packet.decoded_values && packet.decoded_values.length > 0
      ? typeof packet.decoded_values[0] === 'boolean'
        ? fc === 5
          ? packet.decoded_values[0]
            ? 0xff00
            : 0x0000
          : packet.decoded_values[0]
            ? 1
            : 0
        : Number(packet.decoded_values[0])
      : packet.quantity ?? 1;

  const actualPayloadLen = isException
    ? 3
    : isReadResp
      ? isCoilRead
        ? 4
        : 5
      : isMei43
        ? 5
        : Math.max(6, packet.payload_len || 6);

  const declaredLen = packet.mbap_length ?? actualPayloadLen;

  const header: HexByteSegment[] = [
    {
      id: 'tid',
      label: 'Transaction ID',
      shortLabel: 'TID',
      offset: '0x00–01',
      lengthBytes: 2,
      bytes: toHex(packet.transaction_id ?? 0, 2),
      colorClass: '',
      badgeBg: '',
      decodedValue: `${packet.transaction_id ?? 0} (0x${(packet.transaction_id ?? 0).toString(16).toUpperCase().padStart(4, '0')})`,
      explanation: 'Pairs each Modbus request with its PLC response. Non-retransmission duplicates trigger L2 FSM Replay alerts.',
    },
    {
      id: 'pid',
      label: 'Protocol ID',
      shortLabel: 'PID',
      offset: '0x02–03',
      lengthBytes: 2,
      bytes: ['00', '00'],
      colorClass: '',
      badgeBg: '',
      decodedValue: '0x0000 (Modbus TCP)',
      explanation: 'Always 0x0000 for standard Modbus TCP per Modbus Messaging Specification v1.0b §4.1.',
    },
    {
      id: 'len',
      label: 'MBAP Length',
      shortLabel: 'LEN',
      offset: '0x04–05',
      lengthBytes: 2,
      bytes: toHex(declaredLen, 2),
      colorClass: '',
      badgeBg: '',
      decodedValue: packet.length_inconsistent
        ? `${declaredLen} bytes (MISMATCH vs actual ${packet.payload_len}B)`
        : `${declaredLen} bytes`,
      explanation: packet.length_inconsistent
        ? 'ANOMALY (Rule R9): Declared MBAP Length disagrees with reassembled TCP PDU size — parser desynchronization attack.'
        : 'Byte count including Unit ID + PDU. Verified strictly against wire length (v1.1b3).',
      isAnomalous: Boolean(packet.length_inconsistent),
    },
    {
      id: 'uid',
      label: 'Unit ID',
      shortLabel: 'UID',
      offset: '0x06',
      lengthBytes: 1,
      bytes: toHex(packet.unit_id ?? 1, 1),
      colorClass: '',
      badgeBg: '',
      decodedValue: `Slave / IED #${packet.unit_id ?? 1}`,
      explanation: 'Identifies the target downstream PLC or serial RTU behind a TCP gateway.',
    },
  ];

  // Exception Response: LEN=00 03, FC|0x80, ExceptionCode
  if (isException) {
    const wireFc = (fc & 0x7f) | 0x80;
    const baseFc = fc & 0x7f;
    return [
      ...header,
      {
        id: 'fc',
        label: 'Exception Function Code',
        shortLabel: 'FC|80',
        offset: '0x07',
        lengthBytes: 1,
        bytes: toHex(wireFc, 1),
        colorClass: '',
        badgeBg: '',
        decodedValue: `0x${wireFc.toString(16).toUpperCase().padStart(2, '0')} (Exception for FC ${baseFc})`,
        explanation:
          'MSB set (FC | 0x80) signals a Modbus Exception Response per spec §7. Synthesized inline by ModbusTCPContainmentProxy on blocked writes.',
        isAnomalous: true,
      },
      {
        id: 'exc',
        label: 'Exception Code',
        shortLabel: 'EXC',
        offset: '0x08',
        lengthBytes: 1,
        bytes: ['01'],
        colorClass: '',
        badgeBg: '',
        decodedValue: '0x01 — Illegal Function',
        explanation:
          'Keeps persistent TCP sockets ACKed without head-of-line blocking when SELECTIVE_WRITE_BLOCK rejects rogue writes.',
        isAnomalous: true,
      },
    ];
  }

  // FC 01-04 Read Response: Byte Count + Data Payload (NO start_address on wire!)
  if (isReadResp) {
    const byteCount = isCoilRead ? 1 : 2;
    const dataBytes = isCoilRead ? toHex(valRaw & 0xff, 1) : toHex(valRaw, 2);
    const decodedText = isCoilRead
      ? `${packet.decoded_values?.[0] ? 'TRUE (0x01)' : 'FALSE (0x00)'} [Paired DI/Coil ${addr}]`
      : `${valRaw} (0x${(Math.max(0, Math.floor(valRaw)) & 0xffff).toString(16).toUpperCase().padStart(4, '0')}) [Paired Reg ${addr}]`;
    return [
      ...header,
      {
        id: 'fc',
        label: 'Function Code',
        shortLabel: 'FC',
        offset: '0x07',
        lengthBytes: 1,
        bytes: toHex(fc, 1),
        colorClass: '',
        badgeBg: '',
        decodedValue: `FC ${fc} — ${FC_NAMES[fc] ?? 'Read Response'} (Resp)`,
        explanation: 'Read response preserved during surgical containment to keep SCADA visibility at 100%.',
      },
      {
        id: 'bc',
        label: 'Byte Count',
        shortLabel: 'BC',
        offset: '0x08',
        lengthBytes: 1,
        bytes: toHex(byteCount, 1),
        colorClass: '',
        badgeBg: '',
        decodedValue: `${byteCount} byte${byteCount > 1 ? 's' : ''} (Spec §6.${fc})`,
        explanation:
          'FC 01–04 responses omit start_address on the wire! Our engine performs stateful request–response TID pairing to recover the exact register index.',
      },
      {
        id: 'data',
        label: isCoilRead ? 'Coil / DI Bit Status' : 'Register Value Payload',
        shortLabel: 'DATA',
        offset: isCoilRead ? '0x09' : '0x09–0A',
        lengthBytes: byteCount,
        bytes: dataBytes,
        colorClass: '',
        badgeBg: '',
        decodedValue: decodedText,
        explanation:
          'Decoded sensor measurement checked in O(1) against cross-register causal laws (e.g., DI[5]=0 ⇒ IR[5] ∈ [9,948, 12,085]) and Huber-CUSUM.',
      },
    ];
  }

  // FC 43 MEI Request (Read Device Identification)
  if (isMei43) {
    return [
      ...header,
      {
        id: 'fc',
        label: 'Function Code',
        shortLabel: 'FC',
        offset: '0x07',
        lengthBytes: 1,
        bytes: ['2B'],
        colorClass: '',
        badgeBg: '',
        decodedValue: 'FC 43 (0x2B) — Encapsulated Interface Transport (MEI)',
        explanation: 'Unauthorized diagnostic probe frequently used for PLC firmware/vendor fingerprinting (Rule R3).',
        isAnomalous: true,
      },
      {
        id: 'mei',
        label: 'MEI Type',
        shortLabel: 'MEI',
        offset: '0x08',
        lengthBytes: 1,
        bytes: ['0E'],
        colorClass: '',
        badgeBg: '',
        decodedValue: '0x0E — Read Device Identification',
        explanation: 'Modbus spec §6.21 sub-function enumerating vendor name, product code, and revision.',
        isAnomalous: true,
      },
      {
        id: 'devid',
        label: 'Read Dev ID Code',
        shortLabel: 'DEVID',
        offset: '0x09',
        lengthBytes: 1,
        bytes: ['01'],
        colorClass: '',
        badgeBg: '',
        decodedValue: '0x01 — Basic Device ID',
        explanation: 'Requests basic device identification objects from the target IED.',
      },
      {
        id: 'objid',
        label: 'Object ID',
        shortLabel: 'OBJ',
        offset: '0x0A',
        lengthBytes: 1,
        bytes: ['00'],
        colorClass: '',
        badgeBg: '',
        decodedValue: '0x00 — VendorName',
        explanation: 'Starting object offset requested by the client.',
      },
    ];
  }

  // Standard Requests (FC 1-6) & FC 5/6 Echo Responses
  return [
    ...header,
    {
      id: 'fc',
      label: 'Function Code',
      shortLabel: 'FC',
      offset: '0x07',
      lengthBytes: 1,
      bytes: toHex(fc, 1),
      colorClass: '',
      badgeBg: '',
      decodedValue: `FC ${fc} — ${FC_NAMES[fc] ?? 'Vendor / Diagnostic'}`,
      explanation: isWrite
        ? 'Write command modifies live physical PLC coils or registers. Dropped by SELECTIVE_WRITE_BLOCK when unauthorized.'
        : 'Read command preserved during surgical containment to keep SCADA visibility intact.',
      isAnomalous: fc === 43 || Boolean(packet.is_exception),
    },
    {
      id: 'addr',
      label: 'Start Address',
      shortLabel: 'ADDR',
      offset: '0x08–09',
      lengthBytes: 2,
      bytes: toHex(addr, 2),
      colorClass: '',
      badgeBg: '',
      decodedValue: `Register ${addr} (0x${addr.toString(16).toUpperCase().padStart(4, '0')})`,
      explanation: 'Target coil, discrete input, input register, or holding register offset in PLC memory map.',
    },
    {
      id: 'data',
      label: isWrite ? 'Write Value / Payload' : 'Quantity',
      shortLabel: isWrite ? 'VAL' : 'QTY',
      offset: '0x0A–0B',
      lengthBytes: 2,
      bytes: toHex(valRaw, 2),
      colorClass: '',
      badgeBg: '',
      decodedValue: `${valRaw} (${typeof packet.decoded_values?.[0] === 'boolean' ? String(packet.decoded_values[0]).toUpperCase() : `0x${(Math.max(0, Math.floor(valRaw)) & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`})`,
      explanation: isWrite
        ? 'Written register/coil value checked against allowed write ranges (R4/R8) and rate ceilings (R5).'
        : 'Number of contiguous registers or bits requested from the PLC.',
    },
  ];
}

export interface MbapHexDissectorProps {
  packet: ModbusPacket;
  compact?: boolean;
}

export function MbapHexDissector({ packet, compact = false }: MbapHexDissectorProps) {
  const segments = useMemo(() => buildMbapSegments(packet), [packet]);
  const [selectedId, setSelectedId] = useState<string>(
    packet.length_inconsistent ? 'len' : packet.is_exception ? 'exc' : 'fc'
  );
  const [scanIdx, setScanIdx] = useState(0);

  useEffect(() => {
    setSelectedId(packet.length_inconsistent ? 'len' : packet.is_exception ? 'exc' : 'fc');
  }, [packet.transaction_id, packet.function_code, packet.length_inconsistent, packet.is_exception]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setScanIdx((prev) => (prev + 1) % Math.max(1, segments.length));
    }, 650);
    return () => window.clearInterval(id);
  }, [segments.length]);

  const selected = segments.find((s) => s.id === selectedId) ?? segments[0];
  const actualWireBytes = segments.reduce((acc, s) => acc + s.lengthBytes, 0);
  const actualPduPlusUid = Math.max(0, actualWireBytes - 6);
  const declaredLen = packet.mbap_length ?? actualPduPlusUid;
  const overhangBytes = packet.length_inconsistent ? Math.max(0, declaredLen - actualPduPlusUid) : 0;

  return (
    <div className="bg-[#0B0D10] text-[#ECEBE6] border border-[var(--border-ui)] overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[0.14em] uppercase">
        <div className="flex items-center gap-2 text-[#ECEBE6]">
          <span className={`w-1.5 h-1.5 ${packet.length_inconsistent || packet.is_exception ? 'bg-[#EF4444]' : 'bg-[#E89624]'}`} />
          <span>MBAP / PDU DISSECTOR · {actualWireBytes}B WIRE</span>
        </div>
        <span className="text-[#5E636E] tabular-nums">
          {packet.src_ip} → {packet.dst_ip}:502
        </span>
      </div>

      <div className={`p-4 ${compact ? 'space-y-3' : 'space-y-4'}`}>
        {/* Byte Offset Framing Ruler */}
        <div className="flex items-center justify-between font-mono text-[9px] text-[#5E636E] tracking-[0.1em] uppercase">
          <span>OFFSET 0x00 .. 0x{(actualWireBytes - 1).toString(16).toUpperCase().padStart(2, '0')}</span>
          <span>
            {packet.is_exception
              ? 'EXCEPTION ADU (SPEC §7)'
              : !packet.is_request && [1, 2, 3, 4].includes(packet.function_code)
                ? 'READ RESPONSE (NO ADDR ON WIRE)'
                : 'STANDARD ADU (SPEC v1.1b3)'}
          </span>
        </div>

        {/* Hex Cells + Optional Phantom Desync Bracket */}
        <div className="flex flex-wrap sm:flex-nowrap gap-px bg-[var(--border-subtle)] border border-[var(--border-subtle)]">
          {segments.map((seg, idx) => {
            const active = seg.id === selectedId;
            const scanning = idx === scanIdx;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => setSelectedId(seg.id)}
                onMouseEnter={() => setSelectedId(seg.id)}
                style={{
                  flex: `${seg.lengthBytes} 1 0%`,
                  boxShadow: scanning && !active ? 'inset 0 2px 0 0 rgba(232,150,36,0.55)' : 'none',
                }}
                className={`min-w-[54px] px-2 py-2.5 text-left transition-colors cursor-pointer relative ${
                  seg.isAnomalous
                    ? active
                      ? 'bg-[#EF4444] text-white'
                      : 'bg-[#EF4444]/20 text-[#FCA5A5]'
                    : active
                      ? 'bg-[#E89624] text-[#0A0B0D]'
                      : 'bg-[#0F1115] text-[#ECEBE6] hover:bg-[#15181E]'
                }`}
              >
                <div
                  className={`font-mono text-[8.5px] tracking-[0.12em] uppercase mb-0.5 flex justify-between gap-1 ${
                    active ? (seg.isAnomalous ? 'text-white/85' : 'text-[#0A0B0D]/75') : 'text-[#5E636E]'
                  }`}
                >
                  <span>{seg.shortLabel}</span>
                  <span>{seg.lengthBytes}B</span>
                </div>
                <div className="font-mono text-[12px] font-bold tracking-[0.06em] tabular-nums whitespace-nowrap">
                  {seg.bytes.join(' ')}
                </div>
              </button>
            );
          })}

          {overhangBytes > 0 && (
            <div
              style={{ flex: `${Math.min(4, overhangBytes * 0.5)} 1 0%` }}
              className="min-w-[104px] px-2.5 py-2 border border-dashed border-[#EF4444] bg-[#EF4444]/10 flex flex-col justify-center animate-pulse"
            >
              <div className="font-mono text-[8px] font-bold tracking-[0.12em] text-[#EF4444] uppercase">
                +{overhangBytes}B PHANTOM
              </div>
              <div className="font-mono text-[9.5px] text-[#FCA5A5] whitespace-nowrap">
                DESYNC GAP
              </div>
            </div>
          )}
        </div>

        {/* Selected Field Spec + Binary Bitstream */}
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="text-[#E89624] font-bold uppercase tracking-[0.1em]">
                  {selected.label}
                </span>
                <span className="text-[#ECEBE6]">{selected.decodedValue}</span>
                {selected.isAnomalous && (
                  <span className="px-1.5 py-0.5 bg-[#EF4444] text-white text-[9px] font-bold tracking-[0.12em] uppercase">
                    ANOMALY
                  </span>
                )}
              </div>
              <p className="font-mono text-[10.5px] text-[#9CA0A8] leading-relaxed">
                {selected.explanation}
              </p>
            </div>
            <span className="font-mono text-[10px] text-[#5E636E] shrink-0 tabular-nums">
              {selected.offset} · {selected.lengthBytes}B
            </span>
          </div>

          <div className="px-3 py-1.5 bg-[#07080A] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
            <span className="text-[#5E636E] uppercase tracking-[0.14em]">RAW BITSTREAM</span>
            <span className="text-[#E89624] tracking-[0.12em] tabular-nums">
              {toBits(selected.bytes)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
