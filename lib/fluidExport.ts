import { FLUID_MODE_INDEX, type FluidParams } from './fluidPresets';
import {
  FLUID_ADVECT_FRAG,
  FLUID_BASE_VERT,
  FLUID_CLEAR_FRAG,
  FLUID_CURL_FRAG,
  FLUID_DISPLAY_FRAG,
  FLUID_DIVERGENCE_FRAG,
  FLUID_GRAD_SUB_FRAG,
  FLUID_PRESSURE_FRAG,
  FLUID_SPLAT_FRAG,
  FLUID_VORTICITY_FRAG,
} from './fluidShaders';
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
  if (Number.isNaN(num)) return [1, 1, 1];
  return [
    Number((((num >> 16) & 255) / 255).toFixed(3)),
    Number((((num >> 8) & 255) / 255).toFixed(3)),
    Number(((num & 255) / 255).toFixed(3)),
  ];
}

export function buildFluidExport(
  lookName: string,
  params: FluidParams,
  brandName: string
): LibraryExportSpec {
  const safeBrand = (brandName || 'Deepak').trim();
  const slug = lookName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'fluid-ink';
  const modeIdx = FLUID_MODE_INDEX[params.mode];
  const bgRgb = hexToRgbArray(params.bgColor);
  const colorsJson = JSON.stringify([params.colorA, params.colorB, params.colorC]);
  const isInk = params.mode === 'ink';

  const coreRuntime = `
const VERT = ${JSON.stringify(FLUID_BASE_VERT)};
const SPLAT = ${JSON.stringify(FLUID_SPLAT_FRAG)};
const ADVECT = ${JSON.stringify(FLUID_ADVECT_FRAG)};
const CURL = ${JSON.stringify(FLUID_CURL_FRAG)};
const VORT = ${JSON.stringify(FLUID_VORTICITY_FRAG)};
const DIV = ${JSON.stringify(FLUID_DIVERGENCE_FRAG)};
const CLEAR = ${JSON.stringify(FLUID_CLEAR_FRAG)};
const PRESS = ${JSON.stringify(FLUID_PRESSURE_FRAG)};
const GRAD = ${JSON.stringify(FLUID_GRAD_SUB_FRAG)};
const DISP = ${JSON.stringify(FLUID_DISPLAY_FRAG)};
const COLORS = ${colorsJson};
const SUBTRACTIVE = ${isInk ? 'true' : 'false'};
const hexRgb = h => { const n = parseInt(h.replace('#',''),16); return [((n>>16)&255)/255, ((n>>8)&255)/255, (n&255)/255]; };
const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
const ext = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
const ifmt = ext ? gl.RGBA16F : gl.RGBA8, ftype = ext ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
const comp = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
const vs = comp(gl.VERTEX_SHADER, VERT);
const mkProg = (fs, names) => { const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, comp(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); const u = {}; names.forEach(n => u[n] = gl.getUniformLocation(p, n)); return { p, u }; };
const pSplat = mkProg(SPLAT, ['uTarget','uAspectRatio','uColor','uPoint','uRadius']);
const pAdv = mkProg(ADVECT, ['uVelocity','uSource','uTexelSize','uDt','uDissipation']);
const pCurl = mkProg(CURL, ['uVelocity','uTexelSize']);
const pVort = mkProg(VORT, ['uVelocity','uCurl','uCurlStrength','uDt','uTexelSize']);
const pDiv = mkProg(DIV, ['uVelocity','uTexelSize']);
const pClr = mkProg(CLEAR, ['uTexture','uValue']);
const pPr = mkProg(PRESS, ['uPressure','uDivergence','uTexelSize']);
const pGrad = mkProg(GRAD, ['uPressure','uVelocity','uTexelSize']);
const pDisp = mkProg(DISP, ['uDye','uMode','uBgColor','uSpecular','uRelief','uIridescence','uTexelSize']);
const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
const mkFbo = (w, h) => { const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, gl.RGBA, ftype, null); const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fbo, w, h, tx: 1/w, ty: 1/h }; };
const mkDbl = (w, h) => ({ r: mkFbo(w, h), w: mkFbo(w, h), tx: 1/w, ty: 1/h, swap(){ const t=this.r; this.r=this.w; this.w=t; } });
const vel = mkDbl(192, 128), dye = mkDbl(768, 512), div = mkFbo(192, 128), curl = mkFbo(192, 128), pr = mkDbl(192, 128);
const use = pg => { gl.useProgram(pg.p); gl.bindVertexArray(vao); const l = gl.getAttribLocation(pg.p,'aPosition'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0); };
const blit = t => { if (t) { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.viewport(0, 0, t.w, t.h); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); } gl.drawArrays(gl.TRIANGLES, 0, 6); };
const splat = (x, y, dx, dy, hex) => {
  const asp = canvas.width / Math.max(canvas.height, 1);
  use(pSplat); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pSplat.u.uTarget,0); gl.uniform1f(pSplat.u.uAspectRatio,asp); gl.uniform2f(pSplat.u.uPoint,x,y); gl.uniform3f(pSplat.u.uColor,dx,dy,0); gl.uniform1f(pSplat.u.uRadius,${(params.splatRadius * 0.008).toFixed(5)}*Math.max(asp,1)); blit(vel.w); vel.swap();
  let [r,g,b] = hexRgb(hex); if (SUBTRACTIVE) { r=Math.max(0.06,1-r); g=Math.max(0.06,1-g); b=Math.max(0.06,1-b); }
  gl.bindTexture(gl.TEXTURE_2D, dye.r.tex); gl.uniform3f(pSplat.u.uColor,r,g,b); blit(dye.w); dye.swap();
};
`;

  const htmlCode = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${lookName} — Interference by ${safeBrand}</title>
<style>
  html,body{margin:0;width:100%;height:100%;overflow:hidden;background:${params.bgColor};font-family:system-ui,sans-serif}
  canvas{position:fixed;inset:0;width:100vw;height:100vh;display:block}
  .copy{position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;text-align:center;color:${params.lightTheme ? '#111115' : '#f5f5f7'};padding:24px}
  h1{font-size:clamp(2.5rem,7vw,5.5rem);margin:0;letter-spacing:-.04em;line-height:.95}
  p{margin:16px 0 0;opacity:.68;font-size:1.05rem}
</style>
</head>
<body>
<canvas id="gl"></canvas>
${params.showText ? `<div class="copy"><div><h1>${params.headline}</h1><p>${params.subline}</p></div></div>` : ''}
<script>
const canvas = document.getElementById('gl');
const rs = () => { const d = Math.min(devicePixelRatio || 1, 1.5); canvas.width = Math.max(320, innerWidth * d); canvas.height = Math.max(240, innerHeight * d); };
rs(); addEventListener('resize', rs);
${coreRuntime}
let px = 0.5, py = 0.5, moved = false, t = 0, last = performance.now(), ci = 0;
addEventListener('pointermove', e => {
  const x = e.clientX / innerWidth, y = 1 - e.clientY / innerHeight;
  if (moved) splat(x, y, (x - px) * ${params.force * 32}, (y - py) * ${params.force * 32}, COLORS[(ci++) % 3]);
  px = x; py = y; moved = true;
});
function tick(now) {
  const dt = Math.min(0.02, (now - last) / 1000); last = now; t += dt;
  ${params.autoSwirl ? `const ax = 0.5 + Math.sin(t * 0.72) * 0.3, ay = 0.5 + Math.cos(t * 1.1) * 0.24; splat(ax, ay, Math.cos(t * 0.72) * ${params.force * 2.2}, -Math.sin(t * 1.1) * ${params.force * 2.2}, COLORS[Math.floor(t * 0.9) % 3]);` : ''}
  use(pCurl); gl.uniform2f(pCurl.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pCurl.u.uVelocity, 0); blit(curl);
  use(pVort); gl.uniform2f(pVort.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pVort.u.uVelocity, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, curl.tex); gl.uniform1i(pVort.u.uCurl, 1); gl.uniform1f(pVort.u.uCurlStrength, ${params.curl}); gl.uniform1f(pVort.u.uDt, dt); blit(vel.w); vel.swap();
  use(pDiv); gl.uniform2f(pDiv.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pDiv.u.uVelocity, 0); blit(div);
  use(pClr); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pr.r.tex); gl.uniform1i(pClr.u.uTexture, 0); gl.uniform1f(pClr.u.uValue, 0.8); blit(pr.w); pr.swap();
  use(pPr); gl.uniform2f(pPr.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, div.tex); gl.uniform1i(pPr.u.uDivergence, 1);
  for (let i = 0; i < 16; i++) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pr.r.tex); gl.uniform1i(pPr.u.uPressure, 0); blit(pr.w); pr.swap(); }
  use(pGrad); gl.uniform2f(pGrad.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pr.r.tex); gl.uniform1i(pGrad.u.uPressure, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pGrad.u.uVelocity, 1); blit(vel.w); vel.swap();
  use(pAdv); gl.uniform2f(pAdv.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pAdv.u.uVelocity, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pAdv.u.uSource, 1); gl.uniform1f(pAdv.u.uDt, dt * 32); gl.uniform1f(pAdv.u.uDissipation, ${params.velocityDissipation}); blit(vel.w); vel.swap();
  gl.uniform2f(pAdv.u.uTexelSize, dye.tx, dye.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pAdv.u.uVelocity, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dye.r.tex); gl.uniform1i(pAdv.u.uSource, 1); gl.uniform1f(pAdv.u.uDissipation, ${params.dyeDissipation}); blit(dye.w); dye.swap();
  use(pDisp); gl.uniform2f(pDisp.u.uTexelSize, dye.tx, dye.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dye.r.tex); gl.uniform1i(pDisp.u.uDye, 0); gl.uniform1i(pDisp.u.uMode, ${modeIdx}); gl.uniform3f(pDisp.u.uBgColor, ${bgRgb[0]}, ${bgRgb[1]}, ${bgRgb[2]}); gl.uniform1f(pDisp.u.uSpecular, ${(params.specular / 100).toFixed(3)}); gl.uniform1f(pDisp.u.uRelief, ${(params.relief / 100).toFixed(3)}); gl.uniform1f(pDisp.u.uIridescence, ${(params.iridescence / 100).toFixed(3)}); blit(null);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
</script>
</body>
</html>`;

  const reactCode = `'use client';

// ${lookName} — Real WebGL2 Navier-Stokes Fluid & Ink Surface
// Created with Interference by ${safeBrand}
// Drop anywhere behind headlines, cards, or hero sections. Zero dependencies.

import { useEffect, useRef } from 'react';

export function FluidSurface({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = Math.max(640, canvas.clientWidth);
    canvas.height = Math.max(400, canvas.clientHeight);
    ${coreRuntime}
    let px = 0.5, py = 0.5, moved = false, t = 0, last = performance.now(), ci = 0, raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = 1 - (e.clientY - r.top) / r.height;
      if (moved) splat(x, y, (x - px) * ${params.force * 32}, (y - py) * ${params.force * 32}, COLORS[(ci++) % 3]);
      px = x; py = y; moved = true;
    };
    canvas.addEventListener('pointermove', onMove);
    const tick = (now: number) => {
      const dt = Math.min(0.02, (now - last) / 1000); last = now; t += dt;
      ${params.autoSwirl ? `const ax = 0.5 + Math.sin(t * 0.72) * 0.3, ay = 0.5 + Math.cos(t * 1.1) * 0.24; splat(ax, ay, Math.cos(t * 0.72) * ${params.force * 2.2}, -Math.sin(t * 1.1) * ${params.force * 2.2}, COLORS[Math.floor(t * 0.9) % 3]);` : ''}
      use(pCurl); gl.uniform2f(pCurl.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pCurl.u.uVelocity, 0); blit(curl);
      use(pVort); gl.uniform2f(pVort.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pVort.u.uVelocity, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, curl.tex); gl.uniform1i(pVort.u.uCurl, 1); gl.uniform1f(pVort.u.uCurlStrength, ${params.curl}); gl.uniform1f(pVort.u.uDt, dt); blit(vel.w); vel.swap();
      use(pDiv); gl.uniform2f(pDiv.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pDiv.u.uVelocity, 0); blit(div);
      use(pClr); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pr.r.tex); gl.uniform1i(pClr.u.uTexture, 0); gl.uniform1f(pClr.u.uValue, 0.8); blit(pr.w); pr.swap();
      use(pPr); gl.uniform2f(pPr.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, div.tex); gl.uniform1i(pPr.u.uDivergence, 1);
      for (let i = 0; i < 16; i++) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pr.r.tex); gl.uniform1i(pPr.u.uPressure, 0); blit(pr.w); pr.swap(); }
      use(pGrad); gl.uniform2f(pGrad.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pr.r.tex); gl.uniform1i(pGrad.u.uPressure, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pGrad.u.uVelocity, 1); blit(vel.w); vel.swap();
      use(pAdv); gl.uniform2f(pAdv.u.uTexelSize, vel.tx, vel.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pAdv.u.uVelocity, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pAdv.u.uSource, 1); gl.uniform1f(pAdv.u.uDt, dt * 32); gl.uniform1f(pAdv.u.uDissipation, ${params.velocityDissipation}); blit(vel.w); vel.swap();
      gl.uniform2f(pAdv.u.uTexelSize, dye.tx, dye.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, vel.r.tex); gl.uniform1i(pAdv.u.uVelocity, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dye.r.tex); gl.uniform1i(pAdv.u.uSource, 1); gl.uniform1f(pAdv.u.uDissipation, ${params.dyeDissipation}); blit(dye.w); dye.swap();
      use(pDisp); gl.uniform2f(pDisp.u.uTexelSize, dye.tx, dye.ty); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dye.r.tex); gl.uniform1i(pDisp.u.uDye, 0); gl.uniform1i(pDisp.u.uMode, ${modeIdx}); gl.uniform3f(pDisp.u.uBgColor, ${bgRgb[0]}, ${bgRgb[1]}, ${bgRgb[2]}); gl.uniform1f(pDisp.u.uSpecular, ${(params.specular / 100).toFixed(3)}); gl.uniform1f(pDisp.u.uRelief, ${(params.relief / 100).toFixed(3)}); gl.uniform1f(pDisp.u.uIridescence, ${(params.iridescence / 100).toFixed(3)}); blit(null);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); canvas.removeEventListener('pointermove', onMove); };
  }, []);
  return <canvas ref={ref} className={\`w-full h-[520px] block rounded-2xl \${className}\`} />;
}
`;

  return {
    id: `fluid-${slug}`,
    category: 'ambient-backdrops',
    title: lookName,
    subtitle: `Real WebGL2 Navier-Stokes ${params.mode} simulation (curl ${params.curl}, force ${params.force}, relief ${params.relief}%).`,
    brandName: safeBrand,
    settings: {
      mode: params.mode,
      bgColor: params.bgColor,
      colorA: params.colorA,
      colorB: params.colorB,
      colorC: params.colorC,
      curl: params.curl,
      splatRadius: params.splatRadius,
      force: params.force,
      specular: params.specular,
      relief: params.relief,
      iridescence: params.iridescence,
    },
    htmlCode,
    reactCode,
  };
}
