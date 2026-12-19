import { FLARE_TONE_INDEX, type CameraParams } from './cameraPresets';
import { CAMERA_FRAG, CAMERA_VERT } from './cameraShaders';

function hexToRgb(hex: string): [number, number, number] {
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
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type);
  if (!s) throw new Error('Could not create shader.');
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(s) || 'Shader compile error';
    gl.deleteShader(s);
    throw new Error(info);
  }
  return s;
}

export class CameraOpticsRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer;
  private texImage: WebGLTexture;
  private imageSize = { w: 1600, h: 1000 };
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      throw new Error('WebGL2 is required for Camera & Film Optics.');
    }
    this.gl = gl;

    const vert = compileShader(gl, gl.VERTEX_SHADER, CAMERA_VERT);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, CAMERA_FRAG);
    const program = gl.createProgram();
    if (!program) throw new Error('Could not create program.');
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program) || 'Program link error';
      gl.deleteProgram(program);
      throw new Error(log);
    }
    this.program = program;

    const vao = gl.createVertexArray();
    if (!vao) throw new Error('Could not create VAO.');
    this.vao = vao;
    gl.bindVertexArray(vao);

    const vbo = gl.createBuffer();
    if (!vbo) throw new Error('Could not create VBO.');
    this.vbo = vbo;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const loc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    if (!tex) throw new Error('Could not create texture.');
    this.texImage = tex;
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
      new Uint8Array([16, 16, 22, 255])
    );

    const names = [
      'uImage',
      'uResolution',
      'uImageSize',
      'uFocusPos',
      'uTime',
      'uDistortion',
      'uChromatic',
      'uFieldBlur',
      'uVignette',
      'uHalation',
      'uHalationThreshold',
      'uHalationColor',
      'uAnamorphic',
      'uGhostFlare',
      'uFlareTone',
      'uGrain',
      'uGateWeave',
      'uFilmTone',
      'uWarmth',
      'uMonochrome',
      'uLightLeak',
      'uSplitPrism',
      'uFocusError',
      'uPrismSize',
      'uReticle',
      'uBypass',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(program, n);
    }
  }

  upload(source: HTMLCanvasElement | HTMLImageElement) {
    const gl = this.gl;
    const w = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const h = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    this.imageSize = { w: Math.max(w, 1), h: Math.max(h, 1) };

    gl.bindTexture(gl.TEXTURE_2D, this.texImage);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  render(
    params: CameraParams,
    focusPos: { x: number; y: number },
    timeSec: number,
    bypass = false
  ) {
    const gl = this.gl;
    const w = gl.canvas.width;
    const h = gl.canvas.height;
    const [hr, hg, hb] = hexToRgb(params.halationColor);

    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texImage);
    gl.uniform1i(this.uniforms.uImage, 0);

    gl.uniform2f(this.uniforms.uResolution, w, h);
    gl.uniform2f(this.uniforms.uImageSize, this.imageSize.w, this.imageSize.h);
    gl.uniform2f(this.uniforms.uFocusPos, focusPos.x, focusPos.y);
    gl.uniform1f(this.uniforms.uTime, params.animate ? timeSec : 0);

    gl.uniform1f(this.uniforms.uDistortion, params.distortion / 100);
    gl.uniform1f(this.uniforms.uChromatic, params.chromatic / 100);
    gl.uniform1f(this.uniforms.uFieldBlur, params.fieldBlur / 100);
    gl.uniform1f(this.uniforms.uVignette, params.vignette / 100);

    gl.uniform1f(this.uniforms.uHalation, params.halation / 100);
    gl.uniform1f(this.uniforms.uHalationThreshold, params.halationThreshold / 100);
    gl.uniform3f(this.uniforms.uHalationColor, hr, hg, hb);
    gl.uniform1f(this.uniforms.uAnamorphic, params.anamorphic / 100);
    gl.uniform1f(this.uniforms.uGhostFlare, params.ghostFlare / 100);
    gl.uniform1i(this.uniforms.uFlareTone, FLARE_TONE_INDEX[params.flareTone]);
    gl.uniform1f(this.uniforms.uGrain, params.grain / 100);
    gl.uniform1f(this.uniforms.uGateWeave, params.gateWeave / 100);
    gl.uniform1f(this.uniforms.uFilmTone, params.filmTone / 100);
    gl.uniform1f(this.uniforms.uWarmth, params.warmth / 50);
    gl.uniform1f(this.uniforms.uMonochrome, params.monochrome / 100);
    gl.uniform1f(this.uniforms.uLightLeak, params.lightLeak / 100);

    gl.uniform1i(this.uniforms.uSplitPrism, params.splitPrism ? 1 : 0);
    gl.uniform1f(this.uniforms.uFocusError, params.focusError / 100);
    gl.uniform1f(this.uniforms.uPrismSize, params.prismSize / 100);
    gl.uniform1i(this.uniforms.uReticle, params.reticle ? 1 : 0);
    gl.uniform1i(this.uniforms.uBypass, bypass ? 1 : 0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  dispose() {
    const gl = this.gl;
    gl.deleteTexture(this.texImage);
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
