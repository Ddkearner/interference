import { INDIAN_MODE_INDEX, type IndianParams } from './indianPresets';
import { INDIAN_FRAG, INDIAN_VERT } from './indianShaders';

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
  if (Number.isNaN(num)) return [0.9, 0.72, 0.4];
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

export class IndianCraftRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      throw new Error('WebGL2 is required for Kala — Indian Craft.');
    }
    this.gl = gl;

    const vert = compileShader(gl, gl.VERTEX_SHADER, INDIAN_VERT);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, INDIAN_FRAG);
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

    const names = [
      'uResolution',
      'uPointer',
      'uTime',
      'uMode',
      'uBg',
      'uPrimary',
      'uAccent',
      'uSymmetry',
      'uDensity',
      'uShimmer',
      'uWarmth',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(program, n);
    }
  }

  render(params: IndianParams, pointer: { x: number; y: number }, timeSec: number) {
    const gl = this.gl;
    const w = gl.canvas.width;
    const h = gl.canvas.height;
    const [br, bg, bb] = hexToRgb(params.bgColor);
    const [pr, pg, pb] = hexToRgb(params.primaryColor);
    const [ar, ag, ab] = hexToRgb(params.accentColor);

    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.uniform2f(this.uniforms.uResolution, w, h);
    gl.uniform2f(this.uniforms.uPointer, pointer.x, pointer.y);
    gl.uniform1f(this.uniforms.uTime, timeSec * Math.max(0.05, params.speed));
    gl.uniform1i(this.uniforms.uMode, INDIAN_MODE_INDEX[params.mode]);
    gl.uniform3f(this.uniforms.uBg, br, bg, bb);
    gl.uniform3f(this.uniforms.uPrimary, pr, pg, pb);
    gl.uniform3f(this.uniforms.uAccent, ar, ag, ab);
    gl.uniform1f(this.uniforms.uSymmetry, params.symmetry);
    gl.uniform1f(this.uniforms.uDensity, params.density / 100);
    gl.uniform1f(this.uniforms.uShimmer, params.shimmer / 100);
    gl.uniform1f(this.uniforms.uWarmth, params.warmth / 100);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  dispose() {
    const gl = this.gl;
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
