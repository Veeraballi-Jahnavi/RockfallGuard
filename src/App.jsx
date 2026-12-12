import React, { useCallback, useEffect, useRef, useState } from 'react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import TopBar from './components/TopBar';
import OverviewPage from './components/OverviewPage';
import LiveCameraPage from './components/LiveCameraPage';
import VibrationPage from './components/VibrationPage';
import AlertsPage from './components/AlertsPage';
import AlertHistoryPage from './components/AlertHistoryPage';
import SettingsPage from './components/SettingsPage';
import {
  DEFAULT_SETTINGS,
  INITIAL_DEMO_ALERTS,
  INITIAL_DEMO_CAPTURES,
  createInitialVibrationSeries,
  formatDateLabel,
  formatTimeLabel,
} from './data/demoData';
import {
  createWebSocketBridge,
  fetchEsp32Telemetry,
  generateDemoTelemetry,
} from './services/esp32Client';

function playSoftAlarmBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Browser autoplay policies may block uninitiated audio
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [demoScenario, setDemoScenario] = useState('safe'); // 'safe' | 'tremor' | 'rockfall'

  const [vibrationSeries, setVibrationSeries] = useState(() =>
    createInitialVibrationSeries(28)
  );
  const [alerts, setAlerts] = useState(INITIAL_DEMO_ALERTS);
  const [captures, setCaptures] = useState(INITIAL_DEMO_CAPTURES);
  const [hardwareStatus, setHardwareStatus] = useState('STANDBY');
  const [hardwareError, setHardwareError] = useState('');

  const [telemetry, setTelemetry] = useState(() =>
    generateDemoTelemetry({
      demoScenario: 'safe',
      thresholds: DEFAULT_SETTINGS,
      previousBattery: 88,
    })
  );

  const batteryRef = useRef(88);
  const lastAlertCreatedAtRef = useRef(0);
  const alertCounterRef = useRef(15);
  const captureCounterRef = useRef(105);

  const ingestTelemetry = useCallback(
    (next) => {
      setTelemetry(next);
      batteryRef.current = next.solar.batteryPercent;

      const sampleDate = new Date(next.timestamp);
      setVibrationSeries((prev) => {
        const nextPoint = {
          id: `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          time: formatTimeLabel(sampleDate),
          timestamp: next.timestamp,
          value: next.vibration.rms,
          status: next.vibration.status,
          isDemo: next.isDemo,
        };
        return [...prev.slice(-29), nextPoint];
      });

      // Log a new alert when danger is detected (throttled to avoid duplicates every 2s)
      if (
        next.rockfallStatus === 'DANGER' &&
        Date.now() - lastAlertCreatedAtRef.current > 8000
      ) {
        lastAlertCreatedAtRef.current = Date.now();
        const nextNum = String(alertCounterRef.current).padStart(3, '0');
        alertCounterRef.current += 1;

        const newAlert = {
          id: `RF-2026-${nextNum}`,
          type: next.cameraDetection.detected
            ? 'Combined AI + Vibration Trigger'
            : 'Critical Vibration Spike',
          date: formatDateLabel(sampleDate),
          time: formatTimeLabel(sampleDate),
          location: settings.nodeLocation,
          detectionStatus: 'ACTIVE',
          severity: 'High',
          vibrationReading: next.vibration.rms,
          detectionResult: next.cameraDetection.detected
            ? `Rockfall Confirmed (${next.cameraDetection.confidence}% AI Confidence)`
            : 'Abnormal Ground Shock Detected',
          alertStatus: 'Active',
          isDemo: next.isDemo,
        };

        setAlerts((prev) => [newAlert, ...prev]);

        if (settings.audioAlarmEnabled) {
          playSoftAlarmBeep();
        }
      }
    },
    [settings.audioAlarmEnabled, settings.nodeLocation]
  );

  // Automatic real-time polling / WebSocket subscription
  useEffect(() => {
    if (settings.mode === 'demo') {
      setHardwareStatus('DEMO SIMULATOR');
      setHardwareError('');

      const timer = setInterval(() => {
        const next = generateDemoTelemetry({
          demoScenario,
          thresholds: settings,
          previousBattery: batteryRef.current,
        });
        ingestTelemetry(next);
      }, settings.pollingIntervalMs);

      return () => clearInterval(timer);
    }

    // Hardware mode: MQTT / WebSocket stream
    if (settings.protocol === 'mqtt_ws') {
      const cleanup = createWebSocketBridge({
        wsUrl: settings.mqttWsUrl,
        topic: settings.mqttTopic,
        thresholds: settings,
        onTelemetry: (data) => {
          setHardwareStatus('CONNECTED');
          setHardwareError('');
          ingestTelemetry(data);
        },
        onStatus: (status, msg) => {
          setHardwareStatus(status);
          if (status === 'ERROR' || status === 'DISCONNECTED') {
            setHardwareError(msg);
          } else {
            setHardwareError('');
          }
        },
      });
      return cleanup;
    }

    // Hardware mode: HTTP REST polling
    let cancelled = false;
    const pollRest = async () => {
      const res = await fetchEsp32Telemetry(settings.apiUrl, settings);
      if (cancelled) return;
      if (res.ok) {
        setHardwareStatus('CONNECTED');
        setHardwareError('');
        ingestTelemetry(res.data);
      } else {
        setHardwareStatus('OFFLINE');
        setHardwareError(res.error);
        setTelemetry((prev) => ({
          ...prev,
          isDemo: false,
          connectivity: {
            systemOnline: false,
            esp32: 'DISCONNECTED',
            camera: 'DISCONNECTED',
            vibrationSensor: 'INACTIVE',
          },
        }));
      }
    };

    pollRest();
    const timer = setInterval(pollRest, settings.pollingIntervalMs);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [settings, demoScenario, ingestTelemetry]);

  const handleTriggerScenario = (scenario) => {
    setDemoScenario(scenario);
    const immediate = generateDemoTelemetry({
      demoScenario: scenario,
      thresholds: settings,
      previousBattery: batteryRef.current,
    });
    if (scenario === 'rockfall') {
      lastAlertCreatedAtRef.current = 0;
    }
    ingestTelemetry(immediate);
  };

  const handleCaptureSnapshot = useCallback(
    (imageUrl, snapTelemetry) => {
      const now = new Date();
      const capId = `CAP-${captureCounterRef.current}`;
      captureCounterRef.current += 1;
      const isDanger = snapTelemetry.rockfallStatus === 'DANGER';

      const entry = {
        id: capId,
        time: formatTimeLabel(now),
        date: formatDateLabel(now),
        confidence: snapTelemetry.cameraDetection?.confidence || (isDanger ? 92 : 0),
        rockCount: snapTelemetry.cameraDetection?.boxes?.length || 0,
        vibration: snapTelemetry.vibration?.rms || 0,
        status: snapTelemetry.rockfallStatus,
        note: isDanger
          ? 'Auto-captured rockfall detection frame with AI bounding boxes'
          : 'Manual operator slope inspection frame',
        isDemo: snapTelemetry.isDemo,
        imageUrl,
      };
      setCaptures((prev) => [entry, ...prev.slice(0, 11)]);
    },
    []
  );

  const handleAcknowledgeAlert = (id) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, alertStatus: 'Acknowledged', detectionStatus: 'ACKNOWLEDGED' }
          : a
      )
    );
  };

  const handleResolveAlert = (id) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, alertStatus: 'Resolved', detectionStatus: 'RESOLVED' }
          : a
      )
    );
  };

  const handleAcknowledgeActiveDanger = () => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.alertStatus === 'Active'
          ? { ...a, alertStatus: 'Acknowledged', detectionStatus: 'ACKNOWLEDGED' }
          : a
      )
    );
    if (settings.mode === 'demo') {
      handleTriggerScenario('safe');
    }
  };

  const activeAlertCount = alerts.filter((a) => a.alertStatus === 'Active').length;
  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeAlertCount={activeAlertCount}
        telemetry={telemetry}
        isDemo={settings.mode === 'demo' || telemetry.isDemo}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-area">
        <TopBar
          pageTitle={activeNav.label}
          telemetry={telemetry}
          settings={settings}
          demoScenario={demoScenario}
          onTriggerScenario={handleTriggerScenario}
          onAcknowledgeDanger={handleAcknowledgeActiveDanger}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={setActiveTab}
          hardwareStatus={hardwareStatus}
        />

        <main className="main-content">
          {activeTab === 'overview' && (
            <OverviewPage
              telemetry={telemetry}
              vibrationSeries={vibrationSeries}
              alerts={alerts}
              settings={settings}
              onNavigate={setActiveTab}
              onCaptureSnapshot={handleCaptureSnapshot}
              onAcknowledgeAlert={handleAcknowledgeAlert}
            />
          )}

          {activeTab === 'camera' && (
            <LiveCameraPage
              telemetry={telemetry}
              settings={settings}
              captures={captures}
              onCaptureSnapshot={handleCaptureSnapshot}
              onClearCaptures={() => setCaptures([])}
            />
          )}

          {activeTab === 'vibration' && (
            <VibrationPage
              telemetry={telemetry}
              vibrationSeries={vibrationSeries}
              settings={settings}
              demoScenario={demoScenario}
              onTriggerScenario={handleTriggerScenario}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsPage
              telemetry={telemetry}
              alerts={alerts}
              settings={settings}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onResolveAlert={handleResolveAlert}
              onTriggerScenario={handleTriggerScenario}
            />
          )}

          {activeTab === 'history' && (
            <AlertHistoryPage alerts={alerts} settings={settings} />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              settings={settings}
              onUpdateSettings={setSettings}
              hardwareStatus={hardwareStatus}
              hardwareError={hardwareError}
            />
          )}
        </main>
      </div>
    </div>
  );
}
