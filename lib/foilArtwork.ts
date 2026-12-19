import type { FoilFormat, FoilParams } from './foilPresets';

export interface FoilArtworkPair {
  art: HTMLCanvasElement;
  mask: HTMLCanvasElement;
}

export function getFormatDimensions(format: FoilFormat): { w: number; h: number } {
  if (format === 'portrait') return { w: 720, h: 1000 };
  if (format === 'badge') return { w: 800, h: 800 };
  return { w: 1020, h: 642 }; // Standard ISO 1.586:1 metal bank card
}

/**
 * Generates crisp 2x resolution artwork color canvas + grayscale emboss/foil stamp mask.
 * White pixels in mask = raised stamped metallic foil catching sharp light.
 */
export function buildFoilArtwork(params: FoilParams): FoilArtworkPair {
  const { w, h } = getFormatDimensions(params.format);

  const art = document.createElement('canvas');
  art.width = w;
  art.height = h;
  const actx = art.getContext('2d')!;

  const mask = document.createElement('canvas');
  mask.width = w;
  mask.height = h;
  const mctx = mask.getContext('2d')!;

  mctx.fillStyle = '#000000';
  mctx.fillRect(0, 0, w, h);

  const title = (params.cardTitle || 'Interference').trim();
  const sub = (params.cardSubtitle || 'DEEPAK STUDIO').trim();
  const meta = (params.cardMeta || '2026').trim();

  const drawBoth = (fn: (ctx: CanvasRenderingContext2D, isMask: boolean) => void) => {
    fn(actx, false);
    fn(mctx, true);
  };

  if (params.format === 'card') {
    // Crisp minimalist metal card — optical ring mark, fine EMV chip, clean title & edition
    drawBoth((ctx, isMask) => {
      const col = isMask ? '#ffffff' : params.foilColor;
      const dim = isMask ? '#8a8a8a' : 'rgba(255,255,255,0.72)';

      // Fine hairline inner inset frame
      ctx.strokeStyle = isMask ? '#555555' : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(38, 38, w - 76, h - 76, 28);
      ctx.stroke();

      // Optical overlapping rings logo mark (top right)
      ctx.strokeStyle = col;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(w - 118, 108, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = isMask ? '#d0d0d0' : col;
      ctx.beginPath();
      ctx.arc(w - 86, 108, 28, 0, Math.PI * 2);
      ctx.stroke();

      // Title (top left)
      ctx.fillStyle = col;
      ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(title, 76, 122);

      // Machined EMV chip silhouette
      const cx = 78;
      const cy = 248;
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(cx, cy, 118, 92, 16);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + 38, cy);
      ctx.lineTo(cx + 38, cy + 92);
      ctx.moveTo(cx + 80, cy);
      ctx.lineTo(cx + 80, cy + 92);
      ctx.moveTo(cx, cy + 46);
      ctx.lineTo(cx + 38, cy + 46);
      ctx.moveTo(cx + 80, cy + 46);
      ctx.lineTo(cx + 118, cy + 46);
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(cx + 38, cy + 22, 42, 48, 8);
      ctx.stroke();

      // Subtle contactless arcs next to chip
      ctx.lineWidth = 3;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx + 148, cy + 46, i * 11, -0.75, 0.75);
        ctx.stroke();
      }

      // Bottom metadata row
      ctx.fillStyle = col;
      ctx.font = '600 26px "JetBrains Mono", monospace';
      ctx.fillText(sub, 78, h - 102);

      ctx.fillStyle = dim;
      ctx.font = '500 22px "JetBrains Mono", monospace';
      const metaW = ctx.measureText(meta).width;
      ctx.fillText(meta, w - 78 - metaW, h - 102);

      // Tiny horizontal security bar
      ctx.fillStyle = isMask ? '#9a9a9a' : col;
      ctx.fillRect(78, h - 78, 96, 3);
    });
  } else if (params.format === 'portrait') {
    // Tall editorial collector poster
    drawBoth((ctx, isMask) => {
      const col = isMask ? '#ffffff' : params.foilColor;
      const mid = isMask ? '#9c9c9c' : 'rgba(255,255,255,0.72)';

      // Outer engraved frame
      ctx.strokeStyle = isMask ? '#b0b0b0' : col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(38, 38, w - 76, h - 76, 24);
      ctx.stroke();

      // Top metadata line
      ctx.fillStyle = mid;
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText(sub, 76, 98);
      const mw = ctx.measureText(meta).width;
      ctx.fillText(meta, w - 76 - mw, 98);

      // Dramatic geometric refractive arch artwork in center
      ctx.strokeStyle = col;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(w / 2, 460, 178, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 3;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(w / 2, 460, 178 - i * 32, -Math.PI * 0.85, Math.PI * 0.85);
        ctx.stroke();
      }

      // Crosshair meridian lines
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w / 2, 232);
      ctx.lineTo(w / 2, 688);
      ctx.moveTo(132, 460);
      ctx.lineTo(w - 132, 460);
      ctx.stroke();

      // Crisp centered display title
      ctx.fillStyle = col;
      ctx.font = '800 104px "Plus Jakarta Sans", system-ui, sans-serif';
      const tw = ctx.measureText(title).width;
      const drawSize = tw > w - 120 ? Math.floor((104 * (w - 120)) / tw) : 104;
      ctx.font = `800 ${drawSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const ftw = ctx.measureText(title).width;
      ctx.fillText(title, (w - ftw) / 2, h - 134);

      // Subtle footer divider
      ctx.fillStyle = col;
      ctx.fillRect(76, h - 88, w - 152, 2.5);
    });
  } else {
    // Circular collector badge / sunburst seal
    drawBoth((ctx, isMask) => {
      const col = isMask ? '#ffffff' : params.foilColor;
      const cx = w / 2;
      const cy = h / 2;

      // Precision outer degree ticks
      ctx.strokeStyle = isMask ? '#cccccc' : col;
      for (let i = 0; i < 60; i++) {
        const ang = (i / 60) * Math.PI * 2;
        const r1 = i % 5 === 0 ? 334 : 348;
        const r2 = 368;
        ctx.lineWidth = i % 5 === 0 ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
        ctx.stroke();
      }

      // Concentric engraved rings
      ctx.strokeStyle = col;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 314, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 224, 0, Math.PI * 2);
      ctx.stroke();

      // Center optical ring mark
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx - 24, cy - 16, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 24, cy - 16, 44, 0, Math.PI * 2);
      ctx.stroke();

      // Label text inside ring
      ctx.fillStyle = col;
      ctx.font = '700 46px "Plus Jakarta Sans", system-ui, sans-serif';
      const tw = ctx.measureText(title).width;
      ctx.fillText(title, cx - tw / 2, cy + 96);

      ctx.font = '600 20px "JetBrains Mono", monospace';
      const sw = ctx.measureText(sub).width;
      ctx.fillText(sub, cx - sw / 2, cy + 140);

      const mw = ctx.measureText(meta).width;
      ctx.fillText(meta, cx - mw / 2, cy - 134);
    });
  }

  return { art, mask };
}

/**
 * Turns any user-uploaded PNG/JPG/WebP into a crisp foil + emboss relief pair
 * using image luminance so logos and posters catch authentic embossed metallic sheen.
 */
export function imageToFoilArtwork(img: HTMLImageElement, format: FoilFormat): FoilArtworkPair {
  const { w, h } = getFormatDimensions(format);

  const art = document.createElement('canvas');
  art.width = w;
  art.height = h;
  const actx = art.getContext('2d')!;

  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  actx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);

  const mask = document.createElement('canvas');
  mask.width = w;
  mask.height = h;
  const mctx = mask.getContext('2d')!;
  mctx.drawImage(art, 0, 0);

  const id = mctx.getImageData(0, 0, w, h);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.min(255, Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114));
    const boosted = Math.max(0, Math.min(255, (lum - 36) * 1.35));
    d[i] = boosted;
    d[i + 1] = boosted;
    d[i + 2] = boosted;
    d[i + 3] = 255;
  }
  mctx.putImageData(id, 0, 0);

  return { art, mask };
}
