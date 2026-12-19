import type { AspectRatioId, InterferenceParams, SceneId } from '@/types/interference';
import { ASPECT_RATIOS, hexToRgbVec, resolvePaletteColors } from './presets';
import { FULLSCREEN_VERT, INTERFERENCE_FRAG, SPARK_FRAG, SPARK_VERT } from './shaders';

function formatGlColors(params: InterferenceParams): string {
  const hexes = resolvePaletteColors(params);
  const vals: number[] = [];
  for (let i = 0; i < 7; i++) {
    const [r, g, b] = hexToRgbVec(hexes[i % hexes.length]);
    vals.push(Number(r.toFixed(4)), Number(g.toFixed(4)), Number(b.toFixed(4)));
  }
  return JSON.stringify(vals);
}

export function generateSingleHtmlFile(
  params: InterferenceParams,
  sceneId: SceneId,
  aspectRatio: AspectRatioId
): string {
  const dims = ASPECT_RATIOS[aspectRatio];
  const paletteColors = resolvePaletteColors(params);
  const colorCount = Math.min(7, Math.max(2, paletteColors.length));
  const colorVecs = formatGlColors(params);
  const brand = (params.brandName || 'Deepak').replace(/</g, '&lt;');
  const headline = (params.typographyText || 'Interference').replace(/</g, '&lt;');
  const subtitle = (params.typographySubtext || `by ${brand}`).replace(/</g, '&lt;');

  const configJson = JSON.stringify(
    {
      sceneId,
      aspectRatio,
      width: dims.width,
      height: dims.height,
      palette: paletteColors,
      colorCount,
      colorVecs: JSON.parse(colorVecs),
      waveShape: params.waveShape === 'ring' ? 0 : 1,
      waveDirection: params.waveDirection === 'inward' ? 1 : 0,
      sourceX: params.sourceX,
      sourceY: params.sourceY,
      arcSize: params.arcSize,
      arcAngle: (-params.arcAngle * Math.PI) / 180,
      bandWidth: params.bandWidth,
      turbulence: params.turbulence / 100,
      turbulenceScale: params.turbulenceScale,
      scale: params.scale / 100,
      cardWidth: params.cardWidth,
      cardHeight: params.cardHeight,
      cornerRadius: (params.cornerRadius / 720) * (params.scale / 100),
      maskMode: params.layerMaskMode === 'card' ? 0 : params.layerMaskMode === 'alpha' ? 1 : 2,
      incomingMode: params.incomingMode === 'layer' ? 0 : 1,
      swell: params.swell / 100,
      blur: params.blurAmount / 100,
      chromatic: params.chromaticSplit / 100,
      rimHighlight: params.rimHighlight / 100,
      coreBrightness: params.coreBrightness / 100,
      shadowStrength: params.shadowStrength / 100,
      vignetteStrength: params.vignetteStrength / 100,
      blendMode: params.blendMode === 'normal' ? 0 : params.blendMode === 'screen' ? 1 : 2,
      colorIntensity: params.colorIntensity / 100,
      colorSpread: params.colorSpread / 100,
      colorSaturation: params.colorSaturation / 100,
      edgeCling: params.edgeCling / 100,
      edgeWipe: params.edgeWipe / 100,
      edgeWidth: params.edgeWidth / 100,
      outerGlow: params.outerGlow / 100,
      outerGlowSpread: params.outerGlowSpread / 100,
      sparkCount: Math.round(params.sparkCount),
      sparkSize: params.sparkSize,
      sparkSpeed: params.sparkSpeed,
      sparkGather: params.sparkGather / 100,
      echoCount: Math.round(params.echoCount),
      echoSpacing: params.echoSpacing,
      echoDecay: params.echoDecay,
      showBackdrop: params.showBackdrop ? 1 : 0,
      backdropDim: params.backdropDim / 100,
      backdropTint: hexToRgbVec(params.backdropTint),
      backdropTintMix: params.backdropTintMix / 100,
      speed: params.speed,
      startDelay: params.startDelay,
      holdDuration: params.holdDuration,
      easing: params.easing,
      headline: params.typographyText,
      subtitle: params.typographySubtext,
      brandName: params.brandName,
    },
    null,
    2
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${headline} — Interference by ${brand}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: #09090c;
      color: #f5f5f7;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      padding: 24px;
    }
    .stage {
      width: min(980px, 100%);
      aspect-ratio: ${dims.width} / ${dims.height};
      border-radius: 14px;
      overflow: hidden;
      border: 1px solid rgba(255,255,255,0.1);
      box-shadow: 0 28px 80px rgba(0,0,0,0.65);
      cursor: crosshair;
    }
    canvas { width: 100%; height: 100%; display: block; }
    .controls {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #121218;
      border: 1px solid rgba(255,255,255,0.09);
      padding: 8px 14px;
      border-radius: 10px;
      width: min(980px, 100%);
    }
    button {
      background: #f5f5f7;
      color: #09090c;
      border: none;
      border-radius: 7px;
      padding: 6px 12px;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
    }
    button.ghost { background: rgba(255,255,255,0.1); color: #f5f5f7; }
    input[type=range] { flex: 1; accent-color: #f08a6c; }
    .pct { font-variant-numeric: tabular-nums; font-size: 12px; color: #a4a4b0; width: 38px; text-align: right; }
    .credit { font-size: 12px; color: #71717a; }
  </style>
</head>
<body>
  <div class="stage" id="stage">
    <canvas id="gl" width="${dims.width}" height="${dims.height}"></canvas>
  </div>
  <div class="controls">
    <button id="playBtn">Pause</button>
    <button class="ghost" id="replayBtn">Replay</button>
    <input id="scrub" type="range" min="0" max="1" step="0.002" value="0" />
    <span class="pct" id="pct">0%</span>
  </div>
  <div class="credit">${headline} · ${subtitle}</div>

  <script>
    const CONFIG = ${configJson};

    const FULLSCREEN_VERT = \`${FULLSCREEN_VERT.replace(/`/g, '\\`')}\`;
    const INTERFERENCE_FRAG = \`${INTERFERENCE_FRAG.replace(/`/g, '\\`')}\`;
    const SPARK_VERT = \`${SPARK_VERT.replace(/`/g, '\\`')}\`;
    const SPARK_FRAG = \`${SPARK_FRAG.replace(/`/g, '\\`')}\`;

    const canvas = document.getElementById('gl');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true });
    if (!gl) {
      document.getElementById('stage').innerHTML = '<div style="padding:40px;text-align:center">WebGL2 is required to view this shader.</div>';
      throw new Error('WebGL2 unavailable');
    }

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(s) || 'Shader compile error');
      }
      return s;
    }

    function link(vs, fs) {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(p) || 'Program link error');
      }
      return p;
    }

    function makeTex(drawCanvas) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawCanvas);
      return t;
    }

    // Replace these canvases with your own HTMLImageElement, video, or UI screenshots
    function makeDemoCanvas(w, h, mode) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      if (mode === 'backdrop') {
        const g = ctx.createRadialGradient(w*0.5, h*0.5, 20, w*0.5, h*0.5, w*0.7);
        g.addColorStop(0, '#1e1e28');
        g.addColorStop(1, '#09090c');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else if (mode === 'outgoing') {
        ctx.fillStyle = '#15151b';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.font = '700 ' + Math.round(h * 0.14) + 'px system-ui, sans-serif';
        ctx.fillText(CONFIG.headline || 'Before', w / 2, h * 0.48);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = '500 ' + Math.round(h * 0.05) + 'px system-ui, sans-serif';
        ctx.fillText('Click anywhere to ripple', w / 2, h * 0.59);
      } else {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, CONFIG.palette[0] || '#ff8fb8');
        g.addColorStop(0.5, CONFIG.palette[Math.floor(CONFIG.palette.length/2)] || '#c084fc');
        g.addColorStop(1, CONFIG.palette[CONFIG.palette.length - 1] || '#ffb86c');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(10,10,14,0.72)';
        ctx.textAlign = 'center';
        ctx.font = '700 ' + Math.round(h * 0.14) + 'px system-ui, sans-serif';
        ctx.fillText(CONFIG.subtitle || 'After', w / 2, h * 0.52);
      }
      return c;
    }

    const waveProg = link(FULLSCREEN_VERT, INTERFERENCE_FRAG);
    const sparkProg = link(SPARK_VERT, SPARK_FRAG);
    const wVao = gl.createVertexArray();
    const sVao = gl.createVertexArray();
    const sBuf = gl.createBuffer();
    const seeds = new Float32Array(240 * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    gl.bindVertexArray(sVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, sBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    const texOut = makeTex(makeDemoCanvas(720, 720, 'outgoing'));
    const texIn = makeTex(makeDemoCanvas(720, 720, 'incoming'));
    const texBg = makeTex(makeDemoCanvas(CONFIG.width, CONFIG.height, 'backdrop'));

    const colorsFlat = new Float32Array(CONFIG.colorVecs);
    const u = (prog, name) => gl.getUniformLocation(prog, name);

    let playing = true, manual = false, progress = 0, clock = 0, elapsed = 0;
    const playBtn = document.getElementById('playBtn');
    const scrub = document.getElementById('scrub');
    const pct = document.getElementById('pct');

    playBtn.onclick = () => { playing = !playing; manual = false; playBtn.textContent = playing ? 'Pause' : 'Play'; };
    document.getElementById('replayBtn').onclick = () => { clock = 0; progress = 0; manual = false; playing = true; playBtn.textContent = 'Pause'; };
    scrub.oninput = (e) => { manual = true; playing = false; progress = parseFloat(e.target.value); playBtn.textContent = 'Play'; };

    document.getElementById('stage').addEventListener('pointerdown', (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      CONFIG.sourceX = (e.clientX - r.left) / r.width;
      CONFIG.sourceY = (e.clientY - r.top) / r.height;
      clock = 0; progress = 0; manual = false; playing = true; playBtn.textContent = 'Pause';
    });

    function ease(t) {
      if (CONFIG.easing === 'linear') return t;
      if (CONFIG.easing === 'easeOut') return 1 - Math.pow(1 - t, 3);
      if (CONFIG.easing === 'snap') return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
      return t * t * (3 - 2 * t);
    }

    let prev = performance.now();
    function render(now) {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now; elapsed += dt;

      if (!manual && playing) {
        const sweep = 1.65 / Math.max(CONFIG.speed, 0.15);
        const total = CONFIG.startDelay + sweep + CONFIG.holdDuration;
        clock = (clock + dt) % total;
        progress = clock <= CONFIG.startDelay ? 0 : clock >= CONFIG.startDelay + sweep ? 1 : (clock - CONFIG.startDelay) / sweep;
      }

      const p = ease(progress);
      scrub.value = progress.toFixed(3);
      pct.textContent = Math.round(progress * 100) + '%';

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.useProgram(waveProg);
      gl.bindVertexArray(wVao);

      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texOut); gl.uniform1i(u(waveProg, 'uOutgoing'), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texIn); gl.uniform1i(u(waveProg, 'uIncoming'), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texBg); gl.uniform1i(u(waveProg, 'uBackdrop'), 2);

      gl.uniform2f(u(waveProg, 'uResolution'), canvas.width, canvas.height);
      gl.uniform1f(u(waveProg, 'uProgress'), p);
      gl.uniform1f(u(waveProg, 'uRawProgress'), progress);
      gl.uniform1f(u(waveProg, 'uTime'), elapsed);
      gl.uniform1f(u(waveProg, 'uScale'), CONFIG.scale);
      gl.uniform1i(u(waveProg, 'uWaveShape'), CONFIG.waveShape);
      gl.uniform1i(u(waveProg, 'uWaveInvert'), CONFIG.waveDirection);
      gl.uniform2f(u(waveProg, 'uSource'), CONFIG.sourceX, 1.0 - CONFIG.sourceY);
      gl.uniform1f(u(waveProg, 'uArcSize'), CONFIG.arcSize);
      gl.uniform1f(u(waveProg, 'uArcAngle'), CONFIG.arcAngle);
      gl.uniform1f(u(waveProg, 'uBandWidth'), CONFIG.bandWidth);
      gl.uniform1f(u(waveProg, 'uTurbulence'), CONFIG.turbulence);
      gl.uniform1f(u(waveProg, 'uTurbulenceScale'), CONFIG.turbulenceScale);
      gl.uniform1i(u(waveProg, 'uMaskMode'), CONFIG.maskMode);
      gl.uniform1i(u(waveProg, 'uIncomingMode'), CONFIG.incomingMode);
      gl.uniform2f(u(waveProg, 'uCardSize'), CONFIG.cardWidth, CONFIG.cardHeight);
      gl.uniform1f(u(waveProg, 'uCornerRadius'), CONFIG.cornerRadius);
      gl.uniform1i(u(waveProg, 'uShowBackdrop'), CONFIG.showBackdrop);
      gl.uniform1f(u(waveProg, 'uBackdropDim'), CONFIG.backdropDim);
      gl.uniform3f(u(waveProg, 'uBackdropTint'), CONFIG.backdropTint[0], CONFIG.backdropTint[1], CONFIG.backdropTint[2]);
      gl.uniform1f(u(waveProg, 'uBackdropTintMix'), CONFIG.backdropTintMix);
      gl.uniform1f(u(waveProg, 'uSwell'), CONFIG.swell);
      gl.uniform1f(u(waveProg, 'uBlur'), CONFIG.blur);
      gl.uniform1f(u(waveProg, 'uChromatic'), CONFIG.chromatic);
      gl.uniform1f(u(waveProg, 'uRimHighlight'), CONFIG.rimHighlight);
      gl.uniform1f(u(waveProg, 'uCoreBrightness'), CONFIG.coreBrightness);
      gl.uniform1f(u(waveProg, 'uShadowStrength'), CONFIG.shadowStrength);
      gl.uniform1f(u(waveProg, 'uVignetteStrength'), CONFIG.vignetteStrength);
      gl.uniform3fv(u(waveProg, 'uColors'), colorsFlat);
      gl.uniform1i(u(waveProg, 'uColorCount'), CONFIG.colorCount);
      gl.uniform1i(u(waveProg, 'uBlendMode'), CONFIG.blendMode);
      gl.uniform1f(u(waveProg, 'uColorIntensity'), CONFIG.colorIntensity);
      gl.uniform1f(u(waveProg, 'uColorSpread'), CONFIG.colorSpread);
      gl.uniform1f(u(waveProg, 'uColorSaturation'), CONFIG.colorSaturation);
      gl.uniform1f(u(waveProg, 'uEdgeCling'), CONFIG.edgeCling);
      gl.uniform1f(u(waveProg, 'uEdgeWipe'), CONFIG.edgeWipe);
      gl.uniform1f(u(waveProg, 'uEdgeWidth'), CONFIG.edgeWidth);
      gl.uniform1f(u(waveProg, 'uOuterGlow'), CONFIG.outerGlow);
      gl.uniform1f(u(waveProg, 'uOuterGlowSpread'), CONFIG.outerGlowSpread);
      gl.uniform1i(u(waveProg, 'uEchoCount'), CONFIG.echoCount);
      gl.uniform1f(u(waveProg, 'uEchoSpacing'), CONFIG.echoSpacing);
      gl.uniform1f(u(waveProg, 'uEchoDecay'), CONFIG.echoDecay);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (CONFIG.sparkCount > 0 && p > 0.01 && p < 0.99) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(sparkProg);
        gl.bindVertexArray(sVao);
        gl.uniform2f(u(sparkProg, 'uResolution'), canvas.width, canvas.height);
        gl.uniform1f(u(sparkProg, 'uProgress'), p);
        gl.uniform1f(u(sparkProg, 'uTime'), elapsed);
        gl.uniform1f(u(sparkProg, 'uScale'), CONFIG.scale);
        gl.uniform1i(u(sparkProg, 'uWaveShape'), CONFIG.waveShape);
        gl.uniform1i(u(sparkProg, 'uWaveInvert'), CONFIG.waveDirection);
        gl.uniform2f(u(sparkProg, 'uSource'), CONFIG.sourceX, 1.0 - CONFIG.sourceY);
        gl.uniform1f(u(sparkProg, 'uArcSize'), CONFIG.arcSize);
        gl.uniform1f(u(sparkProg, 'uArcAngle'), CONFIG.arcAngle);
        gl.uniform1f(u(sparkProg, 'uBandWidth'), CONFIG.bandWidth);
        gl.uniform2f(u(sparkProg, 'uCardSize'), CONFIG.cardWidth, CONFIG.cardHeight);
        gl.uniform1i(u(sparkProg, 'uMaskMode'), CONFIG.maskMode);
        gl.uniform1f(u(sparkProg, 'uSparkSize'), CONFIG.sparkSize);
        gl.uniform1f(u(sparkProg, 'uSparkSpeed'), CONFIG.sparkSpeed);
        gl.uniform1f(u(sparkProg, 'uSparkGather'), CONFIG.sparkGather);
        gl.uniform3fv(u(sparkProg, 'uColors'), colorsFlat);
        gl.uniform1i(u(sparkProg, 'uColorCount'), CONFIG.colorCount);
        gl.drawArrays(gl.POINTS, 0, CONFIG.sparkCount);
        gl.disable(gl.BLEND);
      }

      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  </script>
</body>
</html>`;
}

export function generateReactComponentFile(
  params: InterferenceParams,
  aspectRatio: AspectRatioId
): string {
  const dims = ASPECT_RATIOS[aspectRatio];
  const paletteColors = resolvePaletteColors(params);
  const colorVecs = formatGlColors(params);
  const brand = params.brandName || 'Deepak';

  return `'use client';

// Standalone Interference Wave Transition Component (created with Interference by ${brand})
// Drop this file into your React / Next.js project and pass outgoingSrc & incomingSrc image URLs.

import { useEffect, useRef } from 'react';

export interface InterferenceTransitionProps {
  outgoingSrc: string;
  incomingSrc: string;
  backdropSrc?: string;
  progress?: number; // Pass 0..1 to drive manually, omit for auto-play loop
  speed?: number;
  className?: string;
  onComplete?: () => void;
}

const DEFAULT_CONFIG = ${JSON.stringify(
    {
      width: dims.width,
      height: dims.height,
      colorCount: Math.min(7, Math.max(2, paletteColors.length)),
      colorVecs: JSON.parse(colorVecs),
      waveShape: params.waveShape === 'ring' ? 0 : 1,
      waveDirection: params.waveDirection === 'inward' ? 1 : 0,
      sourceX: params.sourceX,
      sourceY: params.sourceY,
      arcSize: params.arcSize,
      arcAngle: (-params.arcAngle * Math.PI) / 180,
      bandWidth: params.bandWidth,
      turbulence: params.turbulence / 100,
      turbulenceScale: params.turbulenceScale,
      scale: params.scale / 100,
      cardWidth: params.cardWidth,
      cardHeight: params.cardHeight,
      cornerRadius: (params.cornerRadius / 720) * (params.scale / 100),
      maskMode: params.layerMaskMode === 'card' ? 0 : params.layerMaskMode === 'alpha' ? 1 : 2,
      incomingMode: params.incomingMode === 'layer' ? 0 : 1,
      swell: params.swell / 100,
      blur: params.blurAmount / 100,
      chromatic: params.chromaticSplit / 100,
      rimHighlight: params.rimHighlight / 100,
      coreBrightness: params.coreBrightness / 100,
      shadowStrength: params.shadowStrength / 100,
      vignetteStrength: params.vignetteStrength / 100,
      blendMode: params.blendMode === 'normal' ? 0 : params.blendMode === 'screen' ? 1 : 2,
      colorIntensity: params.colorIntensity / 100,
      colorSpread: params.colorSpread / 100,
      colorSaturation: params.colorSaturation / 100,
      edgeCling: params.edgeCling / 100,
      edgeWipe: params.edgeWipe / 100,
      edgeWidth: params.edgeWidth / 100,
      outerGlow: params.outerGlow / 100,
      outerGlowSpread: params.outerGlowSpread / 100,
      sparkCount: Math.round(params.sparkCount),
      sparkSize: params.sparkSize,
      sparkSpeed: params.sparkSpeed,
      sparkGather: params.sparkGather / 100,
      echoCount: Math.round(params.echoCount),
      echoSpacing: params.echoSpacing,
      echoDecay: params.echoDecay,
      showBackdrop: params.showBackdrop ? 1 : 0,
      backdropDim: params.backdropDim / 100,
      backdropTint: hexToRgbVec(params.backdropTint),
      backdropTintMix: params.backdropTintMix / 100,
      startDelay: params.startDelay,
      holdDuration: params.holdDuration,
      speed: params.speed,
      easing: params.easing,
    },
    null,
    2
  )};

const FULLSCREEN_VERT = \`${FULLSCREEN_VERT.replace(/`/g, '\\`')}\`;
const INTERFERENCE_FRAG = \`${INTERFERENCE_FRAG.replace(/`/g, '\\`')}\`;
const SPARK_VERT = \`${SPARK_VERT.replace(/`/g, '\\`')}\`;
const SPARK_FRAG = \`${SPARK_FRAG.replace(/`/g, '\\`')}\`;

export function InterferenceTransition({
  outgoingSrc,
  incomingSrc,
  backdropSrc,
  progress,
  speed = DEFAULT_CONFIG.speed,
  className = '',
  onComplete,
}: InterferenceTransitionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const link = (vs: string, fs: string) => {
      const p = gl.createProgram()!;
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      return p;
    };
    const createTex = () => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([16, 16, 20, 255]));
      return t;
    };
    const loadImg = (src: string, tex: WebGLTexture) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      };
      img.src = src;
    };

    const waveProg = link(FULLSCREEN_VERT, INTERFERENCE_FRAG);
    const sparkProg = link(SPARK_VERT, SPARK_FRAG);
    const wVao = gl.createVertexArray();
    const sVao = gl.createVertexArray();
    const sBuf = gl.createBuffer();
    const seeds = new Float32Array(240 * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    gl.bindVertexArray(sVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, sBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    const texOut = createTex();
    const texIn = createTex();
    const texBg = createTex();
    loadImg(outgoingSrc, texOut);
    loadImg(incomingSrc, texIn);
    if (backdropSrc) loadImg(backdropSrc, texBg);

    const c = DEFAULT_CONFIG;
    const colorsFlat = new Float32Array(c.colorVecs);
    const u = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    let raf = 0, clock = 0, elapsed = 0, prev = performance.now(), fired = false;

    const ease = (t: number) => {
      if (c.easing === 'linear') return t;
      if (c.easing === 'easeOut') return 1 - Math.pow(1 - t, 3);
      if (c.easing === 'snap') return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
      return t * t * (3 - 2 * t);
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now; elapsed += dt;

      let rawT = progress ?? 0;
      if (progress === undefined) {
        const sweep = 1.65 / Math.max(speed, 0.15);
        const total = c.startDelay + sweep + c.holdDuration;
        clock += dt;
        if (clock >= total) { clock = clock % total; fired = false; }
        rawT = clock <= c.startDelay ? 0 : clock >= c.startDelay + sweep ? 1 : (clock - c.startDelay) / sweep;
        if (rawT >= 1 && !fired) { fired = true; onComplete?.(); }
      }
      const p = ease(Math.max(0, Math.min(1, rawT)));

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.useProgram(waveProg);
      gl.bindVertexArray(wVao);

      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texOut); gl.uniform1i(u(waveProg, 'uOutgoing'), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texIn); gl.uniform1i(u(waveProg, 'uIncoming'), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texBg); gl.uniform1i(u(waveProg, 'uBackdrop'), 2);
      gl.uniform2f(u(waveProg, 'uResolution'), canvas.width, canvas.height);
      gl.uniform1f(u(waveProg, 'uProgress'), p);
      gl.uniform1f(u(waveProg, 'uRawProgress'), rawT);
      gl.uniform1f(u(waveProg, 'uTime'), elapsed);
      gl.uniform1f(u(waveProg, 'uScale'), c.scale);
      gl.uniform1i(u(waveProg, 'uWaveShape'), c.waveShape);
      gl.uniform1i(u(waveProg, 'uWaveInvert'), c.waveDirection);
      gl.uniform2f(u(waveProg, 'uSource'), c.sourceX, 1.0 - c.sourceY);
      gl.uniform1f(u(waveProg, 'uArcSize'), c.arcSize);
      gl.uniform1f(u(waveProg, 'uArcAngle'), c.arcAngle);
      gl.uniform1f(u(waveProg, 'uBandWidth'), c.bandWidth);
      gl.uniform1f(u(waveProg, 'uTurbulence'), c.turbulence);
      gl.uniform1f(u(waveProg, 'uTurbulenceScale'), c.turbulenceScale);
      gl.uniform1i(u(waveProg, 'uMaskMode'), c.maskMode);
      gl.uniform1i(u(waveProg, 'uIncomingMode'), c.incomingMode);
      gl.uniform2f(u(waveProg, 'uCardSize'), c.cardWidth, c.cardHeight);
      gl.uniform1f(u(waveProg, 'uCornerRadius'), c.cornerRadius);
      gl.uniform1i(u(waveProg, 'uShowBackdrop'), backdropSrc ? c.showBackdrop : 0);
      gl.uniform1f(u(waveProg, 'uBackdropDim'), c.backdropDim);
      gl.uniform3f(u(waveProg, 'uBackdropTint'), c.backdropTint[0], c.backdropTint[1], c.backdropTint[2]);
      gl.uniform1f(u(waveProg, 'uBackdropTintMix'), c.backdropTintMix);
      gl.uniform1f(u(waveProg, 'uSwell'), c.swell);
      gl.uniform1f(u(waveProg, 'uBlur'), c.blur);
      gl.uniform1f(u(waveProg, 'uChromatic'), c.chromatic);
      gl.uniform1f(u(waveProg, 'uRimHighlight'), c.rimHighlight);
      gl.uniform1f(u(waveProg, 'uCoreBrightness'), c.coreBrightness);
      gl.uniform1f(u(waveProg, 'uShadowStrength'), c.shadowStrength);
      gl.uniform1f(u(waveProg, 'uVignetteStrength'), c.vignetteStrength);
      gl.uniform3fv(u(waveProg, 'uColors'), colorsFlat);
      gl.uniform1i(u(waveProg, 'uColorCount'), c.colorCount);
      gl.uniform1i(u(waveProg, 'uBlendMode'), c.blendMode);
      gl.uniform1f(u(waveProg, 'uColorIntensity'), c.colorIntensity);
      gl.uniform1f(u(waveProg, 'uColorSpread'), c.colorSpread);
      gl.uniform1f(u(waveProg, 'uColorSaturation'), c.colorSaturation);
      gl.uniform1f(u(waveProg, 'uEdgeCling'), c.edgeCling);
      gl.uniform1f(u(waveProg, 'uEdgeWipe'), c.edgeWipe);
      gl.uniform1f(u(waveProg, 'uEdgeWidth'), c.edgeWidth);
      gl.uniform1f(u(waveProg, 'uOuterGlow'), c.outerGlow);
      gl.uniform1f(u(waveProg, 'uOuterGlowSpread'), c.outerGlowSpread);
      gl.uniform1i(u(waveProg, 'uEchoCount'), c.echoCount);
      gl.uniform1f(u(waveProg, 'uEchoSpacing'), c.echoSpacing);
      gl.uniform1f(u(waveProg, 'uEchoDecay'), c.echoDecay);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (c.sparkCount > 0 && p > 0.01 && p < 0.99) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(sparkProg);
        gl.bindVertexArray(sVao);
        gl.uniform2f(u(sparkProg, 'uResolution'), canvas.width, canvas.height);
        gl.uniform1f(u(sparkProg, 'uProgress'), p);
        gl.uniform1f(u(sparkProg, 'uTime'), elapsed);
        gl.uniform1f(u(sparkProg, 'uScale'), c.scale);
        gl.uniform1i(u(sparkProg, 'uWaveShape'), c.waveShape);
        gl.uniform1i(u(sparkProg, 'uWaveInvert'), c.waveDirection);
        gl.uniform2f(u(sparkProg, 'uSource'), c.sourceX, 1.0 - c.sourceY);
        gl.uniform1f(u(sparkProg, 'uArcSize'), c.arcSize);
        gl.uniform1f(u(sparkProg, 'uArcAngle'), c.arcAngle);
        gl.uniform1f(u(sparkProg, 'uBandWidth'), c.bandWidth);
        gl.uniform2f(u(sparkProg, 'uCardSize'), c.cardWidth, c.cardHeight);
        gl.uniform1i(u(sparkProg, 'uMaskMode'), c.maskMode);
        gl.uniform1f(u(sparkProg, 'uSparkSize'), c.sparkSize);
        gl.uniform1f(u(sparkProg, 'uSparkSpeed'), c.sparkSpeed);
        gl.uniform1f(u(sparkProg, 'uSparkGather'), c.sparkGather);
        gl.uniform3fv(u(sparkProg, 'uColors'), colorsFlat);
        gl.uniform1i(u(sparkProg, 'uColorCount'), c.colorCount);
        gl.drawArrays(gl.POINTS, 0, c.sparkCount);
        gl.disable(gl.BLEND);
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      gl.deleteTexture(texOut);
      gl.deleteTexture(texIn);
      gl.deleteTexture(texBg);
      gl.deleteProgram(waveProg);
      gl.deleteProgram(sparkProg);
    };
  }, [outgoingSrc, incomingSrc, backdropSrc, progress, speed, onComplete]);

  return (
    <canvas
      ref={canvasRef}
      width={DEFAULT_CONFIG.width}
      height={DEFAULT_CONFIG.height}
      className={\`w-full h-auto block \${className}\`}
    />
  );
}
`;
}

export function generateAiAgentPrompt(
  params: InterferenceParams,
  sceneId: SceneId,
  aspectRatio: AspectRatioId,
  target: 'react' | 'html'
): string {
  const paletteColors = resolvePaletteColors(params);
  const code =
    target === 'react'
      ? generateReactComponentFile(params, aspectRatio)
      : generateSingleHtmlFile(params, sceneId, aspectRatio);
  const lang = target === 'react' ? 'tsx' : 'html';
  const filename =
    target === 'react' ? 'components/InterferenceTransition.tsx' : 'interference-transition.html';

  return `Please add this custom **Interference** optical wave gradient transition (by ${params.brandName || 'Deepak'}) to my project.

### Exact Effect Settings
- Wave shape: \`${params.waveShape}\` (${params.waveDirection}), origin \`(${Math.round(params.sourceX * 100)}%, ${Math.round(params.sourceY * 100)}%)\`, band width \`${Math.round(params.bandWidth * 100)}%\`, organic turbulence \`${params.turbulence}%\`
- Optics: swell \`${params.swell}%\`, progressive blur \`${params.blurAmount}%\`, RGB chromatic split \`${params.chromaticSplit}%\`, rim highlight \`${params.rimHighlight}%\`, core brightness \`${params.coreBrightness}%\`
- Colors: palette \`${params.paletteId}\` (${paletteColors.join(', ')}), blend mode \`${params.blendMode}\`, intensity \`${params.colorIntensity}%\`, saturation \`${params.colorSaturation}%\`
- Edges & Glow: edge cling \`${params.edgeCling}%\`, edge wipe \`${params.edgeWipe}%\`, outer glow \`${params.outerGlow}%\`
- Sparks & Echoes: \`${params.sparkCount}\` sparks, \`${params.echoCount}\` echoes (spacing \`${Math.round(params.echoSpacing * 100)}%\`, decay \`${Math.round(params.echoDecay * 100)}%\`)
- Mask: \`${params.layerMaskMode}\`, incoming mode \`${params.incomingMode}\`, aspect \`${aspectRatio}\`, corner radius \`${params.cornerRadius}px\`

### Integration Instructions
1. Save the complete standalone code below to \`${filename}\`.
2. ${
    target === 'react'
      ? 'Import `<InterferenceTransition outgoingSrc="..." incomingSrc="..." />` where the transition should appear. Pass `progress={0..1}` to drive it from state/scroll, or omit `progress` to auto-play.'
      : 'Open the HTML file directly or replace `makeDemoCanvas()` with your own image/video textures.'
  }
3. Preserve WebGL2 context safety and respect \`prefers-reduced-motion\` by skipping directly to the incoming layer when enabled.
4. Keep zero external dependencies—everything (shaders, particle sparks, and blending math) is self-contained inside this single file.

### Complete Single-File Code
\`\`\`${lang}
${code}
\`\`\`
`;
}
