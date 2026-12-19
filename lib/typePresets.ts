export type TypeEffectMode =
  | 'glass-bands'
  | 'wave-ripple'
  | 'halftone-mask'
  | 'ink-stroke'
  | 'slit-echo'
  | 'prism-split'
  | 'magnify-lens'
  | 'bayer-dither'
  | 'heat-shimmer'
  | 'louver-slice';

export type TypeCategory = 'All' | 'Glass' | 'Wave' | 'Halftone' | 'Ink & Draw' | 'Prism & Kinetic';
export type TypeFontStyle = 'sans' | 'serif' | 'mono';

export const TYPE_MODE_INDEX: Record<TypeEffectMode, number> = {
  'glass-bands': 0,
  'wave-ripple': 1,
  'halftone-mask': 2,
  'ink-stroke': 3,
  'slit-echo': 4,
  'prism-split': 5,
  'magnify-lens': 6,
  'bayer-dither': 7,
  'heat-shimmer': 8,
  'louver-slice': 9,
};

export const TYPE_CATEGORIES: TypeCategory[] = [
  'All',
  'Glass',
  'Wave',
  'Halftone',
  'Ink & Draw',
  'Prism & Kinetic',
];

export interface TypeParams {
  text: string;
  subtext: string;
  mode: TypeEffectMode;
  font: TypeFontStyle;
  weight: number;
  tracking: number;
  uppercase: boolean;
  bgColor: string;
  fgColor: string;
  accentColor: string;
  /** Distortion / refraction strength (0 - 100) */
  intensity: number;
  /** Band / dot / wave frequency (4 - 48) */
  density: number;
  /** Chromatic RGB split amount (0 - 100) */
  chromatic: number;
  /** Motion speed (0 - 2.5) */
  speed: number;
  /** Direction angle in degrees (0 - 360) */
  angle: number;
  /** Stroke thickness for ink-drawn mode (1 - 8) */
  strokeWidth: number;
  /** Reveal animation progress (0 - 1) */
  autoAnimate: boolean;
}

export interface TypeLookPreset {
  id: string;
  name: string;
  category: Exclude<TypeCategory, 'All'>;
  swatch: string;
  params: TypeParams;
}

const BASE: TypeParams = {
  text: 'Interference',
  subtext: 'OPTICAL TYPOGRAPHY',
  mode: 'glass-bands',
  font: 'sans',
  weight: 800,
  tracking: -3,
  uppercase: false,
  bgColor: '#09090d',
  fgColor: '#f5f5f7',
  accentColor: '#38bdf8',
  intensity: 64,
  density: 16,
  chromatic: 34,
  speed: 1.0,
  angle: 0,
  strokeWidth: 2.5,
  autoAnimate: true,
};

type Seed = [
  name: string,
  mode: TypeEffectMode,
  bg: string,
  fg: string,
  accent: string,
  intensity: number,
  density: number,
  chromatic: number,
  font?: TypeFontStyle,
  angle?: number,
  speed?: number,
  weight?: number,
  uppercase?: boolean,
];

function buildGroup(
  category: Exclude<TypeCategory, 'All'>,
  prefix: string,
  seeds: Seed[]
): TypeLookPreset[] {
  return seeds.map(([name, mode, bgColor, fgColor, accentColor, intensity, density, chromatic, font = 'sans', angle = 0, speed = 1.0, weight = 800, uppercase = false], i) => {
    const id = `${prefix}-${i + 1}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const swatch =
      mode === 'glass-bands' || mode === 'louver-slice'
        ? `repeating-linear-gradient(${angle}deg, ${bgColor} 0px, ${bgColor} 7px, ${accentColor}88 8px, ${fgColor}cc 10px, ${bgColor} 11px)`
        : mode === 'halftone-mask' || mode === 'bayer-dither'
          ? `radial-gradient(circle, ${fgColor} 1.6px, transparent 1.7px) 0 0 / 8px 8px, ${bgColor}`
          : mode === 'ink-stroke'
            ? `linear-gradient(125deg, ${bgColor} 0%, ${bgColor} 45%, ${accentColor} 50%, ${fgColor} 52%, ${bgColor} 56%)`
            : `linear-gradient(${115 + angle}deg, ${bgColor} 0%, ${accentColor}99 48%, ${fgColor}cc 56%, ${bgColor} 100%)`;

    return {
      id,
      name,
      category,
      swatch,
      params: {
        ...BASE,
        mode,
        bgColor,
        fgColor,
        accentColor,
        intensity,
        density,
        chromatic,
        font,
        angle,
        speed,
        weight,
        uppercase,
      },
    };
  });
}

// 54 curated optical typography looks (11 Glass + 11 Wave + 11 Halftone + 11 Ink & Draw + 10 Prism & Kinetic)
export const TYPE_LOOKS: TypeLookPreset[] = [
  ...buildGroup('Glass', 'glass', [
    ['Refraction Bars', 'glass-bands', '#09090d', '#f5f5f7', '#38bdf8', 72, 12, 42, 'sans', 0, 0.9, 800, false],
    ['Fluted Reed', 'glass-bands', '#f4f3ee', '#121216', '#0ea5e9', 64, 28, 18, 'serif', 0, 0.7, 700, false],
    ['Sapphire Slice', 'glass-bands', '#06101e', '#e2f1ff', '#38bdf8', 82, 9, 55, 'sans', 90, 0.85, 800, true],
    ['Amber Bar Lens', 'glass-bands', '#120d08', '#fef3c7', '#f59e0b', 68, 14, 30, 'serif', 0, 0.75, 700, false],
    ['Diagonal Loupe', 'glass-bands', '#0c0c12', '#ffffff', '#c084fc', 74, 10, 48, 'sans', 32, 1.0, 900, true],
    ['Editorial Frost', 'glass-bands', '#eceae4', '#16161b', '#e04826', 54, 16, 12, 'serif', 90, 0.65, 600, false],
    ['Micro-Flute', 'glass-bands', '#0d0f14', '#f8fafc', '#94a3b8', 58, 38, 16, 'sans', 90, 0.6, 800, false],
    ['Emerald Reed', 'glass-bands', '#051510', '#ecfdf5', '#10b981', 76, 18, 32, 'sans', 15, 0.8, 800, false],
    ['Crimson Glass', 'glass-bands', '#14080a', '#fff1f2', '#f43f5e', 78, 11, 52, 'serif', 0, 0.9, 700, false],
    ['Architectural', 'glass-bands', '#f8fafc', '#0f172a', '#64748b', 62, 22, 10, 'mono', 0, 0.55, 700, true],
    ['Liquid Curtain', 'glass-bands', '#090710', '#faf5ff', '#a855f7', 86, 7, 60, 'sans', 0, 1.15, 800, false],
  ]),
  ...buildGroup('Wave', 'wave', [
    ['Sine Ribbon', 'wave-ripple', '#09090d', '#f5f5f7', '#38bdf8', 68, 10, 26, 'sans', 0, 1.05, 800, false],
    ['Silk Current', 'wave-ripple', '#f4f1ea', '#18181b', '#d97706', 56, 7, 14, 'serif', 0, 0.85, 700, false],
    ['Variable Pull', 'wave-ripple', '#0a0d14', '#e0f2fe', '#0ea5e9', 82, 14, 34, 'sans', 90, 1.2, 900, true],
    ['Gravity Ripple', 'wave-ripple', '#0b0b10', '#ffffff', '#f43f5e', 74, 18, 38, 'sans', 0, 0.95, 800, false],
    ['Vertical Tide', 'wave-ripple', '#071418', '#ecfeff', '#22d3ee', 64, 12, 22, 'serif', 90, 0.9, 700, false],
    ['Acoustic Pulse', 'wave-ripple', '#110d14', '#fdf4ff', '#e879f9', 84, 24, 46, 'mono', 0, 1.3, 700, true],
    ['Ivory Wave', 'wave-ripple', '#fafaf7', '#1c1c21', '#3f3f46', 48, 8, 8, 'serif', 18, 0.7, 600, false],
    ['Mercury Warp', 'wave-ripple', '#111318', '#f1f5f9', '#94a3b8', 88, 16, 28, 'sans', 0, 1.1, 900, false],
    ['Sunset Swell', 'wave-ripple', '#1c0f0a', '#ffedd5', '#fb923c', 66, 9, 30, 'serif', 0, 0.8, 700, false],
    ['Forest Drift', 'wave-ripple', '#07140d', '#dcfce7', '#22c55e', 60, 11, 18, 'sans', 45, 0.9, 800, false],
    ['Flutter Echo', 'wave-ripple', '#09090d', '#ffffff', '#6366f1', 76, 28, 44, 'sans', 90, 1.35, 800, true],
  ]),
  ...buildGroup('Halftone', 'half', [
    ['Swiss Micro-Dot', 'halftone-mask', '#f5f4ef', '#111115', '#ea580c', 62, 30, 8, 'sans', 25, 0.85, 900, true],
    ['Newsprint Dot', 'halftone-mask', '#ece7da', '#181512', '#b91c1c', 74, 24, 14, 'serif', 45, 0.75, 800, false],
    ['Cobalt Screen', 'halftone-mask', '#07101f', '#e0f2fe', '#38bdf8', 70, 26, 22, 'sans', 30, 0.9, 900, true],
    ['Vermilion Print', 'halftone-mask', '#faf5ef', '#d9381e', '#18181b', 68, 22, 10, 'serif', 15, 0.8, 800, false],
    ['Radial Burst', 'halftone-mask', '#0b0b10', '#f8fafc', '#f59e0b', 80, 18, 28, 'sans', 90, 1.0, 900, true],
    ['Copperplate', 'halftone-mask', '#140f0c', '#fde68a', '#d97706', 64, 34, 12, 'serif', 45, 0.7, 700, false],
    ['Bayer 8×8 Mono', 'bayer-dither', '#09090d', '#f5f5f7', '#ffffff', 72, 24, 0, 'mono', 0, 0.9, 800, true],
    ['Bayer Acid', 'bayer-dither', '#080e0a', '#d9f99d', '#84cc16', 78, 18, 18, 'sans', 45, 1.0, 900, true],
    ['Bayer Cream', 'bayer-dither', '#f3efe6', '#18181b', '#0284c7', 66, 20, 12, 'serif', 15, 0.85, 700, false],
    ['Bayer Violet', 'bayer-dither', '#0f071c', '#f3e8ff', '#a855f7', 74, 16, 26, 'sans', 90, 1.05, 800, true],
    ['Ghost Raster', 'halftone-mask', '#101218', '#cbd5e1', '#64748b', 58, 42, 14, 'mono', 0, 0.7, 700, true],
  ]),
  ...buildGroup('Ink & Draw', 'ink', [
    ['Fountain Nib', 'ink-stroke', '#f6f3ec', '#121216', '#e04826', 64, 14, 6, 'serif', 0, 0.85, 700, false],
    ['Blueprint Trace', 'ink-stroke', '#0c2340', '#f0f9ff', '#38bdf8', 70, 16, 12, 'mono', 0, 0.9, 600, true],
    ['Gold Callig', 'ink-stroke', '#0d0b09', '#f7df9c', '#f59e0b', 74, 12, 10, 'serif', 18, 0.75, 700, false],
    ['Chalkboard', 'ink-stroke', '#17211d', '#f1f5f2', '#94a3b8', 68, 20, 4, 'sans', 0, 0.8, 700, false],
    ['Vermilion Seal', 'ink-stroke', '#f7f4ee', '#b91c1c', '#18181b', 72, 14, 6, 'serif', 0, 0.85, 800, true],
    ['Architectural', 'ink-stroke', '#fafaf8', '#1f2937', '#2563eb', 58, 18, 8, 'sans', 15, 0.7, 600, true],
    ['Sumi Brush', 'ink-stroke', '#ede9e0', '#0a0a0c', '#52525b', 82, 10, 0, 'serif', 10, 0.95, 800, false],
    ['Silver Etch', 'ink-stroke', '#0c0d11', '#e2e8f0', '#94a3b8', 66, 22, 10, 'sans', 0, 0.8, 700, false],
    ['Amber Draft', 'ink-stroke', '#17110b', '#fed7aa', '#fb923c', 70, 16, 14, 'mono', 0, 0.85, 600, true],
    ['Rose Quartz', 'ink-stroke', '#160b10', '#ffe4e6', '#fb7185', 68, 14, 12, 'serif', 12, 0.8, 700, false],
    ['Hairline White', 'ink-stroke', '#09090d', '#ffffff', '#38bdf8', 56, 12, 8, 'sans', 0, 0.75, 500, false],
  ]),
  ...buildGroup('Prism & Kinetic', 'prism', [
    ['Spectral Split', 'prism-split', '#09090d', '#ffffff', '#38bdf8', 76, 14, 88, 'sans', 0, 1.0, 900, true],
    ['Slit-Scan Drift', 'slit-echo', '#0c0d12', '#f8fafc', '#f97316', 78, 16, 46, 'sans', 0, 1.1, 800, false],
    ['Shutter Louvers', 'louver-slice', '#0a0a0f', '#f5f5f7', '#38bdf8', 72, 12, 24, 'sans', 0, 0.9, 800, true],
    ['Vertical Louver', 'louver-slice', '#f4f2ec', '#141418', '#e04826', 68, 16, 14, 'serif', 90, 0.85, 700, false],
    ['Glass Magnifier', 'magnify-lens', '#0a0c12', '#f8fafc', '#38bdf8', 76, 12, 48, 'sans', 0, 0.7, 800, false],
    ['Paper Magnifier', 'magnify-lens', '#f4f3ee', '#111115', '#0284c7', 70, 14, 32, 'serif', 0, 0.7, 700, false],
    ['Thermal Melt', 'heat-shimmer', '#110a08', '#ffedd5', '#f97316', 74, 16, 44, 'sans', 0, 1.15, 800, false],
    ['Arctic Shimmer', 'heat-shimmer', '#06111c', '#e0f2fe', '#38bdf8', 68, 18, 36, 'serif', 0, 1.0, 700, false],
    ['Kinetic Echo', 'slit-echo', '#100816', '#fdf4ff', '#e879f9', 82, 22, 62, 'mono', 90, 1.2, 800, true],
    ['VHS Prism', 'prism-split', '#08080c', '#f4f4f5', '#22d3ee', 84, 24, 96, 'mono', 12, 1.3, 800, true],
  ]),
];
