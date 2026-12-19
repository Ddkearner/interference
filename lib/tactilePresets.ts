export type TactileControlType = 'rack' | 'dial' | 'slider' | 'keys' | 'switch';

export type TactileFinish =
  | 'aluminum'
  | 'titanium'
  | 'brass'
  | 'ceramic'
  | 'obsidian'
  | 'anodized';

export type TactileSurface = 'light' | 'dark';

export interface TactileParams {
  control: TactileControlType;
  finish: TactileFinish;
  surface: TactileSurface;
  /** Primary indicator / LED accent color */
  accentColor: string;
  /** Rotary detent count (0 = smooth fluid, 6 - 36 stepped snaps) */
  detents: number;
  /** Dial or slider initial value (0 - 100) */
  initialValue: number;
  /** Slider optical lens magnification (1.15 - 2.0) */
  lensZoom: number;
  /** Key travel depth in px (3 - 9) */
  keyTravel: number;
  /** Spring stiffness / crispness (20 - 100) */
  stiffness: number;
  /** Machined brushed texture & edge chamfer depth (0 - 100) */
  machining: number;
  /** Recessed contact shadow depth (15 - 100) */
  elevation: number;
  /** Enable subtle Web Audio physical ticks & clicks */
  sound: boolean;
  /** Show precision millimeter / degree engravings */
  showScale: boolean;
}

export interface TactileLookPreset {
  id: string;
  name: string;
  note: string;
  swatch: string;
  params: TactileParams;
}

const BASE_TACTILE_PARAMS: TactileParams = {
  control: 'rack',
  finish: 'aluminum',
  surface: 'light',
  accentColor: '#ea580c',
  detents: 16,
  initialValue: 62,
  lensZoom: 1.55,
  keyTravel: 6,
  stiffness: 78,
  machining: 82,
  elevation: 72,
  sound: true,
  showScale: true,
};

export interface FinishPalette {
  label: string;
  plateBg: string;
  plateBorder: string;
  bezelBg: string;
  metalRing: string;
  capTop: string;
  capEdge: string;
  ink: string;
  muted: string;
  wellBg: string;
  switchTrackOff: string;
  switchTrackOn: string;
  switchThumb: string;
  keyTop: string;
  keySkirt: string;
}

export const FINISH_PALETTES: Record<TactileFinish, FinishPalette> = {
  aluminum: {
    label: 'Aluminum',
    plateBg: 'linear-gradient(155deg, #f2f2ee 0%, #e4e4df 55%, #d9d9d3 100%)',
    plateBorder: 'rgba(17, 17, 20, 0.14)',
    bezelBg: 'linear-gradient(180deg, #cbcBC5 0%, #e6e6e1 100%)',
    metalRing:
      'conic-gradient(from 15deg, #d7d7d2, #ffffff, #b9b9b3, #ecece7, #9c9c96, #f5f5f2, #c4c4be, #ffffff, #d7d7d2)',
    capTop:
      'radial-gradient(circle at 34% 28%, #fcfcfa 0%, #e6e6e1 52%, #cbcbc5 100%)',
    capEdge: '#9e9e98',
    ink: '#18181b',
    muted: '#5c5c64',
    wellBg: 'linear-gradient(180deg, #c7c7c1 0%, #dcdcd6 100%)',
    switchTrackOff: 'linear-gradient(180deg, #b8b8b2 0%, #d4d4ce 100%)',
    switchTrackOn: 'linear-gradient(180deg, #27272a 0%, #3f3f46 100%)',
    switchThumb: 'linear-gradient(160deg, #ffffff 0%, #e7e7e2 62%, #c9c9c3 100%)',
    keyTop: 'linear-gradient(170deg, #fcfcfa 0%, #ecece7 68%, #dbdbd5 100%)',
    keySkirt: '#9d9d96',
  },
  titanium: {
    label: 'Titanium',
    plateBg: 'linear-gradient(155deg, #2b2e35 0%, #202329 55%, #17191e 100%)',
    plateBorder: 'rgba(255, 255, 255, 0.12)',
    bezelBg: 'linear-gradient(180deg, #13151a 0%, #292d34 100%)',
    metalRing:
      'conic-gradient(from 25deg, #4b5059, #9ba1ab, #32363e, #797f8a, #24272e, #b0b6c0, #3e424b, #9ba1ab, #4b5059)',
    capTop:
      'radial-gradient(circle at 32% 28%, #777d87 0%, #444952 48%, #262a31 100%)',
    capEdge: '#14161a',
    ink: '#f4f4f6',
    muted: '#949aa6',
    wellBg: 'linear-gradient(180deg, #0d0f13 0%, #1c1f26 100%)',
    switchTrackOff: 'linear-gradient(180deg, #0e1015 0%, #1d2027 100%)',
    switchTrackOn: 'linear-gradient(180deg, #1c222d 0%, #313949 100%)',
    switchThumb: 'linear-gradient(160deg, #b8bec8 0%, #6f7580 58%, #3c4048 100%)',
    keyTop: 'linear-gradient(170deg, #4f545e 0%, #353941 66%, #262930 100%)',
    keySkirt: '#121419',
  },
  brass: {
    label: 'Brass',
    plateBg: 'linear-gradient(155deg, #1c1915 0%, #14120f 60%, #0f0d0b 100%)',
    plateBorder: 'rgba(227, 190, 114, 0.2)',
    bezelBg: 'linear-gradient(180deg, #0b0907 0%, #262016 100%)',
    metalRing:
      'conic-gradient(from 10deg, #8c6a2f, #f2d28a, #5f4518, #d8b263, #3d2c0e, #f7df9c, #745520, #e8c776, #8c6a2f)',
    capTop:
      'radial-gradient(circle at 34% 26%, #f0cf84 0%, #b58c3e 45%, #5c4317 100%)',
    capEdge: '#2e210b',
    ink: '#f6ecd7',
    muted: '#b39d75',
    wellBg: 'linear-gradient(180deg, #090806 0%, #1c1710 100%)',
    switchTrackOff: 'linear-gradient(180deg, #0a0806 0%, #1f1911 100%)',
    switchTrackOn: 'linear-gradient(180deg, #523b15 0%, #8f6928 100%)',
    switchThumb: 'linear-gradient(160deg, #f8e2a3 0%, #c89f4e 58%, #73531d 100%)',
    keyTop: 'linear-gradient(170deg, #2d271e 0%, #1f1a13 68%, #15120d 100%)',
    keySkirt: '#080705',
  },
  ceramic: {
    label: 'Ceramic',
    plateBg: 'linear-gradient(160deg, #fafaf7 0%, #f1f0eb 60%, #e7e6df 100%)',
    plateBorder: 'rgba(20, 20, 24, 0.08)',
    bezelBg: 'linear-gradient(180deg, #dad9d2 0%, #efeee9 100%)',
    metalRing:
      'conic-gradient(from 0deg, #efeee9, #ffffff, #dcdbd4, #fafaf7, #d0cfc8, #ffffff, #efeee9)',
    capTop:
      'radial-gradient(circle at 30% 24%, #ffffff 0%, #f4f3ee 58%, #deddd6 100%)',
    capEdge: '#b8b7af',
    ink: '#1f1f24',
    muted: '#6c6c75',
    wellBg: 'linear-gradient(180deg, #cfcec6 0%, #e7e6df 100%)',
    switchTrackOff: 'linear-gradient(180deg, #d1d0c8 0%, #e8e7e0 100%)',
    switchTrackOn: 'linear-gradient(180deg, #1b1b20 0%, #31313a 100%)',
    switchThumb: 'linear-gradient(160deg, #ffffff 0%, #f5f4ef 60%, #deddd6 100%)',
    keyTop: 'linear-gradient(170deg, #ffffff 0%, #f3f2ed 68%, #e2e1da 100%)',
    keySkirt: '#aeada5',
  },
  obsidian: {
    label: 'Obsidian',
    plateBg: 'linear-gradient(155deg, #16161b 0%, #101014 60%, #0a0a0d 100%)',
    plateBorder: 'rgba(255, 255, 255, 0.09)',
    bezelBg: 'linear-gradient(180deg, #060608 0%, #1e1e24 100%)',
    metalRing:
      'conic-gradient(from 40deg, #27272e, #666673, #17171c, #4b4b56, #0d0d11, #777785, #1f1f26, #595965, #27272e)',
    capTop:
      'radial-gradient(circle at 32% 28%, #3c3c46 0%, #1d1d23 50%, #0e0e12 100%)',
    capEdge: '#060608',
    ink: '#f5f5f7',
    muted: '#868694',
    wellBg: 'linear-gradient(180deg, #050507 0%, #15151a 100%)',
    switchTrackOff: 'linear-gradient(180deg, #050507 0%, #141419 100%)',
    switchTrackOn: 'linear-gradient(180deg, #1f1f27 0%, #343440 100%)',
    switchThumb: 'linear-gradient(160deg, #52525e 0%, #24242c 60%, #111116 100%)',
    keyTop: 'linear-gradient(170deg, #2c2c34 0%, #1b1b21 68%, #121216 100%)',
    keySkirt: '#050507',
  },
  anodized: {
    label: 'Anodized',
    plateBg: 'linear-gradient(155deg, #232a36 0%, #181d27 60%, #10141c 100%)',
    plateBorder: 'rgba(148, 179, 224, 0.16)',
    bezelBg: 'linear-gradient(180deg, #0b0e14 0%, #202736 100%)',
    metalRing:
      'conic-gradient(from 18deg, #3c4d66, #9ab4d9, #253042, #728db5, #18202c, #adc5e8, #324056, #8fa9cf, #3c4d66)',
    capTop:
      'radial-gradient(circle at 33% 27%, #617799 0%, #324056 48%, #19212e 100%)',
    capEdge: '#0c1017',
    ink: '#eef3fa',
    muted: '#8da0bd',
    wellBg: 'linear-gradient(180deg, #090c12 0%, #171d29 100%)',
    switchTrackOff: 'linear-gradient(180deg, #0a0d13 0%, #181f2b 100%)',
    switchTrackOn: 'linear-gradient(180deg, #1b3252 0%, #2c5182 100%)',
    switchThumb: 'linear-gradient(160deg, #b9cceb 0%, #647c9e 58%, #2c3a4f 100%)',
    keyTop: 'linear-gradient(170deg, #394559 0%, #252e3d 66%, #181e29 100%)',
    keySkirt: '#090c12',
  },
};

export const TACTILE_LOOKS: TactileLookPreset[] = [
  {
    id: 'master-rack',
    name: 'Braun Console',
    note: 'Full milled-metal hardware deck',
    swatch:
      'linear-gradient(135deg, #f1f1ec 0%, #d4d4ce 58%, #ea580c 60%, #ea580c 72%, #d4d4ce 74%, #e8e8e2 100%)',
    params: { ...BASE_TACTILE_PARAMS },
  },
  {
    id: 'field-titanium',
    name: 'Field Titanium',
    note: 'Knurled rotary dial with detents',
    swatch:
      'conic-gradient(from 30deg, #3c4048, #b2b8c2, #25282f, #8e949f, #1f2228, #c2c8d2, #3c4048)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'dial',
      finish: 'titanium',
      surface: 'dark',
      accentColor: '#38bdf8',
      detents: 24,
      initialValue: 68,
    },
  },
  {
    id: 'leica-brass',
    name: 'Leica Brass',
    note: 'Warm machined brass rotary ring',
    swatch:
      'conic-gradient(from 20deg, #694d1b, #f3d48c, #3d2c0e, #d4ac58, #2a1d09, #fae2a3, #694d1b)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'dial',
      finish: 'brass',
      surface: 'dark',
      accentColor: '#f59e0b',
      detents: 18,
      initialValue: 54,
    },
  },
  {
    id: 'glass-ruler',
    name: 'Sapphire Slider',
    note: 'Magnifying glass lens over ticks',
    swatch:
      'linear-gradient(90deg, #e7e7e2 0%, #c8c8c2 38%, #ffffff 48%, #38bdf8 52%, #c8c8c2 62%, #e7e7e2 100%)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'slider',
      finish: 'aluminum',
      surface: 'light',
      accentColor: '#0284c7',
      lensZoom: 1.65,
      initialValue: 58,
    },
  },
  {
    id: 'amber-fader',
    name: 'Amber Glass Fader',
    note: 'Smoked optical slider on obsidian',
    swatch:
      'linear-gradient(90deg, #101014 0%, #26262e 36%, #fb923c 50%, #26262e 64%, #0c0c10 100%)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'slider',
      finish: 'obsidian',
      surface: 'dark',
      accentColor: '#f97316',
      lensZoom: 1.75,
      initialValue: 72,
    },
  },
  {
    id: 'ceramic-pbt',
    name: 'PBT Keycaps',
    note: 'Sculpted spring mechanical keys',
    swatch:
      'linear-gradient(160deg, #ffffff 0%, #ecebe6 52%, #b6b5ad 54%, #deddd6 100%)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'keys',
      finish: 'ceramic',
      surface: 'light',
      accentColor: '#ea580c',
      keyTravel: 7,
    },
  },
  {
    id: 'crimson-deck',
    name: 'Crimson Macro Pad',
    note: 'Weighted dark anodized key bank',
    swatch:
      'linear-gradient(160deg, #27272f 0%, #141419 52%, #ef4444 54%, #b91c1c 100%)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'keys',
      finish: 'obsidian',
      surface: 'dark',
      accentColor: '#ef4444',
      keyTravel: 8,
    },
  },
  {
    id: 'porcelain-pill',
    name: 'Porcelain Pill',
    note: 'Heavy glazed ceramic switch',
    swatch:
      'linear-gradient(90deg, #d7d6cf 0%, #f5f4ef 45%, #ffffff 55%, #1c1c22 100%)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'switch',
      finish: 'ceramic',
      surface: 'light',
      accentColor: '#16a34a',
      initialValue: 100,
    },
  },
  {
    id: 'obsidian-rocker',
    name: 'Obsidian Rocker',
    note: 'Machined matte-black toggle',
    swatch:
      'linear-gradient(90deg, #0b0b0f 0%, #2a2a33 48%, #f5f5f7 52%, #111116 100%)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'switch',
      finish: 'obsidian',
      surface: 'dark',
      accentColor: '#22d3ee',
      initialValue: 0,
    },
  },
  {
    id: 'anodized-rack',
    name: 'Cobalt Rack',
    note: 'Blue anodized full deck',
    swatch:
      'linear-gradient(135deg, #2a3447 0%, #141923 58%, #60a5fa 60%, #1c283d 100%)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'rack',
      finish: 'anodized',
      surface: 'dark',
      accentColor: '#60a5fa',
      detents: 12,
      initialValue: 64,
    },
  },
  {
    id: 'brass-rack',
    name: 'Atelier Brass',
    note: 'Full brass instrument console',
    swatch:
      'linear-gradient(135deg, #1b1712 0%, #4d3816 48%, #e8c474 52%, #191510 100%)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'rack',
      finish: 'brass',
      surface: 'dark',
      accentColor: '#f59e0b',
      detents: 20,
      initialValue: 48,
    },
  },
  {
    id: 'ceramic-rack',
    name: 'Porcelain Studio',
    note: 'Minimal white ceramic hardware',
    swatch:
      'linear-gradient(135deg, #ffffff 0%, #f1f0eb 60%, #10b981 62%, #deddd6 100%)',
    params: {
      ...BASE_TACTILE_PARAMS,
      control: 'rack',
      finish: 'ceramic',
      surface: 'light',
      accentColor: '#10b981',
      detents: 16,
      initialValue: 74,
    },
  },
];
