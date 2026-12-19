'use client';

import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { FLUID_LOOKS } from '@/lib/fluidPresets';
import { FluidRenderer } from '@/lib/fluidRenderer';
import { buildFoilArtwork } from '@/lib/foilArtwork';
import { FOIL_LOOKS } from '@/lib/foilPresets';
import { FoilRenderer } from '@/lib/foilRenderer';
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
  onOpenFoilStudio: () => void;
  onOpenFluidStudio: () => void;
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

function FoilPreviewCanvas({ brandName }: { brandName: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerActiveRef = useRef(false);
  const targetRef = useRef({ x: 0.25, y: -0.2 });
  const currentRef = useRef({ x: 0.25, y: -0.2 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 768;
    canvas.height = 480;

    let renderer: FoilRenderer | null = null;
    try {
      renderer = new FoilRenderer(canvas);
    } catch {
      return;
    }

    const previewParams = {
      ...FOIL_LOOKS[2].params,
      format: 'card' as const,
      pattern: 'diffraction' as const,
      baseColor: '#171923',
      foilColor: '#ffffff',
      iridescence: 96,
      filmThickness: 580,
      metalness: 94,
      anisotropy: 72,
      embossDepth: 82,
      glare: 92,
      cardTitle: 'Interference',
      cardSubtitle: `${(brandName || 'Deepak').toUpperCase()} EDITION`,
      cardMeta: '01 · FOIL',
    };

    renderer.uploadArtwork(buildFoilArtwork(previewParams));

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      elapsed += dt;

      if (!pointerActiveRef.current) {
        targetRef.current.x = Math.sin(elapsed * 0.72) * 0.65;
        targetRef.current.y = Math.cos(elapsed * 0.54) * 0.45;
      }

      const lerp = 1 - Math.exp(-dt * 10);
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * lerp;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * lerp;

      renderer?.render(previewParams, currentRef.current, elapsed);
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
          x: Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1)),
          y: Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1)),
        };
      }}
      onPointerLeave={() => {
        pointerActiveRef.current = false;
      }}
      className="w-full h-full block object-cover"
      aria-label="Live interactive preview of Iridescent Foil and Holo Cards"
    />
  );
}

function FluidPreviewCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<FluidRenderer | null>(null);
  const prevRef = useRef({ x: 0.5, y: 0.5, active: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 640;
    canvas.height = 400;

    let renderer: FluidRenderer | null = null;
    try {
      renderer = new FluidRenderer(canvas, 96, 320);
      rendererRef.current = renderer;
    } catch {
      return;
    }

    // Showcase the rich iridescent Oil-on-Water fluid right on the card!
    const previewParams = {
      ...FLUID_LOOKS[2].params, // oil-slick
      curl: 34,
      splatRadius: 0.48,
      force: 62,
      specular: 90,
      relief: 78,
      iridescence: 96,
    };

    renderer.burst(previewParams);

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.025, Math.max(0.004, (now - prev) / 1000));
      prev = now;
      elapsed += dt;

      const ax = 0.5 + Math.sin(elapsed * 0.72) * 0.3;
      const ay = 0.5 + Math.cos(elapsed * 1.12) * 0.24;
      const colors = [previewParams.colorA, previewParams.colorB, previewParams.colorC];
      renderer?.splat(
        ax,
        ay,
        Math.cos(elapsed * 0.72) * 145,
        -Math.sin(elapsed * 1.12) * 145,
        colors[Math.floor(elapsed * 0.8) % 3],
        0.44,
        1,
        false
      );

      renderer?.step(previewParams, dt);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      renderer?.dispose();
      rendererRef.current = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={(e) => {
        const renderer = rendererRef.current;
        if (!renderer) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = 1 - (e.clientY - rect.top) / rect.height;
        if (prevRef.current.active) {
          renderer.splat(
            x,
            y,
            (x - prevRef.current.x) * 1800,
            (y - prevRef.current.y) * 1800,
            '#38bdf8',
            0.48,
            1,
            false
          );
        }
        prevRef.current = { x, y, active: true };
      }}
      onPointerLeave={() => {
        prevRef.current.active = false;
      }}
      className="w-full h-full block object-cover"
      aria-label="Live interactive preview of Fluid and Ink Simulations"
    />
  );
}

export function LibraryHome({
  brandName,
  onOpenWaveStudio,
  onOpenGlassStudio,
  onOpenFoilStudio,
  onOpenFluidStudio,
}: LibraryHomeProps) {
  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 py-10 sm:py-14 flex flex-col justify-center">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-7">
        {/* Card 1: Wave Transitions */}
        <motion.button
          type="button"
          onClick={onOpenWaveStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10] relative">
            <WavePreviewCanvas brandName={brandName} />
          </div>

          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[18px] sm:text-[19px] font-semibold tracking-tight text-[#f5f5f7]">
                Wave Transitions
              </h2>
              <p className="text-[13px] text-[#8e8e9b] leading-snug">
                24 looks · Optical swells & edge cling
              </p>
            </div>

            <span className="shrink-0 w-8 h-8 rounded-full border border-white/[0.1] group-hover:border-white/[0.3] group-hover:bg-white group-hover:text-[#09090c] text-[#a4a4b0] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </motion.button>

        {/* Card 2: Liquid Glass */}
        <motion.button
          type="button"
          onClick={onOpenGlassStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10] relative">
            <GlassPreviewCanvas brandName={brandName} />
          </div>

          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[18px] sm:text-[19px] font-semibold tracking-tight text-[#f5f5f7]">
                Liquid Glass
              </h2>
              <p className="text-[13px] text-[#8e8e9b] leading-snug">
                12 looks · Real refraction lenses
              </p>
            </div>

            <span className="shrink-0 w-8 h-8 rounded-full border border-white/[0.1] group-hover:border-white/[0.3] group-hover:bg-white group-hover:text-[#09090c] text-[#a4a4b0] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </motion.button>

        {/* Card 3: Iridescent Foil & Holo Cards */}
        <motion.button
          type="button"
          onClick={onOpenFoilStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10] relative">
            <FoilPreviewCanvas brandName={brandName} />
          </div>

          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[18px] sm:text-[19px] font-semibold tracking-tight text-[#f5f5f7]">
                Foil & Holo Cards
              </h2>
              <p className="text-[13px] text-[#8e8e9b] leading-snug">
                12 looks · Thin-film & brushed metal
              </p>
            </div>

            <span className="shrink-0 w-8 h-8 rounded-full border border-white/[0.1] group-hover:border-white/[0.3] group-hover:bg-white group-hover:text-[#09090c] text-[#a4a4b0] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </motion.button>

        {/* Card 4: Fluid & Ink Simulations */}
        <motion.button
          type="button"
          onClick={onOpenFluidStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10] relative">
            <FluidPreviewCanvas />
          </div>

          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[18px] sm:text-[19px] font-semibold tracking-tight text-[#f5f5f7]">
                Fluid & Ink
              </h2>
              <p className="text-[13px] text-[#8e8e9b] leading-snug">
                12 looks · Velocity swirls, chrome & ink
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
