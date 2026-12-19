import type { GlassSceneId } from './liquidGlassPresets';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Generates ultra-crisp 1280x720 Canvas2D editorial scenes used as real refraction textures.
 * Photographic scenes ('photo-arch', 'photo-watch') load generated high-res JPEGs from /public/assets/images.
 */
export function buildGlassSceneCanvas(sceneId: GlassSceneId, brandName: string): HTMLCanvasElement {
  const w = 1600;
  const h = 900;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const brand = (brandName || 'Deepak').trim();

  if (sceneId === 'ui-editorial') {
    // Crisp Swiss daylight editorial layout — sharp serif headline, grid rules, bold vermilion card
    ctx.fillStyle = '#f4f1ec';
    ctx.fillRect(0, 0, w, h);

    // Subtle hairline architectural grid
    ctx.strokeStyle = 'rgba(20, 20, 24, 0.075)';
    ctx.lineWidth = 1.5;
    for (let x = 80; x < w; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 80; y < h; y += 90) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Top bar
    ctx.fillStyle = '#141418';
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(brand, 88, 78);
    ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#5c5c66';
    ctx.fillText('Optical Monograph', 1020, 76);
    ctx.fillText('Issue 04  ·  2026', 1290, 76);

    ctx.strokeStyle = '#141418';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(88, 108);
    ctx.lineTo(w - 88, 108);
    ctx.stroke();

    // Giant crisp editorial headline
    ctx.fillStyle = '#111115';
    ctx.font = '800 128px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Clear glass,', 84, 278);
    ctx.fillText('real bending.', 84, 408);

    // Supporting copy
    ctx.fillStyle = '#40404a';
    ctx.font = '400 26px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Every letter and line underneath shifts according to Snell’s Law.', 88, 480);
    ctx.fillText('No frosted blur smear—just curved bevels, focus, and edge color.', 88, 520);

    // Bold vermilion specimen block (shows dramatic color refraction)
    ctx.fillStyle = '#e04826';
    roundRect(ctx, 1040, 178, 472, 340, 26);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('REFRACTION INDEX', 1082, 232);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 92px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('1.52', 1078, 342);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1082, 386);
    ctx.lineTo(1470, 386);
    ctx.stroke();
    ctx.font = '500 21px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Crown optical glass · Abbe 64.2', 1082, 434);
    ctx.fillText('Spectral dispersion active', 1082, 468);

    // Lower UI strip cards
    const cards = [
      { x: 88, label: '01  Bevel', value: '34 px', sub: 'Rounded lip curvature', color: '#141418' },
      { x: 454, label: '02  Focus', value: '1.75×', sub: 'Convex magnification', color: '#1e3a8a' },
      { x: 820, label: '03  Clarity', value: '0 px', sub: 'Zero blur haze default', color: '#0f766e' },
      { x: 1186, label: '04  Edge', value: '7-tap', sub: 'Chromatic prism fringe', color: '#141418' },
    ];
    for (const c of cards) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, c.x, 594, 326, 224, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,20,24,0.1)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText(c.label, c.x + 28, 646);
      ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(c.value, c.x + 28, 728);
      ctx.fillStyle = '#62626d';
      ctx.font = '400 20px "DM Sans", system-ui, sans-serif';
      ctx.fillText(c.sub, c.x + 28, 776);
    }

    return canvas;
  }

  if (sceneId === 'ui-dark') {
    // Sleek crisp dark product UI dashboard
    ctx.fillStyle = '#0c0d11';
    ctx.fillRect(0, 0, w, h);

    // Subtle crisp vertical guide lines
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    for (let x = 320; x < w; x += 260) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Left rail
    ctx.fillStyle = '#12141a';
    ctx.fillRect(0, 0, 290, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(290, 0);
    ctx.lineTo(290, h);
    ctx.stroke();

    ctx.fillStyle = '#f5f5f7';
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(brand, 42, 74);

    const nav = ['Overview', 'Optics', 'Glass Looks', 'Export', 'Typography', 'Settings'];
    nav.forEach((n, i) => {
      if (i === 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        roundRect(ctx, 26, 132 + i * 56, 238, 44, 10);
        ctx.fill();
      }
      ctx.fillStyle = i === 1 ? '#ffffff' : '#8b8e9b';
      ctx.font = '500 21px "DM Sans", system-ui, sans-serif';
      ctx.fillText(n, 46, 161 + i * 56);
    });

    // Main balance card
    ctx.fillStyle = '#14161e';
    roundRect(ctx, 344, 56, 1188, 360, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#8b8e9b';
    ctx.font = '500 22px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Treasury balance', 392, 116);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 84px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('$4,281,904', 390, 212);
    ctx.fillStyle = '#6ee7b7';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.fillText('+14.2%', 885, 206);

    // Crisp illuminated chart curve inside card
    ctx.beginPath();
    ctx.moveTo(392, 345);
    const pts = [
      [510, 318],
      [640, 326],
      [780, 278],
      [920, 294],
      [1080, 232],
      [1240, 210],
      [1480, 148],
    ];
    for (const [px, py] of pts) ctx.lineTo(px, py);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Accent cobalt card & ledger
    const grad = ctx.createLinearGradient(344, 464, 920, 820);
    grad.addColorStop(0, '#1d4ed8');
    grad.addColorStop(1, '#0ea5e9');
    ctx.fillStyle = grad;
    roundRect(ctx, 344, 464, 570, 368, 26);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('LIVE TRANSMISSION', 392, 524);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 62px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('98.6% Pure', 390, 616);
    ctx.font = '400 24px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Real-time pixel refraction across', 392, 686);
    ctx.fillText('sharp lines, charts, and bold type.', 392, 720);

    // Ledger card
    ctx.fillStyle = '#14161e';
    roundRect(ctx, 950, 464, 582, 368, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Recent transfers', 994, 524);
    const rows = [
      ['Lindqvist Studio AB', '$48,250.00', '#38bdf8'],
      ['Kanso Optics Tokyo', '$19,400.00', '#fb923c'],
      ['Alpen Glass Zurich', '$62,810.00', '#a78bfa'],
      ['Boreal Design Oslo', '$12,950.00', '#34d399'],
    ];
    rows.forEach(([name, amt, col], idx) => {
      const y = 594 + idx * 58;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(1004, y - 7, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4d4de';
      ctx.font = '500 22px "DM Sans", system-ui, sans-serif';
      ctx.fillText(name, 1028, y);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText(amt, 1326, y);
    });

    return canvas;
  }

  // Optical Calibration Test Grid ('test-grid')
  ctx.fillStyle = '#f8f7f4';
  ctx.fillRect(0, 0, w, h);

  // Fine grid lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Major cross grid
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.36)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= w; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 160) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // High-contrast color bar strip along top
  const bars = ['#e11d48', '#f97316', '#facc15', '#10b981', '#0ea5e9', '#6366f1', '#0f172a'];
  const bw = (w - 160) / bars.length;
  bars.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(80 + i * bw, 68, bw, 46);
  });

  // Concentric optical resolution target
  ctx.strokeStyle = '#0f172a';
  for (let r = 40; r <= 240; r += 40) {
    ctx.lineWidth = r % 80 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 + 20, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp specimen text across frame
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 88px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('OPTICAL', 86, 260);
  ctx.fillText('CLARITY', 1054, 260);

  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.fillText('0123456789', 88, 728);
  ctx.fillText('Aa Bb Cc Dd', 1094, 728);

  ctx.font = '500 22px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText(`${brand} Optical Target  ·  Straight hairlines verify real refraction & zero blur`, 88, 824);

  return canvas;
}

export const PHOTO_SCENE_URLS: Partial<Record<GlassSceneId, string>> = {
  'photo-arch': '/assets/images/glass_bg_architecture.jpg',
  'photo-watch': '/assets/images/glass_bg_product.jpg',
};
