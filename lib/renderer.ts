import type { InterferenceParams } from '@/types/interference';
import { hexToRgbVec, resolvePaletteColors } from './presets';
import { FULLSCREEN_VERT, INTERFERENCE_FRAG, SPARK_FRAG, SPARK_VERT } from './shaders';

const MAX_SPARKS = 240;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string
): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const program = gl.createProgram();
  if (!program) throw new Error('Unable to create program');
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || 'Unknown link error';
    gl.deleteProgram(program);
    throw new Error(info);
  }
  return program;
}

function createTexture(gl: WebGL2RenderingContext): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error('Unable to create texture');
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([16, 16, 20, 255])
  );
  return tex;
}

function deterministicSparkSeeds(count: number): Float32Array {
  const data = new Float32Array(count * 4);
  let state = 48271;
  const rand = () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    data[i * 4 + 0] = rand();
    data[i * 4 + 1] = rand();
    data[i * 4 + 2] = rand();
    data[i * 4 + 3] = rand();
  }
  return data;
}

export class InterferenceRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private waveProgram: WebGLProgram;
  private sparkProgram: WebGLProgram;
  private waveVao: WebGLVertexArrayObject;
  private sparkVao: WebGLVertexArrayObject;
  private sparkBuffer: WebGLBuffer;
  private texOutgoing: WebGLTexture;
  private texIncoming: WebGLTexture;
  private texBackdrop: WebGLTexture;
  private waveUniforms: Record<string, WebGLUniformLocation | null> = {};
  private sparkUniforms: Record<string, WebGLUniformLocation | null> = {};
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      throw new Error('WebGL2 is not available in this browser.');
    }
    this.gl = gl;

    this.waveProgram = createProgram(gl, FULLSCREEN_VERT, INTERFERENCE_FRAG);
    this.sparkProgram = createProgram(gl, SPARK_VERT, SPARK_FRAG);

    const wVao = gl.createVertexArray();
    if (!wVao) throw new Error('Unable to create VAO');
    this.waveVao = wVao;

    const sVao = gl.createVertexArray();
    if (!sVao) throw new Error('Unable to create spark VAO');
    this.sparkVao = sVao;

    const sBuf = gl.createBuffer();
    if (!sBuf) throw new Error('Unable to create spark buffer');
    this.sparkBuffer = sBuf;

    gl.bindVertexArray(this.sparkVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sparkBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, deterministicSparkSeeds(MAX_SPARKS), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.texOutgoing = createTexture(gl);
    this.texIncoming = createTexture(gl);
    this.texBackdrop = createTexture(gl);

    this.cacheUniformLocations();
  }

  private cacheUniformLocations() {
    const gl = this.gl;
    const wNames = [
      'uOutgoing',
      'uIncoming',
      'uBackdrop',
      'uResolution',
      'uProgress',
      'uRawProgress',
      'uTime',
      'uScale',
      'uWaveShape',
      'uWaveInvert',
      'uSource',
      'uArcSize',
      'uArcAngle',
      'uBandWidth',
      'uTurbulence',
      'uTurbulenceScale',
      'uMaskMode',
      'uIncomingMode',
      'uCardSize',
      'uCornerRadius',
      'uShowBackdrop',
      'uBackdropDim',
      'uBackdropTint',
      'uBackdropTintMix',
      'uSwell',
      'uBlur',
      'uChromatic',
      'uRimHighlight',
      'uCoreBrightness',
      'uShadowStrength',
      'uVignetteStrength',
      'uColors',
      'uColorCount',
      'uBlendMode',
      'uColorIntensity',
      'uColorSpread',
      'uColorSaturation',
      'uEdgeCling',
      'uEdgeWipe',
      'uEdgeWidth',
      'uOuterGlow',
      'uOuterGlowSpread',
      'uEchoCount',
      'uEchoSpacing',
      'uEchoDecay',
    ];
    wNames.forEach((n) => {
      this.waveUniforms[n] = gl.getUniformLocation(this.waveProgram, n);
    });

    const sNames = [
      'uResolution',
      'uProgress',
      'uTime',
      'uScale',
      'uWaveShape',
      'uWaveInvert',
      'uSource',
      'uArcSize',
      'uArcAngle',
      'uBandWidth',
      'uCardSize',
      'uMaskMode',
      'uSparkSize',
      'uSparkSpeed',
      'uSparkGather',
      'uColors',
      'uColorCount',
    ];
    sNames.forEach((n) => {
      this.sparkUniforms[n] = gl.getUniformLocation(this.sparkProgram, n);
    });
  }

  public uploadTexture(slot: 'outgoing' | 'incoming' | 'backdrop', source: TexImageSource) {
    if (this.disposed) return;
    const gl = this.gl;
    const tex =
      slot === 'outgoing'
        ? this.texOutgoing
        : slot === 'incoming'
          ? this.texIncoming
          : this.texBackdrop;

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }

  public resize(width: number, height: number) {
    if (this.disposed) return;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.gl.viewport(0, 0, width, height);
  }

  public render(
    params: InterferenceParams,
    easedProgress: number,
    rawProgress: number,
    elapsedSec: number
  ) {
    if (this.disposed) return;
    const gl = this.gl;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (w <= 0 || h <= 0) return;

    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const paletteHexes = resolvePaletteColors(params);
    const colorArray = new Float32Array(21);
    for (let i = 0; i < 7; i++) {
      const hex = paletteHexes[i % paletteHexes.length];
      const [r, g, b] = hexToRgbVec(hex);
      colorArray[i * 3 + 0] = r;
      colorArray[i * 3 + 1] = g;
      colorArray[i * 3 + 2] = b;
    }
    const colorCount = Math.min(7, Math.max(2, paletteHexes.length));

    const maskModeInt = params.layerMaskMode === 'card' ? 0 : params.layerMaskMode === 'alpha' ? 1 : 2;
    const blendInt = params.blendMode === 'normal' ? 0 : params.blendMode === 'screen' ? 1 : 2;
    const arcAngleRad = (params.arcAngle * Math.PI) / 180;
    const scaleFactor = params.scale / 100;
    const srcYGl = 1.0 - params.sourceY;
    const cornerNorm = (params.cornerRadius / 720) * scaleFactor;
    const [btR, btG, btB] = hexToRgbVec(params.backdropTint);

    gl.disable(gl.BLEND);
    gl.useProgram(this.waveProgram);
    gl.bindVertexArray(this.waveVao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texOutgoing);
    gl.uniform1i(this.waveUniforms.uOutgoing, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texIncoming);
    gl.uniform1i(this.waveUniforms.uIncoming, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.texBackdrop);
    gl.uniform1i(this.waveUniforms.uBackdrop, 2);

    gl.uniform2f(this.waveUniforms.uResolution, w, h);
    gl.uniform1f(this.waveUniforms.uProgress, easedProgress);
    gl.uniform1f(this.waveUniforms.uRawProgress, rawProgress);
    gl.uniform1f(this.waveUniforms.uTime, elapsedSec);
    gl.uniform1f(this.waveUniforms.uScale, scaleFactor);

    gl.uniform1i(this.waveUniforms.uWaveShape, params.waveShape === 'ring' ? 0 : 1);
    gl.uniform1i(this.waveUniforms.uWaveInvert, params.waveDirection === 'inward' ? 1 : 0);
    gl.uniform2f(this.waveUniforms.uSource, params.sourceX, srcYGl);
    gl.uniform1f(this.waveUniforms.uArcSize, params.arcSize);
    gl.uniform1f(this.waveUniforms.uArcAngle, -arcAngleRad);
    gl.uniform1f(this.waveUniforms.uBandWidth, params.bandWidth);
    gl.uniform1f(this.waveUniforms.uTurbulence, params.turbulence / 100);
    gl.uniform1f(this.waveUniforms.uTurbulenceScale, params.turbulenceScale);

    gl.uniform1i(this.waveUniforms.uMaskMode, maskModeInt);
    gl.uniform1i(this.waveUniforms.uIncomingMode, params.incomingMode === 'layer' ? 0 : 1);
    gl.uniform2f(this.waveUniforms.uCardSize, params.cardWidth, params.cardHeight);
    gl.uniform1f(this.waveUniforms.uCornerRadius, cornerNorm);
    gl.uniform1i(this.waveUniforms.uShowBackdrop, params.showBackdrop ? 1 : 0);
    gl.uniform1f(this.waveUniforms.uBackdropDim, params.backdropDim / 100);
    gl.uniform3f(this.waveUniforms.uBackdropTint, btR, btG, btB);
    gl.uniform1f(this.waveUniforms.uBackdropTintMix, params.backdropTintMix / 100);

    gl.uniform1f(this.waveUniforms.uSwell, params.swell / 100);
    gl.uniform1f(this.waveUniforms.uBlur, params.blurAmount / 100);
    gl.uniform1f(this.waveUniforms.uChromatic, params.chromaticSplit / 100);
    gl.uniform1f(this.waveUniforms.uRimHighlight, params.rimHighlight / 100);
    gl.uniform1f(this.waveUniforms.uCoreBrightness, params.coreBrightness / 100);
    gl.uniform1f(this.waveUniforms.uShadowStrength, params.shadowStrength / 100);
    gl.uniform1f(this.waveUniforms.uVignetteStrength, params.vignetteStrength / 100);

    gl.uniform3fv(this.waveUniforms.uColors, colorArray);
    gl.uniform1i(this.waveUniforms.uColorCount, colorCount);
    gl.uniform1i(this.waveUniforms.uBlendMode, blendInt);
    gl.uniform1f(this.waveUniforms.uColorIntensity, params.colorIntensity / 100);
    gl.uniform1f(this.waveUniforms.uColorSpread, params.colorSpread / 100);
    gl.uniform1f(this.waveUniforms.uColorSaturation, params.colorSaturation / 100);
    gl.uniform1f(this.waveUniforms.uEdgeCling, params.edgeCling / 100);
    gl.uniform1f(this.waveUniforms.uEdgeWipe, params.edgeWipe / 100);
    gl.uniform1f(this.waveUniforms.uEdgeWidth, params.edgeWidth / 100);
    gl.uniform1f(this.waveUniforms.uOuterGlow, params.outerGlow / 100);
    gl.uniform1f(this.waveUniforms.uOuterGlowSpread, params.outerGlowSpread / 100);

    gl.uniform1i(this.waveUniforms.uEchoCount, Math.round(params.echoCount));
    gl.uniform1f(this.waveUniforms.uEchoSpacing, params.echoSpacing);
    gl.uniform1f(this.waveUniforms.uEchoDecay, params.echoDecay);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const sparkCount = Math.min(MAX_SPARKS, Math.max(0, Math.round(params.sparkCount)));
    if (sparkCount > 0 && easedProgress > 0.01 && easedProgress < 0.99) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(this.sparkProgram);
      gl.bindVertexArray(this.sparkVao);

      gl.uniform2f(this.sparkUniforms.uResolution, w, h);
      gl.uniform1f(this.sparkUniforms.uProgress, easedProgress);
      gl.uniform1f(this.sparkUniforms.uTime, elapsedSec);
      gl.uniform1f(this.sparkUniforms.uScale, scaleFactor);
      gl.uniform1i(this.sparkUniforms.uWaveShape, params.waveShape === 'ring' ? 0 : 1);
      gl.uniform1i(this.sparkUniforms.uWaveInvert, params.waveDirection === 'inward' ? 1 : 0);
      gl.uniform2f(this.sparkUniforms.uSource, params.sourceX, srcYGl);
      gl.uniform1f(this.sparkUniforms.uArcSize, params.arcSize);
      gl.uniform1f(this.sparkUniforms.uArcAngle, -arcAngleRad);
      gl.uniform1f(this.sparkUniforms.uBandWidth, params.bandWidth);
      gl.uniform2f(this.sparkUniforms.uCardSize, params.cardWidth, params.cardHeight);
      gl.uniform1i(this.sparkUniforms.uMaskMode, maskModeInt);
      gl.uniform1f(this.sparkUniforms.uSparkSize, params.sparkSize);
      gl.uniform1f(this.sparkUniforms.uSparkSpeed, params.sparkSpeed);
      gl.uniform1f(this.sparkUniforms.uSparkGather, params.sparkGather / 100);
      gl.uniform3fv(this.sparkUniforms.uColors, colorArray);
      gl.uniform1i(this.sparkUniforms.uColorCount, colorCount);

      gl.drawArrays(gl.POINTS, 0, sparkCount);
      gl.disable(gl.BLEND);
    }

    gl.bindVertexArray(null);
  }

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    gl.deleteTexture(this.texOutgoing);
    gl.deleteTexture(this.texIncoming);
    gl.deleteTexture(this.texBackdrop);
    gl.deleteBuffer(this.sparkBuffer);
    gl.deleteVertexArray(this.waveVao);
    gl.deleteVertexArray(this.sparkVao);
    gl.deleteProgram(this.waveProgram);
    gl.deleteProgram(this.sparkProgram);
  }
}
