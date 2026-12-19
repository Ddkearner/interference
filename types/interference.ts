export type TimingMode = 'automatic' | 'completion';
export type WaveShape = 'ring' | 'arc';
export type BlendMode = 'normal' | 'screen' | 'add';
export type EasingType = 'smooth' | 'easeOut' | 'linear' | 'snap';
export type PaletteId =
  | 'prismatic'
  | 'peach'
  | 'spectrum'
  | 'solar'
  | 'glacier'
  | 'aurora'
  | 'sunset'
  | 'monochrome'
  | 'single'
  | 'custom';

export type SceneId =
  | 'payment-modal'
  | 'ai-reveal'
  | 'typography-title'
  | 'onboarding-card'
  | 'custom';

export type AspectRatioId = '16:9' | '9:16' | '4:3' | '1:1';
export type IncomingMode = 'layer' | 'none';
export type LayerMaskMode = 'card' | 'alpha' | 'full';
export type WaveDirection = 'outward' | 'inward';

export interface InterferenceParams {
  // Timing
  timingMode: TimingMode;
  completion: number; // 0..1 manual slider
  speed: number; // 0.2..2.5 cycles per 2s
  startDelay: number; // 0..1.5 seconds
  holdDuration: number; // 0.2..2.0 seconds
  easing: EasingType;

  // Source
  waveShape: WaveShape;
  waveDirection: WaveDirection;
  sourceX: number; // 0..1 normalized within canvas
  sourceY: number; // 0..1 normalized within canvas
  arcSize: number; // 0.1..2.0 curvature radius
  arcAngle: number; // -180..180 degrees
  bandWidth: number; // 0.04..0.55 wave front width
  turbulence: number; // 0..100 organic liquid edge distortion
  turbulenceScale: number; // 1..8 noise frequency

  // Layer & Optics
  scale: number; // 50..200 (%)
  cornerRadius: number; // 0..80 px
  cardWidth: number; // 0.25..1.0 normalized width of inner card
  cardHeight: number; // 0.35..1.0 normalized height of inner card
  layerMaskMode: LayerMaskMode;
  incomingMode: IncomingMode;
  swell: number; // 0..100 displacement lift
  blurAmount: number; // 0..100 progressive blur
  chromaticSplit: number; // 0..100 RGB separation
  rimHighlight: number; // 0..100 specular glass edge lift
  coreBrightness: number; // 0..150 white-hot crest core
  shadowStrength: number; // 0..100 card drop shadow
  vignetteStrength: number; // 0..100 edge vignette

  // Color & Edges
  paletteId: PaletteId;
  singleColor: string;
  customColors: string[]; // 2..7 hex strings
  blendMode: BlendMode;
  colorIntensity: number; // 0..150 (%)
  colorSpread: number; // 0..100 gradient phase spread
  colorSaturation: number; // 0..200 (%)
  edgeCling: number; // 0..100 color sticking to border after wave
  edgeWipe: number; // 0..100 how fast edge color clears after wave
  edgeWidth: number; // 0..100 thickness of clinging border glow
  outerGlow: number; // 0..100 glow spilling outside layer
  outerGlowSpread: number; // 0..100 spread distance

  // Sparks & Echoes
  sparkCount: number; // 0..240
  sparkSize: number; // 0.4..3.0
  sparkSpeed: number; // 0.2..2.5
  sparkGather: number; // 0..100 source tightness
  echoCount: number; // 0..6
  echoSpacing: number; // 0.03..0.22
  echoDecay: number; // 0.2..0.95

  // Scene & Editable Content
  backdropDim: number; // 0..100
  backdropTint: string;
  backdropTintMix: number; // 0..100
  showBackdrop: boolean;
  brandName: string;
  typographyText: string;
  typographySubtext: string;
  typographyFontScale: number; // 50..160 (%)
  typographyLetterSpacing: number; // -8..24 px
  typographyColor: string;
  modalTitleOut: string;
  modalTitleIn: string;
  modalAmount: string;
  modalCurrency: string;
  modalButtonOut: string;
  modalButtonIn: string;
  aiPercent: number; // 0..100
  aiStatusText: string;
}

export interface PaletteDefinition {
  id: Exclude<PaletteId, 'single' | 'custom'>;
  name: string;
  description: string;
  colors: string[];
}

export interface PresetDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  sceneId: SceneId;
  aspectRatio: AspectRatioId;
  params: Partial<InterferenceParams>;
  swatch: string[];
  isCustom?: boolean;
}

export interface SceneDefinition {
  id: SceneId;
  name: string;
  category: string;
  description: string;
  defaultAspect: AspectRatioId;
  recommendedPresetId: string;
}

export interface CustomLayerImages {
  outgoingUrl: string | null;
  incomingUrl: string | null;
  outgoingName: string | null;
  incomingName: string | null;
}
