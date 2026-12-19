'use client';

import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { DynamicIsland } from '@/components/library/DynamicIsland';
import { ISLAND_LOOKS, type IslandStateId } from '@/lib/islandPresets';
import { GLASS_LOOKS } from '@/lib/liquidGlassPresets';
import { LiquidGlassRenderer } from '@/lib/liquidGlassRenderer';
import { PHOTO_SCENE_URLS, buildGlassSceneCanvas } from '@/lib/liquidGlassScenes';
import { DEFAULT_PARAMS, FACTORY_PRESETS, computeEasedProgress } from '@/lib/presets';
import { InterferenceRenderer } from '@/lib/renderer';
import { buildSceneTextures } from '@/lib/scenes';

interface LibraryHomeProps {
  brandName: string;
  onOpenWaveStudio: () => void;
  onOpenGlassStudio: () => void;
  onOpenIslandStudio: () => void;
}

function WavePreviewCanvas({ brandName }: { brandName: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 768;
    canvas.height = 480;

    let renderer: InterferenceRenderer | null = null;
    try {
      renderer = new InterferenceRenderer(canvas);
    } catch {
      return;
    }

    const previewParams = {
      ...DEFAULT_PARAMS,
      ...FACTORY_PRESETS[0].params,
      brandName: brandName || 'Deepak',
      timingMode: 'automatic' as const,
      speed: 0.72,
    };

    const tex = buildSceneTextures('payment-modal', '16:9', previewParams);
    renderer.uploadTexture('outgoing', tex.outgoing);
    renderer.uploadTexture('incoming', tex.incoming);
    renderer.uploadTexture('backdrop', tex.backdrop);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;
    let cycle = 1.15;

    const sweepDur = 2.0;
    const totalCycle = 3.2;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      elapsed += dt;
      cycle = (cycle + dt) % totalCycle;

      const rawT = cycle <= 0.25 ? 0 : cycle >= 0.25 + sweepDur ? 1 : (cycle - 0.25) / sweepDur;
      const eased = computeEasedProgress(rawT, previewParams.easing);
      renderer?.render(previewParams, eased, rawT, elapsed);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      renderer?.dispose();
    };
  }, [brandName]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full block object-cover"
      aria-label="Live preview of Wave Transitions"
    />
  );
}

function GlassPreviewCanvas({ brandName }: { brandName: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerActiveRef = useRef(false);
  const targetRef = useRef({ x: 0.56, y: 0.48 });
  const currentRef = useRef({ x: 0.56, y: 0.48 });
  const rippleRef = useRef({ x: 0.5, y: 0.5, age: 9 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 768;
    canvas.height = 480;

    let renderer: LiquidGlassRenderer | null = null;
    try {
      renderer = new LiquidGlassRenderer(canvas);
    } catch {
      return;
    }

    renderer.uploadTexture(buildGlassSceneCanvas('ui-editorial', brandName));
    const photoUrl = PHOTO_SCENE_URLS['photo-arch'];
    if (photoUrl) {
      const img = new Image();
      img.onload = () => {
        renderer?.uploadTexture(img);
      };
      img.src = photoUrl;
    }

    const previewParams = {
      ...GLASS_LOOKS[0].params,
      width: 390,
      height: 158,
      cornerRadius: 79,
      bezelWidth: 46,
      ior: 1.58,
      refraction: 74,
      zoom: 1.08,
      dispersion: 34,
      frost: 0,
      specular: 92,
      rimGlow: 82,
      shadow: 58,
      showLabel: false,
    };

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      elapsed += dt;
      rippleRef.current.age += dt;

      if (!pointerActiveRef.current) {
        targetRef.current.x = 0.52 + Math.sin(elapsed * 0.58) * 0.24;
        targetRef.current.y = 0.5 + Math.cos(elapsed * 0.92) * 0.14;
      }

      const lerp = 1 - Math.exp(-dt * 11);
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * lerp;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * lerp;

      renderer?.render(previewParams, currentRef.current, elapsed, rippleRef.current);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      renderer?.dispose();
    };
  }, [brandName]);

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerActiveRef.current = true;
        targetRef.current = {
          x: Math.max(0.12, Math.min(0.88, (e.clientX - rect.left) / rect.width)),
          y: Math.max(0.14, Math.min(0.86, (e.clientY - rect.top) / rect.height)),
        };
      }}
      onPointerLeave={() => {
        pointerActiveRef.current = false;
      }}
      className="w-full h-full block object-cover"
      aria-label="Live interactive preview of Liquid Glass refraction lens"
    />
  );
}

const PREVIEW_STATES: IslandStateId[] = ['idle', 'upload', 'timer', 'success', 'call'];

function IslandPreviewStage() {
  const [idx, setIdx] = useState(1);

  useEffect(() => {
    const id = setInterval(() => {
      setIdx((prev) => (prev + 1) % PREVIEW_STATES.length);
    }, 2150);
    return () => clearInterval(id);
  }, []);

  const previewParams = {
    ...ISLAND_LOOKS[0].params,
    size: 'compact' as const,
  };

  return (
    <div
      aria-hidden="true"
      className="w-full h-full relative flex flex-col items-center justify-center overflow-hidden px-4"
      style={{
        background:
          'radial-gradient(circle at 50% 24%, #252630 0%, #15161c 56%, #0c0d11 100%)',
      }}
    >
      {/* Subtle architectural dot matrix so motion & shadow depth read clearly */}
      <div
        className="absolute inset-0 opacity-30 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="relative z-10 w-full flex items-center justify-center">
        <DynamicIsland
          params={previewParams}
          state={PREVIEW_STATES[idx]}
          previewOnly
        />
      </div>
    </div>
  );
}

export function LibraryHome({
  brandName,
  onOpenWaveStudio,
  onOpenGlassStudio,
  onOpenIslandStudio,
}: LibraryHomeProps) {
  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16 flex flex-col justify-center">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.button
          type="button"
          onClick={onOpenWaveStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10]">
            <WavePreviewCanvas brandName={brandName} />
          </div>
          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[#f5f5f7]">
                Wave Transitions
              </h2>
              <p className="text-[12.5px] text-[#8e8e9b] leading-snug">
                24 looks · Optical swells & edge cling
              </p>
            </div>
            <span className="shrink-0 w-8 h-8 rounded-full border border-white/[0.1] group-hover:border-white/[0.3] group-hover:bg-white group-hover:text-[#09090c] text-[#a4a4b0] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </motion.button>

        <motion.button
          type="button"
          onClick={onOpenGlassStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10]">
            <GlassPreviewCanvas brandName={brandName} />
          </div>
          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[#f5f5f7]">
                Liquid Glass
              </h2>
              <p className="text-[12.5px] text-[#8e8e9b] leading-snug">
                12 looks · Real refraction lenses
              </p>
            </div>
            <span className="shrink-0 w-8 h-8 rounded-full border border-white/[0.1] group-hover:border-white/[0.3] group-hover:bg-white group-hover:text-[#09090c] text-[#a4a4b0] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </motion.button>

        <motion.button
          type="button"
          onClick={onOpenIslandStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10]">
            <IslandPreviewStage />
          </div>
          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[#f5f5f7]">
                Dynamic Island
              </h2>
              <p className="text-[12.5px] text-[#8e8e9b] leading-snug">
                12 looks · Spring morph & split pills
              </p>
            </div>
            <span className="shrink-0 w-8 h-8 rounded-full border border-white/[0.1] group-hover:border-white/[0.3] group-hover:bg-white group-hover:text-[#09090c] text-[#a4a4b0] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </motion.button>
      </div>
    </main>
  );
}
