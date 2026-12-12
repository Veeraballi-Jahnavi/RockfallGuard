# RockfallGuard

Solar-Powered Rockfall Detection & Early Warning System with Real-Time Camera and Vibration Monitoring.

## Features

- **System Status Overview**: Real-time health for Overall System, Rockfall Status (`SAFE` / `WARNING` / `DANGER`), Camera, ESP32 Microcontroller, Vibration Sensor, and Solar Power / Battery.
- **Live Camera Monitoring**: AI rockfall detection overlay with bounding boxes, detection timestamps, and automatic snapshot capture gallery (supports live ESP32-CAM MJPEG streams or built-in simulated camera canvas in Demo Mode).
- **Real-Time Vibration Monitoring**: Interactive SVG live-updating chart with configurable normal and danger threshold lines, 3-axis accelerometer readout, and red highlighting for abnormal vibration spikes.
- **Early Warning Alerts & History**: Prominent `⚠ ROCKFALL DETECTED!` danger banner, local warning LED & piezo buzzer status indicators, active alert acknowledgement/resolution, and searchable/filterable CSV-exportable Alert History table.
- **ESP32 Integration Ready**: Supports HTTP REST JSON polling (`GET /api/telemetry`) and MQTT/WebSocket streams (`ws://`), with explicit **DEMO DATA** labeling when physical hardware is not connected.

## Quick Start

> **Prerequisite:** Install [Node.js LTS](https://nodejs.org/) (v18+).

```bash
npm install
npm run dev
```

Then open the local URL printed by Vite (default `http://localhost:5173`).

## ESP32 Telemetry JSON Format

Point **System Settings → ESP32 Telemetry REST Endpoint** to your microcontroller endpoint returning:

```json
{
  "timestamp": "2026-12-12T15:30:00Z",
  "rockfallStatus": "SAFE",
  "vibration": { "rms": 0.48, "peak": 0.62, "x": 0.19, "y": 0.22, "z": 0.38 },
  "cameraDetection": {
    "detected": false,
    "confidence": 0,
    "boxes": []
  },
  "connectivity": {
    "systemOnline": true,
    "esp32": "CONNECTED",
    "camera": "CONNECTED",
    "vibrationSensor": "ACTIVE"
  },
  "solar": {
    "batteryPercent": 88,
    "voltage": 13.6,
    "powerWatts": 19.2,
    "chargingState": "CHARGING"
  },
  "warnings": { "ledActive": false, "buzzerActive": false }
}
```
