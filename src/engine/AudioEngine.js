import { getEngineProfile } from '../data/engineProfiles';

const IDLE_RPM = 400;

/** Build a soft-clipping curve for the WaveShaperNode (0 = clean, 1 = aggressive). */
function makeDistortionCurve(amount) {
  const samples = 2048;
  const curve = new Float32Array(samples);
  const drive = 1 + amount * 80;

  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
  }

  return curve;
}

/** Soft saturation helper for procedural synthesis */
function softSaturate(x, drive) {
  return Math.tanh(x * drive) / Math.tanh(drive);
}

/**
 * Car-specific procedural engine loop.
 * Supports electric motor synthesis, road car combustion, and F1 synthesis.
 */
function createProceduralBuffer(ctx, carId, durationSec = 4) {
  const profile = getEngineProfile(carId);
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  let noiseL = 0;
  let noiseR = 0;

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let sample = 0;

    if (profile.isElectric) {
      // FM Synthesis for electric motor: layered whirring tones
      const carrier = Math.sin(2 * Math.PI * profile.idleHz * t);
      const modIndex = 1.4 + 0.6 * Math.sin(2 * Math.PI * 0.7 * t);
      const modulator = Math.sin(2 * Math.PI * (profile.idleHz * 3) * t * modIndex);
      sample = carrier * 0.38 + modulator * 0.14;

      profile.harmonics.forEach((amp, idx) => {
        const mult = idx + 1;
        sample += amp * 0.1 * Math.sin(2 * Math.PI * profile.idleHz * 1.5 * mult * t);
      });

      noiseL = noiseL * 0.98 + (Math.random() * 2 - 1) * 0.004;
      noiseR = noiseR * 0.98 + (Math.random() * 2 - 1) * 0.004;
      sample += (noiseL + noiseR) * 0.5;

    } else if (profile.isF1) {
      // ── F1 SCREAMING SYNTHESIS ──────────────────────────────────────────
      profile.harmonics.forEach((amp, idx) => {
        const mult = idx + 1;
        const detune = 1 + (idx * 0.0007);
        sample += amp * Math.sin(2 * Math.PI * profile.idleHz * mult * detune * t);
      });

      sample += profile.burble * Math.sin(2 * Math.PI * profile.firingHz * t);
      sample += profile.burble * 0.4 * Math.sin(2 * Math.PI * (profile.firingHz * 0.5) * t + 0.3);

      const whineFreq1 = profile.idleHz * 4.7;
      const whineFreq2 = profile.idleHz * 9.3;
      const whineFreq3 = profile.idleHz * 14.1;
      sample += 0.10 * Math.sin(2 * Math.PI * whineFreq1 * t);
      sample += 0.05 * Math.sin(2 * Math.PI * whineFreq2 * t);
      sample += 0.025 * Math.sin(2 * Math.PI * whineFreq3 * t);

      noiseL = noiseL * 0.94 + (Math.random() * 2 - 1) * 0.06;
      noiseR = noiseR * 0.94 + (Math.random() * 2 - 1) * 0.06;
      sample += ((noiseL + noiseR) * 0.5) * 0.06;

      sample = softSaturate(sample, 2.2) * 0.72;

    } else {
      // ── ROAD CAR COMBUSTION SYNTHESIS ───────────────────────────────────
      profile.harmonics.forEach((amp, idx) => {
        const mult = idx + 1;
        const beat = 1 + idx * 0.0004 * Math.sin(2 * Math.PI * 0.31 * t);
        sample += amp * Math.sin(2 * Math.PI * profile.idleHz * mult * beat * t);
      });

      sample += profile.burble * Math.sin(2 * Math.PI * profile.firingHz * t);
      sample += profile.burble * 0.35 * Math.sin(2 * Math.PI * (profile.firingHz * 0.5) * t + 0.4);
      sample += profile.burble * 0.18 * Math.sin(2 * Math.PI * (profile.firingHz * 0.25) * t + 0.8);

      const exhaust1 = profile.idleHz * 0.75;
      const exhaust2 = profile.idleHz * 1.5;
      sample += 0.06 * Math.sin(2 * Math.PI * exhaust1 * t);
      sample += 0.04 * Math.sin(2 * Math.PI * exhaust2 * t);

      if (profile.turboHiss > 0) {
        noiseL = noiseL * 0.90 + (Math.random() * 2 - 1) * 0.10;
        noiseR = noiseR * 0.90 + (Math.random() * 2 - 1) * 0.10;
        sample += ((noiseL + noiseR) * 0.5) * profile.turboHiss * Math.sin(2 * Math.PI * 2800 * t);
        sample += ((noiseL + noiseR) * 0.5) * profile.turboHiss * 0.4 * Math.sin(2 * Math.PI * 4200 * t);
      }

      noiseL = noiseL * 0.97 + (Math.random() * 2 - 1) * profile.noise;
      noiseR = noiseR * 0.97 + (Math.random() * 2 - 1) * profile.noise;
      sample += ((noiseL + noiseR) * 0.5) * 0.09;

      sample = softSaturate(sample, 1.4) * 0.88;
    }

    const pan = Math.sin(2 * Math.PI * profile.idleHz * 0.22 * t) * profile.stereoWidth;
    left[i] = sample * (1 - pan) * profile.volume;
    right[i] = sample * (1 + pan) * profile.volume;
  }

  return buffer;
}

/**
 * Web Audio engine: looping source, RPM & load-driven playback, EQ, intake filter & exhaust pop engine.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.source = null;
    this.intakeFilter = null;  // Dynamic lowpass filter opening with throttle load (intake roar)
    this.midFilter = null;     // Presence peak for exhaust character
    this.bassFilter = null;
    this.midEqFilter = null;
    this.trebleFilter = null;
    this.presenceFilter = null;
    this.distortion = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.dryGain = null;
    this.shiftGain = null;
    this.gainNode = null;

    this.currentCar = null;
    this.isPlaying = false;
    this.usesProcedural = false;
    this.audioSource = 'file';

    this.tuning = { bass: 0, mid: 0, treble: 0, presence: 0, distortion: 0, reverb: 0 };
    this._rpm = 0;
    this._maxRpm = 7000;
    this._prevThrottle = 0;
    this._lastPopTime = 0;
    this._shiftLockUntil = 0;
  }

  async ensureContext() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this._buildGraph();
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  _buildGraph() {
    // Dynamic Intake Roar Filter — opens up frequency under heavy throttle load
    this.intakeFilter = this.ctx.createBiquadFilter();
    this.intakeFilter.type = 'lowpass';
    this.intakeFilter.frequency.value = 1200;
    this.intakeFilter.Q.value = 1.0;

    // Bass shelf — body warmth
    this.bassFilter = this.ctx.createBiquadFilter();
    this.bassFilter.type = 'lowshelf';
    this.bassFilter.frequency.value = 200;
    this.bassFilter.gain.value = 2;

    // Mid peaking EQ — exhaust bark body
    this.midEqFilter = this.ctx.createBiquadFilter();
    this.midEqFilter.type = 'peaking';
    this.midEqFilter.frequency.value = 900;
    this.midEqFilter.Q.value = 1.2;
    this.midEqFilter.gain.value = 3;

    // Treble shelf — air and hiss
    this.trebleFilter = this.ctx.createBiquadFilter();
    this.trebleFilter.type = 'highshelf';
    this.trebleFilter.frequency.value = 3500;

    // Presence peaking EQ — upper-mid intake growl bite
    this.presenceFilter = this.ctx.createBiquadFilter();
    this.presenceFilter.type = 'peaking';
    this.presenceFilter.frequency.value = 3200;
    this.presenceFilter.Q.value = 1.8;
    this.presenceFilter.gain.value = 0;

    // WaveShaper distortion (user adjustable & exhaust valve responsive)
    this.distortion = this.ctx.createWaveShaper();
    this.distortion.oversample = '4x';
    this.distortion.curve = makeDistortionCurve(0);

    // Reverb wet/dry routing
    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 1.0;
    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = 0.0;
    // Simple convolver reverb using a synthetic impulse response
    this.reverbNode = this.ctx.createConvolver();
    this._buildReverbImpulse();

    // Shift cut gain node
    this.shiftGain = this.ctx.createGain();
    this.shiftGain.gain.value = 1.0;

    // Master gain
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = 0.85;

    // --- BRAKE SOUND SYNTHESIS GRAPH ---
    this.brakeGainNode = this.ctx.createGain();
    this.brakeGainNode.gain.value = 0;

    this.brakeFrictionFilter = this.ctx.createBiquadFilter();
    this.brakeFrictionFilter.type = 'bandpass';
    this.brakeFrictionFilter.frequency.value = 4200;
    this.brakeFrictionFilter.Q.value = 3.5;

    this.brakeRotorFilter = this.ctx.createBiquadFilter();
    this.brakeRotorFilter.type = 'lowpass';
    this.brakeRotorFilter.frequency.value = 220;
    this.brakeRotorFilter.Q.value = 1.0;

    // Generate 2-second looped noise buffer for brake pad friction & rotor drag
    const brakeBufSize = Math.floor(this.ctx.sampleRate * 2.0);
    const brakeBuffer = this.ctx.createBuffer(1, brakeBufSize, this.ctx.sampleRate);
    const bData = brakeBuffer.getChannelData(0);
    for (let i = 0; i < brakeBufSize; i++) {
      bData[i] = (Math.random() * 2 - 1);
    }

    this.brakeNoiseSource = this.ctx.createBufferSource();
    this.brakeNoiseSource.buffer = brakeBuffer;
    this.brakeNoiseSource.loop = true;

    this.brakeNoiseSource.connect(this.brakeFrictionFilter);
    this.brakeNoiseSource.connect(this.brakeRotorFilter);
    this.brakeFrictionFilter.connect(this.brakeGainNode);
    this.brakeRotorFilter.connect(this.brakeGainNode);
    this.brakeGainNode.connect(this.gainNode);

    try {
      this.brakeNoiseSource.start(0);
    } catch {
      /* ignore if already started */
    }

    // Signal chain: source → intakeFilter → bass → midEq → treble → presence → distortion → shiftGain → dry/wet → gainNode → destination
    this.intakeFilter.connect(this.bassFilter);
    this.bassFilter.connect(this.midEqFilter);
    this.midEqFilter.connect(this.trebleFilter);
    this.trebleFilter.connect(this.presenceFilter);
    this.presenceFilter.connect(this.distortion);
    this.distortion.connect(this.shiftGain);
    // Dry path
    this.shiftGain.connect(this.dryGain);
    this.dryGain.connect(this.gainNode);
    // Wet reverb path
    this.shiftGain.connect(this.reverbNode);
    this.reverbNode.connect(this.reverbGain);
    this.reverbGain.connect(this.gainNode);
    this.gainNode.connect(this.ctx.destination);

    this._applyTuning();
  }

  _buildReverbImpulse() {
    if (!this.ctx || !this.reverbNode) return;
    const sampleRate = this.ctx.sampleRate;
    const duration = 2.4; // seconds of reverb tail
    const length = Math.floor(sampleRate * duration);
    const impulse = this.ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.2);
        data[i] = (Math.random() * 2 - 1) * decay;
      }
    }
    this.reverbNode.buffer = impulse;
  }

  _applyTuning() {
    if (!this.bassFilter || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.bassFilter.gain.setTargetAtTime(2 + (this.tuning.bass ?? 0), now, 0.02);
    this.midEqFilter.gain.setTargetAtTime(3 + (this.tuning.mid ?? 0), now, 0.02);
    this.trebleFilter.gain.setTargetAtTime(this.tuning.treble ?? 0, now, 0.02);
    this.presenceFilter.gain.setTargetAtTime(this.tuning.presence ?? 0, now, 0.02);
    if (this.distortion) {
      const distAmount = Math.max(0, Math.min(100, this.tuning.distortion ?? 0)) / 100;
      this.distortion.curve = makeDistortionCurve(distAmount);
    }
    if (this.reverbGain) {
      const reverbAmount = Math.max(0, Math.min(100, this.tuning.reverb ?? 0)) / 100;
      this.reverbGain.gain.setTargetAtTime(reverbAmount * 0.6, now, 0.05);
      this.dryGain.gain.setTargetAtTime(1.0 - reverbAmount * 0.35, now, 0.05);
    }
  }

  /** Map RPM → playbackRate (pitch). */
  _rpmToPlaybackRate(rpm) {
    const profile = getEngineProfile(this.currentCar?.id);
    const isElectric = profile?.isElectric;
    const isF1 = profile?.isF1;

    if (isElectric) {
      const idleRate = 0.35;
      const maxRate = 4.2;
      const t = Math.max(0, Math.min(1, rpm / this._maxRpm));
      return idleRate + t * (maxRate - idleRate);

    } else if (isF1) {
      const f1IdleRpm = 500;
      const idleRate = 0.8;
      const maxRate = 5.0;
      if (rpm < f1IdleRpm) {
        const t = Math.max(0, rpm / f1IdleRpm);
        return 0.18 + t * (idleRate - 0.18);
      } else {
        const range = this._maxRpm - f1IdleRpm;
        const t = Math.max(0, Math.min(1, (rpm - f1IdleRpm) / range));
        return idleRate + t * (maxRate - idleRate);
      }

    } else {
      const idleRate = 0.55;
      const maxRate = 2.85;
      if (rpm < IDLE_RPM) {
        const t = Math.max(0, rpm / IDLE_RPM);
        return 0.15 + t * (idleRate - 0.15);
      } else {
        const range = this._maxRpm - IDLE_RPM;
        const t = Math.max(0, Math.min(1, (rpm - IDLE_RPM) / range));
        return idleRate + t * (maxRate - idleRate);
      }
    }
  }

  _applyPlaybackRate(rpm) {
    if (!this.source) return;
    if (this._shiftLockUntil && this.ctx.currentTime < this._shiftLockUntil) {
      return; // Lock frame loop playbackRate setTargetAtTime while gear shift pitch transition is active
    }
    const rate = this._rpmToPlaybackRate(rpm);
    this.source.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, 0.006);
  }

  /** Synthesize Turbo Blow-Off Valve (BOV) pressure hiss on throttle lift-off */
  triggerBlowOffValveSound() {
    if (!this.ctx || !this.gainNode) return;
    const now = this.ctx.currentTime;
    
    // High-pressure noise burst (0.18s duration)
    const bufSize = Math.floor(this.ctx.sampleRate * 0.18);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const decay = Math.exp(-i / (bufSize * 0.22));
      data[i] = (Math.random() * 2 - 1) * decay;
    }

    const bovSource = this.ctx.createBufferSource();
    bovSource.buffer = buf;

    const bovFilter = this.ctx.createBiquadFilter();
    bovFilter.type = 'highpass';
    bovFilter.frequency.setValueAtTime(3500, now);
    bovFilter.frequency.exponentialRampToValueAtTime(1400, now + 0.16);

    const bovGain = this.ctx.createGain();
    bovGain.gain.setValueAtTime(0.35, now);
    bovGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    bovSource.connect(bovFilter);
    bovFilter.connect(bovGain);
    bovGain.connect(this.gainNode);

    bovSource.start(now);
  }

  /** Synthesize realistic mechanical transmission gear selector click & casing thud */
  triggerGearClickSound() {
    if (!this.ctx || !this.gainNode) return;
    const now = this.ctx.currentTime;

    // 1. Metallic gear selector click (1600Hz-2200Hz burst)
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    const clickFilter = this.ctx.createBiquadFilter();

    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1800, now);
    clickOsc.frequency.exponentialRampToValueAtTime(750, now + 0.035);

    clickFilter.type = 'bandpass';
    clickFilter.frequency.value = 1600;
    clickFilter.Q.value = 3.2;

    clickGain.gain.setValueAtTime(0.28, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    clickOsc.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(this.gainNode);

    clickOsc.start(now);
    clickOsc.stop(now + 0.04);

    // 2. Heavy transmission casing thud (120Hz-220Hz burst)
    const thudOsc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(180, now);
    thudOsc.frequency.exponentialRampToValueAtTime(60, now + 0.06);

    thudGain.gain.setValueAtTime(0.35, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    thudOsc.connect(thudGain);
    thudGain.connect(this.gainNode);

    thudOsc.start(now);
    thudOsc.stop(now + 0.065);
  }

  /** Trigger a single procedural exhaust pop / backfire burst */
  triggerPopOrCrackle(intensity = 0.5, frequency = 450) {
    if (!this.ctx || !this.gainNode) return;
    const now = this.ctx.currentTime;
    
    // Create noise burst node for real exhaust acoustic pop
    const bufferSize = Math.floor(this.ctx.sampleRate * (0.04 + Math.random() * 0.05));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const decay = Math.exp(-i / (bufferSize * 0.25));
      data[i] = (Math.random() * 2 - 1) * decay;
    }

    const popSource = this.ctx.createBufferSource();
    popSource.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency + (Math.random() * 200 - 100);
    filter.Q.value = 2.5 + Math.random() * 2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    popSource.connect(filter);
    filter.connect(gain);
    gain.connect(this.gainNode);

    popSource.start(now);
  }

  /** Synthesize downshift gear selector click — gear sound only, no other noise */
  triggerDownshiftAcoustics(fromRpm, toRpm, isF1) {
    if (!this.ctx || !this.gainNode) return;
    const now = this.ctx.currentTime;

    // Transmission gear engagement click & whine (only sound on downshift)
    const whineOsc = this.ctx.createOscillator();
    const whineGain = this.ctx.createGain();
    whineOsc.type = 'sine';
    whineOsc.frequency.setValueAtTime(isF1 ? 4200 : 2600, now);
    whineOsc.frequency.exponentialRampToValueAtTime(isF1 ? 2600 : 1600, now + 0.14);

    whineGain.gain.setValueAtTime(0.22, now);
    whineGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    whineOsc.connect(whineGain);
    whineGain.connect(this.gainNode);

    whineOsc.start(now);
    whineOsc.stop(now + 0.15);
  }

  /** Synthesize real-world DSG / Dual-Clutch Upshift Ignition Cut Bark & Exhaust Pop */
  triggerUpshiftAcoustics(fromRpm, toRpm, isF1) {
    if (!this.ctx || !this.gainNode) return;
    const now = this.ctx.currentTime;

    // 1. Deep sub-bass ignition cut thud (80Hz - 160Hz)
    const thudOsc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(140, now);
    thudOsc.frequency.exponentialRampToValueAtTime(45, now + 0.05);

    thudGain.gain.setValueAtTime(0.6, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    thudOsc.connect(thudGain);
    thudGain.connect(this.gainNode);

    thudOsc.start(now);
    thudOsc.stop(now + 0.065);

    // 2. DSG Ignition Cut Exhaust Bark (no pop — pops only in REV mode)
    // fromRpm threshold kept for potential future use
  }

  /**
   * Synthesize realistic gear-shift audio:
   * - Mechanical transmission clunk & gear selector click
   * - Upshift DSG ignition cut bark
   * - Downshift rev-matching throttle blip & overrun pops
   */
  triggerShiftSound(direction, fromRpm, toRpm, shiftDuration = 0.45) {
    if (!this.ctx || !this.shiftGain || !this.source) return;
    const now = this.ctx.currentTime;
    
    // Lock frame loop setRpm from interrupting gear shift pitch transition
    this._shiftLockUntil = now + shiftDuration;

    // Trigger mechanical gear selector click sound
    this.triggerGearClickSound();

    const profile = getEngineProfile(this.currentCar?.id);
    const isElectric = profile?.isElectric;
    const isF1 = profile?.isF1;

    if (isElectric) return;

    const cutTime = Math.max(0.05, shiftDuration * 0.35);
    const postRpmRate = this._rpmToPlaybackRate(toRpm);

    if (direction === 'up') {
      // ── UPSHIFT (REALISTIC DSG BARK & PITCH DROP) ──
      this.triggerUpshiftAcoustics(fromRpm, toRpm, isF1);

      // Volume disengagement cut during clutch release
      this.shiftGain.gain.cancelScheduledValues(now);
      this.shiftGain.gain.setValueAtTime(this.shiftGain.gain.value, now);
      this.shiftGain.gain.linearRampToValueAtTime(0.08, now + cutTime * 0.4);
      this.shiftGain.gain.setTargetAtTime(1.0, now + cutTime, 0.05);

      // Clean pitch drop to post-shift RPM
      this.source.playbackRate.cancelScheduledValues(now);
      this.source.playbackRate.setValueAtTime(this.source.playbackRate.value, now);
      this.source.playbackRate.exponentialRampToValueAtTime(
        Math.max(0.1, postRpmRate),
        now + Math.min(shiftDuration * 0.75, cutTime + 0.12)
      );

    } else {
      // ── DOWNSHIFT (REDESIGNED REV-MATCHING BLIP & OVERRUN) ──
      this.triggerDownshiftAcoustics(fromRpm, toRpm, isF1);

      // Flare RPM playback pitch UPWARD sharply to post-shift RPM (Rev-Match)
      const blipTargetRpm = Math.min(toRpm * 1.14, this._maxRpm);
      const blipRate = this._rpmToPlaybackRate(blipTargetRpm);

      this.shiftGain.gain.cancelScheduledValues(now);
      this.shiftGain.gain.setValueAtTime(1.0, now);

      this.source.playbackRate.cancelScheduledValues(now);
      this.source.playbackRate.setValueAtTime(this.source.playbackRate.value, now);
      
      const blipDuration = Math.min(0.12, cutTime);
      // Spike pitch up to blipTargetRpm
      this.source.playbackRate.exponentialRampToValueAtTime(
        Math.max(0.1, blipRate),
        now + blipDuration
      );
      // Settle smoothly to target post-shift gear RPM
      this.source.playbackRate.exponentialRampToValueAtTime(
        Math.max(0.1, postRpmRate),
        now + Math.min(shiftDuration * 0.85, blipDuration + 0.18)
      );
    }
  }

  /**
   * Synthesize an authentic multi-stage engine ignition sequence:
   * 1. Starter motor cranking (electric whir + rhythmic compression thuds)
   * 2. Cylinder catch & ignition exhaust flareup (bass explosion bark)
   * 3. Disengagement click & smooth settle to idle loop
   */
  triggerIgnitionSequence(car) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const profile = getEngineProfile(car?.id);
    const isElectric = profile?.isElectric;
    const isF1 = profile?.isF1;

    if (isElectric) {
      // Electric vehicle boot chime & inverter whir
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.6);
      osc.frequency.linearRampToValueAtTime(660, now + 0.9);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.25, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      osc.connect(gain);
      gain.connect(this.gainNode);
      osc.start(now);
      osc.stop(now + 1.25);
      return;
    }

    // ── STAGE 1: Starter Motor Cranking (0.0s - 0.75s) ──
    const starterOsc = this.ctx.createOscillator();
    const starterGain = this.ctx.createGain();
    const compressionLfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();

    starterOsc.type = 'sawtooth';
    const baseCrankFreq = isF1 ? 650 : 380;
    starterOsc.frequency.setValueAtTime(baseCrankFreq, now);
    starterOsc.frequency.linearRampToValueAtTime(baseCrankFreq * 1.35, now + 0.75);

    // Compression pulse modulation (~13.5 Hz starter rotation thuds)
    compressionLfo.type = 'sine';
    compressionLfo.frequency.value = isF1 ? 18 : 13.5;

    lfoGain.gain.value = 0.28;
    compressionLfo.connect(lfoGain);

    starterGain.gain.setValueAtTime(0.22, now);
    starterGain.gain.setValueAtTime(0.22, now + 0.65);
    starterGain.gain.exponentialRampToValueAtTime(0.001, now + 0.82);

    lfoGain.connect(starterGain.gain);

    const starterFilter = this.ctx.createBiquadFilter();
    starterFilter.type = 'lowpass';
    starterFilter.frequency.value = isF1 ? 1800 : 950;

    starterOsc.connect(starterFilter);
    starterFilter.connect(starterGain);
    starterGain.connect(this.gainNode);

    starterOsc.start(now);
    compressionLfo.start(now);
    starterOsc.stop(now + 0.85);
    compressionLfo.stop(now + 0.85);

    // ── STAGE 2: Cylinder Catch & Ignition Flareup (0.75s - 1.35s) ──
    const catchTime = now + 0.72;

    // Combustion explosion bass punch & exhaust flare
    const flareOsc = this.ctx.createOscillator();
    const flareGain = this.ctx.createGain();
    const flareFilter = this.ctx.createBiquadFilter();

    flareOsc.type = 'sawtooth';
    const idleHz = profile?.idleHz || 45;
    const flareMaxHz = isF1 ? idleHz * 3.5 : idleHz * 2.6;

    flareOsc.frequency.setValueAtTime(idleHz * 0.8, catchTime);
    flareOsc.frequency.exponentialRampToValueAtTime(flareMaxHz, catchTime + 0.25);
    flareOsc.frequency.exponentialRampToValueAtTime(idleHz * 1.1, catchTime + 0.65);

    flareFilter.type = 'lowpass';
    flareFilter.frequency.setValueAtTime(600, catchTime);
    flareFilter.frequency.linearRampToValueAtTime(isF1 ? 4500 : 2200, catchTime + 0.25);
    flareFilter.frequency.linearRampToValueAtTime(900, catchTime + 0.65);

    flareGain.gain.setValueAtTime(0.001, catchTime);
    flareGain.gain.linearRampToValueAtTime(0.65, catchTime + 0.18);
    flareGain.gain.exponentialRampToValueAtTime(0.01, catchTime + 0.70);

    flareOsc.connect(flareFilter);
    flareFilter.connect(flareGain);
    flareGain.connect(this.gainNode);

    flareOsc.start(catchTime);
    flareOsc.stop(catchTime + 0.72);
  }

  /**
   * Real-time minimal brake sound synthesis (friction whistle + rotor drag)
   */
  setBrakeSound(brakePressure = 0, speed = 0) {
    if (!this.ctx || !this.brakeGainNode) return;
    const now = this.ctx.currentTime;
    if (brakePressure > 0.05 && speed > 1.0) {
      const speedFactor = Math.min(1.0, speed / 30.0);
      const intensity = Math.min(0.25, brakePressure * 0.20 * (0.2 + 0.8 * speedFactor));
      
      const frictionFreq = 3200 + Math.min(1800, speed * 14);
      this.brakeFrictionFilter.frequency.setTargetAtTime(frictionFreq, now, 0.12);
      this.brakeGainNode.gain.setTargetAtTime(intensity, now, 0.12);
    } else {
      this.brakeGainNode.gain.setTargetAtTime(0, now, 0.15);
    }
  }

  async _loadBuffer(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const arrayBuffer = await response.arrayBuffer();
    return this.ctx.decodeAudioData(arrayBuffer);
  }

  _stopSource() {
    if (this.source) {
      try {
        this.source.stop();
        this.source.disconnect();
      } catch {
        /* already stopped */
      }
      this.source = null;
    }
    this.isPlaying = false;
  }

  async loadCar(car) {
    await this.ensureContext();
    this._stopSource();
    this.currentCar = car;
    this._maxRpm = car.maxRpm;

    let buffer;
    try {
      buffer = await this._loadBuffer(car.audioPath);
      this.usesProcedural = false;
      this.audioSource = 'file';
    } catch {
      buffer = createProceduralBuffer(this.ctx, car.id);
      this.usesProcedural = true;
      this.audioSource = 'synthesized';
    }

    this.source = this.ctx.createBufferSource();
    this.source.buffer = buffer;
    this.source.loop = true;
    this.source.connect(this.intakeFilter);

    const profile = getEngineProfile(car.id);
    this.gainNode.gain.value = profile.isElectric ? 0.65 : 0.85;

    this._applyPlaybackRate(this._rpm);
    this.source.start(0);
    this.isPlaying = true;
  }

  /**
   * Update RPM, throttle load, exhaust state, and drive mode in real time.
   */
  setRpm(rpm, throttle = 0, exhaustValves = 'sport', driveMode = 'sport', engineStatus = 'running', gear = 1, shifter = 'D', speed = 0) {
    this._rpm = rpm;
    if (this.source && this.ctx) {
      this._applyPlaybackRate(rpm);

      const profile = getEngineProfile(this.currentCar?.id);
      const isElectric = profile?.isElectric;
      const isF1 = profile?.isF1;

      // 1. Dynamic Intake & Gear Load Filter (Throttle Load, Drive Mode, & Gear Ratio acoustics)
      // Comfort = muffled, Sport = punchy, Track = raw open intake
      if (this.intakeFilter) {
        const modeMultiplier = driveMode === 'track' ? 1.4 : (driveMode === 'comfort' ? 0.7 : 1.0);
        const gearLoadFactor = 1.0 + (gear > 1 ? (gear - 1) * 0.04 : 0);
        const baseCutoff = (isF1 ? 3000 : (isElectric ? 8000 : 1200)) * modeMultiplier * gearLoadFactor;
        const maxCutoff = (isF1 ? 12000 : (isElectric ? 16000 : 5500)) * modeMultiplier * gearLoadFactor;
        const targetFreq = baseCutoff + throttle * (maxCutoff - baseCutoff);
        this.intakeFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.008);
      }

      // 2. Exhaust Valve, Gear Backpressure, & Drive Mode Presence Boost
      if (this.midFilter && this.bassFilter && this.trebleFilter) {
        const modeBoost = driveMode === 'track' ? 4 : (driveMode === 'comfort' ? -2.5 : 1);
        const valveBoost = exhaustValves === 'track' ? 3 : (exhaustValves === 'quiet' ? -2 : 1);
        const gearBassBoost = (gear >= 3 ? (gear - 2) * 0.8 : 0); // High gears build deep resonant exhaust backpressure
        this.midFilter.gain.setTargetAtTime(3 + modeBoost + valveBoost, this.ctx.currentTime, 0.02);
        this.bassFilter.gain.setTargetAtTime(2 + (throttle * 3.0) + gearBassBoost + (driveMode === 'track' ? 2 : 0) + this.tuning.bass, this.ctx.currentTime, 0.015);
        this.trebleFilter.gain.setTargetAtTime((driveMode === 'track' ? 3.0 : 0) + this.tuning.treble, this.ctx.currentTime, 0.015);
      }

      // 3. Lift-Off Turbo Blow-Off Valve (BOV) — pops are REV-mode only
      const now = this.ctx.currentTime;
      const isLiftOff = this._prevThrottle > 0.35 && throttle < 0.1 && rpm > 2600;
      if (isLiftOff && !isElectric) {
        if (profile?.turboHiss > 0 || profile?.isF1) {
          this.triggerBlowOffValveSound();
        }
      }
      this._prevThrottle = throttle;

      // 4. Volume calculation based on RPM + Throttle + Drive Mode
      let baseVolume = profile ? (isElectric ? 0.55 : 0.85) : 0.85;
      if (driveMode === 'track') baseVolume *= 1.15; // Track mode is louder
      if (driveMode === 'comfort') baseVolume *= 0.82; // Comfort mode is quieter

      if (engineStatus === 'off') {
        baseVolume = 0;
      } else if (engineStatus === 'starting' && rpm < (isF1 ? 500 : 400)) {
        baseVolume = 0;
      } else if (isF1) {
        const rpmFraction = Math.max(0, (rpm - 500) / (this._maxRpm - 500));
        baseVolume = (0.72 + rpmFraction * 0.18 + (throttle * 0.1)) * (driveMode === 'track' ? 1.1 : 1.0);
      } else if (rpm < IDLE_RPM) {
        const factor = Math.max(0, rpm / IDLE_RPM);
        baseVolume = baseVolume * (0.25 + 0.75 * factor);
      } else if (rpm > IDLE_RPM && rpm < 2400) {
        const tFlare = (rpm - IDLE_RPM) / (2400 - IDLE_RPM);
        baseVolume = baseVolume * (1.0 + 0.35 * Math.sin(tFlare * Math.PI));
      } else {
        const rpmFraction = Math.max(0, (rpm - IDLE_RPM) / (this._maxRpm - IDLE_RPM));
        baseVolume = baseVolume * (0.85 + 0.15 * rpmFraction + 0.15 * throttle);
      }

      this.gainNode.gain.setTargetAtTime(Math.min(1.2, baseVolume), this.ctx.currentTime, 0.008);
    }
  }

  /** Synthesize realistic Tire Rubber Screech & Heavy Brake Caliper Bite Sound on Hard Braking */
  triggerHardBrakeSound(brakePressure = 0.8, speed = 40) {
    if (!this.ctx || !this.gainNode || speed < 8) return;
    const now = this.ctx.currentTime;

    // Cooldown check (prevent sound overlapping too frequently)
    if (this._lastHardBrakeTime && (now - this._lastHardBrakeTime < 0.35)) return;
    this._lastHardBrakeTime = now;

    // 1. Heavy Brake Pad Caliper Clamp Bite (260Hz -> 80Hz thud)
    const biteOsc = this.ctx.createOscillator();
    const biteGain = this.ctx.createGain();
    biteOsc.type = 'triangle';
    biteOsc.frequency.setValueAtTime(260, now);
    biteOsc.frequency.exponentialRampToValueAtTime(80, now + 0.05);

    biteGain.gain.setValueAtTime(0.42 * brakePressure, now);
    biteGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    biteOsc.connect(biteGain);
    biteGain.connect(this.gainNode);

    biteOsc.start(now);
    biteOsc.stop(now + 0.065);

    // 2. High-Performance Tire Rubber Friction Screech (3,400Hz filtered noise burst)
    const bufSize = Math.floor(this.ctx.sampleRate * 0.28);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const decay = Math.exp(-i / (bufSize * 0.3));
      data[i] = (Math.random() * 2 - 1) * decay;
    }

    const screechSource = this.ctx.createBufferSource();
    screechSource.buffer = buf;

    const screechFilter = this.ctx.createBiquadFilter();
    screechFilter.type = 'bandpass';
    screechFilter.frequency.setValueAtTime(3400 + Math.random() * 600, now);
    screechFilter.Q.value = 4.5;

    const screechGain = this.ctx.createGain();
    screechGain.gain.setValueAtTime(0.38 * brakePressure, now);
    screechGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    screechSource.connect(screechFilter);
    screechFilter.connect(screechGain);
    screechGain.connect(this.gainNode);

    screechSource.start(now);
  }

  /** Trigger dedicated tire screech & caliper bite sound on hard braking */
  setBrake(brakePressure = 0, speed = 0) {
    if (!this.ctx) return;
    if (brakePressure >= 0.75 && speed > 12) {
      this.triggerHardBrakeSound(brakePressure, speed);
    }
  }

  setBass(value) {
    this.tuning.bass = value;
    this._applyTuning();
  }

  setTreble(value) {
    this.tuning.treble = value;
    this._applyTuning();
  }

  setMid(value) {
    this.tuning.mid = value;
    this._applyTuning();
  }

  setPresence(value) {
    this.tuning.presence = value;
    this._applyTuning();
  }

  setDistortion(value) {
    this.tuning.distortion = value;
    this._applyTuning();
  }

  setReverb(value) {
    this.tuning.reverb = value;
    this._applyTuning();
  }

  /**
   * Realistic engine shutdown sequence:
   * 1. RPM-fall rumble (engine decelerating under its own compression)
   * 2. Fuel cutoff stumble / cough (misfire as fuel is cut)
   * 3. Crankshaft mechanical thud (rotating mass coming to stop)
   * 4. Final hiss / exhaust tick cooling
   */
  triggerEngineShutdown(isF1 = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const sampleRate = this.ctx.sampleRate;

    // Stop the looping engine sound immediately
    this._stopSource();

    // 1. Falling RPM body rumble — sawtooth oscillator sweeping down (1.6s)
    const rumbleOsc = this.ctx.createOscillator();
    const rumbleGain = this.ctx.createGain();
    const rumbleFilter = this.ctx.createBiquadFilter();

    rumbleOsc.type = 'sawtooth';
    rumbleOsc.frequency.setValueAtTime(isF1 ? 480 : 280, now);
    rumbleOsc.frequency.exponentialRampToValueAtTime(isF1 ? 60 : 38, now + 1.5);

    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.setValueAtTime(isF1 ? 1800 : 900, now);
    rumbleFilter.frequency.exponentialRampToValueAtTime(80, now + 1.5);
    rumbleFilter.Q.value = 1.4;

    rumbleGain.gain.setValueAtTime(0.0, now);
    rumbleGain.gain.linearRampToValueAtTime(0.55, now + 0.05);
    rumbleGain.gain.linearRampToValueAtTime(0.45, now + 0.8);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

    rumbleOsc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.gainNode);
    rumbleOsc.start(now);
    rumbleOsc.stop(now + 1.65);

    // 2. Compression cough / stumble — noise burst at ~0.4s (fuel cut misfire)
    const coughBufLen = Math.floor(sampleRate * 0.12);
    const coughBuf = this.ctx.createBuffer(1, coughBufLen, sampleRate);
    const coughData = coughBuf.getChannelData(0);
    for (let i = 0; i < coughBufLen; i++) {
      coughData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (coughBufLen * 0.3));
    }
    const coughSrc = this.ctx.createBufferSource();
    coughSrc.buffer = coughBuf;

    const coughFilter = this.ctx.createBiquadFilter();
    coughFilter.type = 'bandpass';
    coughFilter.frequency.value = isF1 ? 680 : 340;
    coughFilter.Q.value = 2.5;

    const coughGain = this.ctx.createGain();
    coughGain.gain.setValueAtTime(0.001, now + 0.38);
    coughGain.gain.linearRampToValueAtTime(0.7, now + 0.42);
    coughGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    coughSrc.connect(coughFilter);
    coughFilter.connect(coughGain);
    coughGain.connect(this.gainNode);
    coughSrc.start(now + 0.38);

    // 3. Crankshaft final thud — deep low-freq punch (engine mass stopping)
    const thudOsc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(isF1 ? 95 : 52, now + 1.45);
    thudOsc.frequency.exponentialRampToValueAtTime(20, now + 1.75);

    thudGain.gain.setValueAtTime(0.001, now + 1.45);
    thudGain.gain.linearRampToValueAtTime(0.85, now + 1.50);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

    thudOsc.connect(thudGain);
    thudGain.connect(this.gainNode);
    thudOsc.start(now + 1.45);
    thudOsc.stop(now + 1.88);

    // 4. Exhaust pipe cooling tick — metallic ping at 1.6s
    const tickOsc = this.ctx.createOscillator();
    const tickGain = this.ctx.createGain();
    tickOsc.type = 'triangle';
    tickOsc.frequency.setValueAtTime(1800, now + 1.62);
    tickOsc.frequency.exponentialRampToValueAtTime(400, now + 1.72);

    tickGain.gain.setValueAtTime(0.18, now + 1.62);
    tickGain.gain.exponentialRampToValueAtTime(0.001, now + 1.72);

    tickOsc.connect(tickGain);
    tickGain.connect(this.gainNode);
    tickOsc.start(now + 1.62);
    tickOsc.stop(now + 1.75);
  }

  /**
   * Synthesize ultra-realistic, deep multi-layered supercar/F1 exhaust backfire pop.

   * Features:
   * 1. Sub-bass combustion explosion thump (45Hz - 110Hz deep punch)
   * 2. Metallic pipe runner resonance body (380Hz - 850Hz exhaust runner ping)
   * 3. Pressure wave crackle snap (1600Hz - 4500Hz crisp gas release)
   */
  triggerPopOrCrackle(intensity = 0.9, pitchHz = 420) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const isF1 = this.currentCar?.id?.includes('f1');

    // 1. Deep Sub-Bass Explosion Punch (Combustion Chamber Thump)
    const bassOsc = this.ctx.createOscillator();
    const bassGain = this.ctx.createGain();
    const bassFilter = this.ctx.createBiquadFilter();

    bassOsc.type = 'triangle';
    const startHz = isF1 ? pitchHz * 1.3 : pitchHz;
    bassOsc.frequency.setValueAtTime(startHz, now);
    bassOsc.frequency.exponentialRampToValueAtTime(35, now + 0.12);

    bassFilter.type = 'lowpass';
    bassFilter.frequency.setValueAtTime(260, now);
    bassFilter.frequency.exponentialRampToValueAtTime(60, now + 0.12);

    bassGain.gain.setValueAtTime(1.5 * intensity, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    bassOsc.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(this.gainNode);

    bassOsc.start(now);
    bassOsc.stop(now + 0.14);

    // 2. Metallic Exhaust Pipe Runner Resonance Ping (Acoustic Runner Reverberation)
    const metaOsc = this.ctx.createOscillator();
    const metaGain = this.ctx.createGain();
    const metaFilter = this.ctx.createBiquadFilter();

    metaOsc.type = 'sawtooth';
    const metalPitch = isF1 ? 750 + Math.random() * 450 : 380 + Math.random() * 250;
    metaOsc.frequency.setValueAtTime(metalPitch, now);
    metaOsc.frequency.exponentialRampToValueAtTime(110, now + 0.09);

    metaFilter.type = 'bandpass';
    metaFilter.frequency.setValueAtTime(metalPitch * 1.2, now);
    metaFilter.Q.value = 3.2;

    metaGain.gain.setValueAtTime(1.2 * intensity, now);
    metaGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    metaOsc.connect(metaFilter);
    metaFilter.connect(metaGain);
    metaGain.connect(this.gainNode);

    metaOsc.start(now);
    metaOsc.stop(now + 0.11);

    // 3. High-Frequency Crisp Pressure Wave Crackle Snap (White Noise Burst)
    const sampleRate = this.ctx.sampleRate;
    const duration = isF1 ? 0.095 : 0.11; // Organic trailing decay
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      const decay = Math.exp(-i / (bufferSize * 0.32));
      data[i] = (Math.random() * 2 - 1) * decay;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;

    const snapFilter = this.ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    const snapFreq = isF1 ? 2800 + Math.random() * 2200 : 1600 + Math.random() * 1800;
    snapFilter.frequency.setValueAtTime(snapFreq, now);
    snapFilter.Q.value = 1.8;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(1.6 * intensity, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noiseSource.connect(snapFilter);
    snapFilter.connect(noiseGain);
    noiseGain.connect(this.gainNode);

    noiseSource.start(now);
  }

  dispose() {
    this._stopSource();
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}

export { IDLE_RPM };
