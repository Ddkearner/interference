'use client';

import { Code2, Layers, Pause, Play, RotateCcw } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SegmentedControl, SliderRow, ToggleRow } from '@/components/ControlRow';
import { buildEdgeExport } from '@/lib/edgeExport';
import {
  EDGE_SCENES,
  EDGE_VARIANTS,
  type EdgeParams,
  type EdgePlacement,
  type EdgeScene,
} from '@/lib/edgePresets';
import type { LibraryExportSpec } from '@/lib/libraryCodeGenerator';
import { ProgressiveEdgeOverlay } from './ProgressiveEdgeOverlay';

interface EdgeLabProps {
  brandName: string;
  onExport: (spec: LibraryExportSpec) => void;
}

type InspectorTab = 'variants' | 'tune';

const GALLERY_CARDS = [
  {
    src: '/assets/images/glass_bg_architecture.jpg',
    title: 'Concrete Pavilion',
    meta: 'Architecture · 24mm Prime',
  },
  {
    src: '/assets/images/glass_bg_product.jpg',
    title: 'Machined Vessel',
    meta: 'Product Study · Daylight',
  },
  {
    src: '/assets/images/glass_bg_architecture.jpg',
    title: 'Sunlit Atrium',
    meta: 'Spatial · f/2.8',
  },
  {
    src: '/assets/images/glass_bg_product.jpg',
    title: 'Brushed Alloy',
    meta: 'Industrial · Studio',
  },
  {
    src: '/assets/images/glass_bg_architecture.jpg',
    title: 'Cantilever Horizon',
    meta: 'Exterior · Morning',
  },
];

const FEED_ROWS = [
  { title: 'Stepped mask strata eliminate banding', meta: 'Optics · 7 layers', accent: '#f08a6c' },
  { title: 'Scroll-linked hairline dividers stay invisible at rest', meta: 'Chrome · sticky top', accent: '#38bdf8' },
  { title: 'Velocity-aware blur stretches on rapid flicks', meta: 'Physics · px/s', accent: '#818cf8' },
  { title: 'Chromatic prism edge softens dark photography', meta: 'Refraction · RGB', accent: '#34d399' },
  { title: 'Micro-grain dither removes 8-bit gradient steps', meta: 'Surface · SVG noise', accent: '#fbbf24' },
  { title: 'Horizontal masks fade carousels cleanly at both sides', meta: 'Layout · overflow-x', accent: '#f472b6' },
  { title: 'Parallax aperture slows deep media layers', meta: 'Depth · 0.6x rate', accent: '#2dd4bf' },
  { title: 'Daylight veil keeps black typography legible', meta: 'Contrast · light UI', accent: '#fb923c' },
  { title: 'Tall hero headers compress smoothly on scroll', meta: 'Sticky · adaptive', accent: '#a78bfa' },
  { title: 'Four-edge radial vignette frames dense canvases', meta: 'Aperture · ellipse', accent: '#60a5fa' },
];

export function EdgeLab({ brandName, onExport }: EdgeLabProps) {
  const [activeId, setActiveId] = useState<string>(EDGE_VARIANTS[0].id);
  const [params, setParams] = useState<EdgeParams>(() => ({ ...EDGE_VARIANTS[0].params }));
  const [scene, setScene] = useState<EdgeScene>(EDGE_VARIANTS[0].defaultScene);
  const [tab, setTab] = useState<InspectorTab>('variants');
  const [autoScroll, setAutoScroll] = useState(true);

  const [scrollPos, setScrollPos] = useState(0);
  const [velocity, setVelocity] = useState(0);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollRef = useRef({ pos: 0, time: 0 });
  const velDecayTimerRef = useRef<number | null>(null);
  const autoDirRef = useRef(1);

  const activeVariant = EDGE_VARIANTS.find((v) => v.id === activeId) || EDGE_VARIANTS[0];
  const isHorizontal = params.placement === 'sides';
  const isLightScene = scene === 'light' || params.behavior === 'tint';

  const updateParam = useCallback(
    <K extends keyof EdgeParams>(key: K, value: EdgeParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleSelectVariant = (id: string) => {
    const v = EDGE_VARIANTS.find((x) => x.id === id);
    if (!v) return;
    setActiveId(v.id);
    setParams({ ...v.params });
    setScene(v.defaultScene);
    setScrollPos(0);
    setVelocity(0);
    autoDirRef.current = 1;
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = 0;
      scrollerRef.current.scrollLeft = 0;
    }
  };

  // Gentle auto-scroll so users see progressive blur & velocity motion effortlessly
  useEffect(() => {
    if (!autoScroll) return;
    let rafId = 0;
    let prev = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;
      const el = scrollerRef.current;
      if (el) {
        const speed = params.behavior === 'velocity' ? 145 : 64;
        if (isHorizontal) {
          const max = Math.max(0, el.scrollWidth - el.clientWidth);
          if (max > 4) {
            let next = el.scrollLeft + autoDirRef.current * speed * dt;
            if (next >= max) {
              next = max;
              autoDirRef.current = -1;
            } else if (next <= 0) {
              next = 0;
              autoDirRef.current = 1;
            }
            el.scrollLeft = next;
          }
        } else {
          const max = Math.max(0, el.scrollHeight - el.clientHeight);
          if (max > 4) {
            let next = el.scrollTop + autoDirRef.current * speed * dt;
            if (next >= max) {
              next = max;
              autoDirRef.current = -1;
            } else if (next <= 0) {
              next = 0;
              autoDirRef.current = 1;
            }
            el.scrollTop = next;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoScroll, isHorizontal, params.behavior]);

  useEffect(() => {
    return () => {
      if (velDecayTimerRef.current) window.clearTimeout(velDecayTimerRef.current);
    };
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const pos = isHorizontal ? el.scrollLeft : el.scrollTop;
    const now = performance.now();
    const dt = Math.max(8, now - lastScrollRef.current.time) / 1000;
    const rawVel = (pos - lastScrollRef.current.pos) / dt;
    lastScrollRef.current = { pos, time: now };

    setScrollPos(pos);
    setVelocity(Math.max(-1800, Math.min(1800, rawVel)));

    if (velDecayTimerRef.current) window.clearTimeout(velDecayTimerRef.current);
    velDecayTimerRef.current = window.setTimeout(() => {
      setVelocity(0);
    }, 110);
  }, [isHorizontal]);

  const scrollRatio = Math.min(1, scrollPos / 72);
  const velCompressScale =
    params.behavior === 'velocity' || params.velocityStrength > 0
      ? Math.max(0.955, 1 - Math.min(0.045, (Math.abs(velocity) / 1800) * (params.velocityStrength / 100) * 0.045))
      : 1;
  const velSkew =
    params.behavior === 'velocity' || params.velocityStrength > 0
      ? Math.max(-2.2, Math.min(2.2, (velocity / 1400) * (params.velocityStrength / 100) * 1.8))
      : 0;

  const parallaxOffset =
    params.parallaxStrength > 0 ? Math.round((scrollPos * params.parallaxStrength) / 140) : 0;

  const showTopEdge =
    params.behavior === 'radial' || params.placement === 'top' || params.placement === 'both';
  const showBottomEdge =
    params.behavior !== 'radial' && (params.placement === 'bottom' || params.placement === 'both');
  const showSideEdges = params.behavior !== 'radial' && params.placement === 'sides';

  const headerH =
    params.behavior === 'shrink'
      ? Math.round(92 - 36 * scrollRatio)
      : 58;

  return (
    <div className="flex flex-col lg:flex-row gap-5 items-stretch">
      {/* Main live scrollable optical stage */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div
          className="relative w-full h-[540px] rounded-2xl overflow-hidden border border-white/[0.08] shadow-2xl"
          style={{
            background: isLightScene ? '#f5f6f8' : '#09090d',
            color: isLightScene ? '#111827' : '#f5f5f7',
          }}
        >
          {/* Floating real header sitting above the progressive optical edge */}
          {!isHorizontal && params.behavior !== 'radial' && (
            <div
              className="absolute inset-x-0 top-0 z-30 px-6 flex items-center justify-between pointer-events-none transition-[height] duration-150 ease-out"
              style={{ height: headerH }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: isLightScene ? '#111827' : '#f08a6c' }}
                />
                <span
                  className="font-display font-semibold tracking-tight transition-all duration-150"
                  style={{ fontSize: params.behavior === 'shrink' ? `${Math.round(20 - 5 * scrollRatio)}px` : '14.5px' }}
                >
                  {brandName || 'Deepak'} · {activeVariant.name}
                </span>
              </div>
              <span className="text-[11.5px] font-mono tabular-nums opacity-65">
                {Math.round(scrollPos)}px
              </span>
            </div>
          )}

          {/* Live progressive optical edge overlays */}
          {showTopEdge && (
            <ProgressiveEdgeOverlay
              params={params}
              side="top"
              scrollRatio={scrollRatio}
              velocity={velocity}
            />
          )}
          {showBottomEdge && (
            <ProgressiveEdgeOverlay
              params={params}
              side="bottom"
              scrollRatio={scrollRatio}
              velocity={velocity}
            />
          )}
          {showSideEdges && (
            <>
              <ProgressiveEdgeOverlay
                params={params}
                side="left"
                scrollRatio={scrollRatio}
                velocity={velocity}
              />
              <ProgressiveEdgeOverlay
                params={params}
                side="right"
                scrollRatio={scrollRatio}
                velocity={velocity}
              />
            </>
          )}

          {/* Real native scrollable content passing underneath the blur layers */}
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            onWheel={() => setAutoScroll(false)}
            onPointerDown={() => setAutoScroll(false)}
            className={`w-full h-full ${
              isHorizontal
                ? 'overflow-x-auto overflow-y-hidden flex items-center gap-5 px-28 py-8'
                : 'overflow-y-auto overflow-x-hidden px-6 sm:px-9'
            }`}
            style={
              isHorizontal
                ? undefined
                : { paddingTop: 108, paddingBottom: 140 }
            }
          >
            {/* Horizontal Carousel Mode */}
            {isHorizontal ? (
              GALLERY_CARDS.map((card, i) => (
                <article
                  key={`${card.title}-${i}`}
                  className="shrink-0 w-[300px] sm:w-[340px] h-[360px] rounded-2xl overflow-hidden relative border border-white/[0.1] shadow-xl"
                >
                  <Image
                    src={card.src}
                    alt=""
                    fill
                    className="object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <div className="text-[11px] text-white/70">{card.meta}</div>
                    <h3 className="font-display text-[19px] font-semibold tracking-tight mt-0.5">
                      {card.title}
                    </h3>
                  </div>
                </article>
              ))
            ) : (
              <div
                className="max-w-2xl mx-auto space-y-6 transition-transform duration-100 ease-out origin-center"
                style={{
                  transform: `scaleY(${velCompressScale.toFixed(4)}) skewY(${velSkew.toFixed(2)}deg)`,
                }}
              >
                {scene === 'gallery' && (
                  <>
                    {GALLERY_CARDS.map((card, i) => (
                      <article
                        key={`${card.title}-${i}`}
                        className="relative h-[240px] sm:h-[260px] rounded-2xl overflow-hidden border border-white/[0.08] shadow-xl"
                      >
                        <div
                          className="absolute inset-0 -top-8 -bottom-8 transition-transform duration-75"
                          style={{
                            transform: `translateY(${((parallaxOffset + i * 6) % 44) - 22}px)`,
                          }}
                        >
                          <Image
                            src={card.src}
                            alt=""
                            fill
                            className="object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-5 text-white flex items-end justify-between gap-4">
                          <div>
                            <div className="text-[11px] text-white/70">{card.meta}</div>
                            <h3 className="font-display text-[20px] font-semibold tracking-tight mt-0.5">
                              {card.title}
                            </h3>
                          </div>
                          <span className="font-mono text-[11px] text-white/60">
                            0{i + 1}
                          </span>
                        </div>
                      </article>
                    ))}
                  </>
                )}

                {scene === 'editorial' && (
                  <>
                    <div className="space-y-2 pb-2">
                      <div className="text-[11.5px] uppercase tracking-[0.14em] opacity-55">
                        Optical Interfaces
                      </div>
                      <h2 className="font-display text-[32px] sm:text-[40px] font-bold tracking-tight leading-[1.06]">
                        Soft horizons change how depth reads on glass.
                      </h2>
                    </div>

                    <div className="relative h-[240px] rounded-2xl overflow-hidden border border-white/[0.08]">
                      <Image
                        src="/assets/images/glass_bg_architecture.jpg"
                        alt=""
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    <p className="text-[15.5px] leading-[1.7] opacity-82">
                      A single CSS gradient blur creates an abrupt line where sharp text suddenly clips behind frost. Stacking multiple overlapping backdrop-filter masks along an exponential curve mirrors real optical falloff—so typography, photography, and interface controls melt smoothly out of focus.
                    </p>

                    <div className="relative h-[220px] rounded-2xl overflow-hidden border border-white/[0.08]">
                      <Image
                        src="/assets/images/glass_bg_product.jpg"
                        alt=""
                        fill
                        className="object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    <p className="text-[15.5px] leading-[1.7] opacity-82">
                      Place this primitive on sticky navigation bars, bottom modal actions, dense chat feeds, reading drawers, or horizontal carousels. Turn on the strata guide to inspect every stacked mask boundary directly in the viewport.
                    </p>

                    <div className="grid grid-cols-2 gap-4 pb-4">
                      <div className="rounded-2xl p-5 border border-white/[0.08] bg-white/[0.04]">
                        <div className="font-display text-[26px] font-semibold tabular-nums">
                          {params.layers}×
                        </div>
                        <div className="text-[12px] opacity-60 mt-1">
                          Overlapping mask strata
                        </div>
                      </div>
                      <div className="rounded-2xl p-5 border border-white/[0.08] bg-white/[0.04]">
                        <div className="font-display text-[26px] font-semibold tabular-nums">
                          {params.maxBlur}px
                        </div>
                        <div className="text-[12px] opacity-60 mt-1">
                          Peak optical blur radius
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {scene === 'feed' && (
                  <div className="space-y-3">
                    {FEED_ROWS.map((row, i) => (
                      <div
                        key={row.title}
                        className={`rounded-xl p-4 border flex items-center justify-between gap-4 ${
                          isLightScene
                            ? 'bg-white border-black/[0.07]'
                            : 'bg-white/[0.04] border-white/[0.07]'
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ background: row.accent }}
                          />
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-medium truncate">
                              {row.title}
                            </div>
                            <div className="text-[11.5px] opacity-55 mt-0.5">
                              {row.meta}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] opacity-45 shrink-0">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {scene === 'light' && (
                  <>
                    <div className="space-y-2">
                      <div className="text-[11.5px] uppercase tracking-[0.14em] text-slate-500">
                        Daylight Surface
                      </div>
                      <h2 className="font-display text-[32px] font-bold tracking-tight text-slate-900 leading-[1.08]">
                        Crisp legibility over bright imagery.
                      </h2>
                    </div>

                    {GALLERY_CARDS.slice(0, 4).map((card, i) => (
                      <div
                        key={`light-${card.title}-${i}`}
                        className="rounded-2xl overflow-hidden bg-white border border-black/[0.08] shadow-sm"
                      >
                        <div className="relative h-[180px] w-full">
                          <Image
                            src={card.src}
                            alt=""
                            fill
                            className="object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="p-4 flex items-center justify-between">
                          <div>
                            <div className="text-[14px] font-semibold text-slate-900">
                              {card.title}
                            </div>
                            <div className="text-[12px] text-slate-500">{card.meta}</div>
                          </div>
                          <span className="text-[11.5px] font-mono text-slate-400">
                            0{i + 1}
                          </span>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Clean controls bar under viewport */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAutoScroll((a) => !a)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                autoScroll
                  ? 'bg-[#f5f5f7] text-[#09090c]'
                  : 'bg-white/[0.06] text-[#a4a4b0] hover:text-white hover:bg-white/[0.12]'
              }`}
            >
              {autoScroll ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{autoScroll ? 'Pause scroll' : 'Auto scroll'}</span>
            </button>

            <button
              type="button"
              onClick={() => updateParam('showGuides', !params.showGuides)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                params.showGuides
                  ? 'bg-[#f08a6c] text-[#09090c]'
                  : 'bg-white/[0.06] text-[#a4a4b0] hover:text-white hover:bg-white/[0.12]'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>{params.showGuides ? 'Hide strata' : 'Show strata'}</span>
            </button>

            <span className="ml-1 text-[11.5px] text-[#7c7c8c] hidden sm:inline">
              Scroll inside frame to test optical falloff
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {EDGE_SCENES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setScene(opt.id);
                  if (opt.id === 'light') {
                    setParams((prev) => ({
                      ...prev,
                      tintColor: '#f5f6f8',
                      tintOpacity: Math.max(prev.tintOpacity, 68),
                    }));
                  } else if (params.tintColor === '#f5f6f8') {
                    setParams((prev) => ({
                      ...prev,
                      tintColor: '#09090d',
                      tintOpacity: Math.min(prev.tintOpacity, 40),
                    }));
                  }
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap ${
                  scene === opt.id
                    ? 'bg-white/[0.15] text-white'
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
              onClick={() => setTab('variants')}
              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                tab === 'variants' ? 'bg-white text-[#09090c]' : 'text-[#8e8e9b] hover:text-white'
              }`}
            >
              12 Variants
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
            onClick={() => handleSelectVariant(activeId)}
            aria-label="Reset current variant"
            className="p-1.5 rounded-md text-[#8e8e9b] hover:text-white hover:bg-white/[0.06] transition-colors"
            title="Reset variant"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {tab === 'variants' ? (
            <div className="grid grid-cols-2 gap-2.5">
              {EDGE_VARIANTS.map((v) => {
                const active = activeId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectVariant(v.id)}
                    className={`text-left p-2.5 rounded-xl border transition-colors ${
                      active
                        ? 'bg-white/[0.09] border-white/[0.32]'
                        : 'bg-white/[0.025] border-white/[0.06] hover:border-white/[0.16]'
                    }`}
                  >
                    <div
                      className="h-9 w-full rounded-lg mb-2 border border-white/15"
                      style={{ background: v.swatch }}
                    />
                    <div className="text-[12px] font-semibold text-[#f5f5f7] leading-tight truncate">
                      {v.name}
                    </div>
                    <div className="text-[10.5px] text-[#8e8e9b] mt-0.5 leading-snug line-clamp-1">
                      {v.note}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {params.behavior !== 'radial' && (
                <SegmentedControl<EdgePlacement>
                  label="Edge placement"
                  value={params.placement}
                  options={[
                    { value: 'top', label: 'Top' },
                    { value: 'bottom', label: 'Bottom' },
                    { value: 'both', label: 'Both' },
                    { value: 'sides', label: 'Sides' },
                  ]}
                  onChange={(v) => updateParam('placement', v)}
                />
              )}

              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  Optical Ramp
                </div>
                <SliderRow
                  label="Blur depth"
                  value={params.maxBlur}
                  min={4}
                  max={44}
                  unit="px"
                  onChange={(v) => updateParam('maxBlur', v)}
                />
                <SliderRow
                  label="Edge span"
                  value={params.spanPx}
                  min={48}
                  max={260}
                  step={4}
                  unit="px"
                  onChange={(v) => updateParam('spanPx', v)}
                />
                <SliderRow
                  label="Stacked strata"
                  value={params.layers}
                  min={3}
                  max={10}
                  onChange={(v) => updateParam('layers', v)}
                />
                <SliderRow
                  label="Falloff curve"
                  value={params.curve}
                  min={0.8}
                  max={3}
                  step={0.05}
                  onChange={(v) => updateParam('curve', v)}
                />
                <SliderRow
                  label="Saturation"
                  value={params.saturation}
                  min={80}
                  max={240}
                  step={5}
                  unit="%"
                  onChange={(v) => updateParam('saturation', v)}
                />
              </div>

              <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                <div className="text-[11px] font-semibold tracking-wide text-[#7c7c8c] uppercase">
                  Atmosphere &amp; Motion
                </div>
                <SliderRow
                  label="Tint veil"
                  value={params.tintOpacity}
                  min={0}
                  max={90}
                  unit="%"
                  onChange={(v) => updateParam('tintOpacity', v)}
                />
                <SliderRow
                  label="Hairline edge"
                  value={params.hairline}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('hairline', v)}
                />
                <SliderRow
                  label="Velocity stretch"
                  value={params.velocityStrength}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('velocityStrength', v)}
                />
                <SliderRow
                  label="Parallax depth"
                  value={params.parallaxStrength}
                  min={0}
                  max={60}
                  unit="%"
                  onChange={(v) => updateParam('parallaxStrength', v)}
                />
                <SliderRow
                  label="Grain dither"
                  value={params.grain}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateParam('grain', v)}
                />
                <label className="flex items-center justify-between gap-2 text-[12px] text-[#a4a4b0]">
                  <span>Tint color</span>
                  <input
                    type="color"
                    value={params.tintColor}
                    onChange={(e) => updateParam('tintColor', e.target.value)}
                    className="w-12 h-7 rounded border border-white/15 bg-transparent cursor-pointer"
                  />
                </label>
                <ToggleRow
                  label="Show strata guides"
                  checked={params.showGuides}
                  onChange={(v) => updateParam('showGuides', v)}
                />
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-white/[0.07]">
          <button
            type="button"
            onClick={() => onExport(buildEdgeExport(activeVariant.name, params, brandName))}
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
