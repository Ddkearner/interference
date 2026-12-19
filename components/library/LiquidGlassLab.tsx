'use client';

import { Code2, Pause, Play, RotateCcw, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SegmentedControl, SliderRow, ToggleRow } from '@/components/ControlRow';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { buildLiquidGlassExport } from '@/lib/liquidGlassExport';
import {
  GLASS_LOOKS,
  GLASS_SCENES,
  type GlassParams,
  type GlassProfile,
  type GlassSceneId,
} from '@/lib/liquidGlassPresets';
import { LiquidGlassRenderer } from '@/lib/liquidGlassRenderer';
import { PHOTO_SCENE_URLS, buildGlassSceneCanvas } from '@/lib/liquidGlassScenes';

interface LiquidGlassLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'looks' | 'tune';

const PROFILE_OPTIONS: Array<{ value: GlassProfile; label: string }> = [
  { value: 'bevel', label: 'Bevel' },
  { value: 'dome', label: 'Dome' },
  { value: 'droplet', label: 'Drop' },
  { value: 'fluted', label: 'Fluted' },
  { value: 'facet', label: 'Facet' },
  { value: 'ripple', label: 'Ripple' },
  { value: 'concave', label: 'Concave' },
  { value: 'microlens', label: 'Array' },
  { value: 'cylinder', label: 'Bar' },
];

export function LiquidGlassLab({ brandName, onExport }: LiquidGlassLabProps) {
  const [activeLookId, setActiveLookId] = useState<string>(GLASS_LOOKS[0].id);
  const [params, setParams] = useState<GlassParams>(() => ({ ...GLASS_LOOKS[0].params }));
  const [sceneId, setSceneId] = useState<GlassSceneId>(GLASS_LOOKS[0].recommendedScene);
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);
  const [tab, setTab] = useState<InspectorTab>('looks');
  const [webglError, setWebglError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelOverlayRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<LiquidGlassRenderer | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const paramsRef = useRef(params);
  const pointerActiveRef = useRef(false);
  const targetPosRef = useRef({ x: 0.54, y: 0.5 });
  const currentPosRef = useRef({ x: 0.54, y: 0.5 });
  const rippleRef = useRef({ x: 0.5, y: 0.5, age: 9 });
  const sceneCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  const activeLook = GLASS_LOOKS.find((l) => l.id === activeLookId) || GLASS_LOOKS[0];

  const updateParam = useCallback(
    <K extends keyof GlassParams>(key: K, value: GlassParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const uploadCurrentScene = useCallback(
    (renderer: LiquidGlassRenderer, id: GlassSceneId, customUrl: string | null, brand: string) => {
      if (id === 'custom' && customUrl) {
        const img = new Image();
        img.onload = () => {
          renderer.uploadTexture(img);
        };
        img.src = customUrl;
        return;
      }

      const photoUrl = PHOTO_SCENE_URLS[id];
      if (photoUrl) {
        const cached = sceneCacheRef.current.get(photoUrl);
        if (cached && cached.complete && cached.naturalWidth > 0) {
          renderer.uploadTexture(cached);
          return;
        }
        const img = new Image();
        img.onload = () => {
          sceneCacheRef.current.set(photoUrl, img);
          if (rendererRef.current === renderer) {
            renderer.uploadTexture(img);
          }
        };
        img.onerror = () => {
          renderer.uploadTexture(buildGlassSceneCanvas('ui-editorial', brand));
        };
        img.src = photoUrl;
        return;
      }

      renderer.uploadTexture(buildGlassSceneCanvas(id, brand));
    },
    []
  );

  // Initialize WebGL2 optical engine and 60/120fps render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let renderer: LiquidGlassRenderer | null = null;
    try {
      renderer = new LiquidGlassRenderer(canvas);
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
      const nextW = Math.max(320, Math.round(rect.width * dpr));
      const nextH = Math.max(220, Math.round(rect.height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(stage);

    uploadCurrentScene(renderer, sceneId, customImageUrl, brandName);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      elapsed += dt;
      rippleRef.current.age += dt;

      const p = paramsRef.current;

      // Calm figure-8 optical showcase glide until user moves pointer over the stage
      if (p.autoGlide && !pointerActiveRef.current) {
        targetPosRef.current.x = 0.5 + Math.sin(elapsed * 0.62) * 0.27;
        targetPosRef.current.y = 0.5 + Math.sin(elapsed * 1.24) * 0.16;
      }

      const lerp = 1 - Math.exp(-dt * 12);
      currentPosRef.current.x += (targetPosRef.current.x - currentPosRef.current.x) * lerp;
      currentPosRef.current.y += (targetPosRef.current.y - currentPosRef.current.y) * lerp;

      renderer?.render(p, currentPosRef.current, elapsed, rippleRef.current);

      // Sync crisp HTML overlay label directly to lens center with zero React re-renders
      const overlay = labelOverlayRef.current;
      if (overlay) {
        const stageW = stage.clientWidth;
        const stageH = stage.clientHeight;
        const scale = stageW / 1280;
        const lw = p.width * scale;
        const lh = p.height * scale;
        const cx = currentPosRef.current.x * stageW;
        const cy = currentPosRef.current.y * stageH;
        overlay.style.width = `${lw}px`;
        overlay.style.height = `${lh}px`;
        overlay.style.transform = `translate3d(${cx - lw / 2}px, ${cy - lh / 2}px, 0)`;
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

  // Re-upload texture whenever scene or custom image changes
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    uploadCurrentScene(renderer, sceneId, customImageUrl, brandName);
  }, [sceneId, customImageUrl, brandName, uploadCurrentScene]);

  useEffect(() => {
    return () => {
      if (customImageUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(customImageUrl);
      }
    };
  }, [customImageUrl]);

  const handleSelectLook = (lookId: string) => {
    const look = GLASS_LOOKS.find((l) => l.id === lookId);
    if (!look) return;
    setActiveLookId(look.id);
    setParams({ ...look.params });
    if (sceneId !== 'custom') {
      setSceneId(look.recommendedScene);
    }
    pointerActiveRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerActiveRef.current = true;
    targetPosRef.current = {
      x: Math.max(0.06, Math.min(0.94, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    rippleRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      age: 0,
    };
  };

  const handleUploadFile = (file: File) => {
    const url = URL.createObjectURL(file);
    setCustomImageUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
    setSceneId('custom');
  };

  const isDarkLabel = sceneId === 'ui-dark' || params.tintAmount >= 28;
  const navItems = params.labelText
    .split(/[·,|]/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Main optical viewport + clean scene strip */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerLeave={() => {
            pointerActiveRef.current = false;
          }}
          className="relative w-full aspect-[16/9] min-h-[340px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0d0d12] select-none cursor-crosshair touch-none"
        >
          <canvas ref={canvasRef} className="w-full h-full block" />

          {/* Crisp synchronized typography / nav links riding over the glass */}
          {params.showLabel && params.labelText.trim().length > 0 && (
            <div
              ref={labelOverlayRef}
              className="pointer-events-none absolute top-0 left-0 flex items-center justify-center px-5"
              style={{
                color: isDarkLabel ? 'rgba(255,255,255,0.95)' : 'rgba(15,18,24,0.92)',
                textShadow: isDarkLabel
                  ? '0 1px 2px rgba(0,0,0,0.45)'
                  : '0 1px 1px rgba(255,255,255,0.55)',
              }}
            >
              {params.shape === 'nav' && navItems.length > 1 ? (
                <div className="flex items-center justify-center gap-6 text-[12.5px] sm:text-[13.5px] font-semibold tracking-tight whitespace-nowrap">
                  {navItems.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              ) : (
                <span className="text-[13px] sm:text-[14.5px] font-semibold tracking-tight whitespace-nowrap">
                  {params.labelText}
                </span>
              )}
            </div>
          )}

          {webglError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d12]/95 p-6 text-center text-[13.5px] text-[#f87171]">
              {webglError}
            </div>
          )}
        </div>

        {/* Minimal single-row scene switcher beneath stage */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-1">
            {GLASS_SCENES.map((sc) => {
              const active = sceneId === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSceneId(sc.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#f5f5f7] text-[#09090c]'
                      : 'text-[#8e8e9b] hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUploadFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                sceneId === 'custom'
                  ? 'bg-[#f5f5f7] text-[#09090c]'
                  : 'text-[#8e8e9b] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Your UI</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-[12px] text-[#8e8e9b]">
            <span>Move pointer · Click to ripple</span>
            <button
              type="button"
              onClick={() => updateParam('autoGlide', !params.autoGlide)}
              className="p-1.5 rounded-md hover:bg-white/[0.08] text-[#dcdce4] transition-colors"
              aria-label={params.autoGlide ? 'Pause auto glide' : 'Play auto glide'}
              title={params.autoGlide ? 'Pause auto glide' : 'Play auto glide'}
            >
              {params.autoGlide ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Slim calm right inspector */}
      <aside className="w-full lg:w-[320px] shrink-0 rounded-2xl bg-[#111116] border border-white/[0.08] flex flex-col max-h-[680px] overflow-hidden">
        {/* Clean 2-tab switcher */}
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
              {GLASS_LOOKS.map((look) => {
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
              {/* Surface Profile Grid */}
              <div className="space-y-1.5">
                <span className="text-[11.5px] font-medium text-[#b4b4c2]">Glass profile</span>
                <div className="grid grid-cols-3 gap-1">
                  {PROFILE_OPTIONS.map((opt) => {
                    const active = params.profile === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateParam('profile', opt.value)}
                        className={`py-1.5 rounded-md text-[11.5px] font-medium transition-colors ${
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

              <div className="space-y-3 pt-1 border-t border-white/[0.06]">
                <SliderRow
                  label="Refraction index"
                  value={params.ior}
                  min={1.05}
                  max={2.1}
                  step={0.01}
                  onChange={(v) => updateParam('ior', v)}
                />
                <SliderRow
                  label="Bend strength"
                  value={params.refraction}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('refraction', v)}
                />
                <SliderRow
                  label="Magnification"
                  value={params.zoom}
                  min={0.55}
                  max={2.2}
                  step={0.01}
                  unit="×"
                  onChange={(v) => updateParam('zoom', v)}
                />
                <SliderRow
                  label="Dispersion"
                  value={params.dispersion}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('dispersion', v)}
                />
                <SliderRow
                  label="Bezel width"
                  value={params.bezelWidth}
                  min={8}
                  max={140}
                  unit="px"
                  onChange={(v) => updateParam('bezelWidth', v)}
                />
                <SliderRow
                  label="Frost (blur)"
                  value={params.frost}
                  min={0}
                  max={20}
                  step={0.5}
                  unit="px"
                  onChange={(v) => updateParam('frost', v)}
                />
              </div>

              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <SliderRow
                  label="Specular highlight"
                  value={params.specular}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('specular', v)}
                />
                <SliderRow
                  label="Rim light"
                  value={params.rimGlow}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('rimGlow', v)}
                />
                <SliderRow
                  label="Dichroic coating"
                  value={params.dichroic}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('dichroic', v)}
                />
                <SliderRow
                  label="Cast shadow"
                  value={params.shadow}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('shadow', v)}
                />
                {(params.profile === 'fluted' || params.profile === 'microlens') && (
                  <SliderRow
                    label="Cell / rib count"
                    value={params.ribCount}
                    min={4}
                    max={28}
                    onChange={(v) => updateParam('ribCount', v)}
                  />
                )}
                {(params.profile === 'ripple' || params.profile === 'droplet') && (
                  <SliderRow
                    label="Liquid motion"
                    value={params.rippleMotion}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => updateParam('rippleMotion', v)}
                  />
                )}
              </div>

              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <SliderRow
                  label="Width"
                  value={params.width}
                  min={100}
                  max={680}
                  unit="px"
                  onChange={(v) => updateParam('width', v)}
                />
                <SliderRow
                  label="Height"
                  value={params.height}
                  min={56}
                  max={420}
                  unit="px"
                  onChange={(v) => updateParam('height', v)}
                />
                <SliderRow
                  label="Corner radius"
                  value={params.cornerRadius}
                  min={0}
                  max={210}
                  unit="px"
                  onChange={(v) => updateParam('cornerRadius', v)}
                />

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11.5px] font-medium text-[#b4b4c2]">Glass tint</span>
                  <input
                    type="color"
                    value={params.tintColor}
                    onChange={(e) => updateParam('tintColor', e.target.value)}
                    className="w-8 h-6 rounded border border-white/15 bg-transparent cursor-pointer"
                  />
                </div>
                <SliderRow
                  label="Tint density"
                  value={params.tintAmount}
                  min={0}
                  max={75}
                  unit="%"
                  onChange={(v) => updateParam('tintAmount', v)}
                />
              </div>

              <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
                <SegmentedControl<'pill' | 'nav' | 'circle'>
                  label="Label style"
                  value={params.shape === 'nav' ? 'nav' : params.shape === 'circle' ? 'circle' : 'pill'}
                  options={[
                    { value: 'pill', label: 'Single' },
                    { value: 'nav', label: 'Nav items' },
                    { value: 'circle', label: 'Lens' },
                  ]}
                  onChange={(v) => {
                    updateParam('shape', v);
                    if (v === 'nav' && !params.labelText.includes('·')) {
                      updateParam('labelText', 'Studio · Optics · Archive · Export');
                      updateParam('showLabel', true);
                    }
                    if (v === 'circle') {
                      updateParam('showLabel', false);
                    }
                  }}
                />
                <ToggleRow
                  label="Show overlay label"
                  checked={params.showLabel}
                  onChange={(v) => updateParam('showLabel', v)}
                />
                {params.showLabel && (
                  <input
                    type="text"
                    value={params.labelText}
                    onChange={(e) => updateParam('labelText', e.target.value)}
                    placeholder="Liquid Glass"
                    className="w-full px-3 py-1.5 rounded-lg bg-[#09090d] border border-white/[0.1] text-[12px] text-[#f5f5f7] focus:outline-none focus:border-white/30"
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky single export action */}
        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildLiquidGlassExport(activeLook.name, params, brandName))}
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
