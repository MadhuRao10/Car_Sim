import React, { useEffect, useState } from 'react';

/**
 * Clean & Minimal Entry Scan Line (Zero Clutter).
 */
export default function SimulatorEntryAnimation({ car, onComplete }) {
  const [active, setActive] = useState(true);

  useEffect(() => {
    setActive(true);
    const timer = setTimeout(() => {
      setActive(false);
      onComplete?.();
    }, 600);
    return () => clearTimeout(timer);
  }, [car.id, onComplete]);

  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden select-none">
      {/* Sleek Cyan Top Sweep Line */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_20px_rgba(56,189,248,0.9)] animate-pulse" />
    </div>
  );
}
