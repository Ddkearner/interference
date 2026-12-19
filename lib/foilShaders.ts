export const FOIL_VERT = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const FOIL_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uArtTex;
uniform sampler2D uMaskTex;
uniform vec2 uResolution;
uniform vec2 uTilt; // normalized (-1..1, x=yaw, y=pitch)
uniform float uTime;
uniform int uPattern;
uniform vec3 uBaseColor;
uniform vec3 uFoilColor;
uniform float uMetalness; // 0..1
uniform float uIridescence; // 0..1
uniform float uFilmThickness; // 200..900 nm
uniform float uAnisotropy; // 0..1
uniform float uEmboss; // 0..1
uniform float uGlare; // 0..1
uniform float uRoughness; // 0.04..0.95
uniform float uPatternScale; // 0.2..2.0
uniform float uRimCatch; // 0..1
uniform float uInvertFoil; // 0 or 1
uniform float uCornerRadius; // UV-ish px ratio
uniform float uIsBadge; // 1 for circular badge

// Fast deterministic hashes
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  float n = sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123;
  return fract(vec2(n, n * 1.2154));
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p * 2.03;
    a *= 0.5;
  }
  return v;
}

// Physically inspired thin-film interference spectrum (Airy/cos approximation)
vec3 thinFilm(float cosTheta, float thicknessNm) {
  // Optical path difference scaled across visible spectrum R=650, G=532, B=460 nm
  float opd = 2.0 * 1.48 * thicknessNm * sqrt(max(0.05, 1.0 - (1.0 - cosTheta * cosTheta) / (1.48 * 1.48)));
  vec3 wavelengths = vec3(650.0, 532.0, 460.0);
  vec3 phase = (6.2831853 * opd) / wavelengths;
  return clamp(0.52 + 0.48 * cos(phase + vec3(0.0, 0.4, 0.8)), 0.0, 1.0);
}

// Voronoi returning distance + cell ID for micro-flakes & hammered dimples
vec3 voronoi(vec2 x) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  vec2 md = vec2(8.0);
  vec2 id = vec2(0.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < md.x) {
        md.y = md.x;
        md.x = d;
        id = n + g;
      } else if (d < md.y) {
        md.y = d;
      }
    }
  }
  return vec3(sqrt(md.x), id);
}

// Surface micro-normal perturbation + tangent vector for anisotropic sheen
void evaluateSurface(
  vec2 uv,
  vec2 aspectUv,
  out vec3 microNormal,
  out vec3 tangent,
  out float patHeight,
  out float gratingShift
) {
  float s = max(uPatternScale, 0.2);
  microNormal = vec3(0.0, 0.0, 1.0);
  tangent = vec3(1.0, 0.0, 0.0);
  patHeight = 0.0;
  gratingShift = 0.0;

  if (uPattern == 0) {
    // Brushed aerospace metal
    float streak1 = noise(vec2(aspectUv.x * 16.0 * s, aspectUv.y * 280.0 * s));
    float streak2 = noise(vec2(aspectUv.x * 42.0 * s, aspectUv.y * 540.0 * s));
    patHeight = (streak1 * 0.65 + streak2 * 0.35) - 0.5;
    float dY = (noise(vec2(aspectUv.x * 16.0 * s, (aspectUv.y + 0.002) * 280.0 * s)) - streak1) * 3.8;
    microNormal = normalize(vec3(0.0, -dY, 1.0));
    tangent = vec3(1.0, 0.0, 0.0);
    gratingShift = patHeight * 0.28;
  } else if (uPattern == 1) {
    // Holographic diffraction grating (parallel rainbow prisms)
    float wave = sin((aspectUv.x * 0.72 + aspectUv.y * 0.68) * 32.0 * s + fbm(aspectUv * 3.2) * 4.5);
    float micro = sin((aspectUv.x * 140.0 - aspectUv.y * 65.0) * s);
    patHeight = wave * 0.5 + micro * 0.18;
    microNormal = normalize(vec3(-wave * 0.14 - micro * 0.06, -wave * 0.12 + micro * 0.04, 1.0));
    tangent = normalize(vec3(0.7, -0.7, 0.0));
    gratingShift = wave * 0.42 + (aspectUv.x - aspectUv.y) * 0.65;
  } else if (uPattern == 2) {
    // Mother-of-pearl / opalescent layered nacre
    float m1 = fbm(aspectUv * 4.2 * s);
    float m2 = fbm(aspectUv * 7.5 * s + vec2(m1 * 1.8, -m1 * 1.2));
    patHeight = m2 - 0.5;
    float gx = fbm((aspectUv + vec2(0.008, 0.0)) * 7.5 * s + vec2(m1 * 1.8, -m1 * 1.2)) - m2;
    float gy = fbm((aspectUv + vec2(0.0, 0.008)) * 7.5 * s + vec2(m1 * 1.8, -m1 * 1.2)) - m2;
    microNormal = normalize(vec3(-gx * 16.0, -gy * 16.0, 1.0));
    gratingShift = m2 * 1.25;
  } else if (uPattern == 3) {
    // Micro-flake holographic glitter (Voronoi random facet normals)
    vec3 v1 = voronoi(aspectUv * 34.0 * s);
    vec3 v2 = voronoi(aspectUv * 68.0 * s + 11.4);
    vec2 rn1 = hash22(v1.yz) * 2.0 - 1.0;
    vec2 rn2 = hash22(v2.yz) * 2.0 - 1.0;
    float blend = step(0.45, hash21(v1.yz));
    vec2 rn = mix(rn1 * 0.65, rn2 * 0.85, blend);
    microNormal = normalize(vec3(rn.x, rn.y, 0.72));
    patHeight = (hash21(v1.yz) - 0.5) * 0.6;
    gratingShift = hash21(v1.yz + 7.1) * 1.6;
  } else if (uPattern == 4) {
    // Engraved Guilloche security banknote waves
    vec2 c = aspectUv - vec2(0.5 * (uResolution.x / max(uResolution.y, 1.0)), 0.5);
    float r = length(c);
    float a = atan(c.y, c.x);
    float g1 = sin(r * 68.0 * s + sin(a * 12.0) * 1.6);
    float g2 = sin(r * 68.0 * s - sin(a * 12.0) * 1.6 + 1.5);
    patHeight = (g1 + g2) * 0.25;
    vec2 radDir = normalize(c + vec2(0.0001));
    microNormal = normalize(vec3(-radDir * (cos(r * 68.0 * s) * 0.26), 1.0));
    tangent = normalize(vec3(-radDir.y, radDir.x, 0.0));
    gratingShift = patHeight * 0.55 + r * 0.45;
  } else if (uPattern == 5) {
    // Damascus acid-etched steel contour waves
    float base = fbm(aspectUv * 3.6 * s + vec2(0.2, 0.7));
    float contour = sin((aspectUv.x * 8.0 + aspectUv.y * 6.0 + base * 9.5) * 3.14159 * (0.65 + s * 0.35));
    patHeight = contour * 0.5;
    float eps = 0.005;
    float bx = fbm((aspectUv + vec2(eps, 0.0)) * 3.6 * s + vec2(0.2, 0.7));
    float by = fbm((aspectUv + vec2(0.0, eps)) * 3.6 * s + vec2(0.2, 0.7));
    float cx = sin(((aspectUv.x + eps) * 8.0 + aspectUv.y * 6.0 + bx * 9.5) * 3.14159 * (0.65 + s * 0.35));
    float cy = sin((aspectUv.x * 8.0 + (aspectUv.y + eps) * 6.0 + by * 9.5) * 3.14159 * (0.65 + s * 0.35));
    microNormal = normalize(vec3(-(cx - contour) * 0.9, -(cy - contour) * 0.9, 1.0));
    gratingShift = base * 1.4 + contour * 0.3;
  } else if (uPattern == 6) {
    // Woven 2x2 twill carbon fiber
    vec2 cell = aspectUv * 26.0 * s;
    vec2 fi = floor(cell);
    vec2 ff = fract(cell) - 0.5;
    float twill = mod(fi.x + fi.y, 4.0);
    bool horiz = twill < 2.0;
    float arch = horiz ? cos(ff.y * 3.14159) : cos(ff.x * 3.14159);
    float micro = horiz ? noise(vec2(cell.x * 1.2, cell.y * 28.0)) : noise(vec2(cell.x * 28.0, cell.y * 1.2));
    patHeight = arch * 0.42 + (micro - 0.5) * 0.14;
    if (horiz) {
      microNormal = normalize(vec3(0.0, sin(ff.y * 3.14159) * 0.42, 1.0));
      tangent = vec3(1.0, 0.0, 0.0);
    } else {
      microNormal = normalize(vec3(sin(ff.x * 3.14159) * 0.42, 0.0, 1.0));
      tangent = vec3(0.0, 1.0, 0.0);
    }
    gratingShift = horiz ? 0.15 : -0.15;
  } else if (uPattern == 7) {
    // Sunburst radial CD / watch dial diffraction grating
    vec2 c = aspectUv - vec2(0.5 * (uResolution.x / max(uResolution.y, 1.0)), 0.5);
    float r = length(c);
    float a = atan(c.y, c.x);
    float grooves = sin(r * 220.0 * s) * 0.5;
    patHeight = grooves * 0.3;
    vec2 rad = normalize(c + vec2(0.0001));
    microNormal = normalize(vec3(-rad * grooves * 0.25, 1.0));
    tangent = normalize(vec3(-rad.y, rad.x, 0.0));
    gratingShift = (a / 3.14159265) * 0.9 + r * 0.8;
  } else {
    // Hand-forged hammered bronze dimples
    vec3 v = voronoi(aspectUv * 12.0 * s);
    float dimple = v.x * v.x;
    patHeight = dimple - 0.35;
    float eps = 0.008;
    float dx = pow(voronoi((aspectUv + vec2(eps, 0.0)) * 12.0 * s).x, 2.0) - dimple;
    float dy = pow(voronoi((aspectUv + vec2(0.0, eps)) * 12.0 * s).x, 2.0) - dimple;
    microNormal = normalize(vec3(-dx * 16.0, -dy * 16.0, 1.0));
    gratingShift = patHeight * 0.45;
  }
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 aspectUv = vec2(uv.x * aspect, uv.y);

  // Sample crisp artwork & emboss relief mask
  vec4 art = texture(uArtTex, uv);
  float maskCenter = texture(uMaskTex, uv).r;
  float eps = 1.6 / max(uResolution.x, 400.0);
  float mx1 = texture(uMaskTex, uv + vec2(eps, 0.0)).r;
  float mx2 = texture(uMaskTex, uv - vec2(eps, 0.0)).r;
  float my1 = texture(uMaskTex, uv + vec2(0.0, eps * aspect)).r;
  float my2 = texture(uMaskTex, uv - vec2(0.0, eps * aspect)).r;

  float embossStrength = uEmboss * 12.0;
  vec3 embossN = normalize(vec3(-(mx1 - mx2) * embossStrength, -(my1 - my2) * embossStrength, 1.0));

  vec3 microN, tangent;
  float patHeight, gratingShift;
  evaluateSurface(uv, aspectUv, microN, tangent, patHeight, gratingShift);

  // Combine macro emboss normal with micro surface normal
  vec3 N = normalize(vec3(microN.xy * 0.82 + embossN.xy, 1.0));
  vec3 B = normalize(cross(N, tangent));
  tangent = normalize(cross(B, N));

  // Couple view and dual studio softbox lights cleanly to physical card tilt
  vec3 V = normalize(vec3(-uTilt.x * 0.95, uTilt.y * 0.95, 1.0));
  vec3 L1 = normalize(vec3(-0.55 - uTilt.x * 1.15, -0.72 + uTilt.y * 1.15, 0.78));
  vec3 L2 = normalize(vec3(0.68 - uTilt.x * 0.5, 0.64 + uTilt.y * 0.5, 0.65));
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);

  float ndotv = clamp(dot(N, V), 0.02, 1.0);
  float ndotl1 = max(dot(N, L1), 0.0);
  float ndotl2 = max(dot(N, L2), 0.0);

  // Foil stamp mask (raised typography/logo vs matte base)
  float artMask = uInvertFoil > 0.5 ? (1.0 - maskCenter) : maskCenter;

  // Base metallic color subtly modulated by micro-pattern depth
  vec3 baseCol = uBaseColor * (0.86 + 0.28 * patHeight);
  if (uPattern == 6) {
    // Authentic dark/light woven carbon contrast
    baseCol *= 0.68 + 0.52 * patHeight;
  }

  // Real Thin-Film Interference color shift driven by view angle + tilt + grating phase
  float anglePhase = abs(dot(N.xy, V.xy)) * 1.2 + (1.0 - ndotv) * 1.6 + gratingShift * 0.65 + (uTilt.x * 0.45 - uTilt.y * 0.35);
  float dynThickness = uFilmThickness * (0.68 + 0.64 * fract(anglePhase * 0.55));
  vec3 irid = thinFilm(ndotv, dynThickness);

  // Secondary pure rainbow sweep strictly for diffraction / radial / flake looks
  if (uPattern == 1 || uPattern == 3 || uPattern == 7) {
    vec3 prism = 0.5 + 0.5 * cos(6.28318 * (anglePhase * 1.35 + vec3(0.0, 0.33, 0.67)));
    irid = mix(irid, prism, 0.68);
  }

  // Fresnel reflectance
  vec3 F0 = mix(vec3(0.04), mix(baseCol, uFoilColor, artMask * 0.72), uMetalness);
  vec3 fresnel = F0 + (1.0 - F0) * pow(1.0 - ndotv, 4.0);

  // Ward-inspired anisotropic specular highlight (elongated ribbon perpendicular to grain)
  float rBase = clamp(uRoughness, 0.05, 0.95);
  float ax = mix(rBase, max(0.04, rBase * 0.22), uAnisotropy);
  float ay = mix(rBase, min(0.95, rBase * 2.45 + 0.14), uAnisotropy);
  float th = dot(H1, tangent);
  float bh = dot(H1, B);
  float nh = max(dot(N, H1), 0.001);
  float anisoExp = -2.0 * ((th * th) / (ax * ax) + (bh * bh) / (ay * ay)) / (1.0 + nh);
  float anisoSpec = exp(anisoExp) * (0.55 + 0.85 * uAnisotropy) * 1.45;

  // Crisp studio softbox glare band sweeping across card
  float bandCoord = (uv.x * 0.78 + uv.y * 0.62) - (0.5 + uTilt.x * 0.82 - uTilt.y * 0.55);
  float softbox = exp(-bandCoord * bandCoord * 18.0) * 0.42 * uGlare;
  float tightGlint = pow(max(dot(N, H1), 0.0), 110.0) * 1.35;
  float backGlint = pow(max(dot(N, H2), 0.0), 48.0) * 0.52;

  // Individual micro-flake sparkles strictly on flake pattern
  float sparkle = 0.0;
  if (uPattern == 3) {
    float sparkH = pow(max(dot(microN, H1), 0.0), 64.0);
    float sparkH2 = pow(max(dot(microN, H2), 0.0), 56.0);
    sparkle = (sparkH * 2.6 + sparkH2 * 1.9) * uGlare;
  }

  // Diffuse + specular PBR lighting
  vec3 diff = baseCol * (1.0 - uMetalness * 0.62) * (0.48 + 0.52 * ndotl1 + 0.24 * ndotl2);
  vec3 specTint = mix(uFoilColor, irid, uIridescence * (0.48 + 0.52 * (1.0 - ndotv)));
  vec3 foilBase = mix(uFoilColor, irid, uIridescence * 0.82);

  vec3 col = diff + fresnel * (0.42 + 0.36 * ndotl1);
  // Subtle continuous iridescent sheen across metal surface
  col = mix(col, col * 0.72 + irid * 0.78, uIridescence * (0.28 + 0.48 * softbox + 0.35 * (1.0 - ndotv)));
  // Raised stamped foil artwork catches sharp metallic glare while preserving surface shimmer
  vec3 stampedCol = mix(foilBase * (0.58 + 0.78 * (ndotl1 + 0.38 * softbox)), art.rgb * (0.65 + 0.85 * foilBase), 0.35);
  col = mix(col, stampedCol, clamp(artMask * 0.92, 0.0, 0.94));

  col += specTint * (anisoSpec * 0.62 + tightGlint + backGlint) * uGlare;
  col += irid * sparkle;
  col += mix(vec3(1.0), irid, uIridescence * 0.45) * softbox * (0.5 + 0.5 * uMetalness);

  // Crisp beveled card rim light catching overhead key light
  vec2 edgeDist = min(uv, 1.0 - uv);
  float minEdge = min(edgeDist.x * aspect, edgeDist.y);
  if (uIsBadge > 0.5) {
    minEdge = max(0.0, 0.495 - length(uv - 0.5));
  }
  float rim = exp(-minEdge * 95.0) * (0.55 + 0.45 * abs(uTilt.x - uTilt.y));
  col += mix(uFoilColor, irid, uIridescence * 0.55) * rim * uRimCatch * 0.78;

  // Gentle studio filmic tonemap keeping highlights glossy without clipping muddy
  col = col / (col + vec3(1.0)) * 1.48;
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
