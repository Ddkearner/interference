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

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
}

interface DoubleFBO {
  read: FBO;
  write: FBO;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  swap: () => void;
}

interface GLProgram {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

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

function createProgram(
  gl: WebGL2RenderingContext,
  vert: WebGLShader,
  fragSrc: string,
  uniformNames: string[]
): GLProgram {
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const program = gl.createProgram();
  if (!program) throw new Error('Could not create program.');
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || 'Program link error';
    gl.deleteProgram(program);
    throw new Error(info);
  }
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  for (const name of uniformNames) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return { program, uniforms };
}

export class FluidRenderer {
  private gl: WebGL2RenderingContext;
  private vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer;
  private vert: WebGLShader;
  private progSplat: GLProgram;
  private progAdvect: GLProgram;
  private progCurl: GLProgram;
  private progVorticity: GLProgram;
  private progDivergence: GLProgram;
  private progClear: GLProgram;
  private progPressure: GLProgram;
  private progGradSub: GLProgram;
  private progDisplay: GLProgram;

  private velocity: DoubleFBO;
  private dye: DoubleFBO;
  private divergence: FBO;
  private curl: FBO;
  private pressure: DoubleFBO;
  private internalFormat: number;
  private formatType: number;
  private simRes = 128;
  private dyeRes = 512;

  constructor(canvas: HTMLCanvasElement, simRes = 128, dyeRes = 512) {
    this.simRes = simRes;
    this.dyeRes = dyeRes;
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      throw new Error('WebGL2 is required for real fluid simulation.');
    }
    this.gl = gl;

    const extFloat =
      gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    this.internalFormat = extFloat ? gl.RGBA16F : gl.RGBA8;
    this.formatType = extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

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

    this.vert = compileShader(gl, gl.VERTEX_SHADER, FLUID_BASE_VERT);

    this.progSplat = createProgram(gl, this.vert, FLUID_SPLAT_FRAG, [
      'uTarget',
      'uAspectRatio',
      'uColor',
      'uPoint',
      'uRadius',
    ]);
    this.progAdvect = createProgram(gl, this.vert, FLUID_ADVECT_FRAG, [
      'uVelocity',
      'uSource',
      'uTexelSize',
      'uDt',
      'uDissipation',
    ]);
    this.progCurl = createProgram(gl, this.vert, FLUID_CURL_FRAG, ['uVelocity', 'uTexelSize']);
    this.progVorticity = createProgram(gl, this.vert, FLUID_VORTICITY_FRAG, [
      'uVelocity',
      'uCurl',
      'uCurlStrength',
      'uDt',
      'uTexelSize',
    ]);
    this.progDivergence = createProgram(gl, this.vert, FLUID_DIVERGENCE_FRAG, [
      'uVelocity',
      'uTexelSize',
    ]);
    this.progClear = createProgram(gl, this.vert, FLUID_CLEAR_FRAG, ['uTexture', 'uValue']);
    this.progPressure = createProgram(gl, this.vert, FLUID_PRESSURE_FRAG, [
      'uPressure',
      'uDivergence',
      'uTexelSize',
    ]);
    this.progGradSub = createProgram(gl, this.vert, FLUID_GRAD_SUB_FRAG, [
      'uPressure',
      'uVelocity',
      'uTexelSize',
    ]);
    this.progDisplay = createProgram(gl, this.vert, FLUID_DISPLAY_FRAG, [
      'uDye',
      'uMode',
      'uBgColor',
      'uSpecular',
      'uRelief',
      'uIridescence',
      'uTexelSize',
    ]);

    const aspect = Math.max(canvas.width, 1) / Math.max(canvas.height, 1);
    const velW = aspect >= 1 ? Math.round(this.simRes * aspect) : this.simRes;
    const velH = aspect >= 1 ? this.simRes : Math.round(this.simRes / aspect);
    const dW = aspect >= 1 ? Math.round(this.dyeRes * aspect) : this.dyeRes;
    const dH = aspect >= 1 ? this.dyeRes : Math.round(this.dyeRes / aspect);

    this.velocity = this.createDoubleFBO(velW, velH);
    this.dye = this.createDoubleFBO(dW, dH);
    this.divergence = this.createFBO(velW, velH);
    this.curl = this.createFBO(velW, velH);
    this.pressure = this.createDoubleFBO(velW, velH);
  }

  private createFBO(w: number, h: number): FBO {
    const gl = this.gl;
    const texture = gl.createTexture();
    if (!texture) throw new Error('Could not create FBO texture.');
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      this.internalFormat,
      w,
      h,
      0,
      gl.RGBA,
      this.formatType,
      null
    );

    const fbo = gl.createFramebuffer();
    if (!fbo) throw new Error('Could not create framebuffer.');
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    return {
      texture,
      fbo,
      width: w,
      height: h,
      texelSizeX: 1 / w,
      texelSizeY: 1 / h,
    };
  }

  private createDoubleFBO(w: number, h: number): DoubleFBO {
    const fbo1 = this.createFBO(w, h);
    const fbo2 = this.createFBO(w, h);
    return {
      read: fbo1,
      write: fbo2,
      width: w,
      height: h,
      texelSizeX: 1 / w,
      texelSizeY: 1 / h,
      swap() {
        const tmp = this.read;
        this.read = this.write;
        this.write = tmp;
      },
    };
  }

  private bindQuad(prog: GLProgram) {
    const gl = this.gl;
    gl.useProgram(prog.program);
    gl.bindVertexArray(this.vao);
    const loc = gl.getAttribLocation(prog.program, 'aPosition');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  private blit(target: FBO | null) {
    const gl = this.gl;
    if (target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, target.width, target.height);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  splat(
    x: number,
    y: number,
    dx: number,
    dy: number,
    colorHex: string,
    radius: number,
    forceScale = 1,
    subtractive = false
  ) {
    const gl = this.gl;
    const aspect = gl.canvas.width / Math.max(gl.canvas.height, 1);
    const scaledRadius = (radius * 0.008) * (aspect > 1 ? aspect : 1);

    this.bindQuad(this.progSplat);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.texture);
    gl.uniform1i(this.progSplat.uniforms.uTarget, 0);
    gl.uniform1f(this.progSplat.uniforms.uAspectRatio, aspect);
    gl.uniform2f(this.progSplat.uniforms.uPoint, x, y);
    gl.uniform3f(this.progSplat.uniforms.uColor, dx * forceScale, dy * forceScale, 0);
    gl.uniform1f(this.progSplat.uniforms.uRadius, scaledRadius);
    this.blit(this.velocity.write);
    this.velocity.swap();

    const [r, g, b] = hexToRgb(colorHex);
    const cr = subtractive ? Math.max(0.06, 1.0 - r) : r;
    const cg = subtractive ? Math.max(0.06, 1.0 - g) : g;
    const cb = subtractive ? Math.max(0.06, 1.0 - b) : b;
    gl.bindTexture(gl.TEXTURE_2D, this.dye.read.texture);
    gl.uniform1i(this.progSplat.uniforms.uTarget, 0);
    gl.uniform3f(this.progSplat.uniforms.uColor, cr, cg, cb);
    this.blit(this.dye.write);
    this.dye.swap();
  }

  burst(params: FluidParams) {
    const colors = [params.colorA, params.colorB, params.colorC];
    const sub = params.mode === 'ink';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + Math.random() * 0.4;
      const rx = 0.5 + Math.cos(a) * 0.14;
      const ry = 0.5 + Math.sin(a) * 0.18;
      this.splat(
        rx,
        ry,
        Math.cos(a) * params.force * 14,
        Math.sin(a) * params.force * 14,
        colors[i % 3],
        params.splatRadius * 1.15,
        1,
        sub
      );
    }
  }

  clear() {
    const gl = this.gl;
    for (const fbo of [
      this.velocity.read,
      this.velocity.write,
      this.dye.read,
      this.dye.write,
      this.pressure.read,
      this.pressure.write,
    ]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fbo);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  step(params: FluidParams, dt: number) {
    const gl = this.gl;
    const stepDt = Math.min(dt, 0.02);

    // 1. Curl
    this.bindQuad(this.progCurl);
    gl.uniform2f(
      this.progCurl.uniforms.uTexelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.texture);
    gl.uniform1i(this.progCurl.uniforms.uVelocity, 0);
    this.blit(this.curl);

    // 2. Vorticity confinement
    this.bindQuad(this.progVorticity);
    gl.uniform2f(
      this.progVorticity.uniforms.uTexelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.texture);
    gl.uniform1i(this.progVorticity.uniforms.uVelocity, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.curl.texture);
    gl.uniform1i(this.progVorticity.uniforms.uCurl, 1);
    gl.uniform1f(this.progVorticity.uniforms.uCurlStrength, params.curl);
    gl.uniform1f(this.progVorticity.uniforms.uDt, stepDt);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 3. Divergence
    this.bindQuad(this.progDivergence);
    gl.uniform2f(
      this.progDivergence.uniforms.uTexelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.texture);
    gl.uniform1i(this.progDivergence.uniforms.uVelocity, 0);
    this.blit(this.divergence);

    // 4. Damped pressure clear + Jacobi pressure solve (16 iterations)
    this.bindQuad(this.progClear);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.pressure.read.texture);
    gl.uniform1i(this.progClear.uniforms.uTexture, 0);
    gl.uniform1f(this.progClear.uniforms.uValue, 0.8);
    this.blit(this.pressure.write);
    this.pressure.swap();

    this.bindQuad(this.progPressure);
    gl.uniform2f(
      this.progPressure.uniforms.uTexelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.divergence.texture);
    gl.uniform1i(this.progPressure.uniforms.uDivergence, 1);
    for (let i = 0; i < 16; i++) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.pressure.read.texture);
      gl.uniform1i(this.progPressure.uniforms.uPressure, 0);
      this.blit(this.pressure.write);
      this.pressure.swap();
    }

    // 5. Subtract pressure gradient
    this.bindQuad(this.progGradSub);
    gl.uniform2f(
      this.progGradSub.uniforms.uTexelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.pressure.read.texture);
    gl.uniform1i(this.progGradSub.uniforms.uPressure, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.texture);
    gl.uniform1i(this.progGradSub.uniforms.uVelocity, 1);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 6. Advect velocity
    this.bindQuad(this.progAdvect);
    gl.uniform2f(
      this.progAdvect.uniforms.uTexelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.texture);
    gl.uniform1i(this.progAdvect.uniforms.uVelocity, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.texture);
    gl.uniform1i(this.progAdvect.uniforms.uSource, 1);
    gl.uniform1f(this.progAdvect.uniforms.uDt, stepDt * 32.0);
    gl.uniform1f(this.progAdvect.uniforms.uDissipation, params.velocityDissipation);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 7. Advect dye
    gl.uniform2f(
      this.progAdvect.uniforms.uTexelSize,
      this.dye.texelSizeX,
      this.dye.texelSizeY
    );
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.velocity.read.texture);
    gl.uniform1i(this.progAdvect.uniforms.uVelocity, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.dye.read.texture);
    gl.uniform1i(this.progAdvect.uniforms.uSource, 1);
    gl.uniform1f(this.progAdvect.uniforms.uDissipation, params.dyeDissipation);
    this.blit(this.dye.write);
    this.dye.swap();

    // 8. Final optical display pass
    const [br, bg, bb] = hexToRgb(params.bgColor);
    this.bindQuad(this.progDisplay);
    gl.uniform2f(
      this.progDisplay.uniforms.uTexelSize,
      this.dye.texelSizeX,
      this.dye.texelSizeY
    );
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.dye.read.texture);
    gl.uniform1i(this.progDisplay.uniforms.uDye, 0);
    gl.uniform1i(this.progDisplay.uniforms.uMode, FLUID_MODE_INDEX[params.mode]);
    gl.uniform3f(this.progDisplay.uniforms.uBgColor, br, bg, bb);
    gl.uniform1f(this.progDisplay.uniforms.uSpecular, params.specular / 100);
    gl.uniform1f(this.progDisplay.uniforms.uRelief, params.relief / 100);
    gl.uniform1f(this.progDisplay.uniforms.uIridescence, params.iridescence / 100);
    this.blit(null);
  }

  dispose() {
    const gl = this.gl;
    const fbos = [
      this.velocity.read,
      this.velocity.write,
      this.dye.read,
      this.dye.write,
      this.divergence,
      this.curl,
      this.pressure.read,
      this.pressure.write,
    ];
    for (const f of fbos) {
      gl.deleteTexture(f.texture);
      gl.deleteFramebuffer(f.fbo);
    }
    const progs = [
      this.progSplat,
      this.progAdvect,
      this.progCurl,
      this.progVorticity,
      this.progDivergence,
      this.progClear,
      this.progPressure,
      this.progGradSub,
      this.progDisplay,
    ];
    for (const p of progs) gl.deleteProgram(p.program);
    gl.deleteShader(this.vert);
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
  }
}
