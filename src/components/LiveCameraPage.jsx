import React from 'react';
import LiveCameraFeed from './LiveCameraFeed';
import { CameraIcon, AlertTriangleIcon, CheckCircleIcon } from './Icons';

export default function LiveCameraPage({
  telemetry,
  settings,
  captures,
  onCaptureSnapshot,
  onClearCaptures,
}) {
  const isDanger = telemetry.rockfallStatus === 'DANGER' || telemetry.cameraDetection.detected;
  const detectionTime = telemetry.cameraDetection.lastDetectionTime
    ? new Date(telemetry.cameraDetection.lastDetectionTime).toLocaleString('en-GB')
    : 'No rockfall in current session';

  return (
    <div className="page-stack">
      <div className="camera-page-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <CameraIcon size={18} /> Live Slope Camera Feed
              </h2>
              <p className="card-subtitle">
                AI Computer Vision rockfall detection with real-time bounding boxes
                {settings.mode === 'demo' ? ' · DEMO DATA' : ''}
              </p>
            </div>
            <span className={`status-pill ${isDanger ? 'status-pill-danger' : 'status-pill-safe'}`}>
              {isDanger ? 'ROCKFALL DETECTED' : 'MONITORING CLEAR'}
            </span>
          </div>

          <LiveCameraFeed
            telemetry={telemetry}
            settings={settings}
            onCaptureSnapshot={onCaptureSnapshot}
          />
        </section>

        <aside className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">AI Vision Telemetry</h3>
              <p className="card-subtitle">ESP32-CAM + Edge Inference</p>
            </div>
          </div>

          <div className="kv-list">
            <div className="kv-item">
              <span>Camera Link</span>
              <strong className={telemetry.connectivity.camera === 'CONNECTED' ? 'text-safe' : 'text-danger'}>
                {telemetry.connectivity.camera}
              </strong>
            </div>
            <div className="kv-item">
              <span>Detection Status</span>
              <strong className={isDanger ? 'text-danger' : 'text-safe'}>
                {isDanger ? 'OBJECT DETECTED' : 'NO ROCKFALL'}
              </strong>
            </div>
            <div className="kv-item">
              <span>AI Confidence</span>
              <strong className="mono-text">
                {telemetry.cameraDetection.confidence
                  ? `${telemetry.cameraDetection.confidence}%`
                  : '0%'}
              </strong>
            </div>
            <div className="kv-item">
              <span>Threshold</span>
              <strong className="mono-text">{settings.confidenceThreshold}%</strong>
            </div>
            <div className="kv-item">
              <span>Active Bounding Boxes</span>
              <strong className="mono-text">
                {telemetry.cameraDetection.boxes?.length || 0}
              </strong>
            </div>
            <div className="kv-item">
              <span>Last Detection Time</span>
              <strong className="mono-text">{detectionTime}</strong>
            </div>
          </div>

          <div className={`vision-status-box ${isDanger ? 'vision-box-danger' : 'vision-box-safe'}`}>
            {isDanger ? <AlertTriangleIcon size={20} /> : <CheckCircleIcon size={20} />}
            <div>
              <strong>
                {isDanger
                  ? '⚠ ROCKFALL DETECTED!'
                  : 'Slope Surface Nominal'}
              </strong>
              <p>
                {isDanger
                  ? 'Bounding boxes locked onto moving rock fragments. Snapshot auto-saved.'
                  : 'Computer vision pipeline scanning frames continuously.'}
              </p>
            </div>
          </div>
        </aside>
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Captured Rockfall Images ({captures.length})</h3>
            <p className="card-subtitle">
              Automatically saved when AI bounding boxes detect falling rocks
            </p>
          </div>
          {captures.length > 0 && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onClearCaptures}
            >
              Clear Gallery
            </button>
          )}
        </div>

        {captures.length === 0 ? (
          <div className="empty-state">
            No captured snapshots yet. Click "Capture Frame" or "Simulate Rockfall" to capture an annotated frame.
          </div>
        ) : (
          <div className="capture-grid">
            {captures.map((cap) => (
              <article key={cap.id} className="capture-card">
                <div className="capture-img-wrap">
                  <img src={cap.imageUrl} alt={`Rockfall capture ${cap.id}`} />
                  <span className={`capture-badge ${cap.status === 'DANGER' ? 'badge-danger' : 'badge-warn'}`}>
                    {cap.status} · {cap.confidence}%
                  </span>
                </div>
                <div className="capture-body">
                  <div className="capture-top">
                    <span className="mono-text font-semibold">{cap.id}</span>
                    <span className="mono-text muted-text">
                      {cap.date} {cap.time}
                    </span>
                  </div>
                  <p className="capture-note">{cap.note}</p>
                  <div className="capture-meta">
                    <span>Vib: {Number(cap.vibration).toFixed(2)} mm/s</span>
                    {cap.isDemo && <span className="demo-tag">DEMO</span>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
