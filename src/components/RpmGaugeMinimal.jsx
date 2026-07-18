import { useMemo } from 'react';

const GAUGE_START = 150;
const GAUGE_SWEEP = 240;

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

export default function RpmGaugeMinimal({
  rpm = 0,
  maxRpm = 8000,
  redlineRpm = 7000,
  gear = 'P',
  speed = 0,
  engineStatus = 'off',
  shiftDirection = null,
}) {
  const cx = 120;
  const cy = 120;
  const r = 90;

  const needleAngle = rpmToAngle(rpm, maxRpm);
  const isRedline = rpm >= redlineRpm;
  const isHighRpm = rpm >= redlineRpm * 0.85;

  const activeColorClass = isRedline
    ? 'stroke-rose-500 drop-shadow-[0_0_14px_rgba(244,63,94,0.95)] animate-pulse'
    : isHighRpm
    ? 'stroke-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.85)]'
    : 'stroke-sky-400 drop-shadow-[0_0_10px_rgba(56,189,248,0.8)]';

  const redlineStart = rpmToAngle(redlineRpm, maxRpm);
  const redlineEnd = rpmToAngle(maxRpm, maxRpm);

  // F1 Sequential Shift Light LED Dots array (8 LEDs)
  const shiftLeds = useMemo(() => {
    const totalLeds = 8;
    const rpmPerLed = maxRpm / totalLeds;
    return Array.from({ length: totalLeds }, (_, i) => {
      const ledThreshold = rpmPerLed * (i + 1);
      const isLit = rpm >= ledThreshold;
      let colorClass = 'bg-zinc-800 border-zinc-700';
      if (isLit) {
        if (i < 3) colorClass = 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] border-emerald-300';
        else if (i < 6) colorClass = 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] border-amber-300';
        else colorClass = 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.95)] border-rose-300 animate-pulse';
      }
      return { id: i, isLit, colorClass };
    });
  }, [rpm, maxRpm]);

  // Generate tick marks
  const ticks = useMemo(() => {
    const count = 10;
    return Array.from({ length: count + 1 }, (_, i) => {
      const tickRpm = (maxRpm / count) * i;
      const angle = rpmToAngle(tickRpm, maxRpm);
      const outer = polarToCartesian(cx, cy, r + 4, angle);
      const inner = polarToCartesian(cx, cy, r - (i % 2 === 0 ? 8 : 4), angle);
      const isRed = tickRpm >= redlineRpm;
      return { outer, inner, isRed, label: i % 2 === 0 ? Math.round(tickRpm / 1000) : null };
    });
  }, [maxRpm, redlineRpm]);

  return (
    <div className="relative flex flex-col items-center justify-center select-none py-1">
      {/* ── F1 Sequential Shift Light LED Strip ── */}
      <div className="flex items-center gap-1 mb-1.5 px-3 py-1 rounded-full bg-zinc-950/90 border border-zinc-800 shadow-inner">
        {shiftLeds.map((led) => (
          <div
            key={led.id}
            className={`h-2 w-2 rounded-full border transition-all duration-75 ${led.colorClass}`}
          />
        ))}
      </div>

      <div className="relative flex items-center justify-center">
        {/* Dynamic Redline Flash Aura */}
        {isRedline && (
          <div className="absolute inset-0 rounded-full bg-rose-600/30 blur-2xl animate-pulse pointer-events-none" />
        )}

        <svg
          viewBox="0 0 240 240"
          className="h-44 w-44 sm:h-52 sm:w-52 transition-all duration-75"
          aria-label={`Tachometer reading ${Math.round(rpm)} RPM, Gear ${gear}, Speed ${Math.round(speed)} KM/H`}
        >
          {/* Background track arc */}
          <path
            d={describeArc(cx, cy, r, GAUGE_START, GAUGE_START + GAUGE_SWEEP)}
            fill="none"
            stroke="#18181b"
            strokeWidth="7"
            strokeLinecap="round"
          />

          {/* Redline zone indicator */}
          <path
            d={describeArc(cx, cy, r, redlineStart, redlineEnd)}
            fill="none"
            stroke="#ef4444"
            strokeWidth="9"
            strokeLinecap="round"
            opacity="0.4"
          />

          {/* Active RPM progress arc */}
          {rpm > 0 && (
            <path
              d={describeArc(cx, cy, r, GAUGE_START, needleAngle)}
              fill="none"
              strokeWidth="9"
              strokeLinecap="round"
              className={`${activeColorClass} transition-none`}
            />
          )}

          {/* Tick marks & labels */}
          {ticks.map((t, idx) => (
            <g key={idx}>
              <line
                x1={t.inner.x}
                y1={t.inner.y}
                x2={t.outer.x}
                y2={t.outer.y}
                stroke={t.isRed ? '#ef4444' : '#52525b'}
                strokeWidth={t.label !== null ? '2.5' : '1.5'}
              />
              {t.label !== null && (
                <text
                  x={polarToCartesian(cx, cy, r - 18, rpmToAngle((maxRpm / 10) * idx, maxRpm)).x}
                  y={polarToCartesian(cx, cy, r - 18, rpmToAngle((maxRpm / 10) * idx, maxRpm)).y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`font-display text-[10px] font-bold ${
                    t.isRed ? 'fill-rose-400' : 'fill-zinc-400'
                  }`}
                >
                  {t.label}
                </text>
              )}
            </g>
          ))}

          {/* Needle Pointer */}
          <g transform={`rotate(${needleAngle - 90} ${cx} ${cy})`}>
            <line
              x1={cx}
              y1={cy}
              x2={cx}
              y2={cy - r + 8}
              className={`${
                isRedline ? 'stroke-rose-500' : 'stroke-sky-400'
              } drop-shadow-[0_0_8px_rgba(56,189,248,0.9)]`}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx={cx} cy={cy} r="6" className="fill-zinc-950 stroke-sky-400" strokeWidth="2.5" />
          </g>
        </svg>

        {/* Central Telemetry HUD: Integrated Gear & Speed */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
          <span className="font-display text-[9px] font-bold uppercase tracking-widest text-zinc-500">
            GEAR
          </span>

          <div
            className={`font-display text-3xl sm:text-4xl font-black uppercase tracking-tight leading-none transition-all ${
              isRedline
                ? 'text-rose-500 animate-pulse drop-shadow-[0_0_12px_rgba(244,63,94,0.9)]'
                : 'text-sky-400 drop-shadow-[0_0_10px_rgba(56,189,248,0.8)]'
            }`}
          >
            {gear}
          </div>

          <div className="mt-1 flex items-center gap-1 border-t border-zinc-800/80 pt-0.5">
            <span className="font-display text-sm font-black text-white">
              {Math.round(Math.abs(speed))}
            </span>
            <span className="font-display text-[8px] font-bold text-zinc-500 uppercase">
              KM/H
            </span>
          </div>
        </div>
      </div>

      {/* RPM Telemetry Footer */}
      <div className="mt-1 flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-wider">
        <span
          className={`h-2 w-2 rounded-full ${
            engineStatus === 'running'
              ? isRedline
                ? 'bg-rose-500 animate-ping'
                : 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]'
              : 'bg-zinc-600'
          }`}
        />
        <span className={isRedline ? 'text-rose-400 animate-pulse' : 'text-zinc-400'}>
          {Math.round(rpm).toLocaleString()} RPM
        </span>
      </div>
    </div>
  );
}
