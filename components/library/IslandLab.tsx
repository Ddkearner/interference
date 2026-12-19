'use client';

import { Code2, Pause, Play, RotateCcw } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { SegmentedControl, SliderRow, ToggleRow } from '@/components/ControlRow';
import { buildIslandExport } from '@/lib/islandExport';
import {
  ISLAND_LOOKS,
  ISLAND_STATE_META,
  type IslandBackdrop,
  type IslandParams,
  type IslandSizeScale,
  type IslandStateId,
} from '@/lib/islandPresets';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { DynamicIsland } from './DynamicIsland';

interface IslandLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'looks' | 'tune';

const TOUR_SEQUENCE: IslandStateId[] = ['idle', 'upload', 'success', 'timer', 'error', 'call'];

export function IslandLab({ brandName, onExport }: IslandLabProps) {
  const [activeLookId, setActiveLookId] = useState<string>(ISLAND_LOOKS[0].id);
  const [params, setParams] = useState<IslandParams>(() => ({ ...ISLAND_LOOKS[0].params }));
  const [state, setState] = useState<IslandStateId>('timer');
  const [backdrop, setBackdrop] = useState<IslandBackdrop>('bench');
  const [autoTour, setAutoTour] = useState(false);
  const [tab, setTab] = useState<InspectorTab>('looks');

  const activeLook = ISLAND_LOOKS.find((l) => l.id === activeLookId) || ISLAND_LOOKS[0];

  const updateParam = useCallback(
    <K extends keyof IslandParams>(key: K, value: IslandParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  useEffect(() => {
    if (!autoTour) return;
    const id = setInterval(() => {
      setState((prev) => {
        const idx = TOUR_SEQUENCE.indexOf(prev);
        return TOUR_SEQUENCE[(idx + 1) % TOUR_SEQUENCE.length];
      });
    }, 2200);
    return () => clearInterval(id);
  }, [autoTour]);

  const handleSelectLook = (id: string) => {
    const look = ISLAND_LOOKS.find((l) => l.id === id);
    if (!look) return;
    setActiveLookId(look.id);
    setParams({ ...look.params });
    if (look.id === 'frosted-glass' || look.id === 'airy-expanded') {
      setBackdrop('photo');
    }
  };

  const isLightPill = params.surface === 'light';

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Main real-context interactive stage */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          className="relative w-full min-h-[460px] flex-1 rounded-2xl overflow-hidden border border-white/[0.08] flex items-center justify-center p-6 sm:p-10 transition-colors duration-300"
          style={{
            background:
              backdrop === 'bench'
                ? isLightPill
                  ? 'radial-gradient(circle at 30% 20%, #f1f0eb 0%, #deddd6 60%, #cac9c1 100%)'
                  : 'radial-gradient(circle at 30% 20%, #1d1e25 0%, #101116 60%, #09090d 100%)'
                : '#0b0c10',
          }}
        >
          {/* Real photography backdrop to inspect glass translucency */}
          {backdrop === 'photo' && (
            <>
              <Image
                src="/assets/images/glass_bg_architecture.jpg"
                alt=""
                fill
                className="object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-black/18" />
            </>
          )}

          {/* Subtle clean studio bench dot grid */}
          {backdrop === 'bench' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                backgroundImage: isLightPill
                  ? 'radial-gradient(rgba(18,18,22,0.16) 1px, transparent 1px)'
                  : 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />
          )}

          {/* Realistic Mobile Frame preview */}
          {backdrop === 'mobile' && (
            <div className="relative z-10 w-full max-w-[390px] h-[390px] rounded-[42px] bg-[#14151a] border border-white/[0.14] shadow-2xl overflow-hidden flex flex-col pt-5 px-5 pb-6">
              <div className="flex justify-center min-h-[96px] items-start pt-1">
                <DynamicIsland
                  params={params}
                  state={state}
                  onStateChange={(s) => {
                    setAutoTour(false);
                    setState(s);
                  }}
                />
              </div>
              <div className="mt-4 space-y-3 flex-1">
                <div className="h-24 rounded-2xl bg-white/[0.05] border border-white/[0.06] p-4 flex flex-col justify-between">
                  <div className="w-24 h-2.5 rounded-full bg-white/15" />
                  <div className="w-40 h-2 rounded-full bg-white/10" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-20 rounded-2xl bg-white/[0.04] border border-white/[0.06]" />
                  <div className="h-20 rounded-2xl bg-white/[0.04] border border-white/[0.06]" />
                </div>
                <div className="h-14 rounded-2xl bg-white/[0.03] border border-white/[0.05]" />
              </div>
            </div>
          )}

          {/* Realistic Web SaaS Navbar preview */}
          {backdrop === 'navbar' && (
            <div className="relative z-10 w-full max-w-[780px] h-[340px] rounded-2xl bg-[#111218] border border-white/[0.1] shadow-2xl overflow-hidden flex flex-col">
              <div className="h-16 px-5 border-b border-white/[0.08] flex items-center justify-between gap-4 relative">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-white/85 shrink-0">
                  <span className="w-5 h-5 rounded-md bg-white/15" />
                  <span>Workspace</span>
                </div>
                <div className="absolute left-1/2 top-3 -translate-x-1/2 z-20">
                  <DynamicIsland
                    params={params}
                    state={state}
                    onStateChange={(s) => {
                      setAutoTour(false);
                      setState(s);
                    }}
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="w-7 h-7 rounded-full bg-white/10" />
                </div>
              </div>
              <div className="p-6 grid grid-cols-3 gap-4 flex-1">
                <div className="col-span-2 rounded-xl bg-white/[0.03] border border-white/[0.06]" />
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.06]" />
              </div>
            </div>
          )}

          {/* Centered standalone island for Bench and Photo modes */}
          {(backdrop === 'bench' || backdrop === 'photo') && (
            <div className="relative z-10 flex items-center justify-center min-h-[120px]">
              <DynamicIsland
                params={params}
                state={state}
                onStateChange={(s) => {
                  setAutoTour(false);
                  setState(s);
                }}
              />
            </div>
          )}
        </div>

        {/* Clean state trigger bar + backdrop selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {ISLAND_STATE_META.map((item) => {
              const active = state === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAutoTour(false);
                    setState(item.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#f5f5f7] text-[#09090c]'
                      : 'bg-white/[0.05] text-[#a4a4b0] hover:text-white hover:bg-white/[0.1]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setAutoTour((a) => !a)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                autoTour
                  ? 'bg-[#f08a6c] text-[#09090c]'
                  : 'bg-white/[0.05] text-[#a4a4b0] hover:text-white hover:bg-white/[0.1]'
              }`}
              title="Automatically cycle through every state"
            >
              {autoTour ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{autoTour ? 'Stop' : 'Auto'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {(
              [
                { id: 'bench', label: 'Bench' },
                { id: 'mobile', label: 'Mobile' },
                { id: 'navbar', label: 'Navbar' },
                { id: 'photo', label: 'Photo' },
              ] as Array<{ id: IslandBackdrop; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBackdrop(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                  backdrop === opt.id
                    ? 'bg-white/[0.15] text-white'
                    : 'text-[#8e8e9b] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {opt.label}
              </button>
            ))}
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
              {ISLAND_LOOKS.map((look) => {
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
              {/* Spring Physics */}
              <div className="space-y-3">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  Spring Physics
                </div>
                <SliderRow
                  label="Stiffness"
                  value={params.stiffness}
                  min={160}
                  max={520}
                  step={10}
                  onChange={(v) => updateParam('stiffness', v)}
                />
                <SliderRow
                  label="Damping"
                  value={params.damping}
                  min={14}
                  max={44}
                  onChange={(v) => updateParam('damping', v)}
                />
                <SliderRow
                  label="Mass"
                  value={params.mass}
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  onChange={(v) => updateParam('mass', v)}
                />
                <SliderRow
                  label="Content crossfade blur"
                  value={params.contentBlur}
                  min={0}
                  max={10}
                  unit="px"
                  onChange={(v) => updateParam('contentBlur', v)}
                />
              </div>

              {/* Liquid Split & Scale */}
              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <SegmentedControl<IslandSizeScale>
                  label="Scale"
                  value={params.size}
                  options={[
                    { value: 'compact', label: 'Compact' },
                    { value: 'standard', label: 'Default' },
                    { value: 'roomy', label: 'Roomy' },
                  ]}
                  onChange={(v) => updateParam('size', v)}
                />
                <ToggleRow
                  label="Gooey liquid split bubble"
                  checked={params.gooSplit}
                  onChange={(v) => updateParam('gooSplit', v)}
                />
                {params.gooSplit && (
                  <SliderRow
                    label="Split gap"
                    value={params.splitGap}
                    min={6}
                    max={24}
                    unit="px"
                    onChange={(v) => updateParam('splitGap', v)}
                  />
                )}
              </div>

              {/* Material & Colors */}
              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['pillColor', 'Surface'],
                      ['inkColor', 'Text'],
                      ['accentColor', 'Accent'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex flex-col gap-1 text-[10.5px] text-[#8e8e9b]">
                      <span>{label}</span>
                      <input
                        type="color"
                        value={params[key]}
                        onChange={(e) => updateParam(key, e.target.value)}
                        className="w-full h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
                <SliderRow
                  label="Rim highlight"
                  value={params.rimStrength}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('rimStrength', v)}
                />
                <SliderRow
                  label="Shadow depth"
                  value={params.shadowStrength}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('shadowStrength', v)}
                />
              </div>

              {/* Editable copy */}
              <div className="space-y-2 pt-3 border-t border-white/[0.06]">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  State Copy
                </div>
                {(
                  [
                    ['idleLabel', 'Idle'],
                    ['uploadLabel', 'Upload file'],
                    ['successLabel', 'Success'],
                    ['errorLabel', 'Error'],
                    ['callLabel', 'Expanded'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex flex-col gap-1 text-[10.5px] text-[#8e8e9b]">
                    <span>{label}</span>
                    <input
                      type="text"
                      value={params[key]}
                      onChange={(e) => updateParam(key, e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#15151c] border border-white/[0.1] text-[12px] text-white focus:outline-none focus:border-white/[0.3]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildIslandExport(activeLook.name, params, brandName))}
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
