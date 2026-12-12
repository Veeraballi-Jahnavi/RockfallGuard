import React from 'react';
import VibrationChart from './VibrationChart';
import { ActivityIcon, AlertTriangleIcon, CheckCircleIcon } from './Icons';

export default function VibrationPage({
  telemetry,
  vibrationSeries,
  settings,
  demoScenario,
  onTriggerScenario,
}) {
  const rms = telemetry.vibration.rms;
  const isDanger = rms >= settings.dangerVibrationMin;
  const isWarning = rms >= settings.normalVibrationMax && !isDanger;

  const recentMax = vibrationSeries.reduce((m, p) => Math.max(m, p.value), 0);
  const recentAvg =
    vibrationSeries.length > 0
      ? vibrationSeries.reduce((s, p) => s + p.value, 0) / vibrationSeries.length
      : 0;
  const abnormalCount = vibrationSeries.filter(
    (p) => p.value >= settings.dangerVibrationMin
  ).length;

  return (
    <div className="page-stack">
      <div className="vib-stat-grid">
        <div className={`status-card ${isDanger ? 'status-card-danger' : isWarning ? 'status-card-warning' : 'status-card-safe'}`}>
          <div className="status-card-top">
            <span className="status-card-label">Live Vibration RMS</span>
            <ActivityIcon size={18} />
          </div>
          <div className={`status-card-value ${isDanger ? 'text-danger' : isWarning ? 'text-warning' : 'text-safe'}`}>
            {rms.toFixed(2)} mm/s
          </div>
          <div className="status-card-sub">
            Condition: {isDanger ? 'ABNORMAL DANGER SPIKE' : isWarning ? 'ELEVATED TREMOR' : 'NORMAL BASELINE'}
          </div>
        </div>

        <div className="status-card">
          <div className="status-card-top">
            <span className="status-card-label">Window Peak / Avg</span>
            <ActivityIcon size={18} />
          </div>
          <div className="status-card-value">
            {recentMax.toFixed(2)} <span className="unit-small">mm/s peak</span>
          </div>
          <div className="status-card-sub">
            Rolling Mean: {recentAvg.toFixed(2)} mm/s ({vibrationSeries.length} samples)
          </div>
        </div>

        <div className="status-card">
          <div className="status-card-top">
            <span className="status-card-label">3-Axis Accelerometer</span>
            <ActivityIcon size={18} />
          </div>
          <div className="status-card-value mono-text" style={{ fontSize: '1.15rem' }}>
            X:{telemetry.vibration.x} · Y:{telemetry.vibration.y} · Z:{telemetry.vibration.z}
          </div>
          <div className="status-card-sub">MPU6050 / Piezo Geophone Stream</div>
        </div>

        <div className={`status-card ${abnormalCount > 0 ? 'status-card-danger' : 'status-card-safe'}`}>
          <div className="status-card-top">
            <span className="status-card-label">Abnormal Spikes</span>
            {abnormalCount > 0 ? <AlertTriangleIcon size={18} /> : <CheckCircleIcon size={18} />}
          </div>
          <div className={`status-card-value ${abnormalCount > 0 ? 'text-danger' : 'text-safe'}`}>
            {abnormalCount}
          </div>
          <div className="status-card-sub">
            Readings ≥ {settings.dangerVibrationMin.toFixed(1)} mm/s in buffer
          </div>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Live-Updating Vibration Graph</h2>
            <p className="card-subtitle">
              Normal Limit: &lt; {settings.normalVibrationMax.toFixed(1)} mm/s · Danger Threshold: ≥{' '}
              {settings.dangerVibrationMin.toFixed(1)} mm/s (Abnormal readings highlighted in red)
            </p>
          </div>
          {settings.mode === 'demo' && (
            <div className="btn-group">
              <button
                type="button"
                className={`btn btn-sm ${demoScenario === 'safe' ? 'btn-safe-active' : 'btn-outline'}`}
                onClick={() => onTriggerScenario('safe')}
              >
                Normal
              </button>
              <button
                type="button"
                className={`btn btn-sm ${demoScenario === 'tremor' ? 'btn-warn-active' : 'btn-outline'}`}
                onClick={() => onTriggerScenario('tremor')}
              >
                Test Tremor
              </button>
              <button
                type="button"
                className={`btn btn-sm ${demoScenario === 'rockfall' ? 'btn-danger-active' : 'btn-danger-outline'}`}
                onClick={() => onTriggerScenario('rockfall')}
              >
                Test Danger Spike
              </button>
            </div>
          )}
        </div>

        <VibrationChart
          data={vibrationSeries}
          normalMax={settings.normalVibrationMax}
          dangerMin={settings.dangerVibrationMin}
          height={310}
        />

        <div className="chart-legend">
          <span className="legend-item">
            <span className="legend-swatch swatch-blue" /> Normal Vibration
          </span>
          <span className="legend-item">
            <span className="legend-swatch swatch-green" /> Normal Limit ({settings.normalVibrationMax} mm/s)
          </span>
          <span className="legend-item">
            <span className="legend-swatch swatch-amber" /> Caution Zone
          </span>
          <span className="legend-item">
            <span className="legend-swatch swatch-red" /> Abnormal / Danger Vibration (≥ {settings.dangerVibrationMin} mm/s)
          </span>
        </div>
      </section>
    </div>
  );
}
