import React from 'react';
import {
  ActivityIcon,
  AlertTriangleIcon,
  CameraIcon,
  CheckCircleIcon,
  CpuIcon,
  SunIcon,
  WifiIcon,
} from './Icons';
import VibrationChart from './VibrationChart';
import LiveCameraFeed from './LiveCameraFeed';

function StatusCard({ label, value, tone, subtext, icon: Icon }) {
  return (
    <div className={`status-card status-card-${tone}`}>
      <div className="status-card-top">
        <span className="status-card-label">{label}</span>
        <span className={`status-icon status-icon-${tone}`}>
          <Icon size={18} />
        </span>
      </div>
      <div className={`status-card-value text-${tone}`}>{value}</div>
      <div className="status-card-sub">{subtext}</div>
    </div>
  );
}

export default function OverviewPage({
  telemetry,
  vibrationSeries,
  alerts,
  settings,
  onNavigate,
  onCaptureSnapshot,
  onAcknowledgeAlert,
}) {
  const isDanger = telemetry.rockfallStatus === 'DANGER';
  const isWarning = telemetry.rockfallStatus === 'WARNING';
  const rockTone = isDanger ? 'danger' : isWarning ? 'warning' : 'safe';

  const systemOnline = telemetry.connectivity.systemOnline;
  const cameraConnected = telemetry.connectivity.camera === 'CONNECTED';
  const espConnected = telemetry.connectivity.esp32 === 'CONNECTED';
  const vibActive = telemetry.connectivity.vibrationSensor === 'ACTIVE';

  const activeAlerts = alerts.filter(
    (a) => a.alertStatus === 'Active' || a.detectionStatus === 'ACTIVE'
  );

  return (
    <div className="page-stack">
      {/* A. System Status */}
      <section aria-labelledby="system-status-heading">
        <div className="section-header">
          <div>
            <h2 id="system-status-heading" className="section-title">
              System Status
            </h2>
            <p className="section-desc">
              Real-time node health, sensor connectivity, and solar power supply
              {telemetry.isDemo ? ' (DEMO DATA)' : ''}
            </p>
          </div>
          <span className={`status-pill status-pill-${rockTone}`}>
            {isDanger ? '⚠ ROCKFALL DANGER' : isWarning ? 'ELEVATED CAUTION' : 'SLOPE SAFE'}
          </span>
        </div>

        <div className="status-grid">
          <StatusCard
            label="Overall System"
            value={systemOnline ? 'ONLINE' : 'OFFLINE'}
            tone={systemOnline ? 'safe' : 'danger'}
            subtext={`Updated ${new Date(telemetry.timestamp).toLocaleTimeString('en-GB')}`}
            icon={WifiIcon}
          />
          <StatusCard
            label="Rockfall Status"
            value={telemetry.rockfallStatus}
            tone={rockTone}
            subtext={
              isDanger
                ? 'LED & Buzzer Triggered!'
                : isWarning
                ? 'Elevated vibration detected'
                : 'No slope movement detected'
            }
            icon={isDanger ? AlertTriangleIcon : CheckCircleIcon}
          />
          <StatusCard
            label="Camera Status"
            value={telemetry.connectivity.camera}
            tone={cameraConnected ? 'safe' : 'danger'}
            subtext={
              telemetry.cameraDetection.detected
                ? `AI Box Active (${telemetry.cameraDetection.confidence}%)`
                : 'AI Vision Standby · 24 FPS'
            }
            icon={CameraIcon}
          />
          <StatusCard
            label="ESP32 Status"
            value={telemetry.connectivity.esp32}
            tone={espConnected ? 'safe' : 'danger'}
            subtext={
              settings.mode === 'demo'
                ? 'Simulated ESP32-S3 Node'
                : `${settings.protocol.toUpperCase()} Telemetry`
            }
            icon={CpuIcon}
          />
          <StatusCard
            label="Vibration Sensor"
            value={telemetry.connectivity.vibrationSensor}
            tone={vibActive ? (telemetry.vibration.status === 'DANGER' ? 'danger' : 'safe') : 'danger'}
            subtext={`Current RMS: ${telemetry.vibration.rms} mm/s`}
            icon={ActivityIcon}
          />
          <StatusCard
            label="Solar Power Status"
            value={`${telemetry.solar.batteryPercent}% · ${telemetry.solar.chargingState}`}
            tone={telemetry.solar.batteryPercent < settings.lowBatteryThreshold ? 'warning' : 'safe'}
            subtext={`${telemetry.solar.powerWatts} W Panel · ${telemetry.solar.voltage} V Bus`}
            icon={SunIcon}
          />
        </div>
      </section>

      {/* B & C. Live Camera Monitoring + Vibration Monitoring */}
      <div className="two-col-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Live Camera Monitoring</h3>
              <p className="card-subtitle">
                AI object detection with rockfall bounding boxes
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('camera')}
            >
              Expand View
            </button>
          </div>
          <LiveCameraFeed
            telemetry={telemetry}
            settings={settings}
            onCaptureSnapshot={onCaptureSnapshot}
            compact
          />
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Vibration Monitoring</h3>
              <p className="card-subtitle">
                Live ground vibration ({telemetry.vibration.rms} mm/s) vs danger limit ({settings.dangerVibrationMin} mm/s)
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('vibration')}
            >
              Details
            </button>
          </div>
          <VibrationChart
            data={vibrationSeries}
            normalMax={settings.normalVibrationMax}
            dangerMin={settings.dangerVibrationMin}
            height={235}
          />
          <div className="vib-mini-footer">
            <span>
              Peak: <strong>{telemetry.vibration.peak} mm/s</strong>
            </span>
            <span>
              X: <strong>{telemetry.vibration.x}</strong> · Y:{' '}
              <strong>{telemetry.vibration.y}</strong> · Z:{' '}
              <strong>{telemetry.vibration.z}</strong> mm/s
            </span>
          </div>
        </section>
      </div>

      {/* D & E. Rockfall Detection Alerts + Recent Alert History */}
      <div className="two-col-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Rockfall Detection Alerts</h3>
              <p className="card-subtitle">
                Active warnings and local ESP32 alarm status
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('alerts')}
            >
              View All
            </button>
          </div>

          {isDanger && (
            <div className="alert-hero-mini">
              <strong>⚠ ROCKFALL DETECTED!</strong>
              <span>
                Local Warning LED & Piezo Buzzer are active at {settings.nodeLocation}.
              </span>
            </div>
          )}

          {activeAlerts.length === 0 && !isDanger ? (
            <div className="empty-safe-box">
              <CheckCircleIcon size={24} />
              <div>
                <strong>No Active Danger Alerts</strong>
                <p>Slope sensors and AI camera report normal stability.</p>
              </div>
            </div>
          ) : (
            <div className="alert-mini-list">
              {alerts.slice(0, 3).map((alert) => (
                <div
                  key={alert.id}
                  className={`alert-mini-item severity-${alert.severity.toLowerCase()}`}
                >
                  <div>
                    <div className="alert-mini-title">
                      {alert.type}
                      <span className={`sev-badge sev-${alert.severity.toLowerCase()}`}>
                        {alert.severity}
                      </span>
                    </div>
                    <div className="alert-mini-meta">
                      {alert.date} {alert.time} · {alert.location}
                    </div>
                  </div>
                  <div className="alert-mini-right">
                    <span className="status-tag">{alert.alertStatus}</span>
                    {alert.alertStatus === 'Active' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-xs"
                        onClick={() => onAcknowledgeAlert(alert.id)}
                      >
                        Ack
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Alert History</h3>
              <p className="card-subtitle">Latest logged detection events</p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('history')}
            >
              Full Table
            </button>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Alert ID</th>
                  <th>Time</th>
                  <th>Vibration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {alerts.slice(0, 5).map((row) => (
                  <tr key={row.id}>
                    <td className="mono-text font-semibold">{row.id}</td>
                    <td className="mono-text">{row.time}</td>
                    <td
                      className={`mono-text ${
                        row.vibrationReading >= settings.dangerVibrationMin
                          ? 'text-danger font-bold'
                          : ''
                      }`}
                    >
                      {row.vibrationReading.toFixed(2)} mm/s
                    </td>
                    <td>
                      <span
                        className={`table-status table-status-${row.alertStatus.toLowerCase()}`}
                      >
                        {row.alertStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
