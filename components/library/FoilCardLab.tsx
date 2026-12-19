'use client';

import { Code2, Pause, Play, RotateCcw, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SegmentedControl, SliderRow, ToggleRow } from '@/components/ControlRow';
import {
  buildFoilArtwork,
  getFormatDimensions,
  imageToFoilArtwork,
} from '@/lib/foilArtwork';
import { buildFoilExport } from '@/lib/foilExport';
import {
  FOIL_LOOKS,
  type FoilFormat,
  type FoilParams,
  type FoilPattern,
} from '@/lib/foilPresets';
import { FoilRenderer } from '@/lib/foilRenderer';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';

interface FoilCardLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'looks' | 'tune';

const PATTERN_OPTIONS: Array<{ value: FoilPattern; label: string }> = [
  { value: 'brushed', label: 'Brushed' },
  { value: 'diffraction', label: 'Holo' },
  { value: 'marble', label: 'Pearl' },
  { value: 'flake', label: 'Flake' },
  { value: 'guilloche', label: 'Guilloché' },
  { value: 'damascus', label: 'Damascus' },
  { value: 'carbon', label: 'Carbon' },
  { value: 'radial', label: 'Sunburst' },
  { value: 'hammered', label: 'Hammered' },
];

export function FoilCardLab({ brandName, onExport }: FoilCardLabProps) {
  const [activeLookId, setActiveLookId] = useState<string>(FOIL_LOOKS[0].id);
  const [params, setParams] = useState<FoilParams>(() => ({
    ...FOIL_LOOKS[0].params,
    cardSubtitle: brandName ? `${brandName.toUpperCase()} STUDIO` : FOIL_LOOKS[0].params.cardSubtitle,
  }));
  const [tab, setTab] = useState<InspectorTab>('looks');
  const [customArtUrl, setCustomArtUrl] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardWrapRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<FoilRenderer | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const paramsRef = useRef(params);
  const pointerActiveRef = useRef(false);
  const targetTiltRef = useRef({ x: 0.28, y: -0.18 });
  const currentTiltRef = useRef({ x: 0.28, y: -0.18 });

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  const activeLook = FOIL_LOOKS.find((l) => l.id === activeLookId) || FOIL_LOOKS[0];

  const updateParam = useCallback(
    <K extends keyof FoilParams>(key: K, value: FoilParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // Initialize WebGL2 foil engine + smooth 60/120fps physical tilt loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: FoilRenderer | null = null;
    try {
      renderer = new FoilRenderer(canvas);
      rendererRef.current = renderer;
      queueMicrotask(() => setWebglError(null));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WebGL2 is unavailable in this browser.';
      queueMicrotask(() => setWebglError(msg));
      return;
    }

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      elapsed += dt;

      const p = paramsRef.current;

      if (p.autoOrbit && !pointerActiveRef.current) {
        targetTiltRef.current.x = Math.sin(elapsed * 0.78) * 0.62;
        targetTiltRef.current.y = Math.cos(elapsed * 0.56) * 0.44;
      }

      const lerp = 1 - Math.exp(-dt * 10);
      currentTiltRef.current.x += (targetTiltRef.current.x - currentTiltRef.current.x) * lerp;
      currentTiltRef.current.y += (targetTiltRef.current.y - currentTiltRef.current.y) * lerp;

      const wrap = cardWrapRef.current;
      if (wrap) {
        const rx = (-currentTiltRef.current.y * p.tiltStrength).toFixed(2);
        const ry = (currentTiltRef.current.x * p.tiltStrength).toFixed(2);
        wrap.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }

      const sh = shadowRef.current;
      if (sh) {
        const sx = (-currentTiltRef.current.x * 26).toFixed(1);
        const sy = (34 - currentTiltRef.current.y * 18).toFixed(1);
        sh.style.transform = `translate3d(${sx}px, ${sy}px, 0) scale(${(0.95 - Math.abs(currentTiltRef.current.y) * 0.05).toFixed(3)})`;
      }

      renderer?.render(p, currentTiltRef.current, elapsed);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, []);

  // Regenerate crisp 2x artwork & emboss relief mask whenever format/text/custom image changes
  useEffect(() => {
    const renderer = rendererRef.current;
    const canvas = canvasRef.current;
    if (!renderer || !canvas) return;

    const dims = getFormatDimensions(params.format);
    if (canvas.width !== dims.w || canvas.height !== dims.h) {
      canvas.width = dims.w;
      canvas.height = dims.h;
    }

    if (customArtUrl) {
      const img = new Image();
      img.onload = () => {
        if (rendererRef.current === renderer) {
          renderer.uploadArtwork(imageToFoilArtwork(img, params.format));
        }
      };
      img.src = customArtUrl;
      return;
    }

    renderer.uploadArtwork(buildFoilArtwork(params));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.format,
    params.foilColor,
    params.cardTitle,
    params.cardSubtitle,
    params.cardMeta,
    customArtUrl,
  ]);

  useEffect(() => {
    return () => {
      if (customArtUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(customArtUrl);
      }
    };
  }, [customArtUrl]);

  const handleSelectLook = (id: string) => {
    const look = FOIL_LOOKS.find((l) => l.id === id);
    if (!look) return;
    setActiveLookId(look.id);
    setParams({ ...look.params });
    pointerActiveRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerActiveRef.current = true;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetTiltRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
  };

  const handleUploadArt = (file: File) => {
    const url = URL.createObjectURL(file);
    setCustomArtUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
  };

  const sizeClass =
    params.format === 'portrait'
      ? 'w-[280px] sm:w-[324px] aspect-[720/1000] rounded-[22px]'
      : params.format === 'badge'
        ? 'w-[300px] sm:w-[356px] aspect-square rounded-full'
        : 'w-[320px] sm:w-[490px] aspect-[1020/642] rounded-[22px]';

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Quiet matte architectural studio stage */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => {
            pointerActiveRef.current = false;
          }}
          className="relative w-full min-h-[460px] lg:min-h-[600px] rounded-2xl overflow-hidden border border-white/[0.08] flex items-center justify-center p-8 sm:p-12 select-none touch-none"
          style={{
            background:
              'radial-gradient(circle at 50% 34%, #1a1b24 0%, #0d0d13 58%, #07070a 100%)',
          }}
        >
          {/* Dynamic grounded shadow tracking opposite card tilt */}
          <div
            ref={shadowRef}
            className={`absolute pointer-events-none blur-2xl opacity-75 ${sizeClass}`}
            style={{ background: 'rgba(0,0,0,0.92)' }}
          />

          {/* Tilting physical metal/foil card */}
          <div
            ref={cardWrapRef}
            className={`relative overflow-hidden border border-white/[0.16] shadow-[0_32px_70px_rgba(0,0,0,0.62)] will-change-transform ${sizeClass}`}
          >
            <canvas ref={canvasRef} className="w-full h-full block" />
          </div>

          {webglError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d12]/95 p-6 text-center text-[13.5px] text-[#f87171]">
              {webglError}
            </div>
          )}
        </div>

        {/* Minimal bottom bar: Format quick switch + upload custom art + auto orbit */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'card', label: 'Metal Card' },
                { id: 'portrait', label: 'Foil Poster' },
                { id: 'badge', label: 'Collector Seal' },
              ] as const
            ).map((f) => {
              const active = params.format === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => updateParam('format', f.id as FoilFormat)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#f5f5f7] text-[#09090c]'
                      : 'text-[#8e8e9b] hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {f.label}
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
                if (file) handleUploadArt(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                customArtUrl
                  ? 'bg-[#f5f5f7] text-[#09090c]'
                  : 'text-[#8e8e9b] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{customArtUrl ? 'Custom Art' : 'Upload Art'}</span>
            </button>
            {customArtUrl && (
              <button
                type="button"
                onClick={() => setCustomArtUrl(null)}
                className="px-2 py-1.5 text-[11.5px] text-[#8e8e9b] hover:text-white"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-[12px] text-[#8e8e9b]">
            <span>Move pointer to tilt light</span>
            <button
              type="button"
              onClick={() => updateParam('autoOrbit', !params.autoOrbit)}
              className="p-1.5 rounded-md hover:bg-white/[0.08] text-[#dcdce4] transition-colors"
              aria-label={params.autoOrbit ? 'Pause auto tilt' : 'Play auto tilt'}
              title={params.autoOrbit ? 'Pause auto tilt' : 'Play auto tilt'}
            >
              {params.autoOrbit ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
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
            onClick={() => {
              setCustomArtUrl(null);
              handleSelectLook(activeLookId);
            }}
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
              {FOIL_LOOKS.map((look) => {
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
              {/* Surface texture pattern */}
              <div className="space-y-1.5">
                <span className="text-[11.5px] font-medium text-[#b4b4c2]">Surface texture</span>
                <div className="grid grid-cols-3 gap-1">
                  {PATTERN_OPTIONS.map((opt) => {
                    const active = params.pattern === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateParam('pattern', opt.value)}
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

              {/* Dual Material Colors */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/[0.06]">
                <label className="flex items-center justify-between gap-2 text-[11.5px] text-[#b4b4c2]">
                  <span>Base</span>
                  <input
                    type="color"
                    value={params.baseColor}
                    onChange={(e) => updateParam('baseColor', e.target.value)}
                    className="w-8 h-6 rounded border border-white/15 bg-transparent cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 text-[11.5px] text-[#b4b4c2]">
                  <span>Foil stamp</span>
                  <input
                    type="color"
                    value={params.foilColor}
                    onChange={(e) => updateParam('foilColor', e.target.value)}
                    className="w-8 h-6 rounded border border-white/15 bg-transparent cursor-pointer"
                  />
                </label>
              </div>

              <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                <SliderRow
                  label="Iridescence"
                  value={params.iridescence}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('iridescence', v)}
                />
                <SliderRow
                  label="Film thickness"
                  value={params.filmThickness}
                  min={220}
                  max={880}
                  step={5}
                  unit="nm"
                  onChange={(v) => updateParam('filmThickness', v)}
                />
                <SliderRow
                  label="Metalness"
                  value={params.metalness}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('metalness', v)}
                />
                <SliderRow
                  label="Anisotropy"
                  value={params.anisotropy}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('anisotropy', v)}
                />
                <SliderRow
                  label="Emboss depth"
                  value={params.embossDepth}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('embossDepth', v)}
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                <SliderRow
                  label="Glare sheen"
                  value={params.glare}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('glare', v)}
                />
                <SliderRow
                  label="Roughness"
                  value={params.roughness}
                  min={6}
                  max={90}
                  unit="%"
                  onChange={(v) => updateParam('roughness', v)}
                />
                <SliderRow
                  label="Texture scale"
                  value={params.patternScale}
                  min={25}
                  max={190}
                  unit="%"
                  onChange={(v) => updateParam('patternScale', v)}
                />
                <SliderRow
                  label="Tilt angle"
                  value={params.tiltStrength}
                  min={4}
                  max={26}
                  unit="°"
                  onChange={(v) => updateParam('tiltStrength', v)}
                />
                <SliderRow
                  label="Edge catch"
                  value={params.rimCatch}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('rimCatch', v)}
                />
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                <SegmentedControl<FoilFormat>
                  label="Card format"
                  value={params.format}
                  options={[
                    { value: 'card', label: 'Card' },
                    { value: 'portrait', label: 'Poster' },
                    { value: 'badge', label: 'Seal' },
                  ]}
                  onChange={(v) => updateParam('format', v)}
                />
                <ToggleRow
                  label="Invert foil mask"
                  checked={params.invertArtFoil}
                  onChange={(v) => updateParam('invertArtFoil', v)}
                />
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-medium text-[#8e8e9b]">Card copy</span>
                  <input
                    type="text"
                    value={params.cardTitle}
                    onChange={(e) => updateParam('cardTitle', e.target.value)}
                    placeholder="Title"
                    className="w-full px-3 py-1.5 rounded-lg bg-[#09090d] border border-white/[0.1] text-[12px] text-[#f5f5f7] focus:outline-none focus:border-white/30"
                  />
                  <input
                    type="text"
                    value={params.cardSubtitle}
                    onChange={(e) => updateParam('cardSubtitle', e.target.value)}
                    placeholder="Holder or edition"
                    className="w-full px-3 py-1.5 rounded-lg bg-[#09090d] border border-white/[0.1] text-[12px] text-[#f5f5f7] focus:outline-none focus:border-white/30"
                  />
                  <input
                    type="text"
                    value={params.cardMeta}
                    onChange={(e) => updateParam('cardMeta', e.target.value)}
                    placeholder="Serial / date"
                    className="w-full px-3 py-1.5 rounded-lg bg-[#09090d] border border-white/[0.1] text-[12px] text-[#f5f5f7] focus:outline-none focus:border-white/30"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildFoilExport(activeLook.name, params, brandName))}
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
