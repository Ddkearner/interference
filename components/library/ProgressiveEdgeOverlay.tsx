'use client';

import { useMemo } from 'react';
import type { EdgeParams } from '@/lib/edgePresets';

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return '9, 9, 13';
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

export type EdgeSide = 'top' | 'bottom' | 'left' | 'right';

interface ProgressiveEdgeOverlayProps {
  params: EdgeParams;
  side: EdgeSide;
  /** 0..1 progress of scroll away from rest edge (for hairline/shrink behaviors) */
  scrollRatio?: number;
  /** Smoothed scroll speed magnitude in px/s */
  velocity?: number;
}

const GRAIN_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

export function ProgressiveEdgeOverlay({
  params,
  side,
  scrollRatio = 1,
  velocity = 0,
}: ProgressiveEdgeOverlayProps) {
  const isRadial = params.behavior === 'radial';
  const isHairlineMode = params.behavior === 'hairline';
  const isShrinkMode = params.behavior === 'shrink';
  const isChromatic = params.behavior === 'chromatic';

  const velNorm = Math.min(1, Math.abs(velocity) / 1400);
  const velBoost = (params.velocityStrength / 100) * velNorm;

  // Hairline mode gently ramps from 0 blur at top to full optical frost after ~56px scroll
  const activeFactor = isHairlineMode ? Math.min(1, Math.max(0.08, scrollRatio)) : 1;

  // Shrink mode smoothly contracts span from tall airy glass to compact crisp toolbar
  const effectiveSpan = isShrinkMode
    ? Math.round(params.spanPx - (params.spanPx - Math.min(64, params.spanPx * 0.48)) * scrollRatio)
    : Math.round(params.spanPx * (1 + velBoost * 0.28));

  const effectiveMaxBlur = Math.max(
    0.5,
    params.maxBlur * activeFactor * (1 + velBoost * 0.55)
  );

  const rgb = hexToRgb(params.tintColor);
  const tintAlpha = (params.tintOpacity / 100) * activeFactor * (1 + velBoost * 0.18);
  const isLightTint = (() => {
    const [r, g, b] = rgb.split(',').map((v) => Number(v.trim()));
    return r * 0.299 + g * 0.587 + b * 0.114 > 175;
  })();

  const dirCss =
    side === 'top'
      ? 'to top'
      : side === 'bottom'
        ? 'to bottom'
        : side === 'left'
          ? 'to left'
          : 'to right';

  const strata = useMemo(() => {
    const count = Math.max(3, Math.min(10, Math.round(params.layers)));
    return Array.from({ length: count }, (_, i) => {
      const t0 = i / count;
      const t1 = Math.min(1, (i + 1) / count);
      const t2 = Math.min(1, (i + 2) / count);
      const blurPx = Math.max(0.35, Math.pow(t1, params.curve) * effectiveMaxBlur);
      const mask = isRadial
        ? `radial-gradient(ellipse 68% 64% at 50% 50%, transparent ${Math.round(t0 * 56)}%, black ${Math.round(t2 * 96)}%)`
        : `linear-gradient(${dirCss}, transparent ${Math.round(t0 * 100)}%, black ${Math.round(t1 * 100)}%, black ${Math.round(t2 * 100)}%, transparent 100%)`;
      return { t0, t1, blurPx, mask };
    });
  }, [params.layers, params.curve, effectiveMaxBlur, isRadial, dirCss]);

  const posStyle: React.CSSProperties = isRadial
    ? { inset: 0 }
    : side === 'top'
      ? { top: 0, left: 0, right: 0, height: effectiveSpan }
      : side === 'bottom'
        ? { bottom: 0, left: 0, right: 0, height: effectiveSpan }
        : side === 'left'
          ? { top: 0, bottom: 0, left: 0, width: effectiveSpan }
          : { top: 0, bottom: 0, right: 0, width: effectiveSpan };

  const hairlineOpacity =
    (params.hairline / 100) * (isHairlineMode || isShrinkMode ? scrollRatio : 1);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-20 transition-[height,width] duration-150 ease-out"
      style={posStyle}
    >
      {/* True stepped overlapping optical blur strata */}
      {strata.map((s, i) => (
        <div
          key={i}
          className="absolute inset-0"
          style={{
            backdropFilter: `blur(${s.blurPx.toFixed(1)}px) saturate(${Math.round(params.saturation + velBoost * 35)}%)`,
            WebkitBackdropFilter: `blur(${s.blurPx.toFixed(1)}px) saturate(${Math.round(params.saturation + velBoost * 35)}%)`,
            maskImage: s.mask,
            WebkitMaskImage: s.mask,
          }}
        />
      ))}

      {/* Smooth atmospheric tint veil */}
      <div
        className="absolute inset-0"
        style={{
          background: isRadial
            ? `radial-gradient(ellipse 70% 66% at 50% 50%, rgba(${rgb}, 0) 40%, rgba(${rgb}, ${Math.min(0.95, tintAlpha).toFixed(2)}) 100%)`
            : `linear-gradient(${dirCss}, rgba(${rgb}, 0) 0%, rgba(${rgb}, ${Math.min(0.95, tintAlpha * 0.42).toFixed(2)}) 50%, rgba(${rgb}, ${Math.min(0.95, tintAlpha).toFixed(2)}) 100%)`,
        }}
      />

      {/* Optional subtle RGB prism edge inside chromatic behavior */}
      {(isChromatic || velBoost > 0.35) && !isRadial && (
        <div
          className="absolute inset-0"
          style={{
            opacity: isChromatic ? 0.58 : velBoost * 0.45,
            background:
              side === 'top' || side === 'bottom'
                ? `linear-gradient(${dirCss}, transparent 0%, rgba(56, 189, 248, 0.24) 24%, rgba(251, 146, 60, 0.18) 62%, transparent 100%)`
                : `linear-gradient(${dirCss}, transparent 0%, rgba(56, 189, 248, 0.24) 24%, rgba(251, 146, 60, 0.18) 62%, transparent 100%)`,
            mixBlendMode: isLightTint ? 'multiply' : 'screen',
          }}
        />
      )}

      {/* Optional fine masked grain dither eliminating gradient banding */}
      {params.grain > 0 && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: GRAIN_DATA_URI,
            backgroundSize: '140px 140px',
            opacity: (params.grain / 100) * 0.28,
            maskImage: isRadial
              ? 'radial-gradient(ellipse 68% 64% at 50% 50%, transparent 42%, black 98%)'
              : `linear-gradient(${dirCss}, transparent 0%, black 70%, black 100%)`,
            WebkitMaskImage: isRadial
              ? 'radial-gradient(ellipse 68% 64% at 50% 50%, transparent 42%, black 98%)'
              : `linear-gradient(${dirCss}, transparent 0%, black 70%, black 100%)`,
          }}
        />
      )}

      {/* Specular hairline divider */}
      {params.hairline > 0 && !isRadial && (side === 'top' || side === 'bottom') && (
        <span
          className="absolute left-0 right-0 h-[1px] transition-opacity duration-200"
          style={{
            [side === 'top' ? 'bottom' : 'top']: 0,
            opacity: hairlineOpacity,
            background: isLightTint
              ? 'linear-gradient(90deg, transparent, rgba(15,23,42,0.22) 15%, rgba(15,23,42,0.22) 85%, transparent)'
              : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.26) 15%, rgba(255,255,255,0.26) 85%, transparent)',
          }}
        />
      )}

      {/* Optional design X-ray showing the exact stacked blur strata */}
      {params.showGuides && !isRadial && (
        <div className="absolute inset-0">
          {strata.map((s, i) => {
            const pct = `${Math.round(s.t1 * 100)}%`;
            const lineStyle: React.CSSProperties =
              side === 'top'
                ? { bottom: pct, left: 0, right: 0, height: 1 }
                : side === 'bottom'
                  ? { top: pct, left: 0, right: 0, height: 1 }
                  : side === 'left'
                    ? { right: pct, top: 0, bottom: 0, width: 1 }
                    : { left: pct, top: 0, bottom: 0, width: 1 };
            return (
              <span
                key={i}
                className="absolute"
                style={{
                  ...lineStyle,
                  background: isLightTint
                    ? 'rgba(15, 23, 42, 0.28)'
                    : 'rgba(240, 138, 108, 0.45)',
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
