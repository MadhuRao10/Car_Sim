import React from 'react';

/**
 * Supercar-grade 3D Push-to-Start Engine Ignition Button.
 * Features knurled metallic bezel, dynamic LED halo ring, and tactile micro-interactions.
 */
export default function EngineStartButton({ engineStatus, onClick }) {
  const isRunning = engineStatus === 'running';
  const isStarting = engineStatus === 'starting';
  const isStopping = engineStatus === 'stopping';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isStarting || isStopping}
      title="Engine Ignition Switch (Press to Start/Stop)"
      className="group relative inline-flex items-center justify-center p-1 rounded-full transition-transform duration-200 active:scale-95 focus:outline-none select-none"
    >
      {/* ── 1. OUTER LED HALO GLOW AURA ── */}
      <span
        className={`absolute -inset-1 rounded-full blur-md transition-opacity duration-500 ${
          isRunning
            ? 'bg-rose-600/70 opacity-90 animate-pulse shadow-[0_0_30px_rgba(244,63,94,0.8)]'
            : isStarting
            ? 'bg-amber-500/80 opacity-100 animate-ping shadow-[0_0_35px_rgba(245,158,11,0.9)]'
            : 'bg-emerald-500/40 opacity-50 group-hover:opacity-100 group-hover:bg-emerald-400/60 shadow-[0_0_20px_rgba(52,211,153,0.5)]'
        }`}
      />

      {/* ── 2. KNURLED METALLIC OUTER BEZEL ── */}
      <span className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-gradient-to-b from-zinc-600 via-zinc-800 to-zinc-950 p-[2.5px] shadow-[0_10px_25px_rgba(0,0,0,0.9)] border border-zinc-700/80">
        
        {/* Knurled Grip Pattern Ring */}
        <span className="absolute inset-0.5 rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-zinc-800 via-zinc-900 to-black border border-zinc-800/90 overflow-hidden">
          {/* Subtle radial metallic dash ring */}
          <span className="absolute inset-0 rounded-full border border-dashed border-zinc-700/40 opacity-60" />
        </span>

        {/* ── 3. LED LIGHT ARC RING ── */}
        <svg
          className={`absolute inset-0 h-full w-full rounded-full transition-transform duration-700 ${
            isStarting ? 'animate-spin' : ''
          }`}
          viewBox="0 0 100 100"
        >
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeDasharray={isRunning ? '276' : isStarting ? '70 120' : '40 180'}
            className={`transition-all duration-500 ${
              isRunning
                ? 'text-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.9)]'
                : isStarting
                ? 'text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.9)]'
                : 'text-emerald-500/50 group-hover:text-emerald-400'
            }`}
          />
        </svg>

        {/* ── 4. TACTILE CENTER PUSH CAP ── */}
        <span
          className={`relative z-10 flex h-11 w-11 sm:h-13 sm:w-13 flex-col items-center justify-center rounded-full border transition-all duration-300 ${
            isRunning
              ? 'border-rose-400/80 bg-gradient-to-br from-rose-600 via-red-700 to-rose-950 text-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),0_0_15px_rgba(225,29,72,0.8)]'
              : isStarting
              ? 'border-amber-400/90 bg-gradient-to-br from-amber-500 via-orange-600 to-amber-950 text-amber-100 shadow-[inset_0_2px_4px_rgba(255,255,255,0.5),0_0_20px_rgba(245,158,11,0.9)]'
              : 'border-zinc-700/80 bg-gradient-to-br from-zinc-800 via-zinc-900 to-zinc-950 text-zinc-300 group-hover:border-emerald-400/80 group-hover:text-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.15)]'
          }`}
        >
          {/* Glass Specular Reflection Highlight */}
          <span className="absolute top-1 left-2.5 h-2 w-5 rounded-full bg-white/20 blur-[1px] transform -rotate-12" />

          {/* Ignition Power Symbol Icon */}
          <svg
            className={`h-4 w-4 transition-all duration-300 ${
              isRunning
                ? 'text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.9)] animate-pulse'
                : isStarting
                ? 'text-amber-200 animate-spin'
                : 'text-emerald-400 group-hover:text-emerald-300 group-hover:scale-110'
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>

          {/* Curved Supercar Engraved Micro Text */}
          <span className="font-display text-[7px] font-black uppercase tracking-tighter leading-none mt-0.5">
            {isRunning ? 'STOP' : isStarting ? 'IGNITE' : 'START'}
          </span>
          <span className="font-display text-[5px] font-bold tracking-widest text-zinc-400 leading-none scale-90">
            ENGINE
          </span>
        </span>
      </span>
    </button>
  );
}
