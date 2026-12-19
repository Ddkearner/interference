export type EdgeBehavior =
  | 'stepped'
  | 'hairline'
  | 'velocity'
  | 'chromatic'
  | 'tint'
  | 'parallax'
  | 'grain'
  | 'shrink'
  | 'vignette'
  | 'radial';

export type EdgePlacement = 'top' | 'bottom' | 'both' | 'sides';
export type EdgeScene = 'editorial' | 'gallery' | 'feed' | 'light';

export interface EdgeParams {
  behavior: EdgeBehavior;
  placement: EdgePlacement;
  /** Peak optical blur in px at the outer edge */
  maxBlur: number;
  /** Depth/span of the blur ramp in px */
  spanPx: number;
  /** Number of overlapping progressive blur strata (3–10) */
  layers: number;
  /** Exponential curve exponent controlling how fast blur ramps up */
  curve: number;
  /** Backdrop saturation boost (%) */
  saturation: number;
  /** Atmospheric tint opacity at the edge (0–95%) */
  tintOpacity: number;
  /** Tint hex color */
  tintColor: string;
  /** Specular hairline opacity on scroll (0–100%) */
  hairline: number;
  /** Scroll-velocity sensitivity for blur stretch & compression (0–100%) */
  velocityStrength: number;
  /** Parallax ratio on scrolling media (0–60%) */
  parallaxStrength: number;
  /** Micro-grain anti-banding overlay opacity (0–100%) */
  grain: number;
  /** Show subtle strata guide lines for design inspection */
  showGuides: boolean;
}

export interface EdgeVariantPreset {
  id: string;
  name: string;
  note: string;
  tag: string;
  swatch: string;
  defaultScene: EdgeScene;
  params: EdgeParams;
}

export const BASE_EDGE_PARAMS: EdgeParams = {
  behavior: 'stepped',
  placement: 'top',
  maxBlur: 24,
  spanPx: 140,
  layers: 7,
  curve: 1.85,
  saturation: 145,
  tintOpacity: 28,
  tintColor: '#09090d',
  hairline: 45,
  velocityStrength: 0,
  parallaxStrength: 0,
  grain: 0,
  showGuides: false,
};

export const EDGE_VARIANTS: EdgeVariantPreset[] = [
  {
    id: 'stepped-frost',
    name: 'Stepped Frost',
    note: '7-layer exponential blur ramp',
    tag: 'Header',
    swatch: 'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(120,130,160,0.16) 52%, rgba(9,9,13,0) 100%)',
    defaultScene: 'gallery',
    params: { ...BASE_EDGE_PARAMS },
  },
  {
    id: 'hairline-dissolve',
    name: 'Hairline Dissolve',
    note: 'Zero blur at rest · locks on scroll',
    tag: 'Scroll',
    swatch: 'linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.06) 88%, rgba(255,255,255,0.72) 92%, transparent 100%)',
    defaultScene: 'editorial',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'hairline',
      placement: 'top',
      maxBlur: 20,
      spanPx: 92,
      layers: 5,
      curve: 1.5,
      tintOpacity: 44,
      hairline: 92,
    },
  },
  {
    id: 'dual-envelope',
    name: 'Dual Envelope',
    note: 'Top & bottom soft optical horizon',
    tag: 'Feed',
    swatch: 'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, transparent 32%, transparent 68%, rgba(255,255,255,0.34) 100%)',
    defaultScene: 'feed',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'stepped',
      placement: 'both',
      maxBlur: 18,
      spanPx: 112,
      layers: 6,
      curve: 1.75,
      tintOpacity: 36,
      hairline: 0,
    },
  },
  {
    id: 'carousel-edges',
    name: 'Carousel Sides',
    note: 'Horizontal left & right blur masks',
    tag: 'Sides',
    swatch: 'linear-gradient(90deg, rgba(255,255,255,0.36) 0%, transparent 30%, transparent 70%, rgba(255,255,255,0.36) 100%)',
    defaultScene: 'gallery',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'stepped',
      placement: 'sides',
      maxBlur: 22,
      spanPx: 116,
      layers: 6,
      curve: 1.7,
      tintOpacity: 30,
      hairline: 0,
    },
  },
  {
    id: 'velocity-stretch',
    name: 'Velocity Compress',
    note: 'Blur & skew react to flick speed',
    tag: 'Physics',
    swatch: 'linear-gradient(180deg, rgba(240,138,108,0.48) 0%, rgba(255,255,255,0.16) 48%, transparent 100%)',
    defaultScene: 'gallery',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'velocity',
      placement: 'both',
      maxBlur: 26,
      spanPx: 132,
      layers: 6,
      curve: 1.6,
      tintOpacity: 22,
      velocityStrength: 86,
      hairline: 30,
    },
  },
  {
    id: 'chromatic-edge',
    name: 'Chromatic Fringe',
    note: 'Prism RGB edge along blur seam',
    tag: 'Optics',
    swatch: 'linear-gradient(180deg, rgba(56,189,248,0.44) 0%, rgba(251,146,60,0.28) 46%, transparent 100%)',
    defaultScene: 'editorial',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'chromatic',
      placement: 'top',
      maxBlur: 24,
      spanPx: 138,
      layers: 7,
      curve: 1.8,
      saturation: 195,
      tintOpacity: 16,
      hairline: 55,
    },
  },
  {
    id: 'tint-veil-light',
    name: 'Daylight Veil',
    note: 'Clean light-mode progressive frost',
    tag: 'Light',
    swatch: 'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(241,243,248,0.58) 54%, rgba(241,243,248,0) 100%)',
    defaultScene: 'light',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'tint',
      placement: 'top',
      maxBlur: 22,
      spanPx: 136,
      layers: 7,
      curve: 1.75,
      tintColor: '#f5f6f8',
      tintOpacity: 74,
      saturation: 120,
      hairline: 40,
    },
  },
  {
    id: 'parallax-window',
    name: 'Parallax Aperture',
    note: 'Slowed depth media + soft edge',
    tag: 'Depth',
    swatch: 'linear-gradient(180deg, rgba(56,189,248,0.22) 0%, rgba(20,24,36,0.55) 60%, rgba(9,9,13,0.92) 100%)',
    defaultScene: 'gallery',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'parallax',
      placement: 'both',
      maxBlur: 20,
      spanPx: 118,
      layers: 6,
      curve: 1.9,
      parallaxStrength: 38,
      tintOpacity: 24,
      hairline: 0,
    },
  },
  {
    id: 'reading-vignette',
    name: 'Reading Focus',
    note: 'Soft peripheral defocus band',
    tag: 'Type',
    swatch: 'linear-gradient(180deg, rgba(16,17,24,0.85) 0%, transparent 40%, transparent 60%, rgba(16,17,24,0.85) 100%)',
    defaultScene: 'feed',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'vignette',
      placement: 'both',
      maxBlur: 12,
      spanPx: 156,
      layers: 6,
      curve: 1.45,
      tintOpacity: 62,
      saturation: 110,
      hairline: 0,
    },
  },
  {
    id: 'grain-frost',
    name: 'Grain Dither',
    note: 'Anti-banded film grain blur ramp',
    tag: 'Surface',
    swatch: 'linear-gradient(180deg, rgba(210,210,224,0.34) 0%, rgba(80,82,96,0.18) 54%, transparent 100%)',
    defaultScene: 'editorial',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'grain',
      placement: 'bottom',
      maxBlur: 28,
      spanPx: 164,
      layers: 8,
      curve: 1.9,
      tintOpacity: 40,
      grain: 68,
      hairline: 0,
    },
  },
  {
    id: 'shrink-edge',
    name: 'Scroll Shrink',
    note: 'Tall airy header contracts crisp',
    tag: 'Sticky',
    swatch: 'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.08) 50%, transparent 100%)',
    defaultScene: 'editorial',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'shrink',
      placement: 'top',
      maxBlur: 24,
      spanPx: 152,
      layers: 7,
      curve: 1.65,
      tintOpacity: 38,
      hairline: 80,
    },
  },
  {
    id: 'radial-aperture',
    name: 'Radial Aperture',
    note: 'Four-edge elliptical focus mask',
    tag: 'Frame',
    swatch: 'radial-gradient(circle, transparent 36%, rgba(255,255,255,0.26) 80%, rgba(255,255,255,0.46) 100%)',
    defaultScene: 'gallery',
    params: {
      ...BASE_EDGE_PARAMS,
      behavior: 'radial',
      placement: 'both',
      maxBlur: 18,
      spanPx: 140,
      layers: 6,
      curve: 1.75,
      tintOpacity: 34,
      hairline: 0,
    },
  },
];

export const EDGE_SCENES: Array<{ id: EdgeScene; label: string }> = [
  { id: 'gallery', label: 'Gallery' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'feed', label: 'Feed' },
  { id: 'light', label: 'Light' },
];
