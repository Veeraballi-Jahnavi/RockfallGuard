import React from 'react';
import { AlertTriangleIcon, BellIcon, CheckCircleIcon } from './Icons';

export default function AlertsPage({
  telemetry,
  alerts,
  settings,
  onAcknowledgeAlert,
  onResolveAlert,
  onTriggerScenario,
}) {
  const isDanger = telemetry.rockfallStatus === 'DANGER';

  return (
    <div className="page-stack">
      {/* Large Prominent Warning / Safe Hero */}
      {isDanger ? (
        <section className="alert-hero-danger" role="alert">
          <div className="alert-hero-icon">
            <AlertTriangleIcon size={40} />
          </div>
          <div className="alert-hero-content">
            <h2>⚠ ROCKFALL DETECTED!</h2>
            <p>
              High-severity rockfall event active at <strong>{settings.nodeLocation}</strong>.
              Vibration reading <strong>{telemetry.vibration.rms} mm/s</strong> with AI vision
              confidence <strong>{telemetry.cameraDetection.confidence || 92}%</strong>.
            </p>
            <div className="hardware-warning-pills">
              <span className="hw-pill hw-pill-active">
                RED WARNING LED: {telemetry.warnings.ledActive ? 'FLASHING' : 'ON'}
              </span>
              <span className="hw-pill hw-pill-active">
                LOCAL BUZZER: {telemetry.warnings.buzzerActive ? 'SOUNDING (85 dB)' : 'ACTIVE'}
              </span>
            </div>
          </div>
          {settings.mode === 'demo' && (
            <button
              type="button"
              className="btn btn-white-danger"
              onClick={() => onTriggerScenario('safe')}
            >
              Clear Demo Hazard
            </button>
          )}
        </section>
      ) : (
        <section className="alert-hero-safe">
          <div className="alert-hero-safe-icon">
            <CheckCircleIcon size={32} />
          </div>
          <div className="alert-hero-content">
            <h2>Slope Status: {telemetry.rockfallStatus}</h2>
            <p>
              No active rockfall danger detected at {settings.nodeLocation}. Local warning LED and
              piezo buzzer are in standby.
            </p>
          </div>
          {settings.mode === 'demo' && (
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={() => onTriggerScenario('rockfall')}
            >
              Simulate Rockfall Alert
            </button>
          )}
        </section>
      )}

      {/* Alerts Feed */}
      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <BellIcon size={18} /> Rockfall Detection Alerts
            </h3>
            <p className="card-subtitle">
              Showing alert type, timestamp, location, detection status, and severity
              {settings.mode === 'demo' ? ' (includes DEMO DATA)' : ''}
            </p>
          </div>
        </div>

        <div className="alerts-card-list">
          {alerts.map((alert) => {
            const sevClass = alert.severity.toLowerCase();
            return (
              <article key={alert.id} className={`alert-detail-card border-${sevClass}`}>
                <div className="alert-detail-top">
                  <div className="alert-detail-title-group">
                    <span className="mono-text font-bold">{alert.id}</span>
                    <h4>{alert.type}</h4>
                    <span className={`sev-badge sev-${sevClass}`}>
                      Severity: {alert.severity}
                    </span>
                    {alert.isDemo && <span className="demo-tag">DEMO</span>}
                  </div>
                  <span
                    className={`table-status table-status-${alert.alertStatus.toLowerCase()}`}
                  >
                    {alert.alertStatus}
                  </span>
                </div>

                <div className="alert-detail-grid">
                  <div>
                    <span className="field-label">Date &amp; Time</span>
                    <span className="field-val mono-text">
                      {alert.date} · {alert.time}
                    </span>
                  </div>
                  <div>
                    <span className="field-label">Location</span>
                    <span className="field-val">{alert.location}</span>
                  </div>
                  <div>
                    <span className="field-label">Detection Status</span>
                    <span className="field-val">{alert.detectionStatus}</span>
                  </div>
                  <div>
                    <span className="field-label">Vibration Reading</span>
                    <span
                      className={`field-val mono-text ${
                        alert.vibrationReading >= settings.dangerVibrationMin
                          ? 'text-danger font-bold'
                          : ''
                      }`}
                    >
                      {alert.vibrationReading.toFixed(2)} mm/s
                    </span>
                  </div>
                </div>

                <div className="alert-detail-footer">
                  <span className="muted-text">{alert.detectionResult}</span>
                  <div className="btn-group">
                    {alert.alertStatus === 'Active' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => onAcknowledgeAlert(alert.id)}
                      >
                        Acknowledge
                      </button>
                    )}
                    {alert.alertStatus !== 'Resolved' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onResolveAlert(alert.id)}
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
