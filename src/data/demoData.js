/**
 * Realistic sample dataset for RockfallGuard when physical ESP32 hardware
 * is not connected. Every record is explicitly marked as DEMO DATA so
 * simulated readings are never mistaken for live field telemetry.
 */

export const DEFAULT_SETTINGS = {
  mode: 'demo', // 'demo' | 'hardware'
  protocol: 'rest', // 'rest' | 'mqtt_ws'
  apiUrl: 'http://192.168.1.50/api/telemetry',
  cameraStreamUrl: 'http://192.168.1.51:81/stream',
  mqttWsUrl: 'ws://192.168.1.50:9001',
  mqttTopic: 'rockfall/node-01/telemetry',
  pollingIntervalMs: 2000,
  normalVibrationMax: 2.0, // mm/s
  dangerVibrationMin: 4.5, // mm/s
  confidenceThreshold: 75, // %
  lowBatteryThreshold: 20, // %
  audioAlarmEnabled: false,
  nodeLocation: 'Sector B — North Cliff Face (Node #01)',
};

export function formatTimeLabel(date = new Date()) {
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatDateLabel(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

/**
 * Generates an inline SVG snapshot thumbnail for demo captured rockfall frames
 * so the gallery works offline without external image dependencies.
 */
export function createDemoSnapshotSvg({
  label = 'DEMO CAPTURE',
  timestamp = '14:18:04',
  confidence = 94,
  boxes = [{ x: 46, y: 38, w: 18, h: 20, label: 'Boulder 94%' }],
  danger = true,
}) {
  const boxRects = boxes
    .map(
      (b) => `
      <rect x="${b.x}%" y="${b.y}%" width="${b.w}%" height="${b.h}%"
        fill="rgba(239,68,68,0.16)" stroke="#ef4444" stroke-width="2" rx="2" />
      <rect x="${b.x}%" y="${Math.max(4, b.y - 8)}%" width="32%" height="8%" fill="#dc2626" rx="2" />
      <text x="${b.x + 1.5}%" y="${Math.max(10, b.y - 2)}%" fill="#ffffff"
        font-family="monospace" font-size="9" font-weight="700">${b.label}</text>
    `
    )
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b1f3a" />
          <stop offset="100%" stop-color="#1e3a5f" />
        </linearGradient>
        <linearGradient id="slope" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#334155" />
          <stop offset="100%" stop-color="#1e293b" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#sky)" />
      <polygon points="0,180 0,48 92,62 168,94 248,125 320,148 320,180" fill="url(#slope)" />
      <polyline points="20,60 85,72 150,104 220,132" fill="none" stroke="#475569" stroke-width="1.5" stroke-dasharray="4 3" />
      ${danger ? '<circle cx="176" cy="88" r="11" fill="#64748b" stroke="#cbd5e1" stroke-width="1" />' : ''}
      ${danger ? '<circle cx="206" cy="114" r="6" fill="#94a3b8" />' : ''}
      ${boxRects}
      <rect x="8" y="8" width="96" height="18" rx="4" fill="rgba(15,23,42,0.82)" stroke="${danger ? '#ef4444' : '#10b981'}" stroke-width="1" />
      <text x="14" y="20" fill="#f8fafc" font-family="monospace" font-size="9" font-weight="700">${label}</text>
      <rect x="214" y="8" width="98" height="18" rx="4" fill="rgba(15,23,42,0.82)" />
      <text x="220" y="20" fill="#93c5fd" font-family="monospace" font-size="9">${timestamp} · ${confidence}%</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createInitialVibrationSeries(count = 28) {
  const now = Date.now();
  const points = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const t = new Date(now - i * 2000);
    const base = 0.42 + Math.sin(i * 0.6) * 0.14 + (Math.random() * 0.22 - 0.11);
    const value = Number(Math.max(0.12, base).toFixed(2));
    points.push({
      id: `pt-${now - i * 2000}`,
      time: formatTimeLabel(t),
      timestamp: t.toISOString(),
      value,
      status: 'NORMAL',
      isDemo: true,
    });
  }
  return points;
}

export const INITIAL_DEMO_ALERTS = [
  {
    id: 'RF-2026-014',
    type: 'Combined AI + Vibration Trigger',
    date: '2026-12-12',
    time: '14:18:04',
    location: 'Sector B — North Cliff Face (Node #01)',
    detectionStatus: 'ACKNOWLEDGED',
    severity: 'High',
    vibrationReading: 6.84,
    detectionResult: 'Rockfall Confirmed (94% AI Confidence)',
    alertStatus: 'Acknowledged',
    isDemo: true,
  },
  {
    id: 'RF-2026-013',
    type: 'Seismic Vibration Spike',
    date: '2026-12-12',
    time: '11:42:19',
    location: 'Sector B — Drainage Culvert Ridge',
    detectionStatus: 'RESOLVED',
    severity: 'Medium',
    vibrationReading: 3.12,
    detectionResult: 'Minor Ground Tremor (No Falling Debris)',
    alertStatus: 'Resolved',
    isDemo: true,
  },
  {
    id: 'RF-2026-012',
    type: 'AI Camera Motion Detection',
    date: '2026-12-12',
    time: '08:05:51',
    location: 'Sector B — Upper Bench Slope',
    detectionStatus: 'RESOLVED',
    severity: 'Low',
    vibrationReading: 0.78,
    detectionResult: 'Loose Pebbles / False Positive Cleared',
    alertStatus: 'Resolved',
    isDemo: true,
  },
  {
    id: 'RF-2026-011',
    type: 'Combined AI + Vibration Trigger',
    date: '2026-12-11',
    time: '17:29:37',
    location: 'Sector B — North Cliff Face (Node #01)',
    detectionStatus: 'RESOLVED',
    severity: 'High',
    vibrationReading: 5.95,
    detectionResult: 'Rockfall Confirmed (91% AI Confidence)',
    alertStatus: 'Resolved',
    isDemo: true,
  },
];

export const INITIAL_DEMO_CAPTURES = [
  {
    id: 'CAP-104',
    time: '14:18:04',
    date: '2026-12-12',
    confidence: 94,
    rockCount: 2,
    vibration: 6.84,
    status: 'DANGER',
    note: 'Large boulder detachment detected in Sector B',
    isDemo: true,
    imageUrl: createDemoSnapshotSvg({
      label: 'DEMO · ROCKFALL',
      timestamp: '14:18:04',
      confidence: 94,
      boxes: [{ x: 48, y: 40, w: 19, h: 22, label: 'Rock 94%' }],
      danger: true,
    }),
  },
  {
    id: 'CAP-103',
    time: '11:42:19',
    date: '2026-12-12',
    confidence: 61,
    rockCount: 1,
    vibration: 3.12,
    status: 'WARNING',
    note: 'Tremor spike checked — minor slope dust',
    isDemo: true,
    imageUrl: createDemoSnapshotSvg({
      label: 'DEMO · TREMOR',
      timestamp: '11:42:19',
      confidence: 61,
      boxes: [{ x: 58, y: 52, w: 15, h: 16, label: 'Motion 61%' }],
      danger: false,
    }),
  },
];
