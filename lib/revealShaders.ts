export const REVEAL_VERT = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const REVEAL_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uFrom;
uniform sampler2D uTo;
uniform vec2 uResolution;
uniform vec2 uFromSize;
uniform vec2 uToSize;
uniform float uProgress; // 0..1
uniform int uEffect;
uniform float uAngle; // radians
uniform float uCellSize; // 4..64
uniform float uStrength; // 0..1
uniform float uSoftness; // 0..1
uniform vec3 uAccent;
uniform vec2 uOrigin; // click center 0..1

vec2 coverUv(vec2 uv, vec2 texSize) {
  float canvasAspect = uResolution.x / max(uResolution.y, 1.0);
  float texAspect = texSize.x / max(texSize.y, 1.0);
  vec2 res = uv;
  if (canvasAspect > texAspect) {
    float s = texAspect / canvasAspect;
    res.y = (res.y - 0.5) * s + 0.5;
  } else {
    float s = canvasAspect / texAspect;
    res.x = (res.x - 0.5) * s + 0.5;
  }
  return clamp(res, 0.001, 0.999);
}

vec3 sampleFrom(vec2 uv) { return texture(uFrom, coverUv(uv, uFromSize)).rgb; }
vec3 sampleTo(vec2 uv) { return texture(uTo, coverUv(uv, uToSize)).rgb; }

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
  float v = 0.0, a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p * 2.05;
    a *= 0.5;
  }
  return v;
}

// Ordered 8x8 Bayer threshold (recursive 2x2 bit interleave)
float bayer2(vec2 a) {
  a = floor(a);
  return fract(a.x * 0.5 + a.y * a.y * 0.75);
}
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

float dirCoord(vec2 uv) {
  vec2 d = vec2(cos(uAngle), sin(uAngle));
  return dot(uv - 0.5, d) / (abs(d.x) + abs(d.y)) + 0.5;
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float p = clamp(uProgress, 0.0, 1.0);
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float soft = max(0.015, uSoftness * 0.38);
  float env = sin(p * 3.14159265);

  vec3 col = sampleFrom(uv);

  if (uEffect == 0) {
    // Pixel-Sort Streak: luminance-driven pixel stretch across cut boundary
    float dc = dirCoord(uv);
    vec2 dir = vec2(cos(uAngle), sin(uAngle));
    float lum = dot(sampleFrom(uv), vec3(0.299, 0.587, 0.114));
    float band = exp(-pow((dc - p) / (0.14 + uSoftness * 0.22), 2.0));
    float stretch = (0.04 + uStrength * 0.26) * band * (0.35 + lum * 0.9);
    float quant = floor(dc * max(uCellSize * 2.5, 16.0)) / max(uCellSize * 2.5, 16.0);
    vec2 fUv = uv - dir * stretch * (0.4 + 0.6 * hash21(vec2(uv.y * 90.0, quant)));
    vec2 tUv = uv + dir * stretch * (0.4 + 0.6 * hash21(vec2(uv.y * 73.0, quant + 4.1)));
    float m = smoothstep(p - soft * 0.55, p + soft * 0.55, dc + (lum - 0.5) * 0.22 * env);
    col = mix(sampleTo(tUv), sampleFrom(fUv), m);
    col += uAccent * band * 0.12 * uStrength;
  } else if (uEffect == 1) {
    // Crisp 8x8 Bayer Ordered Dither Dissolve
    float b = bayer8(gl_FragCoord.xy / max(uCellSize * 0.45, 2.0));
    float dc = dirCoord(uv);
    float thresh = mix(b, (b * 0.62 + dc * 0.38), clamp(uSoftness, 0.15, 0.95));
    float mask = step(thresh, p * 1.04 - 0.02);
    col = mix(sampleFrom(uv), sampleTo(uv), mask);
  } else if (uEffect == 2) {
    // Editorial Halftone Dot Wipe
    float density = max(uCellSize, 8.0);
    float ca = cos(uAngle), sa = sin(uAngle);
    vec2 rot = mat2(ca, -sa, sa, ca) * ((uv - 0.5) * vec2(aspect, 1.0));
    vec2 cell = fract(rot * density) - 0.5;
    vec2 cellCenter = (floor(rot * density) + 0.5) / density;
    vec2 backUv = mat2(ca, sa, -sa, ca) * cellCenter / vec2(aspect, 1.0) + 0.5;
    float dc = dirCoord(clamp(backUv, 0.0, 1.0));
    float localP = clamp((p * (1.0 + soft * 1.4) - dc + soft * 0.7) / max(soft * 1.4, 0.1), 0.0, 1.0);
    float radius = localP * 0.76;
    float d = length(cell);
    float m = smoothstep(radius + 0.03, radius - 0.03, d);
    col = mix(sampleFrom(uv), sampleTo(uv), m);
  } else if (uEffect == 3) {
    // 3D Directional Louver Slats flipping sequentially with shadow
    float slats = max(uCellSize * 0.75, 4.0);
    float ca = cos(uAngle), sa = sin(uAngle);
    vec2 ruv = mat2(ca, -sa, sa, ca) * (uv - 0.5) + 0.5;
    float idx = floor(ruv.x * slats);
    float f = fract(ruv.x * slats) - 0.5;
    float delay = (idx / slats) * 0.58;
    float localP = clamp((p - delay) / 0.42, 0.0, 1.0);
    float ang = localP * 3.14159265;
    float cw = max(abs(cos(ang)), 0.04);
    float inside = step(abs(f), 0.5 * cw);
    float sampleOffset = (f / cw) - f;
    vec2 displacedR = vec2(ruv.x + sampleOffset / slats, ruv.y);
    vec2 finalUv = mat2(ca, sa, -sa, ca) * (displacedR - 0.5) + 0.5;
    float shade = 0.55 + 0.45 * cw;
    vec3 front = sampleFrom(finalUv) * shade;
    vec3 back = sampleTo(finalUv) * shade;
    vec3 slatCol = localP < 0.5 ? front : back;
    col = mix(vec3(0.03, 0.03, 0.045), slatCol, inside);
  } else if (uEffect == 4) {
    // Organic Capillary Ink Bleed across paper
    float n = fbm(uv * vec2(4.6 * aspect, 4.6) + 1.7);
    float n2 = fbm(uv * vec2(11.0 * aspect, 11.0) - n * 1.4);
    float field = dirCoord(uv) * 0.55 + (n * 0.7 + n2 * 0.3) * 0.45;
    float edge = p * 1.24 - 0.12;
    float m = smoothstep(edge + 0.035, edge - 0.035, field);
    float wetRim = exp(-pow((field - edge) / 0.055, 2.0));
    vec3 warpFrom = sampleFrom(uv + vec2(n - 0.5, n2 - 0.5) * 0.045 * uStrength * wetRim);
    vec3 warpTo = sampleTo(uv - vec2(n - 0.5, n2 - 0.5) * 0.045 * uStrength * wetRim);
    col = mix(warpFrom, warpTo, m);
    col = mix(col, col * mix(vec3(0.25), uAccent, 0.55), wetRim * 0.62 * env);
  } else if (uEffect == 5) {
    // Heat-Shimmer Thermal Melt
    float w1 = fbm(vec2(uv.x * 6.5 * aspect, uv.y * 3.5 - p * 4.0));
    float w2 = fbm(vec2(uv.x * 12.0 * aspect + w1, uv.y * 6.0 - p * 6.0));
    float dist = (w1 * 0.65 + w2 * 0.35 - 0.5) * 0.24 * uStrength * env;
    float dc = dirCoord(uv);
    float m = smoothstep(p + soft, p - soft, dc + (w1 - 0.5) * 0.28);
    vec3 fromC = sampleFrom(uv + vec2(dist * 0.7, -abs(dist) * 1.4));
    vec3 toC = sampleTo(uv + vec2(-dist * 0.7, abs(dist) * 1.1));
    col = mix(fromC, toC, m);
    float glow = exp(-pow((dc - p) / 0.16, 2.0)) * env;
    col += uAccent * glow * 0.24 * uStrength;
  } else if (uEffect == 6) {
    // Optical Iris Aperture Shutter with barrel zoom & crisp rim
    vec2 pUv = (uv - uOrigin) * vec2(aspect, 1.0);
    float r = length(pUv);
    float maxR = length(vec2(aspect, 1.0) * 0.85);
    float rad = p * maxR * 1.12;
    float m = smoothstep(rad + soft * 0.16, rad - 0.008, r);
    float zoomFrom = 1.0 + p * 0.22 * uStrength;
    float zoomTo = 1.0 + (1.0 - p) * 0.22 * uStrength;
    vec3 fC = sampleFrom((uv - uOrigin) / zoomFrom + uOrigin);
    vec3 tC = sampleTo((uv - uOrigin) / zoomTo + uOrigin);
    float rim = exp(-pow((r - rad) / 0.018, 2.0)) * env;
    col = mix(fC, tC, m) + uAccent * rim * 0.72;
  } else if (uEffect == 7) {
    // Slit-Scan Time-Stretched Ribbon
    float dc = dirCoord(uv);
    vec2 dir = vec2(cos(uAngle), sin(uAngle));
    float cut = p;
    if (dc < cut) {
      col = sampleTo(uv);
    } else {
      float smear = clamp((dc - cut) / max(0.08 + uSoftness * 0.28, 0.05), 0.0, 1.0);
      vec2 sampleEdge = mix(uv - dir * (dc - cut), uv, smoothstep(0.0, 1.0, smear));
      vec3 ribbon = mix(sampleTo(uv - dir * (dc - cut) * (0.9 - uStrength * 0.35)), sampleFrom(uv), smoothstep(0.0, 0.85, smear));
      col = ribbon;
    }
    float line = exp(-pow((dc - cut) / 0.012, 2.0)) * env;
    col += vec3(1.0) * line * 0.35;
  } else if (uEffect == 8) {
    // Celluloid Film Burn & Halation Splice
    float dc = dirCoord(uv);
    float n = fbm(uv * vec2(5.0 * aspect, 4.0) + p * 2.5);
    float front = p * 1.24 - 0.12 + (n - 0.5) * 0.22;
    float m = smoothstep(front + soft * 0.4, front - soft * 0.4, dc);
    float flash = exp(-pow((dc - front) / (0.11 + uSoftness * 0.18), 2.0)) * env;
    vec3 burn = mix(uAccent, vec3(1.0, 0.96, 0.84), pow(flash, 1.8));
    col = mix(sampleFrom(uv), sampleTo(uv), m);
    col = col + burn * flash * (0.65 + uStrength * 0.9);
  } else if (uEffect == 9) {
    // Beveled Glass Tile Cascade
    float grid = max(uCellSize * 0.8, 4.0);
    vec2 g = vec2(grid * aspect, grid);
    vec2 id = floor(uv * g);
    vec2 f = fract(uv * g) - 0.5;
    vec2 centerUv = (id + 0.5) / g;
    float order = dirCoord(centerUv) * 0.72 + hash21(id) * 0.28;
    float lp = clamp((p * 1.38 - order) / 0.38, 0.0, 1.0);
    float scale = lp < 0.5 ? 1.0 - lp * 0.18 * uStrength : 0.82 + lp * 0.18;
    vec2 tileUv = centerUv + (f / max(scale, 0.25)) / g;
    float border = smoothstep(0.45, 0.5, max(abs(f.x), abs(f.y))) * env * 0.28;
    vec3 chosen = lp < 0.5 ? sampleFrom(tileUv) : sampleTo(tileUv);
    col = chosen + uAccent * border;
  } else if (uEffect == 10) {
    // Chromatic RGB Sweep Front
    float dc = dirCoord(uv);
    vec2 dir = vec2(cos(uAngle), sin(uAngle));
    float band = exp(-pow((dc - p) / (0.12 + uSoftness * 0.22), 2.0)) * env;
    float sep = band * 0.055 * (0.25 + uStrength * 0.95);
    vec3 fromC = vec3(
      sampleFrom(uv + dir * sep).r,
      sampleFrom(uv).g,
      sampleFrom(uv - dir * sep).b
    );
    vec3 toC = vec3(
      sampleTo(uv - dir * sep).r,
      sampleTo(uv).g,
      sampleTo(uv + dir * sep).b
    );
    float m = smoothstep(p + soft * 0.35, p - soft * 0.35, dc);
    col = mix(fromC, toC, m);
    col += uAccent * exp(-pow((dc - p) / 0.015, 2.0)) * env * 0.42;
  } else {
    // Gravity Ripple Concentric Wipe
    vec2 dVec = (uv - uOrigin) * vec2(aspect, 1.0);
    float r = length(dVec);
    float maxR = length(vec2(aspect, 1.0) * 0.82);
    float waveFront = p * maxR * 1.15;
    float ring = exp(-pow((r - waveFront) / (0.055 + uSoftness * 0.08), 2.0));
    float ripple = sin((r - waveFront) * 44.0) * ring * 0.042 * uStrength * env;
    vec2 nDir = normalize(dVec + vec2(0.0001));
    vec2 warpUv = uv + nDir * ripple;
    float m = smoothstep(waveFront + 0.04, waveFront - 0.04, r);
    col = mix(sampleFrom(warpUv), sampleTo(warpUv), m);
    col += uAccent * ring * 0.32 * env;
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
