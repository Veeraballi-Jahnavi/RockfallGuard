import React, { useState } from 'react';

/**
 * Interactive real-time SVG vibration telemetry chart.
 * Highlights warning and danger vibration levels and provides hover inspection.
 */
export default function VibrationChart({
  data,
  normalMax = 2.0,
  dangerMin = 4.5,
  height = 250,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const width = 760;
  const padLeft = 48;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxDataVal = data.reduce((m, pt) => Math.max(m, pt.value), dangerMin + 1.5);
  const yMax = Math.max(8, Math.ceil(maxDataVal * 1.15));

  const getX = (index) => {
    if (data.length <= 1) return padLeft + plotW / 2;
    return padLeft + (index / (data.length - 1)) * plotW;
  };

  const getY = (val) => {
    const clamped = Math.max(0, Math.min(yMax, val));
    return padTop + plotH - (clamped / yMax) * plotH;
  };

  const yNormal = getY(normalMax);
  const yDanger = getY(dangerMin);

  const linePoints = data.map((pt, idx) => `${getX(idx)},${getY(pt.value)}`).join(' ');
  const areaPath =
    data.length > 0
      ? `M ${getX(0)},${padTop + plotH} L ${data
          .map((pt, idx) => `${getX(idx)},${getY(pt.value)}`)
          .join(' L ')} L ${getX(data.length - 1)},${padTop + plotH} Z`
      : '';

  const yTicks = [0, normalMax, dangerMin, yMax];
  const hoveredPoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="vib-chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="vib-chart-svg"
        role="img"
        aria-label="Real-time vibration sensor chart"
      >
        <defs>
          <linearGradient id="vibAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Danger zone background shading */}
        <rect
          x={padLeft}
          y={padTop}
          width={plotW}
          height={Math.max(0, yDanger - padTop)}
          fill="rgba(220, 38, 38, 0.08)"
        />

        {/* Horizontal grid & threshold lines */}
        {yTicks.map((tick, i) => {
          const y = getY(tick);
          const isDanger = tick === dangerMin;
          const isNormal = tick === normalMax;
          return (
            <g key={`tick-${i}`}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={isDanger ? '#dc2626' : isNormal ? '#10b981' : '#e2e8f0'}
                strokeWidth={isDanger || isNormal ? 1.5 : 1}
                strokeDasharray={isDanger || isNormal ? '6 4' : 'none'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fill={isDanger ? '#dc2626' : isNormal ? '#059669' : '#64748b'}
                fontWeight={isDanger || isNormal ? '700' : '500'}
              >
                {tick.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Threshold Labels */}
        <text
          x={width - padRight - 4}
          y={yDanger - 5}
          textAnchor="end"
          fontSize="10"
          fontWeight="700"
          fill="#dc2626"
        >
          DANGER THRESHOLD ({dangerMin.toFixed(1)} mm/s)
        </text>
        <text
          x={width - padRight - 4}
          y={yNormal - 5}
          textAnchor="end"
          fontSize="10"
          fontWeight="600"
          fill="#059669"
        >
          NORMAL LIMIT ({normalMax.toFixed(1)} mm/s)
        </text>

        {/* Area and primary curve */}
        {areaPath && <path d={areaPath} fill="url(#vibAreaGrad)" />}
        {data.length > 1 && (
          <polyline
            fill="none"
            stroke="#1e40af"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={linePoints}
          />
        )}

        {/* Red abnormal segment highlights */}
        {data.map((pt, idx) => {
          if (idx === 0) return null;
          const prev = data[idx - 1];
          const isAbnormal = pt.value >= dangerMin || prev.value >= dangerMin;
          if (!isAbnormal) return null;
          return (
            <line
              key={`seg-${pt.id || idx}`}
              x1={getX(idx - 1)}
              y1={getY(prev.value)}
              x2={getX(idx)}
              y2={getY(pt.value)}
              stroke="#dc2626"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          );
        })}

        {/* Data point markers & invisible hit targets */}
        {data.map((pt, idx) => {
          const cx = getX(idx);
          const cy = getY(pt.value);
          const isDanger = pt.value >= dangerMin;
          const isWarning = pt.value >= normalMax && pt.value < dangerMin;
          const isHovered = hoveredIdx === idx;
          const fill = isDanger ? '#dc2626' : isWarning ? '#f59e0b' : '#1d4ed8';

          return (
            <g key={pt.id || idx}>
              {isDanger && (
                <circle cx={cx} cy={cy} r={8} fill="rgba(220,38,38,0.22)" />
              )}
              {(isDanger || isWarning || isHovered || idx === data.length - 1) && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 5.5 : isDanger ? 4.5 : 3.5}
                  fill={fill}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              )}
              <rect
                x={cx - Math.max(8, plotW / Math.max(data.length, 1) / 2)}
                y={padTop}
                width={Math.max(16, plotW / Math.max(data.length, 1))}
                height={plotH}
                fill="transparent"
                style={{ cursor: 'crosshair' }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            </g>
          );
        })}

        {/* X-Axis sample timestamps */}
        {data.length > 0 &&
          [0, Math.floor(data.length / 2), data.length - 1]
            .filter((v, i, arr) => arr.indexOf(v) === i)
            .map((idx) => (
              <text
                key={`x-${idx}`}
                x={getX(idx)}
                y={height - 10}
                textAnchor={idx === 0 ? 'start' : idx === data.length - 1 ? 'end' : 'middle'}
                fontSize="10.5"
                fontFamily="JetBrains Mono, monospace"
                fill="#64748b"
              >
                {data[idx].time}
              </text>
            ))}

        {/* Interactive Hover Tooltip */}
        {hoveredPoint && hoveredIdx !== null && (() => {
          const hx = getX(hoveredIdx);
          const hy = getY(hoveredPoint.value);
          const boxW = 152;
          const boxH = 48;
          const tipX = hx + boxW + 14 > width ? hx - boxW - 10 : hx + 10;
          const tipY = Math.max(padTop, Math.min(hy - 24, padTop + plotH - boxH));
          const isDanger = hoveredPoint.value >= dangerMin;
          const isWarn = hoveredPoint.value >= normalMax && !isDanger;

          return (
            <g pointerEvents="none">
              <line
                x1={hx}
                y1={padTop}
                x2={hx}
                y2={padTop + plotH}
                stroke="#0f2544"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <rect
                x={tipX}
                y={tipY}
                width={boxW}
                height={boxH}
                rx="6"
                fill="#0b192c"
                stroke={isDanger ? '#ef4444' : isWarn ? '#f59e0b' : '#3b82f6'}
                strokeWidth="1.2"
              />
              <text x={tipX + 10} y={tipY + 18} fill="#93c5fd" fontSize="10" fontFamily="JetBrains Mono, monospace">
                {hoveredPoint.time}
              </text>
              <text x={tipX + 10} y={tipY + 35} fill="#ffffff" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {hoveredPoint.value.toFixed(2)} mm/s · {isDanger ? 'DANGER' : isWarn ? 'WARN' : 'SAFE'}
              </text>
            </g>
          );
        })()}
      </svg>
    </div>
  );
}
