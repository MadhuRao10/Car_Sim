const SLIDERS = [
  {
    id: 'bass',
    label: 'Bass / Resonance',
    description: 'Low-shelf — deeper exhaust note',
    min: -12,
    max: 12,
    step: 0.5,
    unit: 'dB',
    accent: 'accent-red-500',
  },
  {
    id: 'mid',
    label: 'Mid / Body',
    description: 'Peaking EQ — exhaust bark character',
    min: -12,
    max: 12,
    step: 0.5,
    unit: 'dB',
    accent: 'accent-violet-500',
  },
  {
    id: 'treble',
    label: 'Treble / Rasp',
    description: 'High-shelf — sharper, raspy tone',
    min: -12,
    max: 12,
    step: 0.5,
    unit: 'dB',
    accent: 'accent-amber-500',
  },
  {
    id: 'presence',
    label: 'Presence / Bite',
    description: 'Upper-mid peak — intake growl & bite',
    min: -12,
    max: 12,
    step: 0.5,
    unit: 'dB',
    accent: 'accent-emerald-500',
  },
  {
    id: 'distortion',
    label: 'Distortion / Pipe',
    description: 'WaveShaper — straight-pipe aggression',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    accent: 'accent-orange-500',
  },
  {
    id: 'reverb',
    label: 'Reverb / Space',
    description: 'Tunnel / track reverb depth',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    accent: 'accent-sky-500',
  },
];

export default function TuningControls({ values, onChange }) {
  return (
    <section className="glass-panel rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-5 backdrop-blur-md shadow-xl transition-all duration-300">
      <h2 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-sky-400 mb-4 animate-pulse flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
        <span>Tuning &amp; Exhaust EQ</span>
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
        {SLIDERS.map(({ id, label, description, min, max, step, unit, accent }) => {
          const val = values[id] ?? 0;
          return (
            <div key={id} className="group flex flex-col gap-1.5 p-2 rounded-xl transition-all duration-200 hover:bg-zinc-900/40 hover:border-zinc-800 border border-transparent">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <label htmlFor={id} className="text-xs font-bold text-zinc-200 group-hover:text-sky-300 transition-colors">
                    {label}
                  </label>
                  <p className="text-[10px] text-zinc-500 mt-0.5">{description}</p>
                </div>
                <span className="font-display text-xs font-bold tabular-nums text-sky-400 bg-sky-950/60 border border-sky-800/50 px-2 py-0.5 rounded-md shrink-0 transition-transform group-hover:scale-105">
                  {val}{unit}
                </span>
              </div>
              <input
                id={id}
                type="range"
                min={min}
                max={max}
                step={step}
                value={val}
                onChange={(e) => onChange(id, parseFloat(e.target.value))}
                className={`h-2 w-full cursor-pointer appearance-none rounded-full bg-zinc-800/80 transition-all ${accent}`}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
