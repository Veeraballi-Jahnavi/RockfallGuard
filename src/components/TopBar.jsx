import React from 'react';
import { AlertTriangleIcon, MenuIcon, BellIcon } from './Icons';

export default function TopBar({
  pageTitle,
  telemetry,
  settings,
  demoScenario,
  onTriggerScenario,
  onAcknowledgeDanger,
  onOpenMobileMenu,
  onNavigate,
  hardwareStatus,
}) {
  const isDanger = telemetry.rockfallStatus === 'DANGER';
  const isDemo = settings.mode === 'demo' || telemetry.isDemo;

  return (
    <header className="topbar-wrap">
      <div className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
          >
            <MenuIcon size={20} />
          </button>
          <div>
            <h1 className="page-title">{pageTitle}</h1>
            <p className="page-subtitle">{settings.nodeLocation}</p>
          </div>
        </div>

        <div className="topbar-right">
          <span
            className={`source-badge ${isDemo ? 'source-badge-demo' : 'source-badge-live'}`}
            title={
              isDemo
                ? 'Simulated telemetry — no physical ESP32 connected'
                : `Hardware mode (${hardwareStatus})`
            }
          >
            <span className="pulse-dot" />
            {isDemo ? 'DEMO DATA (SIMULATED)' : `HARDWARE · ${hardwareStatus}`}
          </span>

          {settings.mode === 'demo' && (
            <div className="demo-controls" aria-label="Demo scenario simulator">
              <button
                type="button"
                className={`btn btn-sm ${demoScenario === 'safe' ? 'btn-safe-active' : 'btn-outline'}`}
                onClick={() => onTriggerScenario('safe')}
              >
                Safe
              </button>
              <button
                type="button"
                className={`btn btn-sm ${demoScenario === 'tremor' ? 'btn-warn-active' : 'btn-outline'}`}
                onClick={() => onTriggerScenario('tremor')}
              >
                Tremor
              </button>
              <button
                type="button"
                className={`btn btn-sm ${demoScenario === 'rockfall' ? 'btn-danger-active' : 'btn-danger-outline'}`}
                onClick={() => onTriggerScenario('rockfall')}
              >
                Simulate Rockfall
              </button>
            </div>
          )}
        </div>
      </div>

      {isDanger && (
        <div className="danger-banner" role="alert">
          <div className="danger-banner-left">
            <span className="danger-icon-box">
              <AlertTriangleIcon size={24} />
            </span>
            <div>
              <div className="danger-banner-title">⚠ ROCKFALL DETECTED!</div>
              <div className="danger-banner-sub">
                {settings.nodeLocation} · Vibration{' '}
                <strong>{telemetry.vibration.rms} mm/s</strong> · AI Confidence{' '}
                <strong>{telemetry.cameraDetection.confidence || 92}%</strong> ·{' '}
                Local Warning LED:{' '}
                <strong>{telemetry.warnings.ledActive ? 'ON (RED)' : 'OFF'}</strong> ·{' '}
                Buzzer:{' '}
                <strong>{telemetry.warnings.buzzerActive ? 'ACTIVE' : 'SILENT'}</strong>
              </div>
            </div>
          </div>
          <div className="danger-banner-actions">
            <button
              type="button"
              className="btn btn-white-danger btn-sm"
              onClick={() => onNavigate('camera')}
            >
              Inspect Camera
            </button>
            <button
              type="button"
              className="btn btn-outline-white btn-sm"
              onClick={onAcknowledgeDanger}
            >
              <BellIcon size={14} /> Acknowledge
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
