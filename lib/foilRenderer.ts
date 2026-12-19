import type { FoilArtworkPair } from './foilArtwork';
import { FOIL_PATTERN_INDEX, type FoilParams } from './foilPresets';
import { FOIL_FRAG, FOIL_VERT } from './foilShaders';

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
  if (Number.isNaN(num)) return [0.7, 0.7, 0.75];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Could not allocate WebGL shader.');
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

export class FoilRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer;
  private artTex: WebGLTexture;
  private maskTex: WebGLTexture;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      throw new Error('WebGL2 is required for real foil and holographic shaders.');
    }
    this.gl = gl;

    const vert = compileShader(gl, gl.VERTEX_SHADER, FOIL_VERT);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FOIL_FRAG);
    const program = gl.createProgram();
    if (!program) throw new Error('Could not allocate WebGL program.');
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program) || 'Program link failed';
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

    const aPos = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    this.artTex = this.createEmptyTexture();
    this.maskTex = this.createEmptyTexture();

    const names = [
      'uArtTex',
      'uMaskTex',
      'uResolution',
      'uTilt',
      'uTime',
      'uPattern',
      'uBaseColor',
      'uFoilColor',
      'uMetalness',
      'uIridescence',
      'uFilmThickness',
      'uAnisotropy',
      'uEmboss',
      'uGlare',
      'uRoughness',
      'uPatternScale',
      'uRimCatch',
      'uInvertFoil',
      'uCornerRadius',
      'uIsBadge',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(program, n);
    }
  }

  private createEmptyTexture(): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture();
    if (!tex) throw new Error('Could not create texture.');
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
      new Uint8Array([0, 0, 0, 0])
    );
    return tex;
  }

  uploadArtwork(pair: FoilArtworkPair) {
    const gl = this.gl;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    gl.bindTexture(gl.TEXTURE_2D, this.artTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pair.art);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pair.mask);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  render(params: FoilParams, tilt: { x: number; y: number }, timeSec: number) {
    const gl = this.gl;
    const w = gl.canvas.width;
    const h = gl.canvas.height;

    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.artTex);
    gl.uniform1i(this.uniforms.uArtTex, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.uniform1i(this.uniforms.uMaskTex, 1);

    const [br, bg, bb] = hexToRgb(params.baseColor);
    const [fr, fg, fb] = hexToRgb(params.foilColor);

    gl.uniform2f(this.uniforms.uResolution, w, h);
    gl.uniform2f(this.uniforms.uTilt, tilt.x, tilt.y);
    gl.uniform1f(this.uniforms.uTime, timeSec);
    gl.uniform1i(this.uniforms.uPattern, FOIL_PATTERN_INDEX[params.pattern]);
    gl.uniform3f(this.uniforms.uBaseColor, br, bg, bb);
    gl.uniform3f(this.uniforms.uFoilColor, fr, fg, fb);
    gl.uniform1f(this.uniforms.uMetalness, params.metalness / 100);
    gl.uniform1f(this.uniforms.uIridescence, params.iridescence / 100);
    gl.uniform1f(this.uniforms.uFilmThickness, params.filmThickness);
    gl.uniform1f(this.uniforms.uAnisotropy, params.anisotropy / 100);
    gl.uniform1f(this.uniforms.uEmboss, params.embossDepth / 100);
    gl.uniform1f(this.uniforms.uGlare, params.glare / 100);
    gl.uniform1f(this.uniforms.uRoughness, params.roughness / 100);
    gl.uniform1f(this.uniforms.uPatternScale, params.patternScale / 100);
    gl.uniform1f(this.uniforms.uRimCatch, params.rimCatch / 100);
    gl.uniform1f(this.uniforms.uInvertFoil, params.invertArtFoil ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.uCornerRadius, 0.05);
    gl.uniform1f(this.uniforms.uIsBadge, params.format === 'badge' ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  dispose() {
    const gl = this.gl;
    gl.deleteTexture(this.artTex);
    gl.deleteTexture(this.maskTex);
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
