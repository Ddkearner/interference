export type GlassShape = 'pill' | 'nav' | 'circle' | 'squircle' | 'card' | 'bar';

export type GlassProfile =
  | 'bevel'
  | 'dome'
  | 'droplet'
  | 'fluted'
  | 'facet'
  | 'ripple'
  | 'concave'
  | 'microlens'
  | 'cylinder';

export type GlassSceneId =
  | 'ui-editorial'
  | 'ui-dark'
  | 'photo-arch'
  | 'photo-watch'
  | 'test-grid'
  | 'custom';

export interface GlassParams {
  shape: GlassShape;
  profile: GlassProfile;
  width: number; // px relative to 1280 stage
  height: number; // px relative to 720 stage
  cornerRadius: number; // px
  ior: number; // 1.05 - 2.1
  bezelWidth: number; // 8 - 120 px
  refraction: number; // 0 - 100
  zoom: number; // 0.5 - 2.2
  dispersion: number; // 0 - 100
  frost: number; // 0 - 24 (0 = crystal clear)
  specular: number; // 0 - 100
  rimGlow: number; // 0 - 100
  shadow: number; // 0 - 100
  tintColor: string;
  tintAmount: number; // 0 - 80
  dichroic: number; // 0 - 100
  ribCount: number; // 4 - 28 (for fluted / microlens)
  rippleMotion: number; // 0 - 100
  showLabel: boolean;
  labelText: string;
  autoGlide: boolean;
}

export interface GlassLookPreset {
  id: string;
  name: string;
  note: string;
  swatch: string;
  recommendedScene: GlassSceneId;
  params: GlassParams;
}

export interface GlassSceneMeta {
  id: GlassSceneId;
  label: string;
  description: string;
}

export const GLASS_SCENES: GlassSceneMeta[] = [
  {
    id: 'ui-editorial',
    label: 'Editorial UI',
    description: 'High-contrast daylight interface cards, serif headline, and fine grid lines.',
  },
  {
    id: 'photo-arch',
    label: 'Architecture',
    description: 'Sharp travertine shadow stripes and vermilion accent to test edge bending.',
  },
  {
    id: 'photo-watch',
    label: 'Chronograph',
    description: 'Titanium watch macro ideal for checking sharp convex magnification.',
  },
  {
    id: 'ui-dark',
    label: 'Dark Dashboard',
    description: 'Minimalist dark workspace with tabular figures, chart curve, and crisp type.',
  },
  {
    id: 'test-grid',
    label: 'Optical Grid',
    description: 'Precision hairline chart and type specimen for measuring lens accuracy.',
  },
];

export const GLASS_PROFILE_INDEX: Record<GlassProfile, number> = {
  bevel: 0,
  dome: 1,
  droplet: 2,
  fluted: 3,
  facet: 4,
  ripple: 5,
  concave: 6,
  microlens: 7,
  cylinder: 8,
};

export const GLASS_LOOKS: GlassLookPreset[] = [
  {
    id: 'clear-bevel',
    name: 'Clear Bevel Pill',
    note: 'Crystal edge bend · Zero blur',
    swatch: 'linear-gradient(135deg, #f8fafc, #cbd5e1 50%, #e2e8f0)',
    recommendedScene: 'photo-arch',
    params: {
      shape: 'pill',
      profile: 'bevel',
      width: 310,
      height: 118,
      cornerRadius: 59,
      ior: 1.54,
      bezelWidth: 34,
      refraction: 62,
      zoom: 1.04,
      dispersion: 24,
      frost: 0,
      specular: 82,
      rimGlow: 74,
      shadow: 54,
      tintColor: '#ffffff',
      tintAmount: 4,
      dichroic: 0,
      ribCount: 14,
      rippleMotion: 0,
      showLabel: true,
      labelText: 'Liquid Glass',
      autoGlide: true,
    },
  },
  {
    id: 'floating-nav',
    name: 'Floating Glass Nav',
    note: 'Live capsule bar · Edge refraction',
    swatch: 'linear-gradient(135deg, #e2e8f0, #94a3b8 55%, #f1f5f9)',
    recommendedScene: 'ui-editorial',
    params: {
      shape: 'nav',
      profile: 'bevel',
      width: 520,
      height: 76,
      cornerRadius: 38,
      ior: 1.5,
      bezelWidth: 26,
      refraction: 52,
      zoom: 1.02,
      dispersion: 18,
      frost: 0,
      specular: 78,
      rimGlow: 68,
      shadow: 46,
      tintColor: '#f8fafc',
      tintAmount: 7,
      dichroic: 0,
      ribCount: 14,
      rippleMotion: 0,
      showLabel: true,
      labelText: 'Studio · Optics · Archive · Export',
      autoGlide: true,
    },
  },
  {
    id: 'sapphire-loupe',
    name: 'Sapphire Loupe',
    note: '1.75× sharp magnifier · Cursor lens',
    swatch: 'linear-gradient(135deg, #dbeafe, #60a5fa 55%, #eff6ff)',
    recommendedScene: 'photo-watch',
    params: {
      shape: 'circle',
      profile: 'dome',
      width: 248,
      height: 248,
      cornerRadius: 124,
      ior: 1.77,
      bezelWidth: 120,
      refraction: 66,
      zoom: 1.75,
      dispersion: 28,
      frost: 0,
      specular: 88,
      rimGlow: 62,
      shadow: 60,
      tintColor: '#bfdbfe',
      tintAmount: 6,
      dichroic: 0,
      ribCount: 14,
      rippleMotion: 0,
      showLabel: false,
      labelText: '',
      autoGlide: true,
    },
  },
  {
    id: 'water-drop',
    name: 'Water Droplet',
    note: 'Liquid meniscus · Caustic arc',
    swatch: 'linear-gradient(135deg, #e0f2fe, #7dd3fc 52%, #f0f9ff)',
    recommendedScene: 'photo-arch',
    params: {
      shape: 'circle',
      profile: 'droplet',
      width: 224,
      height: 224,
      cornerRadius: 112,
      ior: 1.34,
      bezelWidth: 108,
      refraction: 82,
      zoom: 1.42,
      dispersion: 38,
      frost: 0,
      specular: 94,
      rimGlow: 80,
      shadow: 66,
      tintColor: '#e0f2fe',
      tintAmount: 4,
      dichroic: 0,
      ribCount: 14,
      rippleMotion: 45,
      showLabel: false,
      labelText: '',
      autoGlide: true,
    },
  },
  {
    id: 'fluted-panel',
    name: 'Fluted Rib Glass',
    note: 'Vertical optical reeds · Sharp split',
    swatch: 'repeating-linear-gradient(90deg, #e2e8f0 0 6px, #64748b 6px 12px)',
    recommendedScene: 'photo-arch',
    params: {
      shape: 'card',
      profile: 'fluted',
      width: 350,
      height: 250,
      cornerRadius: 28,
      ior: 1.56,
      bezelWidth: 22,
      refraction: 74,
      zoom: 1.0,
      dispersion: 22,
      frost: 0,
      specular: 76,
      rimGlow: 58,
      shadow: 44,
      tintColor: '#f8fafc',
      tintAmount: 5,
      dichroic: 0,
      ribCount: 14,
      rippleMotion: 0,
      showLabel: false,
      labelText: '',
      autoGlide: true,
    },
  },
  {
    id: 'prism-facet',
    name: 'Flint Prism',
    note: 'Cut bevel · Spectral dispersion',
    swatch: 'linear-gradient(135deg, #38bdf8, #f472b6 50%, #fbbf24)',
    recommendedScene: 'ui-editorial',
    params: {
      shape: 'squircle',
      profile: 'facet',
      width: 286,
      height: 220,
      cornerRadius: 42,
      ior: 1.78,
      bezelWidth: 54,
      refraction: 84,
      zoom: 1.06,
      dispersion: 92,
      frost: 0,
      specular: 92,
      rimGlow: 84,
      shadow: 56,
      tintColor: '#ffffff',
      tintAmount: 3,
      dichroic: 18,
      ribCount: 14,
      rippleMotion: 0,
      showLabel: false,
      labelText: '',
      autoGlide: true,
    },
  },
  {
    id: 'liquid-ripple',
    name: 'Ripple Pool',
    note: 'Click anywhere to send waves',
    swatch: 'radial-gradient(circle, #f8fafc 15%, #94a3b8 38%, #0f172a 78%)',
    recommendedScene: 'test-grid',
    params: {
      shape: 'circle',
      profile: 'ripple',
      width: 280,
      height: 280,
      cornerRadius: 140,
      ior: 1.44,
      bezelWidth: 42,
      refraction: 70,
      zoom: 1.08,
      dispersion: 34,
      frost: 0,
      specular: 86,
      rimGlow: 72,
      shadow: 52,
      tintColor: '#e0f2fe',
      tintAmount: 4,
      dichroic: 0,
      ribCount: 12,
      rippleMotion: 72,
      showLabel: false,
      labelText: '',
      autoGlide: true,
    },
  },
  {
    id: 'concave-lens',
    name: 'Concave Diverter',
    note: 'Inverse optical pinch · 0.68×',
    swatch: 'radial-gradient(circle, #0f172a 18%, #64748b 65%, #f1f5f9 100%)',
    recommendedScene: 'test-grid',
    params: {
      shape: 'circle',
      profile: 'concave',
      width: 256,
      height: 256,
      cornerRadius: 128,
      ior: 1.58,
      bezelWidth: 118,
      refraction: 78,
      zoom: 0.68,
      dispersion: 30,
      frost: 0,
      specular: 74,
      rimGlow: 82,
      shadow: 42,
      tintColor: '#f1f5f9',
      tintAmount: 4,
      dichroic: 0,
      ribCount: 14,
      rippleMotion: 0,
      showLabel: false,
      labelText: '',
      autoGlide: true,
    },
  },
  {
    id: 'microlens-array',
    name: 'Honeycomb Array',
    note: 'Tiled fly-eye micro-lenses',
    swatch: 'radial-gradient(circle at 30% 30%, #f8fafc, #94a3b8 55%, #334155)',
    recommendedScene: 'photo-watch',
    params: {
      shape: 'card',
      profile: 'microlens',
      width: 340,
      height: 240,
      cornerRadius: 34,
      ior: 1.62,
      bezelWidth: 24,
      refraction: 72,
      zoom: 1.0,
      dispersion: 24,
      frost: 0,
      specular: 84,
      rimGlow: 60,
      shadow: 48,
      tintColor: '#ffffff',
      tintAmount: 3,
      dichroic: 0,
      ribCount: 11,
      rippleMotion: 0,
      showLabel: false,
      labelText: '',
      autoGlide: true,
    },
  },
  {
    id: 'reading-bar',
    name: 'Cylinder Bar Loupe',
    note: 'Vertical magnifier strip · 1.48×',
    swatch: 'linear-gradient(180deg, #f8fafc, #94a3b8 48%, #f8fafc)',
    recommendedScene: 'ui-editorial',
    params: {
      shape: 'bar',
      profile: 'cylinder',
      width: 480,
      height: 92,
      cornerRadius: 22,
      ior: 1.52,
      bezelWidth: 46,
      refraction: 60,
      zoom: 1.48,
      dispersion: 18,
      frost: 0,
      specular: 90,
      rimGlow: 66,
      shadow: 50,
      tintColor: '#ffffff',
      tintAmount: 3,
      dichroic: 0,
      ribCount: 12,
      rippleMotion: 0,
      showLabel: false,
      labelText: '',
      autoGlide: true,
    },
  },
  {
    id: 'smoked-obsidian',
    name: 'Smoked Obsidian',
    note: 'Dark crown tint · Mirror rim',
    swatch: 'linear-gradient(135deg, #334155, #090b10 55%, #475569)',
    recommendedScene: 'ui-editorial',
    params: {
      shape: 'pill',
      profile: 'bevel',
      width: 316,
      height: 114,
      cornerRadius: 57,
      ior: 1.62,
      bezelWidth: 32,
      refraction: 64,
      zoom: 1.05,
      dispersion: 22,
      frost: 0,
      specular: 96,
      rimGlow: 86,
      shadow: 70,
      tintColor: '#0c1018',
      tintAmount: 52,
      dichroic: 0,
      ribCount: 14,
      rippleMotion: 0,
      showLabel: true,
      labelText: 'Obsidian',
      autoGlide: true,
    },
  },
  {
    id: 'dichroic-glass',
    name: 'Dichroic Coating',
    note: 'Thin-film rim shift · Clear core',
    swatch: 'linear-gradient(135deg, #22d3ee, #a78bfa 48%, #fb923c)',
    recommendedScene: 'ui-dark',
    params: {
      shape: 'squircle',
      profile: 'bevel',
      width: 292,
      height: 196,
      cornerRadius: 48,
      ior: 1.68,
      bezelWidth: 44,
      refraction: 74,
      zoom: 1.06,
      dispersion: 64,
      frost: 0,
      specular: 94,
      rimGlow: 92,
      shadow: 58,
      tintColor: '#e0e7ff',
      tintAmount: 5,
      dichroic: 86,
      ribCount: 14,
      rippleMotion: 0,
      showLabel: false,
      labelText: '',
      autoGlide: true,
    },
  },
];
