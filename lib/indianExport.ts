import { INDIAN_MODE_INDEX, type IndianParams } from './indianPresets';
import { INDIAN_FRAG, INDIAN_VERT } from './indianShaders';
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
  if (Number.isNaN(num)) return [0.9, 0.72, 0.4];
  return [
    Number((((num >> 16) & 255) / 255).toFixed(3)),
    Number((((num >> 8) & 255) / 255).toFixed(3)),
    Number(((num & 255) / 255).toFixed(3)),
  ];
}

export function buildIndianExport(
  lookName: string,
  params: IndianParams,
  brandName: string
): LibraryExportSpec {
  const safeBrand = (brandName || 'Deepak').trim();
  const slug =
    lookName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'kala-indian-craft';
  const modeIdx = INDIAN_MODE_INDEX[params.mode];
  const bg = hexToRgbArray(params.bgColor);
  const pr = hexToRgbArray(params.primaryColor);
  const ac = hexToRgbArray(params.accentColor);

  const reactCode = `'use client';

// ${lookName} — Kala · Indian Heritage Shader (${params.mode})
// Created with Interference by ${safeBrand}
// Zero external dependencies. Move cursor to steer sunlight, ripples, breeze, or gold sheen.

import { useEffect, useRef } from 'react';

const VERT = ${JSON.stringify(INDIAN_VERT)};
const FRAG = ${JSON.stringify(INDIAN_FRAG)};

export function IndianKalaCanvas({ className = '' }: { className?: string }) {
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
    gl.linkProgram(program); gl.useProgram(program);

    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(program, n);
    let px = 0.56, py = 0.42, tx = 0.56, ty = 0.42, raf = 0, t0 = performance.now();
    const onMove = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; };
    canvas.addEventListener('pointermove', onMove);

    const tick = (now: number) => {
      const t = ((now - t0) / 1000) * ${params.speed.toFixed(2)};
      px += (tx - px) * 0.08; py += (ty - py) * 0.08;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u('uResolution'), canvas.width, canvas.height);
      gl.uniform2f(u('uPointer'), px, py);
      gl.uniform1f(u('uTime'), t);
      gl.uniform1i(u('uMode'), ${modeIdx});
      gl.uniform3f(u('uBg'), ${bg[0]}, ${bg[1]}, ${bg[2]});
      gl.uniform3f(u('uPrimary'), ${pr[0]}, ${pr[1]}, ${pr[2]});
      gl.uniform3f(u('uAccent'), ${ac[0]}, ${ac[1]}, ${ac[2]});
      gl.uniform1f(u('uSymmetry'), ${params.symmetry.toFixed(1)});
      gl.uniform1f(u('uDensity'), ${(params.density / 100).toFixed(3)});
      gl.uniform1f(u('uShimmer'), ${(params.shimmer / 100).toFixed(3)});
      gl.uniform1f(u('uWarmth'), ${(params.warmth / 100).toFixed(3)});
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); canvas.removeEventListener('pointermove', onMove); };
  }, []);

  return <canvas ref={canvasRef} width={1440} height={900} className={\`w-full h-auto block rounded-2xl \${className}\`} />;
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${lookName} — Kala · Interference by ${safeBrand}</title>
<style>html,body{margin:0;min-height:100vh;display:grid;place-items:center;background:${params.bgColor};padding:24px}canvas{width:min(1040px,100%);aspect-ratio:16/10;display:block;border-radius:18px}</style>
</head>
<body>
<canvas id="gl" width="1440" height="900"></canvas>
<script>
const VERT = ${JSON.stringify(INDIAN_VERT)};
const FRAG = ${JSON.stringify(INDIAN_FRAG)};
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
const u = n => gl.getUniformLocation(program, n);
let px = 0.56, py = 0.42, tx = 0.56, ty = 0.42, t0 = performance.now();
canvas.onpointermove = e => { const r = canvas.getBoundingClientRect(); tx = (e.clientX-r.left)/r.width; ty = (e.clientY-r.top)/r.height; };
function loop(now) {
  const t = ((now - t0) / 1000) * ${params.speed.toFixed(2)};
  px += (tx - px) * 0.08; py += (ty - py) * 0.08;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(u('uResolution'), canvas.width, canvas.height);
  gl.uniform2f(u('uPointer'), px, py);
  gl.uniform1f(u('uTime'), t);
  gl.uniform1i(u('uMode'), ${modeIdx});
  gl.uniform3f(u('uBg'), ${bg[0]}, ${bg[1]}, ${bg[2]});
  gl.uniform3f(u('uPrimary'), ${pr[0]}, ${pr[1]}, ${pr[2]});
  gl.uniform3f(u('uAccent'), ${ac[0]}, ${ac[1]}, ${ac[2]});
  gl.uniform1f(u('uSymmetry'), ${params.symmetry.toFixed(1)});
  gl.uniform1f(u('uDensity'), ${(params.density / 100).toFixed(3)});
  gl.uniform1f(u('uShimmer'), ${(params.shimmer / 100).toFixed(3)});
  gl.uniform1f(u('uWarmth'), ${(params.warmth / 100).toFixed(3)});
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;

  return {
    id: `kala-${slug}`,
    category: 'indian-kala',
    title: lookName,
    subtitle: `Procedural WebGL2 Indian heritage shader (${params.mode}, ${params.symmetry}-fold symmetry, gold shimmer ${params.shimmer}%).`,
    brandName: safeBrand,
    settings: {
      craft: params.mode,
      symmetry: params.symmetry,
      density: params.density,
      shimmer: params.shimmer,
      warmth: params.warmth,
      bgColor: params.bgColor,
      primaryColor: params.primaryColor,
      accentColor: params.accentColor,
    },
    htmlCode,
    reactCode,
  };
}
