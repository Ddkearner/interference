'use client';

import { Code2, Eraser, Pause, Play, RotateCcw, Wind } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SegmentedControl, SliderRow, ToggleRow } from '@/components/ControlRow';
import { buildFluidExport } from '@/lib/fluidExport';
import {
  FLUID_LOOKS,
  type FluidParams,
  type FluidRenderMode,
} from '@/lib/fluidPresets';
import { FluidRenderer } from '@/lib/fluidRenderer';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';

interface FluidLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'looks' | 'tune';

const MODE_OPTIONS: Array<{ value: FluidRenderMode; label: string }> = [
  { value: 'chrome', label: 'Chrome' },
  { value: 'ink', label: 'Ink' },
  { value: 'oil', label: 'Oil' },
  { value: 'silk', label: 'Silk' },
  { value: 'refract', label: 'Water' },
];

export function FluidLab({ brandName, onExport }: FluidLabProps) {
  const [activeLookId, setActiveLookId] = useState<string>(FLUID_LOOKS[0].id);
  const [params, setParams] = useState<FluidParams>(() => ({ ...FLUID_LOOKS[0].params }));
  const [tab, setTab] = useState<InspectorTab>('looks');
  const [webglError, setWebglError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<FluidRenderer | null>(null);

  const paramsRef = useRef(params);
  const prevPointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });
  const colorIdxRef = useRef(0);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  const activeLook = FLUID_LOOKS.find((l) => l.id === activeLookId) || FLUID_LOOKS[0];

  const updateParam = useCallback(
    <K extends keyof FluidParams>(key: K, value: FluidParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // Initialize real WebGL2 Navier-Stokes fluid solver + 60/120fps loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const nextW = Math.max(360, Math.round(rect.width * dpr));
      const nextH = Math.max(240, Math.round(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };
    syncSize();

    let renderer: FluidRenderer | null = null;
    try {
      renderer = new FluidRenderer(canvas, 128, 512);
      rendererRef.current = renderer;
      queueMicrotask(() => setWebglError(null));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WebGL2 is unavailable in this browser.';
      queueMicrotask(() => setWebglError(msg));
      return;
    }

    // Immediate opening swirl burst so the canvas looks sculpted on frame 1
    renderer.burst(paramsRef.current);

    const ro = new ResizeObserver(syncSize);
    ro.observe(stage);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.025, Math.max(0.004, (now - prev) / 1000));
      prev = now;
      elapsed += dt;

      const p = paramsRef.current;
      const colors = [p.colorA, p.colorB, p.colorC];
      const sub = p.mode === 'ink';

      if (p.autoSwirl) {
        // Two gentle opposing emitters creating natural S-curve eddies
        const ax = 0.5 + Math.sin(elapsed * 0.68) * 0.31;
        const ay = 0.5 + Math.cos(elapsed * 1.06) * 0.24;
        const adx = Math.cos(elapsed * 0.68) * p.force * 2.5;
        const ady = -Math.sin(elapsed * 1.06) * p.force * 2.5;
        renderer?.splat(
          ax,
          ay,
          adx,
          ady,
          colors[Math.floor(elapsed * 0.7) % 3],
          p.splatRadius * 0.9,
          1,
          sub
        );
      }

      renderer?.step(p, dt);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, []);

  const handleSelectLook = (id: string) => {
    const look = FLUID_LOOKS.find((l) => l.id === id);
    if (!look) return;
    setActiveLookId(look.id);
    setParams({ ...look.params });
    const r = rendererRef.current;
    if (r) {
      r.clear();
      r.burst(look.params);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = 1 - (e.clientY - rect.top) / rect.height;

    const prev = prevPointerRef.current;
    if (prev.active) {
      const dx = (x - prev.x) * paramsRef.current.force * 36;
      const dy = (y - prev.y) * paramsRef.current.force * 36;
      const colors = [paramsRef.current.colorA, paramsRef.current.colorB, paramsRef.current.colorC];
      const col = colors[colorIdxRef.current % 3];
      if (Math.hypot(dx, dy) > 2) {
        colorIdxRef.current += 1;
      }
      renderer.splat(
        x,
        y,
        dx,
        dy,
        col,
        paramsRef.current.splatRadius,
        1,
        paramsRef.current.mode === 'ink'
      );
    }
    prevPointerRef.current = { x, y, active: true };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = 1 - (e.clientY - rect.top) / rect.height;
    const angle = Math.random() * Math.PI * 2;
    renderer.splat(
      x,
      y,
      Math.cos(angle) * paramsRef.current.force * 16,
      Math.sin(angle) * paramsRef.current.force * 16,
      paramsRef.current.colorA,
      paramsRef.current.splatRadius * 1.4,
      1,
      paramsRef.current.mode === 'ink'
    );
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Live Fluid Canvas + crisp optional typography overlay */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerLeave={() => {
            prevPointerRef.current.active = false;
          }}
          className="relative w-full aspect-[16/10] min-h-[380px] rounded-2xl overflow-hidden border border-white/[0.08] select-none cursor-crosshair touch-none"
          style={{ background: params.bgColor }}
        >
          <canvas ref={canvasRef} className="w-full h-full block" />

          {/* Clean editorial typography floating seamlessly over fluid */}
          {params.showText && (
            <div
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-8 transition-colors duration-300"
              style={{
                color: params.lightTheme ? 'rgba(17,17,22,0.92)' : 'rgba(248,248,252,0.94)',
                textShadow: params.lightTheme
                  ? '0 1px 16px rgba(255,255,255,0.45)'
                  : '0 2px 24px rgba(0,0,0,0.42)',
              }}
            >
              <h2 className="font-display text-[36px] sm:text-[54px] font-bold tracking-tight leading-[0.98] text-balance">
                {params.headline}
              </h2>
              <p className="mt-3 text-[14px] sm:text-[15.5px] opacity-75 max-w-md">
                {params.subline}
              </p>
            </div>
          )}

          {webglError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d12]/95 p-6 text-center text-[13.5px] text-[#f87171]">
              {webglError}
            </div>
          )}
        </div>

        {/* Minimal bottom controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => rendererRef.current?.burst(paramsRef.current)}
              className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-white/[0.08] hover:bg-white/[0.14] text-[#f5f5f7] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Swirl burst</span>
            </button>
            <button
              type="button"
              onClick={() => rendererRef.current?.clear()}
              className="px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#8e8e9b] hover:text-white hover:bg-white/[0.05] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={() => updateParam('showText', !params.showText)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                params.showText
                  ? 'bg-[#f5f5f7] text-[#09090c]'
                  : 'text-[#8e8e9b] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              Typography
            </button>
          </div>

          <div className="flex items-center gap-3 text-[12px] text-[#8e8e9b]">
            <span>Drag to swirl · Click to pulse</span>
            <button
              type="button"
              onClick={() => updateParam('autoSwirl', !params.autoSwirl)}
              className="p-1.5 rounded-md hover:bg-white/[0.08] text-[#dcdce4] transition-colors"
              aria-label={params.autoSwirl ? 'Pause auto swirl' : 'Play auto swirl'}
              title={params.autoSwirl ? 'Pause auto swirl' : 'Play auto swirl'}
            >
              {params.autoSwirl ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Calm slim right inspector */}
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
              {FLUID_LOOKS.map((look) => {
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
              {/* Surface Material Mode */}
              <div className="space-y-1.5">
                <span className="text-[11.5px] font-medium text-[#b4b4c2]">Material shader</span>
                <div className="grid grid-cols-5 gap-1">
                  {MODE_OPTIONS.map((opt) => {
                    const active = params.mode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateParam('mode', opt.value)}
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

              {/* Palette Colors */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-white/[0.06]">
                {(
                  [
                    ['bgColor', 'Paper'],
                    ['colorA', 'Ink 1'],
                    ['colorB', 'Ink 2'],
                    ['colorC', 'Ink 3'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex flex-col items-center gap-1 text-[10.5px] text-[#8e8e9b]">
                    <input
                      type="color"
                      value={params[key]}
                      onChange={(e) => updateParam(key, e.target.value)}
                      className="w-full h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                <SliderRow
                  label="Swirl curl"
                  value={params.curl}
                  min={0}
                  max={60}
                  onChange={(v) => updateParam('curl', v)}
                />
                <SliderRow
                  label="Pointer force"
                  value={params.force}
                  min={20}
                  max={120}
                  onChange={(v) => updateParam('force', v)}
                />
                <SliderRow
                  label="Brush radius"
                  value={params.splatRadius}
                  min={0.12}
                  max={1.1}
                  step={0.02}
                  onChange={(v) => updateParam('splatRadius', v)}
                />
                <SliderRow
                  label="Ink persistence"
                  value={params.dyeDissipation}
                  min={0.93}
                  max={0.998}
                  step={0.001}
                  onChange={(v) => updateParam('dyeDissipation', v)}
                />
                <SliderRow
                  label="Flow glide"
                  value={params.velocityDissipation}
                  min={0.92}
                  max={0.998}
                  step={0.001}
                  onChange={(v) => updateParam('velocityDissipation', v)}
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                <SliderRow
                  label="Surface relief"
                  value={params.relief}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('relief', v)}
                />
                <SliderRow
                  label="Specular shine"
                  value={params.specular}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('specular', v)}
                />
                <SliderRow
                  label="Iridescence"
                  value={params.iridescence}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('iridescence', v)}
                />
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                <SegmentedControl<'light' | 'dark'>
                  label="Overlay text color"
                  value={params.lightTheme ? 'dark' : 'light'}
                  options={[
                    { value: 'light', label: 'White' },
                    { value: 'dark', label: 'Charcoal' },
                  ]}
                  onChange={(v) => updateParam('lightTheme', v === 'dark')}
                />
                <ToggleRow
                  label="Show headline"
                  checked={params.showText}
                  onChange={(v) => updateParam('showText', v)}
                />
                {params.showText && (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={params.headline}
                      onChange={(e) => updateParam('headline', e.target.value)}
                      placeholder="Headline"
                      className="w-full px-3 py-1.5 rounded-lg bg-[#09090d] border border-white/[0.1] text-[12px] text-[#f5f5f7] focus:outline-none focus:border-white/30"
                    />
                    <input
                      type="text"
                      value={params.subline}
                      onChange={(e) => updateParam('subline', e.target.value)}
                      placeholder="Subtitle"
                      className="w-full px-3 py-1.5 rounded-lg bg-[#09090d] border border-white/[0.1] text-[12px] text-[#f5f5f7] focus:outline-none focus:border-white/30"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildFluidExport(activeLook.name, params, brandName))}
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
