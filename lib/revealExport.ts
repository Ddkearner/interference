import type { LibraryExportSpec } from './libraryCodeGenerator';
import { REVEAL_EFFECT_INDEX, type RevealParams } from './revealPresets';
import { REVEAL_FRAG, REVEAL_VERT } from './revealShaders';

function hexToRgbArray(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, 'f').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [1, 1, 1];
  return [
    Number((((num >> 16) & 255) / 255).toFixed(3)),
    Number((((num >> 8) & 255) / 255).toFixed(3)),
    Number(((num & 255) / 255).toFixed(3)),
  ];
}

export function buildRevealExport(
  lookName: string,
  params: RevealParams,
  brandName: string
): LibraryExportSpec {
  const safeBrand = (brandName || 'Deepak').trim();
  const slug = lookName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'optical-reveal';
  const fxIdx = REVEAL_EFFECT_INDEX[params.effect];
  const accRgb = hexToRgbArray(params.accentColor);
  const angleRad = ((params.angle * Math.PI) / 180).toFixed(4);

  const reactCode = `'use client';

// ${lookName} — Real WebGL2 Optical Image Reveal Transition
// Created with Interference by ${safeBrand}
// Zero external dependencies. Pass any two image URLs and click to reveal.

import { useEffect, useRef } from 'react';

const VERT = ${JSON.stringify(REVEAL_VERT)};
const FRAG = ${JSON.stringify(REVEAL_FRAG)};

export interface OpticalRevealProps {
  fromSrc?: string;
  toSrc?: string;
  className?: string;
}

export function OpticalReveal({ fromSrc, toSrc, className = '' }: OpticalRevealProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) return;

    const comp = (t: number, s: string) => { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
    const program = gl.createProgram()!;
    gl.attachShader(program, comp(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, comp(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    gl.useProgram(program);

    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const makeCard = (bg: string, fg: string, title: string, accent: string) => {
      const c = document.createElement('canvas'); c.width = 1280; c.height = 800;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.roundRect(760, 180, 400, 440, 24); ctx.fill();
      ctx.fillStyle = fg; ctx.font = '800 120px system-ui,sans-serif'; ctx.fillText(title, 90, 440);
      return c;
    };

    const upload = (slot: number, src: HTMLCanvasElement | HTMLImageElement) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + slot);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    };

    upload(0, makeCard('#f4f1ec', '#111115', 'Before', '#e04826'));
    upload(1, makeCard('#0d0f16', '#f5f5f7', 'After', '#0ea5e9'));

    const loadImg = (url: string, slot: number) => {
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => upload(slot, img);
      img.src = url;
    };
    if (fromSrc) loadImg(fromSrc, 0);
    if (toSrc) loadImg(toSrc, 1);

    const u = (n: string) => gl.getUniformLocation(program, n);
    let target = 1, cur = 0, ox = 0.5, oy = 0.5, raf = 0, last = performance.now();
    const onClick = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      ox = (e.clientX - r.left) / r.width; oy = (e.clientY - r.top) / r.height;
      target = target > 0.5 ? 0 : 1;
    };
    canvas.addEventListener('click', onClick);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const step = dt / ${params.duration.toFixed(2)};
      cur = target > cur ? Math.min(target, cur + step) : Math.max(target, cur - step);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1i(u('uFrom'), 0); gl.uniform1i(u('uTo'), 1);
      gl.uniform2f(u('uResolution'), canvas.width, canvas.height);
      gl.uniform2f(u('uFromSize'), 1280, 800); gl.uniform2f(u('uToSize'), 1280, 800);
      gl.uniform1f(u('uProgress'), cur);
      gl.uniform1i(u('uEffect'), ${fxIdx});
      gl.uniform1f(u('uAngle'), ${angleRad});
      gl.uniform1f(u('uCellSize'), ${params.cellSize.toFixed(1)});
      gl.uniform1f(u('uStrength'), ${(params.strength / 100).toFixed(3)});
      gl.uniform1f(u('uSoftness'), ${(params.softness / 100).toFixed(3)});
      gl.uniform3f(u('uAccent'), ${accRgb[0]}, ${accRgb[1]}, ${accRgb[2]});
      gl.uniform2f(u('uOrigin'), ox, oy);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); canvas.removeEventListener('click', onClick); };
  }, [fromSrc, toSrc]);

  return <canvas ref={canvasRef} width={1280} height={800} className={\`w-full h-auto block rounded-2xl cursor-pointer \${className}\`} />;
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${lookName} — Interference by ${safeBrand}</title>
<style>
  html,body{margin:0;min-height:100vh;display:grid;place-items:center;background:#09090d;font-family:system-ui,sans-serif;padding:24px}
  .wrap{display:flex;flex-direction:column;align-items:center;gap:14px;width:min(960px,100%)}
  canvas{width:100%;aspect-ratio:16/10;display:block;border-radius:18px;cursor:pointer;border:1px solid rgba(255,255,255,.1)}
  button{padding:10px 22px;border-radius:999px;border:none;background:#f5f5f7;color:#09090d;font-weight:700;cursor:pointer}
</style>
</head>
<body>
<div class="wrap"><canvas id="gl" width="1280" height="800"></canvas><button id="swap">Swap Images</button></div>
<script>
const VERT = ${JSON.stringify(REVEAL_VERT)};
const FRAG = ${JSON.stringify(REVEAL_FRAG)};
const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
const comp = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
const program = gl.createProgram();
gl.attachShader(program, comp(gl.VERTEX_SHADER, VERT));
gl.attachShader(program, comp(gl.FRAGMENT_SHADER, FRAG));
gl.linkProgram(program); gl.useProgram(program);
const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(program, 'aPosition'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
const mk = (bg, fg, title, acc) => { const c = document.createElement('canvas'); c.width = 1280; c.height = 800; const ctx = c.getContext('2d'); ctx.fillStyle = bg; ctx.fillRect(0,0,1280,800); ctx.fillStyle = acc; ctx.beginPath(); ctx.roundRect(760,180,400,440,24); ctx.fill(); ctx.fillStyle = fg; ctx.font = '800 120px system-ui,sans-serif'; ctx.fillText(title,90,440); return c; };
const up = (slot, src) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR); };
up(0, mk('#f4f1ec','#111115','Before','#e04826'));
up(1, mk('#0d0f16','#f5f5f7','After','#0ea5e9'));
const u = n => gl.getUniformLocation(program, n);
let target = 1, cur = 0, ox = 0.5, oy = 0.5, last = performance.now();
const flip = () => { target = target > 0.5 ? 0 : 1; };
canvas.onclick = e => { const r = canvas.getBoundingClientRect(); ox = (e.clientX-r.left)/r.width; oy = (e.clientY-r.top)/r.height; flip(); };
swap.onclick = flip;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const step = dt / ${params.duration.toFixed(2)};
  cur = target > cur ? Math.min(target, cur + step) : Math.max(target, cur - step);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform1i(u('uFrom'), 0); gl.uniform1i(u('uTo'), 1);
  gl.uniform2f(u('uResolution'), canvas.width, canvas.height);
  gl.uniform2f(u('uFromSize'), 1280, 800); gl.uniform2f(u('uToSize'), 1280, 800);
  gl.uniform1f(u('uProgress'), cur);
  gl.uniform1i(u('uEffect'), ${fxIdx});
  gl.uniform1f(u('uAngle'), ${angleRad});
  gl.uniform1f(u('uCellSize'), ${params.cellSize.toFixed(1)});
  gl.uniform1f(u('uStrength'), ${(params.strength / 100).toFixed(3)});
  gl.uniform1f(u('uSoftness'), ${(params.softness / 100).toFixed(3)});
  gl.uniform3f(u('uAccent'), ${accRgb[0]}, ${accRgb[1]}, ${accRgb[2]});
  gl.uniform2f(u('uOrigin'), ox, oy);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;

  return {
    id: `reveal-${slug}`,
    category: 'state-morphs',
    title: lookName,
    subtitle: `Real WebGL2 ${params.effect} image transition (${params.duration.toFixed(2)}s, ${params.easing}, angle ${params.angle}°).`,
    brandName: safeBrand,
    settings: {
      effect: params.effect,
      duration: `${params.duration.toFixed(2)}s`,
      easing: params.easing,
      angle: `${params.angle}°`,
      cellSize: params.cellSize,
      strength: params.strength,
      softness: params.softness,
      accentColor: params.accentColor,
    },
    htmlCode,
    reactCode,
  };
}
