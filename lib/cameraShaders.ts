export const CAMERA_VERT = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const CAMERA_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uImage;
uniform vec2 uResolution;
uniform vec2 uImageSize;
uniform vec2 uFocusPos;      // Pointer-tracked focus/light anchor in top-left UV [0..1]
uniform float uTime;

// Lens optics
uniform float uDistortion;   // -1 pincushion .. +1 barrel
uniform float uChromatic;    // 0..1 lateral RGB edge shift
uniform float uFieldBlur;    // 0..1 Petzval edge softness
uniform float uVignette;     // 0..1 cos^4 optical falloff

// Emulsion & flares
uniform float uHalation;          // 0..1 red/orange scatter
uniform float uHalationThreshold; // 0.35..0.95 luminance threshold
uniform vec3 uHalationColor;      // RGB tint for halation
uniform float uAnamorphic;        // 0..1 horizontal streak flare
uniform float uGhostFlare;        // 0..1 aperture iris ghost chain
uniform int uFlareTone;           // 0 blue, 1 amber, 2 silver, 3 magenta
uniform float uGrain;             // 0..1 silver-halide analog grain
uniform float uGateWeave;         // 0..1 subtle gate micro-jitter
uniform float uFilmTone;          // 0..1 soft shoulder + shadow lift
uniform float uWarmth;            // -1 cool .. +1 warm
uniform float uMonochrome;        // 0..1 silver monochrome
uniform float uLightLeak;         // 0..1 warm edge emulsion leak

// Manual focus split-prism ring
uniform int uSplitPrism;     // 0 off, 1 on
uniform float uFocusError;   // -1..+1 prism wedge split offset
uniform float uPrismSize;    // 0.18..0.55 diameter relative to frame height
uniform int uReticle;        // 0 off, 1 on

// Bypass for instant original comparison
uniform int uBypass;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float luma(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

// Match CSS object-cover in top-left UV space (UNPACK_FLIP_Y_WEBGL = false)
vec2 coverUv(vec2 uv) {
  float viewAspect = uResolution.x / max(uResolution.y, 1.0);
  float imgAspect = uImageSize.x / max(uImageSize.y, 1.0);
  vec2 scale = vec2(1.0);
  if (imgAspect > viewAspect) {
    scale.x = viewAspect / imgAspect;
  } else {
    scale.y = imgAspect / viewAspect;
  }
  return (uv - 0.5) * scale + 0.5;
}

vec3 sampleImg(vec2 uv) {
  vec2 cu = clamp(coverUv(uv), vec2(0.001), vec2(0.999));
  return texture(uImage, cu).rgb;
}

// Brown-Conrady radial barrel/pincushion distortion with mild zoom compensation
vec2 distortUv(vec2 uv, float k, float aspect) {
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float r2 = dot(p, p);
  float r4 = r2 * r2;
  // Scale slightly inward on barrel so frame corners stay full
  float zoom = k > 0.0 ? 1.0 / (1.0 + k * 0.24) : 1.0 / (1.0 - abs(k) * 0.08);
  vec2 d = p * zoom * (1.0 + k * 0.42 * r2 + k * 0.14 * r4);
  return d / vec2(aspect, 1.0) + 0.5;
}

// Chromatic aberration + radial Petzval field curvature blur
vec3 sampleLensOptics(vec2 uv, float aspect, float extraBlur) {
  float r = length((uv - 0.5) * vec2(aspect, 1.0));
  float focusDist = length((uv - uFocusPos) * vec2(aspect, 1.0));
  float edgeCa = uChromatic * 0.0085 * (0.25 + r * r * 1.45);
  vec2 dir = normalize(uv - 0.5 + vec2(1e-5));

  float blurAmt = (uFieldBlur * smoothstep(0.18, 0.92, focusDist) + extraBlur) * 0.011;

  if (blurAmt < 0.0006 && edgeCa < 0.0002) {
    return sampleImg(uv);
  }

  // 8-tap golden-angle disc for smooth optical blur without harsh ring banding
  vec3 acc = vec3(0.0);
  float wSum = 0.0;
  vec2 tangent = vec2(-dir.y, dir.x); // slight Petzval swirl bias
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float ang = fi * 2.3999632;
    float rad = sqrt((fi + 0.5) / 8.0);
    vec2 off = (dir * cos(ang) * 0.72 + tangent * sin(ang) * 1.28) * rad * blurAmt;
    off.x /= aspect;
    vec2 suv = uv + off;
    float rc = sampleImg(suv + dir * edgeCa).r;
    float gc = sampleImg(suv).g;
    float bc = sampleImg(suv - dir * edgeCa).b;
    acc += vec3(rc, gc, bc);
    wSum += 1.0;
  }
  return acc / wSum;
}

vec3 getFlareColor() {
  if (uFlareTone == 0) return vec3(0.26, 0.62, 1.0);   // Panavision cobalt blue
  if (uFlareTone == 1) return vec3(1.0, 0.64, 0.22);   // Golden anamorphic amber
  if (uFlareTone == 3) return vec3(0.95, 0.36, 0.88);  // Coating magenta
  return vec3(0.86, 0.91, 1.0);                        // Clean neutral silver
}

// Physical highlight halation: bright specular light scatters inside film base layer
vec3 computeHalation(vec2 uv, float aspect) {
  if (uHalation < 0.01) return vec3(0.0);
  vec3 glow = vec3(0.0);
  float total = 0.0;
  // Two-ring golden-angle emulsion scatter kernel (16 taps)
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    float ang = fi * 2.3999632;
    float normR = sqrt((fi + 0.4) / 16.0);
    float radius = mix(0.008, 0.072, normR * normR);
    vec2 off = vec2(cos(ang) / aspect, sin(ang)) * radius;
    vec3 s = sampleImg(uv + off);
    float lm = luma(s);
    float mask = smoothstep(uHalationThreshold, min(1.0, uHalationThreshold + 0.28), lm);
    float w = (1.0 - normR * 0.42);
    glow += s * mask * mask * w;
    total += w;
  }
  vec3 normalized = glow / max(total, 1e-4);
  float intensity = luma(normalized);
  // Mix real warm emulsion bleed with subtle sampled highlight hue
  vec3 emulsionHue = mix(uHalationColor, normalized + uHalationColor * 0.4, 0.32);
  return emulsionHue * intensity * uHalation * 2.8;
}

// Real cylindrical front-element anamorphic streak flare + pointer-tracked flare star
vec3 computeAnamorphic(vec2 uv, float aspect, vec3 flareCol) {
  if (uAnamorphic < 0.01) return vec3(0.0);
  vec3 streak = vec3(0.0);
  float thresh = max(0.55, uHalationThreshold + 0.02);

  // Sample horizontally across scene highlights for organic streaks
  for (int i = -6; i <= 6; i++) {
    float fi = float(i);
    float dx = fi * 0.038;
    float falloff = exp(-abs(fi) * 0.32);
    vec3 s = sampleImg(vec2(uv.x + dx, uv.y));
    float lm = luma(s);
    float m = smoothstep(thresh, 1.0, lm);
    streak += vec3(m * m) * falloff * 0.32;
  }

  // Interactive bright point flare anchored at focus/light axis uFocusPos
  vec2 delta = (uv - uFocusPos) * vec2(aspect, 1.0);
  float horizBeam = exp(-abs(delta.y) * 95.0) * exp(-abs(delta.x) * 2.4);
  float softRibbon = exp(-abs(delta.y) * 22.0) * exp(-abs(delta.x) * 1.45) * 0.36;
  float coreGlow = exp(-dot(delta, delta) * 42.0) * 0.48;
  float pointStreak = horizBeam * 0.72 + softRibbon + coreGlow;

  return flareCol * (streak * 0.85 + vec3(pointStreak) * 0.92) * uAnamorphic * 0.82;
}

// Hexagonal aperture iris ghosts mirrored opposite the light source
vec3 computeGhostFlare(vec2 uv, float aspect, vec3 flareCol) {
  if (uGhostFlare < 0.01) return vec3(0.0);
  vec2 axis = vec2(0.5) - uFocusPos;
  vec3 ghosts = vec3(0.0);
  const float posList[5] = float[5](-0.45, 0.32, 0.78, 1.18, 1.62);
  const float sizeList[5] = float[5](0.045, 0.032, 0.068, 0.026, 0.092);
  const float alphaList[5] = float[5](0.24, 0.22, 0.16, 0.30, 0.11);

  for (int i = 0; i < 5; i++) {
    vec2 center = uFocusPos + axis * posList[i];
    vec2 d = (uv - center) * vec2(aspect, 1.0);
    // Subtle hexagonal iris shape
    float ang = atan(d.y, d.x);
    float hex = cos(floor(0.5 + ang / 1.0471975) * 1.0471975 - ang);
    float r = length(d) * mix(1.0, hex, 0.16);
    float s = sizeList[i];
    float disc = smoothstep(s, s * 0.82, r);
    float ring = smoothstep(s * 0.62, s * 0.96, r) * disc;
    vec3 tint = mix(flareCol, vec3(1.0, 0.82, 0.55), float(i) * 0.18);
    if (i == 2) tint = mix(flareCol, vec3(0.45, 1.0, 0.78), 0.32);
    ghosts += tint * (disc * 0.35 + ring * 0.85) * alphaList[i];
  }
  return ghosts * uGhostFlare * 1.25;
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float aspect = uResolution.x / max(uResolution.y, 1.0);

  if (uBypass == 1) {
    fragColor = vec4(sampleImg(uv), 1.0);
    return;
  }

  // Subtle physical film gate weave (24fps cadence)
  if (uGateWeave > 0.01) {
    float frame = floor(uTime * 24.0);
    vec2 jitter = (vec2(hash12(vec2(frame, 1.7)), hash12(vec2(frame, 9.3))) - 0.5) * 0.0055 * uGateWeave;
    uv += jitter;
  }

  vec2 dUv = distortUv(uv, uDistortion, aspect);
  vec3 col = sampleLensOptics(dUv, aspect, 0.0);

  // Split-prism & microprism manual focus ring (classic vintage SLR viewfinder)
  if (uSplitPrism == 1) {
    vec2 lp = (uv - uFocusPos) * vec2(aspect, 1.0);
    float dist = length(lp);
    float outerR = uPrismSize * 0.5;
    float innerR = outerR * 0.58;

    // Matte Fresnel ground-glass ring softly outside microprism
    float matteRing = smoothstep(outerR + 0.004, outerR, dist) * (1.0 - smoothstep(outerR * 0.80, outerR * 0.76, dist));
    // Microprism collar shimmers subtly when out of focus
    float microZone = smoothstep(outerR * 0.80, outerR * 0.76, dist) * (1.0 - smoothstep(innerR + 0.003, innerR, dist));
    if (microZone > 0.01) {
      vec2 grid = fract(lp * 96.0) - 0.5;
      float prismOff = (grid.x + grid.y) * abs(uFocusError) * 0.022;
      vec3 microCol = sampleLensOptics(dUv + vec2(prismOff, -prismOff * 0.5), aspect, abs(uFocusError) * 0.45);
      float facetShade = 1.0 + sign(grid.x * grid.y) * abs(uFocusError) * 0.14;
      col = mix(col, microCol * facetShade, microZone);
    }

    // Center horizontal split-prism rangefinder wedge
    if (dist < innerR) {
      float side = lp.y >= 0.0 ? 1.0 : -1.0;
      float shift = side * uFocusError * 0.055;
      vec3 splitCol = sampleImg(distortUv(uv + vec2(shift, 0.0), uDistortion, aspect));
      // Subtle brightness difference across angled glass prism faces
      float bevelShade = mix(1.0, 1.0 + side * 0.045, clamp(abs(uFocusError) + 0.25, 0.0, 1.0));
      col = mix(col, splitCol * bevelShade, smoothstep(innerR, innerR - 0.003, dist));

      // Ultra-crisp 1px horizontal split line
      float splitLine = smoothstep(0.0022, 0.0005, abs(lp.y));
      col = mix(col, vec3(0.04), splitLine * 0.45);
      // Tiny white highlight tick showing lock when in sharp focus
      float locked = 1.0 - smoothstep(0.0, 0.05, abs(uFocusError));
      col = mix(col, vec3(1.0), splitLine * locked * 0.35);
    }

    // Clean engraved hairline circles separating prism zones
    float outerLine = smoothstep(0.0024, 0.0006, abs(dist - outerR));
    float innerLine = smoothstep(0.0022, 0.0006, abs(dist - innerR));
    float microLine = smoothstep(0.0018, 0.0005, abs(dist - outerR * 0.80));
    col = mix(col, vec3(0.95, 0.96, 1.0), (outerLine * 0.55 + innerLine * 0.48 + microLine * 0.28));
    col = mix(col, col * 0.92 + vec3(0.04), matteRing * 0.32);
  }

  // Optional clean viewfinder corner brackets & subtle hairline rule
  if (uReticle == 1) {
    vec2 m = abs(uv - 0.5) * 2.0;
    float cornerX = smoothstep(0.84, 0.845, m.x) * smoothstep(0.92, 0.916, m.x) * smoothstep(0.82, 0.825, m.y) * smoothstep(0.835, 0.83, m.y);
    float cornerY = smoothstep(0.82, 0.825, m.y) * smoothstep(0.90, 0.896, m.y) * smoothstep(0.905, 0.91, m.x) * smoothstep(0.92, 0.916, m.x);
    // Subtle corner ticks inside 4% margin
    float rx = step(0.84, m.x) * step(m.x, 0.90) * step(abs(m.y - 0.88), 0.003);
    float ry = step(0.79, m.y) * step(m.y, 0.88) * step(abs(m.x - 0.90), 0.002);
    float tick = max(max(rx, ry), max(cornerX, cornerY) * 0.0);
    col = mix(col, vec3(0.96, 0.97, 1.0), tick * 0.48);
  }

  // Additive optical physics overlays: halation, anamorphic streaks, iris ghosts
  vec3 flareCol = getFlareColor();
  col += computeHalation(dUv, aspect);
  col += computeAnamorphic(uv, aspect, flareCol);
  col += computeGhostFlare(uv, aspect, flareCol);

  // Subtle warm edge emulsion light leak
  if (uLightLeak > 0.01) {
    float drift = 0.5 + 0.5 * sin(uTime * 0.45);
    vec2 leakCenter = vec2(0.02 + drift * 0.08, 0.42 + cos(uTime * 0.35) * 0.2);
    float ld = length((uv - leakCenter) * vec2(aspect * 0.65, 1.0));
    float leakMask = exp(-ld * ld * 5.2);
    vec3 leakCol = mix(vec3(1.0, 0.16, 0.04), vec3(1.0, 0.62, 0.14), smoothstep(0.15, 0.65, uv.y));
    col += leakCol * leakMask * uLightLeak * 0.65;
  }

  // Color temperature shift (tungsten cool vs daylight amber)
  vec3 tempGain = vec3(1.0 + uWarmth * 0.16, 1.0 + uWarmth * 0.03, 1.0 - uWarmth * 0.18);
  col *= tempGain;

  // Monochrome silver-halide conversion
  if (uMonochrome > 0.01) {
    float g = dot(col, vec3(0.299, 0.587, 0.114));
    g = pow(max(g, 0.0), 1.0 - 0.12 * uFilmTone);
    vec3 mono = vec3(g * 1.01, g * 1.00, g * 0.985);
    col = mix(col, mono, uMonochrome);
  }

  // Film tone curve: lifted blacks + smooth specular shoulder roll-off
  if (uFilmTone > 0.01) {
    vec3 lifted = col * (1.0 - 0.045 * uFilmTone) + vec3(0.022, 0.021, 0.026) * uFilmTone;
    vec3 sCurve = lifted * lifted * (3.0 - 2.0 * clamp(lifted, 0.0, 1.0));
    vec3 shoulder = mix(lifted, sCurve, 0.42 * uFilmTone);
    // Soft highlight compression so bright flares never clip harshly
    col = shoulder / (1.0 + max(shoulder - 0.85, vec3(0.0)) * 0.45 * uFilmTone);
  }

  // Natural cos^4 optical lens falloff vignette
  if (uVignette > 0.01) {
    vec2 vp = (uv - 0.5) * vec2(aspect * 0.72, 0.88);
    float cosTheta = 1.0 / sqrt(1.0 + dot(vp, vp) * 1.45);
    float falloff = pow(cosTheta, 2.0 + uVignette * 4.2);
    col *= mix(1.0, falloff, 0.9);
  }

  // Fine silver-halide analog grain (stronger in midtones/shadows, clean in pure highlights)
  if (uGrain > 0.01) {
    float frame = floor(uTime * 24.0);
    vec2 grainUv = gl_FragCoord.xy * 0.85 + vec2(frame * 17.13, frame * 31.71);
    float n1 = hash12(grainUv) - 0.5;
    float n2 = hash12(grainUv * 1.7 + 41.2) - 0.5;
    float g = (n1 * 0.65 + n2 * 0.35);
    float lm = luma(clamp(col, 0.0, 1.0));
    float weight = mix(0.95, 0.3, lm * lm) * smoothstep(0.0, 0.06, lm + 0.04);
    col += g * uGrain * 0.14 * weight;
  }

  // Subtle corner mask if extreme barrel warp pushes slightly out of bounds
  vec2 inBounds = step(vec2(0.0), dUv) * step(dUv, vec2(1.0));
  if (uDistortion < -0.02) {
    col *= mix(0.92, 1.0, inBounds.x * inBounds.y);
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
