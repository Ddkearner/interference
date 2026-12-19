'use client';

import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { CAMERA_LOOKS } from '@/lib/cameraPresets';
import { CameraOpticsRenderer } from '@/lib/cameraRenderer';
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
import { REVEAL_LOOKS, easeReveal } from '@/lib/revealPresets';
import { RevealRenderer } from '@/lib/revealRenderer';
import { buildSceneTextures } from '@/lib/scenes';

interface LibraryHomeProps {
  brandName: string;
  onOpenWaveStudio: () => void;
  onOpenGlassStudio: () => void;
  onOpenFoilStudio: () => void;
  onOpenFluidStudio: () => void;
  onOpenRevealStudio: () => void;
  onOpenCameraStudio: () => void;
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
    canvas.width = 640;
    canvas.height = 400;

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
    canvas.width = 560;
    canvas.height = 350;

    let renderer: FluidRenderer | null = null;
    try {
      renderer = new FluidRenderer(canvas, 80, 280);
      rendererRef.current = renderer;
    } catch {
      return;
    }

    const previewParams = {
      ...FLUID_LOOKS[2].params,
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

function RevealPreviewCanvas({ brandName }: { brandName: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 640;
    canvas.height = 400;

    let renderer: RevealRenderer | null = null;
    try {
      renderer = new RevealRenderer(canvas);
    } catch {
      return;
    }

    renderer.upload('from', buildGlassSceneCanvas('ui-editorial', brandName));
    renderer.upload('to', buildGlassSceneCanvas('ui-dark', brandName));

    const archUrl = PHOTO_SCENE_URLS['photo-arch'];
    const watchUrl = PHOTO_SCENE_URLS['photo-watch'];
    if (archUrl) {
      const img = new Image();
      img.onload = () => renderer?.upload('from', img);
      img.src = archUrl;
    }
    if (watchUrl) {
      const img = new Image();
      img.onload = () => renderer?.upload('to', img);
      img.src = watchUrl;
    }

    // Smooth looping Pixel-Sort Streak showcase
    const previewParams = { ...REVEAL_LOOKS[0].params, duration: 1.8 };
    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      elapsed += dt;
      const cycle = elapsed % 4.6;
      const rawT =
        cycle < 0.5
          ? 0
          : cycle < 2.1
            ? (cycle - 0.5) / 1.6
            : cycle < 2.6
              ? 1
              : cycle < 4.2
                ? 1 - (cycle - 2.6) / 1.6
                : 0;
      renderer?.render(previewParams, easeReveal(rawT, 'easeInOut'), { x: 0.5, y: 0.5 });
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
      aria-label="Live preview of Optical Image Reveals"
    />
  );
}

function CameraPreviewCanvas({ brandName }: { brandName: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerActiveRef = useRef(false);
  const targetRef = useRef({ x: 0.56, y: 0.42 });
  const currentRef = useRef({ x: 0.56, y: 0.42 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 640;
    canvas.height = 400;

    let renderer: CameraOpticsRenderer | null = null;
    try {
      renderer = new CameraOpticsRenderer(canvas);
    } catch {
      return;
    }

    renderer.upload(buildGlassSceneCanvas('ui-dark', brandName));
    const watchUrl = PHOTO_SCENE_URLS['photo-watch'];
    if (watchUrl) {
      const img = new Image();
      img.onload = () => renderer?.upload(img);
      img.src = watchUrl;
    }

    // CineStill 800T halation + subtle anamorphic blue streak showcase
    const previewParams = {
      ...CAMERA_LOOKS[0].params,
      halation: 88,
      anamorphic: 64,
      ghostFlare: 44,
      flareTone: 'blue' as const,
      grain: 30,
      vignette: 42,
    };

    let rafId = 0;
    let prev = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      elapsed += dt;

      if (!pointerActiveRef.current) {
        targetRef.current.x = 0.52 + Math.sin(elapsed * 0.55) * 0.2;
        targetRef.current.y = 0.42 + Math.cos(elapsed * 0.4) * 0.12;
      }

      const lerp = 1 - Math.exp(-dt * 9);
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
          x: Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / rect.width)),
          y: Math.max(0.1, Math.min(0.9, (e.clientY - rect.top) / rect.height)),
        };
      }}
      onPointerLeave={() => {
        pointerActiveRef.current = false;
      }}
      className="w-full h-full block object-cover"
      aria-label="Live interactive preview of Camera and Film Optics"
    />
  );
}

export function LibraryHome({
  brandName,
  onOpenWaveStudio,
  onOpenGlassStudio,
  onOpenFoilStudio,
  onOpenFluidStudio,
  onOpenRevealStudio,
  onOpenCameraStudio,
}: LibraryHomeProps) {
  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-9 sm:py-12 flex flex-col justify-center">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
          transition={{ duration: 0.4, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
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
          onClick={onOpenFoilStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10]">
            <FoilPreviewCanvas brandName={brandName} />
          </div>
          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[#f5f5f7]">
                Foil & Holo Cards
              </h2>
              <p className="text-[12.5px] text-[#8e8e9b] leading-snug">
                12 looks · Thin-film & metal
              </p>
            </div>
            <span className="shrink-0 w-8 h-8 rounded-full border border-white/[0.1] group-hover:border-white/[0.3] group-hover:bg-white group-hover:text-[#09090c] text-[#a4a4b0] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </motion.button>

        <motion.button
          type="button"
          onClick={onOpenFluidStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10]">
            <FluidPreviewCanvas />
          </div>
          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[#f5f5f7]">
                Fluid & Ink
              </h2>
              <p className="text-[12.5px] text-[#8e8e9b] leading-snug">
                12 looks · Swirls, chrome & ink
              </p>
            </div>
            <span className="shrink-0 w-8 h-8 rounded-full border border-white/[0.1] group-hover:border-white/[0.3] group-hover:bg-white group-hover:text-[#09090c] text-[#a4a4b0] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </motion.button>

        <motion.button
          type="button"
          onClick={onOpenRevealStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10]">
            <RevealPreviewCanvas brandName={brandName} />
          </div>
          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[#f5f5f7]">
                Optical Reveals
              </h2>
              <p className="text-[12.5px] text-[#8e8e9b] leading-snug">
                12 looks · Dither, louvers & sort
              </p>
            </div>
            <span className="shrink-0 w-8 h-8 rounded-full border border-white/[0.1] group-hover:border-white/[0.3] group-hover:bg-white group-hover:text-[#09090c] text-[#a4a4b0] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </motion.button>

        <motion.button
          type="button"
          onClick={onOpenCameraStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10]">
            <CameraPreviewCanvas brandName={brandName} />
          </div>
          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[#f5f5f7]">
                Camera & Film
              </h2>
              <p className="text-[12.5px] text-[#8e8e9b] leading-snug">
                12 looks · Halation, flares & grain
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
