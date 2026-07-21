import { useMemo } from 'react';
import cars, { brands, getModelsByBrand } from '../data/carData';
import { getEngineProfile } from '../data/engineProfiles';

export default function VehicleGarageSection({
  selectedBrand,
  onSelectBrand,
  selectedCarId,
  onSelectCar,
  customImages,
  onUploadImage,
  onResetImage,
  imageInputRef,
  onLaunchSimulator,
  isFullscreen,
  onToggleFullscreen,
}) {
  const modelsForBrand = useMemo(
    () => getModelsByBrand(selectedBrand),
    [selectedBrand]
  );

  const selectedCar = useMemo(
    () => cars.find((c) => c.id === selectedCarId) ?? cars[0],
    [selectedCarId]
  );

  const profile = useMemo(
    () => getEngineProfile(selectedCar.id),
    [selectedCar.id]
  );

  const activeImage = customImages[selectedCar.id] || selectedCar.imagePath;
  const isCustom = Boolean(customImages[selectedCar.id]);

  return (
    <div className="flex flex-col gap-6 font-sans select-none pb-6">
      {/* Brand Selector & Fullscreen Bar */}
      <div className="glass-panel flex flex-col sm:flex-row items-center justify-between rounded-2xl p-4 border border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md shadow-lg shrink-0 gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-xs font-black uppercase tracking-widest text-sky-400 font-display">
            GARAGE STUDIO
          </span>
          <span className="font-display text-xs font-bold uppercase tracking-wider text-zinc-300">
            Select Car Brand:
          </span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto flex-1 max-w-md">
          <div className="relative flex-1">
            <select
              value={selectedBrand}
              onChange={(e) => onSelectBrand(e.target.value)}
              className="w-full rounded-xl border border-sky-500/40 bg-zinc-900 px-4 py-2.5 font-display text-sm font-bold text-white uppercase tracking-wider shadow-md focus:border-sky-400 focus:outline-none cursor-pointer appearance-none pr-10"
            >
              {brands.map((b) => {
                const count = cars.filter((c) => c.brand === b).length;
                return (
                  <option key={b} value={b} className="bg-zinc-950 text-sky-400 font-display font-bold uppercase tracking-wider py-1">
                    {b.toUpperCase()} ({count} {count === 1 ? 'MODEL' : 'MODELS'})
                  </option>
                );
              })}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-sky-400">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {/* Video-Player Style Fullscreen Toggle */}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen Mode (F)' : 'Enter Fullscreen Mode (F)'}
              className={`inline-flex items-center gap-1.5 shrink-0 rounded-xl border px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                isFullscreen
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300 shadow-md shadow-emerald-500/20'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <svg className="h-4 w-4 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isFullscreen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9L4 4m0 0v5m0-5h5m6 0h5m0 0v5m0-5l-5 5M9 15l-5 5m0 0v-5m0 5h5m6 0h5m0 0v-5m0 5l-5-5" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                )}
              </svg>
              <span>{isFullscreen ? 'EXIT FULL' : 'FULLSCREEN'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* Left Column: Car Model Selection List */}
        <div className="glass-panel rounded-2xl border border-zinc-800/80 bg-zinc-950/70 p-5 col-span-12 lg:col-span-5 flex flex-col">
          <div className="mb-4 flex items-center justify-between px-1">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-zinc-400">
              {selectedBrand} Models ({modelsForBrand.length})
            </h3>
            <span className="text-xs text-sky-400 font-display font-semibold animate-pulse">SELECT CAR</span>
          </div>

          <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
            {modelsForBrand.map((car) => {
              const carProfile = getEngineProfile(car.id);
              const isSelected = car.id === selectedCarId;
              return (
                <div
                  key={car.id}
                  onClick={() => {
                    onSelectCar(car.id);
                    onLaunchSimulator();
                  }}
                  className={`group relative cursor-pointer overflow-hidden rounded-xl border p-4 transition-all duration-300 transform ${
                    isSelected
                      ? 'border-sky-500 bg-gradient-to-r from-sky-950/60 via-zinc-900 to-zinc-900 shadow-xl shadow-sky-500/20 scale-[1.01]'
                      : 'border-zinc-800/80 bg-zinc-900/40 hover:border-sky-500/40 hover:bg-zinc-900/80 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-sky-500/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-white group-hover:text-sky-400 transition-colors">
                          {car.model}
                        </span>
                        {carProfile.isF1 && (
                          <span className="rounded bg-red-500/20 px-2 py-0.5 text-[9px] font-black text-red-400 uppercase tracking-widest font-display animate-pulse">
                            {carProfile.label.includes('V10') ? 'F1 V10' : carProfile.label.includes('Turbo') ? 'F1 TURBO' : 'F1 SPEC'}
                          </span>
                        )}
                        {carProfile.isElectric && (
                          <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-[9px] font-black text-cyan-400 uppercase tracking-widest font-display animate-pulse">
                            EV
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        {car.brand} • {car.bodyType.toUpperCase()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-display text-xs font-bold text-sky-400">
                        {car.maxRpm.toLocaleString()} RPM
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCar(car.id);
                          onLaunchSimulator();
                        }}
                        className="btn-shimmer rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white px-3 py-1.5 text-[10px] font-black uppercase tracking-wider font-display shadow-md shadow-sky-500/30 transition-all duration-200 active:scale-95 flex items-center gap-1.5"
                      >
                        <span>SIMULATE</span>
                        <svg className="h-3 w-3 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Car Showcase & Customization Box */}
        <div className="glass-panel flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-950/70 p-6 col-span-12 lg:col-span-7">
          <div className="space-y-5">
            {/* Header & Custom Image Buttons */}
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
              <div>
                <span className="font-display text-xs font-bold uppercase tracking-widest text-sky-400 animate-pulse">
                  {selectedCar.brand}
                </span>
                <h3 className="font-display text-2xl font-black text-white">
                  {selectedCar.model}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={onUploadImage}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 font-display text-xs font-bold text-zinc-300 transition-all duration-200 hover:border-sky-500 hover:text-white hover:shadow-lg hover:shadow-sky-500/20 active:scale-95"
                >
                  <svg className="h-4 w-4 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{isCustom ? 'Change Image' : 'Upload Custom Image'}</span>
                </button>

                {isCustom && (
                  <button
                    type="button"
                    onClick={onResetImage}
                    className="rounded-xl border border-rose-900/50 bg-rose-950/40 px-3 py-2 font-display text-xs font-bold text-rose-400 hover:bg-rose-900/60 transition-colors"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Showcase Image Viewport Frame */}
            <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black p-6 flex items-center justify-center min-h-[260px] group shadow-[0_0_40px_rgba(56,189,248,0.1)]">
              <img
                src={activeImage}
                alt={selectedCar.model}
                className="relative z-0 max-h-64 max-w-full object-contain filter drop-shadow-[0_20px_30px_rgba(0,0,0,0.9)] transition-all duration-500 group-hover:scale-105 group-hover:-translate-y-1"
              />

              <div className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-zinc-950/80 backdrop-blur-md px-3 py-1 font-display text-xs font-bold text-white border border-zinc-800 shadow-sm">
                  {selectedCar.bodyType.toUpperCase()}
                </span>
                <span className="rounded-lg bg-sky-950/80 backdrop-blur-md px-3 py-1 font-display text-xs font-bold text-sky-300 border border-sky-800/50 shadow-sm animate-pulse">
                  AUDIO SYNTH: {profile.isElectric ? 'ELECTRIC FM' : profile.isF1 ? 'F1 V10 SCREAM' : 'COMBUSTION V8'}
                </span>
              </div>
            </div>

            {/* Performance Specs Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-3 transition-all duration-300 hover:border-sky-500/40 hover:-translate-y-1 hover:shadow-lg hover:shadow-sky-500/10">
                <span className="text-[10px] font-bold uppercase text-zinc-500 font-display">MAX RPM</span>
                <p className="mt-1 font-display text-lg font-black text-white">{selectedCar.maxRpm.toLocaleString()}</p>
              </div>

              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-3 transition-all duration-300 hover:border-rose-500/40 hover:-translate-y-1 hover:shadow-lg hover:shadow-rose-500/10">
                <span className="text-[10px] font-bold uppercase text-zinc-500 font-display">REDLINE</span>
                <p className="mt-1 font-display text-lg font-black text-rose-400">{selectedCar.redlineRpm.toLocaleString()}</p>
              </div>

              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-3 transition-all duration-300 hover:border-sky-500/40 hover:-translate-y-1 hover:shadow-lg hover:shadow-sky-500/10">
                <span className="text-[10px] font-bold uppercase text-zinc-500 font-display">ENGINE TYPE</span>
                <p className="mt-1 font-display text-xs font-bold text-sky-400">
                  {profile.isElectric ? 'Electric Motor' : profile.isF1 ? '3.0L V10' : 'Combustion V8/F6'}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-3 transition-all duration-300 hover:border-emerald-500/40 hover:-translate-y-1 hover:shadow-lg hover:shadow-emerald-500/10">
                <span className="text-[10px] font-bold uppercase text-zinc-500 font-display">IDLE REVS</span>
                <p className="mt-1 font-display text-lg font-black text-emerald-400">
                  {profile.isElectric ? '0' : profile.isF1 ? '500' : '400'} <span className="text-xs font-normal text-zinc-500">RPM</span>
                </p>
              </div>
            </div>
          </div>

          {/* Launch CTA */}
          <div className="mt-6 border-t border-zinc-800/80 pt-4 flex items-center justify-between">
            <span className="text-xs text-zinc-400 font-display">
              Ready to rev {selectedCar.model}?
            </span>
            <button
              type="button"
              onClick={() => onLaunchSimulator(selectedCar.id)}
              className="btn-shimmer inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-6 py-3 font-display text-xs font-bold uppercase tracking-wider text-white transition-all duration-300 hover:from-sky-400 hover:to-blue-500 hover:shadow-xl hover:shadow-sky-500/30 active:scale-95"
            >
              <span>Launch Simulator Cockpit</span>
              <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
