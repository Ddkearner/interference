import { TYPE_MODE_INDEX, type TypeParams } from './typePresets';
import { TYPE_FRAG, TYPE_VERT } from './typeShaders';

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

function getFontFamily(font: TypeParams['font']): string {
  if (font === 'serif') return 'Georgia, "Times New Roman", serif';
  if (font === 'mono') return '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  return '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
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

export class OpticalTypeRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer;
  private fillTex: WebGLTexture;
  private strokeTex: WebGLTexture;
  private maskCanvas: HTMLCanvasElement;
  private strokeCanvas: HTMLCanvasElement;
  private lastMaskKey = '';
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      throw new Error('WebGL2 is required for Optical Typography.');
    }
    this.gl = gl;

    const vert = compileShader(gl, gl.VERTEX_SHADER, TYPE_VERT);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, TYPE_FRAG);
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

    this.fillTex = this.createTex();
    this.strokeTex = this.createTex();

    this.maskCanvas = document.createElement('canvas');
    this.maskCanvas.width = 1600;
    this.maskCanvas.height = 1000;
    this.strokeCanvas = document.createElement('canvas');
    this.strokeCanvas.width = 1600;
    this.strokeCanvas.height = 1000;

    const names = [
      'uFillTex',
      'uStrokeTex',
      'uResolution',
      'uPointer',
      'uTime',
      'uProgress',
      'uMode',
      'uBg',
      'uFg',
      'uAccent',
      'uIntensity',
      'uDensity',
      'uChromatic',
      'uAngle',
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
      new Uint8Array([0, 0, 0, 0])
    );
    return t;
  }

  private ensureMasks(params: TypeParams) {
    const key = [
      params.text,
      params.subtext,
      params.font,
      params.weight,
      params.tracking,
      params.uppercase ? 1 : 0,
      params.strokeWidth,
    ].join('|');
    if (key === this.lastMaskKey) return;
    this.lastMaskKey = key;

    const text = (params.text || 'Interference').trim();
    const displayText = params.uppercase ? text.toUpperCase() : text;
    const w = this.maskCanvas.width;
    const h = this.maskCanvas.height;
    const family = getFontFamily(params.font);

    // Measure & auto-fit cleanly to canvas width
    const drawMask = (canvas: HTMLCanvasElement, stroked: boolean) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);

      let fontSize = 230;
      const maxW = w * 0.84;
      ctx.font = `${params.weight} ${fontSize}px ${family}`;
      if ('letterSpacing' in ctx) {
        (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${params.tracking}px`;
      }
      const measured = ctx.measureText(displayText).width;
      if (measured > maxW) {
        fontSize = Math.max(54, Math.floor((fontSize * maxW) / measured));
        ctx.font = `${params.weight} ${fontSize}px ${family}`;
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const yMain = params.subtext.trim() ? h * 0.47 : h * 0.51;

      if (stroked) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, params.strokeWidth * 2.2);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeText(displayText, w / 2, yMain);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(displayText, w / 2, yMain);
      }

      if (params.subtext.trim() && !stroked) {
        ctx.font = `600 30px "JetBrains Mono", ui-monospace, monospace`;
        if ('letterSpacing' in ctx) {
          (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '9px';
        }
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        ctx.fillText(params.subtext.trim().toUpperCase(), w / 2, h * 0.65);
      }
    };

    drawMask(this.maskCanvas, false);
    drawMask(this.strokeCanvas, true);

    const gl = this.gl;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fillTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.maskCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.strokeTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.strokeCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  render(
    params: TypeParams,
    pointer: { x: number; y: number },
    timeSec: number,
    progress: number
  ) {
    this.ensureMasks(params);
    const gl = this.gl;
    const w = gl.canvas.width;
    const h = gl.canvas.height;
    const [br, bg, bb] = hexToRgb(params.bgColor);
    const [fr, fg, fb] = hexToRgb(params.fgColor);
    const [ar, ag, ab] = hexToRgb(params.accentColor);

    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.fillTex);
    gl.uniform1i(this.uniforms.uFillTex, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.strokeTex);
    gl.uniform1i(this.uniforms.uStrokeTex, 1);

    gl.uniform2f(this.uniforms.uResolution, w, h);
    gl.uniform2f(this.uniforms.uPointer, pointer.x, pointer.y);
    gl.uniform1f(this.uniforms.uTime, timeSec);
    gl.uniform1f(this.uniforms.uProgress, progress);
    gl.uniform1i(this.uniforms.uMode, TYPE_MODE_INDEX[params.mode]);
    gl.uniform3f(this.uniforms.uBg, br, bg, bb);
    gl.uniform3f(this.uniforms.uFg, fr, fg, fb);
    gl.uniform3f(this.uniforms.uAccent, ar, ag, ab);
    gl.uniform1f(this.uniforms.uIntensity, params.intensity / 100);
    gl.uniform1f(this.uniforms.uDensity, params.density);
    gl.uniform1f(this.uniforms.uChromatic, params.chromatic / 100);
    gl.uniform1f(this.uniforms.uAngle, (params.angle * Math.PI) / 180);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  dispose() {
    const gl = this.gl;
    gl.deleteTexture(this.fillTex);
    gl.deleteTexture(this.strokeTex);
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
