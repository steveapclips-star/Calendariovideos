import React from 'react';
import { RotateCcw } from 'lucide-react';
import { COLOR_PALETTES } from '../data/palettes';
import { AnimationTemplate, ParamValues } from '../types/studio';

interface ControlsPanelProps {
  template: AnimationTemplate;
  params: ParamValues;
  paletteId: string;
  duration: number;
  onChangeParam: (key: string, value: number | string | boolean) => void;
  onChangePalette: (paletteId: string) => void;
  onChangeDuration: (duration: number) => void;
  onResetParams: () => void;
}

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  template,
  params,
  paletteId,
  duration,
  onChangeParam,
  onChangePalette,
  onChangeDuration,
  onResetParams,
}) => {
  return (
    <div className="flex flex-col h-full overflow-y-auto px-4 py-4 space-y-6">
      {/* Duration control */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-[#D7DBE6]">Duración del Short</label>
          <span className="text-xs font-mono-code tabular-nums text-white">{duration} s</span>
        </div>
        <input
          type="range"
          min={5}
          max={60}
          step={1}
          value={duration}
          onChange={(e) => onChangeDuration(Number(e.target.value))}
          className="studio-slider"
        />
        <p className="text-[11px] text-[#7A8094]">
          Ideal para YouTube Shorts: entre 10 y 30 segundos en bucle continuo.
        </p>
      </section>

      <hr className="border-white/[0.07]" />

      {/* Color palettes */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#D7DBE6]">Paleta de color</h3>
          <span className="text-[11px] text-[#8F95A8]">
            {COLOR_PALETTES.find((p) => p.id === paletteId)?.name}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {COLOR_PALETTES.map((pal) => {
            const active = pal.id === paletteId;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => onChangePalette(pal.id)}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg border text-left transition-colors ${
                  active
                    ? 'bg-[#1D212C] border-white/35 text-white'
                    : 'bg-[#151820] border-white/[0.06] text-[#9BA1B4] hover:border-white/[0.16] hover:text-white'
                }`}
              >
                <div className="flex -space-x-1 shrink-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/40"
                    style={{ backgroundColor: pal.background }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/40"
                    style={{ backgroundColor: pal.primary }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/40"
                    style={{ backgroundColor: pal.secondary }}
                  />
                </div>
                <span className="text-[11px] font-medium truncate">{pal.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <hr className="border-white/[0.07]" />

      {/* Template parameters */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#D7DBE6]">Ajustes de la escena</h3>
          <button
            type="button"
            onClick={onResetParams}
            className="flex items-center gap-1 text-[11px] text-[#8F95A8] hover:text-white transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Restablecer
          </button>
        </div>

        <div className="space-y-4">
          {template.params.map((param) => {
            const val = params[param.key] ?? param.defaultValue;

            if (param.type === 'text') {
              return (
                <div key={param.key} className="space-y-1.5">
                  <label className="text-xs text-[#A7AEC0]">{param.label}</label>
                  <input
                    type="text"
                    value={String(val)}
                    onChange={(e) => onChangeParam(param.key, e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0D0F14] border border-white/[0.1] text-xs text-white placeholder-[#5D6478] focus:outline-none focus:border-[#FF4D4D]/70 transition-colors"
                  />
                </div>
              );
            }

            if (param.type === 'range') {
              const numVal = Number(val);
              const decimals = (param.step ?? 1) < 1 ? ((param.step ?? 0.1) < 0.1 ? 2 : 1) : 0;
              return (
                <div key={param.key} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-[#A7AEC0]">{param.label}</label>
                    <span className="text-xs font-mono-code tabular-nums text-white">
                      {numVal.toFixed(decimals)}
                      {param.unit ? ` ${param.unit}` : ''}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={param.min ?? 0}
                    max={param.max ?? 100}
                    step={param.step ?? 1}
                    value={numVal}
                    onChange={(e) => onChangeParam(param.key, Number(e.target.value))}
                    className="studio-slider"
                  />
                </div>
              );
            }

            if (param.type === 'toggle') {
              const checked = Boolean(val);
              return (
                <label
                  key={param.key}
                  className="flex items-center justify-between py-1 cursor-pointer select-none"
                >
                  <span className="text-xs text-[#C7CCD9]">{param.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() => onChangeParam(param.key, !checked)}
                    className={`relative w-9 h-5 rounded-full transition-colors ${
                      checked ? 'bg-[#FF4D4D]' : 'bg-white/[0.14]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                        checked ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </label>
              );
            }

            return null;
          })}
        </div>
      </section>
    </div>
  );
};
