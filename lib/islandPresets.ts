export type IslandStateId = 'idle' | 'upload' | 'timer' | 'success' | 'error' | 'call';
export type IslandSurface = 'solid' | 'glass' | 'light' | 'titanium';
export type IslandBackdrop = 'bench' | 'mobile' | 'navbar' | 'photo';
export type IslandSizeScale = 'compact' | 'standard' | 'roomy';

export interface IslandParams {
  surface: IslandSurface;
  size: IslandSizeScale;
  /** Spring stiffness (160 - 520) */
  stiffness: number;
  /** Spring damping (16 - 44) */
  damping: number;
  /** Spring mass (0.6 - 1.6) */
  mass: number;
  /** Enable real SVG gooey liquid bridge during split states (upload/timer) */
  gooSplit: boolean;
  /** Gap between main pill and detached satellite bubble (px) */
  splitGap: number;
  /** Primary background tint hex for custom solid/glass base */
  pillColor: string;
  /** Primary text/icon color */
  inkColor: string;
  /** Active indicator / progress accent hex */
  accentColor: string;
  /** Crisp border specular highlight opacity (0 - 100) */
  rimStrength: number;
  /** Drop shadow intensity (0 - 100) */
  shadowStrength: number;
  /** Motion blur-to-sharp content crossfade (0 - 10) */
  contentBlur: number;
  /** Custom labels users can tweak live */
  idleLabel: string;
  uploadLabel: string;
  successLabel: string;
  errorLabel: string;
  callLabel: string;
}

export interface IslandLookPreset {
  id: string;
  name: string;
  note: string;
  swatch: string;
  params: IslandParams;
}

export const ISLAND_STATE_META: Array<{
  id: IslandStateId;
  label: string;
  short: string;
}> = [
  { id: 'idle', label: 'Idle', short: 'Idle' },
  { id: 'upload', label: 'Upload', short: 'Upload' },
  { id: 'timer', label: 'Live Timer', short: 'Timer' },
  { id: 'success', label: 'Success', short: 'Done' },
  { id: 'error', label: 'Error', short: 'Error' },
  { id: 'call', label: 'Expanded', short: 'Live' },
];

export const BASE_ISLAND_PARAMS: IslandParams = {
  surface: 'solid',
  size: 'standard',
  stiffness: 360,
  damping: 26,
  mass: 0.9,
  gooSplit: true,
  splitGap: 10,
  pillColor: '#07070a',
  inkColor: '#f5f5f7',
  accentColor: '#38bdf8',
  rimStrength: 18,
  shadowStrength: 68,
  contentBlur: 5,
  idleLabel: 'Synced',
  uploadLabel: 'report-q4.pdf',
  successLabel: 'Saved to cloud',
  errorLabel: 'Upload failed',
  callLabel: 'Design Review',
};

export const ISLAND_LOOKS: IslandLookPreset[] = [
  {
    id: 'apple-obsidian',
    name: 'Obsidian Island',
    note: 'True-black spring capsule',
    swatch:
      'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.22), transparent 55%), #07070a',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'solid',
      pillColor: '#060608',
      inkColor: '#f5f5f7',
      accentColor: '#38bdf8',
      stiffness: 360,
      damping: 26,
      mass: 0.9,
      gooSplit: true,
      splitGap: 10,
      rimStrength: 16,
      shadowStrength: 74,
    },
  },
  {
    id: 'ceramic-light',
    name: 'Porcelain Light',
    note: 'Crisp white light-mode pill',
    swatch:
      'linear-gradient(160deg, #ffffff 0%, #f1f0eb 68%, #deddd6 100%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'light',
      pillColor: '#fbfbf9',
      inkColor: '#141418',
      accentColor: '#0284c7',
      stiffness: 380,
      damping: 30,
      mass: 0.85,
      gooSplit: true,
      splitGap: 10,
      rimStrength: 90,
      shadowStrength: 42,
    },
  },
  {
    id: 'frosted-glass',
    name: 'Smoked Glass',
    note: 'Translucent lens over photo',
    swatch:
      'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(20,24,32,0.72) 55%, rgba(10,12,18,0.88) 100%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'glass',
      pillColor: '#11141c',
      inkColor: '#ffffff',
      accentColor: '#38bdf8',
      stiffness: 330,
      damping: 28,
      mass: 0.95,
      gooSplit: false,
      rimStrength: 34,
      shadowStrength: 62,
    },
  },
  {
    id: 'liquid-split',
    name: 'Mercury Split',
    note: 'Elastic gooey satellite bubble',
    swatch:
      'linear-gradient(90deg, #09090d 0%, #09090d 56%, #2a2a36 62%, #09090d 68%, #09090d 100%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'solid',
      pillColor: '#050507',
      inkColor: '#f5f5f7',
      accentColor: '#22d3ee',
      stiffness: 290,
      damping: 20,
      mass: 1.0,
      gooSplit: true,
      splitGap: 14,
      rimStrength: 10,
      shadowStrength: 78,
    },
  },
  {
    id: 'linear-minimal',
    name: 'Linear Crisp',
    note: 'Tight zero-overshoot SaaS pill',
    swatch:
      'linear-gradient(180deg, #1b1c24 0%, #101116 100%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'solid',
      size: 'compact',
      pillColor: '#121319',
      inkColor: '#ededf2',
      accentColor: '#818cf8',
      stiffness: 480,
      damping: 40,
      mass: 0.72,
      gooSplit: false,
      rimStrength: 22,
      shadowStrength: 58,
      contentBlur: 2,
    },
  },
  {
    id: 'stripe-alabaster',
    name: 'Alabaster Crisp',
    note: 'Clean slate-and-indigo pill',
    swatch:
      'linear-gradient(135deg, #ffffff 0%, #eef2ff 52%, #6366f1 100%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'light',
      size: 'compact',
      pillColor: '#ffffff',
      inkColor: '#0f172a',
      accentColor: '#4f46e5',
      stiffness: 440,
      damping: 36,
      mass: 0.8,
      gooSplit: false,
      rimStrength: 75,
      shadowStrength: 34,
      contentBlur: 3,
    },
  },
  {
    id: 'machined-titanium',
    name: 'Brushed Titanium',
    note: 'Machined bezel & amber dot',
    swatch:
      'linear-gradient(155deg, #4b5059 0%, #23262d 58%, #f59e0b 100%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'titanium',
      pillColor: '#252830',
      inkColor: '#f4f4f6',
      accentColor: '#f59e0b',
      stiffness: 350,
      damping: 29,
      mass: 1.0,
      gooSplit: false,
      rimStrength: 32,
      shadowStrength: 72,
    },
  },
  {
    id: 'ember-live',
    name: 'Live Amber',
    note: 'Recording & priority alerts',
    swatch:
      'radial-gradient(circle at 22% 50%, #fb923c 0%, #7c2d12 34%, #100b09 80%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'solid',
      pillColor: '#0e0b0a',
      inkColor: '#fff7ed',
      accentColor: '#f97316',
      stiffness: 340,
      damping: 25,
      mass: 0.92,
      gooSplit: true,
      splitGap: 10,
      rimStrength: 20,
      shadowStrength: 70,
    },
  },
  {
    id: 'forest-sync',
    name: 'Deep Emerald',
    note: 'Calm sync & confirmation',
    swatch:
      'radial-gradient(circle at 28% 50%, #34d399 0%, #064e3b 42%, #07120e 85%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'solid',
      pillColor: '#07110d',
      inkColor: '#ecfdf5',
      accentColor: '#10b981',
      stiffness: 320,
      damping: 27,
      mass: 0.95,
      gooSplit: true,
      splitGap: 10,
      rimStrength: 20,
      shadowStrength: 68,
    },
  },
  {
    id: 'cushion-bounce',
    name: 'Cushion Spring',
    note: 'Playful bouncy overshoot',
    swatch:
      'linear-gradient(135deg, #1a1a22 0%, #0d0d12 65%, #f43f5e 100%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'solid',
      pillColor: '#0b0b0f',
      inkColor: '#ffffff',
      accentColor: '#f43f5e',
      stiffness: 240,
      damping: 17,
      mass: 0.95,
      gooSplit: true,
      splitGap: 12,
      rimStrength: 18,
      shadowStrength: 70,
    },
  },
  {
    id: 'nav-compact',
    name: 'Navbar Micro',
    note: 'Slim desktop top-bar pill',
    swatch:
      'linear-gradient(90deg, #111115 0%, #272730 50%, #38bdf8 52%, #111115 100%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'solid',
      size: 'compact',
      pillColor: '#0c0c10',
      inkColor: '#f5f5f7',
      accentColor: '#38bdf8',
      stiffness: 430,
      damping: 34,
      mass: 0.78,
      gooSplit: false,
      rimStrength: 24,
      shadowStrength: 55,
      contentBlur: 3,
    },
  },
  {
    id: 'airy-expanded',
    name: 'Airy Activity',
    note: 'Spacious mobile status card',
    swatch:
      'linear-gradient(160deg, #1e293b 0%, #0b0f18 70%, #38bdf8 100%)',
    params: {
      ...BASE_ISLAND_PARAMS,
      surface: 'glass',
      size: 'roomy',
      pillColor: '#0f141f',
      inkColor: '#f8fafc',
      accentColor: '#38bdf8',
      stiffness: 300,
      damping: 26,
      mass: 1.05,
      gooSplit: true,
      splitGap: 12,
      rimStrength: 30,
      shadowStrength: 72,
    },
  },
];
