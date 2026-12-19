'use client';

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { SmearContext, SmearEasing, SmearParams } from '@/lib/smearPresets';

interface SmearStageProps {
  params: SmearParams;
  context: SmearContext;
  slowMo: boolean;
  autoPlay: boolean;
  brandName: string;
}

const SLIDES = [
  {
    src: '/assets/images/glass_bg_architecture.jpg',
    eyebrow: '01 · Architecture',
    title: 'Concrete Pavilion',
    sub: '24mm prime · morning azimuth light',
    accent: '#f08a6c',
    surface: 'linear-gradient(145deg, #1b2232 0%, #0d1018 100%)',
  },
  {
    src: '/assets/images/glass_bg_product.jpg',
    eyebrow: '02 · Industrial',
    title: 'Machined Vessel',
    sub: 'Anodized aluminum · studio softbox',
    accent: '#38bdf8',
    surface: 'linear-gradient(145deg, #182730 0%, #0c1218 100%)',
  },
  {
    src: '/assets/images/glass_bg_architecture.jpg',
    eyebrow: '03 · Spatial',
    title: 'Cantilever Atrium',
    sub: 'Natural diffusion · limestone & glass',
    accent: '#34d399',
    surface: 'linear-gradient(145deg, #172724 0%, #0b1111 100%)',
  },
  {
    src: '/assets/images/glass_bg_product.jpg',
    eyebrow: '04 · Optical',
    title: 'Monolith Series',
    sub: 'Brushed edge profile · 120Hz study',
    accent: '#a78bfa',
    surface: 'linear-gradient(145deg, #231d32 0%, #0e0c16 100%)',
  },
];

const PAGES = [
  {
    eyebrow: 'Overview',
    title: 'Every surface settles without rigidity.',
    body: 'Velocity-driven anisotropic blur mimics a real camera shutter so fast changes feel calm, grounded, and effortless.',
    stat: '120 Hz',
    statNote: 'Frame-locked optical falloff',
    accent: '#f08a6c',
    bg: 'linear-gradient(155deg, #171822 0%, #0d0e14 100%)',
  },
  {
    eyebrow: 'Metrics',
    title: 'Motion dissolves straight into clarity.',
    body: 'Blur blooms only along the travel axis during peak acceleration and hits 0.0px just before the spring comes to rest.',
    stat: '0.0 px',
    statNote: 'Residual blur at settle',
    accent: '#38bdf8',
    bg: 'linear-gradient(155deg, #121e29 0%, #0b0e14 100%)',
  },
  {
    eyebrow: 'Archive',
    title: 'One primitive across every view.',
    body: 'Drop the exact same directional smear layer onto carousels, routes, bottom sheets, modals, and tab panels.',
    stat: '180°',
    statNote: 'Cinema shutter equivalence',
    accent: '#34d399',
    bg: 'linear-gradient(155deg, #12211e 0%, #0a0f0e 100%)',
  },
];

function evalEasing(t: number, mode: SmearEasing): number {
  const c = Math.max(0, Math.min(1, t));
  if (mode === 'silk') {
    return c >= 1 ? 1 : 1 - Math.pow(2, -9.2 * c);
  }
  if (mode === 'cinematic') {
    // Smooth S-curve acceleration and ultra-long gentle landing
    return c < 0.5
      ? 4 * c * c * c
      : 1 - Math.pow(-2 * c + 2, 3) / 2;
  }
  if (mode === 'spring') {
    if (c >= 1) return 1;
    const w = 10.5;
    const d = 0.78;
    const wd = w * Math.sqrt(1 - d * d);
    return 1 - Math.exp(-d * w * c) * (Math.cos(wd * c) + ((d * w) / wd) * Math.sin(wd * c));
  }
  return 1 - Math.pow(1 - c, 3.6);
}

function axisVector(mechanism: SmearParams['mechanism']): { ax: number; ay: number } {
  if (mechanism === 'drift-y') return { ax: 0, ay: 1 };
  if (mechanism === 'diagonal') return { ax: 0.78, ay: 0.62 };
  if (mechanism === 'zoom-focus' || mechanism === 'optical-dissolve' || mechanism === 'rack-focus' || mechanism === 'aperture-fade') {
    return { ax: 0, ay: 0 };
  }
  return { ax: 1, ay: 0 };
}

function SlideCard({
  index,
  context,
  brandName,
  onCloseModal,
}: {
  index: number;
  context: SmearContext;
  brandName: string;
  onCloseModal?: () => void;
}) {
  if (context === 'carousel') {
    const s = SLIDES[index % SLIDES.length];
    return (
      <div className="relative w-full h-full rounded-2xl overflow-hidden border border-white/[0.12] shadow-2xl select-none">
        <Image
          src={s.src}
          alt=""
          fill
          className="object-cover pointer-events-none"
          draggable={false}
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7 text-white flex items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-medium tracking-[0.12em] uppercase text-white/70">
              {s.eyebrow}
            </div>
            <h3 className="font-display text-[26px] sm:text-[32px] font-bold tracking-tight leading-none">
              {s.title}
            </h3>
            <p className="text-[12.5px] text-white/70 pt-0.5">{s.sub}</p>
          </div>
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 mb-1"
            style={{ background: s.accent, boxShadow: `0 0 14px ${s.accent}` }}
          />
        </div>
      </div>
    );
  }

  if (context === 'pages') {
    const p = PAGES[index % PAGES.length];
    return (
      <div
        className="relative w-full h-full rounded-2xl border border-white/[0.1] p-7 sm:p-9 flex flex-col justify-between shadow-2xl"
        style={{ background: p.bg }}
      >
        <div className="flex items-center justify-between text-[12px] text-white/60">
          <span className="flex items-center gap-2 font-medium text-white/85">
            <span className="w-2 h-2 rounded-full" style={{ background: p.accent }} />
            <span>{p.eyebrow}</span>
          </span>
          <span className="font-mono">{brandName || 'Deepak'}</span>
        </div>

        <div className="space-y-3 max-w-md">
          <h3 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight leading-[1.06] text-white">
            {p.title}
          </h3>
          <p className="text-[14px] leading-relaxed text-white/68">{p.body}</p>
        </div>

        <div className="flex items-end justify-between pt-4 border-t border-white/[0.08]">
          <div>
            <div className="font-display text-[28px] font-semibold tracking-tight text-white tabular-nums">
              {p.stat}
            </div>
            <div className="text-[11.5px] text-white/55">{p.statNote}</div>
          </div>
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: i === index % 3 ? 22 : 6,
                  background: i === index % 3 ? p.accent : 'rgba(255,255,255,0.2)',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (context === 'modal') {
    const s = SLIDES[index % SLIDES.length];
    return (
      <div className="relative w-full h-full rounded-2xl bg-[#14151d] border border-white/[0.14] shadow-[0_32px_90px_rgba(0,0,0,0.68)] overflow-hidden flex flex-col">
        <div className="relative h-[54%] w-full">
          <Image
            src={s.src}
            alt=""
            fill
            className="object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#14151d] via-transparent to-black/25" />
          {onCloseModal && (
            <button
              type="button"
              onClick={onCloseModal}
              aria-label="Close modal"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center transition-colors backdrop-blur-md"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="p-6 flex-1 flex flex-col justify-between">
          <div className="space-y-1.5">
            <div className="text-[11px] uppercase tracking-[0.1em] text-white/55">
              Optical Zoom Focus
            </div>
            <h3 className="font-display text-[22px] font-bold tracking-tight text-white">
              {s.title}
            </h3>
            <p className="text-[13px] text-white/65 leading-relaxed">
              Focus pulls cleanly from soft out-of-focus depth to razor crisp right as scale settles at 1.00.
            </p>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-white/[0.08] text-[12px]">
            <span className="text-white/55">{s.sub}</span>
            <span className="font-semibold" style={{ color: s.accent }}>
              Ready
            </span>
          </div>
        </div>
      </div>
    );
  }

  const p = PAGES[index % PAGES.length];
  return (
    <div
      className="w-full h-full rounded-2xl border border-white/[0.1] p-6 sm:p-7 flex flex-col justify-between"
      style={{ background: p.bg }}
    >
      <div className="space-y-2">
        <div className="text-[11px] uppercase tracking-[0.12em] font-medium" style={{ color: p.accent }}>
          {p.eyebrow}
        </div>
        <h3 className="font-display text-[22px] sm:text-[26px] font-semibold tracking-tight text-white leading-tight">
          {p.title}
        </h3>
        <p className="text-[13.5px] text-white/65 leading-relaxed max-w-md">{p.body}</p>
      </div>
      <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
        <span className="text-[12px] text-white/55">{p.statNote}</span>
        <span className="font-mono text-[13px] font-semibold text-white">{p.stat}</span>
      </div>
    </div>
  );
}

export function SmearStage({
  params,
  context,
  slowMo,
  autoPlay,
  brandName,
}: SmearStageProps) {
  const uid = useId().replace(/:/g, '');
  const inFilterId = `smear-in-${uid}`;
  const outFilterId = `smear-out-${uid}`;

  const itemCount = context === 'carousel' ? SLIDES.length : PAGES.length;
  const [activeIdx, setActiveIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(true);
  const [direction, setDirection] = useState<1 | -1>(1);

  const inBlurRef = useRef<SVGFEGaussianBlurElement | null>(null);
  const outBlurRef = useRef<SVGFEGaussianBlurElement | null>(null);
  const inLayerRef = useRef<HTMLDivElement | null>(null);
  const outLayerRef = useRef<HTMLDivElement | null>(null);
  const ghostRefs = useRef<Array<HTMLDivElement | null>>([]);
  const velBarRef = useRef<HTMLDivElement | null>(null);
  const chromaRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);

  // Live pointer drag state for Carousel feel
  const draggingRef = useRef(false);
  const dragStartRef = useRef(0);
  const dragSamplesRef = useRef<Array<{ t: number; x: number }>>([]);
  const dragOffsetRef = useRef(0);

  const runTransition = useCallback(
    (dir: 1 | -1, isModalOpening?: boolean) => {
      cancelAnimationFrame(rafRef.current);
      const { ax, ay } = axisVector(params.mechanism);
      const isoMix = 1 - params.anisotropy / 100;
      const dur = params.durationMs * (slowMo ? 2.85 : 1);
      const t0 = performance.now();

      const hasOut = isModalOpening === undefined;

      const tick = (now: number) => {
        const u = Math.min(1, (now - t0) / dur);
        const p = evalEasing(u, params.easing);
        const rem = 1 - p;

        // Smooth bell curve peaking early-mid motion and hitting strict 0.00 before settle
        const rawBell = Math.sin(Math.pow(u, 0.72) * Math.PI);
        const speedNorm = Math.max(0, Math.min(1, rawBell * (1 - Math.pow(u, 3.2))));

        const peakBlur = params.blurAmount * speedNorm;
        const bxIn = peakBlur * Math.max(isoMix, Math.abs(ax));
        const byIn = peakBlur * Math.max(isoMix, Math.abs(ay));
        const bxOut = peakBlur * 0.9 * Math.max(isoMix, Math.abs(ax));
        const byOut = peakBlur * 0.9 * Math.max(isoMix, Math.abs(ay));

        inBlurRef.current?.setAttribute('stdDeviation', `${bxIn.toFixed(2)} ${byIn.toFixed(2)}`);
        outBlurRef.current?.setAttribute('stdDeviation', `${bxOut.toFixed(2)} ${byOut.toFixed(2)}`);

        // Live subtle velocity bar underneath
        if (velBarRef.current) {
          velBarRef.current.style.transform = `scaleX(${Math.max(0.02, speedNorm).toFixed(3)})`;
          velBarRef.current.style.opacity = (0.15 + speedNorm * 0.85).toFixed(3);
        }

        // Compute incoming motion
        const inTravel = params.travelPx * dir * rem;
        const ix = inTravel * ax;
        const iy = inTravel * ay;

        const isZoomFamily =
          params.mechanism === 'zoom-focus' ||
          params.mechanism === 'rack-focus' ||
          params.mechanism === 'aperture-fade' ||
          context === 'modal';

        const modalSign = isModalOpening === false ? 1 : -1;
        const baseScale = isZoomFamily
          ? 1 + modalSign * (params.zoomDepth / 100) * rem
          : 1 - (params.zoomDepth / 100) * 0.65 * rem;

        const stretchAmt = (params.stretch / 100) * 0.065 * speedNorm;
        const sx = baseScale + stretchAmt * Math.abs(ax);
        const sy = baseScale + stretchAmt * Math.abs(ay);
        const bloomAmt = 1 + (params.bloom / 100) * 0.22 * speedNorm;

        if (inLayerRef.current) {
          inLayerRef.current.style.transform = `translate3d(${ix.toFixed(1)}px, ${iy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
          inLayerRef.current.style.opacity =
            isModalOpening === false
              ? rem.toFixed(3)
              : (0.18 + Math.pow(p, 0.75) * 0.82).toFixed(3);
          const filterParts: string[] = [];
          if (speedNorm > 0.02) filterParts.push(`url(#${inFilterId})`);
          if (params.bloom > 0 && speedNorm > 0.02) {
            filterParts.push(`brightness(${bloomAmt.toFixed(3)})`);
          }
          inLayerRef.current.style.filter = filterParts.length ? filterParts.join(' ') : 'none';
        }

        // Compute outgoing motion (glides smoothly out in opposite direction)
        if (hasOut && outLayerRef.current) {
          const outP = Math.min(1, p * (params.mechanism === 'parallax-dolly' ? 0.76 : 1.05));
          const ox = -params.travelPx * dir * ax * outP * (params.mechanism === 'parallax-dolly' ? 0.58 : 0.92);
          const oy = -params.travelPx * dir * ay * outP * 0.92;
          const oScale = isZoomFamily
            ? 1 - (params.zoomDepth / 100) * 0.7 * outP
            : 1 - 0.03 * outP;
          outLayerRef.current.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0) scale(${oScale.toFixed(3)})`;
          outLayerRef.current.style.opacity = Math.max(0, 1 - Math.pow(outP, 0.85)).toFixed(3);
          outLayerRef.current.style.filter = speedNorm > 0.02 ? `url(#${outFilterId})` : 'none';
        }

        // Subtle RGB cinema fringe peaking strictly mid-velocity
        if (chromaRef.current) {
          if (params.chromatic > 0 && speedNorm > 0.05) {
            const shift = (params.chromatic / 100) * 14 * speedNorm * dir;
            chromaRef.current.style.opacity = ((params.chromatic / 100) * 0.34 * speedNorm).toFixed(3);
            chromaRef.current.style.transform = `translate3d(${(ix - shift * ax).toFixed(1)}px, ${(iy - shift * ay).toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
          } else {
            chromaRef.current.style.opacity = '0';
          }
        }

        // Soft multi-ghost shutter exposure trail
        const gCount = params.ghostCount;
        const spread = (params.shutterAngle / 100) * 28;
        for (let i = 0; i < 5; i++) {
          const el = ghostRefs.current[i];
          if (!el) continue;
          if (i < gCount && speedNorm > 0.06 && (ax !== 0 || ay !== 0)) {
            const lag = (i + 1) * spread * speedNorm * dir;
            el.style.transform = `translate3d(${(ix + lag * ax).toFixed(1)}px, ${(iy + lag * ay).toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
            el.style.opacity = ((0.26 / (i + 1)) * speedNorm).toFixed(3);
            el.style.filter = `url(#${inFilterId})`;
          } else {
            el.style.opacity = '0';
          }
        }

        if (u < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          if (inLayerRef.current) {
            inLayerRef.current.style.transform = 'none';
            inLayerRef.current.style.opacity = isModalOpening === false ? '0' : '1';
            inLayerRef.current.style.filter = 'none';
          }
          if (chromaRef.current) chromaRef.current.style.opacity = '0';
          for (let i = 0; i < 5; i++) {
            const el = ghostRefs.current[i];
            if (el) el.style.opacity = '0';
          }
          inBlurRef.current?.setAttribute('stdDeviation', '0 0');
          outBlurRef.current?.setAttribute('stdDeviation', '0 0');
          if (velBarRef.current) {
            velBarRef.current.style.transform = 'scaleX(0.02)';
            velBarRef.current.style.opacity = '0.15';
          }
          setPrevIdx(null);
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [params, slowMo, context, inFilterId, outFilterId]
  );

  const goStep = useCallback(
    (dir: 1 | -1) => {
      if (context === 'modal') {
        setModalOpen(true);
        setPrevIdx(activeIdx);
        setActiveIdx((i) => (i + dir + itemCount) % itemCount);
        setDirection(dir);
        runTransition(dir, true);
        return;
      }
      setPrevIdx(activeIdx);
      setActiveIdx((i) => (i + dir + itemCount) % itemCount);
      setDirection(dir);
      runTransition(dir);
    },
    [activeIdx, itemCount, context, runTransition]
  );

  const jumpTo = useCallback(
    (next: number) => {
      if (next === activeIdx) return;
      const dir: 1 | -1 = next > activeIdx ? 1 : -1;
      setPrevIdx(activeIdx);
      setActiveIdx(next);
      setDirection(dir);
      runTransition(dir);
    },
    [activeIdx, runTransition]
  );

  // Trigger a soothing replay whenever user switches mechanism or context
  useEffect(() => {
    const id = window.setTimeout(() => {
      runTransition(1, context === 'modal' ? true : undefined);
    }, 60);
    return () => {
      window.clearTimeout(id);
      cancelAnimationFrame(rafRef.current);
    };
  }, [params.mechanism, context, runTransition]);

  // Gentle auto-play loop for soothing inspection
  useEffect(() => {
    if (!autoPlay) return;
    const wait = Math.max(1900, params.durationMs * (slowMo ? 2.85 : 1) + 1250);
    const id = window.setInterval(() => {
      goStep(1);
    }, wait);
    return () => window.clearInterval(id);
  }, [autoPlay, params.durationMs, slowMo, goStep]);

  // Direct finger/mouse flick on Carousel for authentic live velocity blur
  const onCarouselDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (context !== 'carousel') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    cancelAnimationFrame(rafRef.current);
    draggingRef.current = true;
    dragStartRef.current = e.clientX;
    dragOffsetRef.current = 0;
    dragSamplesRef.current = [{ t: performance.now(), x: e.clientX }];
  };

  const onCarouselMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const now = performance.now();
    dragSamplesRef.current.push({ t: now, x: e.clientX });
    while (dragSamplesRef.current.length > 5 && now - dragSamplesRef.current[0].t > 100) {
      dragSamplesRef.current.shift();
    }
    const dx = e.clientX - dragStartRef.current;
    dragOffsetRef.current = dx;
    const s = dragSamplesRef.current;
    let vel = 0;
    if (s.length >= 2) {
      vel = (s[s.length - 1].x - s[0].x) / Math.max(0.01, (s[s.length - 1].t - s[0].t) / 1000);
    }
    const blur = Math.min(params.blurAmount, Math.abs(vel) / 85);
    inBlurRef.current?.setAttribute('stdDeviation', `${blur.toFixed(2)} 0.2`);
    if (inLayerRef.current) {
      inLayerRef.current.style.transform = `translate3d(${dx * 0.72}px, 0, 0)`;
      inLayerRef.current.style.filter = blur > 0.4 ? `url(#${inFilterId})` : 'none';
    }
    if (velBarRef.current) {
      const n = Math.min(1, Math.abs(vel) / 1600);
      velBarRef.current.style.transform = `scaleX(${Math.max(0.02, n).toFixed(3)})`;
      velBarRef.current.style.opacity = (0.15 + n * 0.85).toFixed(3);
    }
  };

  const onCarouselUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    const s = dragSamplesRef.current;
    let vel = 0;
    if (s.length >= 2) {
      vel = (s[s.length - 1].x - s[0].x) / Math.max(0.01, (s[s.length - 1].t - s[0].t) / 1000);
    }
    const dx = dragOffsetRef.current;
    if (dx < -48 || vel < -320) {
      goStep(1);
    } else if (dx > 48 || vel > 320) {
      goStep(-1);
    } else {
      runTransition(dx < 0 ? 1 : -1);
    }
  };

  const frameStyle =
    context === 'carousel'
      ? 'w-full max-w-[660px] h-[350px] sm:h-[370px]'
      : context === 'pages'
        ? 'w-full max-w-[640px] h-[360px]'
        : context === 'modal'
          ? 'w-full max-w-[440px] h-[370px]'
          : 'w-full max-w-[580px] h-[250px]';

  return (
    <div className="w-full flex flex-col items-center justify-center gap-5">
      {/* Real anisotropic SVG directional blur filters */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={inFilterId} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur ref={inBlurRef} in="SourceGraphic" stdDeviation="0 0" />
          </filter>
          <filter id={outFilterId} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur ref={outBlurRef} in="SourceGraphic" stdDeviation="0 0" />
          </filter>
        </defs>
      </svg>

      {/* Tabs strip directly above surface when testing Tabs context */}
      {context === 'tabs' && (
        <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/[0.08]">
          {PAGES.map((tab, i) => (
            <button
              key={tab.eyebrow}
              type="button"
              onClick={() => jumpTo(i)}
              className={`px-4 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors ${
                activeIdx % PAGES.length === i
                  ? 'bg-white text-[#09090c]'
                  : 'text-[#9b9ba8] hover:text-white'
              }`}
            >
              {tab.eyebrow}
            </button>
          ))}
        </div>
      )}

      {/* Main animated viewport surface */}
      <div
        onPointerDown={onCarouselDown}
        onPointerMove={onCarouselMove}
        onPointerUp={onCarouselUp}
        onPointerCancel={onCarouselUp}
        className={`relative ${frameStyle} ${context === 'carousel' ? 'cursor-grab active:cursor-grabbing touch-none' : ''}`}
      >
        {/* Outgoing smeared frame */}
        {prevIdx !== null && (
          <div
            ref={outLayerRef}
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none will-change-transform"
          >
            <SlideCard index={prevIdx} context={context} brandName={brandName} />
          </div>
        )}

        {/* Weighted 180° cinema shutter ghost trail */}
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            ref={(el) => {
              ghostRefs.current[i] = el;
            }}
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-0 will-change-transform"
          >
            <SlideCard index={activeIdx} context={context} brandName={brandName} />
          </div>
        ))}

        {/* Subtle chromatic lens fringe layer peaking only at mid-velocity */}
        <div
          ref={chromaRef}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-0 rounded-2xl border border-sky-400/70 mix-blend-screen"
          style={{
            boxShadow: 'inset 8px 0 24px rgba(56,189,248,0.4), inset -8px 0 24px rgba(251,146,60,0.4)',
          }}
        />

        {/* Primary crisp incoming surface */}
        <div
          ref={inLayerRef}
          className="absolute inset-0 will-change-transform"
          style={{ opacity: context === 'modal' && !modalOpen ? 0 : 1 }}
        >
          <SlideCard
            index={activeIdx}
            context={context}
            brandName={brandName}
            onCloseModal={
              context === 'modal'
                ? () => {
                    setModalOpen(false);
                    runTransition(direction, false);
                  }
                : undefined
            }
          />
        </div>

        {/* Reopen button when user dismisses the modal */}
        {context === 'modal' && !modalOpen && (
          <div className="absolute inset-0 flex items-center justify-center">
            <button
              type="button"
              onClick={() => {
                setModalOpen(true);
                runTransition(1, true);
              }}
              className="px-5 py-2.5 rounded-xl bg-white hover:bg-white/90 text-[#09090c] text-[13px] font-semibold transition-colors"
            >
              Open Modal
            </button>
          </div>
        )}
      </div>

      {/* Whisper-quiet live blur intensity bar */}
      <div className="w-40 h-[2px] rounded-full bg-white/[0.1] overflow-hidden" aria-hidden="true">
        <div
          ref={velBarRef}
          className="w-full h-full bg-[#f08a6c] origin-center"
          style={{ transform: 'scaleX(0.02)', opacity: 0.15 }}
        />
      </div>

      {/* Minimal Prev / Dots / Next controls */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => goStep(-1)}
          aria-label="Previous frame"
          className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.08] text-white flex items-center justify-center transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 px-1">
          {Array.from({ length: itemCount }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => jumpTo(i)}
              aria-label={`Jump to frame ${i + 1}`}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: activeIdx % itemCount === i ? 24 : 6,
                background: activeIdx % itemCount === i ? '#f5f5f7' : 'rgba(255,255,255,0.22)',
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => goStep(1)}
          aria-label="Next frame"
          className="w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.08] text-white flex items-center justify-center transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
