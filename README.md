# Car Sound Simulator

A data-driven car engine sound simulator built with **React**, **Tailwind CSS**, and the **Web Audio API**.

## Features

- **Data-driven catalog** — add cars in `src/data/carData.js`
- **Real-time RPM gauge** with redline zone
- **Gas pedal** — hold to rev, release to idle
- **Web Audio chain** — looping source → lowshelf → highshelf → WaveShaper
- **Procedural fallback** — works immediately even without audio files

## Quick Start

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## Adding Cars

Append an object to the array in `src/data/carData.js`:

```js
{
  id: 'unique-id',
  brand: 'Brand',
  model: 'Model Name',
  imagePath: 'https://...',
  audioPath: '/audio/your-engine-loop.mp3',
  maxRpm: 8000,
  redlineRpm: 7500,
}
```

## Custom Engine Audio

Place a seamless idle loop at `public/audio/engine-idle.mp3`, or set per-car `audioPath` values. If loading fails, a synthesized engine loop is used automatically.

## Build

```bash
npm run build
npm run preview
```
