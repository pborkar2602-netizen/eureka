import type { ModbusPacket } from '@/types/contract';
import type { UseStreamReturn } from '@/hooks/useStream';

export interface ConsoleTrafficProps {
  stream: UseStreamReturn;
  onInspectPacket?: (packet: ModbusPacket) => void;
}

export function ConsoleTraffic({ stream, onInspectPacket }: ConsoleTrafficProps) {
  const { packets } = stream;

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold font-display">Live Modbus Traffic</h2>
          <p className="font-mono text-xs text-[var(--text-muted)]">
            Inspecting port 502 frame captures ({packets.length} / 500) — click any row to open the Byte-Level MBAP/PDU Hex Dissector
          </p>
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden min-w-0">
        {packets.length > 0 ? (
          <div data-testid="traffic-table-container" className="overflow-x-auto min-w-0 w-full">
            <table className="w-full min-w-[650px] text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-ui)] text-[var(--text-muted)] text-[11px] uppercase tracking-wider">
                  <th className="p-3">Time</th>
                  <th className="p-3">Trans ID</th>
                  <th className="p-3">Source IP:Port</th>
                  <th className="p-3">Destination IP:Port</th>
                  <th className="p-3">Unit</th>
                  <th className="p-3">FC</th>
                  <th className="p-3">Type</th>
                  <th data-testid="last-column-header" className="p-3">Length</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {packets.map((p, idx) => (
                  <tr
                    key={idx}
                    onClick={() => onInspectPacket?.(p)}
                    className={`transition-colors ${
                      onInspectPacket ? 'cursor-pointer hover:bg-[#E89624]/10' : 'hover:bg-[#E89624]/5'
                    }`}
                  >
                    <td className="p-3 text-[var(--text-muted)] tabular-nums">
                      {new Date(p.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="p-3 text-[var(--text-primary)] font-semibold tabular-nums">{p.transaction_id}</td>
                    <td className="p-3 text-[var(--text-secondary)]">{p.src_ip}:{p.src_port}</td>
                    <td className="p-3 text-[var(--text-secondary)]">{p.dst_ip}:{p.dst_port}</td>
                    <td className="p-3 text-[#E89624] font-bold">{p.unit_id}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-primary)]">
                        FC {p.function_code}
                      </span>
                    </td>
                    <td className="p-3">
                      {p.length_inconsistent ? (
                        <span className="text-[#EF4444] font-bold">MBAP MISMATCH</span>
                      ) : p.is_exception ? (
                        <span className="text-[#EF4444] font-bold">EXCEPTION</span>
                      ) : p.is_request ? (
                        <span className="text-[#E89624]">REQUEST</span>
                      ) : (
                        <span className="text-[#22C55E]">RESPONSE</span>
                      )}
                    </td>
                    <td className="p-3 text-[var(--text-muted)] tabular-nums">{p.payload_len} B</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-16 text-center font-mono text-xs text-[var(--text-muted)] italic">
            No packet frames captured yet. Connect to live stream or launch a scenario in Attack Lab.
          </div>
        )}
      </div>
    </div>
  );
}
