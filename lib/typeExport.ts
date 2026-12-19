import type { LibraryExportSpec } from './libraryCodeGenerator';
import { TYPE_MODE_INDEX, type TypeParams } from './typePresets';
import { TYPE_FRAG, TYPE_VERT } from './typeShaders';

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

export function buildTypeExport(
  lookName: string,
  params: TypeParams,
  brandName: string
): LibraryExportSpec {
  const safeBrand = (brandName || 'Deepak').trim();
  const slug =
    lookName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'optical-type';
  const modeIdx = TYPE_MODE_INDEX[params.mode];
  const bg = hexToRgbArray(params.bgColor);
  const fg = hexToRgbArray(params.fgColor);
  const ac = hexToRgbArray(params.accentColor);
  const angleRad = ((params.angle * Math.PI) / 180).toFixed(4);
  const fontFam =
    params.font === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : params.font === 'mono'
        ? 'ui-monospace, SFMono-Regular, monospace'
        : 'system-ui, -apple-system, sans-serif';
  const displayText = params.uppercase ? (params.text || 'Interference').toUpperCase() : params.text || 'Interference';

  const reactCode = `'use client';

// ${lookName} — WebGL2 Optical Typography (${params.mode})
// Created with Interference by ${safeBrand}
// Zero external dependencies. Customize the text prop for any headline or logo.

import { useEffect, useRef } from 'react';

const VERT = ${JSON.stringify(TYPE_VERT)};
const FRAG = ${JSON.stringify(TYPE_FRAG)};

export function OpticalTypography({ text = ${JSON.stringify(displayText)}, className = '' }: { text?: string; className?: string }) {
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

    const makeTex = (slot: number, stroked: boolean) => {
      const c = document.createElement('canvas'); c.width = 1600; c.height = 1000;
      const ctx = c.getContext('2d')!;
      let sz = 230; ctx.font = '${params.weight} ' + sz + 'px ${fontFam}';
      const mw = ctx.measureText(text).width;
      if (mw > 1340) { sz = Math.floor((sz * 1340) / mw); ctx.font = '${params.weight} ' + sz + 'px ${fontFam}'; }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (stroked) { ctx.strokeStyle = '#fff'; ctx.lineWidth = ${(params.strokeWidth * 2.2).toFixed(1)}; ctx.strokeText(text, 800, 500); }
      else { ctx.fillStyle = '#fff'; ctx.fillText(text, 800, 500); }
      const tex = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    };
    makeTex(0, false); makeTex(1, true);

    const u = (n: string) => gl.getUniformLocation(program, n);
    let px = 0.5, py = 0.5, tx = 0.5, ty = 0.5, raf = 0, t0 = performance.now();
    const onMove = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; };
    canvas.addEventListener('pointermove', onMove);

    const tick = (now: number) => {
      const t = ((now - t0) / 1000) * ${params.speed.toFixed(2)};
      px += (tx - px) * 0.1; py += (ty - py) * 0.1;
      const p = 0.5 - 0.5 * Math.cos((t % 3.6) / 3.6 * Math.PI * 2);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1i(u('uFillTex'), 0); gl.uniform1i(u('uStrokeTex'), 1);
      gl.uniform2f(u('uResolution'), canvas.width, canvas.height);
      gl.uniform2f(u('uPointer'), px, py);
      gl.uniform1f(u('uTime'), t);
      gl.uniform1f(u('uProgress'), p);
      gl.uniform1i(u('uMode'), ${modeIdx});
      gl.uniform3f(u('uBg'), ${bg[0]}, ${bg[1]}, ${bg[2]});
      gl.uniform3f(u('uFg'), ${fg[0]}, ${fg[1]}, ${fg[2]});
      gl.uniform3f(u('uAccent'), ${ac[0]}, ${ac[1]}, ${ac[2]});
      gl.uniform1f(u('uIntensity'), ${(params.intensity / 100).toFixed(3)});
      gl.uniform1f(u('uDensity'), ${params.density.toFixed(1)});
      gl.uniform1f(u('uChromatic'), ${(params.chromatic / 100).toFixed(3)});
      gl.uniform1f(u('uAngle'), ${angleRad});
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); canvas.removeEventListener('pointermove', onMove); };
  }, [text]);

  return <canvas ref={canvasRef} width={1600} height={1000} className={\`w-full h-auto block rounded-2xl \${className}\`} />;
}
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${lookName} — Interference by ${safeBrand}</title>
<style>html,body{margin:0;min-height:100vh;display:grid;place-items:center;background:${params.bgColor};padding:24px}canvas{width:min(1040px,100%);aspect-ratio:16/10;display:block;border-radius:18px}</style>
</head>
<body>
<canvas id="gl" width="1600" height="1000"></canvas>
<script>
const VERT = ${JSON.stringify(TYPE_VERT)};
const FRAG = ${JSON.stringify(TYPE_FRAG)};
const TEXT = ${JSON.stringify(displayText)};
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
const mk = (slot, stroked) => {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1000;
  const ctx = c.getContext('2d'); let sz = 230;
  ctx.font = '${params.weight} ' + sz + 'px ${fontFam}';
  const mw = ctx.measureText(TEXT).width; if (mw > 1340) { sz = Math.floor((sz * 1340) / mw); ctx.font = '${params.weight} ' + sz + 'px ${fontFam}'; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (stroked) { ctx.strokeStyle = '#fff'; ctx.lineWidth = ${(params.strokeWidth * 2.2).toFixed(1)}; ctx.strokeText(TEXT, 800, 500); }
  else { ctx.fillStyle = '#fff'; ctx.fillText(TEXT, 800, 500); }
  const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
};
mk(0, false); mk(1, true);
const u = n => gl.getUniformLocation(program, n);
let px = 0.5, py = 0.5, tx = 0.5, ty = 0.5, t0 = performance.now();
canvas.onpointermove = e => { const r = canvas.getBoundingClientRect(); tx = (e.clientX-r.left)/r.width; ty = (e.clientY-r.top)/r.height; };
function loop(now) {
  const t = ((now - t0) / 1000) * ${params.speed.toFixed(2)};
  px += (tx - px) * 0.1; py += (ty - py) * 0.1;
  const p = 0.5 - 0.5 * Math.cos((t % 3.6) / 3.6 * Math.PI * 2);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform1i(u('uFillTex'), 0); gl.uniform1i(u('uStrokeTex'), 1);
  gl.uniform2f(u('uResolution'), canvas.width, canvas.height);
  gl.uniform2f(u('uPointer'), px, py);
  gl.uniform1f(u('uTime'), t);
  gl.uniform1f(u('uProgress'), p);
  gl.uniform1i(u('uMode'), ${modeIdx});
  gl.uniform3f(u('uBg'), ${bg[0]}, ${bg[1]}, ${bg[2]});
  gl.uniform3f(u('uFg'), ${fg[0]}, ${fg[1]}, ${fg[2]});
  gl.uniform3f(u('uAccent'), ${ac[0]}, ${ac[1]}, ${ac[2]});
  gl.uniform1f(u('uIntensity'), ${(params.intensity / 100).toFixed(3)});
  gl.uniform1f(u('uDensity'), ${params.density.toFixed(1)});
  gl.uniform1f(u('uChromatic'), ${(params.chromatic / 100).toFixed(3)});
  gl.uniform1f(u('uAngle'), ${angleRad});
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;

  return {
    id: `optical-type-${slug}`,
    category: 'optical-type',
    title: lookName,
    subtitle: `WebGL2 ${params.mode} shader distortion for live typography (${params.font}, intensity ${params.intensity}%, chromatic ${params.chromatic}%).`,
    brandName: safeBrand,
    settings: {
      mode: params.mode,
      text: displayText,
      font: params.font,
      intensity: params.intensity,
      density: params.density,
      chromatic: params.chromatic,
      angle: `${params.angle}°`,
      bgColor: params.bgColor,
      fgColor: params.fgColor,
      accentColor: params.accentColor,
    },
    htmlCode,
    reactCode,
  };
}
