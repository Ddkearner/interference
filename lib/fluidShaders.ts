// Shared fullscreen vertex shader for all Eulerian fluid passes
export const FLUID_BASE_VERT = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
uniform vec2 uTexelSize;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(uTexelSize.x, 0.0);
  vR = vUv + vec2(uTexelSize.x, 0.0);
  vT = vUv + vec2(0.0, uTexelSize.y);
  vB = vUv - vec2(0.0, uTexelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const FLUID_SPLAT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTarget;
uniform float uAspectRatio;
uniform vec3 uColor;
uniform vec2 uPoint;
uniform float uRadius;

void main() {
  vec2 p = vUv - uPoint;
  p.x *= uAspectRatio;
  vec3 splat = exp(-dot(p, p) / max(uRadius, 0.0002)) * uColor;
  vec3 base = texture(uTarget, vUv).xyz;
  fragColor = vec4(base + splat, 1.0);
}
`;

export const FLUID_ADVECT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexelSize;
uniform float uDt;
uniform float uDissipation;

void main() {
  vec2 vel = texture(uVelocity, vUv).xy;
  vec2 coord = vUv - uDt * vel * uTexelSize;
  vec4 result = uDissipation * texture(uSource, clamp(coord, 0.001, 0.999));
  fragColor = result;
}
`;

export const FLUID_CURL_FRAG = `#version 300 es
precision highp float;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;
uniform sampler2D uVelocity;

void main() {
  float L = texture(uVelocity, vL).y;
  float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x;
  float B = texture(uVelocity, vB).x;
  float vorticity = R - L - T + B;
  fragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
}
`;

export const FLUID_VORTICITY_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uCurlStrength;
uniform float uDt;

void main() {
  float L = texture(uCurl, vL).x;
  float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x;
  float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;

  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= uCurlStrength * C;
  force.y *= -1.0;

  vec2 vel = texture(uVelocity, vUv).xy;
  vel += force * uDt;
  vel = clamp(vel, -1000.0, 1000.0);
  fragColor = vec4(vel, 0.0, 1.0);
}
`;

export const FLUID_DIVERGENCE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;
uniform sampler2D uVelocity;

void main() {
  float L = texture(uVelocity, vL).x;
  float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y;
  float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x;
  if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y;
  if (vB.y < 0.0) B = -C.y;
  float div = 0.5 * (R - L + T - B);
  fragColor = vec4(div, 0.0, 0.0, 1.0);
}
`;

export const FLUID_CLEAR_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTexture;
uniform float uValue;

void main() {
  fragColor = uValue * texture(uTexture, vUv);
}
`;

export const FLUID_PRESSURE_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;

void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  float div = texture(uDivergence, vUv).x;
  float pressure = (L + R + B + T - div) * 0.25;
  fragColor = vec4(pressure, 0.0, 0.0, 1.0);
}
`;

export const FLUID_GRAD_SUB_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;

void main() {
  float L = texture(uPressure, vL).x;
  float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x;
  float B = texture(uPressure, vB).x;
  vec2 vel = texture(uVelocity, vUv).xy;
  vel -= vec2(R - L, T - B);
  fragColor = vec4(vel, 0.0, 1.0);
}
`;

// Real optical shading pass: Ink-on-paper, Sculpted Chrome/Mercury, Oil-on-water Thin-Film, Silk Ribbons, Glass Current
export const FLUID_DISPLAY_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;

uniform sampler2D uDye;
uniform int uMode;
uniform vec3 uBgColor;
uniform float uSpecular;
uniform float uRelief;
uniform float uIridescence;
uniform vec2 uTexelSize;

float densityAt(vec2 uv) {
  vec3 c = texture(uDye, uv).rgb;
  return dot(c, vec3(0.3333));
}

vec3 thinFilm(float t) {
  return 0.5 + 0.5 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67)));
}

void main() {
  vec3 dye = texture(uDye, vUv).rgb;
  float d = length(dye);
  float dL = length(texture(uDye, vL).rgb);
  float dR = length(texture(uDye, vR).rgb);
  float dT = length(texture(uDye, vT).rgb);
  float dB = length(texture(uDye, vB).rgb);

  float dx = (dR - dL) * 14.0 * (0.25 + uRelief * 1.45);
  float dy = (dT - dB) * 14.0 * (0.25 + uRelief * 1.45);
  vec3 N = normalize(vec3(-dx, -dy, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L1 = normalize(vec3(-0.55, 0.65, 0.72));
  vec3 L2 = normalize(vec3(0.62, -0.52, 0.55));
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);

  float spec1 = pow(max(dot(N, H1), 0.0), 64.0) * 1.4;
  float spec2 = pow(max(dot(N, H2), 0.0), 28.0) * 0.45;
  float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);

  vec3 col = uBgColor;

  if (uMode == 0) {
    // Beer-Lambert watercolor / sumi ink over paper (exact subtractive mixing!)
    float tooth = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 0.022;
    vec3 paper = uBgColor - vec3(tooth);
    float edgeRing = clamp(length(vec2(dx, dy)) * 0.18, 0.0, 0.32);
    vec3 absorption = dye * (1.85 + edgeRing * 1.15);
    col = paper * exp(-absorption);
    col += vec3(1.0) * spec1 * uSpecular * 0.22 * smoothstep(0.05, 0.6, d);
  } else if (uMode == 1) {
    // Liquid Chrome / Molten Mercury ridges with studio environment reflection
    float ridge = smoothstep(0.03, 0.45, d);
    vec3 refl = reflect(-V, N);
    float sky = smoothstep(-0.25, 0.55, refl.y);
    float band = exp(-pow(refl.y - 0.12, 2.0) * 28.0);
    float band2 = exp(-pow(refl.y + 0.35, 2.0) * 18.0);
    vec3 baseMetal = mix(uBgColor * 1.25, clamp(dye * 1.15, 0.0, 1.0), 0.65);
    vec3 env = mix(baseMetal * 0.4, vec3(0.95, 0.97, 1.0), sky * 0.42 + band * 0.88 + band2 * 0.35);
    vec3 irid = thinFilm(d * 0.85 + dot(N.xy, vec2(0.8, 0.5)) * 0.5);
    env = mix(env, env * 0.72 + irid * 0.7, uIridescence * (0.35 + fresnel * 0.65));
    col = mix(uBgColor, env + vec3(1.0) * (spec1 + spec2) * uSpecular, clamp(ridge * 0.96 + fresnel * 0.55, 0.0, 1.0));
  } else if (uMode == 2) {
    // Oil-on-water thin-film interference
    float mask = smoothstep(0.02, 0.42, d);
    vec3 irid = thinFilm(d * 1.45 + (1.0 - dot(N, V)) * 1.35);
    vec3 dyeNorm = clamp(dye * 1.2, 0.0, 1.0);
    vec3 filmCol = mix(dyeNorm, irid, uIridescence * 0.82);
    col = mix(uBgColor, filmCol * (0.42 + 0.68 * fresnel + 0.35 * max(dot(N, L1), 0.0)), clamp(mask * 0.9, 0.0, 0.94));
    col += mix(vec3(1.0), irid, 0.4) * (spec1 * 1.15 + spec2 * 0.55) * uSpecular * mask;
  } else if (uMode == 3) {
    // Silky luminous translucent ribbons
    vec3 ribbon = 1.0 - exp(-dye * 1.65);
    vec3 irid = thinFilm(d * 0.9 + N.x * 0.35);
    ribbon = mix(ribbon, mix(ribbon, irid, 0.45), uIridescence);
    float sheen = (spec1 * 0.65 + spec2 * 0.35 + fresnel * 0.35) * uSpecular;
    col = uBgColor + ribbon * (0.85 + sheen * 0.45) + vec3(1.0) * sheen * smoothstep(0.05, 0.5, d) * 0.5;
  } else {
    // Clear Glass Current (subtle cool water ripples catching bright overhead studio highlights)
    float mask = smoothstep(0.015, 0.35, d);
    vec3 tint = clamp(dye * 0.45, 0.0, 1.0);
    vec3 irid = thinFilm(d * 1.1 + N.x * 0.4);
    float shadow = max(0.0, -dot(N.xy, L1.xy)) * 0.14 * mask * uRelief;
    col = uBgColor * (1.0 - shadow);
    col = mix(col, col * 0.94 + tint * 0.14, mask * 0.65);
    col += mix(vec3(1.0), irid, uIridescence * 0.65) * (spec1 * 0.95 + spec2 * 0.42 + fresnel * 0.38) * uSpecular * mask;
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
