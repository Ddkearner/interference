export type CameraFlareTone = 'blue' | 'amber' | 'silver' | 'magenta';

export interface CameraParams {
  /** Radial lens warp: -100 (pincushion) to +100 (barrel) */
  distortion: number;
  /** Lateral RGB chromatic aberration at edges (0 - 100) */
  chromatic: number;
  /** Highlight halation emulsion scatter intensity (0 - 100) */
  halation: number;
  /** Luminance threshold where halation begins (35 - 95) */
  halationThreshold: number;
  /** Halation scatter tint hex */
  halationColor: string;
  /** Horizontal anamorphic streak flare intensity (0 - 100) */
  anamorphic: number;
  /** Optical ghost bokeh chain intensity tracking light axis (0 - 100) */
  ghostFlare: number;
  /** Streak & ghost flare tint */
  flareTone: CameraFlareTone;
  /** Corner Petzval/field softness blur (0 - 100) */
  fieldBlur: number;
  /** Cosine-4th optical vignette strength (0 - 100) */
  vignette: number;
  /** Fine silver-halide analog grain (0 - 100) */
  grain: number;
  /** Film gate weave micro-jitter (0 - 100) */
  gateWeave: number;
  /** Soft highlight shoulder compression & subtle shadow lift (0 - 100) */
  filmTone: number;
  /** Warmth shift (-50 cool tungsten to +50 warm daylight) */
  warmth: number;
  /** Monochrome silver-halide conversion (0 - 100) */
  monochrome: number;
  /** Warm edge emulsion light leak (0 - 100) */
  lightLeak: number;
  /** Enable vintage SLR split-prism manual focus ring */
  splitPrism: boolean;
  /** Split-prism focus offset (-100 to +100, 0 = locked sharp) */
  focusError: number;
  /** Split-prism ring diameter as % of frame height (18 - 55) */
  prismSize: number;
  /** Subtle viewfinder hairline corner ticks & crosshairs */
  reticle: boolean;
  /** Animate subtle film grain cadence and flare drift */
  animate: boolean;
}

export interface CameraLookPreset {
  id: string;
  name: string;
  note: string;
  swatch: string;
  params: CameraParams;
}

export const FLARE_TONE_INDEX: Record<CameraFlareTone, number> = {
  blue: 0,
  amber: 1,
  silver: 2,
  magenta: 3,
};

const BASE_CAMERA_PARAMS: CameraParams = {
  distortion: 16,
  chromatic: 26,
  halation: 64,
  halationThreshold: 64,
  halationColor: '#ff3b14',
  anamorphic: 38,
  ghostFlare: 24,
  flareTone: 'blue',
  fieldBlur: 20,
  vignette: 34,
  grain: 28,
  gateWeave: 0,
  filmTone: 45,
  warmth: 0,
  monochrome: 0,
  lightLeak: 0,
  splitPrism: false,
  focusError: 0,
  prismSize: 32,
  reticle: false,
  animate: true,
};

export const CAMERA_LOOKS: CameraLookPreset[] = [
  {
    id: 'cinestill-800t',
    name: 'CineStill 800T',
    note: 'Tungsten red-orange halation',
    swatch:
      'radial-gradient(circle at 65% 36%, #ff5722 0%, #c81e1e 28%, #10253a 68%, #070b12 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 14,
      chromatic: 24,
      halation: 88,
      halationThreshold: 56,
      halationColor: '#ff3814',
      anamorphic: 24,
      ghostFlare: 18,
      flareTone: 'blue',
      fieldBlur: 18,
      vignette: 38,
      grain: 34,
      filmTone: 58,
      warmth: -18,
    },
  },
  {
    id: 'anamorphic-blue',
    name: 'Anamorphic Blue',
    note: 'Wide cobalt horizontal streaks',
    swatch:
      'linear-gradient(180deg, #07101f 0%, #102446 38%, #5cc8ff 50%, #102446 62%, #070c16 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 22,
      chromatic: 34,
      halation: 46,
      halationThreshold: 64,
      halationColor: '#38bdf8',
      anamorphic: 92,
      ghostFlare: 54,
      flareTone: 'blue',
      fieldBlur: 28,
      vignette: 44,
      grain: 22,
      filmTone: 52,
      warmth: -12,
    },
  },
  {
    id: 'leica-split-prism',
    name: 'Split-Prism SLR',
    note: 'Manual rangefinder focus ring',
    swatch:
      'radial-gradient(circle at 50% 50%, transparent 24%, rgba(255,255,255,0.68) 26%, transparent 29%, #1f222a 60%, #0b0c10 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 10,
      chromatic: 16,
      halation: 28,
      halationThreshold: 72,
      halationColor: '#ff9e64',
      anamorphic: 12,
      ghostFlare: 10,
      flareTone: 'silver',
      fieldBlur: 16,
      vignette: 46,
      grain: 26,
      filmTone: 48,
      warmth: 4,
      splitPrism: true,
      focusError: 34,
      prismSize: 34,
      reticle: true,
    },
  },
  {
    id: 'amber-flare-70',
    name: 'Amber 70mm',
    note: 'Golden streak & warm roll-off',
    swatch:
      'linear-gradient(180deg, #1b1109 0%, #5a2f0e 38%, #fbbf24 50%, #5a2f0e 62%, #130b06 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 16,
      chromatic: 20,
      halation: 72,
      halationThreshold: 60,
      halationColor: '#ff922b',
      anamorphic: 84,
      ghostFlare: 48,
      flareTone: 'amber',
      fieldBlur: 24,
      vignette: 34,
      grain: 24,
      filmTone: 60,
      warmth: 26,
    },
  },
  {
    id: 'petzval-swirl',
    name: 'Petzval Brass',
    note: 'Sharp center, dreamy edge bokeh',
    swatch:
      'radial-gradient(circle at 50% 50%, #f5e6cf 0%, #8c6a4a 36%, #241913 70%, #0c0907 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 26,
      chromatic: 32,
      halation: 54,
      halationThreshold: 64,
      halationColor: '#ffaa5c',
      anamorphic: 10,
      ghostFlare: 16,
      flareTone: 'amber',
      fieldBlur: 82,
      vignette: 64,
      grain: 28,
      filmTone: 62,
      warmth: 18,
    },
  },
  {
    id: 'barrel-wide-16',
    name: 'Wide Barrel 16mm',
    note: 'Curved element & edge RGB',
    swatch:
      'radial-gradient(ellipse at 50% 50%, #2a3446 0%, #151c29 58%, #38bdf8 86%, #ef4444 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 68,
      chromatic: 68,
      halation: 30,
      halationThreshold: 72,
      halationColor: '#f97316',
      anamorphic: 18,
      ghostFlare: 26,
      flareTone: 'silver',
      fieldBlur: 26,
      vignette: 52,
      grain: 18,
      filmTone: 38,
      warmth: -4,
      reticle: true,
    },
  },
  {
    id: 'pincushion-tele',
    name: 'Tele Pincushion',
    note: 'Compressed 135mm optical pull',
    swatch:
      'linear-gradient(135deg, #10141c 0%, #2a3342 46%, #e2e8f0 50%, #2a3342 54%, #0c0f15 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: -46,
      chromatic: 22,
      halation: 26,
      halationThreshold: 74,
      halationColor: '#f1f5f9',
      anamorphic: 14,
      ghostFlare: 14,
      flareTone: 'silver',
      fieldBlur: 12,
      vignette: 32,
      grain: 14,
      filmTone: 42,
      warmth: -6,
    },
  },
  {
    id: 'silver-trix-400',
    name: 'Tri-X Silver 400',
    note: 'Monochrome silver-halide grain',
    swatch:
      'radial-gradient(circle at 42% 38%, #f4f4f5 0%, #71717a 36%, #18181b 78%, #09090b 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 8,
      chromatic: 0,
      halation: 58,
      halationThreshold: 60,
      halationColor: '#e4e4e7',
      anamorphic: 16,
      ghostFlare: 10,
      flareTone: 'silver',
      fieldBlur: 22,
      vignette: 56,
      grain: 74,
      filmTone: 76,
      monochrome: 100,
      splitPrism: true,
      focusError: 0,
      prismSize: 30,
    },
  },
  {
    id: 'portra-400',
    name: 'Portra Daylight',
    note: 'Soft highlights & organic grain',
    swatch:
      'linear-gradient(135deg, #f3d5b5 0%, #d4a373 45%, #7f5539 85%, #2b1d14 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 6,
      chromatic: 12,
      halation: 40,
      halationThreshold: 70,
      halationColor: '#ffba75',
      anamorphic: 10,
      ghostFlare: 14,
      flareTone: 'amber',
      fieldBlur: 14,
      vignette: 26,
      grain: 28,
      filmTone: 68,
      warmth: 20,
    },
  },
  {
    id: 'super8-leak',
    name: 'Super 8 Leak',
    note: 'Gate weave & warm emulsion leak',
    swatch:
      'linear-gradient(110deg, #ff5400 0%, #ffb703 24%, #4f200d 62%, #140d0a 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 24,
      chromatic: 42,
      halation: 70,
      halationThreshold: 58,
      halationColor: '#ff6a1a',
      anamorphic: 22,
      ghostFlare: 20,
      flareTone: 'amber',
      fieldBlur: 34,
      vignette: 60,
      grain: 68,
      gateWeave: 58,
      filmTone: 66,
      warmth: 28,
      lightLeak: 72,
    },
  },
  {
    id: 'arch-prism-clean',
    name: 'Showcase Prime',
    note: 'Crisp glass polish for products',
    swatch:
      'linear-gradient(135deg, #0d121a 0%, #243041 44%, #f8fafc 50%, #243041 56%, #0b0e14 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 4,
      chromatic: 10,
      halation: 36,
      halationThreshold: 76,
      halationColor: '#ffe0b5',
      anamorphic: 44,
      ghostFlare: 24,
      flareTone: 'silver',
      fieldBlur: 8,
      vignette: 24,
      grain: 12,
      filmTone: 36,
      warmth: 2,
    },
  },
  {
    id: 'night-prism-ghost',
    name: 'Night Prism Ghost',
    note: 'Iris ghost chain & magenta flare',
    swatch:
      'linear-gradient(135deg, #0c0618 0%, #3b1d5e 42%, #e879f9 52%, #38bdf8 66%, #090612 100%)',
    params: {
      ...BASE_CAMERA_PARAMS,
      distortion: 20,
      chromatic: 48,
      halation: 64,
      halationThreshold: 58,
      halationColor: '#f43f5e',
      anamorphic: 72,
      ghostFlare: 88,
      flareTone: 'magenta',
      fieldBlur: 30,
      vignette: 48,
      grain: 32,
      filmTone: 54,
      warmth: -14,
    },
  },
];
