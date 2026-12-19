export type IndianArtMode =
  | 'pulli-kolam'
  | 'jali-shadow'
  | 'diya-flame'
  | 'banarasi-zari'
  | 'jantar-mantar'
  | 'urli-ripples'
  | 'surya-yantra'
  | 'kasavu-weave'
  | 'meenakari-enamel'
  | 'temple-border'
  | 'baori-stepwell'
  | 'pichwai-moon';

export const INDIAN_MODE_INDEX: Record<IndianArtMode, number> = {
  'pulli-kolam': 0,
  'jali-shadow': 1,
  'diya-flame': 2,
  'banarasi-zari': 3,
  'jantar-mantar': 4,
  'urli-ripples': 5,
  'surya-yantra': 6,
  'kasavu-weave': 7,
  'meenakari-enamel': 8,
  'temple-border': 9,
  'baori-stepwell': 10,
  'pichwai-moon': 11,
};

export interface IndianParams {
  mode: IndianArtMode;
  bgColor: string;
  primaryColor: string;
  accentColor: string;
  /** Rotational symmetry folds (4, 6, 8, 12, 16) */
  symmetry: number;
  /** Pattern scale / geometric density (15 - 100) */
  density: number;
  /** Metallic gold zari / brass shimmer & light depth (0 - 100) */
  shimmer: number;
  /** Warm sunlight / lamp glow warmth (0 - 100) */
  warmth: number;
  /** Motion speed (0 - 2.0) */
  speed: number;
  /** Subtle Devanagari / serif emblem label (leave blank for pure art) */
  caption: string;
  /** Sub-caption region/craft line */
  subcaption: string;
}

export interface IndianLookPreset {
  id: string;
  name: string;
  craft: string;
  region: string;
  swatch: string;
  params: IndianParams;
}

export const INDIAN_LOOKS: IndianLookPreset[] = [
  {
    id: 'jali-jaipur',
    name: 'Jali Sunbeam',
    craft: 'Carved Sandstone Lattice',
    region: 'Jaipur',
    swatch:
      'repeating-conic-gradient(from 22.5deg at 50% 50%, #e6be8a 0deg 45deg, #2d1d12 45deg 90deg)',
    params: {
      mode: 'jali-shadow',
      bgColor: '#23160f',
      primaryColor: '#e9c390',
      accentColor: '#ffbe6b',
      symmetry: 8,
      density: 46,
      shimmer: 78,
      warmth: 88,
      speed: 0.75,
      caption: '',
      subcaption: 'JAIPUR · JALI',
    },
  },
  {
    id: 'pulli-kolam',
    name: 'Pulli Kolam',
    craft: 'Unbroken Dot-Grid Curve',
    region: 'Tamil Nadu',
    swatch:
      'radial-gradient(circle at 50% 50%, #fff8eb 0%, #fff8eb 14%, transparent 15%, transparent 32%, #f59e0b 34%, transparent 38%), #2b1a16',
    params: {
      mode: 'pulli-kolam',
      bgColor: '#261714',
      primaryColor: '#fff7e8',
      accentColor: '#f59e0b',
      symmetry: 8,
      density: 48,
      shimmer: 72,
      warmth: 75,
      speed: 0.9,
      caption: '',
      subcaption: 'TAMIL NADU · KOLAM',
    },
  },
  {
    id: 'diya-jyoti',
    name: 'Diya Jyoti',
    craft: 'Brass Oil Lamp Flame',
    region: 'Varanasi',
    swatch:
      'radial-gradient(circle at 50% 56%, #fff7cc 0%, #f59e0b 28%, #9a3412 58%, #160b06 100%)',
    params: {
      mode: 'diya-flame',
      bgColor: '#140a06',
      primaryColor: '#d9a441',
      accentColor: '#ff922b',
      symmetry: 8,
      density: 45,
      shimmer: 88,
      warmth: 96,
      speed: 1.0,
      caption: '',
      subcaption: 'VARANASI · DIYA',
    },
  },
  {
    id: 'banarasi-zari',
    name: 'Banarasi Zari',
    craft: 'Silk & Gold Brocade Weave',
    region: 'Banaras',
    swatch:
      'repeating-linear-gradient(45deg, #5c0f1c 0px, #5c0f1c 6px, #e3b85b 7px, #8b1e2e 9px)',
    params: {
      mode: 'banarasi-zari',
      bgColor: '#4a0c18',
      primaryColor: '#9b1c2e',
      accentColor: '#ecc566',
      symmetry: 8,
      density: 62,
      shimmer: 94,
      warmth: 84,
      speed: 0.65,
      caption: '',
      subcaption: 'BANARAS · ZARI',
    },
  },
  {
    id: 'baori-stepwell',
    name: 'Chand Baori',
    craft: 'Infinite Stepwell Geometry',
    region: 'Rajasthan',
    swatch:
      'repeating-linear-gradient(135deg, #d7b287 0px, #d7b287 8px, #523926 8px, #523926 16px)',
    params: {
      mode: 'baori-stepwell',
      bgColor: '#1e1510',
      primaryColor: '#d8b489',
      accentColor: '#f6d29a',
      symmetry: 8,
      density: 58,
      shimmer: 68,
      warmth: 82,
      speed: 0.55,
      caption: '',
      subcaption: 'ABHANERI · BAORI',
    },
  },
  {
    id: 'jantar-mantar',
    name: 'Samrat Sundial',
    craft: 'Astronomical Brass Dial',
    region: 'Jaipur',
    swatch:
      'radial-gradient(circle at 50% 50%, #f0c979 0%, #8f6523 26%, #2b1d10 68%, #140e09 100%)',
    params: {
      mode: 'jantar-mantar',
      bgColor: '#19120c',
      primaryColor: '#e6be6c',
      accentColor: '#f59e0b',
      symmetry: 12,
      density: 54,
      shimmer: 86,
      warmth: 78,
      speed: 0.6,
      caption: '',
      subcaption: 'JAIPUR · YANTRA',
    },
  },
  {
    id: 'urli-ripples',
    name: 'Urli Petals',
    craft: 'Water Bowl & Marigolds',
    region: 'Kerala',
    swatch:
      'radial-gradient(circle at 50% 50%, #fb923c 0%, #facc15 16%, #0c3540 50%, #05161c 100%)',
    params: {
      mode: 'urli-ripples',
      bgColor: '#071f26',
      primaryColor: '#1f6473',
      accentColor: '#fb923c',
      symmetry: 8,
      density: 52,
      shimmer: 84,
      warmth: 76,
      speed: 0.95,
      caption: '',
      subcaption: 'KERALA · URLI',
    },
  },
  {
    id: 'surya-yantra',
    name: 'Surya Mandala',
    craft: 'Sacred Brass Geometry',
    region: 'Konark',
    swatch:
      'conic-gradient(from 0deg, #1b140d, #e7bf6c, #1b140d, #c28e33, #1b140d, #f7dd9c, #1b140d)',
    params: {
      mode: 'surya-yantra',
      bgColor: '#110d09',
      primaryColor: '#e8c16d',
      accentColor: '#ffad4d',
      symmetry: 12,
      density: 50,
      shimmer: 92,
      warmth: 85,
      speed: 0.7,
      caption: '',
      subcaption: 'KONARK · CHAKRA',
    },
  },
  {
    id: 'kasavu-weave',
    name: 'Kasavu Silk',
    craft: 'Ivory Cotton & Gold Zari',
    region: 'Kerala',
    swatch:
      'linear-gradient(180deg, #faf7ef 0%, #faf7ef 62%, #d4a640 65%, #f5da88 76%, #b38424 79%, #faf7ef 82%)',
    params: {
      mode: 'kasavu-weave',
      bgColor: '#f5f0e4',
      primaryColor: '#e7decb',
      accentColor: '#cfa13b',
      symmetry: 8,
      density: 64,
      shimmer: 86,
      warmth: 72,
      speed: 0.55,
      caption: '',
      subcaption: 'KERALA · KASAVU',
    },
  },
  {
    id: 'meenakari-enamel',
    name: 'Meenakari',
    craft: 'Peacock Enamel & Gold',
    region: 'Jaipur',
    swatch:
      'radial-gradient(circle at 50% 50%, #e11d48 0%, #0f766e 38%, #1e3a8a 68%, #f2cf78 72%, #0c1829 100%)',
    params: {
      mode: 'meenakari-enamel',
      bgColor: '#0c1b2e',
      primaryColor: '#0d7e73',
      accentColor: '#f2ca6b',
      symmetry: 8,
      density: 46,
      shimmer: 94,
      warmth: 74,
      speed: 0.65,
      caption: '',
      subcaption: 'JAIPUR · MEENAKARI',
    },
  },
  {
    id: 'pattachitra-border',
    name: 'Pattachitra',
    craft: 'Mineral Pigment Temple Frame',
    region: 'Odisha',
    swatch:
      'linear-gradient(135deg, #9a2417 0%, #d97706 42%, #f4e6c9 50%, #1c1714 100%)',
    params: {
      mode: 'temple-border',
      bgColor: '#26130e',
      primaryColor: '#d9913b',
      accentColor: '#e34c26',
      symmetry: 8,
      density: 56,
      shimmer: 66,
      warmth: 88,
      speed: 0.6,
      caption: '',
      subcaption: 'ODISHA · PATTACHITRA',
    },
  },
  {
    id: 'pichwai-moon',
    name: 'Sharad Purnima',
    craft: 'Moonlit Lotus Pond',
    region: 'Udaipur',
    swatch:
      'radial-gradient(circle at 50% 34%, #f8fafc 0%, #cbd5e1 12%, #1d2f5e 42%, #081024 100%)',
    params: {
      mode: 'pichwai-moon',
      bgColor: '#081229',
      primaryColor: '#e8799b',
      accentColor: '#f8e6b4',
      symmetry: 8,
      density: 48,
      shimmer: 82,
      warmth: 58,
      speed: 0.85,
      caption: '',
      subcaption: 'UDAIPUR · PICHWAI',
    },
  },
];
