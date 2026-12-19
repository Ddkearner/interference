'use client';

import { Code2, Eye, Focus, RotateCcw, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SegmentedControl, SliderRow, ToggleRow } from '@/components/ControlRow';
import {
  CAMERA_LOOKS,
  type CameraFlareTone,
  type CameraParams,
} from '@/lib/cameraPresets';
import { buildCameraExport } from '@/lib/cameraExport';
import { CameraOpticsRenderer } from '@/lib/cameraRenderer';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { PHOTO_SCENE_URLS, buildGlassSceneCanvas } from '@/lib/liquidGlassScenes';

interface CameraLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'looks' | 'tune';
type SubjectId = 'watch' | 'arch' | 'ui' | 'custom';

export function CameraLab({ brandName, onExport }: CameraLabProps) {
  const [activeLookId, setActiveLookId] = useState<string>(CAMERA_LOOKS[0].id);
  const [params, setParams] = useState<CameraParams>(() => ({ ...CAMERA_LOOKS[0].params }));
  const [subject, setSubject] = useState<SubjectId>('watch');
  const [customUrl, setCustomUrl] = useState<string | null>(null);
  const [holdOriginal, setHoldOriginal] = useState(false);
  const [tab, setTab] = useState<InspectorTab>('looks');
  const [webglError, setWebglError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<CameraOpticsRenderer | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const paramsRef = useRef(params);
  const bypassRef = useRef(holdOriginal);
  const pointerActiveRef = useRef(false);
  const targetFocusRef = useRef({ x: 0.56, y: 0.44 });
  const currentFocusRef = useRef({ x: 0.56, y: 0.44 });

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    bypassRef.current = holdOriginal;
  }, [holdOriginal]);

  const activeLook = CAMERA_LOOKS.find((l) => l.id === activeLookId) || CAMERA_LOOKS[0];

  const updateParam = useCallback(
    <K extends keyof CameraParams>(key: K, value: CameraParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const loadSubject = useCallback(
    (renderer: CameraOpticsRenderer, id: SubjectId, url: string | null, brand: string) => {
      const loadImg = (src: string) => {
        const img = new Image();
        img.onload = () => {
          if (rendererRef.current === renderer) renderer.upload(img);
        };
        img.src = src;
      };

      if (id === 'ui') {
        renderer.upload(buildGlassSceneCanvas('ui-dark', brand));
        return;
      }

      if (id === 'custom' && url) {
        loadImg(url);
        return;
      }

      // Immediate high-contrast fallback before JPEG decode resolves
      renderer.upload(buildGlassSceneCanvas('ui-dark', brand));
      const key = id === 'arch' ? 'photo-arch' : 'photo-watch';
      const photoSrc = PHOTO_SCENE_URLS[key];
      if (photoSrc) loadImg(photoSrc);
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let renderer: CameraOpticsRenderer | null = null;
    try {
      renderer = new CameraOpticsRenderer(canvas);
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

    loadSubject(renderer, subject, customUrl, brandName);

    // Wheel racks manual focus ring smoothly when split-prism is active
    const handleWheel = (e: WheelEvent) => {
      if (!paramsRef.current.splitPrism) return;
      e.preventDefault();
      const delta = Math.sign(e.deltaY) * 6;
      setParams((prev) => ({
        ...prev,
        focusError: Math.max(-100, Math.min(100, prev.focusError + delta)),
      }));
    };
    stage.addEventListener('wheel', handleWheel, { passive: false });

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      elapsed += dt;

      if (!pointerActiveRef.current) {
        targetFocusRef.current.x = paramsRef.current.splitPrism
          ? 0.5
          : 0.56 + Math.sin(elapsed * 0.42) * 0.14;
        targetFocusRef.current.y = paramsRef.current.splitPrism
          ? 0.5
          : 0.43 + Math.cos(elapsed * 0.34) * 0.08;
      }

      const lerp = 1 - Math.exp(-dt * 9);
      currentFocusRef.current.x += (targetFocusRef.current.x - currentFocusRef.current.x) * lerp;
      currentFocusRef.current.y += (targetFocusRef.current.y - currentFocusRef.current.y) * lerp;

      renderer?.render(paramsRef.current, currentFocusRef.current, elapsed, bypassRef.current);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      stage.removeEventListener('wheel', handleWheel);
      renderer?.dispose();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    loadSubject(renderer, subject, customUrl, brandName);
  }, [subject, customUrl, brandName, loadSubject]);

  useEffect(() => {
    return () => {
      if (customUrl?.startsWith('blob:')) URL.revokeObjectURL(customUrl);
    };
  }, [customUrl]);

  const handleSelectLook = (id: string) => {
    const look = CAMERA_LOOKS.find((l) => l.id === id);
    if (!look) return;
    setActiveLookId(look.id);
    setParams({ ...look.params });
  };

  const handleUpload = (file: File) => {
    const url = URL.createObjectURL(file);
    setCustomUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
    setSubject('custom');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Main optical camera stage */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          ref={stageRef}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            pointerActiveRef.current = true;
            targetFocusRef.current = {
              x: Math.max(0.06, Math.min(0.94, (e.clientX - r.left) / r.width)),
              y: Math.max(0.08, Math.min(0.92, (e.clientY - r.top) / r.height)),
            };
          }}
          onPointerLeave={() => {
            pointerActiveRef.current = false;
          }}
          className="relative w-full aspect-[16/10] min-h-[380px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0b0b10] select-none cursor-crosshair"
        >
          <canvas ref={canvasRef} className="w-full h-full block" />

          {webglError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d12]/95 p-6 text-center text-[13.5px] text-[#f87171]">
              {webglError}
            </div>
          )}
        </div>

        {/* Minimal bottom bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => updateParam('splitPrism', !params.splitPrism)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                params.splitPrism
                  ? 'bg-[#f5f5f7] text-[#09090c]'
                  : 'bg-white/[0.06] text-[#c8c8d4] hover:text-white hover:bg-white/[0.11]'
              }`}
            >
              <Focus className="w-3.5 h-3.5" />
              <span>Split-Prism</span>
            </button>

            <button
              type="button"
              onPointerDown={() => setHoldOriginal(true)}
              onPointerUp={() => setHoldOriginal(false)}
              onPointerLeave={() => setHoldOriginal(false)}
              onPointerCancel={() => setHoldOriginal(false)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors select-none ${
                holdOriginal
                  ? 'bg-[#f08a6c] text-[#09090c]'
                  : 'bg-white/[0.06] text-[#c8c8d4] hover:text-white hover:bg-white/[0.11]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{holdOriginal ? 'Original' : 'Hold Compare'}</span>
            </button>

            {params.splitPrism && (
              <div className="flex items-center gap-2 pl-1">
                <span className="text-[11.5px] text-[#8e8e9b] whitespace-nowrap">Focus</span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  step={1}
                  value={params.focusError}
                  onChange={(e) => updateParam('focusError', parseInt(e.target.value, 10))}
                  aria-label="Manual focus split offset"
                  className="studio-slider w-24"
                />
                <button
                  type="button"
                  onClick={() => updateParam('focusError', 0)}
                  className="text-[11px] font-mono tabular-nums text-[#a4a4b0] hover:text-white"
                  title="Snap to sharp focus"
                >
                  {Math.abs(params.focusError) <= 2 ? 'LOCK' : `${params.focusError > 0 ? '+' : ''}${params.focusError}`}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {(
              [
                { id: 'watch', label: 'Chronograph' },
                { id: 'arch', label: 'Architecture' },
                { id: 'ui', label: 'UI' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSubject(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                  subject === opt.id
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
              {CAMERA_LOOKS.map((look) => {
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
              {/* Optical Glass */}
              <div className="space-y-3">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  Lens Glass
                </div>
                <SliderRow
                  label="Barrel / pincushion"
                  value={params.distortion}
                  min={-100}
                  max={100}
                  onChange={(v) => updateParam('distortion', v)}
                />
                <SliderRow
                  label="Chromatic fringing"
                  value={params.chromatic}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('chromatic', v)}
                />
                <SliderRow
                  label="Edge field blur"
                  value={params.fieldBlur}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('fieldBlur', v)}
                />
                <SliderRow
                  label="Optical vignette"
                  value={params.vignette}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('vignette', v)}
                />
              </div>

              {/* Halation & Flare */}
              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  Halation & Flare
                </div>
                <SliderRow
                  label="Halation glow"
                  value={params.halation}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('halation', v)}
                />
                <SliderRow
                  label="Threshold"
                  value={params.halationThreshold}
                  min={35}
                  max={95}
                  unit="%"
                  onChange={(v) => updateParam('halationThreshold', v)}
                />
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11.5px] font-medium text-[#b4b4c2]">Halation tint</span>
                  <input
                    type="color"
                    value={params.halationColor}
                    onChange={(e) => updateParam('halationColor', e.target.value)}
                    className="w-8 h-6 rounded border border-white/15 bg-transparent cursor-pointer"
                  />
                </div>
                <SliderRow
                  label="Anamorphic streak"
                  value={params.anamorphic}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('anamorphic', v)}
                />
                <SliderRow
                  label="Aperture ghosts"
                  value={params.ghostFlare}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('ghostFlare', v)}
                />
                <SegmentedControl<CameraFlareTone>
                  label="Flare coating"
                  value={params.flareTone}
                  options={[
                    { value: 'blue', label: 'Blue' },
                    { value: 'amber', label: 'Amber' },
                    { value: 'silver', label: 'Silver' },
                    { value: 'magenta', label: 'Prism' },
                  ]}
                  onChange={(v) => updateParam('flareTone', v)}
                />
              </div>

              {/* Film Stock */}
              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  Film Emulsion
                </div>
                <SliderRow
                  label="Analog grain"
                  value={params.grain}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('grain', v)}
                />
                <SliderRow
                  label="Tone curve roll-off"
                  value={params.filmTone}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('filmTone', v)}
                />
                <SliderRow
                  label="Warmth"
                  value={params.warmth}
                  min={-50}
                  max={50}
                  onChange={(v) => updateParam('warmth', v)}
                />
                <SliderRow
                  label="Monochrome"
                  value={params.monochrome}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('monochrome', v)}
                />
                <SliderRow
                  label="Light leak"
                  value={params.lightLeak}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('lightLeak', v)}
                />
                <SliderRow
                  label="Gate weave"
                  value={params.gateWeave}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('gateWeave', v)}
                />
              </div>

              {/* Rangefinder Ring */}
              <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
                <ToggleRow
                  label="Split-prism focus ring"
                  checked={params.splitPrism}
                  onChange={(v) => updateParam('splitPrism', v)}
                />
                {params.splitPrism && (
                  <>
                    <SliderRow
                      label="Focus offset"
                      value={params.focusError}
                      min={-100}
                      max={100}
                      onChange={(v) => updateParam('focusError', v)}
                    />
                    <SliderRow
                      label="Ring diameter"
                      value={params.prismSize}
                      min={18}
                      max={55}
                      unit="%"
                      onChange={(v) => updateParam('prismSize', v)}
                    />
                  </>
                )}
                <ToggleRow
                  label="Viewfinder frame ticks"
                  checked={params.reticle}
                  onChange={(v) => updateParam('reticle', v)}
                />
                <ToggleRow
                  label="Live grain cadence"
                  checked={params.animate}
                  onChange={(v) => updateParam('animate', v)}
                />
              </div>

              {/* Upload Custom Photo */}
              <div className="space-y-2 pt-3 border-t border-white/[0.06]">
                <span className="text-[11.5px] font-medium text-[#b4b4c2]">Your photo</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11.5px] text-[#dcdce4] flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{subject === 'custom' && customUrl ? 'Replace photo' : 'Upload photo'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildCameraExport(activeLook.name, params, brandName))}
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
