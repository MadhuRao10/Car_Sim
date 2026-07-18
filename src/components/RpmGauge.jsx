import { useMemo } from 'react';

const GAUGE_START = 135;
const GAUGE_SWEEP = 270;

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

function rpmToAngle(rpm, maxRpm) {
  const t = Math.max(0, Math.min(1, rpm / maxRpm));
  return GAUGE_START + t * GAUGE_SWEEP;
}

function zoneColor(rpm, redlineRpm) {
  if (rpm >= redlineRpm) return 'gauge-glow-red text-gauge-red';
  if (rpm >= redlineRpm * 0.85) return 'gauge-glow-warn text-gauge-warn';
  return 'gauge-glow-safe text-gauge-safe';
}

export default function RpmGauge({ rpm, maxRpm, redlineRpm }) {
  const cx = 120;
  const cy = 120;
  const r = 92;

  const needleAngle = rpmToAngle(rpm, maxRpm);
  const needleTip = polarToCartesian(cx, cy, r - 18, needleAngle);
  const glowClass = zoneColor(rpm, redlineRpm);

  const ticks = useMemo(() => {
    const count = 10;
    return Array.from({ length: count + 1 }, (_, i) => {
      const tickRpm = (maxRpm / count) * i;
      const angle = rpmToAngle(tickRpm, maxRpm);
      const outer = polarToCartesian(cx, cy, r - 4, angle);
      const inner = polarToCartesian(cx, cy, r - (i % 2 === 0 ? 16 : 10), angle);
      const isRed = tickRpm >= redlineRpm;
      return { outer, inner, isRed, label: i % 2 === 0 ? Math.round(tickRpm / 1000) : null, angle };
    });
  }, [maxRpm, redlineRpm]);

  const redlineStart = rpmToAngle(redlineRpm, maxRpm);
  const redlineEnd = rpmToAngle(maxRpm, maxRpm);

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox="0 0 240 240"
        className={`h-56 w-56 sm:h-64 sm:w-64 ${glowClass}`}
        aria-label={`RPM gauge reading ${Math.round(rpm)}`}
      >
        {/* Background track */}
        <path
          d={describeArc(cx, cy, r, GAUGE_START, GAUGE_START + GAUGE_SWEEP)}
          fill="none"
          stroke="#27272a"
          strokeWidth="14"
          strokeLinecap="round"
        />

        {/* Redline zone */}
        <path
          d={describeArc(cx, cy, r, redlineStart, redlineEnd)}
          fill="none"
          stroke="#7f1d1d"
          strokeWidth="14"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Active RPM arc */}
        <path
          d={describeArc(cx, cy, r, GAUGE_START, needleAngle)}
          fill="none"
          stroke="currentColor"
          strokeWidth="14"
          strokeLinecap="round"
          className="transition-none"
        />

        {/* Tick marks */}
        {ticks.map((tick, i) => (
          <g key={i}>
            <line
              x1={tick.inner.x}
              y1={tick.inner.y}
              x2={tick.outer.x}
              y2={tick.outer.y}
              stroke={tick.isRed ? '#ef4444' : '#71717a'}
              strokeWidth={tick.label !== null ? 2 : 1}
            />
            {tick.label !== null && (
              <text
                x={polarToCartesian(cx, cy, r - 28, tick.angle).x}
                y={polarToCartesian(cx, cy, r - 28, tick.angle).y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-zinc-400 text-[9px] font-display"
              >
                {tick.label}
              </text>
            )}
          </g>
        ))}

        {/* Needle */}
        <line
          x1={cx}
          y1={cy}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke="#fafafa"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="6" fill="#18181b" stroke="#fafafa" strokeWidth="2" />
      </svg>

      <div className="absolute bottom-2 text-center">
        <p className="font-display text-3xl font-bold tabular-nums tracking-wider">
          {Math.round(rpm).toLocaleString()}
        </p>
        <p className="text-xs uppercase tracking-[0.25em] text-zinc-500">RPM</p>
      </div>
    </div>
  );
}
