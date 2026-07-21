import React, { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Minimalist Live Gear Shifter
 * Ultra-sleek, clean glassmorphic telemetry shifter.
 * Features enlarged, bold gear markers with active glowing states,
 * a large gear indicator badge inside the floating shift dot,
 * and smooth 3-stage mechanical gate movement.
 */
export default function LiveGearShifter({
  shifter = 'P',
  gear = 1,
  engineStatus = 'off',
  isF1 = false,
}) {
  const targetPos = useMemo(() => {
    if (shifter === 'P') {
      return { x: -36, y: -16, key: 'P' };
    }
    if (shifter === 'R' || shifter === 'REV') {
      return { x: -36, y: 16, key: 'R' };
    }
    if (shifter === 'N') {
      return { x: 0, y: 0, key: 'N' };
    }

    const activeG = Math.max(1, Math.min(8, gear));
    switch (activeG) {
      case 1: return { x: -22, y: -16, key: '1' };
      case 2: return { x: -22, y: 16, key: '2' };
      case 3: return { x: -7,  y: -16, key: '3' };
      case 4: return { x: -7,  y: 16, key: '4' };
      case 5: return { x: 8,   y: -16, key: '5' };
      case 6: return { x: 8,   y: 16, key: '6' };
      case 7: return { x: 23,  y: -16, key: '7' };
      case 8: return { x: 23,  y: 16, key: '8' };
      default: return { x: -22, y: -16, key: '1' };
    }
  }, [shifter, gear]);

  const maxG = isF1 ? 8 : 6;

  const [pos, setPos] = useState([targetPos.x, targetPos.y]);
  const [transDur, setTransDur] = useState(220);
  const [isLocking, setIsLocking] = useState(false);
  const prevTargetRef = useRef(targetPos);

  // Smooth 3-stage mechanical gate movement
  useEffect(() => {
    const prev = prevTargetRef.current;
    const curr = targetPos;
    prevTargetRef.current = curr;

    if (prev.x === curr.x && prev.y === curr.y) return;

    if (prev.x === curr.x) {
      setTransDur(280);
      setPos([curr.x, curr.y]);
      setIsLocking(true);
      const timer = setTimeout(() => setIsLocking(false), 340);
      return () => clearTimeout(timer);
    }

    let t1, t2, t3;
    setTransDur(120);
    setPos([prev.x, 0]);

    t1 = setTimeout(() => {
      setTransDur(160);
      setPos([curr.x, 0]);
    }, 130);

    t2 = setTimeout(() => {
      setTransDur(180);
      setPos([curr.x, curr.y]);
      setIsLocking(true);
    }, 300);

    t3 = setTimeout(() => {
      setIsLocking(false);
    }, 500);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [targetPos]);

  const [currentX, currentY] = pos;
  const currentGearLabel = shifter === 'D' ? `${gear}` : shifter;

  return (
    <div className="relative flex flex-col items-center justify-center p-2 rounded-xl bg-zinc-950/95 border border-zinc-800/80 backdrop-blur-md shadow-xl select-none overflow-hidden w-full">
      {/* Prominent Active Gear Header Display */}
      <div className="w-full flex items-center justify-between mb-1 px-1">
        <span className="font-display text-[9px] font-bold uppercase tracking-widest text-zinc-500">
          GEARBOX
        </span>
        <span className="font-display text-sm font-black text-sky-400 tracking-wider">
          {shifter === 'D' ? `GEAR ${gear}` : shifter === 'P' ? 'PARK (P)' : shifter === 'R' ? 'REV (R)' : shifter === 'N' ? 'NEUTRAL (N)' : 'REV MODE'}
        </span>
      </div>

      <div className="relative w-full aspect-[2.3/1] max-h-[105px] flex items-center justify-center">
        <svg
          viewBox="-48 -28 96 56"
          className="w-full h-full overflow-visible"
        >
          {/* Outer Sleek Panel */}
          <rect
            x="-46"
            y="-25"
            width="92"
            height="50"
            rx="6"
            fill="#09090b"
            stroke="#27272a"
            strokeWidth="1.2"
          />

          {/* === GATE CHANNELS === */}
          {/* Neutral Rail */}
          <line x1="-36" y1="0" x2="23" y2="0" stroke="#18181b" strokeWidth="5" strokeLinecap="round" />
          <line x1="-36" y1="0" x2="23" y2="0" stroke="#3f3f46" strokeWidth="2" strokeLinecap="round" />

          {/* Vertical Channels & ENLARGED Gear Labels */}
          {[
            { x: -36, top: 'P', bot: 'R', idx: 0 },
            { x: -22, top: '1', bot: '2', idx: 1 },
            { x: -7,  top: '3', bot: '4', idx: 2 },
            { x: 8,   top: '5', bot: '6', idx: 3 },
            { x: 23,  top: '7', bot: '8', idx: 4 },
          ].map(({ x, top, bot, idx }) => {
            if (idx === 4 && maxG < 7) return null;
            const isTopActive = (shifter === 'P' && top === 'P') || (shifter === 'D' && `${gear}` === top);
            const isBotActive = ((shifter === 'R' || shifter === 'REV') && bot === 'R') || (shifter === 'D' && `${gear}` === bot);

            return (
              <g key={x}>
                <line x1={x} y1="-16" x2={x} y2="16" stroke="#18181b" strokeWidth="5" strokeLinecap="round" />
                <line x1={x} y1="-16" x2={x} y2="16" stroke="#3f3f46" strokeWidth="2" strokeLinecap="round" />

                {/* ENLARGED Top Gear Label */}
                <text
                  x={x}
                  y="-20.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`font-display text-[8.5px] font-black transition-colors duration-150 ${
                    isTopActive ? 'fill-sky-400 drop-shadow-[0_0_6px_rgba(56,189,248,0.8)]' : 'fill-zinc-500'
                  }`}
                >
                  {top}
                </text>

                {/* ENLARGED Bottom Gear Label */}
                <text
                  x={x}
                  y="20.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`font-display text-[8.5px] font-black transition-colors duration-150 ${
                    isBotActive ? 'fill-sky-400 drop-shadow-[0_0_6px_rgba(56,189,248,0.8)]' : 'fill-zinc-500'
                  }`}
                >
                  {bot}
                </text>
              </g>
            );
          })}

          {/* ENLARGED Neutral Label */}
          <text
            x="-42"
            y="0"
            textAnchor="middle"
            dominantBaseline="central"
            className={`font-display text-[7.5px] font-black transition-colors duration-150 ${
              shifter === 'N' ? 'fill-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.8)]' : 'fill-zinc-500'
            }`}
          >
            N
          </text>

          {/* === FLOATING GLOWING SHIFT INDICATOR KNOB WITH ENLARGED GEAR BADGE === */}
          <g
            style={{
              transform: `translate(${currentX}px, ${currentY}px)`,
              transition: `transform ${transDur}ms cubic-bezier(0.25, 1, 0.5, 1)`,
            }}
          >
            {/* Outer Soft Ambient Glow */}
            <circle
              cx="0"
              cy="0"
              r="8"
              fill={shifter === 'REV' ? '#f59e0b' : '#38bdf8'}
              opacity={isLocking ? 0.9 : 0.45}
              className="transition-opacity duration-200"
            />

            {/* Glowing Core Dot */}
            <circle
              cx="0"
              cy="0"
              r="6"
              fill={shifter === 'REV' ? '#d97706' : '#0284c7'}
              stroke="#ffffff"
              strokeWidth="1"
            />

            {/* Inner Center Active Gear Text Overlay */}
            <text
              x="0"
              y="0.5"
              textAnchor="middle"
              dominantBaseline="central"
              className="font-display text-[6px] font-black fill-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
            >
              {currentGearLabel}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
