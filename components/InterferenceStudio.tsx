'use client';

import { ArrowLeft, ArrowUpRight, Trash2, Upload } from 'lucide-react';
import { motion } from 'motion/react';
import Image from 'next/image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ASPECT_RATIOS,
  DEFAULT_PARAMS,
  FACTORY_PRESETS,
  PRESET_CATEGORIES,
  SCENES,
  computeEasedProgress,
  loadCustomPresets,
  saveCustomPresets,
} from '@/lib/presets';
import { InterferenceRenderer } from '@/lib/renderer';
import { buildSceneTextures, imageToFittedCanvas, loadImageElement } from '@/lib/scenes';
import type {
  AspectRatioId,
  CustomLayerImages,
  InterferenceParams,
  PresetDefinition,
  SceneId,
} from '@/types/interference';
import { CameraWorkspace } from './CameraWorkspace';
import { ExportModal } from './ExportModal';
import { FluidWorkspace } from './FluidWorkspace';
import { FoilWorkspace } from './FoilWorkspace';
import { IndianWorkspace } from './IndianWorkspace';
import { InspectorPanel } from './InspectorPanel';
import { LibraryHome } from './LibraryHome';
import { LibraryWorkspace } from './LibraryWorkspace';
import { RevealWorkspace } from './RevealWorkspace';
import { TactileWorkspace } from './TactileWorkspace';
import { TypeWorkspace } from './TypeWorkspace';
import { ViewportStage } from './ViewportStage';

type ActiveView = 'home' | 'studio' | 'presets' | 'library' | 'foil' | 'fluid' | 'reveals' | 'camera' | 'tactile' | 'type' | 'indian' | 'scenes';

export function InterferenceStudio() {
  const [view, setView] = useState<ActiveView>('home');
  const [presetCategory, setPresetCategory] = useState<string>('All');
  const [sceneId, setSceneId] = useState<SceneId>('payment-modal');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>('16:9');
  const [params, setParams] = useState<InterferenceParams>(() => ({
    ...DEFAULT_PARAMS,
    ...FACTORY_PRESETS[0].params,
  }));
  const [activePresetId, setActivePresetId] = useState<string | null>(FACTORY_PRESETS[0].id);
  const [customPresets, setCustomPresets] = useState<PresetDefinition[]>([]);
  const [customImages, setCustomImages] = useState<CustomLayerImages>({
    outgoingUrl: null,
    incomingUrl: null,
    outgoingName: null,
    incomingName: null,
  });

  const [isPlaying, setIsPlaying] = useState(true);
  const [isLooping, setIsLooping] = useState(true);
  const [progressDisplay, setProgressDisplay] = useState(0.42);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<InterferenceRenderer | null>(null);
  const paramsRef = useRef(params);
  const isPlayingRef = useRef(isPlaying);
  const isLoopingRef = useRef(isLooping);
  const progressRef = useRef(0.0);
  const cycleClockRef = useRef(0.0);
  const elapsedRef = useRef(0.0);
  const lastUiSyncRef = useRef(0);
  const recordingOverrideRef = useRef<number | null>(null);

  const outUploadRef = useRef<HTMLInputElement>(null);
  const inUploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    isLoopingRef.current = isLooping;
  }, [isLooping]);

  useEffect(() => {
    queueMicrotask(() => {
      setCustomPresets(loadCustomPresets());
    });
  }, []);

  const allPresets = useMemo(
    () => [...customPresets, ...FACTORY_PRESETS],
    [customPresets]
  );

  const filteredPresets = useMemo(() => {
    if (presetCategory === 'All') return allPresets;
    return allPresets.filter((p) => p.category === presetCategory);
  }, [allPresets, presetCategory]);

  const uploadSceneTextures = useCallback(async () => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    const dims = ASPECT_RATIOS[aspectRatio];
    const sceneTex = buildSceneTextures(sceneId, aspectRatio, params);

    let outCanvas: HTMLCanvasElement = sceneTex.outgoing;
    let inCanvas: HTMLCanvasElement = sceneTex.incoming;

    const targetCardW = Math.max(
      360,
      Math.round(dims.width * (params.layerMaskMode === 'card' ? Math.max(params.cardWidth, 0.25) : 1) * 1.2)
    );
    const targetCardH = Math.max(
      360,
      Math.round(dims.height * (params.layerMaskMode === 'card' ? Math.max(params.cardHeight, 0.35) : 1) * 1.2)
    );

    if (customImages.outgoingUrl) {
      try {
        const img = await loadImageElement(customImages.outgoingUrl);
        outCanvas = imageToFittedCanvas(img, targetCardW, targetCardH);
      } catch {
        // Keep generated fallback
      }
    }

    if (customImages.incomingUrl) {
      try {
        const img = await loadImageElement(customImages.incomingUrl);
        inCanvas = imageToFittedCanvas(img, targetCardW, targetCardH);
      } catch {
        // Keep generated fallback
      }
    }

    renderer.uploadTexture('outgoing', outCanvas);
    renderer.uploadTexture('incoming', inCanvas);
    renderer.uploadTexture('backdrop', sceneTex.backdrop);
  }, [sceneId, aspectRatio, params, customImages.outgoingUrl, customImages.incomingUrl]);

  useEffect(() => {
    if (view !== 'studio') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dims = ASPECT_RATIOS[aspectRatio];
    canvas.width = dims.width;
    canvas.height = dims.height;

    let renderer: InterferenceRenderer | null = null;
    try {
      renderer = new InterferenceRenderer(canvas);
      rendererRef.current = renderer;
      queueMicrotask(() => setWebglError(null));
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Your browser does not support WebGL2 shaders required for Interference.';
      queueMicrotask(() => setWebglError(msg));
      return;
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL context was lost. Waiting to restore graphics driver…');
    };
    const handleContextRestored = () => {
      setWebglError(null);
      uploadSceneTextures();
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    let rafId = 0;
    let prevTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prevTime) / 1000));
      prevTime = now;
      elapsedRef.current += dt;

      const p = paramsRef.current;
      let rawT = progressRef.current;

      if (recordingOverrideRef.current !== null) {
        rawT = recordingOverrideRef.current;
        progressRef.current = rawT;
      } else if (p.timingMode === 'completion') {
        rawT = p.completion;
        progressRef.current = rawT;
      } else if (isPlayingRef.current) {
        const sweepDur = 1.65 / Math.max(p.speed, 0.15);
        const startDelay = p.startDelay;
        const holdEnd = p.holdDuration;
        const totalCycle = startDelay + sweepDur + holdEnd;

        cycleClockRef.current += dt;
        if (cycleClockRef.current >= totalCycle) {
          if (isLoopingRef.current) {
            cycleClockRef.current = cycleClockRef.current % totalCycle;
          } else {
            cycleClockRef.current = totalCycle;
            isPlayingRef.current = false;
            setIsPlaying(false);
          }
        }

        if (cycleClockRef.current <= startDelay) {
          rawT = 0;
        } else if (cycleClockRef.current >= startDelay + sweepDur) {
          rawT = 1;
        } else {
          rawT = (cycleClockRef.current - startDelay) / sweepDur;
        }
        progressRef.current = rawT;
      }

      const eased = computeEasedProgress(rawT, p.easing);
      renderer?.render(p, eased, rawT, elapsedRef.current);

      if (now - lastUiSyncRef.current > 48) {
        lastUiSyncRef.current = now;
        setProgressDisplay(rawT);
      }

      rafId = requestAnimationFrame(frame);
    };

    uploadSceneTextures();
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      renderer?.dispose();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, aspectRatio]);

  useEffect(() => {
    uploadSceneTextures();
  }, [uploadSceneTextures]);

  useEffect(() => {
    return () => {
      if (customImages.outgoingUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(customImages.outgoingUrl);
      }
      if (customImages.incomingUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(customImages.incomingUrl);
      }
    };
  }, [customImages.outgoingUrl, customImages.incomingUrl]);

  const handleParamChange = useCallback(
    <K extends keyof InterferenceParams>(key: K, value: InterferenceParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
      if (key === 'completion') {
        progressRef.current = value as number;
        setProgressDisplay(value as number);
      }
      setActivePresetId(null);
    },
    []
  );

  const handleSelectPreset = useCallback((preset: PresetDefinition) => {
    setSceneId(preset.sceneId);
    setAspectRatio(preset.aspectRatio);
    setParams((prev) => ({
      ...DEFAULT_PARAMS,
      brandName: prev.brandName,
      typographyText: prev.typographyText,
      typographySubtext: prev.typographySubtext,
      ...preset.params,
      timingMode: 'automatic',
    }));
    setActivePresetId(preset.id);
    cycleClockRef.current = 0;
    progressRef.current = 0;
    setIsPlaying(true);
    setView('studio');
  }, []);

  const handleSceneChange = useCallback(
    (id: SceneId) => {
      setSceneId(id);
      const scene = SCENES.find((s) => s.id === id);
      if (scene) {
        const rec = allPresets.find((p) => p.id === scene.recommendedPresetId);
        if (rec) {
          setParams((prev) => ({
            ...prev,
            ...rec.params,
            timingMode: 'automatic',
          }));
          setActivePresetId(rec.id);
        }
      }
      cycleClockRef.current = 0;
      progressRef.current = 0;
      setIsPlaying(true);
      setView('studio');
    },
    [allPresets]
  );

  const handleRestart = useCallback(() => {
    cycleClockRef.current = 0;
    progressRef.current = 0;
    setProgressDisplay(0);
    if (paramsRef.current.timingMode === 'completion') {
      setParams((prev) => ({ ...prev, timingMode: 'automatic' }));
    }
    setIsPlaying(true);
  }, []);

  const handleScrub = useCallback((t: number) => {
    const clamped = Math.max(0, Math.min(1, t));
    progressRef.current = clamped;
    setProgressDisplay(clamped);
    setIsPlaying(false);
    setParams((prev) => ({ ...prev, timingMode: 'completion', completion: clamped }));
  }, []);

  const handleSourceMove = useCallback((x: number, y: number) => {
    setParams((prev) => ({ ...prev, sourceX: x, sourceY: y }));
    setActivePresetId(null);
  }, []);

  const handleUploadLayer = useCallback((slot: 'outgoing' | 'incoming', file: File) => {
    const url = URL.createObjectURL(file);
    setCustomImages((prev) => {
      const oldUrl = slot === 'outgoing' ? prev.outgoingUrl : prev.incomingUrl;
      if (oldUrl?.startsWith('blob:')) URL.revokeObjectURL(oldUrl);
      return slot === 'outgoing'
        ? { ...prev, outgoingUrl: url, outgoingName: file.name }
        : { ...prev, incomingUrl: url, incomingName: file.name };
    });
    setSceneId('custom');
    setView('studio');
  }, []);

  const handleQuickDropFiles = useCallback(
    (files: FileList) => {
      const images = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (images.length === 1) {
        handleUploadLayer('incoming', images[0]);
      } else if (images.length >= 2) {
        handleUploadLayer('outgoing', images[0]);
        handleUploadLayer('incoming', images[1]);
      }
      cycleClockRef.current = 0;
      setIsPlaying(true);
    },
    [handleUploadLayer]
  );

  const handleClearLayer = useCallback((slot: 'outgoing' | 'incoming') => {
    setCustomImages((prev) => {
      const oldUrl = slot === 'outgoing' ? prev.outgoingUrl : prev.incomingUrl;
      if (oldUrl?.startsWith('blob:')) URL.revokeObjectURL(oldUrl);
      return slot === 'outgoing'
        ? { ...prev, outgoingUrl: null, outgoingName: null }
        : { ...prev, incomingUrl: null, incomingName: null };
    });
  }, []);

  const handleSwapLayers = useCallback(() => {
    setCustomImages((prev) => ({
      outgoingUrl: prev.incomingUrl,
      incomingUrl: prev.outgoingUrl,
      outgoingName: prev.incomingName,
      incomingName: prev.outgoingName,
    }));
  }, []);

  const handleSavePreset = useCallback(
    (name: string) => {
      const activeSwatch =
        params.paletteId === 'custom'
          ? params.customColors.slice(0, 4)
          : params.paletteId === 'single'
            ? [params.singleColor, '#ffffff']
            : FACTORY_PRESETS.find((f) => f.params.paletteId === params.paletteId)?.swatch || [
                '#ff8fb8',
                '#c084fc',
                '#ffb86c',
              ];

      const newPreset: PresetDefinition = {
        id: `custom-${Date.now()}`,
        name,
        category: 'Saved Look',
        description: `${params.waveShape === 'ring' ? 'Ring' : 'Arc'} (${params.waveDirection}) with ${params.blendMode} blend and ${params.echoCount} echoes.`,
        sceneId,
        aspectRatio,
        params: { ...params },
        swatch: activeSwatch,
        isCustom: true,
      };
      const updated = [newPreset, ...customPresets];
      setCustomPresets(updated);
      saveCustomPresets(updated);
      setActivePresetId(newPreset.id);
    },
    [params, sceneId, aspectRatio, customPresets]
  );

  const handleDeleteCustomPreset = useCallback(
    (id: string) => {
      const updated = customPresets.filter((p) => p.id !== id);
      setCustomPresets(updated);
      saveCustomPresets(updated);
      if (activePresetId === id) setActivePresetId(null);
    },
    [customPresets, activePresetId]
  );

  const handleReset = useCallback(() => {
    setParams({ ...DEFAULT_PARAMS, ...FACTORY_PRESETS[0].params });
    setSceneId('payment-modal');
    setAspectRatio('16:9');
    setActivePresetId(FACTORY_PRESETS[0].id);
    cycleClockRef.current = 0;
    setIsPlaying(true);
  }, []);

  const handleExportPng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `interference-${sceneId}-${Math.round(progressRef.current * 100)}.png`;
    a.click();
  }, [sceneId]);

  const handleRecordWebm = useCallback(
    async (durationSec: number, onProgress: (pct: number) => void) => {
      const canvas = canvasRef.current;
      if (!canvas) throw new Error('Open the Studio viewport before exporting video.');
      if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
        throw new Error('Video recording is not supported in this browser.');
      }

      const stream = canvas.captureStream(60);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 10_000_000,
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<void>((resolve, reject) => {
        recorder.onerror = () => reject(new Error('MediaRecorder encountered an error.'));
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `interference-${sceneId}.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          resolve();
        };
      });

      recorder.start();
      const totalMs = durationSec * 1000;
      const start = performance.now();

      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / totalMs);
          recordingOverrideRef.current = t;
          onProgress(t);
          if (t < 1) {
            requestAnimationFrame(tick);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(tick);
      });

      recordingOverrideRef.current = null;
      recorder.stop();
      await done;
    },
    [sceneId]
  );

  const handleImportPresetJson = useCallback((jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText);
      const incomingParams = parsed.params || parsed;
      if (!incomingParams || typeof incomingParams !== 'object') {
        return { ok: false, error: 'Missing params object in JSON.' };
      }
      setParams((prev) => ({ ...prev, ...incomingParams }));
      if (parsed.sceneId) setSceneId(parsed.sceneId);
      if (parsed.aspectRatio && parsed.aspectRatio in ASPECT_RATIOS) {
        setAspectRatio(parsed.aspectRatio);
      }
      setActivePresetId(null);
      setView('studio');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON. Check syntax and try again.' };
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#09090c] text-[#f5f5f7]">
      {/* Clean minimal header: Interference by Deepak */}
      <header className="h-14 shrink-0 flex items-center justify-between gap-6 px-5 sm:px-8 border-b border-white/[0.08] bg-[#0c0c10] sticky top-0 z-30">
        <button
          type="button"
          onClick={() => setView('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]/60 rounded"
        >
          <Image
            src="/logo.svg"
            alt=""
            width={26}
            height={26}
            className="w-[26px] h-[26px] rounded-md shrink-0"
            referrerPolicy="no-referrer"
          />
          <span className="font-display text-[15.5px] font-semibold tracking-tight text-[#f5f5f7]">
            Interference <span className="font-normal text-[#8e8e9b]">by {params.brandName || 'Deepak'}</span>
          </span>
        </button>

        {view !== 'home' && view !== 'library' && view !== 'foil' && view !== 'fluid' && view !== 'reveals' && view !== 'camera' && view !== 'tactile' && view !== 'type' && view !== 'indian' && (
          <nav className="flex items-center gap-6 text-[13px] font-medium">
            {(
              [
                { id: 'studio', label: 'Studio' },
                { id: 'presets', label: 'Presets' },
                { id: 'scenes', label: 'Scenes' },
              ] as const
            ).map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none ${
                    active ? 'text-[#f5f5f7]' : 'text-[#8e8e9b] hover:text-[#dcdce4]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#f5f5f7]"
                      transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-3 shrink-0">
          {view !== 'home' && (
            <button
              type="button"
              onClick={() => setView('home')}
              className="px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-[#a4a4b0] hover:text-white hover:bg-white/[0.06] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Library</span>
            </button>
          )}
          {view !== 'home' && view !== 'library' && view !== 'foil' && view !== 'fluid' && view !== 'reveals' && view !== 'camera' && view !== 'tactile' && view !== 'type' && view !== 'indian' && (
            <button
              type="button"
              onClick={() => {
                if (view !== 'studio') setView('studio');
                setExportOpen(true);
              }}
              className="px-4 py-1.5 rounded-lg bg-[#f5f5f7] hover:bg-white text-[#09090c] text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
            >
              Export
            </button>
          )}
        </div>
      </header>

      {/* Minimal live-preview library home */}
      {view === 'home' && (
        <LibraryHome
          brandName={params.brandName}
          onOpenWaveStudio={() => setView('studio')}
          onOpenGlassStudio={() => setView('library')}
          onOpenFoilStudio={() => setView('foil')}
          onOpenFluidStudio={() => setView('fluid')}
          onOpenRevealStudio={() => setView('reveals')}
          onOpenCameraStudio={() => setView('camera')}
          onOpenTactileStudio={() => setView('tactile')}
          onOpenTypeStudio={() => setView('type')}
          onOpenIndianStudio={() => setView('indian')}
        />
      )}

      {/* Main content views */}
      {view === 'studio' && (
        <main className="flex-1 flex flex-col lg:flex-row min-h-0">
          <ViewportStage
            canvasRef={canvasRef}
            aspectRatio={aspectRatio}
            params={params}
            isPlaying={isPlaying}
            isLooping={isLooping}
            progress={progressDisplay}
            webglError={webglError}
            onTogglePlay={() => {
              if (params.timingMode === 'completion') {
                setParams((prev) => ({ ...prev, timingMode: 'automatic' }));
                cycleClockRef.current = 0;
                setIsPlaying(true);
              } else {
                setIsPlaying((p) => !p);
              }
            }}
            onToggleLoop={() => setIsLooping((l) => !l)}
            onRestart={handleRestart}
            onScrub={handleScrub}
            onSourceMove={handleSourceMove}
            onAngleChange={(deg) => handleParamChange('arcAngle', deg)}
            onToggleTimingMode={() =>
              handleParamChange(
                'timingMode',
                params.timingMode === 'automatic' ? 'completion' : 'automatic'
              )
            }
            onQuickDropFiles={handleQuickDropFiles}
          />
          <InspectorPanel
            params={params}
            sceneId={sceneId}
            aspectRatio={aspectRatio}
            activePresetId={activePresetId}
            presets={allPresets}
            customImages={customImages}
            onParamChange={handleParamChange}
            onSceneChange={handleSceneChange}
            onAspectRatioChange={setAspectRatio}
            onSelectPreset={handleSelectPreset}
            onSavePreset={handleSavePreset}
            onDeleteCustomPreset={handleDeleteCustomPreset}
            onUploadLayer={handleUploadLayer}
            onClearLayer={handleClearLayer}
            onSwapLayers={handleSwapLayers}
            onReset={handleReset}
            onOpenAllPresets={() => setView('presets')}
          />
        </main>
      )}

      {view === 'presets' && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-7">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-balance">
              {allPresets.length} wave looks
            </h1>
            <p className="text-[15px] text-[#a4a4b0] leading-relaxed">
              Every look is fully editable—tweak colors, turbulence, echoes, brand copy, or export any look as a single file or AI agent prompt. Created by {params.brandName || 'Deepak'}.
            </p>
          </div>

          {/* Interactive category filter bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_CATEGORIES.map((cat) => {
              const active = presetCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPresetCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#f5f5f7] text-[#09090c]'
                      : 'bg-[#15151c] text-[#a4a4b0] hover:text-white border border-white/[0.07]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPresets.map((preset) => (
              <div
                key={preset.id}
                className="group rounded-2xl bg-[#121218] border border-white/[0.08] overflow-hidden flex flex-col hover:border-white/[0.18] transition-colors"
              >
                <div
                  className="h-28 w-full relative"
                  style={{
                    background: `radial-gradient(circle at 30% 80%, ${preset.swatch[0]}cc, transparent 60%), radial-gradient(circle at 75% 30%, ${preset.swatch[1] || preset.swatch[0]}cc, transparent 60%), linear-gradient(120deg, ${preset.swatch.join(', ')})`,
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-transparent to-transparent" />
                </div>

                <div className="p-5 pt-2 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[12px] text-[#8e8e9b]">
                      <span>
                        {preset.category} · {preset.params.waveShape === 'arc' ? 'Arc' : 'Ring'}
                        {preset.params.waveDirection === 'inward' ? ' · Inward' : ''}
                      </span>
                      {preset.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomPreset(preset.id)}
                          aria-label={`Delete preset ${preset.name}`}
                          className="p-1 text-[#8e8e9b] hover:text-[#f87171] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <h2 className="font-display text-[17px] font-semibold text-[#f5f5f7]">
                      {preset.name}
                    </h2>
                    <p className="text-[13px] text-[#a4a4b0] leading-relaxed">
                      {preset.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className="w-full py-2.5 px-4 rounded-lg bg-white/[0.08] hover:bg-[#f5f5f7] text-[#f5f5f7] hover:text-[#09090c] text-[13px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Open in Studio</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {view === 'library' && (
        <LibraryWorkspace brandName={params.brandName} />
      )}

      {view === 'foil' && (
        <FoilWorkspace brandName={params.brandName} />
      )}

      {view === 'fluid' && (
        <FluidWorkspace brandName={params.brandName} />
      )}

      {view === 'reveals' && (
        <RevealWorkspace brandName={params.brandName} />
      )}

      {view === 'camera' && (
        <CameraWorkspace brandName={params.brandName} />
      )}

      {view === 'tactile' && (
        <TactileWorkspace brandName={params.brandName} />
      )}

      {view === 'type' && (
        <TypeWorkspace brandName={params.brandName} />
      )}

      {view === 'indian' && (
        <IndianWorkspace brandName={params.brandName} />
      )}

      {view === 'scenes' && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-balance">
              Scenes & custom layers
            </h1>
            <p className="text-[15px] text-[#a4a4b0] leading-relaxed">
              Test your wave on editable interfaces, typography, and generating states—or drop in your own before and after screenshots.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SCENES.map((scene) => {
              const active = sceneId === scene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => handleSceneChange(scene.id)}
                  className={`text-left rounded-2xl p-5 border transition-colors flex flex-col justify-between gap-4 ${
                    active
                      ? 'bg-[#1a1a22] border-[#f08a6c]/60'
                      : 'bg-[#121218] border-white/[0.08] hover:border-white/[0.18]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="text-[12px] text-[#8e8e9b]">
                      {scene.category} · {scene.defaultAspect}
                    </div>
                    <h2 className="font-display text-[17px] font-semibold text-[#f5f5f7]">
                      {scene.name}
                    </h2>
                    <p className="text-[13px] text-[#a4a4b0] leading-relaxed">
                      {scene.description}
                    </p>
                  </div>
                  <div className="text-[12.5px] font-medium text-[#f08a6c] flex items-center gap-1">
                    <span>{active ? 'Active in Studio' : 'Load scene'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#121218] border border-white/[0.08] p-6 space-y-4">
            <div>
              <h2 className="font-display text-[18px] font-semibold text-[#f5f5f7]">
                Upload your own layers
              </h2>
              <p className="text-[13.5px] text-[#a4a4b0] mt-1">
                Pick an outgoing (Before) and incoming (After) image. Files stay entirely in your browser.
              </p>
            </div>

            <input
              ref={outUploadRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUploadLayer('outgoing', file);
                e.target.value = '';
              }}
            />
            <input
              ref={inUploadRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUploadLayer('incoming', file);
                e.target.value = '';
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => outUploadRef.current?.click()}
                className="py-6 px-4 rounded-xl border border-dashed border-white/[0.16] hover:border-[#f08a6c]/60 bg-[#17171f] hover:bg-[#1c1c26] flex flex-col items-center gap-2 transition-colors"
              >
                <Upload className="w-5 h-5 text-[#a4a4b0]" />
                <span className="text-[13.5px] font-medium text-[#f5f5f7]">
                  {customImages.outgoingName || 'Upload outgoing (Before)'}
                </span>
                <span className="text-[12px] text-[#8e8e9b]">PNG, JPG, or WebP</span>
              </button>

              <button
                type="button"
                onClick={() => inUploadRef.current?.click()}
                className="py-6 px-4 rounded-xl border border-dashed border-white/[0.16] hover:border-[#f08a6c]/60 bg-[#17171f] hover:bg-[#1c1c26] flex flex-col items-center gap-2 transition-colors"
              >
                <Upload className="w-5 h-5 text-[#a4a4b0]" />
                <span className="text-[13.5px] font-medium text-[#f5f5f7]">
                  {customImages.incomingName || 'Upload incoming (After)'}
                </span>
                <span className="text-[12px] text-[#8e8e9b]">PNG, JPG, or WebP</span>
              </button>
            </div>
          </div>
        </main>
      )}

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        params={params}
        sceneId={sceneId}
        aspectRatio={aspectRatio}
        onExportPng={handleExportPng}
        onRecordWebm={handleRecordWebm}
        onImportPresetJson={handleImportPresetJson}
      />
    </div>
  );
}
