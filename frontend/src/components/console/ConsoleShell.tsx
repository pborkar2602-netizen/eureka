import { useEffect, useMemo, useRef, useState } from 'react';
import { Routes, Route, NavLink, Link } from 'react-router-dom';
import { ConsoleSidebar } from './ConsoleSidebar';
import { ConsoleTopBar } from './ConsoleTopBar';
import { ConsoleOverview } from '@/pages/ConsoleOverview';
import { ConsoleTraffic } from '@/pages/ConsoleTraffic';
import { ConsoleAlerts } from '@/pages/ConsoleAlerts';
import { ConsoleAttackLab } from '@/pages/ConsoleAttackLab';
import { ConsoleTopology } from '@/pages/ConsoleTopology';
import { BenchmarksPage } from '@/pages/BenchmarksPage';
import { ExplainabilityDrawer } from '@/components/explainability/ExplainabilityDrawer';
import { useStream } from '@/hooks/useStream';
import { simulateScenarioRun } from '@/data/scenarios';
import { API_BASE_URL } from '@/config/api';
import type { Alert, ModbusPacket } from '@/types/contract';
import type { QuarantinePolicy, ScenarioRunResult } from '@/types/hackathon';
import { OverviewIcon, TrafficIcon, AlertsIcon, ReplayIcon, ExitIcon } from '@/components/common/Icons';

export interface ConsoleShellProps {
  onOpenCommandPalette?: () => void;
}

export function ConsoleShell({ onOpenCommandPalette }: ConsoleShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [autoStream, setAutoStream] = useState(true);
  const stream = useStream();

  const [backendLive, setBackendLive] = useState(false);
  const [demoPackets, setDemoPackets] = useState<ModbusPacket[]>([]);
  const [demoAlerts, setDemoAlerts] = useState<Alert[]>([]);
  const [demoRate, setDemoRate] = useState<number>(0);
  const [drawerAlert, setDrawerAlert] = useState<Alert | null>(null);
  const [drawerPacket, setDrawerPacket] = useState<ModbusPacket | null>(null);
  const [isolatedMap, setIsolatedMap] = useState<Record<string, QuarantinePolicy>>({});
  const bootstrappedRef = useRef(false);
  const seqRef = useRef(1000);
  const wsStateRef = useRef(stream.connectionState);
  const liveRef = useRef(backendLive);

  useEffect(() => {
    wsStateRef.current = stream.connectionState;
  }, [stream.connectionState]);

  useEffect(() => {
    liveRef.current = backendLive;
  }, [backendLive]);

  // Purge any early offline fallback packets/alerts the moment the live backend connects
  useEffect(() => {
    if (stream.connectionState === 'connected' || backendLive) {
      setDemoPackets((prev) => (prev.some((p) => p.is_mock) ? prev.filter((p) => !p.is_mock) : prev));
      setDemoAlerts((prev) => (prev.some((a) => a.is_mock) ? prev.filter((a) => !a.is_mock) : prev));
    }
  }, [stream.connectionState, backendLive]);

  // Bootstrap real initial telemetry on mount so /console is NEVER dead or blank
  useEffect(() => {
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/demo/scenario/adaptive_mimicry`, {
          method: 'POST',
        });
        if (res.ok && !cancelled) {
          const json = await res.json();
          const pkts = ((json.packets as ModbusPacket[]) ?? []).map((p) => ({ ...p, is_mock: false }));
          const als = ((json.alerts as Alert[]) ?? []).map((a) => ({ ...a, is_mock: false }));
          setBackendLive(true);
          setDemoPackets(pkts);
          setDemoAlerts(als);
          setDemoRate(4.2);
          return;
        }
      } catch {
        // Offline fallback
      }
      if (!cancelled) {
        setBackendLive(false);
        const sim = simulateScenarioRun('adaptive_mimicry');
        setDemoPackets(sim.packets);
        setDemoAlerts(sim.alerts);
        setDemoRate(3.6);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // When backend is live and FEED is ON, run the REAL OS TCP socket loopback
  // (Client socket -> ModbusTCPContainmentProxy -> LocalModbusPLCSimulator)
  // instead of a browser setInterval heartbeat.
  useEffect(() => {
    if (!backendLive && stream.connectionState !== 'connected') {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        if (autoStream) {
          await fetch(`${API_BASE_URL}/api/loopback/start?interval_s=1.2`, { method: 'POST' });
          if (!cancelled) setDemoRate(2.4);
        } else {
          await fetch(`${API_BASE_URL}/api/loopback/stop`, { method: 'POST' });
          if (!cancelled) setDemoRate(0);
        }
      } catch {
        // Ignore if backend went down between ticks
      }
    })();
    return () => {
      cancelled = true;
      fetch(`${API_BASE_URL}/api/loopback/stop`, { method: 'POST' }).catch(() => {});
    };
  }, [autoStream, backendLive, stream.connectionState]);

  // Offline-only fallback ticker when FastAPI is unreachable
  useEffect(() => {
    if (!autoStream || backendLive || stream.connectionState === 'connected') {
      if (!autoStream) setDemoRate(0);
      return;
    }
    const timer = setInterval(() => {
      const tid = seqRef.current++;
      const fcs = [3, 4, 4, 2, 4, 3];
      const fc = fcs[tid % fcs.length];
      const isReq = tid % 2 === 0;
      const now = Date.now() / 1000;
      const payloadLen = isReq ? 6 : fc === 2 ? 4 : 5;
      const decodedValues = isReq
        ? undefined
        : fc === 2
          ? [false]
          : fc === 3
            ? [8 + (tid % 3)]
            : [11499 + ((tid * 7) % 35)];

      const pkt: ModbusPacket = {
        timestamp: now,
        src_ip: isReq ? '185.175.0.2' : '185.175.0.5',
        dst_ip: isReq ? '185.175.0.5' : '185.175.0.2',
        src_port: isReq ? 50120 : 502,
        dst_port: isReq ? 502 : 50120,
        transaction_id: tid,
        unit_id: 1,
        function_code: fc,
        is_request: isReq,
        is_exception: false,
        payload_len: payloadLen,
        start_address: fc === 3 ? 35 : 5,
        quantity: 1,
        decoded_values: decodedValues,
        is_mock: true,
      };
      setDemoPackets((prev) => [pkt, ...prev].slice(0, 500));
      setDemoRate(2.4 + ((tid % 5) * 0.3));
    }, 1400);

    return () => clearInterval(timer);
  }, [autoStream, backendLive, stream.connectionState]);

  const handleScenarioResult = (result: ScenarioRunResult) => {
    if (!result.is_mock) {
      setBackendLive(true);
    }
    if (result.packets.length > 0) {
      setDemoPackets((prev) => {
        const cleaned = result.is_mock ? prev : prev.filter((p) => !p.is_mock);
        return [...result.packets, ...cleaned].slice(0, 500);
      });
    }
    if (result.alerts.length > 0) {
      setDemoAlerts((prev) => {
        const cleaned = result.is_mock ? prev : prev.filter((a) => !a.is_mock);
        return [...result.alerts, ...cleaned].slice(0, 200);
      });
    }
  };

  const mergedStream = useMemo(() => {
    const seen = new Set<string>();
    const combinedAlerts: Alert[] = [];
    for (const al of [...stream.alerts, ...demoAlerts]) {
      if (seen.has(al.id)) continue;
      seen.add(al.id);
      const applied = isolatedMap[al.src_ip];
      combinedAlerts.push(applied ? { ...al, status: 'isolated' as const } : al);
      if (combinedAlerts.length >= 200) break;
    }

    const packets = [...stream.packets, ...demoPackets].slice(0, 500);
    const isEffectivelyLive = stream.connectionState === 'connected' || backendLive;
    const hasDemoMock = !isEffectivelyLive && (demoPackets.some((p) => p.is_mock) || demoAlerts.some((a) => a.is_mock));

    return {
      ...stream,
      packets,
      alerts: combinedAlerts,
      packetsPerSecond: stream.packetsPerSecond > 0 ? stream.packetsPerSecond : demoRate,
      isMock: stream.isMock || hasDemoMock,
      totalPacketsReceived: Math.max(stream.totalPacketsReceived, packets.length),
      totalAlertsReceived: Math.max(stream.totalAlertsReceived, combinedAlerts.length),
      clearBuffers: () => {
        stream.clearBuffers();
        setDemoPackets([]);
        setDemoAlerts([]);
        setDemoRate(0);
      },
    };
  }, [stream, backendLive, demoPackets, demoAlerts, demoRate, isolatedMap]);

  const handleMitigationApplied = (ip: string, policy: QuarantinePolicy | 'RELEASE') => {
    setIsolatedMap((prev) => {
      const next = { ...prev };
      if (policy === 'RELEASE') delete next[ip];
      else next[ip] = policy;
      return next;
    });
  };

  return (
    <div className="min-h-screen flex flex-col sm:flex-row bg-[var(--bg-base)] text-[var(--text-primary)]">
      <ConsoleSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <ConsoleTopBar
          connectionState={mergedStream.connectionState}
          isMock={mergedStream.isMock}
          totalPackets={mergedStream.totalPacketsReceived}
          totalAlerts={mergedStream.totalAlertsReceived}
          onReconnect={mergedStream.reconnect}
          onClear={mergedStream.clearBuffers}
          autoStream={autoStream}
          onToggleAutoStream={() => setAutoStream((p) => !p)}
          onOpenCommandPalette={onOpenCommandPalette}
        />

        <main className="flex-1 p-4 md:p-6 pb-24 sm:pb-10 min-w-0">
          <Routes>
            <Route
              index
              element={
                <ConsoleOverview
                  stream={mergedStream}
                  onInspectAlert={(al) => {
                    setDrawerPacket(null);
                    setDrawerAlert(al);
                  }}
                />
              }
            />
            <Route
              path="lab"
              element={
                <ConsoleAttackLab
                  onScenarioResult={handleScenarioResult}
                  onInspectAlert={(al) => {
                    setDrawerPacket(null);
                    setDrawerAlert(al);
                  }}
                  onInspectPacket={(pkt) => {
                    setDrawerAlert(null);
                    setDrawerPacket(pkt);
                  }}
                />
              }
            />
            <Route path="topology" element={<ConsoleTopology />} />
            <Route
              path="traffic"
              element={
                <ConsoleTraffic
                  stream={mergedStream}
                  onInspectPacket={(pkt) => {
                    setDrawerAlert(null);
                    setDrawerPacket(pkt);
                  }}
                />
              }
            />
            <Route
              path="alerts"
              element={
                <ConsoleAlerts
                  stream={mergedStream}
                  onInspectAlert={(al) => {
                    setDrawerPacket(null);
                    setDrawerAlert(al);
                  }}
                />
              }
            />
            <Route path="benchmarks" element={<BenchmarksPage embedded />} />
          </Routes>
        </main>
      </div>

      <ExplainabilityDrawer
        open={Boolean(drawerAlert || drawerPacket)}
        onClose={() => {
          setDrawerAlert(null);
          setDrawerPacket(null);
        }}
        alert={drawerAlert}
        packet={drawerPacket}
        onMitigationApplied={handleMitigationApplied}
      />

      <nav
        aria-label="Mobile Navigation"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] h-16 flex items-center justify-around px-2"
      >
        <NavLink to="/console" end className={({ isActive }) => `flex flex-col items-center gap-1 px-2 py-1 font-mono text-[10px] no-underline ${isActive ? 'text-[#E89624] font-bold' : 'text-[var(--text-secondary)]'}`}>
          <OverviewIcon className="w-5 h-5" /><span>Overview</span>
        </NavLink>
        <NavLink to="/console/lab" className={({ isActive }) => `flex flex-col items-center gap-1 px-2 py-1 font-mono text-[10px] no-underline ${isActive ? 'text-[#E89624] font-bold' : 'text-[var(--text-secondary)]'}`}>
          <ReplayIcon className="w-5 h-5" /><span>Lab</span>
        </NavLink>
        <NavLink to="/console/traffic" className={({ isActive }) => `flex flex-col items-center gap-1 px-2 py-1 font-mono text-[10px] no-underline ${isActive ? 'text-[#E89624] font-bold' : 'text-[var(--text-secondary)]'}`}>
          <TrafficIcon className="w-5 h-5" /><span>Traffic</span>
        </NavLink>
        <NavLink to="/console/alerts" className={({ isActive }) => `flex flex-col items-center gap-1 px-2 py-1 font-mono text-[10px] no-underline ${isActive ? 'text-[#E89624] font-bold' : 'text-[var(--text-secondary)]'}`}>
          <AlertsIcon className="w-5 h-5" /><span>Alerts</span>
        </NavLink>
        <Link to="/" className="flex flex-col items-center gap-1 px-2 py-1 font-mono text-[10px] text-[var(--text-muted)] no-underline">
          <ExitIcon className="w-5 h-5" /><span>Exit</span>
        </Link>
      </nav>
    </div>
  );
}
