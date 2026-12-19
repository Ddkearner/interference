export type SheetPlacement = 'bottom' | 'floating' | 'right' | 'left';
export type SheetSurface = 'solid' | 'light' | 'glass' | 'matte';
export type SheetFrame = 'mobile' | 'saas' | 'photo' | 'bench';
export type SheetDetentId = 'closed' | 'peek' | 'half' | 'full';
export type SheetContentKind = 'inspector' | 'share' | 'filters' | 'checkout';

export interface SheetParams {
  placement: SheetPlacement;
  surface: SheetSurface;
  sheetColor: string;
  inkColor: string;
  accentColor: string;
  contentKind: SheetContentKind;
  /** Snap percentages of frame height for bottom/floating sheets */
  peekPct: number;
  halfPct: number;
  fullPct: number;
  /** Width in px for left/right drawers */
  drawerWidth: number;
  /** Corner radius in px */
  cornerRadius: number;
  /** Floating margin in px when placement === 'floating' */
  floatingInset: number;
  /** Spring physics on release / snap */
  stiffness: number;
  damping: number;
  mass: number;
  /** Rubber-band overscroll resistance factor (0 = hard stop, 100 = generous) */
  rubberBand: number;
  /** Flick velocity threshold in px/s to advance detent or dismiss */
  velocityThreshold: number;
  /** Background scale-back depth (Vaul / iOS style) */
  scaleBack: boolean;
  scaleAmount: number;
  dimOpacity: number;
  backdropBlur: number;
  showHandle: boolean;
  closeOnBackdrop: boolean;
  sheetTitle: string;
  sheetSubtitle: string;
}

export interface SheetLookPreset {
  id: string;
  name: string;
  note: string;
  swatch: string;
  defaultFrame: SheetFrame;
  defaultDetent: SheetDetentId;
  params: SheetParams;
}

export const BASE_SHEET_PARAMS: SheetParams = {
  placement: 'bottom',
  surface: 'solid',
  sheetColor: '#13141a',
  inkColor: '#f5f5f7',
  accentColor: '#f08a6c',
  contentKind: 'share',
  peekPct: 26,
  halfPct: 56,
  fullPct: 90,
  drawerWidth: 340,
  cornerRadius: 24,
  floatingInset: 14,
  stiffness: 340,
  damping: 34,
  mass: 0.9,
  rubberBand: 58,
  velocityThreshold: 420,
  scaleBack: true,
  scaleAmount: 92,
  dimOpacity: 52,
  backdropBlur: 6,
  showHandle: true,
  closeOnBackdrop: true,
  sheetTitle: 'Share Project',
  sheetSubtitle: 'Anyone with the link can view and comment.',
};

export const SHEET_LOOKS: SheetLookPreset[] = [
  {
    id: 'ios-obsidian',
    name: 'iOS Obsidian',
    note: 'Scale-back depth · 3 detents',
    swatch: 'linear-gradient(135deg, #1f212b 0%, #0d0e13 100%)',
    defaultFrame: 'mobile',
    defaultDetent: 'half',
    params: { ...BASE_SHEET_PARAMS },
  },
  {
    id: 'vaul-light',
    name: 'Vaul Crisp',
    note: 'Clean light SaaS bottom sheet',
    swatch: 'linear-gradient(135deg, #ffffff 0%, #e7e7ec 100%)',
    defaultFrame: 'mobile',
    defaultDetent: 'half',
    params: {
      ...BASE_SHEET_PARAMS,
      surface: 'light',
      sheetColor: '#fcfcfd',
      inkColor: '#121318',
      accentColor: '#111827',
      contentKind: 'filters',
      sheetTitle: 'Filter Releases',
      sheetSubtitle: 'Refine environments, authors, and dates.',
      stiffness: 360,
      damping: 36,
      dimOpacity: 36,
      backdropBlur: 4,
    },
  },
  {
    id: 'floating-card',
    name: 'Floating Card',
    note: 'Detached rounded sheet',
    swatch: 'linear-gradient(135deg, #252630 0%, #15161c 100%)',
    defaultFrame: 'mobile',
    defaultDetent: 'half',
    params: {
      ...BASE_SHEET_PARAMS,
      placement: 'floating',
      sheetColor: '#17181f',
      accentColor: '#38bdf8',
      cornerRadius: 28,
      floatingInset: 14,
      peekPct: 24,
      halfPct: 50,
      fullPct: 86,
      contentKind: 'checkout',
      sheetTitle: 'Order Summary',
      sheetSubtitle: 'Instant delivery to your workspace.',
    },
  },
  {
    id: 'frosted-glass',
    name: 'Frosted Sheet',
    note: 'Blurred glass over photo',
    swatch: 'linear-gradient(135deg, rgba(255,255,255,0.45) 0%, rgba(120,140,175,0.35) 100%)',
    defaultFrame: 'photo',
    defaultDetent: 'half',
    params: {
      ...BASE_SHEET_PARAMS,
      surface: 'glass',
      sheetColor: '#141720',
      inkColor: '#ffffff',
      accentColor: '#7dd3fc',
      cornerRadius: 28,
      backdropBlur: 10,
      dimOpacity: 28,
      sheetTitle: 'Exposure Details',
      sheetSubtitle: '35mm · f/2.0 · 1/125s · ISO 400',
      contentKind: 'inspector',
    },
  },
  {
    id: 'linear-drawer',
    name: 'Linear Drawer',
    note: 'Right SaaS issue inspector',
    swatch: 'linear-gradient(135deg, #1b1d28 0%, #0f1016 100%)',
    defaultFrame: 'saas',
    defaultDetent: 'full',
    params: {
      ...BASE_SHEET_PARAMS,
      placement: 'right',
      sheetColor: '#121319',
      inkColor: '#f3f4f6',
      accentColor: '#818cf8',
      drawerWidth: 340,
      cornerRadius: 0,
      stiffness: 380,
      damping: 38,
      scaleBack: true,
      scaleAmount: 96,
      dimOpacity: 40,
      contentKind: 'inspector',
      sheetTitle: 'DES-142 · Sheet physics',
      sheetSubtitle: 'Assigned to Deepak · In Progress',
    },
  },
  {
    id: 'stripe-panel',
    name: 'Stripe Panel',
    note: 'Crisp light right drawer',
    swatch: 'linear-gradient(135deg, #f9fafb 0%, #e2e8f0 100%)',
    defaultFrame: 'saas',
    defaultDetent: 'full',
    params: {
      ...BASE_SHEET_PARAMS,
      placement: 'right',
      surface: 'light',
      sheetColor: '#ffffff',
      inkColor: '#0f172a',
      accentColor: '#4f46e5',
      drawerWidth: 360,
      cornerRadius: 0,
      stiffness: 400,
      damping: 40,
      scaleBack: false,
      dimOpacity: 28,
      backdropBlur: 2,
      contentKind: 'checkout',
      sheetTitle: 'Invoice #2049',
      sheetSubtitle: 'Pro Team · Annual billing cycle',
    },
  },
  {
    id: 'app-sidebar',
    name: 'App Sidebar',
    note: 'Left navigation swipe drawer',
    swatch: 'linear-gradient(135deg, #161820 0%, #0b0c10 100%)',
    defaultFrame: 'saas',
    defaultDetent: 'full',
    params: {
      ...BASE_SHEET_PARAMS,
      placement: 'left',
      sheetColor: '#111218',
      inkColor: '#f5f5f7',
      accentColor: '#34d399',
      drawerWidth: 280,
      cornerRadius: 0,
      stiffness: 360,
      damping: 35,
      scaleBack: true,
      scaleAmount: 95,
      dimOpacity: 46,
      contentKind: 'filters',
      sheetTitle: 'Workspace',
      sheetSubtitle: 'Switch views or filter active items.',
    },
  },
  {
    id: 'crisp-snap',
    name: 'Crisp Snap',
    note: 'Tight power-tool spring',
    swatch: 'linear-gradient(135deg, #27272f 0%, #141418 100%)',
    defaultFrame: 'bench',
    defaultDetent: 'half',
    params: {
      ...BASE_SHEET_PARAMS,
      sheetColor: '#141418',
      accentColor: '#fbbf24',
      stiffness: 480,
      damping: 42,
      mass: 0.72,
      rubberBand: 28,
      velocityThreshold: 320,
      cornerRadius: 18,
      contentKind: 'inspector',
      sheetTitle: 'Quick Actions',
      sheetSubtitle: 'Snappy low-overshoot detent curve.',
    },
  },
  {
    id: 'plush-cushion',
    name: 'Plush Cushion',
    note: 'Soft bounce & high rubber',
    swatch: 'linear-gradient(135deg, #2c2432 0%, #151218 100%)',
    defaultFrame: 'mobile',
    defaultDetent: 'half',
    params: {
      ...BASE_SHEET_PARAMS,
      sheetColor: '#19151e',
      accentColor: '#f472b6',
      stiffness: 220,
      damping: 22,
      mass: 1.05,
      rubberBand: 88,
      velocityThreshold: 380,
      cornerRadius: 30,
      contentKind: 'share',
      sheetTitle: 'Invite Team',
      sheetSubtitle: 'Soft, elastic spring with overscroll.',
    },
  },
  {
    id: 'maps-peek',
    name: 'Maps Peek',
    note: 'Persistent low peek card',
    swatch: 'linear-gradient(135deg, #1b2824 0%, #0f1614 100%)',
    defaultFrame: 'mobile',
    defaultDetent: 'peek',
    params: {
      ...BASE_SHEET_PARAMS,
      sheetColor: '#121817',
      accentColor: '#2dd4bf',
      peekPct: 22,
      halfPct: 52,
      fullPct: 92,
      scaleBack: false,
      dimOpacity: 20,
      backdropBlur: 0,
      cornerRadius: 26,
      contentKind: 'filters',
      sheetTitle: 'Nearby Studios',
      sheetSubtitle: 'Drag up for half or full view.',
    },
  },
  {
    id: 'matte-graphite',
    name: 'Matte Graphite',
    note: 'Warm slate with hairline lip',
    swatch: 'linear-gradient(135deg, #2b2c31 0%, #1a1b1f 100%)',
    defaultFrame: 'bench',
    defaultDetent: 'half',
    params: {
      ...BASE_SHEET_PARAMS,
      surface: 'matte',
      sheetColor: '#1f2025',
      inkColor: '#f4f4f6',
      accentColor: '#fb923c',
      cornerRadius: 22,
      scaleAmount: 93,
      dimOpacity: 48,
      contentKind: 'checkout',
      sheetTitle: 'Confirm Deploy',
      sheetSubtitle: 'Production · v2.4.0 · 3 regions',
    },
  },
  {
    id: 'flat-scrim',
    name: 'Flat Scrim',
    note: 'Classic dim, no scale-back',
    swatch: 'linear-gradient(135deg, #18181b 0%, #09090b 100%)',
    defaultFrame: 'saas',
    defaultDetent: 'half',
    params: {
      ...BASE_SHEET_PARAMS,
      sheetColor: '#101014',
      accentColor: '#e4e4e7',
      scaleBack: false,
      dimOpacity: 62,
      backdropBlur: 4,
      cornerRadius: 20,
      contentKind: 'share',
      sheetTitle: 'Export Package',
      sheetSubtitle: 'Download CSS, TSX, or Markdown.',
    },
  },
];

export const SHEET_CONTENT_OPTIONS: Array<{ id: SheetContentKind; label: string }> = [
  { id: 'share', label: 'Share' },
  { id: 'inspector', label: 'Task' },
  { id: 'filters', label: 'Filters' },
  { id: 'checkout', label: 'Order' },
];
