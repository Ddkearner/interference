'use client';

import { ArrowLeftRight, Code2, Pause, Play, RotateCcw, Repeat, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SegmentedControl, SliderRow, ToggleRow } from '@/components/ControlRow';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { PHOTO_SCENE_URLS, buildGlassSceneCanvas } from '@/lib/liquidGlassScenes';
import { buildRevealExport } from '@/lib/revealExport';
import {
  REVEAL_LOOKS,
  easeReveal,
  type RevealEasing,
  type RevealEffect,
  type RevealParams,
} from '@/lib/revealPresets';
import { RevealRenderer } from '@/lib/revealRenderer';

interface RevealLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'looks' | 'tune';
type PairId = 'photos' | 'ui' | 'custom';

const EFFECT_OPTIONS: Array<{ value: RevealEffect; label: string }> = [
  { value: 'pixel-sort', label: 'Pixel' },
  { value: 'bayer-dither', label: 'Bayer' },
  { value: 'halftone-wipe', label: 'Halftone' },
  { value: 'louver-flip', label: 'Louvers' },
  { value: 'ink-bleed', label: 'Ink' },
  { value: 'heat-melt', label: 'Heat' },
  { value: 'iris-shutter', label: 'Iris' },
  { value: 'slit-scan', label: 'Slit' },
  { value: 'film-burn', label: 'Burn' },
  { value: 'tile-cascade', label: 'Tiles' },
  { value: 'chroma-sweep', label: 'RGB' },
  { value: 'ripple-wipe', label: 'Ripple' },
];

export function RevealLab({ brandName, onExport }: RevealLabProps) {
  const [activeLookId, setActiveLookId] = useState<string>(REVEAL_LOOKS[0].id);
  const [params, setParams] = useState<RevealParams>(() => ({ ...REVEAL_LOOKS[0].params }));
  const [pair, setPair] = useState<PairId>('photos');
  const [customFrom, setCustomFrom] = useState<string | null>(null);
  const [customTo, setCustomTo] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLooping, setIsLooping] = useState(true);
  const [progressUi, setProgressUi] = useState(0.5);
  const [tab, setTab] = useState<InspectorTab>('looks');
  const [webglError, setWebglError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<RevealRenderer | null>(null);
  const fromInputRef = useRef<HTMLInputElement | null>(null);
  const toInputRef = useRef<HTMLInputElement | null>(null);

  const paramsRef = useRef(params);
  const isPlayingRef = useRef(isPlaying);
  const isLoopingRef = useRef(isLooping);
  const progressRef = useRef(0.32);
  const directionRef = useRef<1 | -1>(1);
  const holdRef = useRef(0);
  const originRef = useRef({ x: 0.5, y: 0.5 });
  const lastUiRef = useRef(0);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    isLoopingRef.current = isLooping;
  }, [isLooping]);

  const activeLook = REVEAL_LOOKS.find((l) => l.id === activeLookId) || REVEAL_LOOKS[0];

  const updateParam = useCallback(
    <K extends keyof RevealParams>(key: K, value: RevealParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const loadPairTextures = useCallback(
    (renderer: RevealRenderer, p: PairId, fromUrl: string | null, toUrl: string | null, brand: string) => {
      // Crisp immediate fallback before photo decode finishes
      const loadImg = (url: string, slot: 'from' | 'to') => {
        const img = new Image();
        img.onload = () => {
          if (rendererRef.current === renderer) renderer.upload(slot, img);
        };
        img.src = url;
      };

      if (p === 'ui') {
        renderer.upload('from', buildGlassSceneCanvas('ui-editorial', brand));
        renderer.upload('to', buildGlassSceneCanvas('ui-dark', brand));
        return;
      }

      if (p === 'custom') {
        if (fromUrl) loadImg(fromUrl, 'from');
        else renderer.upload('from', buildGlassSceneCanvas('ui-editorial', brand));
        if (toUrl) loadImg(toUrl, 'to');
        else renderer.upload('to', buildGlassSceneCanvas('ui-dark', brand));
        return;
      }

      // Default: Architecture <-> Chronograph macro photography
      renderer.upload('from', buildGlassSceneCanvas('ui-editorial', brand));
      renderer.upload('to', buildGlassSceneCanvas('ui-dark', brand));
      if (PHOTO_SCENE_URLS['photo-arch']) loadImg(PHOTO_SCENE_URLS['photo-arch'], 'from');
      if (PHOTO_SCENE_URLS['photo-watch']) loadImg(PHOTO_SCENE_URLS['photo-watch'], 'to');
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let renderer: RevealRenderer | null = null;
    try {
      renderer = new RevealRenderer(canvas);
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
      const nw = Math.max(360, Math.round(rect.width * dpr));
      const nh = Math.max(240, Math.round(rect.height * dpr));
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(stage);

    loadPairTextures(renderer, pair, customFrom, customTo, brandName);

    let rafId = 0;
    let prev = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      const p = paramsRef.current;

      if (isPlayingRef.current) {
        if (holdRef.current > 0) {
          holdRef.current -= dt;
        } else {
          const next = progressRef.current + (dt / Math.max(p.duration, 0.25)) * directionRef.current;
          if (next >= 1) {
            progressRef.current = 1;
            if (isLoopingRef.current) {
              directionRef.current = -1;
              holdRef.current = 0.75;
            } else {
              isPlayingRef.current = false;
              setIsPlaying(false);
            }
          } else if (next <= 0) {
            progressRef.current = 0;
            if (isLoopingRef.current) {
              directionRef.current = 1;
              holdRef.current = 0.75;
            } else {
              isPlayingRef.current = false;
              setIsPlaying(false);
            }
          } else {
            progressRef.current = next;
          }
        }
      }

      const eased = easeReveal(progressRef.current, p.easing);
      renderer?.render(p, eased, originRef.current);

      if (now - lastUiRef.current > 40) {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    loadPairTextures(renderer, pair, customFrom, customTo, brandName);
  }, [pair, customFrom, customTo, brandName, loadPairTextures]);

  useEffect(() => {
    return () => {
      if (customFrom?.startsWith('blob:')) URL.revokeObjectURL(customFrom);
      if (customTo?.startsWith('blob:')) URL.revokeObjectURL(customTo);
    };
  }, [customFrom, customTo]);

  const handleSelectLook = (id: string) => {
    const look = REVEAL_LOOKS.find((l) => l.id === id);
    if (!look) return;
    setActiveLookId(look.id);
    setParams({ ...look.params });
    progressRef.current = 0;
    directionRef.current = 1;
    holdRef.current = 0;
    setIsPlaying(true);
  };

  const handleSwapNow = (ox = 0.5, oy = 0.5) => {
    originRef.current = { x: ox, y: oy };
    directionRef.current = progressRef.current >= 0.5 ? -1 : 1;
    holdRef.current = 0;
    setIsPlaying(true);
  };

  const handleUpload = (slot: 'from' | 'to', file: File) => {
    const url = URL.createObjectURL(file);
    if (slot === 'from') {
      setCustomFrom((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
    } else {
      setCustomTo((prev) => {
        if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
    }
    setPair('custom');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Main optical reveal stage */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          ref={stageRef}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            handleSwapNow((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
          }}
          className="relative w-full aspect-[16/10] min-h-[380px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0b0b10] select-none cursor-pointer"
        >
          <canvas ref={canvasRef} className="w-full h-full block" />

          {webglError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d12]/95 p-6 text-center text-[13.5px] text-[#f87171]">
              {webglError}
            </div>
          )}
        </div>

        {/* Clean playback scrubber + pair selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="p-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white transition-colors shrink-0"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => handleSwapNow(0.5, 0.5)}
              className="px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-[12px] font-medium text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Swap</span>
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
              aria-label="Reveal progress"
              className="studio-slider flex-1 min-w-[90px]"
            />
            <span className="font-mono tabular-nums text-[11.5px] text-[#8e8e9b] w-9 text-right shrink-0">
              {Math.round(progressUi * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setIsLooping((l) => !l)}
              className={`p-2 rounded-lg transition-colors shrink-0 ${
                isLooping ? 'bg-[#f5f5f7] text-[#09090c]' : 'text-[#8e8e9b] hover:text-white'
              }`}
              aria-label="Toggle loop"
              title="Loop reveal"
            >
              <Repeat className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {(
              [
                { id: 'photos', label: 'Photos' },
                { id: 'ui', label: 'UI Screens' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPair(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                  pair === opt.id
                    ? 'bg-[#f5f5f7] text-[#09090c]'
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
              {REVEAL_LOOKS.map((look) => {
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
              {/* Shader effect grid */}
              <div className="space-y-1.5">
                <span className="text-[11.5px] font-medium text-[#b4b4c2]">Reveal shader</span>
                <div className="grid grid-cols-4 gap-1">
                  {EFFECT_OPTIONS.map((opt) => {
                    const active = params.effect === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateParam('effect', opt.value)}
                        className={`py-1.5 rounded-md text-[10.5px] font-medium transition-colors ${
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
                <SliderRow
                  label="Duration"
                  value={params.duration}
                  min={0.4}
                  max={3.5}
                  step={0.05}
                  unit="s"
                  onChange={(v) => updateParam('duration', v)}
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
                  label="Grid / dot density"
                  value={params.cellSize}
                  min={4}
                  max={48}
                  onChange={(v) => updateParam('cellSize', v)}
                />
                <SliderRow
                  label="Effect strength"
                  value={params.strength}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('strength', v)}
                />
                <SliderRow
                  label="Edge softness"
                  value={params.softness}
                  min={5}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('softness', v)}
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11.5px] font-medium text-[#b4b4c2]">Edge / burn color</span>
                  <input
                    type="color"
                    value={params.accentColor}
                    onChange={(e) => updateParam('accentColor', e.target.value)}
                    className="w-8 h-6 rounded border border-white/15 bg-transparent cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                <SegmentedControl<RevealEasing>
                  label="Easing curve"
                  value={params.easing}
                  options={[
                    { value: 'linear', label: 'Linear' },
                    { value: 'easeOut', label: 'Out' },
                    { value: 'easeInOut', label: 'Smooth' },
                    { value: 'expo', label: 'Expo' },
                  ]}
                  onChange={(v) => updateParam('easing', v)}
                />
                <ToggleRow
                  label="Reverse wipe direction"
                  checked={params.invertDirection}
                  onChange={(v) => updateParam('invertDirection', v)}
                />
              </div>

              {/* Upload custom Before / After images */}
              <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                <span className="text-[11.5px] font-medium text-[#b4b4c2]">Custom images</span>
                <input
                  ref={fromInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload('from', f);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={toInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload('to', f);
                    e.target.value = '';
                  }}
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => fromInputRef.current?.click()}
                    className="py-2 px-2.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11.5px] text-[#dcdce4] flex items-center justify-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{customFrom ? 'Before set' : 'Before'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toInputRef.current?.click()}
                    className="py-2 px-2.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11.5px] text-[#dcdce4] flex items-center justify-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{customTo ? 'After set' : 'After'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildRevealExport(activeLook.name, params, brandName))}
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
