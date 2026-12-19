import { REVEAL_EFFECT_INDEX, type RevealParams } from './revealPresets';
import { REVEAL_FRAG, REVEAL_VERT } from './revealShaders';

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
  if (Number.isNaN(num)) return [1, 1, 1];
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

export class RevealRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer;
  private texFrom: WebGLTexture;
  private texTo: WebGLTexture;
  private fromSize = { w: 1600, h: 900 };
  private toSize = { w: 1600, h: 900 };
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      throw new Error('WebGL2 is required for Optical Image Reveals.');
    }
    this.gl = gl;

    const vert = compileShader(gl, gl.VERTEX_SHADER, REVEAL_VERT);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, REVEAL_FRAG);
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

    this.texFrom = this.createTex();
    this.texTo = this.createTex();

    const names = [
      'uFrom',
      'uTo',
      'uResolution',
      'uFromSize',
      'uToSize',
      'uProgress',
      'uEffect',
      'uAngle',
      'uCellSize',
      'uStrength',
      'uSoftness',
      'uAccent',
      'uOrigin',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(program, n);
    }
  }

  private createTex(): WebGLTexture {
    const gl = this.gl;
    const t = gl.createTexture();
    if (!t) throw new Error('Could not create texture.');
    gl.bindTexture(gl.TEXTURE_2D, t);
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
      new Uint8Array([18, 18, 24, 255])
    );
    return t;
  }

  upload(slot: 'from' | 'to', source: HTMLCanvasElement | HTMLImageElement) {
    const gl = this.gl;
    const w = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const h = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    const tex = slot === 'from' ? this.texFrom : this.texTo;
    if (slot === 'from') this.fromSize = { w, h };
    else this.toSize = { w, h };

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  render(params: RevealParams, progress: number, origin: { x: number; y: number }) {
    const gl = this.gl;
    const w = gl.canvas.width;
    const h = gl.canvas.height;
    const [ar, ag, ab] = hexToRgb(params.accentColor);
    const p = params.invertDirection ? 1 - progress : progress;

    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texFrom);
    gl.uniform1i(this.uniforms.uFrom, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texTo);
    gl.uniform1i(this.uniforms.uTo, 1);

    gl.uniform2f(this.uniforms.uResolution, w, h);
    gl.uniform2f(this.uniforms.uFromSize, Math.max(this.fromSize.w, 1), Math.max(this.fromSize.h, 1));
    gl.uniform2f(this.uniforms.uToSize, Math.max(this.toSize.w, 1), Math.max(this.toSize.h, 1));
    gl.uniform1f(this.uniforms.uProgress, p);
    gl.uniform1i(this.uniforms.uEffect, REVEAL_EFFECT_INDEX[params.effect]);
    gl.uniform1f(this.uniforms.uAngle, (params.angle * Math.PI) / 180);
    gl.uniform1f(this.uniforms.uCellSize, params.cellSize);
    gl.uniform1f(this.uniforms.uStrength, params.strength / 100);
    gl.uniform1f(this.uniforms.uSoftness, params.softness / 100);
    gl.uniform3f(this.uniforms.uAccent, ar, ag, ab);
    gl.uniform2f(this.uniforms.uOrigin, origin.x, origin.y);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  dispose() {
    const gl = this.gl;
    gl.deleteTexture(this.texFrom);
    gl.deleteTexture(this.texTo);
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
