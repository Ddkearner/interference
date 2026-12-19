import { FOIL_PATTERN_INDEX, type FoilParams } from './foilPresets';
import { FOIL_FRAG, FOIL_VERT } from './foilShaders';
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
  if (Number.isNaN(num)) return [0.7, 0.7, 0.75];
  return [
    Number((((num >> 16) & 255) / 255).toFixed(3)),
    Number((((num >> 8) & 255) / 255).toFixed(3)),
    Number(((num & 255) / 255).toFixed(3)),
  ];
}

export function buildFoilExport(
  lookName: string,
  params: FoilParams,
  brandName: string
): LibraryExportSpec {
  const safeBrand = (brandName || 'Deepak').trim();
  const slug = lookName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'foil-card';
  const patIdx = FOIL_PATTERN_INDEX[params.pattern];
  const baseRgb = hexToRgbArray(params.baseColor);
  const foilRgb = hexToRgbArray(params.foilColor);
  const dims =
    params.format === 'portrait'
      ? { w: 360, h: 500, r: 22 }
      : params.format === 'badge'
        ? { w: 380, h: 380, r: 999 }
        : { w: 490, h: 308, r: 22 };

  const reactCode = `'use client';

// ${lookName} — Real WebGL2 Thin-Film Foil & Holo Card
// Created with Interference by ${safeBrand}
// Zero external dependencies. Supports pointer tilt and embossed title/subtitle.

import { useEffect, useRef } from 'react';

const VERT = ${JSON.stringify(FOIL_VERT)};
const FRAG = ${JSON.stringify(FOIL_FRAG)};

export interface HoloFoilCardProps {
  title?: string;
  subtitle?: string;
  meta?: string;
  className?: string;
}

export function HoloFoilCard({
  title = ${JSON.stringify(params.cardTitle)},
  subtitle = ${JSON.stringify(params.cardSubtitle)},
  meta = ${JSON.stringify(params.cardMeta)},
  className = '',
}: HoloFoilCardProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    gl.useProgram(program);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const makeTex = (isMask: boolean) => {
      const c = document.createElement('canvas');
      c.width = ${dims.w * 2}; c.height = ${dims.h * 2};
      const ctx = c.getContext('2d')!;
      if (isMask) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height); }
      const col = isMask ? '#fff' : ${JSON.stringify(params.foilColor)};
      ctx.strokeStyle = col; ctx.fillStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(36, 36, c.width - 72, c.height - 72, ${dims.r === 999 ? 999 : 28}); ctx.stroke();
      ctx.font = '700 64px system-ui, sans-serif';
      ctx.fillText(title, 76, 130);
      ctx.font = '600 28px ui-monospace, monospace';
      ctx.fillText(subtitle, 76, c.height - 96);
      const mw = ctx.measureText(meta).width;
      ctx.fillText(meta, c.width - 76 - mw, c.height - 96);
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    };

    const artTex = makeTex(false);
    const maskTex = makeTex(true);
    const u = (n: string) => gl.getUniformLocation(program, n);
    let tx = 0, ty = 0, cx = 0, cy = 0, active = false, t = 0, raf = 0, last = performance.now();

    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      active = true;
      tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    };
    const onLeave = () => { active = false; };
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerleave', onLeave);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      if (!active) { tx = Math.sin(t * 0.7) * 0.55; ty = Math.cos(t * 0.55) * 0.42; }
      cx += (tx - cx) * 0.1; cy += (ty - cy) * 0.1;
      wrap.style.transform = \`perspective(1100px) rotateX(\${(-cy * ${params.tiltStrength}).toFixed(2)}deg) rotateY(\${(cx * ${params.tiltStrength}).toFixed(2)}deg)\`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, artTex); gl.uniform1i(u('uArtTex'), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.uniform1i(u('uMaskTex'), 1);
      gl.uniform2f(u('uResolution'), canvas.width, canvas.height);
      gl.uniform2f(u('uTilt'), cx, cy);
      gl.uniform1f(u('uTime'), t);
      gl.uniform1i(u('uPattern'), ${patIdx});
      gl.uniform3f(u('uBaseColor'), ${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]});
      gl.uniform3f(u('uFoilColor'), ${foilRgb[0]}, ${foilRgb[1]}, ${foilRgb[2]});
      gl.uniform1f(u('uMetalness'), ${(params.metalness / 100).toFixed(3)});
      gl.uniform1f(u('uIridescence'), ${(params.iridescence / 100).toFixed(3)});
      gl.uniform1f(u('uFilmThickness'), ${params.filmThickness.toFixed(1)});
      gl.uniform1f(u('uAnisotropy'), ${(params.anisotropy / 100).toFixed(3)});
      gl.uniform1f(u('uEmboss'), ${(params.embossDepth / 100).toFixed(3)});
      gl.uniform1f(u('uGlare'), ${(params.glare / 100).toFixed(3)});
      gl.uniform1f(u('uRoughness'), ${(params.roughness / 100).toFixed(3)});
      gl.uniform1f(u('uPatternScale'), ${(params.patternScale / 100).toFixed(3)});
      gl.uniform1f(u('uRimCatch'), ${(params.rimCatch / 100).toFixed(3)});
      gl.uniform1f(u('uInvertFoil'), ${params.invertArtFoil ? '1.0' : '0.0'});
      gl.uniform1f(u('uCornerRadius'), 0.05);
      gl.uniform1f(u('uIsBadge'), ${params.format === 'badge' ? '1.0' : '0.0'});
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
    };
  }, [title, subtitle, meta]);

  return (
    <div
      ref={wrapRef}
      className={\`overflow-hidden shadow-2xl will-change-transform \${className}\`}
      style={{ width: ${dims.w}, height: ${dims.h}, borderRadius: ${dims.r} }}
    >
      <canvas ref={canvasRef} width={${dims.w * 2}} height={${dims.h * 2}} className="w-full h-full block" />
    </div>
  );
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${lookName} — Interference by ${safeBrand}</title>
<style>
  html, body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #09090d; overflow: hidden; font-family: system-ui, sans-serif; }
  .card { width: min(${dims.w}px, 88vw); aspect-ratio: ${dims.w} / ${dims.h}; border-radius: ${dims.r}px; overflow: hidden; box-shadow: 0 38px 90px rgba(0,0,0,0.68); will-change: transform; }
  canvas { width: 100%; height: 100%; display: block; }
</style>
</head>
<body>
<div class="card" id="card"><canvas id="gl" width="${dims.w * 2}" height="${dims.h * 2}"></canvas></div>
<script>
const VERT = ${JSON.stringify(FOIL_VERT)};
const FRAG = ${JSON.stringify(FOIL_FRAG)};
const card = document.getElementById('card');
const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
const program = gl.createProgram();
gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
gl.linkProgram(program);
gl.useProgram(program);
const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
const loc = gl.getAttribLocation(program, 'aPosition'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

function makeTex(isMask) {
  const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
  const ctx = c.getContext('2d');
  if (isMask) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height); }
  const col = isMask ? '#fff' : ${JSON.stringify(params.foilColor)};
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(36, 36, c.width - 72, c.height - 72, ${dims.r === 999 ? 999 : 28}); ctx.stroke();
  ctx.font = '700 64px system-ui, sans-serif'; ctx.fillText(${JSON.stringify(params.cardTitle)}, 76, 130);
  ctx.font = '600 28px ui-monospace, monospace'; ctx.fillText(${JSON.stringify(params.cardSubtitle)}, 76, c.height - 96);
  const mw = ctx.measureText(${JSON.stringify(params.cardMeta)}).width; ctx.fillText(${JSON.stringify(params.cardMeta)}, c.width - 76 - mw, c.height - 96);
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return t;
}
const artTex = makeTex(false), maskTex = makeTex(true);
const u = n => gl.getUniformLocation(program, n);
let tx = 0, ty = 0, cx = 0, cy = 0, active = false, t = 0, last = performance.now();
addEventListener('pointermove', e => { active = true; tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; });
addEventListener('pointerleave', () => active = false);
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
  if (!active) { tx = Math.sin(t * 0.7) * 0.55; ty = Math.cos(t * 0.55) * 0.42; }
  cx += (tx - cx) * 0.1; cy += (ty - cy) * 0.1;
  card.style.transform = \`perspective(1100px) rotateX(\${(-cy * ${params.tiltStrength}).toFixed(2)}deg) rotateY(\${(cx * ${params.tiltStrength}).toFixed(2)}deg)\`;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, artTex); gl.uniform1i(u('uArtTex'), 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.uniform1i(u('uMaskTex'), 1);
  gl.uniform2f(u('uResolution'), canvas.width, canvas.height);
  gl.uniform2f(u('uTilt'), cx, cy);
  gl.uniform1f(u('uTime'), t);
  gl.uniform1i(u('uPattern'), ${patIdx});
  gl.uniform3f(u('uBaseColor'), ${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]});
  gl.uniform3f(u('uFoilColor'), ${foilRgb[0]}, ${foilRgb[1]}, ${foilRgb[2]});
  gl.uniform1f(u('uMetalness'), ${(params.metalness / 100).toFixed(3)});
  gl.uniform1f(u('uIridescence'), ${(params.iridescence / 100).toFixed(3)});
  gl.uniform1f(u('uFilmThickness'), ${params.filmThickness.toFixed(1)});
  gl.uniform1f(u('uAnisotropy'), ${(params.anisotropy / 100).toFixed(3)});
  gl.uniform1f(u('uEmboss'), ${(params.embossDepth / 100).toFixed(3)});
  gl.uniform1f(u('uGlare'), ${(params.glare / 100).toFixed(3)});
  gl.uniform1f(u('uRoughness'), ${(params.roughness / 100).toFixed(3)});
  gl.uniform1f(u('uPatternScale'), ${(params.patternScale / 100).toFixed(3)});
  gl.uniform1f(u('uRimCatch'), ${(params.rimCatch / 100).toFixed(3)});
  gl.uniform1f(u('uInvertFoil'), ${params.invertArtFoil ? '1.0' : '0.0'});
  gl.uniform1f(u('uCornerRadius'), 0.05);
  gl.uniform1f(u('uIsBadge'), ${params.format === 'badge' ? '1.0' : '0.0'});
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;

  return {
    id: `foil-${slug}`,
    category: 'micro-interactions',
    title: lookName,
    subtitle: `Real WebGL2 ${params.pattern} foil & thin-film shader (metalness ${params.metalness}%, iridescence ${params.iridescence}%, ${params.filmThickness}nm film).`,
    brandName: safeBrand,
    settings: {
      format: params.format,
      pattern: params.pattern,
      metalness: params.metalness,
      iridescence: params.iridescence,
      filmThickness: `${params.filmThickness}nm`,
      anisotropy: params.anisotropy,
      embossDepth: params.embossDepth,
      glare: params.glare,
      roughness: params.roughness,
      baseColor: params.baseColor,
      foilColor: params.foilColor,
    },
    htmlCode,
    reactCode,
  };
}
