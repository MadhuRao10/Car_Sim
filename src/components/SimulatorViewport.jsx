import { useEffect, useMemo, useRef, useState } from 'react';
import RpmGaugeMinimal from './RpmGaugeMinimal';
import TuningControls from './TuningControls';
import EngineStartButton from './EngineStartButton';
import SimulatorEntryAnimation from './SimulatorEntryAnimation';
import LiveGearShifter from './LiveGearShifter';

export default function SimulatorViewport({
  car,
  engineStatus,
  onStartStopEngine,
  isFullscreen,
  onToggleFullscreen,
  onBackToGarage,
  rpm,
  speed,
  gear,
  shifter,
  onShifterChange,
  transmissionMode,
  onTransmissionModeChange,
  onShiftUp,
  onShiftDown,
  throttle,
  brake,
  isGasPressed,
  isBrakePressed,
  onGasDown,
  onGasUp,
  onBrakeDown,
  onBrakeUp,
  driveMode,
  onDriveModeChange,
  exhaustValves,
  onExhaustValvesChange,
  shiftSpeed,
  onShiftSpeedChange,
  isLaunchControl,
  tuning,
  onTuningChange,
  showTuning,
  onToggleTuning,
  customImages,
  loadError,
}) {
  const [slideState, setSlideState] = useState('sliding');

  useEffect(() => {
    setSlideState('sliding');
    const timer = setTimeout(() => {
      setSlideState('ready');
    }, 450);
    return () => clearTimeout(timer);
  }, [car.id]);

  const activeImage = customImages[car.id] || car.imagePath;

  const isRedline = rpm >= car.redlineRpm;
  const isHighRpm = rpm >= car.redlineRpm * 0.78;

  // Compute camera shake offset under heavy RPM vibration
  const shakeX = useMemo(() => {
    if (engineStatus !== 'running' || !isHighRpm) return 0;
    const intensity = isRedline ? 3.8 : 1.4;
    return (Math.random() - 0.5) * intensity;
  }, [engineStatus, isHighRpm, isRedline, rpm]);

  const shakeY = useMemo(() => {
    if (engineStatus !== 'running' || !isHighRpm) return 0;
    const intensity = isRedline ? 3.8 : 1.4;
    return (Math.random() - 0.5) * intensity;
  }, [engineStatus, isHighRpm, isRedline, rpm]);

  // Acoustic pulse ring expansion rate based on engine RPM
  const pulseSpeedSeconds = useMemo(() => {
    if (engineStatus !== 'running') return 0;
    const rpmRatio = Math.max(0.1, rpm / car.maxRpm);
    return Math.max(0.4, 2.5 / (rpmRatio * 4 + 0.5));
  }, [engineStatus, rpm, car.maxRpm]);

  // Wheel spin rotation animation speed
  const wheelSpinSeconds = useMemo(() => {
    if (Math.abs(speed) < 0.5) return 0;
    return Math.max(0.06, 1.2 / (Math.abs(speed) / 15 + 1));
  }, [speed]);

  // Horizontal under-car stream speed synced to RPM & speed
  const horizonStreamSeconds = useMemo(() => {
    if (engineStatus !== 'running') return 0;
    const revFactor = (rpm / 1500) + (Math.abs(speed) / 25) + (throttle * 2.0);
    return Math.max(0.08, 2.2 / (revFactor + 0.5));
  }, [engineStatus, rpm, speed, throttle]);

  const [revFlames, setRevFlames] = useState(false);
  const prevThrottleForFlamesRef = useRef(throttle);

  useEffect(() => {
    if (engineStatus === 'running' && prevThrottleForFlamesRef.current > 0.35 && throttle < 0.1 && rpm > car.maxRpm * 0.4) {
      setRevFlames(true);
      const timer = setTimeout(() => setRevFlames(false), 750);
      return () => clearTimeout(timer);
    }
    prevThrottleForFlamesRef.current = throttle;
  }, [throttle, engineStatus, rpm, car.maxRpm]);

  // Show visual exhaust backfire flames when throttle is heavy, at high RPM, or on rev lift-off!
  const showExhaustFlames = (engineStatus === 'running') && (
    (throttle > 0.45 && isHighRpm) || isRedline || revFlames
  );

  return (
    <div 
      className="relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-gradient-to-b from-zinc-950 via-zinc-900 to-black p-3.5 sm:p-5 shadow-2xl font-sans select-none w-full max-w-full transition-transform duration-75"
      style={{
        transform: `translate(${shakeX}px, ${shakeY}px)`,
      }}
    >
      {/* Supercar Telemetry Entrance Shutter & Flying Car Drive-In Animation */}
      <SimulatorEntryAnimation key={car.id} car={car} customImages={customImages} />


      {/* ── HIGH-END PREMIUM ANIMATION KEYFRAMES ── */}
      <style>{`
        @keyframes rotateSlow {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes rotateReverse {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(-360deg); }
        }
        @keyframes hexPulse {
          0% { transform: scale(0.85) rotate(0deg); opacity: 0.6; }
          50% { transform: scale(1.08) rotate(180deg); opacity: 0.9; }
          100% { transform: scale(0.85) rotate(360deg); opacity: 0.6; }
        }
        @keyframes energyRing {
          0% { transform: scale(0.5); opacity: 0.8; }
          70% { opacity: 0.3; }
          100% { transform: scale(2.2); opacity: 0; }
        }
        @keyframes particle {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-60px) scale(0); opacity: 0; }
        }
        @keyframes scanFloor {
          0% { transform: perspective(400px) rotateX(72deg) translateY(-100%); }
          100% { transform: perspective(400px) rotateX(72deg) translateY(100%); }
        }
        @keyframes lightBeam {
          0% { opacity: 0; transform: scaleX(0.3); }
          30% { opacity: 1; }
          70% { opacity: 0.6; }
          100% { opacity: 0; transform: scaleX(1.2); }
        }
        @keyframes speedStreak {
          0% { transform: translateX(100%); opacity: 0; }
          50% { opacity: 0.8; }
          100% { transform: translateX(-100%); opacity: 0; }
        }
        @keyframes horizonStreamLeft {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes horizonStreamRight {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
        @keyframes wheelSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes exhaustSmoke {
          0% { transform: scale(0.6) translateY(0); opacity: 0.7; }
          100% { transform: scale(1.8) translateY(-25px); opacity: 0; }
        }
        @keyframes floatGlow {
          0%, 100% { transform: translateY(0px) scale(1); opacity: 0.7; }
          50% { transform: translateY(-12px) scale(1.06); opacity: 1; }
        }
        @keyframes coronaPulse {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.12); opacity: 0.85; }
        }
      `}</style>

      {/* ── BACKGROUND LAYER 0: PREMIUM ANIMATED STAGE ── */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden">

        {/* === LAYER 1: PERSPECTIVE GRID FLOOR === */}
        <div className="absolute bottom-0 inset-x-0 h-40 overflow-hidden pointer-events-none opacity-30">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(${isRedline ? 'rgba(244,63,94,0.6)' : (car.color || 'rgba(56,189,248,0.6)')} 1px, transparent 1px), linear-gradient(90deg, ${isRedline ? 'rgba(244,63,94,0.6)' : (car.color || 'rgba(56,189,248,0.6)')} 1px, transparent 1px)`,
              backgroundSize: '32px 32px',
              transform: 'perspective(280px) rotateX(65deg)',
              transformOrigin: 'bottom center',
            }}
          />
        </div>

        {/* === LAYER 2: ROTATING GEOMETRIC HALO RINGS (Diamond / Hexagon Cuts) === */}
        {engineStatus === 'running' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {/* Outer slow-rotating diamond ring */}
            <div
              className="absolute h-80 w-80 border pointer-events-none"
              style={{
                borderColor: isRedline ? 'rgba(244,63,94,0.5)' : `${car.color || 'rgba(56,189,248,0.5)'}80`,
                borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%',
                animation: `rotateSlow ${isRedline ? 3 : 7}s linear infinite`,
                boxShadow: isRedline
                  ? '0 0 22px rgba(244,63,94,0.35), inset 0 0 22px rgba(244,63,94,0.12)'
                  : `0 0 18px ${car.color || 'rgba(56,189,248,0.3)'}50`,
              }}
            />
            {/* Middle counter-rotating square ring */}
            <div
              className="absolute h-56 w-56 border pointer-events-none"
              style={{
                borderColor: isRedline ? 'rgba(251,191,36,0.5)' : 'rgba(56,189,248,0.4)',
                borderRadius: '6px',
                animation: `rotateReverse ${isRedline ? 2.5 : 5.5}s linear infinite`,
                boxShadow: isRedline
                  ? '0 0 16px rgba(251,191,36,0.3)'
                  : '0 0 12px rgba(56,189,248,0.2)',
              }}
            />
            {/* Inner fast-rotating thin ring */}
            <div
              className="absolute h-36 w-36 border pointer-events-none"
              style={{
                borderColor: isRedline ? 'rgba(244,63,94,0.8)' : `${car.color || '#38bdf8'}90`,
                borderRadius: '50%',
                borderStyle: 'dashed',
                animation: `rotateSlow ${isRedline ? 1.2 : 3}s linear infinite`,
                boxShadow: isRedline
                  ? '0 0 28px rgba(244,63,94,0.6)'
                  : `0 0 20px ${car.color || '#38bdf8'}60`,
              }}
            />
          </div>
        )}

        {/* === LAYER 3: EXPANDING ENERGY RINGS (Pulse outward on revs) === */}
        {engineStatus === 'running' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              className="absolute rounded-full border"
              style={{
                width: '160px', height: '160px',
                borderColor: isRedline ? 'rgba(244,63,94,0.7)' : `${car.color || '#38bdf8'}90`,
                animation: `energyRing ${pulseSpeedSeconds * 0.8}s ease-out infinite`,
              }}
            />
            <div
              className="absolute rounded-full border"
              style={{
                width: '160px', height: '160px',
                borderColor: isRedline ? 'rgba(251,191,36,0.5)' : 'rgba(56,189,248,0.5)',
                animation: `energyRing ${pulseSpeedSeconds * 0.8}s ease-out infinite ${pulseSpeedSeconds * 0.27}s`,
              }}
            />
            <div
              className="absolute rounded-full border"
              style={{
                width: '160px', height: '160px',
                borderColor: isRedline ? 'rgba(244,63,94,0.4)' : 'rgba(56,189,248,0.3)',
                animation: `energyRing ${pulseSpeedSeconds * 0.8}s ease-out infinite ${pulseSpeedSeconds * 0.54}s`,
              }}
            />
          </div>
        )}

        {/* === LAYER 4: AMBIENT RADIAL ENERGY CORONA === */}
        <div
          className="absolute w-96 h-96 rounded-full pointer-events-none transition-all duration-500"
          style={{
            background: isRedline
              ? 'radial-gradient(circle, rgba(244,63,94,0.35) 0%, rgba(251,191,36,0.15) 45%, transparent 72%)'
              : `radial-gradient(circle, ${car.color || '#38bdf8'}40 0%, ${car.color || '#38bdf8'}15 45%, transparent 72%)`,
            animation: engineStatus === 'running' ? `coronaPulse ${pulseSpeedSeconds * 1.2}s ease-in-out infinite` : 'none',
          }}
        />

        {/* === LAYER 5: SPEED LIGHT BEAMS (appear at speed) === */}
        {speed > 20 && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[12, 28, 48, 62, 78].map((pct, i) => (
              <div
                key={i}
                className="absolute inset-x-0 h-px"
                style={{
                  top: `${pct}%`,
                  background: `linear-gradient(to right, transparent, ${isRedline ? 'rgba(244,63,94,0.9)' : (car.color || 'rgba(56,189,248,0.9)')}, transparent)`,
                  animation: `lightBeam ${Math.max(0.12, 0.7 / (speed / 30))}s ease-in-out infinite ${i * 0.08}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* === LAYER 6: FLOATING ENERGY PARTICLES (at high throttle / redline) === */}
        {isHighRpm && engineStatus === 'running' && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[15, 30, 45, 55, 68, 80, 25, 72].map((left, i) => (
              <div
                key={i}
                className="absolute bottom-1/3 w-1 h-1 rounded-full"
                style={{
                  left: `${left}%`,
                  backgroundColor: i % 2 === 0
                    ? (isRedline ? '#f43f5e' : (car.color || '#38bdf8'))
                    : '#fbbf24',
                  animation: `particle ${0.6 + i * 0.18}s ease-out infinite ${i * 0.12}s`,
                  boxShadow: `0 0 6px 2px ${i % 2 === 0 ? (isRedline ? '#f43f5e' : (car.color || '#38bdf8')) : '#fbbf24'}`,
                }}
              />
            ))}
          </div>
        )}

        {/* Ambient Color Glow behind background car */}
        <div
          className={`absolute h-80 w-[600px] rounded-full blur-3xl transition-all duration-300 pointer-events-none ${
            isRedline ? 'bg-rose-600/40 opacity-70 animate-pulse' : 'opacity-25'
          }`}
          style={{ backgroundColor: isRedline ? '#ef4444' : (car.color || '#38bdf8') }}
        />

        {/* Full-Cover Car Silhouette Backdrop */}
        <div
          className="absolute inset-0 flex items-center justify-center w-full h-full p-4 origin-center pointer-events-none z-0"
          style={{
            transform: `scale(${1.0 + throttle * 0.22})`,
            opacity: 0.22 + (throttle * 0.18),
          }}
        >
          {/* Wheel Spin Arcs at speed */}
          {speed > 1 && (
            <>
              <div
                className="absolute bottom-16 left-[28%] h-16 w-16 rounded-full border-2 border-dashed border-sky-400/50 opacity-70 pointer-events-none"
                style={{ animation: `wheelSpin ${wheelSpinSeconds}s linear infinite` }}
              />
              <div
                className="absolute bottom-16 right-[28%] h-16 w-16 rounded-full border-2 border-dashed border-sky-400/50 opacity-70 pointer-events-none"
                style={{ animation: `wheelSpin ${wheelSpinSeconds}s linear infinite` }}
              />
            </>
          )}
        </div>
      </div>

      {/* Car Image Stage */}
      <div className="relative z-10 flex items-center justify-center w-full min-h-[320px] sm:min-h-[400px] mx-auto my-auto text-center self-center">
        {/* Studio Dark Vignette */}
        <div className="absolute inset-0 rounded-2xl bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.05)_0%,rgba(0,0,0,0.60)_65%,rgba(0,0,0,0.92)_100%)] pointer-events-none z-10" />

        {/* Glowing Brake Caliper Aura */}
        {brake > 0.25 && (
          <div className="absolute inset-0 rounded-full bg-rose-600/50 blur-3xl animate-pulse" />
        )}

        {/* Exhaust Heat Smoke & Backfire Flames */}
        {engineStatus === 'running' && (
          <div className="absolute right-8 sm:right-24 bottom-14 flex items-center gap-1 z-20 pointer-events-none">
            <div
              className="h-6 w-6 rounded-full bg-zinc-400/40 blur-sm"
              style={{ animation: 'exhaustSmoke 1.2s ease-out infinite' }}
            />
            {showExhaustFlames && (
              <div className="flex items-center gap-1 animate-pulse">
                <div className="h-10 w-24 sm:w-36 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-600 blur-md opacity-90 animate-bounce" />
                <span className="font-display text-[10px] font-black uppercase text-amber-300 tracking-widest drop-shadow-[0_0_10px_rgba(251,191,36,0.9)] animate-ping">
                  🔥 POP!
                </span>
              </div>
            )}
          </div>
        )}

        {/* Car image with float + zoom on revs */}
        <img
          src={activeImage}
          alt={car.model}
          className={`max-h-[440px] sm:max-h-[500px] w-auto max-w-full object-contain mx-auto my-auto block filter brightness-[0.78] contrast-[1.25] opacity-82 drop-shadow-[0_30px_60px_rgba(0,0,0,0.98)] transition-all duration-150 ease-out origin-center transform ${
            slideState === 'sliding'
              ? '-translate-x-32 opacity-0 scale-95 blur-[2px]'
              : 'translate-x-0 blur-0'
          }`}
          style={{
            transform: slideState === 'ready'
              ? `scale(${1.0 + (throttle * 0.22) + (rpm / car.maxRpm) * 0.08}) translate(${shakeX}px, ${shakeY}px)`
              : undefined,
            animation: engineStatus === 'running' && !isHighRpm ? 'floatGlow 3.5s ease-in-out infinite' : undefined,
          }}
        />

        {/* Floating Live Manual Gear Shifter HUD in Empty Stage Space */}
        <div className="absolute left-3 bottom-3 z-20 pointer-events-auto hidden md:block w-48 shadow-2xl transition-all duration-300 opacity-90 hover:opacity-100">
          <LiveGearShifter
            shifter={shifter}
            gear={gear}
            transmissionMode={transmissionMode}
            engineStatus={engineStatus}
            onShifterChange={onShifterChange}
            isF1={car?.id?.includes('f1')}
          />
        </div>
      </div>

      {/* ── FOREGROUND LAYER 10: UNIFIED COCKPIT INSTRUMENT OVERLAY ── */}
      <div className={`relative z-10 flex flex-col gap-3.5 transition-all duration-500 ease-out ${
        slideState === 'ready'
          ? 'translate-y-0 opacity-100 scale-100'
          : 'translate-y-6 opacity-0 scale-[0.98]'
      }`}>
        
        {/* 1. Top Infotainment & Push-to-Start Bar */}
        <div className="flex flex-wrap items-center justify-between border-b border-zinc-800/80 pb-2.5 px-1 gap-2">
          <div className="flex items-center gap-2">
            <span 
              className="h-3 w-3 rounded-full animate-pulse shadow-[0_0_10px_rgba(56,189,248,0.8)] shrink-0"
              style={{ backgroundColor: car.color || '#38bdf8' }}
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-[11px] font-bold uppercase tracking-widest text-sky-400">
                  {car.brand}
                </span>
                <span className="text-zinc-600">•</span>
                <span className="font-display text-[10px] text-zinc-400 font-semibold">
                  {car.bodyType.toUpperCase()}
                </span>
              </div>
              <h2 className="font-display text-base sm:text-xl font-black uppercase tracking-wider text-white">
                {car.model}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Back to Garage Button */}
            {onBackToGarage && (
              <button
                type="button"
                onClick={onBackToGarage}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:border-zinc-700 hover:text-white transition"
              >
                <span>◀ GARAGE</span>
              </button>
            )}

            {/* Fullscreen Video-Player Style Toggle */}
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen Mode (F)' : 'Enter Fullscreen Mode (F)'}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider transition ${
                isFullscreen
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300 shadow-md shadow-emerald-500/20'
                  : 'border-zinc-800 bg-zinc-950/80 text-zinc-400 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <svg className="h-3.5 w-3.5 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isFullscreen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9L4 4m0 0v5m0-5h5m6 0h5m0 0v5m0-5l-5 5M9 15l-5 5m0 0v-5m0 5h5m6 0h5m0 0v-5m0 5l-5-5" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                )}
              </svg>
              <span>{isFullscreen ? 'EXIT FULL' : 'FULLSCREEN'}</span>
            </button>

            {/* DSP Equalizer Toggle */}
            <button
              type="button"
              onClick={onToggleTuning}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider transition ${
                showTuning
                  ? 'border-sky-500 bg-sky-500/20 text-sky-300 shadow-md shadow-sky-500/20'
                  : 'border-zinc-800 bg-zinc-950/80 text-zinc-400 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <svg className="h-3.5 w-3.5 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              <span>DSP EQ</span>
            </button>

            {/* Supercar 3D Push-to-Start Engine Switch */}
            <EngineStartButton engineStatus={engineStatus} onClick={onStartStopEngine} />
          </div>
        </div>

        {/* Error Alert */}
        {loadError && (
          <div className="rounded-xl border border-rose-900/80 bg-rose-950/90 p-3 text-xs font-bold text-rose-300">
            ⚠️ {loadError}
          </div>
        )}

        {/* DSP Equalizer Drawer / Rack */}
        {showTuning && (
          <div className="glass-panel rounded-2xl border border-sky-900/60 bg-zinc-950/95 p-4 shadow-2xl z-30">
            <TuningControls values={tuning} onChange={onTuningChange} />
          </div>
        )}

        {/* 2. Unified Top Telemetry HUD Bar: Fixed Grid Slots so Brake & Throttle NEVER shift position */}
        <div className="grid grid-cols-2 sm:grid-cols-5 items-center justify-between gap-3.5 rounded-xl border border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md px-4 py-2.5 shadow-xl">
          {/* Slot 1: SPEED */}
          <div className="flex items-center gap-3">
            <div>
              <span className="font-display text-[8px] font-bold uppercase tracking-widest text-zinc-500">SPEED</span>
              <div className="font-display text-xl sm:text-2xl font-black text-white leading-none min-w-[85px]">
                {Math.round(Math.abs(speed))} <span className="text-[9px] font-normal text-zinc-500">KM/H</span>
              </div>
            </div>
          </div>

          {/* Slot 2: GEAR */}
          <div className="flex items-center gap-3">
            <div className="h-6 w-px bg-zinc-800 hidden sm:block shrink-0" />
            <div>
              <span className="font-display text-[8px] font-bold uppercase tracking-widest text-zinc-500">GEAR</span>
              <div className="font-display text-xl sm:text-2xl font-black text-sky-400 leading-none min-w-[45px]">
                {shifter === 'D' ? `D${gear}` : shifter}
              </div>
            </div>
          </div>

          {/* Slot 3: RPM */}
          <div className="flex items-center gap-3">
            <div className="h-6 w-px bg-zinc-800 hidden sm:block shrink-0" />
            <div>
              <span className="font-display text-[8px] font-bold uppercase tracking-widest text-zinc-500">RPM</span>
              <div className={`font-display text-xl sm:text-2xl font-black leading-none min-w-[90px] ${isRedline ? 'text-rose-500 animate-pulse' : 'text-emerald-400'}`}>
                {Math.round(rpm).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Slot 4: BRAKE (FIXED POSITION - NEVER SHIFTS) */}
          <div className="flex items-center gap-3">
            <div className="h-6 w-px bg-zinc-800 hidden sm:block shrink-0" />
            <div className="w-full">
              <div className="flex justify-between items-center font-display text-[8px] font-bold uppercase tracking-widest">
                <span className="text-rose-400 font-black">BRAKE</span>
                <span className="text-zinc-300 font-mono text-[9px]">{Math.round(brake * 100)}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-900 border border-zinc-800">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 to-red-500 transition-all duration-75"
                  style={{ width: `${brake * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Slot 5: THROTTLE (FIXED POSITION - NEVER SHIFTS) */}
          <div className="flex items-center gap-3">
            <div className="h-6 w-px bg-zinc-800 hidden sm:block shrink-0" />
            <div className="w-full">
              <div className="flex justify-between items-center font-display text-[8px] font-bold uppercase tracking-widest">
                <span className="text-emerald-400 font-black">THROTTLE</span>
                <span className="text-zinc-300 font-mono text-[9px]">{Math.round(throttle * 100)}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-900 border border-zinc-800">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-75"
                  style={{ width: `${throttle * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Unified Non-Overlapping Control Cards Console Grid */}
        <div className="grid grid-cols-12 gap-3">
          {/* CARD 1: Tachometer Gauge */}
          <div className="glass-panel flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md p-3 col-span-12 sm:col-span-6 lg:col-span-3 overflow-hidden shadow-xl">
            <span className="font-display text-[10px] font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800/80 pb-1 shrink-0">
              TACHOMETER
            </span>
            <div className="flex flex-col items-center justify-center my-1 overflow-hidden">
              <RpmGaugeMinimal
                rpm={rpm}
                maxRpm={car.maxRpm}
                redlineRpm={car.redlineRpm}
                gear={shifter === 'D' ? `D${gear}` : shifter}
                speed={speed}
                engineStatus={engineStatus}
              />
            </div>
          </div>

          {/* CARD 2: PRND Gearbox & Shifter */}
          <div className="glass-panel flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md p-3 col-span-12 sm:col-span-6 lg:col-span-3 overflow-hidden shadow-xl">
            <div>
              <div className="flex items-center justify-between mb-2 pb-1 border-b border-zinc-800/80 gap-1 overflow-hidden">
                <span className="font-display text-[10px] font-bold uppercase tracking-wider text-zinc-400 shrink-0">
                  GEARBOX
                </span>
                <div className="flex gap-0.5 rounded-lg bg-zinc-900 p-0.5 border border-zinc-800 shrink-0">
                  <button
                    type="button"
                    onClick={() => onTransmissionModeChange('auto')}
                    className={`rounded px-1.5 py-0.5 font-display text-[8px] font-bold uppercase transition ${
                      transmissionMode === 'auto' ? 'bg-sky-500 text-zinc-950 font-black' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    AUTO
                  </button>
                  <button
                    type="button"
                    onClick={() => onTransmissionModeChange('manual')}
                    className={`rounded px-1.5 py-0.5 font-display text-[8px] font-bold uppercase transition ${
                      transmissionMode === 'manual' ? 'bg-sky-500 text-zinc-950 font-black' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    MANU
                  </button>
                </div>
              </div>

              {/* 2-by-2 Paired Gear Buttons + REV in Last Position */}
              <div className="flex flex-col gap-1.5 mt-2">
                {/* Pair 1: P (Park) & R (Reverse) */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onShifterChange('P')}
                    disabled={engineStatus !== 'running'}
                    className={`rounded-lg border py-1.5 font-display text-xs font-black transition ${
                      shifter === 'P'
                        ? 'border-sky-500 bg-sky-500/20 text-sky-300 shadow-md shadow-sky-500/20'
                        : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-white'
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    P (PARK)
                  </button>
                  <button
                    type="button"
                    onClick={() => onShifterChange('R')}
                    disabled={engineStatus !== 'running'}
                    className={`rounded-lg border py-1.5 font-display text-xs font-black transition ${
                      shifter === 'R'
                        ? 'border-sky-500 bg-sky-500/20 text-sky-300 shadow-md shadow-sky-500/20'
                        : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-white'
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    R (REVERSE)
                  </button>
                </div>

                {/* Pair 2: N (Neutral) & D (Drive) */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onShifterChange('N')}
                    disabled={engineStatus !== 'running'}
                    className={`rounded-lg border py-1.5 font-display text-xs font-black transition ${
                      shifter === 'N'
                        ? 'border-sky-500 bg-sky-500/20 text-sky-300 shadow-md shadow-sky-500/20'
                        : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-white'
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    N (NEUTRAL)
                  </button>
                  <button
                    type="button"
                    onClick={() => onShifterChange('D')}
                    disabled={engineStatus !== 'running'}
                    className={`rounded-lg border py-1.5 font-display text-xs font-black transition ${
                      shifter === 'D'
                        ? 'border-sky-500 bg-sky-500/20 text-sky-300 shadow-md shadow-sky-500/20'
                        : 'border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-white'
                    } disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    D (DRIVE)
                  </button>
                </div>

                {/* Last Row: REV MODE (MAX SOUND) */}
                <button
                  type="button"
                  onClick={() => onShifterChange('REV')}
                  disabled={engineStatus !== 'running'}
                  className={`w-full rounded-lg border py-2 font-display text-xs font-black uppercase tracking-wider transition ${
                    shifter === 'REV'
                      ? 'border-amber-500 bg-gradient-to-r from-amber-500/40 via-orange-600/40 to-amber-500/40 text-amber-300 shadow-md shadow-amber-500/30 animate-pulse'
                      : 'border-amber-900/60 bg-amber-950/40 text-amber-400 hover:border-amber-500 hover:text-amber-300'
                  } disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5`}
                >
                  <span>🔥 REV MODE (MAX SOUND)</span>
                </button>
              </div>

              {/* Live Animated Manual Gear Shifter Plate */}
              <div className="mt-2">
                <LiveGearShifter
                  shifter={shifter}
                  gear={gear}
                  transmissionMode={transmissionMode}
                  engineStatus={engineStatus}
                  onShifterChange={onShifterChange}
                  isF1={car?.id?.includes('f1')}
                />
              </div>

              {/* REV Mode Hold for Max Rev Button */}
              {shifter === 'REV' && engineStatus === 'running' && (
                <div className="mt-2 flex flex-col gap-1">
                  <button
                    type="button"
                    onPointerDown={onGasDown}
                    onPointerUp={onGasUp}
                    onPointerLeave={onGasUp}
                    onTouchStart={(e) => { e.preventDefault(); onGasDown(); }}
                    onTouchEnd={(e) => { e.preventDefault(); onGasUp(); }}
                    className="w-full rounded-lg border border-amber-500/60 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 py-1.5 font-display text-[9px] font-black uppercase tracking-wider text-zinc-950 hover:from-amber-400 hover:to-orange-400 active:scale-95 shadow-lg shadow-amber-500/25 transition flex items-center justify-center gap-1"
                  >
                    <span>🔥 HOLD FOR MAX REV</span>
                  </button>
                </div>
              )}

              {/* Manual Shift Paddles */}
              {transmissionMode === 'manual' && shifter === 'D' && (
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onShiftDown}
                    className="rounded-lg border border-zinc-800 bg-zinc-900/80 py-1 font-display text-[9px] font-bold text-zinc-300 hover:bg-zinc-800 active:scale-95"
                  >
                    ◀ DOWN (Q)
                  </button>
                  <button
                    type="button"
                    onClick={onShiftUp}
                    className="rounded-lg border border-zinc-800 bg-zinc-900/80 py-1 font-display text-[9px] font-bold text-zinc-300 hover:bg-zinc-800 active:scale-95"
                  >
                    UP (E) ▶
                  </button>
                </div>
              )}
            </div>

            <div className="border-t border-zinc-800/80 pt-1.5 text-center mt-1">
              <span className="font-display text-[8px] text-zinc-500">
                SHORTCUTS: [P] [R] • [N] [D] • [REV: V] • [FULL: F]
              </span>
            </div>
          </div>

          {/* CARD 3: Performance Dynamics Rack */}
          <div className="glass-panel flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md p-3 col-span-12 sm:col-span-6 lg:col-span-3 gap-2 overflow-hidden shadow-xl">
            <span className="font-display text-[10px] font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800/80 pb-1 shrink-0">
              PERFORMANCE
            </span>

            <div className="space-y-2">
              <div>
                <span className="font-display text-[8px] font-bold uppercase text-zinc-500">Drive Mode</span>
                <div className="mt-0.5 flex gap-1 rounded-lg bg-zinc-900 p-0.5 border border-zinc-800">
                  {[
                    { id: 'comfort', label: 'COMF' },
                    { id: 'sport', label: 'SPORT' },
                    { id: 'track', label: 'TRACK' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onDriveModeChange(m.id)}
                      className={`flex-1 rounded py-1 font-display text-[8px] font-bold uppercase transition ${
                        driveMode === m.id ? 'bg-sky-500 text-zinc-950 font-black shadow-sm' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="font-display text-[8px] font-bold uppercase text-zinc-500">Exhaust Valves</span>
                <div className="mt-0.5 flex gap-1 rounded-lg bg-zinc-900 p-0.5 border border-zinc-800">
                  {[
                    { id: 'quiet', label: 'QUIET' },
                    { id: 'sport', label: 'SPORT' },
                    { id: 'track', label: 'POPS' },
                  ].map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onExhaustValvesChange(v.id)}
                      className={`flex-1 rounded py-1 font-display text-[8px] font-bold uppercase transition ${
                        exhaustValves === v.id ? 'bg-rose-500 text-white font-black shadow-sm' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-0.5">
                  <span className="font-display text-[8px] font-bold uppercase text-zinc-500">Shift Timing</span>
                  <span className="font-display text-[8px] text-sky-400 font-bold">
                    {shiftSpeed === 'instant' ? '0.10s' : shiftSpeed === 'slow' ? '0.95s' : shiftSpeed === 'normal' ? '0.60s' : '0.25s'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-0.5 rounded-lg bg-zinc-900 p-0.5 border border-zinc-800">
                  {[
                    { id: 'slow', label: '0.95s' },
                    { id: 'normal', label: '0.6s' },
                    { id: 'fast', label: '0.25s' },
                    { id: 'instant', label: '0.1s' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onShiftSpeedChange(s.id)}
                      className={`rounded py-1 font-display text-[8px] font-bold uppercase transition ${
                        shiftSpeed === s.id ? 'bg-amber-400 text-zinc-950 font-black shadow-sm' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-zinc-800/80 pt-1 text-center mt-1">
              <span className="font-display text-[8px] text-zinc-500">
                SHORTCUTS: [Space] Gas • [B] Brake
              </span>
            </div>
          </div>

          {/* CARD 4: Driver Touch Pedals */}
          <div className="glass-panel flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md p-3 col-span-12 sm:col-span-6 lg:col-span-3 overflow-hidden shadow-xl">
            <span className="font-display text-[10px] font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800/80 pb-1 shrink-0">
              PEDALS
            </span>

            <div className="grid grid-cols-2 gap-2 flex-1 items-stretch mt-2 min-h-[120px]">
              {/* Brake Pedal */}
              <button
                type="button"
                onMouseDown={onBrakeDown}
                onMouseUp={onBrakeUp}
                onMouseLeave={onBrakeUp}
                onTouchStart={(e) => { e.preventDefault(); onBrakeDown(); }}
                onTouchEnd={(e) => { e.preventDefault(); onBrakeUp(); }}
                className={`flex flex-col items-center justify-center rounded-xl border-2 py-4 transition duration-100 select-none active:scale-95 ${
                  isBrakePressed
                    ? 'border-rose-500 bg-gradient-to-b from-rose-950 to-red-900 text-rose-200 shadow-md shadow-rose-950/50'
                    : 'border-zinc-800 bg-gradient-to-b from-zinc-900 to-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-white'
                }`}
              >
                <span className="font-display text-xs sm:text-sm font-black uppercase tracking-wider text-rose-400">BRAKE</span>
                <span className="font-display text-[8px] text-zinc-500 mt-0.5">[B] Key</span>
              </button>

              {/* Gas Pedal */}
              <button
                type="button"
                onMouseDown={onGasDown}
                onMouseUp={onGasUp}
                onMouseLeave={onGasUp}
                onTouchStart={(e) => { e.preventDefault(); onGasDown(); }}
                onTouchEnd={(e) => { e.preventDefault(); onGasUp(); }}
                className={`flex flex-col items-center justify-center rounded-xl border-2 py-4 transition duration-100 select-none active:scale-95 ${
                  isGasPressed
                    ? 'border-emerald-500 bg-gradient-to-b from-emerald-950 to-teal-900 text-emerald-200 shadow-md shadow-emerald-950/50'
                    : 'border-zinc-800 bg-gradient-to-b from-zinc-900 to-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-white'
                }`}
              >
                <span className="font-display text-xs sm:text-sm font-black uppercase tracking-wider text-emerald-400">GAS</span>
                <span className="font-display text-[8px] text-zinc-500 mt-0.5">[Space]</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
