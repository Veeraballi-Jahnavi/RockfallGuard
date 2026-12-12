/**
 * Hardware integration layer for ESP32 (REST API + MQTT over WebSocket)
 * with explicit DEMO DATA simulation fallback when no hardware is attached.
 */

export function classifyVibration(value, normalMax, dangerMin) {
  if (value >= dangerMin) return 'DANGER';
  if (value >= normalMax) return 'WARNING';
  return 'NORMAL';
}

export function normalizeTelemetryPayload(raw, thresholds) {
  const nowIso = raw?.timestamp || new Date().toISOString();
  const vibrationRms = Number(
    raw?.vibration?.rms ?? raw?.vibrationReading ?? raw?.vibration ?? 0
  );
  const vibStatus = classifyVibration(
    vibrationRms,
    thresholds.normalVibrationMax,
    thresholds.dangerVibrationMin
  );

  const cameraDetected = Boolean(raw?.cameraDetection?.detected);
  const confidence = Number(raw?.cameraDetection?.confidence ?? 0);

  let rockfallStatus = raw?.rockfallStatus;
  if (!rockfallStatus) {
    if (vibStatus === 'DANGER' || (cameraDetected && confidence >= thresholds.confidenceThreshold)) {
      rockfallStatus = 'DANGER';
    } else if (vibStatus === 'WARNING' || cameraDetected) {
      rockfallStatus = 'WARNING';
    } else {
      rockfallStatus = 'SAFE';
    }
  }

  return {
    timestamp: nowIso,
    isDemo: false,
    rockfallStatus,
    vibration: {
      rms: Number(vibrationRms.toFixed(2)),
      peak: Number((raw?.vibration?.peak ?? vibrationRms * 1.18).toFixed(2)),
      x: Number((raw?.vibration?.x ?? vibrationRms * 0.45).toFixed(2)),
      y: Number((raw?.vibration?.y ?? vibrationRms * 0.52).toFixed(2)),
      z: Number((raw?.vibration?.z ?? vibrationRms * 0.72).toFixed(2)),
      status: vibStatus,
    },
    cameraDetection: {
      detected: cameraDetected,
      confidence,
      boxes: Array.isArray(raw?.cameraDetection?.boxes) ? raw.cameraDetection.boxes : [],
      frameUrl: raw?.cameraDetection?.frameUrl ?? null,
      lastDetectionTime: raw?.cameraDetection?.lastDetectionTime ?? null,
    },
    connectivity: {
      systemOnline: raw?.connectivity?.systemOnline ?? true,
      esp32: raw?.connectivity?.esp32 ?? 'CONNECTED',
      camera: raw?.connectivity?.camera ?? 'CONNECTED',
      vibrationSensor: raw?.connectivity?.vibrationSensor ?? 'ACTIVE',
    },
    solar: {
      batteryPercent: Number(raw?.solar?.batteryPercent ?? 85),
      voltage: Number(raw?.solar?.voltage ?? 13.4),
      powerWatts: Number(raw?.solar?.powerWatts ?? 18.0),
      chargingState: raw?.solar?.chargingState ?? 'CHARGING',
    },
    warnings: {
      ledActive: Boolean(raw?.warnings?.ledActive ?? rockfallStatus === 'DANGER'),
      buzzerActive: Boolean(raw?.warnings?.buzzerActive ?? rockfallStatus === 'DANGER'),
    },
  };
}

/**
 * Fetches live telemetry JSON from an ESP32 HTTP endpoint (e.g. http://192.168.1.50/api/telemetry).
 */
export async function fetchEsp32Telemetry(apiUrl, thresholds, timeoutMs = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ESP32 endpoint`);
    }
    const payload = await response.json();
    return {
      ok: true,
      data: normalizeTelemetryPayload(payload, thresholds),
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: err?.name === 'AbortError' ? 'Connection timed out' : err?.message || 'Unable to reach ESP32',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Opens a WebSocket connection for an MQTT-over-WS bridge or ESP32 WebSocket telemetry server.
 * Expects JSON messages matching the ESP32 telemetry schema.
 */
export function createWebSocketBridge({ wsUrl, topic, thresholds, onTelemetry, onStatus }) {
  let socket;
  try {
    socket = new WebSocket(wsUrl);
  } catch (err) {
    onStatus('ERROR', err?.message || 'Invalid WebSocket URL');
    return () => {};
  }

  onStatus('CONNECTING', `Connecting to ${wsUrl}...`);

  socket.onopen = () => {
    onStatus('CONNECTED', `Subscribed to ${topic}`);
    try {
      socket.send(JSON.stringify({ action: 'subscribe', topic }));
    } catch {
      // Plain WebSocket ESP32 streams may not require a subscribe handshake.
    }
  };

  socket.onmessage = (event) => {
    try {
      const parsed = JSON.parse(event.data);
      const normalized = normalizeTelemetryPayload(parsed, thresholds);
      onTelemetry(normalized);
    } catch {
      // Ignore non-JSON heartbeat frames
    }
  };

  socket.onerror = () => {
    onStatus('ERROR', `WebSocket error on ${wsUrl}`);
  };

  socket.onclose = () => {
    onStatus('DISCONNECTED', 'WebSocket stream closed');
  };

  return () => {
    if (socket && socket.readyState <= WebSocket.OPEN) {
      socket.close();
    }
  };
}

/**
 * Generates one realistic DEMO telemetry frame.
 * When `demoScenario` is 'rockfall', produces elevated seismic vibrations and AI bounding boxes.
 * When 'tremor', produces warning-level vibrations without confirmed boulder impact.
 */
export function generateDemoTelemetry({
  demoScenario = 'safe',
  thresholds,
  previousBattery = 88,
}) {
  const now = new Date();
  let rms = 0.35 + Math.random() * 0.45;
  let boxes = [];
  let detected = false;
  let confidence = 0;

  if (demoScenario === 'tremor') {
    rms = thresholds.normalVibrationMax + 0.4 + Math.random() * 1.4;
    detected = false;
    confidence = Math.round(35 + Math.random() * 25);
  } else if (demoScenario === 'rockfall') {
    rms = thresholds.dangerVibrationMin + 0.9 + Math.random() * 2.8;
    detected = true;
    confidence = Math.round(86 + Math.random() * 12);
    boxes = [
      {
        id: 'rock-1',
        x: 36 + Math.round(Math.random() * 16),
        y: 34 + Math.round(Math.random() * 18),
        w: 17,
        h: 20,
        label: `Rockfall ${confidence}%`,
      },
      {
        id: 'rock-2',
        x: 56 + Math.round(Math.random() * 12),
        y: 48 + Math.round(Math.random() * 14),
        w: 11,
        h: 13,
        label: `Debris ${Math.max(76, confidence - 8)}%`,
      },
    ];
  }

  const vibStatus = classifyVibration(
    rms,
    thresholds.normalVibrationMax,
    thresholds.dangerVibrationMin
  );

  let rockfallStatus = 'SAFE';
  if (vibStatus === 'DANGER' || (detected && confidence >= thresholds.confidenceThreshold)) {
    rockfallStatus = 'DANGER';
  } else if (vibStatus === 'WARNING' || detected) {
    rockfallStatus = 'WARNING';
  }

  const nextBattery = Math.min(100, Math.max(25, Number((previousBattery + (Math.random() * 0.4 - 0.15)).toFixed(1))));
  const solarWatts = Number((17.5 + Math.random() * 3.8).toFixed(1));
  const voltage = Number((13.3 + (nextBattery / 100) * 0.9).toFixed(2));

  return {
    timestamp: now.toISOString(),
    isDemo: true,
    rockfallStatus,
    vibration: {
      rms: Number(rms.toFixed(2)),
      peak: Number((rms * (1.15 + Math.random() * 0.25)).toFixed(2)),
      x: Number((rms * 0.48).toFixed(2)),
      y: Number((rms * 0.56).toFixed(2)),
      z: Number((rms * 0.74).toFixed(2)),
      status: vibStatus,
    },
    cameraDetection: {
      detected,
      confidence,
      boxes,
      frameUrl: null,
      lastDetectionTime: detected ? now.toISOString() : null,
    },
    connectivity: {
      systemOnline: true,
      esp32: 'CONNECTED',
      camera: 'CONNECTED',
      vibrationSensor: 'ACTIVE',
    },
    solar: {
      batteryPercent: Math.round(nextBattery),
      voltage,
      powerWatts: solarWatts,
      chargingState: solarWatts > 5 ? 'CHARGING' : 'BATTERY',
    },
    warnings: {
      ledActive: rockfallStatus === 'DANGER',
      buzzerActive: rockfallStatus === 'DANGER',
    },
  };
}
