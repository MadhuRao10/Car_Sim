/**
 * Generates seamless per-car engine idle loops as WAV files.
 * Run: node scripts/generate-engine-audio.mjs
 */
import { writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, '../public/audio');

const cars = [
  { id: 'porsche-911-gt3', idleHz: 52, firingHz: 156, harmonics: [1, 0.45, 0.28, 0.15, 0.08], burble: 0.05, turboHiss: 0, noise: 0.06, stereoWidth: 0.12, volume: 0.24 },
  { id: 'ford-mustang-shelby', idleHz: 38, firingHz: 152, harmonics: [1, 0.55, 0.35, 0.22, 0.12], burble: 0.42, turboHiss: 0.02, noise: 0.1, stereoWidth: 0.08, volume: 0.28 },
  { id: 'nissan-gtr', idleHz: 44, firingHz: 132, harmonics: [1, 0.4, 0.25, 0.14, 0.07], burble: 0.08, turboHiss: 0.18, noise: 0.07, stereoWidth: 0.15, volume: 0.23 },
  { id: 'ferrari-458', idleHz: 48, firingHz: 192, harmonics: [1, 0.5, 0.32, 0.2, 0.11], burble: 0.15, turboHiss: 0, noise: 0.05, stereoWidth: 0.1, volume: 0.26 },
  { id: 'bmw-m3', idleHz: 46, firingHz: 138, harmonics: [1, 0.42, 0.26, 0.14, 0.06], burble: 0.06, turboHiss: 0.1, noise: 0.06, stereoWidth: 0.11, volume: 0.24 },
  { id: 'lamborghini-huracan', idleHz: 50, firingHz: 250, harmonics: [1, 0.48, 0.3, 0.18, 0.1], burble: 0.1, turboHiss: 0, noise: 0.05, stereoWidth: 0.14, volume: 0.25 },
  { id: 'audi-rs6', idleHz: 40, firingHz: 160, harmonics: [1, 0.52, 0.34, 0.2, 0.1], burble: 0.22, turboHiss: 0.14, noise: 0.08, stereoWidth: 0.09, volume: 0.27 },
];

function synthesizeEngine(profile, durationSec = 4, sampleRate = 44100) {
  const length = Math.floor(sampleRate * durationSec);
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  let noiseL = 0;
  let noiseR = 0;

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let sample = 0;

    profile.harmonics.forEach((amp, idx) => {
      const mult = idx + 1;
      sample += amp * Math.sin(2 * Math.PI * profile.idleHz * mult * t);
    });

    sample += profile.burble * Math.sin(2 * Math.PI * profile.firingHz * t);
    sample += profile.burble * 0.35 * Math.sin(2 * Math.PI * (profile.firingHz * 0.5) * t + 0.4);

    if (profile.turboHiss > 0) {
      noiseL = noiseL * 0.92 + (Math.random() * 2 - 1) * 0.08;
      noiseR = noiseR * 0.92 + (Math.random() * 2 - 1) * 0.08;
      const hiss = (noiseL + noiseR) * 0.5 * profile.turboHiss;
      sample += hiss * Math.sin(2 * Math.PI * 2800 * t);
    }

    noiseL = noiseL * 0.97 + (Math.random() * 2 - 1) * profile.noise;
    noiseR = noiseR * 0.97 + (Math.random() * 2 - 1) * profile.noise;
    sample += (noiseL + noiseR) * 0.5 * 0.08;

    const pan = Math.sin(2 * Math.PI * profile.idleHz * 0.25 * t) * profile.stereoWidth;
    left[i] = sample * (1 - pan) * profile.volume;
    right[i] = sample * (1 + pan) * profile.volume;
  }

  return { left, right, sampleRate };
}

function encodeWav(left, right, sampleRate) {
  const numSamples = left.length;
  const buffer = Buffer.alloc(44 + numSamples * 4);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 4, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 4, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  return buffer;
}

mkdirSync(OUT_DIR, { recursive: true });

for (const car of cars) {
  const { left, right, sampleRate } = synthesizeEngine(car);
  const wav = encodeWav(left, right, sampleRate);
  const outPath = join(OUT_DIR, `${car.id}.wav`);
  writeFileSync(outPath, wav);
  console.log(`Generated ${outPath}`);
}

console.log('\nDone — each car now has a unique engine loop in public/audio/');
