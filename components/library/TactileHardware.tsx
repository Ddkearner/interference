'use client';

import { Lock, Play, RefreshCw, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { playDetentTick, playKeyThock, playSwitchSnap } from '@/lib/tactileAudio';
import { FINISH_PALETTES, type TactileParams } from '@/lib/tactilePresets';

const SWEEP_DEG = 270; // -135deg to +135deg

function getShadowScale(elevation: number) {
  return 0.4 + (elevation / 100) * 0.9;
}

export function MilledMetalDial({
  params,
  value,
  onChange,
  size = 190,
  label = 'DRIVE',
  compact = false,
}: {
  params: TactileParams;
  value: number;
  onChange: (next: number) => void;
  size?: number;
  label?: string;
  compact?: boolean;
}) {
  const palette = FINISH_PALETTES[params.finish];
  const isLight = params.finish === 'aluminum' || params.finish === 'ceramic';
  const dragRef = useRef<{ startY: number; startVal: number; lastDetent: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const angle = -SWEEP_DEG / 2 + (value / 100) * SWEEP_DEG;
  const s = getShadowScale(params.elevation);
  const ticks = 25;

  const snap = useCallback(
    (raw: number) => {
      const clamped = Math.max(0, Math.min(100, raw));
      if (params.detents <= 0) return clamped;
      const step = 100 / params.detents;
      return Math.round(clamped / step) * step;
    },
    [params.detents]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startY: e.clientY,
      startVal: value,
      lastDetent: Math.round((value / 100) * Math.max(1, params.detents)),
    };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const delta = (d.startY - e.clientY) * 0.55;
    const next = snap(d.startVal + delta);
    const notch = Math.round((next / 100) * Math.max(1, params.detents));
    if (params.detents > 0 && notch !== d.lastDetent) {
      d.lastDetent = notch;
      playDetentTick(params.sound, 0.92 + (next / 100) * 0.35);
    }
    onChange(next);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore capture release race
      }
    }
    dragRef.current = null;
    setDragging(false);
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const step = params.detents > 0 ? 100 / params.detents : 3;
    const next = snap(value + (e.deltaY < 0 ? step : -step));
    if (next !== value) {
      playDetentTick(params.sound, 0.92 + (next / 100) * 0.35);
      onChange(next);
    }
  };

  const capSize = Math.round(size * 0.68);
  const knurlSize = Math.round(size * 0.77);
  const tickRadius = Math.round(size * 0.455);

  return (
    <div className="flex flex-col items-center gap-3 select-none">
      {!compact && (
        <div
          className="flex items-center justify-between w-full px-1 text-[10.5px] font-mono tracking-[0.14em] uppercase"
          style={{ color: palette.muted }}
        >
          <span>{label}</span>
          <span className="tabular-nums font-semibold" style={{ color: palette.ink }}>
            {Math.round(value)}%
          </span>
        </div>
      )}

      <div
        role="slider"
        tabIndex={0}
        aria-label={`${label} rotary dial`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onKeyDown={(e) => {
          const step = params.detents > 0 ? 100 / params.detents : 5;
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            const n = snap(value + step);
            playDetentTick(params.sound, 1.08);
            onChange(n);
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const n = snap(value - step);
            playDetentTick(params.sound, 0.9);
            onChange(n);
          }
        }}
        className="relative rounded-full flex items-center justify-center touch-none cursor-ns-resize focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        style={{
          width: size,
          height: size,
          background: palette.wellBg,
          boxShadow: isLight
            ? `inset 0 2px ${6 * s}px rgba(0,0,0,0.22), inset 0 -1px 1px rgba(255,255,255,0.85), 0 1px 0 rgba(255,255,255,0.7)`
            : `inset 0 3px ${9 * s}px rgba(0,0,0,0.78), inset 0 -1px 1px rgba(255,255,255,0.08), 0 1px 0 rgba(255,255,255,0.07)`,
        }}
      >
        {/* Engraved precision radial ticks */}
        {params.showScale &&
          Array.from({ length: ticks }).map((_, i) => {
            const pct = i / (ticks - 1);
            const deg = -SWEEP_DEG / 2 + pct * SWEEP_DEG;
            const active = pct * 100 <= value + 0.5;
            const major = i % 6 === 0;
            return (
              <span
                key={i}
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 rounded-full transition-colors duration-100"
                style={{
                  width: major ? 2.5 : 1.5,
                  height: major ? Math.max(6, size * 0.048) : Math.max(4, size * 0.028),
                  background: active
                    ? params.accentColor
                    : isLight
                      ? 'rgba(20,20,24,0.24)'
                      : 'rgba(255,255,255,0.2)',
                  boxShadow: active ? `0 0 6px ${params.accentColor}88` : 'none',
                  transform: `translate(-50%, -50%) rotate(${deg}deg) translateY(-${tickRadius}px)`,
                }}
              />
            );
          })}

        {/* Machined knurled collar + anchored drop shadow */}
        <div
          aria-hidden="true"
          className="relative rounded-full flex items-center justify-center"
          style={{
            width: knurlSize,
            height: knurlSize,
            background: `repeating-conic-gradient(from ${angle}deg, ${palette.capEdge} 0deg 2.5deg, ${isLight ? '#e8e8e2' : '#4a4e57'} 2.5deg 5deg)`,
            boxShadow: `0 ${Math.round(14 * s)}px ${Math.round(28 * s)}px rgba(0,0,0,${isLight ? 0.28 : 0.65}), 0 ${Math.round(4 * s)}px ${Math.round(8 * s)}px rgba(0,0,0,${isLight ? 0.2 : 0.5}), inset 0 1px 1px rgba(255,255,255,${isLight ? 0.85 : 0.35})`,
            transform: dragging ? 'scale(0.99)' : 'scale(1)',
            transition: dragging ? 'none' : 'transform 160ms cubic-bezier(0.34,1.56,0.64,1)',
          }}
        >
          {/* Conical brushed anisotropic top disc (stays illuminated from top-left) */}
          <div
            className="relative rounded-full flex items-center justify-center"
            style={{
              width: capSize,
              height: capSize,
              background: params.machining > 25 ? palette.metalRing : palette.capTop,
              boxShadow: `inset 0 2px 3px rgba(255,255,255,${isLight ? 0.92 : 0.38}), inset 0 -3px 6px rgba(0,0,0,${isLight ? 0.2 : 0.58}), 0 0 0 1px rgba(0,0,0,${isLight ? 0.14 : 0.45})`,
            }}
          >
            {/* Subtle lathe micro-grooves */}
            {params.machining > 15 && (
              <span
                className="pointer-events-none absolute inset-[6%] rounded-full opacity-45"
                style={{
                  background: `repeating-radial-gradient(circle at center, transparent 0px, transparent 2px, rgba(${isLight ? '0,0,0' : '255,255,255'},${(params.machining / 100) * 0.08}) 2.5px, transparent 3px)`,
                }}
              />
            )}

            {/* Rotating inner face with engraved accent indicator slot */}
            <div
              className="relative w-full h-full rounded-full"
              style={{
                transform: `rotate(${angle}deg)`,
                transition: dragging
                  ? 'none'
                  : `transform ${Math.round(280 - params.stiffness * 1.4)}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
            >
              <span
                className="absolute left-1/2 -translate-x-1/2 rounded-full"
                style={{
                  top: Math.max(8, capSize * 0.11),
                  width: Math.max(4, capSize * 0.055),
                  height: Math.max(12, capSize * 0.18),
                  background: params.accentColor,
                  boxShadow: `inset 0 1px 2px rgba(0,0,0,0.45), 0 0 8px ${params.accentColor}99`,
                }}
              />
            </div>

            {/* Subtle dome sheen overlay anchored to light source */}
            <span
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  'linear-gradient(145deg, rgba(255,255,255,0.28) 0%, transparent 45%, rgba(0,0,0,0.22) 100%)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function MagnifyingGlassSlider({
  params,
  value,
  onChange,
  label = 'OPTICAL GAIN',
  compact = false,
}: {
  params: TactileParams;
  value: number;
  onChange: (next: number) => void;
  label?: string;
  compact?: boolean;
}) {
  const palette = FINISH_PALETTES[params.finish];
  const isLight = params.finish === 'aluminum' || params.finish === 'ceramic';
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [trackWidth, setTrackWidth] = useState(360);
  const [dragging, setDragging] = useState(false);
  const lastTickRef = useRef(Math.round(value / 5));

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const sync = () => {
      const w = el.clientWidth;
      if (w > 0) setTrackWidth(w);
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const setFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const pad = 28;
      const pct = Math.max(0, Math.min(100, ((clientX - r.left - pad) / Math.max(1, r.width - pad * 2)) * 100));
      const tick = Math.round(pct / 5);
      if (tick !== lastTickRef.current) {
        lastTickRef.current = tick;
        playDetentTick(params.sound, 0.85 + (pct / 100) * 0.45);
      }
      onChange(pct);
    },
    [onChange, params.sound]
  );

  const renderRuler = (magnified = false) => (
    <div className="relative w-full h-full flex items-center px-[28px]">
      <div className="relative w-full h-[22px] flex items-center">
        {/* Track recess line */}
        <div
          className="w-full rounded-full overflow-hidden"
          style={{
            height: magnified ? 5 : 4,
            background: isLight ? 'rgba(20,20,26,0.16)' : 'rgba(255,255,255,0.14)',
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.45)',
          }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: `${value}%`,
              background: params.accentColor,
              boxShadow: magnified ? `0 0 14px ${params.accentColor}` : `0 0 8px ${params.accentColor}88`,
            }}
          />
        </div>

        {/* Precision millimeter ruler tick marks */}
        {Array.from({ length: 41 }).map((_, i) => {
          const pct = (i / 40) * 100;
          const major = i % 10 === 0;
          const mid = i % 5 === 0;
          const passed = pct <= value + 0.2;
          return (
            <span
              key={i}
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 rounded-full"
              style={{
                left: `${pct}%`,
                top: major ? -7 : mid ? -4 : -1,
                width: major ? 1.5 : 1,
                height: major ? 9 : mid ? 6 : 4,
                background: passed
                  ? params.accentColor
                  : isLight
                    ? 'rgba(18,18,22,0.34)'
                    : 'rgba(255,255,255,0.3)',
              }}
            />
          );
        })}

        {params.showScale &&
          [0, 25, 50, 75, 100].map((mark) => (
            <span
              key={mark}
              aria-hidden="true"
              className="pointer-events-none absolute -translate-x-1/2 font-mono tabular-nums"
              style={{
                left: `${mark}%`,
                top: 15,
                fontSize: magnified ? 9.5 : 9,
                fontWeight: magnified ? 700 : 500,
                color:
                  mark <= value + 1
                    ? palette.ink
                    : isLight
                      ? 'rgba(20,20,24,0.48)'
                      : 'rgba(255,255,255,0.42)',
              }}
            >
              {mark}
            </span>
          ))}
      </div>
    </div>
  );

  const lensW = compact ? 74 : 96;
  const lensH = compact ? 42 : 52;
  const s = getShadowScale(params.elevation);

  return (
    <div className="w-full flex flex-col gap-2.5 select-none">
      {!compact && (
        <div
          className="flex items-center justify-between px-1 text-[10.5px] font-mono tracking-[0.14em] uppercase"
          style={{ color: palette.muted }}
        >
          <span>{label}</span>
          <span className="tabular-nums font-semibold" style={{ color: palette.ink }}>
            {value.toFixed(1)} · {params.lensZoom.toFixed(2)}× LENS
          </span>
        </div>
      )}

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={`${label} magnifying glass slider`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          setFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          setFromClientX(e.clientX);
        }}
        onPointerUp={(e) => {
          if (dragging) {
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
              // ignore
            }
          }
          setDragging(false);
        }}
        onPointerCancel={() => setDragging(false)}
        onWheel={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const next = Math.max(0, Math.min(100, value + (e.deltaY < 0 ? 4 : -4)));
          playDetentTick(params.sound, 0.85 + (next / 100) * 0.45);
          onChange(next);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(Math.min(100, value + 2.5));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(Math.max(0, value - 2.5));
          }
        }}
        className="relative w-full rounded-2xl touch-none cursor-ew-resize overflow-visible focus-visible:outline-none focus-visible:ring-2"
        style={{
          height: compact ? 54 : 66,
          background: palette.wellBg,
          boxShadow: isLight
            ? 'inset 0 2px 6px rgba(0,0,0,0.2), inset 0 -1px 1px rgba(255,255,255,0.85)'
            : 'inset 0 3px 9px rgba(0,0,0,0.75), inset 0 -1px 1px rgba(255,255,255,0.08)',
        }}
      >
        {/* Base millimeter ruler underneath */}
        {renderRuler(false)}

        {/* Weighted Optical Glass Pill Lens that truly magnifies the ruler underneath */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full overflow-hidden"
          style={{
            left: `calc(28px + (100% - 56px) * ${value / 100})`,
            width: lensW,
            height: lensH,
            background: isLight
              ? 'linear-gradient(180deg, rgba(255,255,255,0.44) 0%, rgba(255,255,255,0.12) 48%, rgba(255,255,255,0.28) 100%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(16,18,24,0.24) 48%, rgba(255,255,255,0.12) 100%)',
            boxShadow: `0 ${Math.round(11 * s)}px ${Math.round(24 * s)}px rgba(0,0,0,${isLight ? 0.28 : 0.62}), inset 0 1.5px 1px rgba(255,255,255,0.88), inset 0 -2px 3px rgba(0,0,0,0.28), inset 3px 0 6px rgba(56,189,248,0.22), inset -3px 0 6px rgba(251,146,60,0.22), 0 0 0 1px rgba(255,255,255,${isLight ? 0.65 : 0.28})`,
            transform: `translate(-50%, -50%) scale(${dragging ? 1.05 : 1})`,
            transition: dragging
              ? 'transform 110ms ease-out'
              : `transform ${Math.round(280 - params.stiffness * 1.4)}ms cubic-bezier(0.34,1.56,0.64,1)`,
          }}
        >
          {/* Real zoomed duplicate of the track clipped inside the glass capsule */}
          <div
            className="absolute top-0 bottom-0"
            style={{
              width: trackWidth,
              left: lensW / 2,
              transform: `translateX(${-(28 + (trackWidth - 56) * (value / 100))}px) scale(${params.lensZoom})`,
              transformOrigin: `${28 + (trackWidth - 56) * (value / 100)}px 50%`,
              filter: 'contrast(1.12) saturate(1.2)',
            }}
          >
            {renderRuler(true)}
          </div>

          {/* Convex upper specular glass reflection strip */}
          <span
            className="absolute left-[10%] right-[10%] top-[3px] h-[34%] rounded-full"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.06) 100%)',
            }}
          />

          {/* Engraved center hairline reticle */}
          <span
            className="absolute left-1/2 top-[16%] bottom-[16%] w-[1.5px] -translate-x-1/2 rounded-full"
            style={{
              background: params.accentColor,
              boxShadow: `0 0 6px ${params.accentColor}`,
            }}
          />
        </div>
      </div>
    </div>
  );
}

const KEY_DEFS = [
  { id: 'play', label: 'PLAY', Icon: Play },
  { id: 'sync', label: 'SYNC', Icon: RefreshCw },
  { id: 'lock', label: 'LOCK', Icon: Lock },
  { id: 'mute', label: 'MUTE', Icon: VolumeX },
] as const;

export function MechanicalKeyBank({
  params,
  compact = false,
}: {
  params: TactileParams;
  compact?: boolean;
}) {
  const palette = FINISH_PALETTES[params.finish];
  const isLight = params.finish === 'aluminum' || params.finish === 'ceramic';
  const [active, setActive] = useState<Record<string, boolean>>({ play: true, sync: false, lock: false, mute: false });
  const [pressedId, setPressedId] = useState<string | null>(null);

  const visibleKeys = compact ? KEY_DEFS.slice(0, 2) : KEY_DEFS;
  const travel = params.keyTravel;

  return (
    <div className="flex flex-col gap-2.5 select-none">
      {!compact && (
        <div
          className="flex items-center justify-between px-1 text-[10.5px] font-mono tracking-[0.14em] uppercase"
          style={{ color: palette.muted }}
        >
          <span>MECHANICAL BANK</span>
          <span>{travel}MM TRAVEL</span>
        </div>
      )}

      <div
        className={`grid gap-2.5 p-2.5 rounded-2xl ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}
        style={{
          background: palette.wellBg,
          boxShadow: isLight
            ? 'inset 0 2px 6px rgba(0,0,0,0.22), inset 0 -1px 1px rgba(255,255,255,0.85)'
            : 'inset 0 3px 9px rgba(0,0,0,0.8), inset 0 -1px 1px rgba(255,255,255,0.08)',
        }}
      >
        {visibleKeys.map(({ id, label, Icon }) => {
          const isOn = !!active[id];
          const isDown = pressedId === id;
          const depth = isDown ? 1 : isOn ? travel * 0.42 : travel;
          const shiftY = isDown ? travel - 1 : isOn ? travel * 0.52 : 0;

          return (
            <button
              key={id}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setPressedId(id);
                playKeyThock(params.sound, true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setPressedId(null);
                setActive((prev) => ({ ...prev, [id]: !prev[id] }));
                playKeyThock(params.sound, false);
              }}
              onPointerLeave={() => setPressedId(null)}
              onPointerCancel={() => setPressedId(null)}
              className="relative rounded-xl outline-none focus-visible:ring-2"
              style={{
                height: compact ? 52 : 68,
                minWidth: compact ? 54 : 68,
                background: palette.keySkirt,
                boxShadow: `0 ${Math.max(1, depth)}px 0 ${isLight ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.85)'}, 0 ${Math.max(3, depth * 1.9)}px ${Math.max(6, depth * 3)}px rgba(0,0,0,${isLight ? 0.24 : 0.6})`,
                transform: `translateY(${shiftY}px)`,
                transition: `transform ${isDown ? 55 : 140}ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow ${isDown ? 55 : 140}ms ease`,
              }}
            >
              {/* Sculpted dished PBT keycap top */}
              <span
                className="absolute inset-x-[2px] top-[2px] bottom-[3px] rounded-[10px] flex flex-col items-center justify-between p-2"
                style={{
                  background: palette.keyTop,
                  boxShadow: isLight
                    ? 'inset 0 1.5px 1px rgba(255,255,255,0.95), inset 0 -2px 5px rgba(0,0,0,0.08)'
                    : 'inset 0 1.5px 1px rgba(255,255,255,0.22), inset 0 -2px 6px rgba(0,0,0,0.45)',
                }}
              >
                {/* Backlit LED slit window */}
                <span
                  className="w-5 h-[3px] rounded-full transition-all duration-150"
                  style={{
                    background: isOn
                      ? params.accentColor
                      : isLight
                        ? 'rgba(0,0,0,0.16)'
                        : 'rgba(255,255,255,0.14)',
                    boxShadow: isOn ? `0 0 8px ${params.accentColor}` : 'none',
                  }}
                />
                <Icon
                  className="w-3.5 h-3.5"
                  style={{ color: isOn ? params.accentColor : palette.ink }}
                />
                {!compact && (
                  <span
                    className="text-[9.5px] font-mono font-semibold tracking-[0.12em]"
                    style={{ color: isOn ? palette.ink : palette.muted }}
                  >
                    {label}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CeramicPillSwitch({
  params,
  checked,
  onToggle,
  label = 'MASTER POWER',
  compact = false,
}: {
  params: TactileParams;
  checked: boolean;
  onToggle: (next: boolean) => void;
  label?: string;
  compact?: boolean;
}) {
  const palette = FINISH_PALETTES[params.finish];
  const isLight = params.finish === 'aluminum' || params.finish === 'ceramic';
  const trackW = compact ? 74 : 112;
  const trackH = compact ? 38 : 56;
  const thumbPad = compact ? 5 : 6;
  const thumbSize = trackH - thumbPad * 2;
  const s = getShadowScale(params.elevation);

  return (
    <div className="flex flex-col items-start gap-2.5 select-none">
      {!compact && (
        <div
          className="flex items-center justify-between w-full px-1 text-[10.5px] font-mono tracking-[0.14em] uppercase"
          style={{ color: palette.muted }}
        >
          <span>{label}</span>
          <span style={{ color: checked ? params.accentColor : palette.muted }}>
            {checked ? 'ON' : 'OFF'}
          </span>
        </div>
      )}

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation();
          const next = !checked;
          playSwitchSnap(params.sound, next);
          onToggle(next);
        }}
        className="relative rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2"
        style={{
          width: trackW,
          height: trackH,
          background: checked ? palette.switchTrackOn : palette.switchTrackOff,
          boxShadow: isLight
            ? 'inset 0 3px 7px rgba(0,0,0,0.32), inset 0 -1px 1px rgba(255,255,255,0.75), 0 1px 0 rgba(255,255,255,0.8)'
            : 'inset 0 4px 10px rgba(0,0,0,0.82), inset 0 -1px 1px rgba(255,255,255,0.12), 0 1px 0 rgba(255,255,255,0.08)',
          transition: 'background 240ms ease',
        }}
      >
        {/* Subtle engraved I / O cavity markers */}
        <span
          aria-hidden="true"
          className="absolute top-1/2 -translate-y-1/2 left-[22%] w-[2px] h-3 rounded-full"
          style={{
            background: checked ? params.accentColor : 'rgba(128,128,128,0.22)',
            boxShadow: checked ? `0 0 8px ${params.accentColor}` : 'none',
          }}
        />
        <span
          aria-hidden="true"
          className="absolute top-1/2 -translate-y-1/2 right-[20%] w-2.5 h-2.5 rounded-full border"
          style={{
            borderColor: checked ? 'rgba(255,255,255,0.15)' : isLight ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.24)',
          }}
        />

        {/* Heavy glazed ceramic / milled pill thumb */}
        <span
          aria-hidden="true"
          className="absolute rounded-full flex items-center justify-center"
          style={{
            top: thumbPad,
            left: thumbPad,
            width: thumbSize,
            height: thumbSize,
            background: palette.switchThumb,
            transform: `translateX(${checked ? trackW - thumbSize - thumbPad * 2 : 0}px)`,
            transition: `transform ${Math.round(320 - params.stiffness * 1.4)}ms cubic-bezier(0.34, 1.42, 0.64, 1)`,
            boxShadow: `0 ${Math.round(8 * s)}px ${Math.round(16 * s)}px rgba(0,0,0,${isLight ? 0.34 : 0.72}), 0 2px 4px rgba(0,0,0,0.28), inset 0 2px 2px rgba(255,255,255,${isLight ? 0.96 : 0.45}), inset 0 -3px 5px rgba(0,0,0,${isLight ? 0.16 : 0.45})`,
          }}
        >
          {/* Recessed tactile dimple dot */}
          <span
            className="rounded-full transition-all duration-200"
            style={{
              width: compact ? 7 : 9,
              height: compact ? 7 : 9,
              background: checked
                ? params.accentColor
                : isLight
                  ? 'rgba(0,0,0,0.14)'
                  : 'rgba(0,0,0,0.55)',
              boxShadow: checked
                ? `0 0 10px ${params.accentColor}, inset 0 1px 1px rgba(255,255,255,0.5)`
                : 'inset 0 1px 2px rgba(0,0,0,0.45)',
            }}
          />
        </span>
      </button>
    </div>
  );
}

/** Complete engineered hardware console uniting all 4 tactile components */
export function TactileHardwareDeck({
  params,
  compact = false,
}: {
  params: TactileParams;
  compact?: boolean;
}) {
  const palette = FINISH_PALETTES[params.finish];
  const isLight = params.finish === 'aluminum' || params.finish === 'ceramic';
  const [dialVal, setDialVal] = useState(params.initialValue);
  const [sliderVal, setSliderVal] = useState(params.initialValue);
  const [powerOn, setPowerOn] = useState(true);

  useEffect(() => {
    queueMicrotask(() => {
      setDialVal(params.initialValue);
      setSliderVal(params.initialValue);
    });
  }, [params.initialValue]);

  const showPlate = {
    background: palette.plateBg,
    border: `1px solid ${palette.plateBorder}`,
    boxShadow: isLight
      ? '0 32px 70px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -2px 0 rgba(0,0,0,0.08)'
      : '0 36px 80px rgba(0,0,0,0.68), inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -2px 0 rgba(0,0,0,0.65)',
  };

  if (compact) {
    return (
      <div
        className="w-full h-full flex items-center justify-center gap-5 px-6 py-4"
        style={{ background: palette.plateBg }}
      >
        <MilledMetalDial
          params={params}
          value={dialVal}
          onChange={setDialVal}
          size={118}
          compact
        />
        <div className="flex-1 min-w-0 max-w-[260px] flex flex-col gap-3">
          <MagnifyingGlassSlider
            params={params}
            value={sliderVal}
            onChange={setSliderVal}
            compact
          />
          <div className="flex items-center justify-between gap-3">
            <CeramicPillSwitch
              params={params}
              checked={powerOn}
              onToggle={setPowerOn}
              compact
            />
            <MechanicalKeyBank params={params} compact />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[740px] rounded-[28px] p-6 sm:p-8 flex flex-col gap-7" style={showPlate}>
      {/* Top plate header with corner screw heads */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{
              background: powerOn ? params.accentColor : isLight ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.16)',
              boxShadow: powerOn ? `0 0 10px ${params.accentColor}` : 'none',
            }}
          />
          <span
            className="text-[11px] font-mono font-semibold tracking-[0.2em] uppercase"
            style={{ color: palette.ink }}
          >
            {palette.label} · Series 01
          </span>
        </div>
        <div className="flex items-center gap-2">
          {[0, 1].map((i) => (
            <span
              key={i}
              aria-hidden="true"
              className="w-3 h-3 rounded-full flex items-center justify-center"
              style={{
                background: palette.wellBg,
                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.5)',
              }}
            >
              <span
                className="w-2 h-[1px] rotate-45"
                style={{ background: isLight ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.35)' }}
              />
            </span>
          ))}
        </div>
      </div>

      {params.control === 'dial' && (
        <div className="py-4 flex justify-center">
          <MilledMetalDial
            params={params}
            value={dialVal}
            onChange={setDialVal}
            size={236}
            label="PRECISION ATTENUATOR"
          />
        </div>
      )}

      {params.control === 'slider' && (
        <div className="py-10 px-2">
          <MagnifyingGlassSlider
            params={params}
            value={sliderVal}
            onChange={setSliderVal}
            label="OPTICAL GLASS FADER"
          />
        </div>
      )}

      {params.control === 'keys' && (
        <div className="py-6">
          <MechanicalKeyBank params={params} />
        </div>
      )}

      {params.control === 'switch' && (
        <div className="py-10 flex justify-center">
          <CeramicPillSwitch
            params={params}
            checked={powerOn}
            onToggle={setPowerOn}
            label="GLAZED CERAMIC TOGGLE"
          />
        </div>
      )}

      {params.control === 'rack' && (
        <div className="grid grid-cols-1 md:grid-cols-[210px_1fr] gap-7 items-center">
          <MilledMetalDial
            params={params}
            value={dialVal}
            onChange={setDialVal}
            size={196}
            label="ROTARY DIAL"
          />
          <div className="flex flex-col gap-6 min-w-0">
            <MagnifyingGlassSlider
              params={params}
              value={sliderVal}
              onChange={setSliderVal}
              label="GLASS FADER"
            />
            <div className="flex flex-wrap items-end justify-between gap-5">
              <CeramicPillSwitch
                params={params}
                checked={powerOn}
                onToggle={setPowerOn}
                label="POWER"
              />
              <div className="flex-1 min-w-[240px]">
                <MechanicalKeyBank params={params} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
