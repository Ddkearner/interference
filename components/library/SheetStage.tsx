'use client';

import {
  Check,
  Copy,
  CreditCard,
  Link2,
  Mail,
  MessageSquare,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  SheetContentKind,
  SheetDetentId,
  SheetFrame,
  SheetParams,
} from '@/lib/sheetPresets';

interface SheetStageProps {
  params: SheetParams;
  frame: SheetFrame;
  detent: SheetDetentId;
  onDetentChange: (next: SheetDetentId) => void;
  brandName: string;
}

function rubberBand(overshoot: number, strength: number, limit = 140): number {
  const factor = Math.max(0, strength / 100);
  if (factor <= 0) return 0;
  const dist = Math.abs(overshoot);
  const eased = limit * (1 - 1 / ((dist * factor) / limit + 1));
  return Math.sign(overshoot) * eased;
}

function SheetBodyContent({
  kind,
  accent,
  isLight,
}: {
  kind: SheetContentKind;
  accent: string;
  isLight: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<string[]>(['Production', 'Last 7 days']);
  const [priority, setPriority] = useState<'High' | 'Normal'>('High');

  const cardBg = isLight ? 'bg-black/[0.035] border-black/[0.08]' : 'bg-white/[0.04] border-white/[0.08]';
  const muted = isLight ? 'text-slate-500' : 'text-[#8e8e9b]';
  const divider = isLight ? 'border-black/[0.08]' : 'border-white/[0.08]';

  if (kind === 'share') {
    return (
      <div className="space-y-4">
        <div className={`flex items-center gap-2 rounded-xl border p-2 pl-3 ${cardBg}`}>
          <Link2 className={`w-4 h-4 shrink-0 ${muted}`} />
          <span className="text-[12.5px] font-mono truncate flex-1 opacity-85">
            interference.app/p/sheet-physics
          </span>
          <button
            type="button"
            onClick={() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="px-3 py-1.5 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 transition-opacity hover:opacity-90 shrink-0"
            style={{
              background: accent,
              color: isLight ? '#ffffff' : '#09090c',
            }}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div className="space-y-2">
          <div className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
            Quick send
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { icon: Mail, label: 'Email invite' },
              { icon: MessageSquare, label: 'Slack channel' },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className={`rounded-xl border px-3 py-2.5 flex items-center gap-2.5 text-[12.5px] font-medium ${cardBg}`}
              >
                <Icon className="w-4 h-4 opacity-75 shrink-0" />
                <span className="truncate">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`pt-3 border-t space-y-2.5 ${divider}`}>
          {[
            { initials: 'DK', name: 'Deepak Kumar', role: 'Owner' },
            { initials: 'AR', name: 'Ananya Rao', role: 'Can edit' },
            { initials: 'SM', name: 'Samir Mehta', role: 'Can view' },
            { initials: 'NP', name: 'Neha Patel', role: 'Can view' },
          ].map((person) => (
            <div key={person.name} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0"
                  style={{
                    background: isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.1)',
                  }}
                >
                  {person.initials}
                </span>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium truncate">{person.name}</div>
                  <div className={`text-[11px] ${muted}`}>{person.role}</div>
                </div>
              </div>
              <span className={`text-[11px] ${muted}`}>Active</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (kind === 'inspector') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          <div className={`rounded-xl border p-3 ${cardBg}`}>
            <div className={`text-[10.5px] uppercase tracking-wide ${muted}`}>Status</div>
            <div className="mt-1 flex items-center gap-1.5 text-[12.5px] font-medium">
              <span className="w-2 h-2 rounded-full" style={{ background: accent }} />
              <span>In Progress</span>
            </div>
          </div>
          <div className={`rounded-xl border p-3 ${cardBg}`}>
            <div className={`text-[10.5px] uppercase tracking-wide ${muted}`}>Priority</div>
            <div className="mt-1 flex items-center gap-1.5">
              {(['High', 'Normal'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setPriority(level)}
                  className={`text-[11.5px] font-medium px-1.5 py-0.5 rounded transition-colors ${
                    priority === level
                      ? isLight
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-[#09090c]'
                      : muted
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={`rounded-xl border p-3.5 space-y-2 ${cardBg}`}>
          <div className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>Notes</div>
          <p className="text-[12.5px] leading-relaxed opacity-85">
            Tune detent velocity thresholds for one-handed mobile reach. Verify rubber-band resistance past 90% height and smooth scale-back on iOS Safari.
          </p>
        </div>

        <div className={`pt-3 border-t space-y-2.5 ${divider}`}>
          <div className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
            Checklist
          </div>
          {[
            { label: 'Pointer capture drag loop', done: true },
            { label: 'Hyperbolic overscroll damping', done: true },
            { label: 'Scroll-top gesture handoff', done: true },
            { label: 'Keyboard Escape dismissal', done: false },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2.5 text-[12.5px]">
              <span
                className="w-4 h-4 rounded-md border flex items-center justify-center shrink-0"
                style={{
                  borderColor: item.done
                    ? accent
                    : isLight
                      ? 'rgba(15,23,42,0.22)'
                      : 'rgba(255,255,255,0.22)',
                  background: item.done ? accent : 'transparent',
                  color: isLight ? '#fff' : '#09090c',
                }}
              >
                {item.done && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span className={item.done ? 'line-through opacity-55' : 'opacity-90'}>
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (kind === 'filters') {
    const toggle = (item: string) => {
      setSelectedFilters((prev) =>
        prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
      );
    };
    const groups = [
      { title: 'Environment', items: ['Production', 'Staging', 'Preview'] },
      { title: 'Timeframe', items: ['Last 24h', 'Last 7 days', 'Last 30 days'] },
      { title: 'Status', items: ['Verified', 'Needs review', 'Archived'] },
    ];
    return (
      <div className="space-y-4">
        {groups.map((group) => (
          <div key={group.title} className="space-y-2">
            <div className={`text-[11px] font-semibold uppercase tracking-wide flex items-center gap-1.5 ${muted}`}>
              <SlidersHorizontal className="w-3 h-3" />
              <span>{group.title}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {group.items.map((item) => {
                const active = selectedFilters.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggle(item)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
                      active
                        ? 'border-transparent'
                        : isLight
                          ? 'bg-black/[0.03] border-black/[0.1] text-slate-700 hover:bg-black/[0.06]'
                          : 'bg-white/[0.04] border-white/[0.1] text-[#c8c8d4] hover:bg-white/[0.08]'
                    }`}
                    style={
                      active
                        ? {
                            background: accent,
                            color: isLight ? '#ffffff' : '#09090c',
                          }
                        : undefined
                    }
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <div className={`pt-3 border-t flex items-center justify-between ${divider}`}>
          <span className={`text-[12px] ${muted}`}>
            {selectedFilters.length} filters active
          </span>
          <button
            type="button"
            onClick={() => setSelectedFilters([])}
            className="text-[12px] font-medium underline underline-offset-4 opacity-80 hover:opacity-100"
          >
            Clear all
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={`rounded-xl border divide-y ${cardBg} ${divider}`}>
        {[
          { name: 'Pro Team License', meta: 'Annual · 5 seats', price: '$240' },
          { name: 'Priority Support', meta: 'Dedicated Slack', price: '$60' },
        ].map((line) => (
          <div key={line.name} className="p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[12.5px] font-medium truncate">{line.name}</div>
              <div className={`text-[11px] ${muted}`}>{line.meta}</div>
            </div>
            <div className="text-[13px] font-semibold font-mono tabular-nums shrink-0">
              {line.price}
            </div>
          </div>
        ))}
      </div>

      <div className={`rounded-xl border p-3.5 flex items-center justify-between ${cardBg}`}>
        <div className="flex items-center gap-2.5 text-[12.5px]">
          <CreditCard className="w-4 h-4 opacity-75" />
          <span className="font-mono">•••• 4242</span>
        </div>
        <span className={`text-[11.5px] ${muted}`}>Expires 08/28</span>
      </div>

      <div className={`pt-3 border-t space-y-3 ${divider}`}>
        <div className="flex items-center justify-between text-[13.5px]">
          <span className={muted}>Total due today</span>
          <span className="font-semibold font-mono tabular-nums">$300.00</span>
        </div>
        <button
          type="button"
          className="w-full py-2.5 rounded-xl text-[13px] font-semibold transition-opacity hover:opacity-90"
          style={{
            background: accent,
            color: isLight ? '#ffffff' : '#09090c',
          }}
        >
          Confirm payment
        </button>
      </div>
    </div>
  );
}

export function SheetStage({
  params,
  frame,
  detent,
  onDetentChange,
  brandName,
}: SheetStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ w: 420, h: 520 });
  const [dragging, setDragging] = useState(false);
  const [dragDelta, setDragDelta] = useState(0);
  const [lastVelocity, setLastVelocity] = useState<number>(0);

  const draggingRef = useRef(false);
  const startCoordRef = useRef(0);
  const startBaseRef = useRef(0);
  const samplesRef = useRef<Array<{ t: number; v: number }>>([]);
  const bodyDragArmedRef = useRef(false);

  const isSide = params.placement === 'left' || params.placement === 'right';
  const isFloating = params.placement === 'floating';
  const isLight = params.surface === 'light';
  const isGlass = params.surface === 'glass';

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setStageSize({
          w: Math.max(240, entry.contentRect.width),
          h: Math.max(280, entry.contentRect.height),
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (detent === 'closed') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDetentChange('closed');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [detent, onDetentChange]);

  const effectiveDrawerW = Math.min(params.drawerWidth, Math.round(stageSize.w * 0.88));
  const peekPx = Math.round((params.peekPct / 100) * stageSize.h);
  const halfPx = Math.round((params.halfPct / 100) * stageSize.h);
  const fullPx = Math.round((params.fullPct / 100) * stageSize.h);

  const getDetentSize = useCallback(
    (id: SheetDetentId): number => {
      if (id === 'closed') return 0;
      if (isSide) return effectiveDrawerW;
      if (id === 'peek') return peekPx;
      if (id === 'half') return halfPx;
      return fullPx;
    },
    [isSide, effectiveDrawerW, peekPx, halfPx, fullPx]
  );

  const baseSize = getDetentSize(detent);

  const beginDrag = useCallback(
    (coord: number, pointerId: number, captureTarget: HTMLElement) => {
      try {
        captureTarget.setPointerCapture(pointerId);
      } catch {
        // Ignore synthetic pointers
      }
      draggingRef.current = true;
      startCoordRef.current = coord;
      startBaseRef.current = baseSize;
      samplesRef.current = [{ t: performance.now(), v: coord }];
      setDragging(true);
      setDragDelta(0);
    },
    [baseSize]
  );

  const updateDrag = useCallback(
    (coord: number) => {
      if (!draggingRef.current) return;
      const now = performance.now();
      samplesRef.current.push({ t: now, v: coord });
      while (samplesRef.current.length > 6 && now - samplesRef.current[0].t > 120) {
        samplesRef.current.shift();
      }
      const raw = coord - startCoordRef.current;

      if (params.placement === 'right') {
        // Negative raw pulls left (overscroll past open edge)
        const clamped = raw < 0 ? rubberBand(raw, params.rubberBand, 110) : raw;
        setDragDelta(clamped);
      } else if (params.placement === 'left') {
        const clamped = raw > 0 ? rubberBand(raw, params.rubberBand, 110) : raw;
        setDragDelta(clamped);
      } else {
        const nextH = startBaseRef.current - raw;
        if (nextH > fullPx) {
          const resisted = fullPx + rubberBand(nextH - fullPx, params.rubberBand, 120);
          setDragDelta(startBaseRef.current - resisted);
        } else {
          setDragDelta(raw);
        }
      }
    },
    [params.placement, params.rubberBand, fullPx]
  );

  const finishDrag = useCallback(() => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    bodyDragArmedRef.current = false;
    setDragging(false);

    const s = samplesRef.current;
    let vel = 0;
    if (s.length >= 2) {
      const a = s[0];
      const b = s[s.length - 1];
      const dt = Math.max(8, b.t - a.t) / 1000;
      vel = (b.v - a.v) / dt;
    }
    setLastVelocity(Math.round(vel));

    if (isSide) {
      const dismissPull = params.placement === 'right' ? dragDelta : -dragDelta;
      const dismissVel = params.placement === 'right' ? vel : -vel;
      if (
        dismissPull > effectiveDrawerW * 0.34 ||
        dismissVel > params.velocityThreshold
      ) {
        onDetentChange('closed');
      } else {
        onDetentChange('full');
      }
      setDragDelta(0);
      return;
    }

    const ordered: Array<{ id: SheetDetentId; px: number }> = [
      { id: 'closed', px: 0 },
      { id: 'peek', px: peekPx },
      { id: 'half', px: halfPx },
      { id: 'full', px: fullPx },
    ];

    if (Math.abs(vel) > params.velocityThreshold) {
      const idx = ordered.findIndex((o) => o.id === detent);
      const step = vel < 0 ? 1 : -1;
      // Extra strong flick can jump two detents directly
      const jump = Math.abs(vel) > params.velocityThreshold * 2.4 ? step * 2 : step;
      const nextIdx = Math.max(0, Math.min(ordered.length - 1, idx + jump));
      onDetentChange(ordered[nextIdx].id);
    } else {
      const currentH = Math.max(0, startBaseRef.current - dragDelta);
      let best = ordered[0];
      let minDist = Infinity;
      for (const o of ordered) {
        const d = Math.abs(o.px - currentH);
        if (d < minDist) {
          minDist = d;
          best = o;
        }
      }
      onDetentChange(best.id);
    }
    setDragDelta(0);
  }, [
    isSide,
    params.placement,
    params.velocityThreshold,
    dragDelta,
    effectiveDrawerW,
    peekPx,
    halfPx,
    fullPx,
    detent,
    onDetentChange,
  ]);

  // Live progress 0..1 continuously driving scrim & background scale-back during drag
  const maxRef = isSide ? effectiveDrawerW : fullPx;
  const liveSize = Math.max(
    0,
    isSide
      ? params.placement === 'right'
        ? baseSize - dragDelta
        : baseSize + dragDelta
      : baseSize - dragDelta
  );
  const progress = maxRef > 0 ? Math.max(0, Math.min(1, liveSize / maxRef)) : 0;

  const scaleMin = params.scaleBack ? params.scaleAmount / 100 : 1;
  const bgScale = 1 - (1 - scaleMin) * progress;
  const bgShiftY = params.scaleBack && !isSide ? 10 * progress : 0;
  const bgRadius = params.scaleBack ? Math.round(20 * progress) : 0;

  const spring = {
    type: 'spring' as const,
    stiffness: params.stiffness,
    damping: params.damping,
    mass: params.mass,
  };

  const sheetBg = isGlass
    ? `${params.sheetColor}a8`
    : params.surface === 'matte'
      ? `linear-gradient(180deg, #27282e 0%, ${params.sheetColor} 42%)`
      : params.sheetColor;

  const borderStyle = isLight
    ? '1px solid rgba(15, 23, 42, 0.1)'
    : '1px solid rgba(255, 255, 255, 0.12)';

  const openDefault = () => onDetentChange(isSide ? 'full' : 'half');

  const frameClass =
    frame === 'mobile'
      ? 'w-full max-w-[380px] h-[540px] rounded-[40px] border border-white/[0.14] shadow-2xl'
      : frame === 'saas'
        ? 'w-full max-w-[780px] h-[520px] rounded-2xl border border-white/[0.12] shadow-2xl'
        : frame === 'photo'
          ? 'w-full max-w-[780px] h-[520px] rounded-2xl border border-white/[0.12] shadow-2xl'
          : 'w-full max-w-[680px] h-[520px] rounded-2xl border border-white/[0.1]';

  // Target animated offset for side drawers & bottom sheets
  const sheetHeight =
    isSide
      ? undefined
      : detent === 'closed'
        ? halfPx
        : baseSize;

  const closedOffsetY = sheetHeight ? sheetHeight + (isFloating ? params.floatingInset + 24 : 24) : 400;
  const targetY = detent === 'closed' ? closedOffsetY : dragDelta;
  const targetX =
    params.placement === 'right'
      ? detent === 'closed'
        ? effectiveDrawerW + 24
        : dragDelta
      : params.placement === 'left'
        ? detent === 'closed'
          ? -(effectiveDrawerW + 24)
          : dragDelta
        : 0;

  return (
    <div
      ref={stageRef}
      className={`relative overflow-hidden select-none mx-auto bg-[#09090d] ${frameClass}`}
    >
      {/* Background App Layer — scales back smoothly with real drag progress */}
      <motion.div
        animate={{
          scale: bgScale,
          y: bgShiftY,
          borderRadius: bgRadius,
        }}
        transition={dragging ? { duration: 0 } : spring}
        style={{ transformOrigin: isSide ? 'center center' : 'center top' }}
        className="absolute inset-0 overflow-hidden flex flex-col"
      >
        {frame === 'photo' ? (
          <>
            <Image
              src="/assets/images/glass_bg_architecture.jpg"
              alt=""
              fill
              className="object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-black/25" />
            <div className="relative z-10 flex-1 flex flex-col items-start justify-start p-7 gap-3">
              <div className="text-[12px] font-medium text-white/75 tracking-wide">
                Gallery · 24mm Prime
              </div>
              <h3 className="font-display text-[22px] font-semibold text-white tracking-tight max-w-xs leading-tight">
                Light &amp; concrete pavilion
              </h3>
              <button
                type="button"
                onClick={openDefault}
                className="mt-1 px-4 py-2 rounded-xl bg-white/90 hover:bg-white text-[#09090c] text-[12.5px] font-semibold transition-colors"
              >
                Open {isSide ? 'Drawer' : 'Sheet'}
              </button>
            </div>
          </>
        ) : (
          <div
            className="w-full h-full flex flex-col"
            style={{
              background: isLight
                ? 'linear-gradient(160deg, #f3f4f6 0%, #e5e7eb 100%)'
                : frame === 'bench'
                  ? 'radial-gradient(circle at 28% 18%, #1d1f28 0%, #101116 70%)'
                  : 'linear-gradient(160deg, #171923 0%, #0f1016 100%)',
              color: isLight ? '#0f172a' : '#f5f5f7',
            }}
          >
            {/* Subtle app chrome */}
            <div
              className={`h-12 px-5 flex items-center justify-between border-b shrink-0 ${
                isLight ? 'border-black/[0.08]' : 'border-white/[0.07]'
              }`}
            >
              <div className="flex items-center gap-2 text-[12.5px] font-semibold">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: params.accentColor }}
                />
                <span>{frame === 'mobile' ? 'Studio' : `${brandName || 'Deepak'} Workspace`}</span>
              </div>
              <button
                type="button"
                onClick={openDefault}
                className={`px-3 py-1 rounded-lg text-[11.5px] font-semibold transition-colors ${
                  isLight
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-white/12 text-white hover:bg-white/20'
                }`}
              >
                {detent === 'closed' ? `Open ${isSide ? 'Drawer' : 'Sheet'}` : 'Reset'}
              </button>
            </div>

            {/* Clean realistic skeleton content behind the sheet */}
            <div className="p-5 space-y-3.5 flex-1 overflow-hidden">
              <div className="flex items-end justify-between gap-4">
                <div className="space-y-1">
                  <div className={`text-[11px] uppercase tracking-wider font-medium ${isLight ? 'text-slate-500' : 'text-[#808090]'}`}>
                    Active Sprint
                  </div>
                  <div className="font-display text-[19px] font-semibold tracking-tight">
                    Interface Motion
                  </div>
                </div>
                {lastVelocity !== 0 && (
                  <div className={`text-[11px] font-mono tabular-nums ${isLight ? 'text-slate-500' : 'text-[#7e7e8f]'}`}>
                    last flick {Math.abs(lastVelocity)} px/s
                  </div>
                )}
              </div>

              <div className={`grid gap-3 ${frame === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl p-4 border space-y-2 ${
                      isLight
                        ? 'bg-white/80 border-black/[0.06]'
                        : 'bg-white/[0.04] border-white/[0.06]'
                    }`}
                  >
                    <div
                      className="h-2.5 w-16 rounded-full"
                      style={{
                        background: idx === 0 ? `${params.accentColor}99` : isLight ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.14)',
                      }}
                    />
                    <div
                      className={`h-2 w-full rounded-full ${isLight ? 'bg-black/[0.08]' : 'bg-white/[0.08]'}`}
                    />
                    <div
                      className={`h-2 w-2/3 rounded-full ${isLight ? 'bg-black/[0.06]' : 'bg-white/[0.05]'}`}
                    />
                  </div>
                ))}
              </div>

              <div className={`rounded-xl p-4 border h-28 flex items-end gap-2 ${
                isLight ? 'bg-white/70 border-black/[0.06]' : 'bg-white/[0.03] border-white/[0.06]'
              }`}>
                {[38, 62, 48, 82, 58, 92, 68, 76].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-md"
                    style={{
                      height: `${h}%`,
                      background:
                        i === 5
                          ? params.accentColor
                          : isLight
                            ? 'rgba(15,23,42,0.12)'
                            : 'rgba(255,255,255,0.12)',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Backdrop Scrim */}
      <motion.div
        animate={{ opacity: progress }}
        transition={dragging ? { duration: 0 } : { duration: 0.22 }}
        onClick={() => {
          if (params.closeOnBackdrop && detent !== 'closed') {
            onDetentChange('closed');
          }
        }}
        className="absolute inset-0 z-10"
        style={{
          background: `rgba(0, 0, 0, ${(params.dimOpacity / 100).toFixed(2)})`,
          backdropFilter: params.backdropBlur > 0 ? `blur(${params.backdropBlur}px)` : undefined,
          WebkitBackdropFilter: params.backdropBlur > 0 ? `blur(${params.backdropBlur}px)` : undefined,
          pointerEvents: progress > 0.05 ? 'auto' : 'none',
        }}
      />

      {/* Interactive Sheet or Side Drawer */}
      <motion.section
        role="dialog"
        aria-modal={detent !== 'closed'}
        aria-label={params.sheetTitle}
        animate={
          isSide
            ? { x: targetX, y: 0 }
            : { x: 0, y: targetY, height: sheetHeight }
        }
        transition={dragging ? { duration: 0 } : spring}
        style={{
          background: sheetBg,
          color: params.inkColor,
          backdropFilter: isGlass ? 'blur(24px) saturate(180%)' : undefined,
          WebkitBackdropFilter: isGlass ? 'blur(24px) saturate(180%)' : undefined,
          border: borderStyle,
          boxShadow: isLight
            ? '0 -12px 48px rgba(15, 23, 42, 0.16), 0 18px 50px rgba(15, 23, 42, 0.14)'
            : '0 -16px 56px rgba(0, 0, 0, 0.56), 0 24px 64px rgba(0, 0, 0, 0.45)',
          ...(isSide
            ? {
                position: 'absolute',
                top: 0,
                bottom: 0,
                width: effectiveDrawerW,
                [params.placement]: 0,
                borderRadius: params.cornerRadius > 0
                  ? params.placement === 'right'
                    ? `${params.cornerRadius}px 0 0 ${params.cornerRadius}px`
                    : `0 ${params.cornerRadius}px ${params.cornerRadius}px 0`
                  : 0,
              }
            : {
                position: 'absolute',
                left: isFloating ? params.floatingInset : 0,
                right: isFloating ? params.floatingInset : 0,
                bottom: isFloating ? params.floatingInset : 0,
                borderRadius: isFloating
                  ? `${params.cornerRadius}px`
                  : `${params.cornerRadius}px ${params.cornerRadius}px 0 0`,
              }),
          pointerEvents: detent !== 'closed' || dragging ? 'auto' : 'none',
        }}
        className="z-20 flex flex-col overflow-hidden"
      >
        {/* Top specular lip */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-[1px]"
          style={{
            background: isLight
              ? 'linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)'
              : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent)',
          }}
        />

        {/* Drag handle + header (direct pointer capture) */}
        <div
          onPointerDown={(e) =>
            beginDrag(isSide ? e.clientX : e.clientY, e.pointerId, e.currentTarget)
          }
          onPointerMove={(e) => updateDrag(isSide ? e.clientX : e.clientY)}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="px-5 pt-3 pb-3.5 cursor-grab active:cursor-grabbing touch-none shrink-0"
        >
          {params.showHandle && !isSide && (
            <div
              className="mx-auto mb-3 h-[5px] w-10 rounded-full"
              style={{
                background: isLight ? 'rgba(15, 23, 42, 0.18)' : 'rgba(255, 255, 255, 0.24)',
              }}
            />
          )}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[15.5px] font-semibold tracking-tight leading-snug truncate">
                {params.sheetTitle}
              </h2>
              <p className={`text-[12px] mt-0.5 leading-snug truncate ${isLight ? 'text-slate-500' : 'text-[#8e8e9b]'}`}>
                {params.sheetSubtitle}
              </p>
            </div>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onDetentChange('closed')}
              aria-label="Close panel"
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                isLight
                  ? 'bg-black/[0.06] hover:bg-black/[0.12] text-slate-600'
                  : 'bg-white/[0.08] hover:bg-white/[0.16] text-[#c8c8d4]'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable body with pull-down-at-top handoff */}
        <div
          ref={bodyScrollRef}
          onPointerDown={(e) => {
            if (isSide) return;
            const scroller = bodyScrollRef.current;
            if (scroller && scroller.scrollTop <= 0) {
              bodyDragArmedRef.current = true;
              startCoordRef.current = e.clientY;
              startBaseRef.current = baseSize;
              samplesRef.current = [{ t: performance.now(), v: e.clientY }];
            }
          }}
          onPointerMove={(e) => {
            if (!bodyDragArmedRef.current) return;
            if (draggingRef.current) {
              updateDrag(e.clientY);
              return;
            }
            const delta = e.clientY - startCoordRef.current;
            // Only steal gesture when pulling down at scroll top or pushing up when not full
            if (delta > 8 || (delta < -8 && detent !== 'full')) {
              beginDrag(startCoordRef.current, e.pointerId, e.currentTarget);
              updateDrag(e.clientY);
            }
          }}
          onPointerUp={() => {
            bodyDragArmedRef.current = false;
            finishDrag();
          }}
          onPointerCancel={() => {
            bodyDragArmedRef.current = false;
            finishDrag();
          }}
          className="flex-1 overflow-y-auto px-5 pb-6 overscroll-contain"
        >
          <SheetBodyContent
            kind={params.contentKind}
            accent={params.accentColor}
            isLight={isLight}
          />
        </div>
      </motion.section>
    </div>
  );
}
