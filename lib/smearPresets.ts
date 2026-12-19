export type SmearMechanism =
  | 'whip-x'
  | 'shutter'
  | 'zoom-focus'
  | 'drift-y'
  | 'optical-dissolve'
  | 'liquid-inertia'
  | 'rack-focus'
  | 'prism-slip'
  | 'silk-decel'
  | 'diagonal'
  | 'parallax-dolly'
  | 'aperture-fade';

export type SmearContext = 'carousel' | 'pages' | 'modal' | 'tabs';
export type SmearEasing = 'silk' | 'spring' | 'cinematic' | 'crisp';

export interface SmearParams {
  mechanism: SmearMechanism;
  easing: SmearEasing;
  /** Transition duration in ms at 1x speed */
  durationMs: number;
  /** Peak directional blur radius in px */
  blurAmount: number;
  /** Anisotropy (0 = isotropic blur, 100 = pure travel-axis streak) */
  anisotropy: number;
  /** Number of soft shutter exposure ghosts (0–5) */
  ghostCount: number;
  /** Shutter angle trail spread (0–100%) */
  shutterAngle: number;
  /** Travel distance in px for slide/whip/parallax */
  travelPx: number;
  /** Subtle scale zoom ratio during transition (0–25%) */
  zoomDepth: number;
  /** Delicate velocity-linked motion stretch (0–100%) */
  stretch: number;
  /** Subtle RGB lens fringe peaking mid-motion (0–100%) */
  chromatic: number;
  /** Soft luminance bloom mid-transition (0–100%) */
  bloom: number;
  /** Stagger delay between depth layers on parallax/modal (ms) */
  depthLag: number;
}

export interface SmearVariantPreset {
  id: string;
  name: string;
  note: string;
  swatch: string;
  defaultContext: SmearContext;
  params: SmearParams;
}

export const BASE_SMEAR_PARAMS: SmearParams = {
  mechanism: 'whip-x',
  easing: 'silk',
  durationMs: 620,
  blurAmount: 22,
  anisotropy: 92,
  ghostCount: 0,
  shutterAngle: 45,
  travelPx: 140,
  zoomDepth: 4,
  stretch: 28,
  chromatic: 0,
  bloom: 14,
  depthLag: 45,
};

export const SMEAR_VARIANTS: SmearVariantPreset[] = [
  {
    id: 'whip-pan',
    name: 'Whip Pan',
    note: 'True X-axis velocity streak',
    swatch: 'linear-gradient(90deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.45) 45%, rgba(240,138,108,0.55) 60%, rgba(255,255,255,0.06) 100%)',
    defaultContext: 'carousel',
    params: { ...BASE_SMEAR_PARAMS },
  },
  {
    id: 'shutter-180',
    name: 'Shutter 180°',
    note: 'Soft overlapping exposure trail',
    swatch: 'linear-gradient(90deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.22) 28%, rgba(255,255,255,0.42) 55%, rgba(255,255,255,0.72) 82%)',
    defaultContext: 'carousel',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'shutter',
      durationMs: 680,
      blurAmount: 14,
      anisotropy: 88,
      ghostCount: 4,
      shutterAngle: 78,
      travelPx: 165,
      stretch: 18,
    },
  },
  {
    id: 'zoom-focus',
    name: 'Zoom Focus',
    note: 'Scale dolly & optical focus pull',
    swatch: 'radial-gradient(circle, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0.18) 54%, rgba(9,9,13,0.1) 100%)',
    defaultContext: 'modal',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'zoom-focus',
      easing: 'cinematic',
      durationMs: 740,
      blurAmount: 18,
      anisotropy: 10,
      travelPx: 0,
      zoomDepth: 16,
      stretch: 0,
      bloom: 28,
    },
  },
  {
    id: 'vertical-drift',
    name: 'Vertical Drift',
    note: 'Y-axis smear for pushes & lists',
    swatch: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(56,189,248,0.44) 50%, rgba(255,255,255,0.08) 100%)',
    defaultContext: 'pages',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'drift-y',
      durationMs: 640,
      blurAmount: 20,
      anisotropy: 94,
      ghostCount: 2,
      shutterAngle: 42,
      travelPx: 112,
      zoomDepth: 3,
      stretch: 24,
    },
  },
  {
    id: 'optical-dissolve',
    name: 'Optical Dissolve',
    note: 'Calm blur-through crossfade',
    swatch: 'radial-gradient(circle at 35% 50%, rgba(255,255,255,0.42), transparent 60%), radial-gradient(circle at 65% 50%, rgba(160,180,255,0.34), transparent 60%)',
    defaultContext: 'pages',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'optical-dissolve',
      easing: 'cinematic',
      durationMs: 820,
      blurAmount: 16,
      anisotropy: 0,
      travelPx: 0,
      zoomDepth: 5,
      stretch: 0,
      bloom: 32,
    },
  },
  {
    id: 'liquid-inertia',
    name: 'Liquid Inertia',
    note: 'Velvet stretch + damped snap',
    swatch: 'linear-gradient(105deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.58) 50%, rgba(129,140,248,0.36) 100%)',
    defaultContext: 'tabs',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'liquid-inertia',
      easing: 'spring',
      durationMs: 660,
      blurAmount: 18,
      anisotropy: 90,
      ghostCount: 2,
      shutterAngle: 52,
      travelPx: 120,
      zoomDepth: 2,
      stretch: 82,
    },
  },
  {
    id: 'rack-focus',
    name: 'Rack Focus',
    note: 'Cinema foreground/back defocus',
    swatch: 'linear-gradient(135deg, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.12) 60%, rgba(0,0,0,0.2) 100%)',
    defaultContext: 'modal',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'rack-focus',
      easing: 'cinematic',
      durationMs: 780,
      blurAmount: 24,
      anisotropy: 12,
      travelPx: 22,
      zoomDepth: 11,
      stretch: 0,
      bloom: 22,
      depthLag: 90,
    },
  },
  {
    id: 'prism-slip',
    name: 'Prism Slip',
    note: 'Subtle RGB fringe at peak speed',
    swatch: 'linear-gradient(90deg, rgba(56,189,248,0.48) 0%, rgba(255,255,255,0.68) 50%, rgba(251,146,60,0.48) 100%)',
    defaultContext: 'carousel',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'prism-slip',
      durationMs: 640,
      blurAmount: 18,
      anisotropy: 92,
      ghostCount: 1,
      shutterAngle: 35,
      travelPx: 145,
      chromatic: 62,
      stretch: 22,
    },
  },
  {
    id: 'silk-decel',
    name: 'Silk Decel',
    note: 'Long airy soothing settle',
    swatch: 'linear-gradient(90deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.18) 65%, transparent 100%)',
    defaultContext: 'pages',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'silk-decel',
      easing: 'silk',
      durationMs: 960,
      blurAmount: 15,
      anisotropy: 84,
      ghostCount: 3,
      shutterAngle: 56,
      travelPx: 96,
      zoomDepth: 3,
      stretch: 14,
      bloom: 20,
    },
  },
  {
    id: 'diagonal-sweep',
    name: 'Diagonal Sweep',
    note: 'Angled X+Y vector motion blur',
    swatch: 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(52,211,153,0.42) 50%, rgba(255,255,255,0.08) 100%)',
    defaultContext: 'pages',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'diagonal',
      durationMs: 660,
      blurAmount: 20,
      anisotropy: 72,
      ghostCount: 2,
      shutterAngle: 48,
      travelPx: 120,
      zoomDepth: 6,
      stretch: 20,
    },
  },
  {
    id: 'parallax-dolly',
    name: 'Parallax Dolly',
    note: 'Layered depth lag with smear',
    swatch: 'linear-gradient(90deg, rgba(30,36,52,0.7) 0%, rgba(255,255,255,0.34) 48%, rgba(240,138,108,0.48) 78%)',
    defaultContext: 'carousel',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'parallax-dolly',
      easing: 'silk',
      durationMs: 760,
      blurAmount: 16,
      anisotropy: 86,
      ghostCount: 2,
      shutterAngle: 50,
      travelPx: 180,
      zoomDepth: 8,
      stretch: 18,
      depthLag: 85,
    },
  },
  {
    id: 'aperture-fade',
    name: 'Aperture Fade',
    note: 'Gentle breathing scale & focus',
    swatch: 'radial-gradient(circle, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.12) 66%, transparent 100%)',
    defaultContext: 'tabs',
    params: {
      ...BASE_SMEAR_PARAMS,
      mechanism: 'aperture-fade',
      easing: 'cinematic',
      durationMs: 720,
      blurAmount: 12,
      anisotropy: 20,
      travelPx: 26,
      zoomDepth: 10,
      stretch: 0,
      bloom: 24,
    },
  },
];

export const SMEAR_CONTEXTS: Array<{ id: SmearContext; label: string }> = [
  { id: 'carousel', label: 'Carousel' },
  { id: 'pages', label: 'Pages' },
  { id: 'modal', label: 'Modal' },
  { id: 'tabs', label: 'Tabs' },
];
