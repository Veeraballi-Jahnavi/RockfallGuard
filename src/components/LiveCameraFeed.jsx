import React, { useEffect, useRef } from 'react';

/**
 * Interactive camera monitor.
 * - In Hardware Mode with a stream URL, displays the live ESP32-CAM MJPEG feed + AI box overlay.
 * - In Demo Mode (or when stream is unavailable), renders an animated HTML5 Canvas cliff
 *   monitoring feed with simulated falling boulders, AI bounding boxes, and snapshot capture.
 */
export default function LiveCameraFeed({
  telemetry,
  settings,
  onCaptureSnapshot,
  compact = false,
}) {
  const canvasRef = useRef(null);
  const rocksRef = useRef([]);
  const lastAutoCaptureRef = useRef(0);

  const isHardwareStream =
    settings.mode === 'hardware' && Boolean(settings.cameraStreamUrl);

  const isDanger = telemetry.rockfallStatus === 'DANGER' || telemetry.cameraDetection?.detected;
  const boxes = telemetry.cameraDetection?.boxes || [];
  const lastDetectionLabel = telemetry.cameraDetection?.lastDetectionTime
    ? new Date(telemetry.cameraDetection.lastDetectionTime).toLocaleTimeString('en-GB')
    : 'No active detection';

  useEffect(() => {
    if (isHardwareStream) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let animId;
    let frameCount = 0;

    const spawnRocksIfNeeded = () => {
      if (isDanger && rocksRef.current.length < 3) {
        rocksRef.current.push({
          x: 210 + Math.random() * 140,
          y: 78 + Math.random() * 25,
          vx: 0.9 + Math.random() * 1.1,
          vy: 1.5 + Math.random() * 1.6,
          radius: 10 + Math.random() * 9,
          rot: Math.random() * Math.PI,
        });
      }
    };

    const renderFrame = () => {
      frameCount += 1;
      const w = canvas.width;
      const h = canvas.height;

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#09182e');
      sky.addColorStop(0.65, '#132d52');
      sky.addColorStop(1, '#1e3a5f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Distant mountain ridge
      ctx.fillStyle = '#142947';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.42);
      ctx.lineTo(w * 0.25, h * 0.28);
      ctx.lineTo(w * 0.56, h * 0.46);
      ctx.lineTo(w * 0.85, h * 0.34);
      ctx.lineTo(w, h * 0.48);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Primary monitored cliff face (Sector B)
      const cliffGrad = ctx.createLinearGradient(0, h * 0.2, w, h);
      cliffGrad.addColorStop(0, '#334155');
      cliffGrad.addColorStop(0.55, '#253142');
      cliffGrad.addColorStop(1, '#17202e');
      ctx.fillStyle = cliffGrad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.22);
      ctx.lineTo(w * 0.28, h * 0.34);
      ctx.lineTo(w * 0.52, h * 0.55);
      ctx.lineTo(w * 0.78, h * 0.74);
      ctx.lineTo(w, h * 0.85);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Rock strata & protective wire mesh lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.moveTo(w * 0.04, h * (0.34 + i * 0.09));
        ctx.lineTo(w * (0.28 + i * 0.09), h * (0.44 + i * 0.08));
        ctx.stroke();
      }

      // Monitoring ROI grid
      ctx.strokeStyle = isDanger ? 'rgba(239, 68, 68, 0.32)' : 'rgba(56, 189, 248, 0.18)';
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(w * 0.26, h * 0.24, w * 0.56, h * 0.62);
      ctx.setLineDash([]);

      // Update and draw falling rocks during danger state
      spawnRocksIfNeeded();
      rocksRef.current = rocksRef.current.filter((r) => r.y < h + 20);

      rocksRef.current.forEach((rock, idx) => {
        rock.x += rock.vx;
        rock.y += rock.vy;
        rock.vy += 0.06;
        rock.rot += 0.05;

        // Draw jagged boulder polygon
        ctx.save();
        ctx.translate(rock.x, rock.y);
        ctx.rotate(rock.rot);
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const sides = 7;
        for (let s = 0; s < sides; s += 1) {
          const ang = (s / sides) * Math.PI * 2;
          const rad = rock.radius * (s % 2 === 0 ? 1 : 0.78);
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // AI Bounding Box tracking the falling boulder
        const pad = rock.radius + 10;
        const bx = rock.x - pad;
        const by = rock.y - pad;
        const bw = pad * 2;
        const bh = pad * 2;

        ctx.fillStyle = 'rgba(220, 38, 38, 0.16)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(bx, by, bw, bh);

        const conf = telemetry.cameraDetection?.confidence || 93 - idx * 3;
        const tag = `ROCKFALL ${conf}%`;
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(bx, Math.max(4, by - 18), 96, 18);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.fillText(tag, bx + 6, Math.max(16, by - 5));
      });

      // Fallback static bounding boxes when detection flags exist before rock spawns
      if (isDanger && rocksRef.current.length === 0 && boxes.length > 0) {
        boxes.forEach((b) => {
          const bx = (b.x / 100) * w;
          const by = (b.y / 100) * h;
          const bw = (b.w / 100) * w;
          const bh = (b.h / 100) * h;
          ctx.fillStyle = 'rgba(220, 38, 38, 0.18)';
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.strokeRect(bx, by, bw, bh);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(bx, Math.max(4, by - 18), 98, 18);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.fillText(b.label || 'ROCKFALL', bx + 5, Math.max(16, by - 5));
        });
      }

      // HUD Top-Left Badge
      ctx.fillStyle = 'rgba(11, 25, 44, 0.84)';
      ctx.fillRect(12, 12, 224, 26);
      ctx.strokeStyle = isDanger ? '#ef4444' : '#10b981';
      ctx.lineWidth = 1;
      ctx.strokeRect(12, 12, 224, 26);

      ctx.fillStyle = isDanger ? '#ef4444' : '#10b981';
      ctx.beginPath();
      ctx.arc(24, 25, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(
        settings.mode === 'demo' ? 'DEMO CAM-01 · SECTOR B' : 'ESP32-CAM · SECTOR B',
        36,
        29
      );

      // HUD Top-Right Timestamp
      const timeNow = new Date().toLocaleTimeString('en-GB');
      ctx.fillStyle = 'rgba(11, 25, 44, 0.84)';
      ctx.fillRect(w - 154, 12, 142, 26);
      ctx.fillStyle = '#93c5fd';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(`${timeNow} · AI ON`, w - 144, 29);

      // Bottom HUD bar
      ctx.fillStyle = 'rgba(11, 25, 44, 0.78)';
      ctx.fillRect(12, h - 32, w - 24, 22);
      ctx.fillStyle = isDanger ? '#fca5a5' : '#bbf7d0';
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.fillText(
        isDanger
          ? `ALERT: FALLING OBJECT DETECTED (${telemetry.cameraDetection?.confidence || 92}% CONFIDENCE)`
          : 'STATUS: SLOPE CLEAR · MONITORING ACTIVE',
        20,
        h - 17
      );

      // Auto-capture snapshot once per rockfall burst (throttled to every 6s)
      if (
        isDanger &&
        onCaptureSnapshot &&
        frameCount > 18 &&
        Date.now() - lastAutoCaptureRef.current > 6000
      ) {
        lastAutoCaptureRef.current = Date.now();
        try {
          const dataUrl = canvas.toDataURL('image/png');
          onCaptureSnapshot(dataUrl, telemetry);
        } catch {
          // Ignore canvas export errors
        }
      }

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animId);
  }, [isHardwareStream, isDanger, boxes, telemetry, settings.mode, onCaptureSnapshot]);

  const handleManualCapture = () => {
    if (!canvasRef.current || !onCaptureSnapshot) return;
    try {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      onCaptureSnapshot(dataUrl, telemetry);
    } catch {
      // Ignore CORS-tainted stream errors
    }
  };

  return (
    <div className={`camera-stage ${compact ? 'camera-stage-compact' : ''}`}>
      {isHardwareStream ? (
        <div className="camera-stream-wrapper">
          <img
            src={settings.cameraStreamUrl}
            alt="Live ESP32-CAM rockfall feed"
            className="camera-stream-img"
          />
          {boxes.map((b, i) => (
            <div
              key={b.id || i}
              className="camera-overlay-box"
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                width: `${b.w}%`,
                height: `${b.h}%`,
              }}
            >
              <span>{b.label || 'Rockfall'}</span>
            </div>
          ))}
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          className="camera-canvas"
          aria-label="Simulated live camera feed showing mountain slope"
        />
      )}

      <div className="camera-meta-bar">
        <div className="camera-meta-items">
          <span className={`pill ${isDanger ? 'pill-danger' : 'pill-safe'}`}>
            {isDanger ? 'DETECTION ACTIVE' : 'SLOPE CLEAR'}
          </span>
          <span className="mono-text muted-text">
            Last Detection: {lastDetectionLabel}
          </span>
        </div>
        {!isHardwareStream && onCaptureSnapshot && (
          <button
            type="button"
            className="btn btn-outline-light btn-sm"
            onClick={handleManualCapture}
          >
            Capture Frame
          </button>
        )}
      </div>
    </div>
  );
}
