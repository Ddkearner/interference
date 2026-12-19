import type { AspectRatioId, InterferenceParams, SceneId } from '@/types/interference';
import { ASPECT_RATIOS } from './presets';

export interface SceneTextures {
  outgoing: HTMLCanvasElement;
  incoming: HTMLCanvasElement;
  backdrop: HTMLCanvasElement;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function drawHaldenBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brandName: string
) {
  ctx.fillStyle = '#e7e8eb';
  ctx.fillRect(0, 0, w, h);

  const padX = w * 0.04;
  const topY = h * 0.055;

  ctx.fillStyle = '#1b1d22';
  roundRectPath(ctx, padX, topY - 12, 22, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#2b2d34';
  ctx.font = `600 ${Math.round(h * 0.028)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(brandName || 'Deepak', padX + 32, topY + 6);

  const nav = ['Overview', 'Payments', 'Cards', 'Treasury', 'Reports'];
  ctx.font = `500 ${Math.round(h * 0.022)}px "DM Sans", system-ui, sans-serif`;
  const navGap = w * 0.068;
  const navStart = w * 0.5 - ((nav.length - 1) * navGap) / 2;
  nav.forEach((label, i) => {
    ctx.fillStyle = i === 0 ? '#1b1d22' : '#7b7f89';
    ctx.textAlign = 'center';
    ctx.fillText(label, navStart + i * navGap, topY + 5);
  });
  ctx.textAlign = 'left';

  const gradAv = ctx.createLinearGradient(w - padX - 28, topY - 14, w - padX, topY + 14);
  gradAv.addColorStop(0, '#9ea3ad');
  gradAv.addColorStop(1, '#5d626e');
  ctx.fillStyle = gradAv;
  ctx.beginPath();
  ctx.arc(w - padX - 12, topY, 16, 0, Math.PI * 2);
  ctx.fill();

  const card1X = padX;
  const card1Y = h * 0.135;
  const card1W = w * 0.54;
  const card1H = h * 0.57;
  ctx.fillStyle = '#f6f7f8';
  roundRectPath(ctx, card1X, card1Y, card1W, card1H, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.05)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#6f737d';
  ctx.font = `500 ${Math.round(h * 0.022)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('Total balance', card1X + 28, card1Y + 42);

  ctx.fillStyle = '#15171b';
  ctx.font = `600 ${Math.round(h * 0.068)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('$4,281,904', card1X + 28, card1Y + 104);
  const bigWidth = ctx.measureText('$4,281,904').width;
  ctx.fillStyle = '#686d78';
  ctx.font = `500 ${Math.round(h * 0.036)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('.62', card1X + 30 + bigWidth, card1Y + 104);

  ctx.fillStyle = 'rgba(42, 168, 108, 0.15)';
  roundRectPath(ctx, card1X + 86 + bigWidth, card1Y + 78, 58, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#1f8a57';
  ctx.font = `600 ${Math.round(h * 0.019)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('+6.2%', card1X + 96 + bigWidth, card1Y + 96);

  const chartX = card1X + 28;
  const chartY = card1Y + card1H - 36;
  const chartW = card1W - 56;
  const pts = [0.22, 0.29, 0.34, 0.31, 0.42, 0.48, 0.56, 0.52, 0.65, 0.72, 0.8];
  const areaGrad = ctx.createLinearGradient(0, chartY - 190, 0, chartY);
  areaGrad.addColorStop(0, 'rgba(34, 155, 95, 0.22)');
  areaGrad.addColorStop(1, 'rgba(34, 155, 95, 0.0)');

  ctx.beginPath();
  ctx.moveTo(chartX, chartY);
  pts.forEach((v, i) => {
    const px = chartX + (i / (pts.length - 1)) * chartW;
    const py = chartY - v * 210;
    ctx.lineTo(px, py);
  });
  ctx.lineTo(chartX + chartW, chartY);
  ctx.closePath();
  ctx.fillStyle = areaGrad;
  ctx.fill();

  ctx.beginPath();
  pts.forEach((v, i) => {
    const px = chartX + (i / (pts.length - 1)) * chartW;
    const py = chartY - v * 210;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = '#2d8a5c';
  ctx.lineWidth = 3;
  ctx.stroke();

  const card2X = card1X + card1W + w * 0.025;
  const card2W = w - card2X - padX;
  ctx.fillStyle = '#f6f7f8';
  roundRectPath(ctx, card2X, card1Y, card2W, card1H, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#5c6069';
  ctx.font = `500 ${Math.round(h * 0.022)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('Upcoming', card2X + 26, card1Y + 42);

  const amounts = ['$312,400.00', '$18,950.00', '$7,212.40', '$96,038.15', '$120,000.00'];
  const vendors = ['Nordic Freight', 'Cloudflare', 'Figma Team', 'Deepak Studio', 'Payroll'];
  amounts.forEach((amt, i) => {
    const ry = card1Y + 96 + i * 62;
    ctx.fillStyle = '#4e525c';
    ctx.font = `400 ${Math.round(h * 0.021)}px "DM Sans", system-ui, sans-serif`;
    ctx.fillText(vendors[i], card2X + 26, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#24262d';
    ctx.font = `500 ${Math.round(h * 0.021)}px "JetBrains Mono", monospace`;
    ctx.fillText(amt, card2X + card2W - 26, ry);
    ctx.textAlign = 'left';

    if (i < amounts.length - 1) {
      ctx.strokeStyle = 'rgba(0,0,0,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(card2X + 26, ry + 22);
      ctx.lineTo(card2X + card2W - 26, ry + 22);
      ctx.stroke();
    }
  });

  const botY = card1Y + card1H + h * 0.035;
  const botH = h - botY - h * 0.06;
  ctx.fillStyle = '#f6f7f8';
  roundRectPath(ctx, card1X, botY, card1W, botH, 16);
  ctx.fill();
  ctx.fillStyle = '#6f737d';
  ctx.font = `500 ${Math.round(h * 0.021)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('Incoming this month', card1X + 28, botY + 42);
  ctx.fillStyle = '#15171b';
  ctx.font = `600 ${Math.round(h * 0.052)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('$1,204,880', card1X + 28, botY + 96);

  ctx.fillStyle = '#f6f7f8';
  roundRectPath(ctx, card2X, botY, card2W, botH, 16);
  ctx.fill();
  ctx.fillStyle = '#6f737d';
  ctx.font = `500 ${Math.round(h * 0.021)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('Pending clearing', card2X + 26, botY + 42);
  ctx.fillStyle = '#15171b';
  ctx.font = `600 ${Math.round(h * 0.052)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('$214,700', card2X + 26, botY + 96);
}

function drawPaymentOutgoing(
  w: number,
  h: number,
  p: InterferenceParams
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const px = w * 0.08;
  ctx.fillStyle = '#141519';
  ctx.font = `700 ${Math.round(h * 0.062)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(p.modalTitleOut || 'Confirm transfer', px, h * 0.13);

  ctx.fillStyle = '#6c707a';
  ctx.font = `400 ${Math.round(h * 0.036)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('Review wire details before sending', px, h * 0.195);

  ctx.fillStyle = '#f2f3f5';
  ctx.beginPath();
  ctx.arc(w - px - 22, h * 0.125, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5f636b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w - px - 28, h * 0.125 - 6);
  ctx.lineTo(w - px - 16, h * 0.125 + 6);
  ctx.moveTo(w - px - 16, h * 0.125 - 6);
  ctx.lineTo(w - px - 28, h * 0.125 + 6);
  ctx.stroke();

  const boxY = h * 0.255;
  const boxH = h * 0.51;
  ctx.fillStyle = '#f7f8fa';
  roundRectPath(ctx, px, boxY, w - px * 2, boxH, 20);
  ctx.fill();

  ctx.fillStyle = '#737782';
  ctx.font = `500 ${Math.round(h * 0.034)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('Amount to send', px + 26, boxY + h * 0.072);

  ctx.fillStyle = '#141519';
  ctx.font = `600 ${Math.round(h * 0.088)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const amtText = p.modalAmount || '48,250.00';
  ctx.fillText(amtText, px + 26, boxY + h * 0.18);
  const amW = ctx.measureText(amtText).width;
  ctx.fillStyle = '#6d727c';
  ctx.font = `600 ${Math.round(h * 0.048)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(p.modalCurrency || 'USD', px + 36 + amW, boxY + h * 0.18);

  const rows: [string, string][] = [
    ['From', 'Operating account'],
    ['To', `${p.brandName || 'Deepak'} Studio`],
    ['Exchange rate', '1 USD = 84.10 INR'],
    ['Estimated arrival', 'Same business day'],
  ];
  rows.forEach(([k, v], i) => {
    const ry = boxY + h * (0.27 + i * 0.068);
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + 26, ry - h * 0.04);
    ctx.lineTo(w - px - 26, ry - h * 0.04);
    ctx.stroke();

    ctx.fillStyle = '#727681';
    ctx.font = `400 ${Math.round(h * 0.034)}px "DM Sans", system-ui, sans-serif`;
    ctx.fillText(k, px + 26, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#1e2026';
    ctx.font = `500 ${Math.round(h * 0.034)}px "DM Sans", system-ui, sans-serif`;
    ctx.fillText(v, w - px - 26, ry);
    ctx.textAlign = 'left';
  });

  const btnY = h * 0.815;
  const btnH = h * 0.11;
  const btnGrad = ctx.createLinearGradient(px, btnY, w - px, btnY + btnH);
  btnGrad.addColorStop(0, '#16171b');
  btnGrad.addColorStop(1, '#262830');
  ctx.fillStyle = btnGrad;
  roundRectPath(ctx, px, btnY, w - px * 2, btnH, 18);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `600 ${Math.round(h * 0.042)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(p.modalButtonOut || 'Send $48,250.00', w / 2, btnY + btnH * 0.63);
  ctx.textAlign = 'left';

  return canvas;
}

function drawPaymentIncoming(
  w: number,
  h: number,
  p: InterferenceParams
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const px = w * 0.08;
  ctx.fillStyle = '#141519';
  ctx.font = `700 ${Math.round(h * 0.062)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(p.modalTitleIn || 'Money sent', px, h * 0.13);

  ctx.fillStyle = '#6c707a';
  ctx.font = `400 ${Math.round(h * 0.036)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText(`${p.brandName || 'Deepak'} Studio will see it today`, px, h * 0.195);

  ctx.fillStyle = '#f2f3f5';
  ctx.beginPath();
  ctx.arc(w - px - 22, h * 0.125, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5f636b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w - px - 28, h * 0.125 - 6);
  ctx.lineTo(w - px - 16, h * 0.125 + 6);
  ctx.moveTo(w - px - 16, h * 0.125 - 6);
  ctx.lineTo(w - px - 28, h * 0.125 + 6);
  ctx.stroke();

  const boxY = h * 0.255;
  const boxH = h * 0.51;
  ctx.fillStyle = '#f7f8fa';
  roundRectPath(ctx, px, boxY, w - px * 2, boxH, 20);
  ctx.fill();

  ctx.fillStyle = '#737782';
  ctx.font = `500 ${Math.round(h * 0.034)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('Sent', px + 26, boxY + h * 0.072);

  ctx.fillStyle = '#18a961';
  ctx.font = `600 ${Math.round(h * 0.088)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const amtText = p.modalAmount || '48,250.00';
  ctx.fillText(amtText, px + 26, boxY + h * 0.18);
  const amW = ctx.measureText(amtText).width;
  ctx.font = `600 ${Math.round(h * 0.048)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(p.modalCurrency || 'USD', px + 36 + amW, boxY + h * 0.18);

  const orbX = w - px - 52;
  const orbY = boxY + h * 0.15;
  const orbGrad = ctx.createRadialGradient(orbX - 8, orbY - 8, 4, orbX, orbY, 26);
  orbGrad.addColorStop(0, '#6e8cff');
  orbGrad.addColorStop(0.7, '#3451d1');
  orbGrad.addColorStop(1, '#263bb0');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 24, 0, Math.PI * 2);
  ctx.fill();

  const rows: [string, string][] = [
    ['From', 'Operating account'],
    ['To', `${p.brandName || 'Deepak'} Studio`],
    ['Exchange rate', '1 USD = 84.10 INR'],
    ['Status', 'Confirmed instantly'],
  ];
  rows.forEach(([k, v], i) => {
    const ry = boxY + h * (0.27 + i * 0.068);
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px + 26, ry - h * 0.04);
    ctx.lineTo(w - px - 26, ry - h * 0.04);
    ctx.stroke();

    ctx.fillStyle = '#727681';
    ctx.font = `400 ${Math.round(h * 0.034)}px "DM Sans", system-ui, sans-serif`;
    ctx.fillText(k, px + 26, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#1e2026';
    ctx.font = `500 ${Math.round(h * 0.034)}px "DM Sans", system-ui, sans-serif`;
    ctx.fillText(v, w - px - 26, ry);
    ctx.textAlign = 'left';
  });

  const btnY = h * 0.815;
  const btnH = h * 0.11;
  ctx.fillStyle = '#111214';
  roundRectPath(ctx, px, btnY, w - px * 2, btnH, 18);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `600 ${Math.round(h * 0.042)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(p.modalButtonIn || 'Done', w / 2, btnY + btnH * 0.63);
  ctx.textAlign = 'left';

  return canvas;
}

function drawAiOutgoing(w: number, h: number, p: InterferenceParams): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.06, 10, w * 0.5, h * 0.35, h * 0.85);
  bg.addColorStop(0, '#2a2a30');
  bg.addColorStop(0.55, '#19191d');
  bg.addColorStop(1, '#141418');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);

  const cx = w * 0.5;
  const cy = h * 0.41;
  const r = Math.min(w, h) * 0.12;
  const pct = Math.max(0, Math.min(100, Math.round(p.aiPercent)));

  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (pct / 100));
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(r * 0.56)}px "JetBrains Mono", monospace`;
  ctx.fillText(`${pct}%`, cx, cy + 1);

  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.font = `400 ${Math.round(r * 0.42)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText(p.aiStatusText || 'Generating...', cx, cy + r + 32);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  return canvas;
}

function drawAiIncoming(w: number, h: number): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#4c1d95';
  ctx.fillRect(0, 0, w, h);

  const blobs: Array<{ x: number; y: number; r: number; c0: string; c1: string }> = [
    { x: 0.12, y: 0.15, r: 0.75, c0: '#2d0b73', c1: 'rgba(45,11,115,0)' },
    { x: 0.78, y: 0.12, r: 0.85, c0: '#ff6ba9', c1: 'rgba(255,107,169,0)' },
    { x: 0.22, y: 0.78, r: 0.82, c0: '#0077ff', c1: 'rgba(0,119,255,0)' },
    { x: 0.78, y: 0.68, r: 0.75, c0: '#ffae00', c1: 'rgba(255,174,0,0)' },
    { x: 0.96, y: 0.92, r: 0.58, c0: '#ffe7cc', c1: 'rgba(255,231,204,0)' },
    { x: 0.48, y: 0.42, r: 0.62, c0: '#c044c9', c1: 'rgba(192,68,201,0)' },
    { x: 0.92, y: 0.36, r: 0.55, c0: '#ff9580', c1: 'rgba(255,149,128,0)' },
    { x: 0.08, y: 0.95, r: 0.55, c0: '#0284c7', c1: 'rgba(2,132,199,0)' },
  ];

  blobs.forEach((b) => {
    const rad = Math.max(w, h) * b.r;
    const g = ctx.createRadialGradient(w * b.x, h * b.y, rad * 0.05, w * b.x, h * b.y, rad);
    g.addColorStop(0, b.c0);
    g.addColorStop(1, b.c1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });

  for (let i = 0; i < 28; i++) {
    const px = (((i * 73.1 + 19) % 100) / 100) * w;
    const py = (((i * 41.7 + 7) % 100) / 100) * h * 0.72;
    const pr = 1 + (i % 3) * 0.5;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + (i % 4) * 0.14})`;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  letterSpacing: number
) {
  if (Math.abs(letterSpacing) < 0.25) {
    ctx.fillText(text, centerX, centerY);
    return;
  }
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((sum, v) => sum + v, 0) + letterSpacing * (chars.length - 1);
  let cursorX = centerX - totalWidth / 2;
  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursorX, centerY);
    cursorX += widths[idx] + letterSpacing;
  });
  ctx.textAlign = 'center';
}

function drawTypographyLayer(
  w: number,
  h: number,
  p: InterferenceParams,
  variant: 'outgoing' | 'incoming'
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const mainText = (p.typographyText || 'Interference').trim();
  const baseSize = Math.min(w * 0.135, h * 0.24) * (p.typographyFontScale / 100);
  const adjustedSize = mainText.length > 14 ? baseSize * (14 / mainText.length) : baseSize;

  ctx.font = `700 ${Math.round(adjustedSize)}px "Plus Jakarta Sans", system-ui, sans-serif`;

  if (variant === 'outgoing') {
    ctx.fillStyle = p.typographyColor || '#f2f2f4';
  } else {
    const g = ctx.createLinearGradient(w * 0.2, h * 0.45, w * 0.8, h * 0.55);
    g.addColorStop(0, '#c7d2fe');
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(1, '#fed7aa');
    ctx.fillStyle = g;
  }

  drawSpacedText(ctx, mainText, w / 2, h * 0.465, p.typographyLetterSpacing);

  const subtext = (p.typographySubtext || '').trim();
  if (subtext) {
    ctx.font = `500 ${Math.round(adjustedSize * 0.29)}px "DM Sans", system-ui, sans-serif`;
    ctx.fillStyle = variant === 'outgoing' ? 'rgba(235,235,240,0.72)' : 'rgba(255,242,232,0.88)';
    drawSpacedText(ctx, subtext, w / 2, h * 0.465 + adjustedSize * 0.82, p.typographyLetterSpacing * 0.25);
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  return canvas;
}

function drawOnboardingOutgoing(w: number, h: number): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#111319';
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.82, h * 0.18, 10, w * 0.82, h * 0.18, w * 0.55);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
  glow.addColorStop(1, 'rgba(17, 19, 25, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const px = w * 0.08;
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = `500 ${Math.round(h * 0.032)}px "JetBrains Mono", monospace`;
  ctx.fillText('01 / 02', px, h * 0.16);

  ctx.fillStyle = '#f5f7fb';
  ctx.font = `700 ${Math.round(h * 0.095)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('One effect.', px, h * 0.36);
  ctx.fillStyle = 'rgba(245,247,251,0.55)';
  ctx.fillText('No keyframes.', px, h * 0.48);

  ctx.fillStyle = 'rgba(200,210,225,0.68)';
  ctx.font = `400 ${Math.round(h * 0.036)}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('Replace stacked blurs, ramps, and displacement', px, h * 0.61);
  ctx.fillText('maps with one responsive wave across your UI.', px, h * 0.67);

  const btnY = h * 0.78;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRectPath(ctx, px, btnY, w * 0.3, h * 0.11, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `600 ${Math.round(h * 0.036)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('Continue', px + w * 0.15, btnY + h * 0.068);
  ctx.textAlign = 'left';

  return canvas;
}

function drawOnboardingIncoming(w: number, h: number, brandName: string): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#f0f7ff');
  bg.addColorStop(1, '#ffffff');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.85, h * 0.15, 20, w * 0.85, h * 0.15, w * 0.55);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
  glow.addColorStop(1, 'rgba(240, 247, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const px = w * 0.08;
  ctx.fillStyle = '#0284c7';
  ctx.font = `600 ${Math.round(h * 0.032)}px "JetBrains Mono", monospace`;
  ctx.fillText(`02 / 02 · BY ${(brandName || 'DEEPAK').toUpperCase()}`, px, h * 0.16);

  ctx.fillStyle = '#0f172a';
  ctx.font = `700 ${Math.round(h * 0.095)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('Ready to ship.', px, h * 0.36);
  ctx.fillStyle = '#0284c7';
  ctx.fillText('Move like light.', px, h * 0.48);

  const items: [string, string][] = [
    ['Blend', 'Screen / Add'],
    ['Echoes', 'Up to 6'],
    ['Looks', '24 Presets'],
  ];
  const cw = (w - px * 2 - 28) / 3;
  items.forEach(([k, v], i) => {
    const cx = px + i * (cw + 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.045)';
    roundRectPath(ctx, cx, h * 0.56, cw, h * 0.16, 12);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = `500 ${Math.round(h * 0.026)}px "DM Sans", system-ui, sans-serif`;
    ctx.fillText(k, cx + 16, h * 0.625);
    ctx.fillStyle = '#0f172a';
    ctx.font = `600 ${Math.round(h * 0.033)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(v, cx + 16, h * 0.682);
  });

  const btnY = h * 0.78;
  ctx.fillStyle = '#0f172a';
  roundRectPath(ctx, px, btnY, w * 0.3, h * 0.11, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `600 ${Math.round(h * 0.036)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText('Open Studio', px + w * 0.15, btnY + h * 0.068);
  ctx.textAlign = 'left';

  return canvas;
}

function drawDarkBackdrop(w: number, h: number, tint: string): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = '#0e0e13';
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.62);
  g.addColorStop(0, tint);
  g.addColorStop(1, '#09090c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  return canvas;
}

export function buildSceneTextures(
  sceneId: SceneId,
  aspectRatio: AspectRatioId,
  params: InterferenceParams
): SceneTextures {
  const dims = ASPECT_RATIOS[aspectRatio];
  const w = dims.width;
  const h = dims.height;

  const cardW = Math.max(360, Math.round(w * Math.max(params.cardWidth, 0.25) * 1.4));
  const cardH = Math.max(360, Math.round(h * Math.max(params.cardHeight, 0.35) * 1.4));

  if (sceneId === 'payment-modal') {
    const [backdrop, bCtx] = makeCanvas(w, h);
    drawHaldenBackdrop(bCtx, w, h, params.brandName);
    return {
      outgoing: drawPaymentOutgoing(cardW, cardH, params),
      incoming: drawPaymentIncoming(cardW, cardH, params),
      backdrop,
    };
  }

  if (sceneId === 'ai-reveal') {
    return {
      outgoing: drawAiOutgoing(cardW, cardH, params),
      incoming: drawAiIncoming(cardW, cardH),
      backdrop: drawDarkBackdrop(w, h, '#191922'),
    };
  }

  if (sceneId === 'typography-title') {
    return {
      outgoing: drawTypographyLayer(w, h, params, 'outgoing'),
      incoming: drawTypographyLayer(w, h, params, 'incoming'),
      backdrop: drawDarkBackdrop(w, h, '#1a1b24'),
    };
  }

  if (sceneId === 'onboarding-card') {
    return {
      outgoing: drawOnboardingOutgoing(cardW, cardH),
      incoming: drawOnboardingIncoming(cardW, cardH, params.brandName),
      backdrop: drawDarkBackdrop(w, h, '#111b2a'),
    };
  }

  return {
    outgoing: drawAiOutgoing(cardW, cardH, params),
    incoming: drawAiIncoming(cardW, cardH),
    backdrop: drawDarkBackdrop(w, h, '#17171f'),
  };
}

export function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

export function imageToFittedCanvas(
  img: HTMLImageElement,
  targetW: number,
  targetH: number
): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(targetW, targetH);
  ctx.fillStyle = '#0e0e13';
  ctx.fillRect(0, 0, targetW, targetH);

  const imgRatio = img.width / Math.max(img.height, 1);
  const dstRatio = targetW / Math.max(targetH, 1);
  let drawW = targetW;
  let drawH = targetH;
  let dx = 0;
  let dy = 0;

  if (imgRatio > dstRatio) {
    drawW = targetH * imgRatio;
    dx = (targetW - drawW) / 2;
  } else {
    drawH = targetW / imgRatio;
    dy = (targetH - drawH) / 2;
  }

  ctx.drawImage(img, dx, dy, drawW, drawH);
  return canvas;
}
