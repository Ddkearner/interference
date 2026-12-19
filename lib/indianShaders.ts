export const INDIAN_VERT = `#version 300 es
precision highp float;
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const INDIAN_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform vec2 uPointer;      // Top-left normalized pointer [0..1]
uniform float uTime;
uniform int uMode;
uniform vec3 uBg;
uniform vec3 uPrimary;
uniform vec3 uAccent;
uniform float uSymmetry;    // 4..16
uniform float uDensity;     // 0.15..1.0
uniform float uShimmer;     // 0..1
uniform float uWarmth;      // 0..1

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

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
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

// Authentic 8-pointed Khatam Mughal star signed-distance mask
float khatamStar(vec2 p, float r) {
  vec2 p1 = abs(p);
  vec2 p2 = abs(rot(PI * 0.25) * p);
  float s1 = max(p1.x, p1.y);
  float s2 = max(p2.x, p2.y);
  return min(s1, s2) - r;
}

float jaliCarving(vec2 uv, float scale) {
  vec2 g = fract(uv * scale) - 0.5;
  float star = khatamStar(g, 0.24);
  float inner = khatamStar(g, 0.12);
  float cross = min(abs(g.x), abs(g.y)) - 0.032;
  float hole = min(
    smoothstep(0.015, -0.015, inner),
    smoothstep(0.02, -0.01, max(star, -star - 0.05))
  );
  float openStar = smoothstep(0.015, -0.015, star) * (1.0 - smoothstep(-0.04, -0.065, star));
  float cornerPetal = smoothstep(0.18, 0.145, length(abs(g) - 0.5));
  float lattice = clamp(openStar + cornerPetal * 0.9 + (1.0 - smoothstep(0.0, 0.02, cross)) * 0.15, 0.0, 1.0);
  return clamp(max(lattice, hole), 0.0, 1.0);
}

// Subtle mineral paper/stone tactile grain
float stoneGrain(vec2 fragCoord) {
  return (hash21(fragCoord * 0.9) - 0.5) * 0.045;
}

// Anisotropic metallic gold zari sheen
vec3 goldSheen(vec2 p, vec2 lightDir, vec3 baseGold, float amount) {
  float d = length(p - lightDir * 0.25);
  float spec = pow(max(0.0, 1.0 - d * 1.15), 3.2);
  float band = 0.5 + 0.5 * sin(dot(p, lightDir) * 14.0 + uTime * 0.8);
  return baseGold * (0.72 + 0.45 * amount * (spec + band * 0.25));
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 ptr = (uPointer - 0.5) * vec2(aspect, 1.0);
  float r = length(p);
  float ang = atan(p.y, p.x);
  vec3 lightDir = normalize(vec3(ptr - p * 0.35, 0.55));
  vec3 col = uBg;

  if (uMode == 0) {
    // 0: Pulli Kolam — Mathematical continuous rice-flour loop around a dot lattice
    float n = max(4.0, floor(uSymmetry + 0.5));
    float scale = mix(3.2, 6.4, uDensity);
    vec2 g = p * scale;
    // Wet slate / terracotta courtyard with soft stone mottling
    float damp = fbm(p * 3.8);
    col = uBg * (0.85 + 0.3 * damp);

    // Pulli dot lattice inside diamond boundary
    vec2 cell = fract(g + 0.5) - 0.5;
    vec2 cid = floor(g + 0.5);
    float diamond = abs(cid.x) + abs(cid.y);
    float inDiamond = step(diamond, floor(scale * 0.56));
    float dotMark = smoothstep(0.095, 0.06, length(cell)) * inDiamond;

    // Continuous interlaced Eulerian kolam ribbon
    float sweep = mod(ang + PI, TAU) / TAU;
    float drawProgress = 0.5 + 0.5 * sin(uTime * 0.55 - r * 1.4);
    float loopWave = sin(g.x * PI) * cos(g.y * PI);
    float ribbon1 = smoothstep(0.11, 0.045, abs(abs(loopWave) - 0.5)) * step(diamond, floor(scale * 0.58) + 0.3);

    // Outer lotus symmetry kolam ring
    float fold = abs(mod(ang + PI / n, TAU / n) - PI / n);
    float petalR = 0.32 + 0.14 * cos(fold * n) + 0.03 * sin(uTime * 1.2 + fold * n * 2.0);
    float lotus = smoothstep(0.016, 0.004, abs(r - petalR));
    float lotus2 = smoothstep(0.012, 0.003, abs(r - (petalR * 0.74 + 0.02 * sin(fold * n * 2.0))));

    // Interactive cursor warm lantern highlight
    float lamp = exp(-dot(p - ptr, p - ptr) * 3.2) * uWarmth;
    float riceLine = clamp(ribbon1 * 0.85 + lotus + lotus2 * 0.8, 0.0, 1.0);
    vec3 riceCol = uPrimary * (0.88 + 0.25 * (0.5 + 0.5 * sin(uTime * 0.9 + sweep * TAU)));
    // Subtle vermilion / marigold sindoor center dots
    float centerDot = smoothstep(0.065, 0.04, r);
    float accentDot = smoothstep(0.042, 0.022, length(cell)) * step(mod(cid.x + cid.y, 2.0), 0.1) * inDiamond;

    col += uAccent * lamp * 0.18;
    col = mix(col, riceCol, riceLine * (0.82 + 0.18 * drawProgress));
    col = mix(col, uPrimary, dotMark * 0.92);
    col = mix(col, uAccent, max(centerDot, accentDot * 0.75));
    col += stoneGrain(gl_FragCoord.xy);
  } else if (uMode == 1) {
    // 1: Jali Sunbeam — Mughal sandstone lattice casting shifting golden-hour shadows
    float sc = mix(3.0, 7.5, uDensity);
    float jali = jaliCarving(p, sc);
    // Offset shadow projection controlled smoothly by pointer sunlight angle
    vec2 sunOff = (ptr) * 0.14 + vec2(sin(uTime * 0.35), cos(uTime * 0.28)) * 0.025;
    float floorLight = jaliCarving(p + sunOff, sc * 0.98);

    // Warm sunlit courtyard glow fading from pointer sun vector
    float sunBeam = exp(-dot(p - ptr * 0.75, p - ptr * 0.75) * 1.45);
    vec3 stone = uPrimary * (0.28 + 0.72 * floorLight) * (0.62 + 0.58 * sunBeam);
    vec3 shadow = uBg * (0.78 + 0.25 * fbm(p * 6.0));
    vec3 golden = uAccent * floorLight * sunBeam * 0.52 * uWarmth;

    // Carved lattice foreground crisp silhouette with warm rim highlight
    vec3 carvedWall = mix(uBg * 0.92, uPrimary * 0.36, 0.45);
    float bevel = clamp(jaliCarving(p + vec2(0.008, 0.008), sc) - jali, 0.0, 1.0);
    col = mix(carvedWall + uAccent * bevel * 0.55 * uShimmer, mix(shadow, stone, floorLight) + golden, jali);
    // Floating golden dust motes in the sunbeam
    float dust = pow(hash21(floor((p + vec2(uTime * 0.02, -uTime * 0.03)) * 55.0)), 18.0);
    col += uAccent * dust * sunBeam * floorLight * 0.85;
    col += stoneGrain(gl_FragCoord.xy);
  } else if (uMode == 2) {
    // 2: Diya Jyoti — Physical brass lamp & flickering convective flame
    // Engraved circular brass plate
    float plateR = 0.42;
    float rim = smoothstep(plateR + 0.02, plateR, r) * (1.0 - smoothstep(plateR - 0.04, plateR - 0.055, r));
    float brassShade = 0.45 + 0.55 * cos(ang * 1.0 - atan(ptr.y, ptr.x));
    vec3 brass = goldSheen(p, ptr.xy, uPrimary, uShimmer);
    // Subtle carved lotus petals around diya rim
    float petal = smoothstep(0.015, 0.003, abs(r - (0.31 + 0.04 * cos(ang * uSymmetry))));
    col = uBg + brass * rim * (0.65 + 0.45 * brassShade) + brass * petal * 0.42;

    // Brass diya teardrop bowl silhouette
    vec2 bp = p - vec2(0.0, 0.14);
    float bowl = smoothstep(0.21, 0.195, length(vec2(bp.x * 0.82, bp.y * 1.65)));
    float bowlTop = smoothstep(-0.02, 0.03, bp.y);
    float oilPool = smoothstep(0.16, 0.14, length(vec2(bp.x * 0.9, (bp.y + 0.02) * 2.5)));
    col = mix(col, brass * (0.32 + 0.68 * max(0.0, 1.0 - abs(bp.x) * 4.5)), bowl * bowlTop);
    col = mix(col, vec3(0.09, 0.04, 0.01), oilPool * 0.72);

    // Living teardrop flame that leans organically toward pointer breeze
    float wind = clamp(ptr.x * 0.45, -0.22, 0.22) + sin(uTime * 5.2) * 0.035 + sin(uTime * 8.7) * 0.018;
    vec2 fp = p - vec2(0.0, 0.06);
    float hNorm = clamp(-fp.y / 0.28, 0.0, 1.0);
    fp.x -= wind * hNorm * hNorm;
    float sway = (fbm(vec2(fp.y * 10.0 - uTime * 3.8, uTime * 1.5)) - 0.5) * 0.06 * hNorm;
    fp.x += sway;
    float width = sin(pow(hNorm, 0.62) * PI) * 0.088;
    float flameDist = length(vec2(fp.x / max(width, 0.004), (fp.y + 0.14) / 0.14));
    float inFlame = step(-0.28, fp.y) * step(fp.y, 0.04);
    float outerFlame = smoothstep(1.15, 0.28, flameDist) * inFlame;
    float coreFlame = smoothstep(0.62, 0.08, flameDist) * inFlame;
    float aura = exp(-dot(p - vec2(wind * 0.1, -0.06), p - vec2(wind * 0.1, -0.06)) * (4.2 - uWarmth * 1.4));

    col += uAccent * aura * (0.55 + 0.15 * sin(uTime * 7.3)) * uWarmth;
    col = mix(col, vec3(1.0, 0.48, 0.08), outerFlame * 0.92);
    col = mix(col, vec3(1.0, 0.96, 0.78), coreFlame);
    // Rising golden warm embers
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float t = fract(uTime * (0.28 + fi * 0.06) + fi * 0.19);
      vec2 ep = vec2(sin(t * 7.0 + fi * 2.1) * 0.14 + wind * t * 0.5, 0.0 - t * 0.55);
      float spark = exp(-dot(p - ep, p - ep) * 1800.0) * (1.0 - t);
      col += vec3(1.0, 0.78, 0.35) * spark * 0.8;
    }
    col += stoneGrain(gl_FragCoord.xy) * 0.6;
  } else if (uMode == 3) {
    // 3: Banarasi Zari Brocade — Real warp/weft silk & shimmering gold thread
    float sc = mix(3.5, 8.5, uDensity);
    vec2 g = p * sc;
    // Fine silk loom warp & weft threads
    float warp = 0.5 + 0.5 * sin(p.x * 260.0);
    float weft = 0.5 + 0.5 * sin(p.y * 260.0);
    float silkWeave = mix(warp, weft, 0.5 + 0.5 * sin(p.x * 40.0) * cos(p.y * 40.0));
    // Authentic diamond buta / lotus brocade medallion motif
    vec2 cell = fract(g) - 0.5;
    float dDia = abs(cell.x) + abs(cell.y);
    float buta = smoothstep(0.38, 0.34, dDia) * (1.0 - smoothstep(0.28, 0.24, dDia));
    float cAng = atan(cell.y, cell.x);
    float cRad = length(cell);
    float lotus = smoothstep(0.025, 0.008, abs(cRad - (0.14 + 0.045 * cos(cAng * uSymmetry))));
    float centerGem = smoothstep(0.055, 0.035, cRad);
    float borderLine = smoothstep(0.028, 0.01, abs(abs(uv.y - 0.5) - 0.36));
    float zariMask = clamp(max(max(buta, lotus), max(centerGem, borderLine)), 0.0, 1.0);
    // Anisotropic raking silk highlight tracking cursor
    float silkSpec = pow(max(0.0, 1.0 - length(p - ptr) * 0.95), 2.4);
    vec3 silk = mix(uBg, uPrimary, 0.38 + 0.38 * silkWeave + 0.28 * silkSpec);
    vec3 zari = goldSheen(p, ptr, uAccent, uShimmer) * (0.86 + 0.22 * warp);
    col = mix(silk, zari, zariMask * (0.88 + 0.12 * weft));
  } else if (uMode == 4) {
    // 4: Jantar Mantar — Engraved brass astronomical sundial with live rotating shadow
    float ring1 = smoothstep(0.008, 0.002, abs(r - 0.42));
    float ring2 = smoothstep(0.005, 0.001, abs(r - 0.34));
    float ring3 = smoothstep(0.006, 0.0015, abs(r - 0.20));
    // 360-degree & Nakshatra radial divisions
    float ticks = smoothstep(0.025, 0.006, abs(fract(ang / TAU * 36.0) - 0.5)) * step(0.34, r) * step(r, 0.42);
    float major = smoothstep(0.018, 0.005, abs(fract(ang / TAU * uSymmetry) - 0.5)) * step(0.20, r) * step(r, 0.42);
    // Gnomon solar shadow rotating toward opposite side of pointer sun
    float sunAng = atan(ptr.y, ptr.x) + uTime * 0.12;
    float shadAng = mod(ang - (sunAng + PI) + PI, TAU) - PI;
    float shadow = smoothstep(0.24, 0.0, abs(shadAng)) * step(r, 0.43);
    float gnomonLine = smoothstep(0.008, 0.002, abs(shadAng)) * step(r, 0.42);

    vec3 stone = uBg * (0.9 + 0.22 * fbm(p * 8.0));
    vec3 brass = goldSheen(p, ptr, uPrimary, uShimmer);
    float engrave = clamp(max(max(ring1, ring2), max(ring3, max(ticks * 0.7, major))), 0.0, 1.0);
    col = mix(stone, stone * 0.42, shadow * 0.58);
    col = mix(col, brass, engrave * 0.92);
    col = mix(col, uAccent, gnomonLine * 0.78);
    col += uAccent * exp(-dot(p - ptr * 0.5, p - ptr * 0.5) * 3.0) * 0.16 * uWarmth;
    col += stoneGrain(gl_FragCoord.xy);
  } else if (uMode == 5) {
    // 5: Urli Water Bowl — Floating marigolds, brass vessel & concentric water ripples
    float dPtr = length(p - ptr);
    float ripple = sin(dPtr * 36.0 - uTime * 3.8) * exp(-dPtr * 2.5);
    float caustic = pow(abs(sin((p.x + ripple * 0.04) * 18.0 + uTime) * cos((p.y + ripple * 0.04) * 18.0 - uTime * 0.8)), 2.5);
    float bowlRim = smoothstep(0.45, 0.435, r) * (1.0 - smoothstep(0.405, 0.39, r));
    vec3 water = mix(uBg, uPrimary, 0.32 + caustic * 0.38 + abs(ripple) * 0.25);
    col = mix(uBg * 0.55, water, smoothstep(0.42, 0.40, r));
    col = mix(col, goldSheen(p, ptr, vec3(0.88, 0.68, 0.28), uShimmer), bowlRim);

    // Floating marigold ring & center lotus
    for (int i = 0; i < 8; i++) {
      float fi = float(i);
      float fa = fi * (TAU / 8.0) + uTime * 0.08 + sin(uTime + fi) * 0.04;
      vec2 fc = vec2(cos(fa), sin(fa)) * (0.26 + 0.015 * ripple);
      float fr = length(p - fc);
      float pet = 0.055 + 0.012 * cos(atan(p.y - fc.y, p.x - fc.x) * 10.0 + fi);
      float flower = smoothstep(pet, pet - 0.01, fr);
      vec3 genda = mix(uAccent, vec3(1.0, 0.82, 0.14), smoothstep(0.055, 0.015, fr));
      col = mix(col, genda, flower);
    }
    // Floating center candle reflection
    float cGlow = exp(-r * r * 18.0) * (0.85 + 0.15 * sin(uTime * 6.0));
    col += vec3(1.0, 0.72, 0.28) * cGlow * 0.72;
    col += vec3(1.0, 0.96, 0.82) * exp(-r * r * 420.0);
  } else if (uMode == 6) {
    // 6: Surya Mandala / Sacred Yantra
    float n = max(6.0, floor(uSymmetry + 0.5));
    float a1 = ang + uTime * 0.08;
    float a2 = ang - uTime * 0.06;
    float outerRing = smoothstep(0.01, 0.002, abs(r - 0.43));
    float lotus1 = smoothstep(0.012, 0.003, abs(r - (0.31 + 0.095 * abs(cos(a1 * n * 0.5)))));
    float lotus2 = smoothstep(0.01, 0.003, abs(r - (0.22 + 0.065 * abs(sin(a2 * n * 0.5)))));
    // Interlocking triangular Shakti / Shiva geometry
    float t1 = smoothstep(0.01, 0.002, abs(max(abs(p.x) * 0.866 + p.y * 0.5, -p.y) - 0.14));
    float t2 = smoothstep(0.01, 0.002, abs(max(abs(p.x) * 0.866 - p.y * 0.5, p.y) - 0.14));
    float bindu = smoothstep(0.025, 0.012, r);
    float rays = pow(abs(cos(ang * n * 0.5 + uTime * 0.15)), 16.0) * smoothstep(0.43, 0.18, r) * 0.35;
    vec3 gold = goldSheen(p, ptr, uPrimary, uShimmer);
    float lines = clamp(outerRing + lotus1 + lotus2 + t1 + t2, 0.0, 1.0);
    col = uBg + uAccent * rays * uWarmth;
    col = mix(col, gold, lines);
    col = mix(col, uAccent, bindu);
    col += uAccent * exp(-r * r * 14.0) * 0.25 * uWarmth;
  } else if (uMode == 7) {
    // 7: Kerala Kasavu — Refined ivory handloom cotton with shimmering gold zari border
    float warp = 0.5 + 0.5 * sin(uv.x * uResolution.x * 0.85);
    float weft = 0.5 + 0.5 * sin(uv.y * uResolution.y * 0.85);
    vec3 cotton = mix(uBg, uPrimary, 0.18 + 0.22 * (warp * 0.5 + weft * 0.5));
    // Authentic horizontal kasavu gold tissue bands along lower edge
    float band1 = smoothstep(0.005, 0.0, abs(uv.y - 0.72) - 0.006);
    float band2 = smoothstep(0.005, 0.0, abs(uv.y - 0.79) - 0.042);
    float band3 = smoothstep(0.005, 0.0, abs(uv.y - 0.86) - 0.006);
    // Subtle temple-triangle (kumbha) zari edge
    float triX = abs(fract(uv.x * mix(12.0, 28.0, uDensity)) - 0.5);
    float temple = step(0.66 - (0.5 - triX) * 0.09, uv.y) * step(uv.y, 0.70);
    float zariMask = clamp(max(max(band1, band2), max(band3, temple)), 0.0, 1.0);
    vec3 zari = goldSheen(p, ptr, uAccent, uShimmer) * (0.86 + 0.22 * weft);
    col = mix(cotton, zari, zariMask);
    // Soft raking daylight across draped cloth
    float drape = 0.92 + 0.08 * sin(p.x * 5.0 + p.y * 3.0 + uTime * 0.45);
    col *= drape;
  } else if (uMode == 8) {
    // 8: Meenakari Enamel — Glossy peacock/rani vitreous enamel in gold cloisonné cells
    float n = max(6.0, floor(uSymmetry + 0.5));
    float sector = abs(mod(ang + PI / n, TAU / n) - PI / n);
    float innerPet = 0.14 + 0.09 * cos(sector * n);
    float outerPet = 0.28 + 0.12 * cos(sector * n * 0.5);
    float wire = max(
      smoothstep(0.011, 0.003, abs(r - innerPet)),
      max(smoothstep(0.011, 0.003, abs(r - outerPet)), smoothstep(0.01, 0.003, abs(r - 0.42)))
    );
    float domeGloss = pow(max(0.0, 1.0 - length(p - ptr * 0.65) * 1.4), 3.6);
    vec3 enamel = uBg;
    if (r < innerPet) enamel = vec3(0.84, 0.12, 0.34); // Rani pink center
    else if (r < outerPet) enamel = uPrimary;         // Peacock teal petals
    else if (r < 0.42) enamel = vec3(0.08, 0.24, 0.56); // Deep royal blue
    enamel += vec3(1.0, 0.98, 0.92) * domeGloss * 0.32 * uShimmer;
    col = mix(enamel, goldSheen(p, ptr, uAccent, uShimmer), wire);
    col += uAccent * smoothstep(0.032, 0.014, r);
  } else if (uMode == 9) {
    // 9: Pattachitra Temple Border — Concentric hand-painted mineral frame
    vec2 m = abs(uv - 0.5) * 2.0;
    float edge = max(m.x, m.y);
    float f1 = smoothstep(0.012, 0.002, abs(edge - 0.88));
    float f2 = smoothstep(0.018, 0.004, abs(edge - 0.78));
    // Scalloped lotus border rhythm
    float perim = (abs(uv.x - 0.5) > abs(uv.y - 0.5)) ? uv.y : uv.x;
    float scallop = 0.025 * abs(sin(perim * mix(16.0, 40.0, uDensity) * PI));
    float borderFill = smoothstep(0.01, 0.0, abs(edge - (0.83 - scallop)));
    float centerMed = smoothstep(0.012, 0.003, abs(r - (0.21 + 0.04 * cos(ang * uSymmetry))));
    vec3 parchment = uBg * (0.88 + 0.24 * fbm(p * 12.0));
    col = mix(parchment, uPrimary, max(f1, borderFill));
    col = mix(col, uAccent, max(f2, centerMed));
    col += vec3(1.0, 0.72, 0.34) * exp(-dot(p - ptr, p - ptr) * 2.8) * 0.16 * uWarmth;
    col += stoneGrain(gl_FragCoord.xy);
  } else if (uMode == 10) {
    // 10: Chand Baori Stepwell — Repeating triangular sandstone stair geometry
    float sc = mix(4.0, 9.0, uDensity);
    float depth = max(abs(p.x), abs(p.y) * 1.15);
    float tier = floor(depth * sc + 0.001);
    float stepF = fract(depth * sc);
    float zig = abs(fract((p.x + p.y) * sc * 0.85) - 0.5);
    float light = clamp(0.28 + (0.5 - depth) * 1.55 + dot(normalize(p + vec2(1e-4)), normalize(ptr + vec2(0.2, 0.2))) * 0.32, 0.0, 1.0);
    // Crisscross diagonal steps casting sharp shadow planes
    float shade = step(0.45, stepF) * 0.48 + (zig * 0.45) + (mod(tier, 2.0) * 0.12);
    float waterPool = smoothstep(0.14, 0.12, depth);
    vec3 sand = mix(uBg, uPrimary, clamp(light * shade * 1.4, 0.0, 1.0));
    sand += uAccent * pow(light, 2.5) * 0.18 * uWarmth;
    col = mix(sand, vec3(0.05, 0.16, 0.18) + vec3(0.12, 0.28, 0.26) * (0.5 + 0.5 * sin(uTime * 1.4 + p.x * 30.0)), waterPool);
    col += stoneGrain(gl_FragCoord.xy);
  } else {
    // 11: Sharad Purnima Pichwai — Moonlit midnight lotus pond
    vec2 moonPos = vec2(0.0, -0.18) + ptr * 0.08;
    float moonD = length(p - moonPos);
    float moon = smoothstep(0.115, 0.105, moonD);
    float halo = exp(-moonD * moonD * 7.5);
    float waterLine = smoothstep(0.06, 0.12, p.y);
    // Rippled moonlight shimmer on pond water
    float rip = sin(p.y * 65.0 - uTime * 2.1 + fbm(p * 8.0) * 3.0);
    float moonRefl = exp(-abs(p.x - moonPos.x) * (10.0 - p.y * 8.0)) * (0.55 + 0.45 * rip) * waterLine;
    col = mix(uBg, vec3(0.16, 0.24, 0.44), halo * 0.55);
    col = mix(col, uAccent, moon);
    col += uAccent * moonRefl * 0.42 * uShimmer;

    // Floating lotus blossoms in the pond
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      vec2 lc = vec2((fi - 2.0) * 0.24 + sin(uTime * 0.4 + fi) * 0.02, 0.22 + mod(fi, 2.0) * 0.11);
      vec2 lp = p - lc;
      float ld = length(vec2(lp.x * 0.85, lp.y * 2.1));
      float petal = 0.068 + 0.02 * cos(atan(lp.y * 2.1, lp.x) * 7.0);
      float lotus = smoothstep(petal, petal - 0.01, ld);
      col = mix(col, mix(uPrimary, vec3(1.0, 0.9, 0.94), smoothstep(0.07, 0.015, ld)), lotus);
    }
    // Delicate silver star dust across night sky
    float stars = pow(hash21(floor(p * 95.0)), 22.0) * (1.0 - waterLine);
    col += uAccent * stars * (0.65 + 0.35 * sin(uTime * 2.8 + r * 40.0));
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
