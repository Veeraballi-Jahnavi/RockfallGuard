import React from 'react';
import {
  OverviewIcon,
  CameraIcon,
  ActivityIcon,
  AlertTriangleIcon,
  HistoryIcon,
  SettingsIcon,
  MountainShieldIcon,
  SunIcon,
  CloseIcon,
} from './Icons';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: OverviewIcon },
  { id: 'camera', label: 'Live Camera', icon: CameraIcon },
  { id: 'vibration', label: 'Vibration Monitoring', icon: ActivityIcon },
  { id: 'alerts', label: 'Rockfall Alerts', icon: AlertTriangleIcon },
  { id: 'history', label: 'Alert History', icon: HistoryIcon },
  { id: 'settings', label: 'System Settings', icon: SettingsIcon },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  activeAlertCount,
  telemetry,
  isDemo,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-icon">
              <MountainShieldIcon size={22} />
            </div>
            <div>
              <div className="brand-title">RockfallGuard</div>
              <div className="brand-subtitle">Early Warning System</div>
            </div>
          </div>
          <button
            type="button"
            className="mobile-close-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Dashboard Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
              >
                <Icon size={18} />
                <span className="nav-label">{item.label}</span>
                {item.id === 'alerts' && activeAlertCount > 0 && (
                  <span className="nav-badge">{activeAlertCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-solar-card">
            <div className="sidebar-solar-top">
              <span className="solar-title">
                <SunIcon size={15} /> Solar Power
              </span>
              <span className="mono-text">{telemetry.solar.batteryPercent}%</span>
            </div>
            <div className="battery-bar">
              <div
                className="battery-fill"
                style={{ width: `${telemetry.solar.batteryPercent}%` }}
              />
            </div>
            <div className="sidebar-solar-meta">
              <span>{telemetry.solar.powerWatts} W</span>
              <span>{telemetry.solar.voltage} V</span>
              <span>{telemetry.solar.chargingState}</span>
            </div>
          </div>
          <div className="sidebar-mode-note">
            Source: <strong>{isDemo ? 'DEMO DATA' : 'ESP32 LIVE'}</strong>
          </div>
        </div>
      </aside>
    </>
  );
}
