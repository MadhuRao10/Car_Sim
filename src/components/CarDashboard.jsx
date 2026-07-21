import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import cars, { brands, getModelsByBrand } from '../data/carData';
import { getEngineProfile } from '../data/engineProfiles';
import { AudioEngine } from '../engine/AudioEngine';
import VehicleGarageSection from './VehicleGarageSection';
import SimulatorViewport from './SimulatorViewport';

export default function CarDashboard() {
  const [activeTab, setActiveTab] = useState('garage'); // 'garage' | 'simulator'
  const [selectedBrand, setSelectedBrand] = useState(brands[0]);
  const [selectedCarId, setSelectedCarId] = useState(cars[0].id);
  const [rpm, setRpm] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [gear, setGear] = useState(1);
  const [shifter, setShifter] = useState('P');
  const [transmissionMode, setTransmissionMode] = useState('auto');
  const [engineStatus, setEngineStatus] = useState('off');
  const [isGasPressed, setIsGasPressed] = useState(false);
  const [throttle, setThrottle] = useState(0);
  const [isBrakePressed, setIsBrakePressed] = useState(false);
  const [brake, setBrake] = useState(0);
  
  const [audioReady, setAudioReady] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [tuning, setTuning] = useState(() => {
    try {
      const saved = localStorage.getItem('rev-sim-eq-tuning');
      const defaults = { bass: 0, mid: 0, treble: 0, presence: 0, distortion: 0, reverb: 0 };
      return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch {
      return { bass: 0, mid: 0, treble: 0, presence: 0, distortion: 0, reverb: 0 };
    }
  });
  const [showTuning, setShowTuning] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const docEl = document.documentElement;
      if (docEl.requestFullscreen) docEl.requestFullscreen();
      else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
      else if (docEl.msRequestFullscreen) docEl.msRequestFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      else if (document.msExitFullscreen) document.msExitFullscreen();
    }
  }, []);

  // Simulation Modes & Exhaust Controls
  const [driveMode, setDriveMode] = useState('sport'); // 'comfort' | 'sport' | 'track'
  const [exhaustValves, setExhaustValves] = useState('sport'); // 'quiet' | 'sport' | 'track'
  const [shiftSpeed, setShiftSpeed] = useState('normal'); // 'instant' | 'slow' | 'normal' | 'fast'
  const [isLaunchControl, setIsLaunchControl] = useState(false);

  // Custom car image override (persisted to localStorage)
  const [customImages, setCustomImages] = useState(() => {
    try { return JSON.parse(localStorage.getItem('rev-sim-custom-images') || '{}'); }
    catch { return {}; }
  });
  const imageInputRef = useRef(null);

  const engineRef = useRef(null);
  const rpmRef = useRef(0);
  const speedRef = useRef(0);
  const gearRef = useRef(1);
  const shifterRef = useRef('P');
  const transModeRef = useRef('auto');
  const engineStatusRef = useRef('off');
  const gasRef = useRef(false);
  const throttleRef = useRef(0);
  const brakeActiveRef = useRef(false);
  const brakeRef = useRef(0);
  const carRef = useRef(cars[0]);
  const driveModeRef = useRef('sport');
  const exhaustValvesRef = useRef('sport');
  const shiftSpeedRef = useRef('normal');
  const isLaunchRef = useRef(false);
  const rafRef = useRef(null);
  const lastTimeRef = useRef(null);

  // Timers for shift cuts and rev limits
  const shiftTimerRef = useRef(0);
  const shiftDirectionRef = useRef('up');
  const limiterTimeRef = useRef(0);
  const startupTimeRef = useRef(0);
  const shutdownTimerRef = useRef(0);
  const launchPopTimerRef = useRef(0);
  const maxRevThrottleRef = useRef(0);

  const modelsForBrand = useMemo(
    () => getModelsByBrand(selectedBrand),
    [selectedBrand]
  );

  const selectedCar = useMemo(
    () => cars.find((c) => c.id === selectedCarId) ?? cars[0],
    [selectedCarId]
  );

  useEffect(() => {
    carRef.current = selectedCar;
  }, [selectedCar]);

  useEffect(() => {
    driveModeRef.current = driveMode;
  }, [driveMode]);

  useEffect(() => {
    exhaustValvesRef.current = exhaustValves;
  }, [exhaustValves]);

  useEffect(() => {
    shiftSpeedRef.current = shiftSpeed;
  }, [shiftSpeed]);

  useEffect(() => {
    shifterRef.current = shifter;
  }, [shifter]);

  useEffect(() => {
    transModeRef.current = transmissionMode;
  }, [transmissionMode]);

  useEffect(() => {
    engineStatusRef.current = engineStatus;
  }, [engineStatus]);

  // Turn car OFF and reset parameters when a new car is selected
  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    lastTimeRef.current = null;

    setEngineStatus('off');
    engineStatusRef.current = 'off';
    
    rpmRef.current = 0;
    setRpm(0);
    
    speedRef.current = 0;
    setSpeed(0);
    
    shifterRef.current = 'P';
    setShifter('P');
    
    gasRef.current = false;
    setIsGasPressed(false);
    
    throttleRef.current = 0;
    setThrottle(0);

    brakeActiveRef.current = false;
    setIsBrakePressed(false);

    brakeRef.current = 0;
    setBrake(0);

    setAudioReady(false);
    engineRef.current?.dispose();
  }, [selectedCarId]);

  // Instantiate audio engine once
  useEffect(() => {
    engineRef.current = new AudioEngine();
    return () => {
      cancelAnimationFrame(rafRef.current);
      engineRef.current?.dispose();
    };
  }, []);

  // Main physics & rendering animation tick
  const startSimulationLoop = useCallback(() => {
    if (rafRef.current) return;

    const tick = (timestamp) => {
      if (lastTimeRef.current == null) {
        lastTimeRef.current = timestamp;
      }

      const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = timestamp;

      const car = carRef.current;
      const status = engineStatusRef.current;
      const dMode = driveModeRef.current;

      // 1. Throttle interpolation
      const gasSpeed = dMode === 'comfort' ? 1.05 : (dMode === 'track' ? 2.0 : 1.45);
      let th = throttleRef.current;
      if (gasRef.current && status === 'running' && limiterTimeRef.current <= 0) {
        th = Math.min(1.0, th + gasSpeed * dt);
      } else {
        th = Math.max(0.0, th - 5.5 * dt);
      }
      throttleRef.current = th;
      
      const effectiveThrottle = Math.pow(th, 1.35);
      setThrottle(effectiveThrottle);

      // 1.5 Brake interpolation — gradual ramp like a real brake pedal stroke
      let br = brakeRef.current;
      if (brakeActiveRef.current) {
        br = Math.min(1.0, br + 1.2 * dt);
      } else {
        br = Math.max(0.0, br - 4.5 * dt);
      }
      brakeRef.current = br;
      const effectiveBrake = Math.pow(br, 1.5);
      setBrake(effectiveBrake);

      // 1.8 Launch Control Check (2-Step Rev Limiter)
      const currentShifter = shifterRef.current;
      const isLaunching = gasRef.current && brakeActiveRef.current && (currentShifter === 'D' || currentShifter === 'R') && speedRef.current < 8;
      if (isLaunching !== isLaunchRef.current) {
        isLaunchRef.current = isLaunching;
        setIsLaunchControl(isLaunching);
      }

      // Limiter ignition-cut timer
      if (limiterTimeRef.current > 0) {
        limiterTimeRef.current -= dt;
      }

      let nextRpm = rpmRef.current;
      let nextSpeed = speedRef.current;

      // 2. State-based simulation mechanics
      if (status === 'starting') {
        startupTimeRef.current += dt;
        const t = startupTimeRef.current;
        
        if (t < 0.75) {
          // Ignition crank phase: slow rhythmic compression starter chug
          nextRpm = 260 + 90 * Math.sin(t * Math.PI * 13.5);
        } else if (t < 1.08) {
          // Engine catches and flares up to ~2200 RPM
          const r = (t - 0.75) / 0.33;
          nextRpm = 350 + r * 1850;
        } else if (t < 1.85) {
          // Settle to idle (400 RPM / 500 RPM for F1)
          const targetIdle = getEngineProfile(car.id).isF1 ? 500 : 400;
          const r = (t - 1.08) / 0.77;
          nextRpm = 2200 - r * (2200 - targetIdle);
        } else {
          // Settled at idle
          nextRpm = getEngineProfile(car.id).isF1 ? 500 : 400;
          setEngineStatus('running');
        }
        nextSpeed = 0;

      } else if (status === 'stopping') {
        const profile = getEngineProfile(car.id);
        const isF1 = profile?.isF1;
        const fallRate = isF1 ? 12000 : 2600;
        nextRpm = Math.max(0, nextRpm - fallRate * dt);
        nextSpeed = Math.max(0, nextSpeed - 120 * dt);

        if (shutdownTimerRef.current > 0) {
          shutdownTimerRef.current -= dt;
        }

        if (nextRpm <= 0 && shutdownTimerRef.current <= 0) {
          nextRpm = 0;
          nextSpeed = 0;
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
          lastTimeRef.current = null;
          engineRef.current?.dispose();
          engineRef.current = new AudioEngine();
          setAudioReady(false);
          setEngineStatus('off');
          engineStatusRef.current = 'off';
        }

      } else if (status === 'off') {
        nextRpm = 0;
        nextSpeed = Math.max(0, nextSpeed - 60 * dt);

      } else if (status === 'running') {
        const profile = getEngineProfile(car.id);
        const isElectric = profile.isElectric;
        const isF1 = profile.isF1;
        const maxRpmLimit = car.maxRpm;
        const idleRpmLimit = isElectric ? 0 : isF1 ? 500 : 400;

        const currentG = gearRef.current;

        if (isF1) {
          // ── F1 PHYSICS ──────────────────────────────────────────────
          const f1Ratios     = [0, 3.5, 2.6, 2.0, 1.6, 1.3, 1.05, 0.88, 0.72];
          const f1MaxSpeeds  = [0, 65,  110, 160, 210, 255, 300,  330,  350];

          if (shiftTimerRef.current > 0) {
            shiftTimerRef.current -= dt;
            nextRpm = Math.max(idleRpmLimit, nextRpm - 12000 * dt);
            nextSpeed = Math.max(0, nextSpeed - (0.04 * nextSpeed + 0.05) * dt);
          } else if (currentShifter === 'P') {
            nextSpeed = 0;
            const targetRpm = idleRpmLimit; // In Park (P), car only starts & stays at idle revs
            const fallRate = 4500;
            if (nextRpm > targetRpm) nextRpm = Math.max(targetRpm, nextRpm - fallRate * dt);
            else nextRpm = targetRpm;

          } else if (currentShifter === 'N' || currentShifter === 'REV') {
            nextSpeed = 0;
            const isRevMode = currentShifter === 'REV';
            const targetRpm = idleRpmLimit + (isRevMode && effectiveThrottle > 0 ? Math.max(0.92, effectiveThrottle) : effectiveThrottle) * (maxRpmLimit - idleRpmLimit);
            const gap = Math.abs(targetRpm - nextRpm);
            const riseRate = isRevMode ? 11500 : (22000 + gap * 1.0);
            const fallRate = isRevMode ? 6500 : (7500 + (nextRpm / maxRpmLimit) * 3500);
            if (nextRpm < targetRpm) nextRpm = Math.min(targetRpm, nextRpm + riseRate * dt);
            else if (nextRpm > targetRpm) nextRpm = Math.max(targetRpm, nextRpm - fallRate * dt);

            if (isRevMode) {
              if (effectiveThrottle > 0.25) {
                maxRevThrottleRef.current = Math.max(maxRevThrottleRef.current, effectiveThrottle);
              } else if (effectiveThrottle < 0.1 && maxRevThrottleRef.current > 0.25) {
                maxRevThrottleRef.current = 0;
                // Slow progressive organic backfire pop sequence over 1.2s
                const popDelays = [0, 170, 360, 580, 840, 1140];
                popDelays.forEach((delay, idx) => {
                  setTimeout(() => {
                    const decayFactor = 1.0 - (idx * 0.11);
                    engineRef.current?.triggerPopOrCrackle(
                      (1.35 + Math.random() * 0.15) * decayFactor,
                      520 + Math.random() * 450
                    );
                  }, delay);
                });
              }
            }

          } else if (currentShifter === 'D') {
            const activeRatio   = f1Ratios[currentG];
            const maxGearSpeed  = f1MaxSpeeds[currentG];
            const maxGears      = 8;

            if (isLaunchRef.current) {
              nextSpeed = 0;
              nextRpm = Math.min(car.redlineRpm * 0.72, 9500) + Math.sin(timestamp * 0.05) * 300;
              launchPopTimerRef.current -= dt;
            } else {
              const baseTorque       = 65;
              const torqueMultiplier = baseTorque * activeRatio;
              const aerodynamicDrag  = 0.00045 * nextSpeed * nextSpeed;
              const rollingResistance = 0.02 * nextSpeed + 0.1;

              // Advanced Braking Calculation: progressive hydraulic friction + F1 engine compression braking
              const speedFactor = 0.4 + 0.6 * Math.min(1, nextSpeed / 80);
              const brakingForce = 85 * effectiveBrake * speedFactor;
              const isFirstGear = currentG === 1;
              const engineBraking = (th < 0.05) ? (nextRpm / maxRpmLimit) * (isFirstGear ? 8.0 : 45.0) * activeRatio : 0;

              const accel = torqueMultiplier * effectiveThrottle - aerodynamicDrag - rollingResistance - brakingForce - engineBraking;
              nextSpeed = Math.max(0, nextSpeed + accel * dt);
              if (nextSpeed > maxGearSpeed) nextSpeed = maxGearSpeed;

              const speedRatio = nextSpeed / maxGearSpeed;
              let targetRpm = idleRpmLimit + speedRatio * (maxRpmLimit - idleRpmLimit);
              if (isFirstGear || speedRatio < 0.35 || effectiveBrake > 0.1) {
                const throttleTarget = idleRpmLimit + effectiveThrottle * (maxRpmLimit - idleRpmLimit);
                targetRpm = Math.max(targetRpm, throttleTarget);
              }
              targetRpm = Math.max(idleRpmLimit, Math.min(maxRpmLimit, targetRpm));

              // Formula 1 engine revs up instantly with low rotational inertia
              const gearInertia = Math.pow(currentG, 0.4);
              const maxRiseRate = (28000 + effectiveThrottle * 12000) / gearInertia;
              const fallRate = 18000 / gearInertia;
              if (nextRpm < targetRpm) {
                nextRpm = Math.min(targetRpm, nextRpm + maxRiseRate * dt);
              } else if (nextRpm > targetRpm) {
                nextRpm = Math.max(targetRpm, nextRpm - fallRate * dt);
              }
            }

            if (transModeRef.current === 'auto' && shiftTimerRef.current <= 0) {
              const sSpeed = shiftSpeedRef.current;
              const baseShiftTime = sSpeed === 'instant' ? 0.10 : (sSpeed === 'slow' ? 0.75 : (sSpeed === 'normal' ? 0.45 : 0.22));
              const shiftDurationUp = baseShiftTime;
              const shiftDurationDown = baseShiftTime * 0.85;

              // Smooth throttle-dependent upshift threshold to prevent hyper-rapid gear cascading
              const shiftUpRpm = car.redlineRpm * (0.72 + 0.23 * effectiveThrottle);
              const shiftDownRpm = idleRpmLimit + (car.redlineRpm - idleRpmLimit) * 0.38;

              if (nextRpm >= shiftUpRpm && currentG < maxGears) {
                const preShiftRpm = nextRpm;
                gearRef.current = currentG + 1;
                setGear(currentG + 1);
                shiftTimerRef.current = shiftDurationUp;
                shiftDirectionRef.current = 'up';
                const postShiftRpm = idleRpmLimit + (nextSpeed / f1MaxSpeeds[currentG + 1]) * (maxRpmLimit - idleRpmLimit);
                engineRef.current?.triggerShiftSound('up', preShiftRpm, Math.max(idleRpmLimit, postShiftRpm), shiftDurationUp);
              } else if (nextRpm < shiftDownRpm && currentG > 1 && nextSpeed < f1MaxSpeeds[currentG - 1] * 0.88) {
                const preShiftRpm = nextRpm;
                gearRef.current = currentG - 1;
                setGear(currentG - 1);
                shiftTimerRef.current = shiftDurationDown;
                shiftDirectionRef.current = 'down';
                const postShiftRpm = idleRpmLimit + (nextSpeed / f1MaxSpeeds[currentG - 1]) * (maxRpmLimit - idleRpmLimit);
                engineRef.current?.triggerShiftSound('down', preShiftRpm, Math.min(maxRpmLimit, postShiftRpm), shiftDurationDown);
              }
            }
          } else if (currentShifter === 'R') {
            let reverseAccel = -3 * th;
            if (nextSpeed < 0) reverseAccel += 15 * effectiveBrake;
            nextSpeed = nextSpeed + reverseAccel * dt;
            if (nextSpeed > 0) nextSpeed = 0;
            if (nextSpeed < -10) nextSpeed = -10;
            nextRpm = idleRpmLimit + th * 2000;
          }

        } else {
          // ── ROAD CAR PHYSICS ─────────────────────────────────────────
          const ratios = [0, 3.2, 2.1, 1.5, 1.1, 0.85, 0.65];
          const maxSpeedPerGear = [0, 48, 85, 130, 175, 225, 290];
          const maxSpeedReverse = -45;

          if (shiftTimerRef.current > 0) {
            shiftTimerRef.current -= dt;
            const fallSpeed = isF1 ? 9000 : 1600;
            nextRpm = Math.max(idleRpmLimit, nextRpm - fallSpeed * dt);
            nextSpeed = Math.max(0, nextSpeed - (0.02 * nextSpeed + 0.05) * dt);
          } else {
            if (currentShifter === 'P') {
              nextSpeed = 0;
              const targetRpm = idleRpmLimit; // In Park (P), car only starts & stays at idle revs
              const fallRate = 3000;
              if (nextRpm > targetRpm) nextRpm = Math.max(targetRpm, nextRpm - fallRate * dt);
              else nextRpm = targetRpm;

            } else if (currentShifter === 'REV') {
              nextSpeed = 0;
              const isRevMode = true;
              const targetRpm = idleRpmLimit + (th > 0 ? Math.max(0.9, th) : 0) * (maxRpmLimit - idleRpmLimit);
              const riseRate = 5200;
              const fallRate = 3800;
              if (nextRpm < targetRpm) nextRpm = Math.min(targetRpm, nextRpm + riseRate * dt);
              else if (nextRpm > targetRpm) nextRpm = Math.max(targetRpm, nextRpm - fallRate * dt);

              if (currentShifter === 'REV') {
                if (th > 0.25) {
                  maxRevThrottleRef.current = Math.max(maxRevThrottleRef.current, th);
                } else if (th < 0.1 && maxRevThrottleRef.current > 0.25) {
                  maxRevThrottleRef.current = 0;
                  // Slow progressive organic backfire pop sequence over 1.3s
                  const popDelays = [0, 180, 380, 610, 880, 1180];
                  popDelays.forEach((delay, idx) => {
                    setTimeout(() => {
                      const decayFactor = 1.0 - (idx * 0.12);
                      engineRef.current?.triggerPopOrCrackle(
                        (1.25 + Math.random() * 0.15) * decayFactor,
                        380 + Math.random() * 350
                      );
                    }, delay);
                  });
                }
              }

            } else if (currentShifter === 'N') {
              const speedFactor = 0.3 + 0.7 * Math.min(1, nextSpeed / 40);
              const brakingForce = 65 * effectiveBrake * speedFactor;
              nextSpeed = Math.max(0, nextSpeed - (0.03 * nextSpeed + 0.15 + brakingForce) * dt);
              const targetRpm = idleRpmLimit + th * (maxRpmLimit - idleRpmLimit);
              const gap = Math.abs(targetRpm - nextRpm);
              const riseRate = 16000 + gap * 0.85;
              const fallRate = isF1 ? 7500 : (2400 + (nextRpm / maxRpmLimit) * 1600);
              if (nextRpm < targetRpm) nextRpm = Math.min(targetRpm, nextRpm + riseRate * dt);
              else if (nextRpm > targetRpm) nextRpm = Math.max(targetRpm, nextRpm - fallRate * dt);

            } else if (currentShifter === 'R') {
              if (th > 0) {
                nextSpeed = Math.max(maxSpeedReverse, nextSpeed - 20 * th * dt);
              } else {
                nextSpeed = Math.min(0, nextSpeed + 18 * dt);
              }
              if (effectiveBrake > 0) {
                nextSpeed = Math.min(0, nextSpeed + 35 * effectiveBrake * dt);
              }
              const speedRatio = Math.abs(nextSpeed) / Math.abs(maxSpeedReverse);
              let targetRpm = idleRpmLimit + speedRatio * (maxRpmLimit - idleRpmLimit);
              if (speedRatio < 0.2) {
                targetRpm = Math.max(targetRpm, idleRpmLimit + th * 1600);
              }
              nextRpm = Math.max(idleRpmLimit, Math.min(maxRpmLimit, targetRpm));

            } else if (currentShifter === 'D') {
              const activeRatio   = ratios[currentG];
              const maxGearSpeed  = maxSpeedPerGear[currentG];
              const isSixthGear   = currentG === 6;

              if (isLaunchRef.current) {
                nextSpeed = 0;
                nextRpm = 4200 + Math.sin(timestamp * 0.04) * 200;
                launchPopTimerRef.current -= dt;
              } else {
                const baseTorque = isElectric ? 45 : 30;
                // Balanced 6th gear ONLY acceleration torque (smooth, realistic top-gear pull)
                const gearTorqueMult = isSixthGear ? 1.7 : 1.0;
                const torqueMultiplier = baseTorque * activeRatio * gearTorqueMult;
                const aerodynamicDrag = (isSixthGear ? 0.00012 : 0.00018) * nextSpeed * nextSpeed;
                const rollingResistance = 0.05 * nextSpeed + 0.2;

                // Advanced Braking System Physics: Hydraulic brake force + engine compression deceleration
                const speedFactor = 0.35 + 0.65 * Math.min(1, nextSpeed / 50);
                const brakingForce = (isElectric ? 52 : 40) * effectiveBrake * speedFactor;
                const isFirstGear = currentG === 1;
                const engineBraking = (th < 0.05) ? (nextRpm / maxRpmLimit) * (isFirstGear ? 6.0 : 32.0) * activeRatio : 0;

                const accel = torqueMultiplier * effectiveThrottle - aerodynamicDrag - rollingResistance - brakingForce - engineBraking;
                nextSpeed = Math.max(0, nextSpeed + accel * dt);
                if (nextSpeed > maxGearSpeed) nextSpeed = maxGearSpeed;

                const speedRatio = nextSpeed / maxGearSpeed;
                let targetRpm = idleRpmLimit + speedRatio * (maxRpmLimit - idleRpmLimit);

                // Balanced throttle influence in 6th gear so RPM climbs progressively without hyper-jumping
                if (isFirstGear || speedRatio < 0.25) {
                  const throttleTarget = idleRpmLimit + effectiveThrottle * (maxRpmLimit - idleRpmLimit);
                  targetRpm = Math.max(targetRpm, throttleTarget);
                } else if (isSixthGear) {
                  const blendedRatio = speedRatio * 0.75 + effectiveThrottle * 0.25;
                  const throttleTarget = idleRpmLimit + blendedRatio * (maxRpmLimit - idleRpmLimit);
                  targetRpm = Math.max(targetRpm, throttleTarget);
                }
                targetRpm = Math.max(idleRpmLimit, Math.min(maxRpmLimit, targetRpm));

                // Balanced, smooth 6th gear RPM rise rate (~2200-3400 RPM/sec under full gas)
                const gearInertia = isSixthGear ? 1.1 : Math.pow(currentG, 0.55);
                const maxRiseRate = isSixthGear ? (1800 + effectiveThrottle * 1600) : (1800 / gearInertia);
                if (nextRpm < targetRpm) {
                  nextRpm = Math.min(targetRpm, nextRpm + (isSixthGear ? maxRiseRate : maxRiseRate * (0.3 + 0.7 * effectiveThrottle)) * dt);
                } else if (nextRpm > targetRpm) {
                  nextRpm = Math.max(targetRpm, nextRpm - 2400 * dt);
                }
              }

              if (transModeRef.current === 'auto' && shiftTimerRef.current <= 0) {
                const sSpeed = shiftSpeedRef.current;
                const baseShiftTime = sSpeed === 'instant' ? 0.10 : (sSpeed === 'slow' ? 0.95 : (sSpeed === 'normal' ? 0.60 : 0.28));
                const shiftDurationUp = baseShiftTime;
                const shiftDurationDown = baseShiftTime * 0.9;

                const shiftUpRpm = car.redlineRpm * (0.75 + 0.22 * effectiveThrottle);

                if (nextRpm >= shiftUpRpm && currentG < (isF1 ? 8 : 6)) {
                  const preShiftRpm = nextRpm;
                  gearRef.current = currentG + 1;
                  setGear(currentG + 1);
                  shiftTimerRef.current = shiftDurationUp;
                  shiftDirectionRef.current = 'up';
                  const postShiftRpm = idleRpmLimit + (nextSpeed / maxSpeedPerGear[currentG + 1]) * (maxRpmLimit - idleRpmLimit);
                  engineRef.current?.triggerShiftSound('up', preShiftRpm, Math.max(idleRpmLimit, postShiftRpm), shiftDurationUp);
                } else if (nextRpm < idleRpmLimit + 500 && currentG > 1 && nextSpeed < maxSpeedPerGear[currentG - 1] * 0.85) {
                  const preShiftRpm = nextRpm;
                  gearRef.current = currentG - 1;
                  setGear(currentG - 1);
                  const smoothDownDuration = shiftDurationDown * 1.3;
                  shiftTimerRef.current = smoothDownDuration;
                  shiftDirectionRef.current = 'down';
                  const postShiftRpm = idleRpmLimit + (nextSpeed / maxSpeedPerGear[currentG - 1]) * (maxRpmLimit - idleRpmLimit);
                  engineRef.current?.triggerShiftSound('down', preShiftRpm, Math.min(maxRpmLimit, postShiftRpm), smoothDownDuration);
                }
              }
            }
          }
        }
      }

      // Sync real-time brake sound & engine RPM
      rpmRef.current = nextRpm;
      setRpm(nextRpm);
      engineRef.current?.setRpm(nextRpm, throttleRef.current, exhaustValvesRef.current, driveModeRef.current, status, gearRef.current, shifterRef.current, nextSpeed);
      engineRef.current?.setBrake(effectiveBrake, nextSpeed);

      if (nextSpeed !== speedRef.current) {
        speedRef.current = nextSpeed;
        setSpeed(nextSpeed);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const stopSimulationLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastTimeRef.current = null;
    }
  }, []);

  // Initialize/start engine ignition routine with multi-stage ignition sound
  const handleEngineStartStop = useCallback(async () => {
    setLoadError(null);
    const status = engineStatusRef.current;

    if (status === 'off') {
      setEngineStatus('starting');
      engineStatusRef.current = 'starting';
      startupTimeRef.current = 0;
      
      try {
        await engineRef.current.ensureContext();
        await engineRef.current.loadCar(selectedCar);
        engineRef.current.triggerIgnitionSequence(selectedCar);

        // Apply all EQ tuning
        engineRef.current.setBass(tuning.bass ?? 0);
        engineRef.current.setMid(tuning.mid ?? 0);
        engineRef.current.setTreble(tuning.treble ?? 0);
        engineRef.current.setPresence(tuning.presence ?? 0);
        engineRef.current.setDistortion(tuning.distortion ?? 0);
        engineRef.current.setReverb(tuning.reverb ?? 0);
        
        setAudioReady(true);
        startSimulationLoop();
        setActiveTab('simulator');
      } catch (err) {
        setEngineStatus('off');
        engineStatusRef.current = 'off';
        setLoadError(err.message || 'Failed to start engine');
      }
    } else if (status === 'running') {
      setEngineStatus('stopping');
      engineStatusRef.current = 'stopping';
      // Trigger realistic shutdown sound sequence immediately
      const isF1 = getEngineProfile(selectedCar.id)?.isF1 ?? false;
      engineRef.current?.triggerEngineShutdown(isF1);
      shutdownTimerRef.current = 2.0; // 2 seconds for shutdown sequence
      if (!rafRef.current) startSimulationLoop();
    }
  }, [selectedCar, startSimulationLoop, tuning]);

  const handleShifterChange = (targetShifter) => {
    if (engineStatus !== 'running') return;
    setShifter(targetShifter);
    if (targetShifter === 'D') {
      gearRef.current = 1;
      setGear(1);
    }
  };

  const handleShiftUp = useCallback(() => {
    const isF1 = getEngineProfile(carRef.current.id)?.isF1;
    const maxGear = isF1 ? 8 : 6;
    const sSpeed = shiftSpeedRef.current;
    const shiftDur = isF1
      ? (sSpeed === 'instant' ? 0.10 : (sSpeed === 'slow' ? 0.75 : (sSpeed === 'normal' ? 0.45 : 0.22)))
      : (sSpeed === 'instant' ? 0.10 : (sSpeed === 'slow' ? 0.95 : (sSpeed === 'normal' ? 0.60 : 0.28)));

    if (shifterRef.current !== 'D' || transModeRef.current !== 'manual' || engineStatusRef.current !== 'running') return;
    if (gearRef.current < maxGear && shiftTimerRef.current <= 0) {
      const preShiftRpm = rpmRef.current;
      gearRef.current += 1;
      setGear(gearRef.current);
      shiftTimerRef.current = shiftDur;
      shiftDirectionRef.current = 'up';
      const car = carRef.current;
      const profile = getEngineProfile(car.id);
      const idleRpm = profile.isF1 ? 500 : 400;
      const speedNow = speedRef.current;
      const f1MaxSpeeds = [0, 65, 110, 160, 210, 255, 300, 330, 350];
      const roadMaxSpeeds = [0, 48, 85, 130, 175, 225, 290];
      const maxSpeeds = isF1 ? f1MaxSpeeds : roadMaxSpeeds;
      const postSpeed = maxSpeeds[gearRef.current] || speedNow;
      const postRpm = idleRpm + (speedNow / postSpeed) * (car.maxRpm - idleRpm);
      engineRef.current?.triggerShiftSound('up', preShiftRpm, Math.max(idleRpm, postRpm), shiftDur);
    }
  }, []);

  const handleShiftDown = useCallback(() => {
    if (shifterRef.current !== 'D' || transModeRef.current !== 'manual' || engineStatusRef.current !== 'running') return;
    const isF1 = getEngineProfile(carRef.current.id)?.isF1;
    const sSpeed = shiftSpeedRef.current;
    const shiftDur = isF1
      ? (sSpeed === 'instant' ? 0.10 : (sSpeed === 'slow' ? 0.75 : (sSpeed === 'normal' ? 0.45 : 0.22)))
      : (sSpeed === 'instant' ? 0.10 : (sSpeed === 'slow' ? 0.85 : (sSpeed === 'normal' ? 0.55 : 0.25)));

    if (gearRef.current > 1 && shiftTimerRef.current <= 0) {
      const preShiftRpm = rpmRef.current;
      const newGear = gearRef.current - 1;
      gearRef.current = newGear;
      setGear(newGear);
      shiftTimerRef.current = shiftDur;
      shiftDirectionRef.current = 'down';

      const car = carRef.current;
      const profile = getEngineProfile(car.id);
      const idleRpm = profile.isF1 ? 500 : 400;
      const speedNow = speedRef.current;
      const f1MaxSpeeds = [0, 65, 110, 160, 210, 255, 300, 330, 350];
      const roadMaxSpeeds = [0, 48, 85, 130, 175, 225, 290];
      const maxSpeeds = isF1 ? f1MaxSpeeds : roadMaxSpeeds;
      const targetGearMaxSpeed = maxSpeeds[newGear] || 1;

      // Rev-Match RPM Spike to new lower gear ratio
      const postRpm = Math.min(car.maxRpm, idleRpm + (speedNow / targetGearMaxSpeed) * (car.maxRpm - idleRpm));
      rpmRef.current = Math.min(car.maxRpm, postRpm * 1.06); // Rev-Match throttle blip spike!
      setRpm(rpmRef.current);

      engineRef.current?.triggerShiftSound('down', preShiftRpm, Math.min(car.maxRpm, postRpm), shiftDur);
    }
  }, []);

  const handleBrandChange = (brand) => {
    setSelectedBrand(brand);
    const firstModel = getModelsByBrand(brand)[0];
    if (firstModel) setSelectedCarId(firstModel.id);
  };

  const handleTuningChange = (key, value) => {
    setTuning((prev) => {
      const updated = { ...prev, [key]: value };
      try {
        localStorage.setItem('rev-sim-eq-tuning', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  useEffect(() => {
    if (!audioReady || !engineRef.current) return;
    engineRef.current.setBass(tuning.bass ?? 0);
    engineRef.current.setMid(tuning.mid ?? 0);
    engineRef.current.setTreble(tuning.treble ?? 0);
    engineRef.current.setPresence(tuning.presence ?? 0);
    engineRef.current.setDistortion(tuning.distortion ?? 0);
    engineRef.current.setReverb(tuning.reverb ?? 0);
  }, [tuning, audioReady]);

  // Gas pedal drag/pointer listeners
  const handleGasDown = () => {
    if (engineStatus === 'off') {
      handleEngineStartStop();
    }
    gasRef.current = true;
    setIsGasPressed(true);
  };

  const handleGasUp = useCallback(() => {
    gasRef.current = false;
    setIsGasPressed(false);
  }, []);

  const handleBrakeDown = () => {
    brakeActiveRef.current = true;
    setIsBrakePressed(true);
  };

  const handleBrakeUp = useCallback(() => {
    brakeActiveRef.current = false;
    setIsBrakePressed(false);
  }, []);

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.code;

      if (key === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) {
          handleGasDown();
        }
      } else if (key === 'KeyB') {
        e.preventDefault();
        if (!e.repeat) handleBrakeDown();
      } else if (key === 'KeyS') {
        e.preventDefault();
        if (!e.repeat) handleEngineStartStop();
      } else if (key === 'KeyM') {
        e.preventDefault();
        if (!e.repeat) setTransmissionMode((prev) => (prev === 'auto' ? 'manual' : 'auto'));
      } else if (key === 'KeyE' || key === 'ArrowUp') {
        e.preventDefault();
        if (!e.repeat) handleShiftUp();
      } else if (key === 'KeyQ' || key === 'ArrowDown') {
        e.preventDefault();
        if (!e.repeat) handleShiftDown();
      } else if (key === 'KeyP') {
        e.preventDefault();
        if (!e.repeat) handleShifterChange('P');
      } else if (key === 'KeyV') {
        e.preventDefault();
        if (!e.repeat) handleShifterChange('REV');
      } else if (key === 'KeyR') {
        e.preventDefault();
        if (!e.repeat) handleShifterChange('R');
      } else if (key === 'KeyN') {
        e.preventDefault();
        if (!e.repeat) handleShifterChange('N');
      } else if (key === 'KeyD') {
        e.preventDefault();
        if (!e.repeat) handleShifterChange('D');
      } else if (key === 'KeyF') {
        e.preventDefault();
        if (!e.repeat) toggleFullscreen();
      }
    };

    const handleKeyUp = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        handleGasUp();
      } else if (e.code === 'KeyB') {
        e.preventDefault();
        handleBrakeUp();
      }
    };

    const handlePointerUpAll = () => {
      handleGasUp();
      handleBrakeUp();
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('pointerup', handlePointerUpAll);
    window.addEventListener('pointercancel', handlePointerUpAll);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('pointerup', handlePointerUpAll);
      window.removeEventListener('pointercancel', handlePointerUpAll);
      stopSimulationLoop();
    };
  }, [handleShiftUp, handleShiftDown, handleGasUp, handleBrakeUp, handleEngineStartStop, stopSimulationLoop]);

  // Custom image upload & reset handlers
  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const src = evt.target.result;
      const updated = { ...customImages, [selectedCarId]: src };
      setCustomImages(updated);
      localStorage.setItem('rev-sim-custom-images', JSON.stringify(updated));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImageReset = () => {
    const updated = { ...customImages };
    delete updated[selectedCarId];
    setCustomImages(updated);
    localStorage.setItem('rev-sim-custom-images', JSON.stringify(updated));
  };

  const handleLaunchSimulator = useCallback((carId) => {
    if (typeof carId === 'string' && carId) {
      setSelectedCarId(carId);
    }
    setActiveTab('simulator');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  const handleBackToGarage = useCallback(() => {
    setActiveTab('garage');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  return (
    <div className="mx-auto max-w-[1600px] w-full min-h-screen p-2.5 sm:p-4 pb-12 font-sans select-none flex flex-col justify-start overflow-y-auto">
      {/* Sleek App Navigation Header */}
      <header className="mb-2 flex flex-row items-center justify-between border-b border-zinc-800/80 pb-2 shrink-0">
        <div className="text-left">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-sky-400 to-blue-500 shadow-[0_0_12px_rgba(56,189,248,0.9)] animate-pulse" />
            <h1 className="font-display text-lg sm:text-xl font-black uppercase tracking-[0.2em] text-white">
              REV SIMULATOR
            </h1>
            <span className="rounded bg-red-600/20 border border-red-500/40 px-2 py-0.5 text-[8px] font-black uppercase tracking-widest text-red-400 font-display animate-pulse">
              F1 SPEC
            </span>
          </div>
        </div>

        {/* View switcher tabs: Garage Studio vs Simulator Viewport */}
        <div className="flex items-center gap-1.5 rounded-xl border border-zinc-800/80 bg-zinc-950/90 p-1 backdrop-blur-md shadow-lg">
          <button
            type="button"
            onClick={handleBackToGarage}
            className={`btn-shimmer flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider transition-all duration-300 ${
              activeTab === 'garage'
                ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/30 scale-[1.02]'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/80'
            }`}
          >
            <span>🚗 Garage Studio</span>
          </button>

          <button
            type="button"
            onClick={() => handleLaunchSimulator()}
            className={`btn-shimmer flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider transition-all duration-300 ${
              activeTab === 'simulator'
                ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/30 scale-[1.02]'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/80'
            }`}
          >
            <span>🏁 Simulator Cockpit</span>
            {engineStatus === 'running' && (
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            )}
          </button>
        </div>
      </header>

      {/* Main Tab Content */}
      {activeTab === 'garage' ? (
        <VehicleGarageSection
          selectedBrand={selectedBrand}
          onSelectBrand={handleBrandChange}
          selectedCarId={selectedCarId}
          onSelectCar={setSelectedCarId}
          customImages={customImages}
          onUploadImage={handleImageFileChange}
          onResetImage={handleImageReset}
          imageInputRef={imageInputRef}
          onLaunchSimulator={handleLaunchSimulator}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />
      ) : (
        <SimulatorViewport
          car={selectedCar}
          engineStatus={engineStatus}
          onStartStopEngine={handleEngineStartStop}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onBackToGarage={handleBackToGarage}
          rpm={rpm}
          speed={speed}
          gear={gear}
          shifter={shifter}
          onShifterChange={handleShifterChange}
          transmissionMode={transmissionMode}
          onTransmissionModeChange={setTransmissionMode}
          onShiftUp={handleShiftUp}
          onShiftDown={handleShiftDown}
          throttle={throttle}
          brake={brake}
          isGasPressed={isGasPressed}
          isBrakePressed={isBrakePressed}
          onGasDown={handleGasDown}
          onGasUp={handleGasUp}
          onBrakeDown={handleBrakeDown}
          onBrakeUp={handleBrakeUp}
          driveMode={driveMode}
          onDriveModeChange={setDriveMode}
          exhaustValves={exhaustValves}
          onExhaustValvesChange={setExhaustValves}
          shiftSpeed={shiftSpeed}
          onShiftSpeedChange={setShiftSpeed}
          isLaunchControl={isLaunchControl}
          tuning={tuning}
          onTuningChange={handleTuningChange}
          showTuning={showTuning}
          onToggleTuning={() => setShowTuning((prev) => !prev)}
          customImages={customImages}
          loadError={loadError}
          audioReady={audioReady}
        />
      )}
    </div>
  );
}
