'use client';

import { Code2, Gauge, Pause, Play, RotateCcw } from 'lucide-react';
import { useCallback, useState } from 'react';
import { SegmentedControl, SliderRow } from '@/components/ControlRow';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { buildSmearExport } from '@/lib/smearExport';
import {
  SMEAR_CONTEXTS,
  SMEAR_VARIANTS,
  type SmearContext,
  type SmearEasing,
  type SmearParams,
} from '@/lib/smearPresets';
import { SmearStage } from './SmearStage';

interface SmearLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'variants' | 'tune';

export function SmearLab({ brandName, onExport }: SmearLabProps) {
  const [activeId, setActiveId] = useState<string>(SMEAR_VARIANTS[0].id);
  const [params, setParams] = useState<SmearParams>(() => ({ ...SMEAR_VARIANTS[0].params }));
  const [context, setContext] = useState<SmearContext>(SMEAR_VARIANTS[0].defaultContext);
  const [slowMo, setSlowMo] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [tab, setTab] = useState<InspectorTab>('variants');

  const activeVariant = SMEAR_VARIANTS.find((v) => v.id === activeId) || SMEAR_VARIANTS[0];

  const updateParam = useCallback(
    <K extends keyof SmearParams>(key: K, value: SmearParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleSelectVariant = (id: string) => {
    const v = SMEAR_VARIANTS.find((x) => x.id === id);
    if (!v) return;
    setActiveId(v.id);
    setParams({ ...v.params });
    setContext(v.defaultContext);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Main soothing 120Hz viewport */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          className="relative w-full min-h-[540px] flex-1 rounded-2xl overflow-hidden border border-white/[0.08] flex items-center justify-center p-5 sm:p-8"
          style={{
            background:
              'radial-gradient(circle at 50% 18%, #1d1e28 0%, #101116 58%, #09090d 100%)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
          <div className="relative z-10 w-full flex items-center justify-center">
            <SmearStage
              params={params}
              context={context}
              slowMo={slowMo}
              autoPlay={autoPlay}
              brandName={brandName}
            />
          </div>
        </div>

        {/* Clean playback & context bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoPlay((a) => !a)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                autoPlay
                  ? 'bg-[#f5f5f7] text-[#09090c]'
                  : 'bg-white/[0.06] text-[#a4a4b0] hover:text-white hover:bg-white/[0.12]'
              }`}
            >
              {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{autoPlay ? 'Pause' : 'Auto'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSlowMo((s) => !s)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                slowMo
                  ? 'bg-[#f08a6c] text-[#09090c]'
                  : 'bg-white/[0.06] text-[#a4a4b0] hover:text-white hover:bg-white/[0.12]'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>{slowMo ? '0.35× Slow-Mo' : '1× Speed'}</span>
            </button>

            <span className="ml-1 text-[11.5px] text-[#7c7c8c] hidden sm:inline">
              {context === 'carousel' ? 'Flick card or press arrows' : 'Switch frames to feel optical settle'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {SMEAR_CONTEXTS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setContext(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                  context === opt.id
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
              onClick={() => setTab('variants')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                tab === 'variants' ? 'bg-white text-[#09090c]' : 'text-[#8e8e9b] hover:text-white'
              }`}
            >
              12 Variants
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
            onClick={() => handleSelectVariant(activeId)}
            aria-label="Reset current variant"
            className="p-1.5 rounded-md text-[#8e8e9b] hover:text-white hover:bg-white/[0.06] transition-colors"
            title="Reset variant"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {tab === 'variants' ? (
            <div className="grid grid-cols-2 gap-2.5">
              {SMEAR_VARIANTS.map((v) => {
                const active = activeId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectVariant(v.id)}
                    className={`text-left p-2.5 rounded-xl border transition-colors ${
                      active
                        ? 'bg-white/[0.09] border-white/[0.32]'
                        : 'bg-white/[0.025] border-white/[0.06] hover:border-white/[0.16]'
                    }`}
                  >
                    <div
                      className="h-9 w-full rounded-lg mb-2 border border-white/15"
                      style={{ background: v.swatch }}
                    />
                    <div className="text-[12px] font-semibold text-[#f5f5f7] leading-tight truncate">
                      {v.name}
                    </div>
                    <div className="text-[10.5px] text-[#8e8e9b] mt-0.5 leading-snug line-clamp-1">
                      {v.note}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <SegmentedControl<SmearEasing>
                label="Settle curve"
                value={params.easing}
                options={[
                  { value: 'silk', label: 'Silk' },
                  { value: 'cinematic', label: 'Cinema' },
                  { value: 'spring', label: 'Spring' },
                  { value: 'crisp', label: 'Crisp' },
                ]}
                onChange={(v) => updateParam('easing', v)}
              />

              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  Directional Optics
                </div>
                <SliderRow
                  label="Duration"
                  value={params.durationMs}
                  min={280}
                  max={1200}
                  step={20}
                  unit="ms"
                  onChange={(v) => updateParam('durationMs', v)}
                />
                <SliderRow
                  label="Peak blur"
                  value={params.blurAmount}
                  min={0}
                  max={40}
                  unit="px"
                  onChange={(v) => updateParam('blurAmount', v)}
                />
                <SliderRow
                  label="Axis anisotropy"
                  value={params.anisotropy}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('anisotropy', v)}
                />
                <SliderRow
                  label="Travel distance"
                  value={params.travelPx}
                  min={0}
                  max={260}
                  step={5}
                  unit="px"
                  onChange={(v) => updateParam('travelPx', v)}
                />
                <SliderRow
                  label="Zoom focus pull"
                  value={params.zoomDepth}
                  min={0}
                  max={25}
                  unit="%"
                  onChange={(v) => updateParam('zoomDepth', v)}
                />
              </div>

              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  Shutter &amp; Feel
                </div>
                <SliderRow
                  label="Shutter ghosts"
                  value={params.ghostCount}
                  min={0}
                  max={5}
                  onChange={(v) => updateParam('ghostCount', v)}
                />
                {params.ghostCount > 0 && (
                  <SliderRow
                    label="Shutter spread"
                    value={params.shutterAngle}
                    min={10}
                    max={100}
                    unit="%"
                    onChange={(v) => updateParam('shutterAngle', v)}
                  />
                )}
                <SliderRow
                  label="Velocity stretch"
                  value={params.stretch}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('stretch', v)}
                />
                <SliderRow
                  label="Chromatic slip"
                  value={params.chromatic}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('chromatic', v)}
                />
                <SliderRow
                  label="Mid-motion bloom"
                  value={params.bloom}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('bloom', v)}
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildSmearExport(activeVariant.name, params, brandName))}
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
