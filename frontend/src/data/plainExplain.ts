import type { Alert } from '@/types/contract';

export interface PlainAlertStory {
  headline: string;
  whatHackerTried: string;
  whyDangerous: string;
  visualLeftLabel: string;
  visualLeftValue: string;
  visualRightLabel: string;
  visualRightValue: string;
  conflictLabel: string;
  whyOthersMissed: string;
  safeActionLabel: string;
  caughtLayer: string;
}

/**
 * Translates raw Modbus IDS alerts into crisp, human-first 5-second explanations
 * that any non-OT hackathon judge can immediately understand.
 */
export function explainAlertInPlainEnglish(alert: Alert): PlainAlertStory {
  const id = (alert.id || '').toLowerCase();
  const type = String(alert.attack_type || '').toLowerCase();
  const text = `${alert.explanation || ''} ${(alert.evidence || []).join(' ')}`.toLowerCase();

  // 1. Slow stealth sensor drift (Huber-CUSUM)
  if (id.includes('cusum') || text.includes('cusum') || text.includes('drift')) {
    return {
      headline: 'Slow Stealth Sensor Drift Caught',
      whatHackerTried:
        'Nudged a live voltage reading down slowly—just a tiny bit per second—so it stays inside normal min/max limits.',
      whyDangerous:
        'Over minutes, operators trust the fake gradual trend and make wrong switching decisions.',
      visualLeftLabel: 'Expected Steady Signal',
      visualLeftValue: '~11,506 counts',
      visualRightLabel: 'Drifted Report',
      visualRightValue: 'Sustained low bias',
      conflictLabel: 'DRIFTS PAST τ=15',
      whyOthersMissed:
        'Single-packet checks only flag big sudden spikes—they never add up tiny repeating errors over time.',
      safeActionLabel: 'Block Suspicious Writes (Keep Grid Screen 100% Live)',
      caughtLayer: 'Layer 5 · Drift Monitor',
    };
  }

  // 2. Coupled physical law violation (fake sensor reading contradicting breaker switch)
  if (type === 'false_data_injection' || id.includes('act-sens') || id.includes('pair') || text.includes('di[5]')) {
    const reportedMatch = text.match(/(?:ir\[5\]|value|observed)[:=\s]+([0-9.,]+)/i);
    const reportedVal = reportedMatch ? reportedMatch[1] : '4,500';
    return {
      headline: 'Fake Sensor Reading Caught',
      whatHackerTried: `Sent a spoofed sensor reading (${reportedVal}) so the operator’s screen looks calm while the real power line is live.`,
      whyDangerous:
        'Blinds the control room to real electrical load—risking transformer overload or unsafe maintenance.',
      visualLeftLabel: 'Physical Breaker Switch',
      visualLeftValue: 'CLOSED (Line Live)',
      visualRightLabel: 'Reported Voltage',
      visualRightValue: `${reportedVal} (Must be ~11,500)`,
      conflictLabel: 'CONTRADICTS',
      whyOthersMissed:
        'Normal thresholds see a number inside lifetime min/max (0–13,060) and stay completely silent.',
      safeActionLabel: 'Keep Monitoring 100% Live & Flag Controller',
      caughtLayer: 'Layer 5 · Physical Law',
    };
  }

  // 3. Header length manipulation / parser desync (MBAP smuggling)
  if (type === 'length_manipulation' || text.includes('length') || text.includes('mbap')) {
    return {
      headline: 'Header-Smuggling Attack Caught',
      whatHackerTried:
        'Lied about how many bytes are inside the network packet to confuse older firewalls and sneak a hidden command behind it.',
      whyDangerous:
        'Packet-by-packet tools lose track of message boundaries and let malicious grid commands slip through.',
      visualLeftLabel: 'Header Claims',
      visualLeftValue: '12 Bytes',
      visualRightLabel: 'Actual Bytes on Wire',
      visualRightValue: '6 Bytes',
      conflictLabel: 'MISMATCH',
      whyOthersMissed:
        'Legacy NIDS parsers trust the declared header length or blind the entire connection after one bad frame.',
      safeActionLabel: 'Drop Malformed Frame & Keep Stream Synced',
      caughtLayer: 'Layer 1 · Wire Framing',
    };
  }

  // 4. Replay attack (old command resent)
  if (type === 'replay_attack' || text.includes('replay') || text.includes('duplicate')) {
    return {
      headline: 'Replayed Old Command Caught',
      whatHackerTried:
        'Recorded an old valid command and sent it again—trying to repeat a breaker action without authorization.',
      whyDangerous:
        'Because Modbus has zero encryption or timestamps, a PLC can accidentally obey a copied command twice.',
      visualLeftLabel: 'Previous Command',
      visualLeftValue: 'Same Request ID',
      visualRightLabel: 'New Frame Arrived',
      visualRightValue: 'Unprompted Duplicate',
      conflictLabel: 'REPLAYED',
      whyOthersMissed:
        'Stateless firewalls only check one packet at a time—both copies look 100% legal individually.',
      safeActionLabel: 'Block Replayed Write (Keep Grid Screen 100% Live)',
      caughtLayer: 'Layer 3 · Session Memory',
    };
  }

  // 5. Unauthorized write burst / dangerous command
  if (type === 'unauthorized_write_burst' || type === 'function_code_misuse' || text.includes('write')) {
    return {
      headline: 'Unauthorized Breaker / Register Write',
      whatHackerTried: `Host ${alert.src_ip} tried to change live equipment settings on ${alert.dst_ip} without permission.`,
      whyDangerous:
        'A single rogue write command can trip a substation breaker or overwrite safety setpoints.',
      visualLeftLabel: 'Approved Writers',
      visualLeftValue: 'Control Room Only',
      visualRightLabel: 'This Sender',
      visualRightValue: `${alert.src_ip} (Blocked)`,
      conflictLabel: 'UNAUTHORIZED',
      whyOthersMissed:
        'Standard IT firewalls drop the whole IP connection—often blinding operators right when they need visibility.',
      safeActionLabel: 'Block Hacker’s Writes (Keep Grid Screen 100% Live)',
      caughtLayer: 'Layer 2 · Allowlist & Gate',
    };
  }

  // 6. Reconnaissance / register probing
  if (type === 'reconnaissance' || type === 'register_probing') {
    return {
      headline: 'Substation Mapping / Recon Scan',
      whatHackerTried: `Host ${alert.src_ip} poked unknown registers on ${alert.dst_ip} to map out what equipment is connected.`,
      whyDangerous:
        'Attackers scan registers first to find which number controls the circuit breaker before attacking.',
      visualLeftLabel: 'Normal Controller Polls',
      visualLeftValue: 'Fixed Known Addresses',
      visualRightLabel: 'This Sender',
      visualRightValue: 'Probing Hidden Targets',
      conflictLabel: 'ANOMALOUS',
      whyOthersMissed:
        'Read-only probes look harmless individually and pass basic port-502 firewall checks.',
      safeActionLabel: 'Block Write Access & Watch Source Host',
      caughtLayer: 'Layer 2 · Device Profile',
    };
  }

  // 7. Device spoofing
  if (type === 'device_spoofing') {
    return {
      headline: 'Unknown Device Impersonating Controller',
      whatHackerTried: `An unapproved device (${alert.src_ip}) started talking directly to substation controller ${alert.dst_ip}.`,
      whyDangerous:
        'Substation networks use fixed wiring—a brand-new IP talking to a PLC means an intruder is inside.',
      visualLeftLabel: 'Trusted Baseline',
      visualLeftValue: 'Learned Substation Map',
      visualRightLabel: 'Incoming Host',
      visualRightValue: `${alert.src_ip} (Unknown)`,
      conflictLabel: 'NOT ALLOWED',
      whyOthersMissed:
        'Without a learned device allowlist, Modbus TCP accepts packets from literally any sender.',
      safeActionLabel: 'Block Hacker’s Writes (Keep Grid Screen 100% Live)',
      caughtLayer: 'Layer 2 · Device Allowlist',
    };
  }

  // 8. Delay / timing attack
  if (type === 'delay_response' || text.includes('delay') || text.includes('rtt')) {
    return {
      headline: 'Delayed Substation Telemetry',
      whatHackerTried:
        'Slowed down network replies from the controller so operators see stale, outdated grid measurements.',
      whyDangerous:
        'Delayed readings cause control loops and humans to react too late during a real fault.',
      visualLeftLabel: 'Normal Reply Speed',
      visualLeftValue: '< 10 ms',
      visualRightLabel: 'Observed Delay',
      visualRightValue: 'Abnormal Lag Spike',
      conflictLabel: 'STALLED',
      whyOthersMissed:
        'Payload inspectors ignore timing—the delayed numbers themselves still look completely normal.',
      safeActionLabel: 'Flag Network Path & Isolate Rogue Host',
      caughtLayer: 'Layer 4 · Timing Monitor',
    };
  }

  // Clean fallback
  return {
    headline: alert.attack_type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    whatHackerTried:
      alert.explanation || `Suspicious traffic detected from ${alert.src_ip} targeting ${alert.dst_ip}.`,
    whyDangerous: 'Unexpected commands on critical power equipment can disrupt safe operation.',
    visualLeftLabel: 'Expected Behavior',
    visualLeftValue: 'Clean Substation Baseline',
    visualRightLabel: 'Observed Event',
    visualRightValue: `${alert.src_ip} → FC ${alert.function_code}`,
    conflictLabel: 'VIOLATION',
    whyOthersMissed: 'Multi-layer verification caught a mismatch that single-check tools overlook.',
    safeActionLabel: 'Block Hacker’s Writes (Keep Grid Screen 100% Live)',
    caughtLayer: '6-Layer Pipeline',
  };
}
