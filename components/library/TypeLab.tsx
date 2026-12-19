'use client';

import { Code2, Pause, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SegmentedControl, SliderRow, ToggleRow } from '@/components/ControlRow';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { buildTypeExport } from '@/lib/typeExport';
import {
  TYPE_CATEGORIES,
  TYPE_LOOKS,
  type TypeCategory,
  type TypeEffectMode,
  type TypeFontStyle,
  type TypeParams,
} from '@/lib/typePresets';
import { OpticalTypeRenderer } from '@/lib/typeRenderer';

interface TypeLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'looks' | 'tune';

const MODE_OPTIONS: Array<{ value: TypeEffectMode; label: string }> = [
  { value: 'glass-bands', label: 'Glass' },
  { value: 'wave-ripple', label: 'Wave' },
  { value: 'halftone-mask', label: 'Halftone' },
  { value: 'ink-stroke', label: 'Ink Draw' },
  { value: 'slit-echo', label: 'Slit' },
  { value: 'prism-split', label: 'Prism' },
  { value: 'magnify-lens', label: 'Loupe' },
  { value: 'bayer-dither', label: 'Bayer' },
  { value: 'heat-shimmer', label: 'Heat' },
  { value: 'louver-slice', label: 'Louvers' },
];

export function TypeLab({ brandName, onExport }: TypeLabProps) {
  const [activeLookId, setActiveLookId] = useState<string>(TYPE_LOOKS[0].id);
  const [category, setCategory] = useState<TypeCategory>('All');
  const [params, setParams] = useState<TypeParams>(() => ({
    ...TYPE_LOOKS[0].params,
    text: 'Interference',
    subtext: `BY ${(brandName || 'DEEPAK').toUpperCase()}`,
  }));
  const [isPlaying, setIsPlaying] = useState(true);
  const [progressUi, setProgressUi] = useState(0.65);
  const [tab, setTab] = useState<InspectorTab>('looks');
  const [webglError, setWebglError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<OpticalTypeRenderer | null>(null);

  const paramsRef = useRef(params);
  const isPlayingRef = useRef(isPlaying);
  const progressRef = useRef(0.68);
  const pointerActiveRef = useRef(false);
  const targetPtrRef = useRef({ x: 0.5, y: 0.5 });
  const currentPtrRef = useRef({ x: 0.5, y: 0.5 });
  const lastUiRef = useRef(0);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const activeLook = TYPE_LOOKS.find((l) => l.id === activeLookId) || TYPE_LOOKS[0];

  const filteredLooks = useMemo(() => {
    if (category === 'All') return TYPE_LOOKS;
    return TYPE_LOOKS.filter((l) => l.category === category);
  }, [category]);

  const updateParam = useCallback(
    <K extends keyof TypeParams>(key: K, value: TypeParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let renderer: OpticalTypeRenderer | null = null;
    try {
      renderer = new OpticalTypeRenderer(canvas);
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
      const p = paramsRef.current;

      if (isPlayingRef.current && p.autoAnimate) {
        elapsed += dt * Math.max(p.speed, 0.05);
        const cycle = (elapsed % 3.8) / 3.8;
        progressRef.current = 0.5 - 0.5 * Math.cos(cycle * Math.PI * 2);
      }

      if (!pointerActiveRef.current) {
        targetPtrRef.current.x = 0.5 + Math.sin(elapsed * 0.65) * 0.28;
        targetPtrRef.current.y = 0.5 + Math.cos(elapsed * 0.45) * 0.14;
      }

      const lerp = 1 - Math.exp(-dt * 10);
      currentPtrRef.current.x += (targetPtrRef.current.x - currentPtrRef.current.x) * lerp;
      currentPtrRef.current.y += (targetPtrRef.current.y - currentPtrRef.current.y) * lerp;

      renderer?.render(p, currentPtrRef.current, elapsed, progressRef.current);

      if (now - lastUiRef.current > 45) {
        lastUiRef.current = now;
        setProgressUi(progressRef.current);
      }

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
    const look = TYPE_LOOKS.find((l) => l.id === id);
    if (!look) return;
    setActiveLookId(look.id);
    setParams((prev) => ({
      ...look.params,
      text: prev.text,
      subtext: prev.subtext,
    }));
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Main optical typography viewport */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          ref={stageRef}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            pointerActiveRef.current = true;
            targetPtrRef.current = {
              x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
              y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
            };
          }}
          onPointerLeave={() => {
            pointerActiveRef.current = false;
          }}
          className="relative w-full aspect-[16/10] min-h-[380px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#09090d] select-none cursor-crosshair"
        >
          <canvas ref={canvasRef} className="w-full h-full block" />

          {webglError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d12]/95 p-6 text-center text-[13.5px] text-[#f87171]">
              {webglError}
            </div>
          )}
        </div>

        {/* Clean inline headline editor + playback scrubber */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <input
              type="text"
              value={params.text}
              onChange={(e) => updateParam('text', e.target.value)}
              placeholder="Type your headline…"
              aria-label="Headline text"
              className="w-44 sm:w-52 px-3 py-1.5 rounded-lg bg-[#15151c] border border-white/[0.1] text-[12.5px] text-white placeholder:text-[#6f6f7c] focus:outline-none focus:border-white/[0.32]"
            />
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="p-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white transition-colors shrink-0"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.005}
              value={progressUi}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                progressRef.current = v;
                setProgressUi(v);
                setIsPlaying(false);
              }}
              aria-label="Effect progress"
              className="studio-slider flex-1 min-w-[80px]"
            />
          </div>

          <div className="text-[12px] text-[#8e8e9b] whitespace-nowrap shrink-0">
            {TYPE_LOOKS.length} looks · {activeLook.name}
          </div>
        </div>
      </div>

      {/* Slim calm right inspector */}
      <aside className="w-full lg:w-[340px] shrink-0 rounded-2xl bg-[#111116] border border-white/[0.08] flex flex-col max-h-[680px] overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-white/[0.07]">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setTab('looks')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                tab === 'looks' ? 'bg-white text-[#09090c]' : 'text-[#8e8e9b] hover:text-white'
              }`}
            >
              {TYPE_LOOKS.length} Looks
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

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'looks' ? (
            <>
              <div className="flex flex-wrap gap-1">
                {TYPE_CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#09090c]'
                          : 'bg-white/[0.05] text-[#9b9ba8] hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {filteredLooks.map((look) => {
                  const active = activeLookId === look.id;
                  return (
                    <button
                      key={look.id}
                      type="button"
                      onClick={() => handleSelectLook(look.id)}
                      className={`text-left p-2 rounded-xl border transition-colors ${
                        active
                          ? 'bg-white/[0.09] border-white/[0.34]'
                          : 'bg-white/[0.025] border-white/[0.06] hover:border-white/[0.16]'
                      }`}
                    >
                      <div
                        className="h-8 w-full rounded-lg mb-1.5 border border-white/15"
                        style={{ background: look.swatch }}
                      />
                      <div className="text-[11.5px] font-semibold text-[#f5f5f7] leading-tight truncate">
                        {look.name}
                      </div>
                      <div className="text-[10px] text-[#8e8e9b] mt-0.5 truncate">
                        {look.category}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {/* Shader engine grid */}
              <div className="space-y-1.5">
                <span className="text-[11.5px] font-medium text-[#b4b4c2]">Shader engine</span>
                <div className="grid grid-cols-5 gap-1">
                  {MODE_OPTIONS.map((opt) => {
                    const active = params.mode === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateParam('mode', opt.value)}
                        className={`py-1.5 rounded-md text-[10px] font-medium transition-colors ${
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

              <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                <input
                  type="text"
                  value={params.subtext}
                  onChange={(e) => updateParam('subtext', e.target.value)}
                  placeholder="Optional subline…"
                  aria-label="Subline text"
                  className="w-full px-3 py-1.5 rounded-lg bg-[#15151c] border border-white/[0.1] text-[12px] text-white placeholder:text-[#6f6f7c] focus:outline-none focus:border-white/[0.3]"
                />
                <SegmentedControl<TypeFontStyle>
                  label="Typeface"
                  value={params.font}
                  options={[
                    { value: 'sans', label: 'Sans' },
                    { value: 'serif', label: 'Serif' },
                    { value: 'mono', label: 'Mono' },
                  ]}
                  onChange={(v) => updateParam('font', v)}
                />
                <ToggleRow
                  label="Uppercase display"
                  checked={params.uppercase}
                  onChange={(v) => updateParam('uppercase', v)}
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                <SliderRow
                  label="Distortion strength"
                  value={params.intensity}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('intensity', v)}
                />
                <SliderRow
                  label="Band / dot density"
                  value={params.density}
                  min={4}
                  max={48}
                  onChange={(v) => updateParam('density', v)}
                />
                <SliderRow
                  label="Chromatic split"
                  value={params.chromatic}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('chromatic', v)}
                />
                <SliderRow
                  label="Angle"
                  value={params.angle}
                  min={0}
                  max={360}
                  unit="°"
                  onChange={(v) => updateParam('angle', v)}
                />
                <SliderRow
                  label="Motion speed"
                  value={params.speed}
                  min={0.1}
                  max={2.4}
                  step={0.05}
                  unit="×"
                  onChange={(v) => updateParam('speed', v)}
                />
                {params.mode === 'ink-stroke' && (
                  <SliderRow
                    label="Ink nib width"
                    value={params.strokeWidth}
                    min={1}
                    max={8}
                    step={0.5}
                    onChange={(v) => updateParam('strokeWidth', v)}
                  />
                )}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['bgColor', 'Ground'],
                      ['fgColor', 'Ink'],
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
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildTypeExport(activeLook.name, params, brandName))}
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
