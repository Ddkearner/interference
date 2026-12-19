'use client';

import { Code2, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SliderRow } from '@/components/ControlRow';
import { buildIndianExport } from '@/lib/indianExport';
import { INDIAN_LOOKS, type IndianParams } from '@/lib/indianPresets';
import { IndianCraftRenderer } from '@/lib/indianRenderer';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';

interface IndianLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'looks' | 'tune';

export function IndianLab({ brandName, onExport }: IndianLabProps) {
  const [activeLookId, setActiveLookId] = useState<string>(INDIAN_LOOKS[0].id);
  const [params, setParams] = useState<IndianParams>(() => ({ ...INDIAN_LOOKS[0].params }));
  const [tab, setTab] = useState<InspectorTab>('looks');
  const [webglError, setWebglError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<IndianCraftRenderer | null>(null);

  const paramsRef = useRef(params);
  const pointerActiveRef = useRef(false);
  const targetPtrRef = useRef({ x: 0.56, y: 0.42 });
  const currentPtrRef = useRef({ x: 0.56, y: 0.42 });

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  const activeLook = INDIAN_LOOKS.find((l) => l.id === activeLookId) || INDIAN_LOOKS[0];

  const updateParam = useCallback(
    <K extends keyof IndianParams>(key: K, value: IndianParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let renderer: IndianCraftRenderer | null = null;
    try {
      renderer = new IndianCraftRenderer(canvas);
      rendererRef.current = renderer;
      queueMicrotask(() => setWebglError(null));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WebGL2 is unavailable in this browser.';
      queueMicrotask(() => setWebglError(msg));
      return;
    }

    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = Math.max(400, Math.round(rect.width * dpr));
      const nh = Math.max(250, Math.round(rect.height * dpr));
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(stage);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      elapsed += dt;

      if (!pointerActiveRef.current) {
        targetPtrRef.current.x = 0.54 + Math.sin(elapsed * 0.45) * 0.22;
        targetPtrRef.current.y = 0.44 + Math.cos(elapsed * 0.36) * 0.16;
      }

      const lerp = 1 - Math.exp(-dt * 7.5);
      currentPtrRef.current.x += (targetPtrRef.current.x - currentPtrRef.current.x) * lerp;
      currentPtrRef.current.y += (targetPtrRef.current.y - currentPtrRef.current.y) * lerp;

      renderer?.render(paramsRef.current, currentPtrRef.current, elapsed);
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
    const look = INDIAN_LOOKS.find((l) => l.id === id);
    if (!look) return;
    setActiveLookId(look.id);
    setParams({ ...look.params });
  };

  const isLightGround =
    params.mode === 'kasavu-weave';

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Main cultural craft shader canvas */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          ref={stageRef}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            pointerActiveRef.current = true;
            targetPtrRef.current = {
              x: Math.max(0.04, Math.min(0.96, (e.clientX - r.left) / r.width)),
              y: Math.max(0.04, Math.min(0.96, (e.clientY - r.top) / r.height)),
            };
          }}
          onPointerLeave={() => {
            pointerActiveRef.current = false;
          }}
          className="relative w-full aspect-[16/10] min-h-[380px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#140d09] select-none cursor-crosshair"
        >
          <canvas ref={canvasRef} className="w-full h-full block" />

          {/* Optional understated emblem caption */}
          {params.caption.trim() && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
              <div
                className="font-display text-4xl sm:text-6xl font-semibold tracking-tight drop-shadow-2xl"
                style={{ color: isLightGround ? '#1b140d' : '#fff8ec' }}
              >
                {params.caption}
              </div>
              {params.subcaption.trim() && (
                <div
                  className="mt-2 font-mono text-[11px] tracking-[0.26em] uppercase"
                  style={{ color: isLightGround ? 'rgba(27,20,13,0.68)' : 'rgba(255,232,188,0.82)' }}
                >
                  {params.subcaption}
                </div>
              )}
            </div>
          )}

          {webglError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d12]/95 p-6 text-center text-[13.5px] text-[#f87171]">
              {webglError}
            </div>
          )}
        </div>

        {/* Clean heritage caption line */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 text-[12.5px] text-[#a4a4b0]">
            <span className="font-medium text-[#f5f5f7]">{activeLook.name}</span>
            <span className="text-[#5d5d6b]">·</span>
            <span>{activeLook.craft}</span>
            <span className="text-[#5d5d6b]">·</span>
            <span>{activeLook.region}</span>
          </div>

          <input
            type="text"
            value={params.caption}
            onChange={(e) => updateParam('caption', e.target.value)}
            placeholder="Optional title (e.g. कला)…"
            aria-label="Optional overlay emblem"
            className="w-48 px-3 py-1 rounded-lg bg-[#15151c] border border-white/[0.1] text-[12px] text-white placeholder:text-[#6f6f7c] focus:outline-none focus:border-white/[0.32]"
          />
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
              12 Crafts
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
            aria-label="Reset current craft look"
            className="p-1.5 rounded-md text-[#8e8e9b] hover:text-white hover:bg-white/[0.06] transition-colors"
            title="Reset look"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {tab === 'looks' ? (
            <div className="grid grid-cols-2 gap-2.5">
              {INDIAN_LOOKS.map((look) => {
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
                    <div className="text-[10.5px] text-[#8e8e9b] mt-0.5 truncate">
                      {look.region}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3">
                <SliderRow
                  label="Symmetry folds"
                  value={params.symmetry}
                  min={4}
                  max={16}
                  step={2}
                  onChange={(v) => updateParam('symmetry', v)}
                />
                <SliderRow
                  label="Pattern density"
                  value={params.density}
                  min={15}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('density', v)}
                />
                <SliderRow
                  label="Gold / brass shimmer"
                  value={params.shimmer}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('shimmer', v)}
                />
                <SliderRow
                  label="Lamp / sunlight warmth"
                  value={params.warmth}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('warmth', v)}
                />
                <SliderRow
                  label="Motion speed"
                  value={params.speed}
                  min={0.1}
                  max={2.0}
                  step={0.05}
                  unit="×"
                  onChange={(v) => updateParam('speed', v)}
                />
              </div>

              <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['bgColor', 'Ground'],
                      ['primaryColor', 'Pigment'],
                      ['accentColor', 'Gold / Glow'],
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
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildIndianExport(activeLook.name, params, brandName))}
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
