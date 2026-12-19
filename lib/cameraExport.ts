import { FLARE_TONE_INDEX, type CameraParams } from './cameraPresets';
import { CAMERA_FRAG, CAMERA_VERT } from './cameraShaders';
import type { LibraryExportSpec } from './libraryCodeGenerator';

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
  if (Number.isNaN(num)) return [1, 0.25, 0.08];
  return [
    Number((((num >> 16) & 255) / 255).toFixed(3)),
    Number((((num >> 8) & 255) / 255).toFixed(3)),
    Number(((num & 255) / 255).toFixed(3)),
  ];
}

export function buildCameraExport(
  lookName: string,
  params: CameraParams,
  brandName: string
): LibraryExportSpec {
  const safeBrand = (brandName || 'Deepak').trim();
  const slug =
    lookName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'camera-optics';
  const [hr, hg, hb] = hexToRgbArray(params.halationColor);
  const flareIdx = FLARE_TONE_INDEX[params.flareTone];

  const reactCode = `'use client';

// ${lookName} — Real WebGL2 Camera & Film Optics Overlay
// Created with Interference by ${safeBrand}
// Zero external dependencies. Pass any image URL and move pointer to track light/focus.

import { useEffect, useRef } from 'react';

const VERT = ${JSON.stringify(CAMERA_VERT)};
const FRAG = ${JSON.stringify(CAMERA_FRAG)};

export interface CameraOpticsProps {
  src?: string;
  className?: string;
}

export function CameraOptics({ src, className = '' }: CameraOpticsProps) {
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

    let imgW = 1280, imgH = 800;
    const tex = gl.createTexture()!;
    const upload = (source: HTMLCanvasElement | HTMLImageElement) => {
      imgW = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
      imgH = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    };

    const makeFallback = () => {
      const c = document.createElement('canvas'); c.width = 1280; c.height = 800;
      const ctx = c.getContext('2d')!;
      const bg = ctx.createLinearGradient(0, 0, 1280, 800);
      bg.addColorStop(0, '#090d16'); bg.addColorStop(0.55, '#192235'); bg.addColorStop(1, '#09090d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 800);
      const glow = ctx.createRadialGradient(840, 310, 18, 840, 310, 220);
      glow.addColorStop(0, '#ffffff'); glow.addColorStop(0.35, '#ffe3b3'); glow.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(840, 310, 220, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.font = '700 108px system-ui,sans-serif'; ctx.fillText('Optics', 110, 440);
      return c;
    };

    upload(makeFallback());
    if (src) {
      const img = new Image(); img.crossOrigin = 'anonymous';
      img.onload = () => upload(img);
      img.src = src;
    }

    const u = (n: string) => gl.getUniformLocation(program, n);
    let tx = 0.56, ty = 0.42, fx = 0.56, fy = 0.42, raf = 0, t0 = performance.now();
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      tx = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width));
      ty = Math.max(0.05, Math.min(0.95, (e.clientY - r.top) / r.height));
    };
    canvas.addEventListener('pointermove', onMove);

    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      fx += (tx - fx) * 0.12; fy += (ty - fy) * 0.12;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(u('uImage'), 0);
      gl.uniform2f(u('uResolution'), canvas.width, canvas.height);
      gl.uniform2f(u('uImageSize'), imgW, imgH);
      gl.uniform2f(u('uFocusPos'), fx, fy);
      gl.uniform1f(u('uTime'), ${params.animate ? 't' : '0'});
      gl.uniform1f(u('uDistortion'), ${(params.distortion / 100).toFixed(3)});
      gl.uniform1f(u('uChromatic'), ${(params.chromatic / 100).toFixed(3)});
      gl.uniform1f(u('uFieldBlur'), ${(params.fieldBlur / 100).toFixed(3)});
      gl.uniform1f(u('uVignette'), ${(params.vignette / 100).toFixed(3)});
      gl.uniform1f(u('uHalation'), ${(params.halation / 100).toFixed(3)});
      gl.uniform1f(u('uHalationThreshold'), ${(params.halationThreshold / 100).toFixed(3)});
      gl.uniform3f(u('uHalationColor'), ${hr}, ${hg}, ${hb});
      gl.uniform1f(u('uAnamorphic'), ${(params.anamorphic / 100).toFixed(3)});
      gl.uniform1f(u('uGhostFlare'), ${(params.ghostFlare / 100).toFixed(3)});
      gl.uniform1i(u('uFlareTone'), ${flareIdx});
      gl.uniform1f(u('uGrain'), ${(params.grain / 100).toFixed(3)});
      gl.uniform1f(u('uGateWeave'), ${(params.gateWeave / 100).toFixed(3)});
      gl.uniform1f(u('uFilmTone'), ${(params.filmTone / 100).toFixed(3)});
      gl.uniform1f(u('uWarmth'), ${(params.warmth / 50).toFixed(3)});
      gl.uniform1f(u('uMonochrome'), ${(params.monochrome / 100).toFixed(3)});
      gl.uniform1f(u('uLightLeak'), ${(params.lightLeak / 100).toFixed(3)});
      gl.uniform1i(u('uSplitPrism'), ${params.splitPrism ? 1 : 0});
      gl.uniform1f(u('uFocusError'), ${(params.focusError / 100).toFixed(3)});
      gl.uniform1f(u('uPrismSize'), ${(params.prismSize / 100).toFixed(3)});
      gl.uniform1i(u('uReticle'), ${params.reticle ? 1 : 0});
      gl.uniform1i(u('uBypass'), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); canvas.removeEventListener('pointermove', onMove); };
  }, [src]);

  return <canvas ref={canvasRef} width={1280} height={800} className={\`w-full h-auto block rounded-2xl \${className}\`} />;
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${lookName} — Interference by ${safeBrand}</title>
<style>
  html,body{margin:0;min-height:100vh;display:grid;place-items:center;background:#09090d;font-family:system-ui,sans-serif;padding:24px}
  canvas{width:min(960px,100%);aspect-ratio:16/10;display:block;border-radius:18px;border:1px solid rgba(255,255,255,.1)}
</style>
</head>
<body>
<canvas id="gl" width="1280" height="800"></canvas>
<script>
const VERT = ${JSON.stringify(CAMERA_VERT)};
const FRAG = ${JSON.stringify(CAMERA_FRAG)};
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
const mk = () => { const c = document.createElement('canvas'); c.width = 1280; c.height = 800; const ctx = c.getContext('2d'); const bg = ctx.createLinearGradient(0,0,1280,800); bg.addColorStop(0,'#090d16'); bg.addColorStop(0.55,'#192235'); bg.addColorStop(1,'#09090d'); ctx.fillStyle = bg; ctx.fillRect(0,0,1280,800); const g = ctx.createRadialGradient(840,310,18,840,310,220); g.addColorStop(0,'#fff'); g.addColorStop(0.35,'#ffe3b3'); g.addColorStop(1,'rgba(255,180,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(840,310,220,0,Math.PI*2); ctx.fill(); ctx.fillStyle = '#f8fafc'; ctx.font = '700 108px system-ui,sans-serif'; ctx.fillText('Optics',110,440); return c; };
const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mk()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
const u = n => gl.getUniformLocation(program, n);
let tx = 0.56, ty = 0.42, fx = 0.56, fy = 0.42, t0 = performance.now();
canvas.onpointermove = e => { const r = canvas.getBoundingClientRect(); tx = Math.max(0.05, Math.min(0.95, (e.clientX-r.left)/r.width)); ty = Math.max(0.05, Math.min(0.95, (e.clientY-r.top)/r.height)); };
function loop(now) {
  const t = (now - t0) / 1000;
  fx += (tx - fx) * 0.12; fy += (ty - fy) * 0.12;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform1i(u('uImage'), 0);
  gl.uniform2f(u('uResolution'), canvas.width, canvas.height);
  gl.uniform2f(u('uImageSize'), 1280, 800);
  gl.uniform2f(u('uFocusPos'), fx, fy);
  gl.uniform1f(u('uTime'), ${params.animate ? 't' : '0'});
  gl.uniform1f(u('uDistortion'), ${(params.distortion / 100).toFixed(3)});
  gl.uniform1f(u('uChromatic'), ${(params.chromatic / 100).toFixed(3)});
  gl.uniform1f(u('uFieldBlur'), ${(params.fieldBlur / 100).toFixed(3)});
  gl.uniform1f(u('uVignette'), ${(params.vignette / 100).toFixed(3)});
  gl.uniform1f(u('uHalation'), ${(params.halation / 100).toFixed(3)});
  gl.uniform1f(u('uHalationThreshold'), ${(params.halationThreshold / 100).toFixed(3)});
  gl.uniform3f(u('uHalationColor'), ${hr}, ${hg}, ${hb});
  gl.uniform1f(u('uAnamorphic'), ${(params.anamorphic / 100).toFixed(3)});
  gl.uniform1f(u('uGhostFlare'), ${(params.ghostFlare / 100).toFixed(3)});
  gl.uniform1i(u('uFlareTone'), ${flareIdx});
  gl.uniform1f(u('uGrain'), ${(params.grain / 100).toFixed(3)});
  gl.uniform1f(u('uGateWeave'), ${(params.gateWeave / 100).toFixed(3)});
  gl.uniform1f(u('uFilmTone'), ${(params.filmTone / 100).toFixed(3)});
  gl.uniform1f(u('uWarmth'), ${(params.warmth / 50).toFixed(3)});
  gl.uniform1f(u('uMonochrome'), ${(params.monochrome / 100).toFixed(3)});
  gl.uniform1f(u('uLightLeak'), ${(params.lightLeak / 100).toFixed(3)});
  gl.uniform1i(u('uSplitPrism'), ${params.splitPrism ? 1 : 0});
  gl.uniform1f(u('uFocusError'), ${(params.focusError / 100).toFixed(3)});
  gl.uniform1f(u('uPrismSize'), ${(params.prismSize / 100).toFixed(3)});
  gl.uniform1i(u('uReticle'), ${params.reticle ? 1 : 0});
  gl.uniform1i(u('uBypass'), 0);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;

  return {
    id: `camera-${slug}`,
    category: 'camera-optics',
    title: lookName,
    subtitle: `WebGL2 lens-physics overlay (${params.distortion > 0 ? 'barrel' : params.distortion < 0 ? 'pincushion' : 'flat'}, halation ${params.halation}%, anamorphic ${params.anamorphic}%, grain ${params.grain}%).`,
    brandName: safeBrand,
    settings: {
      distortion: params.distortion,
      chromatic: params.chromatic,
      halation: params.halation,
      anamorphic: params.anamorphic,
      ghostFlare: params.ghostFlare,
      flareTone: params.flareTone,
      vignette: params.vignette,
      grain: params.grain,
      splitPrism: params.splitPrism,
      focusError: params.focusError,
    },
    htmlCode,
    reactCode,
  };
}
