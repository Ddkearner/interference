export type RevealEffect =
  | 'pixel-sort'
  | 'bayer-dither'
  | 'halftone-wipe'
  | 'louver-flip'
  | 'ink-bleed'
  | 'heat-melt'
  | 'iris-shutter'
  | 'slit-scan'
  | 'film-burn'
  | 'tile-cascade'
  | 'chroma-sweep'
  | 'ripple-wipe';

export const REVEAL_EFFECT_INDEX: Record<RevealEffect, number> = {
  'pixel-sort': 0,
  'bayer-dither': 1,
  'halftone-wipe': 2,
  'louver-flip': 3,
  'ink-bleed': 4,
  'heat-melt': 5,
  'iris-shutter': 6,
  'slit-scan': 7,
  'film-burn': 8,
  'tile-cascade': 9,
  'chroma-sweep': 10,
  'ripple-wipe': 11,
};

export type RevealEasing = 'linear' | 'easeOut' | 'easeInOut' | 'expo';

export interface RevealParams {
  effect: RevealEffect;
  duration: number; // 0.4..3.5 s
  easing: RevealEasing;
  angle: number; // 0..360 deg
  cellSize: number; // 4..64 (for dither, halftone, louvers, tiles)
  strength: number; // 0..100 (distortion / stretch / smear)
  softness: number; // 0..100 (transition edge width)
  accentColor: string; // burn / edge tint
  invertDirection: boolean;
}

export interface RevealLookPreset {
  id: string;
  name: string;
  note: string;
  swatch: string;
  params: RevealParams;
}

export const REVEAL_LOOKS: RevealLookPreset[] = [
  {
    id: 'pixel-sort',
    name: 'Pixel-Sort Streak',
    note: 'Luminance smear peel · Glitchless',
    swatch: 'linear-gradient(90deg, #18181b 0%, #64748b 35%, #f97316 55%, #f4f1ec 100%)',
    params: {
      effect: 'pixel-sort',
      duration: 1.45,
      easing: 'easeInOut',
      angle: 0,
      cellSize: 18,
      strength: 76,
      softness: 38,
      accentColor: '#e04826',
      invertDirection: false,
    },
  },
  {
    id: 'bayer-dither',
    name: 'Bayer 8×8 Dither',
    note: 'Ordered matrix dots · Print dissolve',
    swatch: 'repeating-conic-gradient(#111115 0% 25%, #e5e5ea 0% 50%) 50% / 10px 10px',
    params: {
      effect: 'bayer-dither',
      duration: 1.35,
      easing: 'linear',
      angle: 22,
      cellSize: 8,
      strength: 45,
      softness: 36,
      accentColor: '#f5f5f7',
      invertDirection: false,
    },
  },
  {
    id: 'halftone-wipe',
    name: 'Halftone Wipe',
    note: 'Angled screen dots · Editorial cut',
    swatch: 'radial-gradient(circle, #18181b 38%, #f4f1ec 42%) 0 0 / 12px 12px',
    params: {
      effect: 'halftone-wipe',
      duration: 1.4,
      easing: 'easeInOut',
      angle: 32,
      cellSize: 22,
      strength: 52,
      softness: 44,
      accentColor: '#18181b',
      invertDirection: false,
    },
  },
  {
    id: 'louver-flip',
    name: 'Louver Flip',
    note: 'Sequential slats · Cast shade',
    swatch: 'repeating-linear-gradient(90deg, #18181b 0 10px, #475569 10px 13px, #cbd5e1 13px 20px)',
    params: {
      effect: 'louver-flip',
      duration: 1.55,
      easing: 'easeInOut',
      angle: 0,
      cellSize: 16,
      strength: 68,
      softness: 34,
      accentColor: '#09090c',
      invertDirection: false,
    },
  },
  {
    id: 'ink-bleed',
    name: 'Ink Bleed',
    note: 'Organic capillary soak · Dark rim',
    swatch: 'radial-gradient(circle at 40% 50%, #1c1917 0%, #57534e 45%, #f5f2eb 78%)',
    params: {
      effect: 'ink-bleed',
      duration: 1.75,
      easing: 'easeOut',
      angle: 18,
      cellSize: 18,
      strength: 72,
      softness: 28,
      accentColor: '#1c1917',
      invertDirection: false,
    },
  },
  {
    id: 'heat-melt',
    name: 'Heat Shimmer',
    note: 'Rising thermal warp · Liquid snap',
    swatch: 'linear-gradient(180deg, #fb923c, #fde68a 42%, #94a3b8 78%, #1e293b)',
    params: {
      effect: 'heat-melt',
      duration: 1.65,
      easing: 'easeInOut',
      angle: 90,
      cellSize: 20,
      strength: 78,
      softness: 46,
      accentColor: '#fb923c',
      invertDirection: false,
    },
  },
  {
    id: 'iris-shutter',
    name: 'Optical Iris',
    note: 'Aperture zoom · Crisp rim ring',
    swatch: 'radial-gradient(circle, #f8fafc 0%, #64748b 38%, #09090d 72%)',
    params: {
      effect: 'iris-shutter',
      duration: 1.25,
      easing: 'expo',
      angle: 0,
      cellSize: 16,
      strength: 62,
      softness: 22,
      accentColor: '#ffffff',
      invertDirection: false,
    },
  },
  {
    id: 'slit-scan',
    name: 'Slit-Scan Reel',
    note: 'Time-stretched edge column · Film',
    swatch: 'linear-gradient(90deg, #0f172a 0%, #38bdf8 46%, #f8fafc 50%, #e04826 54%, #1e293b 100%)',
    params: {
      effect: 'slit-scan',
      duration: 1.5,
      easing: 'easeInOut',
      angle: 0,
      cellSize: 14,
      strength: 82,
      softness: 32,
      accentColor: '#38bdf8',
      invertDirection: false,
    },
  },
  {
    id: 'film-burn',
    name: 'Celluloid Burn',
    note: 'Amber halation flash · Splice cut',
    swatch: 'linear-gradient(115deg, #18181b 10%, #dc2626 42%, #fde68a 52%, #18181b 82%)',
    params: {
      effect: 'film-burn',
      duration: 1.35,
      easing: 'easeInOut',
      angle: 14,
      cellSize: 18,
      strength: 68,
      softness: 52,
      accentColor: '#ff7a29',
      invertDirection: false,
    },
  },
  {
    id: 'tile-cascade',
    name: 'Glass Tile Grid',
    note: 'Staggered beveled mosaic swap',
    swatch: 'repeating-linear-gradient(90deg, #cbd5e1 0 14px, #1e293b 14px 16px), repeating-linear-gradient(0deg, #64748b 0 14px, #1e293b 14px 16px)',
    params: {
      effect: 'tile-cascade',
      duration: 1.55,
      easing: 'easeOut',
      angle: 28,
      cellSize: 14,
      strength: 58,
      softness: 38,
      accentColor: '#ffffff',
      invertDirection: false,
    },
  },
  {
    id: 'chroma-sweep',
    name: 'Chromatic Sweep',
    note: 'RGB split front · Razor lock',
    swatch: 'linear-gradient(90deg, #0ea5e9, #f8fafc 48%, #f43f5e)',
    params: {
      effect: 'chroma-sweep',
      duration: 1.25,
      easing: 'expo',
      angle: 12,
      cellSize: 16,
      strength: 76,
      softness: 28,
      accentColor: '#38bdf8',
      invertDirection: false,
    },
  },
  {
    id: 'ripple-wipe',
    name: 'Gravity Ripple',
    note: 'Liquid shockwave ring · Bend ahead',
    swatch: 'radial-gradient(circle, #38bdf8 0%, #f8fafc 40%, #0f172a 76%)',
    params: {
      effect: 'ripple-wipe',
      duration: 1.6,
      easing: 'easeOut',
      angle: 0,
      cellSize: 16,
      strength: 74,
      softness: 26,
      accentColor: '#7dd3fc',
      invertDirection: false,
    },
  },
];

export function easeReveal(t: number, easing: RevealEasing): number {
  const c = Math.max(0, Math.min(1, t));
  if (easing === 'linear') return c;
  if (easing === 'easeOut') return 1 - Math.pow(1 - c, 3);
  if (easing === 'expo') {
    return c < 0.5
      ? Math.pow(2, 20 * c - 10) / 2
      : (2 - Math.pow(2, -20 * c + 10)) / 2;
  }
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}
