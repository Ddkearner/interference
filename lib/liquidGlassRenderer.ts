import { GLASS_PROFILE_INDEX, type GlassParams } from './liquidGlassPresets';
import { GLASS_FRAG, GLASS_VERT } from './liquidGlassShaders';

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

export class LiquidGlassRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer;
  private texture: WebGLTexture;
  private texW = 1600;
  private texH = 900;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      throw new Error('WebGL2 is required for real optical glass refraction.');
    }
    this.gl = gl;

    const vert = compileShader(gl, gl.VERTEX_SHADER, GLASS_VERT);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, GLASS_FRAG);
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

    const tex = gl.createTexture();
    if (!tex) throw new Error('Could not create texture.');
    this.texture = tex;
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
      'uBg',
      'uResolution',
      'uTexSize',
      'uCenter',
      'uHalfSize',
      'uRadius',
      'uProfile',
      'uIor',
      'uBezel',
      'uRefraction',
      'uZoom',
      'uDispersion',
      'uFrost',
      'uSpecular',
      'uRimGlow',
      'uShadow',
      'uTint',
      'uTintAmount',
      'uDichroic',
      'uRibCount',
      'uRippleMotion',
      'uTime',
      'uRippleCenter',
      'uRippleAge',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(program, n);
    }
  }

  uploadTexture(source: HTMLCanvasElement | HTMLImageElement | ImageBitmap) {
    const gl = this.gl;
    this.texW = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    this.texH = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    // Keep FLIP_Y false so texture UV (0,0) is top-left matching DOM pointer coords
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  render(
    params: GlassParams,
    centerNorm: { x: number; y: number },
    timeSec: number,
    ripple: { x: number; y: number; age: number }
  ) {
    const gl = this.gl;
    const w = gl.canvas.width;
    const h = gl.canvas.height;
    const scale = w / 1280;

    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.uniform1i(this.uniforms.uBg, 0);

    const [tr, tg, tb] = hexToRgb(params.tintColor);

    gl.uniform2f(this.uniforms.uResolution, w, h);
    gl.uniform2f(this.uniforms.uTexSize, Math.max(this.texW, 1), Math.max(this.texH, 1));
    gl.uniform2f(this.uniforms.uCenter, centerNorm.x * w, centerNorm.y * h);
    gl.uniform2f(
      this.uniforms.uHalfSize,
      (params.width * 0.5) * scale,
      (params.height * 0.5) * scale
    );
    gl.uniform1f(this.uniforms.uRadius, params.cornerRadius * scale);
    gl.uniform1i(this.uniforms.uProfile, GLASS_PROFILE_INDEX[params.profile]);
    gl.uniform1f(this.uniforms.uIor, params.ior);
    gl.uniform1f(this.uniforms.uBezel, params.bezelWidth * scale);
    gl.uniform1f(this.uniforms.uRefraction, params.refraction / 100);
    gl.uniform1f(this.uniforms.uZoom, params.zoom);
    gl.uniform1f(this.uniforms.uDispersion, params.dispersion / 100);
    gl.uniform1f(this.uniforms.uFrost, params.frost * scale);
    gl.uniform1f(this.uniforms.uSpecular, params.specular / 100);
    gl.uniform1f(this.uniforms.uRimGlow, params.rimGlow / 100);
    gl.uniform1f(this.uniforms.uShadow, params.shadow / 100);
    gl.uniform3f(this.uniforms.uTint, tr, tg, tb);
    gl.uniform1f(this.uniforms.uTintAmount, params.tintAmount / 100);
    gl.uniform1f(this.uniforms.uDichroic, params.dichroic / 100);
    gl.uniform1f(this.uniforms.uRibCount, params.ribCount);
    gl.uniform1f(this.uniforms.uRippleMotion, params.rippleMotion / 100);
    gl.uniform1f(this.uniforms.uTime, timeSec);
    gl.uniform2f(this.uniforms.uRippleCenter, ripple.x * w, ripple.y * h);
    gl.uniform1f(this.uniforms.uRippleAge, ripple.age);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  dispose() {
    const gl = this.gl;
    gl.deleteTexture(this.texture);
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
