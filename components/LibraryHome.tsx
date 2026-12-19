'use client';

import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import Image from 'next/image';
import { useEffect, useId, useRef } from 'react';
import { ProgressiveEdgeOverlay } from '@/components/library/ProgressiveEdgeOverlay';
import { EDGE_VARIANTS } from '@/lib/edgePresets';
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
  onOpenEdgeStudio: () => void;
  onOpenSmearStudio: () => void;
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
      const img = new window.Image();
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

function EdgePreviewStage() {
  const previewParams = {
    ...EDGE_VARIANTS[0].params,
    spanPx: 92,
    maxBlur: 20,
    layers: 6,
    tintOpacity: 24,
    hairline: 45,
  };

  return (
    <div
      aria-hidden="true"
      className="w-full h-full relative overflow-hidden bg-[#09090d]"
    >
      {/* Slowly gliding photography + typography passing underneath real stepped blur strata */}
      <motion.div
        animate={{ y: [0, -148, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="px-5 pt-16 pb-10 space-y-3"
      >
        <div className="relative h-28 rounded-xl overflow-hidden border border-white/[0.08]">
          <Image
            src="/assets/images/glass_bg_architecture.jpg"
            alt=""
            fill
            className="object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
          <div className="absolute bottom-2.5 left-3 text-[12px] font-semibold text-white">
            Concrete Pavilion
          </div>
        </div>
        <div className="px-1">
          <div className="font-display text-[17px] font-semibold tracking-tight text-white">
            Optical Falloff
          </div>
          <div className="text-[11px] text-white/55 mt-0.5">
            6 stacked blur masks · zero hard seam
          </div>
        </div>
        <div className="relative h-28 rounded-xl overflow-hidden border border-white/[0.08]">
          <Image
            src="/assets/images/glass_bg_product.jpg"
            alt=""
            fill
            className="object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
          <div className="absolute bottom-2.5 left-3 text-[12px] font-semibold text-white">
            Machined Vessel
          </div>
        </div>
      </motion.div>

      <ProgressiveEdgeOverlay params={previewParams} side="top" scrollRatio={1} />
      <ProgressiveEdgeOverlay params={{ ...previewParams, spanPx: 68, hairline: 0 }} side="bottom" scrollRatio={1} />

      <div className="absolute inset-x-0 top-0 h-11 px-4 z-30 flex items-center justify-between text-[11px] font-medium text-white/90">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#f08a6c]" />
          <span>Sticky Header</span>
        </span>
        <span className="font-mono text-white/55">6× blur</span>
      </div>
    </div>
  );
}

function SmearPreviewStage() {
  const filterId = `home-smear-${useId().replace(/:/g, '')}`;
  const blurRef = useRef<SVGFEGaussianBlurElement | null>(null);
  const cardARef = useRef<HTMLDivElement | null>(null);
  const cardBRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    const cycleMs = 3100;
    const moveMs = 760;
    const t0 = performance.now();

    const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t));

    const frame = (now: number) => {
      const elapsed = (now - t0) % (cycleMs * 2);
      const isSecond = elapsed >= cycleMs;
      const local = elapsed % cycleMs;
      const u = Math.min(1, local / moveMs);
      const p = easeOutExpo(u);
      const rem = 1 - p;

      const bell = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const speedNorm = local < moveMs ? Math.max(0, Math.min(1, bell * (1 - Math.pow(u, 3)))) : 0;
      const bx = (speedNorm * 20).toFixed(2);

      blurRef.current?.setAttribute('stdDeviation', `${bx} 0.25`);

      const inEl = isSecond ? cardBRef.current : cardARef.current;
      const outEl = isSecond ? cardARef.current : cardBRef.current;

      if (inEl) {
        inEl.style.transform = `translate3d(${(rem * 110).toFixed(1)}px, 0, 0) scale(${(0.96 + p * 0.04).toFixed(3)})`;
        inEl.style.opacity = (0.25 + p * 0.75).toFixed(3);
        inEl.style.filter = speedNorm > 0.03 ? `url(#${filterId})` : 'none';
      }
      if (outEl) {
        outEl.style.transform = `translate3d(${(-p * 110).toFixed(1)}px, 0, 0) scale(${(1 - p * 0.04).toFixed(3)})`;
        outEl.style.opacity = Math.max(0, 1 - p * 1.15).toFixed(3);
        outEl.style.filter = speedNorm > 0.03 ? `url(#${filterId})` : 'none';
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [filterId]);

  return (
    <div
      aria-hidden="true"
      className="w-full h-full relative flex items-center justify-center overflow-hidden p-5"
      style={{
        background:
          'radial-gradient(circle at 50% 22%, #20222d 0%, #111218 60%, #09090d 100%)',
      }}
    >
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={filterId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur ref={blurRef} in="SourceGraphic" stdDeviation="0 0" />
          </filter>
        </defs>
      </svg>

      <div className="relative w-full h-full">
        <div
          ref={cardARef}
          className="absolute inset-0 rounded-xl overflow-hidden border border-white/[0.12] shadow-2xl"
        >
          <Image
            src="/assets/images/glass_bg_architecture.jpg"
            alt=""
            fill
            className="object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-white/65">01 · Frame</div>
              <div className="font-display text-[16px] font-semibold leading-tight">Concrete Pavilion</div>
            </div>
            <span className="font-mono text-[10.5px] text-white/65">120Hz</span>
          </div>
        </div>

        <div
          ref={cardBRef}
          className="absolute inset-0 rounded-xl overflow-hidden border border-white/[0.12] shadow-2xl"
          style={{ opacity: 0 }}
        >
          <Image
            src="/assets/images/glass_bg_product.jpg"
            alt=""
            fill
            className="object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-white/65">02 · Frame</div>
              <div className="font-display text-[16px] font-semibold leading-tight">Machined Vessel</div>
            </div>
            <span className="font-mono text-[10.5px] text-white/65">180°</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LibraryHome({
  brandName,
  onOpenWaveStudio,
  onOpenGlassStudio,
  onOpenEdgeStudio,
  onOpenSmearStudio,
}: LibraryHomeProps) {
  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 py-10 sm:py-12 flex flex-col justify-center">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                24 looks · Optical swells &amp; edge cling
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
          onClick={onOpenEdgeStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10]">
            <EdgePreviewStage />
          </div>
          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[#f5f5f7]">
                Progressive Edge
              </h2>
              <p className="text-[12.5px] text-[#8e8e9b] leading-snug">
                12 variants · Optical blur &amp; scroll masks
              </p>
            </div>
            <span className="shrink-0 w-8 h-8 rounded-full border border-white/[0.1] group-hover:border-white/[0.3] group-hover:bg-white group-hover:text-[#09090c] text-[#a4a4b0] flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </motion.button>

        <motion.button
          type="button"
          onClick={onOpenSmearStudio}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="group text-left rounded-2xl bg-[#101015] border border-white/[0.08] hover:border-white/[0.22] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08a6c]"
        >
          <div className="aspect-[16/10] w-full overflow-hidden bg-[#0c0c10]">
            <SmearPreviewStage />
          </div>
          <div className="p-5 flex-1 flex items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[#f5f5f7]">
                Motion-Smear
              </h2>
              <p className="text-[12.5px] text-[#8e8e9b] leading-snug">
                12 variants · Directional blur &amp; focus pull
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
