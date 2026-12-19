export const TYPE_VERT = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const TYPE_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uFillTex;
uniform sampler2D uStrokeTex;
uniform vec2 uResolution;
uniform vec2 uPointer;     // Top-left normalized pointer [0..1]
uniform float uTime;
uniform float uProgress;   // 0..1 reveal cycle
uniform int uMode;         // 0..9 shader family
uniform vec3 uBg;
uniform vec3 uFg;
uniform vec3 uAccent;
uniform float uIntensity;  // 0..1
uniform float uDensity;    // 4..48
uniform float uChromatic;  // 0..1
uniform float uAngle;      // radians

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

// 8x8 Bayer ordered dithering threshold
float bayer8(vec2 p) {
  vec2 ip = mod(floor(p), 8.0);
  int x = int(ip.x);
  int y = int(ip.y);
  int idx = x ^ y;
  float b = 0.0;
  b += float((idx & 1) << 5 | (y & 1) << 4) / 64.0;
  b += float(((idx >> 1) & 1) << 3 | ((y >> 1) & 1) << 2) / 64.0;
  b += float(((idx >> 2) & 1) << 1 | ((y >> 2) & 1)) / 64.0;
  return b;
}

float sampleFill(vec2 uv) {
  return texture(uFillTex, clamp(uv, vec2(0.0), vec2(1.0))).a;
}

float sampleStroke(vec2 uv) {
  return texture(uStrokeTex, clamp(uv, vec2(0.0), vec2(1.0))).a;
}

// Sample typography with spectral RGB split along offset vector
vec3 sampleChromaType(vec2 uv, vec2 caOff) {
  float r = sampleFill(uv + caOff);
  float g = sampleFill(uv);
  float b = sampleFill(uv - caOff);
  vec3 mask = vec3(r, g, b);
  // Keep crisp white core where RGB overlap; tint edges with accent & spectrum
  vec3 fringe = mix(uFg, vec3(0.22, 0.78, 1.0), clamp(r - b, 0.0, 1.0));
  fringe = mix(fringe, vec3(1.0, 0.42, 0.2), clamp(b - r, 0.0, 1.0));
  vec3 col = mix(uBg, fringe, max(max(mask.r, mask.g), mask.b));
  float rim = abs(r - b);
  col = mix(col, uAccent, rim * 0.55);
  return col;
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 dir = vec2(cos(uAngle), sin(uAngle));
  vec2 perp = vec2(-dir.y, dir.x);
  float proj = dot(uv - 0.5, dir);
  float caBase = uChromatic * 0.012;
  vec3 col = uBg;

  if (uMode == 0) {
    // 0: Liquid Glass Bands slicing cleanly across typography
    float count = max(3.0, uDensity * 0.8);
    float bandCoord = (dot(uv - 0.5, perp) + 0.5) * count + uTime * 0.35;
    float bandIdx = floor(bandCoord);
    float local = fract(bandCoord);
    // Cylindrical fluted glass refraction curvature inside each slice
    float lensSlope = (local - 0.5) * 2.0;
    float curve = lensSlope * abs(lensSlope);
    float wavePhase = sin(bandIdx * 1.15 + uTime * 1.2 + (uPointer.x - 0.5) * 4.0);
    float disp = (curve * 0.038 + wavePhase * 0.014) * (0.25 + uIntensity * 0.9);
    // Mouse proximity amplifies active glass bands
    float ptrDist = abs(dot(uv - uPointer, perp));
    float focusBoost = 1.0 + exp(-ptrDist * ptrDist * 28.0) * 0.75;
    vec2 refrUv = uv - perp * disp * focusBoost - dir * (lensSlope * 0.008 * uIntensity);
    col = sampleChromaType(refrUv, perp * (caBase * (0.4 + abs(lensSlope) * 1.2)));
    // Specular glass edge highlight & subtle fluted shadow between bands
    float edgeHighlight = pow(1.0 - abs(local - 0.14) * 7.0, 2.0);
    float seamShadow = smoothstep(0.06, 0.0, min(local, 1.0 - local));
    col += vec3(0.95, 0.98, 1.0) * clamp(edgeHighlight, 0.0, 1.0) * 0.12 * uIntensity;
    col = mix(col, uBg * 0.82, seamShadow * 0.32);
    col += uAccent * pow(1.0 - abs(local - 0.88) * 8.0, 2.0) * 0.14 * uChromatic;
  } else if (uMode == 1) {
    // 1: Variable-Width Wave Ripples
    float freq = max(3.0, uDensity * 0.55);
    vec2 p = uv - uPointer;
    float dPtr = length(p * vec2(aspect, 1.0));
    float ripple = sin(dPtr * 18.0 - uTime * 3.4) * exp(-dPtr * 2.8);
    float s1 = sin(proj * freq * 3.14159 + uTime * 1.9);
    float s2 = sin((dot(uv - 0.5, perp) * freq * 1.8) - uTime * 1.4);
    vec2 wUv = uv;
    wUv += perp * (s1 * 0.032 + ripple * 0.045) * uIntensity;
    wUv += dir * (s2 * 0.018 + ripple * 0.02) * uIntensity;
    // Slight chromatic velocity fringe along crests
    col = sampleChromaType(wUv, perp * (caBase * (0.35 + abs(s1) * 0.95)));
    float crest = smoothstep(0.84, 1.0, abs(s1)) * sampleFill(wUv);
    col = mix(col, uAccent, crest * 0.25);
  } else if (uMode == 2) {
    // 2: Halftone Dot Unmasking
    float cells = max(12.0, uDensity * 2.2);
    vec2 grid = vec2(cells * aspect, cells);
    // Rotate dot screen slightly like real offset printing
    float cs = cos(uAngle), sn = sin(uAngle);
    vec2 rotUv = mat2(cs, -sn, sn, cs) * (uv - 0.5);
    vec2 cellUv = fract(rotUv * grid) - 0.5;
    vec2 centerRot = (floor(rotUv * grid) + 0.5) / grid;
    vec2 centerUv = mat2(cs, sn, -sn, cs) * centerRot + 0.5;

    float glyph = sampleFill(centerUv);
    float waveMask = clamp(uProgress * 1.65 - (dot(centerUv - 0.5, vec2(1.0, 0.2)) + 0.55) * 0.72 + (1.0 - length((centerUv - uPointer) * vec2(aspect, 1.0))) * 0.25, 0.0, 1.0);
    float radius = glyph * mix(0.18, 0.52, waveMask) * (0.72 + uIntensity * 0.42);
    float dotMask = smoothstep(radius, radius - 0.08, length(cellUv));
    float crisp = sampleFill(uv) * smoothstep(0.58, 0.92, waveMask);
    vec3 dotCol = mix(uAccent, uFg, smoothstep(0.2, 0.75, waveMask));
    col = mix(uBg, dotCol, max(dotMask * step(0.05, glyph), crisp));
  } else if (uMode == 3) {
    // 3: Crisp Ink-Drawn Logo Strokes
    float stroke = sampleStroke(uv);
    float fill = sampleFill(uv);
    // Progressive calligraphic draw wave sweeping smoothly across the word
    float sweep = (uv.x * 0.85 + uv.y * 0.15);
    float wobble = (noise(uv * 16.0 + uTime * 0.4) - 0.5) * 0.06;
    float head = uProgress * 1.38;
    float drawn = smoothstep(head, head - 0.06, sweep + wobble);
    float filled = smoothstep(head - 0.22, head - 0.42, sweep + wobble);
    float nib = exp(-pow((sweep + wobble - head) * 18.0, 2.0)) * stroke;
    col = mix(uBg, uFg, max(stroke * drawn, fill * filled * 0.94));
    col = mix(col, uAccent, nib * 0.92);
    // Subtle paper fiber grain for tactile print authenticity
    float grain = (hash21(gl_FragCoord.xy) - 0.5) * 0.035;
    col += grain;
  } else if (uMode == 4) {
    // 4: Slit-Scan Type Echoes
    float ptrOffset = (uPointer.x - 0.5) * 0.12;
    vec3 acc = vec3(0.0);
    float wSum = 0.0;
    for (int i = 0; i < 9; i++) {
      float fi = float(i) / 8.0;
      float tOff = (fi - 0.5) * 0.14 * uIntensity + ptrOffset * (fi - 0.5);
      float band = sin((dot(uv - 0.5, perp) * uDensity * 1.4) + uTime * 2.1 + fi * 2.6);
      vec2 sUv = uv + dir * (tOff * (0.4 + 0.6 * abs(band)));
      float m = sampleFill(sUv);
      float w = 1.0 - abs(fi - 0.5) * 1.4;
      vec3 echoTint = mix(uAccent, uFg, fi);
      acc += mix(uBg, echoTint, m) * w;
      wSum += w;
    }
    col = acc / max(wSum, 1e-4);
    float core = sampleFill(uv);
    col = mix(col, uFg, core * 0.45);
  } else if (uMode == 5) {
    // 5: Chromatic Prism Split
    vec2 axis = normalize((uPointer - uv) + vec2(1e-4));
    float dPtr = length((uv - uPointer) * vec2(aspect, 1.0));
    float pulse = 0.7 + 0.3 * sin(uTime * 2.2);
    float spread = (0.015 + dPtr * 0.048) * uIntensity * (0.4 + uChromatic * 1.1) * pulse;
    // 7-tap spectral rainbow fan
    vec3 sum = vec3(0.0);
    const vec3 spec[7] = vec3[7](
      vec3(1.0, 0.15, 0.18),
      vec3(1.0, 0.55, 0.12),
      vec3(0.95, 0.92, 0.18),
      vec3(0.18, 0.95, 0.48),
      vec3(0.18, 0.78, 1.0),
      vec3(0.32, 0.36, 1.0),
      vec3(0.84, 0.22, 1.0)
    );
    for (int i = 0; i < 7; i++) {
      float t = (float(i) / 6.0) - 0.5;
      float m = sampleFill(uv + (axis * 0.6 + dir * 0.4) * t * spread);
      sum += spec[i] * m;
    }
    sum /= 3.2;
    float centerM = sampleFill(uv);
    float lumBg = dot(uBg, vec3(0.299, 0.587, 0.114));
    col = lumBg > 0.5 ? uBg - sum * 0.85 : uBg + sum;
    col = mix(col, uFg, centerM * 0.82);
  } else if (uMode == 6) {
    // 6: Optical Cursor Magnifier Loupe
    vec2 p = (uv - uPointer) * vec2(aspect, 1.0);
    float r = length(p);
    float lensR = 0.22 + uIntensity * 0.1;
    if (r < lensR) {
      float nr = r / lensR;
      // Spherical Snell lens magnification inside the loupe
      float refractScale = mix(0.48, 0.88, nr * nr * nr);
      vec2 innerUv = uPointer + (uv - uPointer) * refractScale;
      float rimCa = nr * nr * caBase * 1.4;
      vec2 rDir = normalize(p + vec2(1e-5));
      col = sampleChromaType(innerUv, rDir * rimCa);
      // Specular glass highlight & crisp optical rim
      float rimLight = smoothstep(0.88, 0.985, nr) * smoothstep(1.0, 0.97, nr);
      float topSpec = exp(-pow(length((p / lensR) - vec2(-0.32, -0.36)) * 2.6, 2.0));
      col += vec3(1.0) * (topSpec * 0.16 + rimLight * 0.38);
      col = mix(col, uAccent, rimLight * 0.32);
    } else {
      col = mix(uBg, uFg, sampleFill(uv));
    }
  } else if (uMode == 7) {
    // 7: Ordered Bayer 8x8 Dither Unmask
    float cell = max(2.0, floor(46.0 / max(uDensity * 0.18, 1.0)));
    vec2 qUv = (floor(uv * uResolution / cell) * cell + cell * 0.5) / uResolution;
    float thresh = bayer8(uv * uResolution / cell);
    float m = sampleFill(qUv);
    float wave = clamp(uProgress * 1.55 - (dot(qUv - 0.5, dir) + 0.5) * 0.72 + (sin(uTime * 1.4 + qUv.y * 5.0) * 0.08), 0.0, 1.0);
    float on = step(thresh, m * wave * (0.85 + uIntensity * 0.55));
    float crispCore = sampleFill(uv) * smoothstep(0.65, 0.95, wave);
    col = mix(uBg, mix(uAccent, uFg, wave), max(on, crispCore));
  } else if (uMode == 8) {
    // 8: Convective Heat-Shimmer & Liquid Melt
    vec2 nUv = uv * vec2(uDensity * 0.38 * aspect, uDensity * 0.28);
    float n1 = fbm(nUv + vec2(0.0, uTime * 0.85));
    float n2 = fbm(nUv + vec2(5.2, 1.3 - uTime * 0.7));
    vec2 warp = (vec2(n1, n2) - 0.5) * 0.085 * uIntensity;
    // Stronger shimmer near cursor & bottom edge
    float heat = 0.55 + 0.45 * uv.y + exp(-length((uv - uPointer) * vec2(aspect, 1.0)) * 4.5) * 0.65;
    col = sampleChromaType(uv + warp * heat, vec2(caBase * (0.4 + n1), 0.0));
  } else {
    // 9: Kinetic 3D Louver Slices
    float count = max(5.0, uDensity * 0.9);
    float sCoord = (dot(uv - 0.5, perp) + 0.5) * count;
    float idx = floor(sCoord);
    float f = fract(sCoord);
    float delay = (idx / count) * 0.45;
    float localP = clamp((uProgress * 1.45 - delay), 0.0, 1.0);
    float flip = abs(cos((1.0 - localP) * 3.14159));
    // Perspective vertical squeeze inside each shutter slat
    float slatY = (f - 0.5) / max(flip, 0.08) + 0.5;
    if (slatY < 0.0 || slatY > 1.0) {
      col = uBg * 0.85;
    } else {
      vec2 baseUv = uv + perp * ((slatY - f) / count);
      col = sampleChromaType(baseUv, perp * (caBase * (1.0 - localP) * 1.6));
      float shade = 0.6 + 0.4 * flip;
      col = mix(uBg, col, shade);
      float edgeLine = smoothstep(0.05, 0.0, min(slatY, 1.0 - slatY));
      col = mix(col, uAccent, edgeLine * 0.35 * (1.0 - localP));
    }
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
