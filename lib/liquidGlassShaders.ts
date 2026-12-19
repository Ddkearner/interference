export const GLASS_VERT = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const GLASS_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uBg;
uniform vec2 uResolution;
uniform vec2 uTexSize;
uniform vec2 uCenter; // px
uniform vec2 uHalfSize; // px
uniform float uRadius; // px
uniform int uProfile;
uniform float uIor;
uniform float uBezel; // px
uniform float uRefraction; // 0..1
uniform float uZoom; // 0.5..2.2
uniform float uDispersion; // 0..1
uniform float uFrost; // 0..24 px
uniform float uSpecular; // 0..1
uniform float uRimGlow; // 0..1
uniform float uShadow; // 0..1
uniform vec3 uTint;
uniform float uTintAmount; // 0..1
uniform float uDichroic; // 0..1
uniform float uRibCount;
uniform float uRippleMotion; // 0..1
uniform float uTime;
uniform vec2 uRippleCenter; // px
uniform float uRippleAge; // seconds

float sdRoundedBox(vec2 p, vec2 b, float r) {
  float rr = min(r, min(b.x, b.y));
  vec2 q = abs(p) - b + vec2(rr);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr;
}

// Compute physical cover UV so background photo/UI never stretches
vec2 coverUv(vec2 fragPx) {
  vec2 res = uResolution;
  float canvasAspect = res.x / max(res.y, 1.0);
  float texAspect = uTexSize.x / max(uTexSize.y, 1.0);
  vec2 uv = fragPx / res;
  if (canvasAspect > texAspect) {
    float scale = texAspect / canvasAspect;
    uv.y = (uv.y - 0.5) * scale + 0.5;
  } else {
    float scale = canvasAspect / texAspect;
    uv.x = (uv.x - 0.5) * scale + 0.5;
  }
  return clamp(uv, 0.001, 0.999);
}

// Hexagonal distance returning local cell UV in [-0.5, 0.5]
vec2 hexCell(vec2 p, float scale) {
  vec2 s = vec2(1.0, 1.7320508);
  vec2 ps = p * scale;
  vec4 hC = floor(vec4(ps, ps - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(ps - hC.xy * s, ps - (hC.zw + 0.5) * s);
  return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw;
}

float glassHeight(vec2 p, out float thicknessOut) {
  float d = sdRoundedBox(p, uHalfSize, uRadius);
  float b = max(uBezel, 6.0);
  float edgeT = clamp(-d / b, 0.0, 1.0);
  vec2 rn = p / max(uHalfSize, vec2(1.0));
  float r2 = clamp(dot(rn, rn), 0.0, 1.0);

  // Smooth squircle lip (real Liquid Glass edge curve)
  float bevel = pow(max(0.0, 1.0 - pow(1.0 - edgeT, 3.6)), 0.28);
  float h = bevel;

  if (uProfile == 0) {
    // Clear Bevel Pill / Nav
    h = bevel;
  } else if (uProfile == 1) {
    // Convex Sapphire Dome
    h = sqrt(max(0.0, 1.0 - r2 * 0.94));
  } else if (uProfile == 2) {
    // Organic Water Droplet with surface-tension wobble
    float ang = atan(p.y, p.x);
    float wobble = sin(ang * 3.0 + uTime * 2.1) * 0.024 + sin(ang * 2.0 - uTime * 1.4) * 0.018;
    float rr = clamp(length(rn) + wobble * uRippleMotion, 0.0, 1.0);
    h = pow(max(0.0, 1.0 - rr * rr * 0.96), 0.42);
  } else if (uProfile == 3) {
    // Architectural Fluted Vertical Reeds
    float freq = (3.14159265 * uRibCount) / max(uHalfSize.x, 40.0);
    float reed = sqrt(max(0.0, 1.0 - pow(abs(fract((p.x + uHalfSize.x) * freq / 3.14159265) * 2.0 - 1.0), 2.0)));
    h = bevel * (0.58 + 0.42 * reed);
  } else if (uProfile == 4) {
    // Cut Crystal Facet Prism
    float chamfer = clamp(-d / max(b, 14.0), 0.0, 1.0);
    vec2 q = abs(p) - (uHalfSize - vec2(min(uRadius, min(uHalfSize.x, uHalfSize.y))));
    float oct = clamp(chamfer * 1.15 - abs(q.x - q.y) * 0.0022, 0.0, 1.0);
    h = mix(chamfer, oct, 0.35);
    h = pow(h, 0.85);
  } else if (uProfile == 5) {
    // Standing Ripple Pool
    float distCenter = length(p) / max(min(uHalfSize.x, uHalfSize.y), 1.0);
    float wave = sin(distCenter * 15.0 - uTime * (1.8 + uRippleMotion * 3.0)) * exp(-distCenter * 1.4) * 0.14 * (0.35 + uRippleMotion * 0.9);
    h = bevel * (0.86 + wave);
  } else if (uProfile == 6) {
    // Concave Diverter Lens
    float bowl = 1.0 - sqrt(max(0.0, 1.0 - r2 * 0.92));
    h = mix(1.0, bowl, smoothstep(0.0, 0.18, edgeT)) * bevel;
    h = clamp(0.15 + (1.0 - sqrt(max(0.0, 1.0 - r2 * 0.9))) * 0.85, 0.0, 1.0);
    h *= smoothstep(0.0, 0.08, -d / b);
  } else if (uProfile == 7) {
    // Hexagonal Micro-Lens Array
    float cellScale = uRibCount / max(uHalfSize.x * 1.6, 80.0);
    vec2 hc = hexCell(p, cellScale);
    float hd = clamp(dot(hc, hc) * 3.2, 0.0, 1.0);
    float lenslet = sqrt(max(0.0, 1.0 - hd));
    h = bevel * (0.45 + 0.55 * lenslet);
  } else if (uProfile == 8) {
    // Cylindrical Bar Loupe
    float cy = clamp(rn.y, -1.0, 1.0);
    h = sqrt(max(0.0, 1.0 - cy * cy * 0.94)) * smoothstep(0.0, 0.25, clamp((uHalfSize.x - abs(p.x)) / 26.0, 0.0, 1.0));
  }

  // Interactive click ripple shockwave added seamlessly on top of any profile
  if (uRippleAge >= 0.0 && uRippleAge < 2.2) {
    float rd = length(p - (uRippleCenter - uCenter));
    float ringPos = uRippleAge * 210.0;
    float env = exp(-pow((rd - ringPos) / 22.0, 2.0)) * exp(-uRippleAge * 1.65);
    h += sin((rd - ringPos) * 0.22) * env * 0.28;
  }

  thicknessOut = clamp(h, 0.0, 1.35);
  return h;
}

vec3 sampleScene(vec2 fragPx, float frostPx) {
  if (frostPx <= 0.15) {
    return texture(uBg, coverUv(fragPx)).rgb;
  }
  // High-quality 13-tap Poisson disc optical scatter (only used if Frost > 0)
  vec2 offsets[12];
  offsets[0] = vec2(-0.326, -0.406);
  offsets[1] = vec2(-0.840, -0.074);
  offsets[2] = vec2(-0.696, 0.457);
  offsets[3] = vec2(-0.203, 0.621);
  offsets[4] = vec2(0.962, -0.195);
  offsets[5] = vec2(0.473, -0.480);
  offsets[6] = vec2(0.519, 0.767);
  offsets[7] = vec2(0.185, -0.893);
  offsets[8] = vec2(0.507, 0.064);
  offsets[9] = vec2(0.896, 0.412);
  offsets[10] = vec2(-0.322, -0.933);
  offsets[11] = vec2(-0.792, -0.598);
  vec3 acc = texture(uBg, coverUv(fragPx)).rgb * 0.16;
  for (int i = 0; i < 12; i++) {
    acc += texture(uBg, coverUv(fragPx + offsets[i] * frostPx)).rgb * 0.07;
  }
  return acc;
}

void main() {
  vec2 fragPx = vec2(vUv.x * uResolution.x, (1.0 - vUv.y) * uResolution.y);
  vec2 p = fragPx - uCenter;
  float d = sdRoundedBox(p, uHalfSize, uRadius);

  vec3 bgColor = texture(uBg, coverUv(fragPx)).rgb;

  // Outside the glass: crisp cast shadow + subtle focused caustic light arc
  if (d > 1.2) {
    vec2 sp = p - vec2(10.0, 22.0);
    float sd = sdRoundedBox(sp, uHalfSize * 0.96, uRadius);
    float softShadow = exp(-max(sd, 0.0) * 0.042) * 0.48 * uShadow;
    vec3 outCol = bgColor * (1.0 - softShadow);

    // Focused caustic glint on sunlit side beneath clear glass
    vec2 cp = p - vec2(8.0, 18.0);
    float cd = sdRoundedBox(cp, uHalfSize * 0.88, uRadius);
    float causticBand = exp(-pow((cd - 10.0) / 14.0, 2.0));
    float causticDir = smoothstep(-0.2, 0.9, dot(normalize(p + vec2(0.001)), normalize(vec2(0.45, 0.85))));
    float clarity = 1.0 - clamp(uTintAmount * 1.1 + uFrost / 28.0, 0.0, 1.0);
    vec3 causticCol = mix(vec3(1.0, 0.97, 0.92), uTint, 0.25) * (0.28 * uShadow * clarity * causticBand * causticDir);
    outCol += causticCol;

    fragColor = vec4(outCol, 1.0);
    return;
  }

  // Analytical finite-difference normal from real height field
  float eps = 1.4;
  float t0, tx1, tx2, ty1, ty2;
  glassHeight(p, t0);
  float hx1 = glassHeight(p + vec2(eps, 0.0), tx1);
  float hx2 = glassHeight(p - vec2(eps, 0.0), tx2);
  float hy1 = glassHeight(p + vec2(0.0, eps), ty1);
  float hy2 = glassHeight(p - vec2(0.0, eps), ty2);

  float heightScale = (uProfile == 1 || uProfile == 2 || uProfile == 6 || uProfile == 8)
    ? 95.0 * (0.45 + uRefraction * 0.85)
    : (uProfile == 3 || uProfile == 7)
      ? 24.0 * (0.4 + uRefraction * 0.95)
      : 42.0 * (0.35 + uRefraction * 0.95);

  float dhdx = (hx1 - hx2) / (2.0 * eps) * heightScale;
  float dhdy = (hy1 - hy2) / (2.0 * eps) * heightScale;
  vec3 N = normalize(vec3(-dhdx, -dhdy, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);

  // Snell's Law refraction + optical magnification
  vec2 zoomPos = p;
  if (abs(uZoom - 1.0) > 0.005) {
    if (uProfile == 8) {
      // Cylinder bar loupe magnifies vertically only
      zoomPos = vec2(p.x, p.y / uZoom);
    } else {
      zoomPos = p / uZoom;
    }
  }

  float refMag = (uProfile == 3 || uProfile == 7) ? 28.0 : (uProfile == 4 ? 76.0 : 62.0);
  float dispSpread = uDispersion * 0.24;

  // Spectral 7-tap refraction for authentic optical dispersion fringes
  vec3 refracted = vec3(0.0);
  if (uDispersion > 0.015) {
    vec3 specWeights[7];
    specWeights[0] = vec3(0.55, 0.00, 0.00);
    specWeights[1] = vec3(0.32, 0.20, 0.00);
    specWeights[2] = vec3(0.13, 0.36, 0.00);
    specWeights[3] = vec3(0.00, 0.34, 0.08);
    specWeights[4] = vec3(0.00, 0.10, 0.34);
    specWeights[5] = vec3(0.00, 0.00, 0.38);
    specWeights[6] = vec3(0.08, 0.00, 0.20);

    for (int i = 0; i < 7; i++) {
      float t = (float(i) / 6.0) * 2.0 - 1.0; // -1 (red) to +1 (violet)
      float iorCh = max(1.04, uIor + t * dispSpread);
      vec3 Rch = refract(vec3(0.0, 0.0, -1.0), N, 1.0 / iorCh);
      vec2 shift = Rch.xy * refMag * (0.25 + uRefraction * 1.15);
      vec2 samplePx = uCenter + zoomPos + shift;
      refracted += sampleScene(samplePx, uFrost) * specWeights[i];
    }
  } else {
    vec3 R = refract(vec3(0.0, 0.0, -1.0), N, 1.0 / max(1.04, uIor));
    vec2 shift = R.xy * refMag * (0.25 + uRefraction * 1.15);
    refracted = sampleScene(uCenter + zoomPos + shift, uFrost);
  }

  // Slight contrast & saturation boost characteristic of real low-iron optical glass
  float luma = dot(refracted, vec3(0.2126, 0.7152, 0.0722));
  refracted = mix(vec3(luma), refracted, 1.08);

  // Subtle Beer-Lambert absorption tint stronger along thick curves
  float edgeThickness = clamp(length(N.xy) * 0.9 + 0.25, 0.0, 1.0);
  refracted = mix(refracted, refracted * mix(vec3(1.0), uTint, 0.85) + uTint * 0.08, uTintAmount * (0.65 + 0.45 * edgeThickness));
  if (uTintAmount > 0.25) {
    // Smoked glass darkening
    refracted = mix(refracted, uTint, uTintAmount * 0.52);
  }

  // Fresnel reflection & dual studio softbox specular glints
  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float f0 = pow((uIor - 1.0) / (uIor + 1.0), 2.0);
  float fresnel = f0 + (1.0 - f0) * pow(1.0 - ndotv, 4.2);

  vec3 L1 = normalize(vec3(-0.48, -0.68, 0.55));
  vec3 L2 = normalize(vec3(0.55, 0.72, 0.42));
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);

  float specSharp = pow(max(dot(N, H1), 0.0), 92.0) * 1.45;
  float specSoft = pow(max(dot(N, H1), 0.0), 18.0) * 0.22;
  float specBack = pow(max(dot(N, H2), 0.0), 42.0) * 0.55;

  // Inner total-internal-reflection rim lip
  float outerLip = smoothstep(-2.8, -0.3, d) * 0.85;
  float bezelRim = exp(-pow((d + 2.5) / 5.5, 2.0)) * (0.45 + 0.55 * abs(dot(N.xy, normalize(vec2(-0.5, -0.8)))));
  float innerShade = smoothstep(-22.0, -1.0, d) * smoothstep(-0.3, -12.0, d) * 0.09;

  vec3 glassColor = refracted * (1.0 - innerShade);
  glassColor += vec3(1.0, 0.99, 0.97) * (specSharp + specSoft + specBack) * uSpecular;
  glassColor += mix(vec3(0.92, 0.96, 1.0), uTint, 0.25) * fresnel * (0.42 * uRimGlow);
  glassColor += vec3(1.0) * (bezelRim * 0.58 + outerLip * 0.32) * uRimGlow;

  // Thin-film dichroic optical coating along curved glass walls
  if (uDichroic > 0.01) {
    float phase = (1.0 - ndotv) * 2.4 + (N.x * 0.25 - N.y * 0.2);
    vec3 irid = 0.52 + 0.48 * cos(6.28318 * (phase + vec3(0.02, 0.34, 0.67)));
    float coatMask = pow(1.0 - ndotv, 1.65) * 0.85 + bezelRim * 0.55;
    glassColor = mix(glassColor, glassColor * 0.82 + irid * 0.92, clamp(coatMask * uDichroic, 0.0, 0.92));
  }

  // Crisp anti-aliased edge composite against background
  float mask = smoothstep(1.2, -1.2, d);
  vec3 finalCol = mix(bgColor, glassColor, mask);
  fragColor = vec4(finalCol, 1.0);
}
`;
