'use client';

import { Code2, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useState } from 'react';
import { SegmentedControl, SliderRow, ToggleRow } from '@/components/ControlRow';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { buildTactileExport } from '@/lib/tactileExport';
import {
  TACTILE_LOOKS,
  type TactileControlType,
  type TactileFinish,
  type TactileParams,
} from '@/lib/tactilePresets';
import { TactileHardwareDeck } from './TactileHardware';

interface TactileLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'looks' | 'tune';

const FINISH_OPTIONS: Array<{ value: TactileFinish; label: string }> = [
  { value: 'aluminum', label: 'Alum' },
  { value: 'titanium', label: 'Titan' },
  { value: 'brass', label: 'Brass' },
  { value: 'ceramic', label: 'Ceramic' },
  { value: 'obsidian', label: 'Obsidian' },
  { value: 'anodized', label: 'Cobalt' },
];

export function TactileLab({ brandName, onExport }: TactileLabProps) {
  const [activeLookId, setActiveLookId] = useState<string>(TACTILE_LOOKS[0].id);
  const [params, setParams] = useState<TactileParams>(() => ({ ...TACTILE_LOOKS[0].params }));
  const [tab, setTab] = useState<InspectorTab>('looks');

  const activeLook = TACTILE_LOOKS.find((l) => l.id === activeLookId) || TACTILE_LOOKS[0];

  const updateParam = useCallback(
    <K extends keyof TactileParams>(key: K, value: TactileParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleSelectLook = (id: string) => {
    const look = TACTILE_LOOKS.find((l) => l.id === id);
    if (!look) return;
    setActiveLookId(look.id);
    setParams({ ...look.params });
  };

  const isLightBench = params.surface === 'light';

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Main interactive tactile studio bench */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          className="relative w-full min-h-[460px] flex-1 rounded-2xl overflow-hidden border border-white/[0.08] flex items-center justify-center p-6 sm:p-10 transition-colors duration-300"
          style={{
            background: isLightBench
              ? 'radial-gradient(circle at 30% 18%, #e9e9e3 0%, #d4d4cd 55%, #bfbfb7 100%)'
              : 'radial-gradient(circle at 30% 18%, #1d1e25 0%, #101116 58%, #09090d 100%)',
          }}
        >
          {/* Subtle architectural studio dot matrix */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              backgroundImage: isLightBench
                ? 'radial-gradient(rgba(18,18,22,0.16) 1px, transparent 1px)'
                : 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />

          <div className="relative z-10 w-full flex items-center justify-center">
            <TactileHardwareDeck params={params} />
          </div>
        </div>

        {/* Clean component switcher & sound/bench toggles */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'rack', label: 'Console' },
                { id: 'dial', label: 'Dial' },
                { id: 'slider', label: 'Glass Slider' },
                { id: 'keys', label: 'Keys' },
                { id: 'switch', label: 'Pill Switch' },
              ] as Array<{ id: TactileControlType; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => updateParam('control', item.id)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                  params.control === item.id
                    ? 'bg-[#f5f5f7] text-[#09090c]'
                    : 'text-[#8e8e9b] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => updateParam('sound', !params.sound)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                params.sound
                  ? 'bg-white/[0.12] text-white'
                  : 'text-[#8e8e9b] hover:text-white hover:bg-white/[0.05]'
              }`}
              aria-label="Toggle tactile click sound"
            >
              {params.sound ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{params.sound ? 'Click Audio' : 'Muted'}</span>
            </button>

            <button
              type="button"
              onClick={() => updateParam('surface', isLightBench ? 'dark' : 'light')}
              className="px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#b4b4c2] hover:text-white bg-white/[0.05] hover:bg-white/[0.1] transition-colors whitespace-nowrap"
            >
              {isLightBench ? 'Dark Bench' : 'Light Bench'}
            </button>
          </div>
        </div>
      </div>

      {/* Slim calm right inspector */}
      <aside className="w-full lg:w-[320px] shrink-0 rounded-2xl bg-[#111116] border border-white/[0.08] flex flex-col max-h-[680px] overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-white/[0.07]">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setTab('looks')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                tab === 'looks' ? 'bg-white text-[#09090c]' : 'text-[#8e8e9b] hover:text-white'
              }`}
            >
              12 Looks
            </button>
            <button
              type="button"
              onClick={() => setTab('tune')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                tab === 'tune' ? 'bg-white text-[#09090c]' : 'text-[#8e8e9b] hover:text-white'
              }`}
            >
              Fine-tune
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleSelectLook(activeLookId)}
            aria-label="Reset current look"
            className="p-1.5 rounded-md text-[#8e8e9b] hover:text-white hover:bg-white/[0.06] transition-colors"
            title="Reset look"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {tab === 'looks' ? (
            <div className="grid grid-cols-2 gap-2.5">
              {TACTILE_LOOKS.map((look) => {
                const active = activeLookId === look.id;
                return (
                  <button
                    key={look.id}
                    type="button"
                    onClick={() => handleSelectLook(look.id)}
                    className={`text-left p-2.5 rounded-xl border transition-colors ${
                      active
                        ? 'bg-white/[0.09] border-white/[0.32]'
                        : 'bg-white/[0.025] border-white/[0.06] hover:border-white/[0.16]'
                    }`}
                  >
                    <div
                      className="h-9 w-full rounded-lg mb-2 border border-white/15"
                      style={{ background: look.swatch }}
                    />
                    <div className="text-[12px] font-semibold text-[#f5f5f7] leading-tight truncate">
                      {look.name}
                    </div>
                    <div className="text-[10.5px] text-[#8e8e9b] mt-0.5 leading-snug line-clamp-1">
                      {look.note}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Material finish grid */}
              <div className="space-y-1.5">
                <span className="text-[11.5px] font-medium text-[#b4b4c2]">Material finish</span>
                <div className="grid grid-cols-3 gap-1">
                  {FINISH_OPTIONS.map((opt) => {
                    const active = params.finish === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          const light = opt.value === 'aluminum' || opt.value === 'ceramic';
                          setParams((prev) => ({
                            ...prev,
                            finish: opt.value,
                            surface: light ? 'light' : 'dark',
                          }));
                        }}
                        className={`py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                          active
                            ? 'bg-white text-[#09090c]'
                            : 'bg-white/[0.04] text-[#9b9ba8] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11.5px] font-medium text-[#b4b4c2]">LED / accent color</span>
                  <input
                    type="color"
                    value={params.accentColor}
                    onChange={(e) => updateParam('accentColor', e.target.value)}
                    className="w-8 h-6 rounded border border-white/15 bg-transparent cursor-pointer"
                  />
                </div>
                <SliderRow
                  label="Rotary detents"
                  value={params.detents}
                  min={0}
                  max={36}
                  step={2}
                  onChange={(v) => updateParam('detents', v)}
                />
                <SliderRow
                  label="Glass lens zoom"
                  value={params.lensZoom}
                  min={1.15}
                  max={2.0}
                  step={0.05}
                  unit="×"
                  onChange={(v) => updateParam('lensZoom', v)}
                />
                <SliderRow
                  label="Key travel depth"
                  value={params.keyTravel}
                  min={3}
                  max={9}
                  step={1}
                  unit="mm"
                  onChange={(v) => updateParam('keyTravel', v)}
                />
                <SliderRow
                  label="Spring stiffness"
                  value={params.stiffness}
                  min={20}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('stiffness', v)}
                />
                <SliderRow
                  label="Lathe brushing"
                  value={params.machining}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('machining', v)}
                />
                <SliderRow
                  label="Shadow elevation"
                  value={params.elevation}
                  min={15}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('elevation', v)}
                />
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                <SegmentedControl<'light' | 'dark'>
                  label="Studio bench"
                  value={params.surface}
                  options={[
                    { value: 'light', label: 'Light' },
                    { value: 'dark', label: 'Dark' },
                  ]}
                  onChange={(v) => updateParam('surface', v)}
                />
                <ToggleRow
                  label="Engraved scale markings"
                  checked={params.showScale}
                  onChange={(v) => updateParam('showScale', v)}
                />
                <ToggleRow
                  label="Web Audio click feedback"
                  checked={params.sound}
                  onChange={(v) => updateParam('sound', v)}
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildTactileExport(activeLook.name, params, brandName))}
            className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-white/90 text-[#09090c] text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Code2 className="w-4 h-4" />
            <span>Get Single-File Code</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
