import React, { useState } from 'react';
import { SettingsIcon, CpuIcon, CheckCircleIcon } from './Icons';
import { fetchEsp32Telemetry } from '../services/esp32Client';

const SAMPLE_JSON_PAYLOAD = `{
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
}`;

export default function SettingsPage({
  settings,
  onUpdateSettings,
  hardwareStatus,
  hardwareError,
}) {
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);

  const handleChange = (field, value) => {
    onUpdateSettings({ ...settings, [field]: value });
  };

  const handleTestEndpoint = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await fetchEsp32Telemetry(settings.apiUrl, settings, 3000);
    setTesting(false);
    if (res.ok) {
      setTestResult({
        ok: true,
        message: `Connected! Received ESP32 status: ${res.data.rockfallStatus} (${res.data.vibration.rms} mm/s).`,
      });
    } else {
      setTestResult({
        ok: false,
        message: `No hardware response (${res.error}). Stay in DEMO MODE until your ESP32 is online on the network.`,
      });
    }
  };

  return (
    <div className="page-stack">
      <div className="two-col-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <CpuIcon size={18} /> ESP32 Hardware Integration
              </h2>
              <p className="card-subtitle">
                Switch between simulated DEMO DATA and live ESP32 REST API / MQTT WebSocket
              </p>
            </div>
          </div>

          <div className="form-stack">
            <div className="form-group">
              <label htmlFor="data-mode">Telemetry Data Source</label>
              <select
                id="data-mode"
                className="select-control"
                value={settings.mode}
                onChange={(e) => handleChange('mode', e.target.value)}
              >
                <option value="demo">DEMO MODE (Realistic Simulated Sensor Data)</option>
                <option value="hardware">LIVE HARDWARE (ESP32 API / MQTT)</option>
              </select>
              <small className="form-hint">
                Current hardware link state: <strong>{hardwareStatus}</strong>
                {hardwareError ? ` — ${hardwareError}` : ''}
              </small>
            </div>

            <div className="form-group">
              <label htmlFor="protocol-select">Hardware Transport Protocol</label>
              <select
                id="protocol-select"
                className="select-control"
                value={settings.protocol}
                onChange={(e) => handleChange('protocol', e.target.value)}
              >
                <option value="rest">HTTP REST Polling (ESP32 WebServer JSON)</option>
                <option value="mqtt_ws">MQTT / WebSocket Stream (ws://)</option>
              </select>
            </div>

            {settings.protocol === 'rest' ? (
              <div className="form-group">
                <label htmlFor="api-url">ESP32 Telemetry REST Endpoint</label>
                <div className="input-row">
                  <input
                    id="api-url"
                    type="url"
                    className="input-control"
                    value={settings.apiUrl}
                    onChange={(e) => handleChange('apiUrl', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleTestEndpoint}
                    disabled={testing}
                  >
                    {testing ? 'Testing...' : 'Test Ping'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label htmlFor="mqtt-url">MQTT over WebSocket URL</label>
                  <input
                    id="mqtt-url"
                    type="text"
                    className="input-control"
                    value={settings.mqttWsUrl}
                    onChange={(e) => handleChange('mqttWsUrl', e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="mqtt-topic">MQTT Telemetry Topic</label>
                  <input
                    id="mqtt-topic"
                    type="text"
                    className="input-control"
                    value={settings.mqttTopic}
                    onChange={(e) => handleChange('mqttTopic', e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="cam-url">ESP32-CAM Live Stream URL</label>
              <input
                id="cam-url"
                type="url"
                className="input-control"
                value={settings.cameraStreamUrl}
                onChange={(e) => handleChange('cameraStreamUrl', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="node-loc">Monitoring Site / Node Name</label>
              <input
                id="node-loc"
                type="text"
                className="input-control"
                value={settings.nodeLocation}
                onChange={(e) => handleChange('nodeLocation', e.target.value)}
              />
            </div>

            {testResult && (
              <div
                className={`test-alert ${testResult.ok ? 'test-alert-ok' : 'test-alert-fail'}`}
              >
                {testResult.message}
              </div>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <SettingsIcon size={18} /> Thresholds &amp; Warning Controls
              </h2>
              <p className="card-subtitle">
                Configure vibration triggers, AI confidence, and dashboard alarm preferences
              </p>
            </div>
          </div>

          <div className="form-stack">
            <div className="form-two-col">
              <div className="form-group">
                <label htmlFor="normal-max">Normal Vibration Limit (mm/s)</label>
                <input
                  id="normal-max"
                  type="number"
                  step="0.1"
                  min="0.5"
                  max="10"
                  className="input-control"
                  value={settings.normalVibrationMax}
                  onChange={(e) =>
                    handleChange('normalVibrationMax', Number(e.target.value) || 2.0)
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="danger-min">Danger Vibration Level (mm/s)</label>
                <input
                  id="danger-min"
                  type="number"
                  step="0.1"
                  min="1"
                  max="20"
                  className="input-control"
                  value={settings.dangerVibrationMin}
                  onChange={(e) =>
                    handleChange('dangerVibrationMin', Number(e.target.value) || 4.5)
                  }
                />
              </div>
            </div>

            <div className="form-two-col">
              <div className="form-group">
                <label htmlFor="conf-min">AI Confidence Threshold (%)</label>
                <input
                  id="conf-min"
                  type="number"
                  min="30"
                  max="99"
                  className="input-control"
                  value={settings.confidenceThreshold}
                  onChange={(e) =>
                    handleChange('confidenceThreshold', Number(e.target.value) || 75)
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="poll-ms">Refresh Interval (ms)</label>
                <select
                  id="poll-ms"
                  className="select-control"
                  value={settings.pollingIntervalMs}
                  onChange={(e) =>
                    handleChange('pollingIntervalMs', Number(e.target.value))
                  }
                >
                  <option value={1000}>1000 ms (1s)</option>
                  <option value={2000}>2000 ms (2s)</option>
                  <option value={5000}>5000 ms (5s)</option>
                </select>
              </div>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={settings.audioAlarmEnabled}
                onChange={(e) => handleChange('audioAlarmEnabled', e.target.checked)}
              />
              <span>
                Enable browser audible warning beep when rockfall danger is detected
              </span>
            </label>

            <div className="payload-spec">
              <div className="payload-spec-title">
                <CheckCircleIcon size={15} /> Expected ESP32 JSON Telemetry Schema
              </div>
              <pre>{SAMPLE_JSON_PAYLOAD}</pre>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
