import type { LibraryExportSpec } from './libraryCodeGenerator';
import { GLASS_PROFILE_INDEX, type GlassParams } from './liquidGlassPresets';
import { GLASS_FRAG, GLASS_VERT } from './liquidGlassShaders';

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

export function buildLiquidGlassExport(
  lookName: string,
  params: GlassParams,
  brandName: string
): LibraryExportSpec {
  const safeBrand = (brandName || 'Deepak').trim();
  const profileIdx = GLASS_PROFILE_INDEX[params.profile];
  const rgb = hexToRgbArray(params.tintColor);
  const slug = lookName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'liquid-glass';

  const reactCode = `'use client';

// ${lookName} — Real WebGL2 Optical Refraction Lens
// Created with Interference by ${safeBrand}
// Zero external dependencies. Pass any image URL as backgroundSrc.

import { useEffect, useRef } from 'react';

const VERT = ${JSON.stringify(GLASS_VERT)};
const FRAG = ${JSON.stringify(GLASS_FRAG)};

export interface LiquidGlassLensProps {
  backgroundSrc?: string;
  className?: string;
}

export function LiquidGlassLens({ backgroundSrc, className = '' }: LiquidGlassLensProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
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

    const tex = gl.createTexture();
    let texW = 1600, texH = 900;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const drawFallbackScene = () => {
      const c = document.createElement('canvas');
      c.width = 1600; c.height = 900;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#f4f1ec'; ctx.fillRect(0, 0, 1600, 900);
      ctx.strokeStyle = 'rgba(20,20,24,0.08)'; ctx.lineWidth = 1.5;
      for (let x = 0; x < 1600; x += 100) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 900); ctx.stroke(); }
      for (let y = 0; y < 900; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1600, y); ctx.stroke(); }
      ctx.fillStyle = '#e04826'; ctx.beginPath(); ctx.roundRect(1040, 180, 440, 340, 24); ctx.fill();
      ctx.fillStyle = '#111115'; ctx.font = '800 124px system-ui,sans-serif';
      ctx.fillText('Clear glass,', 90, 340); ctx.fillText('real bending.', 90, 480);
      ctx.fillStyle = '#ffffff'; ctx.font = '700 88px system-ui,sans-serif'; ctx.fillText('${params.ior.toFixed(2)}', 1090, 350);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
    };

    if (backgroundSrc) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        texW = img.naturalWidth; texH = img.naturalHeight;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
      };
      img.onerror = drawFallbackScene;
      img.src = backgroundSrc;
    } else {
      drawFallbackScene();
    }

    const u = (n: string) => gl.getUniformLocation(program, n);
    let tx = 0.5, ty = 0.5, cx = 0.5, cy = 0.5;
    let rippleX = 0.5, rippleY = 0.5, rippleAge = 9;
    let raf = 0, last = performance.now(), t = 0;

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width;
      ty = (e.clientY - r.top) / r.height;
    };
    const onDown = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      rippleX = (e.clientX - r.left) / r.width;
      rippleY = (e.clientY - r.top) / r.height;
      rippleAge = 0;
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; t += dt; rippleAge += dt;
      cx += (tx - cx) * 0.14; cy += (ty - cy) * 0.14;
      const w = canvas.width, h = canvas.height, s = w / 1280;
      gl.viewport(0, 0, w, h);
      gl.uniform1i(u('uBg'), 0);
      gl.uniform2f(u('uResolution'), w, h);
      gl.uniform2f(u('uTexSize'), texW, texH);
      gl.uniform2f(u('uCenter'), cx * w, cy * h);
      gl.uniform2f(u('uHalfSize'), ${(params.width * 0.5).toFixed(1)} * s, ${(params.height * 0.5).toFixed(1)} * s);
      gl.uniform1f(u('uRadius'), ${params.cornerRadius.toFixed(1)} * s);
      gl.uniform1i(u('uProfile'), ${profileIdx});
      gl.uniform1f(u('uIor'), ${params.ior.toFixed(2)});
      gl.uniform1f(u('uBezel'), ${params.bezelWidth.toFixed(1)} * s);
      gl.uniform1f(u('uRefraction'), ${(params.refraction / 100).toFixed(3)});
      gl.uniform1f(u('uZoom'), ${params.zoom.toFixed(2)});
      gl.uniform1f(u('uDispersion'), ${(params.dispersion / 100).toFixed(3)});
      gl.uniform1f(u('uFrost'), ${params.frost.toFixed(1)} * s);
      gl.uniform1f(u('uSpecular'), ${(params.specular / 100).toFixed(3)});
      gl.uniform1f(u('uRimGlow'), ${(params.rimGlow / 100).toFixed(3)});
      gl.uniform1f(u('uShadow'), ${(params.shadow / 100).toFixed(3)});
      gl.uniform3f(u('uTint'), ${rgb[0]}, ${rgb[1]}, ${rgb[2]});
      gl.uniform1f(u('uTintAmount'), ${(params.tintAmount / 100).toFixed(3)});
      gl.uniform1f(u('uDichroic'), ${(params.dichroic / 100).toFixed(3)});
      gl.uniform1f(u('uRibCount'), ${params.ribCount.toFixed(1)});
      gl.uniform1f(u('uRippleMotion'), ${(params.rippleMotion / 100).toFixed(3)});
      gl.uniform1f(u('uTime'), t);
      gl.uniform2f(u('uRippleCenter'), rippleX * w, rippleY * h);
      gl.uniform1f(u('uRippleAge'), rippleAge);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
    };
  }, [backgroundSrc]);

  return <canvas ref={canvasRef} className={\`w-full h-[540px] block rounded-2xl cursor-none \${className}\`} />;
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${lookName} — Interference by ${safeBrand}</title>
<style>
  html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: #09090c; font-family: system-ui, sans-serif; }
  canvas { width: 100vw; height: 100vh; display: block; cursor: none; }
</style>
</head>
<body>
<canvas id="gl"></canvas>
<script>
const VERT = ${JSON.stringify(GLASS_VERT)};
const FRAG = ${JSON.stringify(GLASS_FRAG)};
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

// Crisp high-contrast Swiss layout scene rendered into WebGL texture
const sc = document.createElement('canvas'); sc.width = 1600; sc.height = 900;
const ctx = sc.getContext('2d');
ctx.fillStyle = '#f4f1ec'; ctx.fillRect(0, 0, 1600, 900);
ctx.strokeStyle = 'rgba(20,20,24,0.08)'; ctx.lineWidth = 1.5;
for (let x = 0; x < 1600; x += 100) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 900); ctx.stroke(); }
for (let y = 0; y < 900; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1600, y); ctx.stroke(); }
ctx.fillStyle = '#e04826'; ctx.beginPath(); ctx.roundRect(1040, 180, 440, 340, 24); ctx.fill();
ctx.fillStyle = '#111115'; ctx.font = '800 124px system-ui,sans-serif';
ctx.fillText('Clear glass,', 90, 340); ctx.fillText('real bending.', 90, 480);
ctx.fillStyle = '#5c5c66'; ctx.font = '500 28px system-ui,sans-serif';
ctx.fillText('Real Snell\\'s Law refraction — zero frosted blur smear. Click to ripple.', 94, 560);
ctx.fillStyle = '#ffffff'; ctx.font = '700 88px system-ui,sans-serif'; ctx.fillText('${params.ior.toFixed(2)}', 1090, 350);

const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sc);
gl.generateMipmap(gl.TEXTURE_2D);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

const u = n => gl.getUniformLocation(program, n);
let tx = 0.5, ty = 0.5, cx = 0.5, cy = 0.5, rx = 0.5, ry = 0.5, ra = 9, last = performance.now(), t = 0;
addEventListener('pointermove', e => { tx = e.clientX / innerWidth; ty = e.clientY / innerHeight; });
addEventListener('pointerdown', e => { rx = e.clientX / innerWidth; ry = e.clientY / innerHeight; ra = 0; });
const rs = () => { const d = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * d; canvas.height = innerHeight * d; };
rs(); addEventListener('resize', rs);

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; ra += dt;
  cx += (tx - cx) * 0.14; cy += (ty - cy) * 0.14;
  const w = canvas.width, h = canvas.height, s = w / 1280;
  gl.viewport(0, 0, w, h);
  gl.uniform1i(u('uBg'), 0);
  gl.uniform2f(u('uResolution'), w, h);
  gl.uniform2f(u('uTexSize'), 1600, 900);
  gl.uniform2f(u('uCenter'), cx * w, cy * h);
  gl.uniform2f(u('uHalfSize'), ${(params.width * 0.5).toFixed(1)} * s, ${(params.height * 0.5).toFixed(1)} * s);
  gl.uniform1f(u('uRadius'), ${params.cornerRadius.toFixed(1)} * s);
  gl.uniform1i(u('uProfile'), ${profileIdx});
  gl.uniform1f(u('uIor'), ${params.ior.toFixed(2)});
  gl.uniform1f(u('uBezel'), ${params.bezelWidth.toFixed(1)} * s);
  gl.uniform1f(u('uRefraction'), ${(params.refraction / 100).toFixed(3)});
  gl.uniform1f(u('uZoom'), ${params.zoom.toFixed(2)});
  gl.uniform1f(u('uDispersion'), ${(params.dispersion / 100).toFixed(3)});
  gl.uniform1f(u('uFrost'), ${params.frost.toFixed(1)} * s);
  gl.uniform1f(u('uSpecular'), ${(params.specular / 100).toFixed(3)});
  gl.uniform1f(u('uRimGlow'), ${(params.rimGlow / 100).toFixed(3)});
  gl.uniform1f(u('uShadow'), ${(params.shadow / 100).toFixed(3)});
  gl.uniform3f(u('uTint'), ${rgb[0]}, ${rgb[1]}, ${rgb[2]});
  gl.uniform1f(u('uTintAmount'), ${(params.tintAmount / 100).toFixed(3)});
  gl.uniform1f(u('uDichroic'), ${(params.dichroic / 100).toFixed(3)});
  gl.uniform1f(u('uRibCount'), ${params.ribCount.toFixed(1)});
  gl.uniform1f(u('uRippleMotion'), ${(params.rippleMotion / 100).toFixed(3)});
  gl.uniform1f(u('uTime'), t);
  gl.uniform2f(u('uRippleCenter'), rx * w, ry * h);
  gl.uniform1f(u('uRippleAge'), ra);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;

  return {
    id: `liquid-glass-${slug}`,
    category: 'liquid-glass',
    title: lookName,
    subtitle: `Real WebGL2 ${params.profile} refraction (IOR ${params.ior.toFixed(2)}, ${params.zoom.toFixed(2)}× zoom, ${params.dispersion}% dispersion, ${params.frost}px frost).`,
    brandName: safeBrand,
    settings: {
      profile: params.profile,
      shape: params.shape,
      ior: params.ior,
      refraction: params.refraction,
      zoom: params.zoom,
      dispersion: params.dispersion,
      frost: params.frost,
      bezelWidth: params.bezelWidth,
      specular: params.specular,
      rimGlow: params.rimGlow,
      dichroic: params.dichroic,
      tintColor: params.tintColor,
    },
    htmlCode,
    reactCode,
  };
}
