import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* ============================================================
   السمكة الذهبية — هندسة مبنية بالكود، بلا ملفات ثلاثية الأبعاد
   The gold fish — built procedurally in code, no 3D model files.
   Length runs along X (head at +X), height on Y, thickness on Z.
   ============================================================ */

/** Half-height of the body sampled every 0.05 from tail (0) to nose (1). */
const PROFILE = [
  0.022, 0.036, 0.06, 0.092, 0.13, 0.172, 0.215, 0.256, 0.292, 0.324, 0.35,
  0.37, 0.384, 0.39, 0.386, 0.372, 0.344, 0.3, 0.238, 0.15, 0.03,
];

function catmull(t: number): number {
  const n = PROFILE.length - 1;
  const x = THREE.MathUtils.clamp(t, 0, 1) * n;
  const i = Math.min(Math.floor(x), n - 1);
  const f = x - i;
  const p0 = PROFILE[Math.max(i - 1, 0)];
  const p1 = PROFILE[i];
  const p2 = PROFILE[Math.min(i + 1, n)];
  const p3 = PROFILE[Math.min(i + 2, n)];
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * f +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f +
      (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f)
  );
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export const FISH_LENGTH = 2.4;

/** Body: a sphere pushed into a fish silhouette. */
function bodyGeometry(segments: number, rings: number) {
  const g = new THREE.SphereGeometry(1, segments, rings);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const half = FISH_LENGTH / 2;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const u = THREE.MathUtils.clamp(v.y, -1, 1); // -1 tail … +1 nose
    const t = (u + 1) / 2;
    const ring = Math.sqrt(Math.max(1e-6, 1 - u * u));
    const dirY = v.x / ring; // +1 back, -1 belly
    const dirZ = v.z / ring;

    const h = catmull(t);
    // head is rounder, tail peduncle is pinched
    const width =
      h *
      (0.4 + 0.16 * smoothstep(0.6, 0.95, t)) *
      (0.5 + 0.5 * smoothstep(0, 0.2, t));
    // dorsal line sits a little higher than the belly
    const height = h * (dirY > 0 ? 1.07 : 0.96);
    // gentle S in the spine so it never looks machined
    const spine = spineAt(t);

    pos.setXYZ(i, u * half, dirY * height + spine, dirZ * width);
  }

  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g.index ? g.toNonIndexed() : g;
}

/* --- the silhouette of the body, so fins can grow out of it seamlessly --- */
const spineAt = (t: number) => Math.sin(t * Math.PI * 1.1) * 0.045 - 0.02;
const tAt = (x: number) => THREE.MathUtils.clamp(x / (FISH_LENGTH / 2), -1, 1) * 0.5 + 0.5;
const bodyTop = (x: number) => catmull(tAt(x)) * 1.07 + spineAt(tAt(x));
const bodyBottom = (x: number) => -catmull(tAt(x)) * 0.96 + spineAt(tAt(x));

/** Half-thickness of the body in Z at a given x — the surface the fins and the
 *  eye have to sit on. Mirrors the `width` term in `bodyGeometry`. */
function bodyHalfWidth(x: number) {
  const t = tAt(x);
  return (
    catmull(t) *
    (0.4 + 0.16 * smoothstep(0.6, 0.95, t)) *
    (0.5 + 0.5 * smoothstep(0, 0.2, t))
  );
}

/**
 * Where the eye belongs, derived from the body instead of guessed.
 *
 * The previous hardcoded `z = ±0.14` with `radius 0.055` put a third of each
 * sphere outside a head that is only ~0.14 half-thick there, so both eyeballs
 * stood proud of the surface and both were visible at once. This sinks the
 * sphere until only its cap shows.
 */
export const EYE = (() => {
  const x = 0.86;
  const radius = 0.045;
  const t = tAt(x);
  const rel = 0.44; // fraction of the half-height above the mid-line
  const y = spineAt(t) + catmull(t) * 1.07 * rel;
  const z = Math.sqrt(1 - rel * rel) * bodyHalfWidth(x) - radius * 0.62;
  return { x, y, z, radius };
})();

/**
 * A fin that follows the body silhouette: the inner edge sits *inside* the
 * body, so there is never a visible seam or floating plate.
 */
function ribbonShape(
  x0: number,
  x1: number,
  baseAt: (x: number) => number,
  crestAt: (u: number) => number,
  inset: number,
  samples = 34,
) {
  const outer: [number, number][] = [];
  const inner: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const x = x0 + (x1 - x0) * u;
    const b = baseAt(x);
    outer.push([x, b + crestAt(u)]);
    inner.push([x, b - inset]);
  }
  const s = new THREE.Shape();
  s.moveTo(outer[0][0], outer[0][1]);
  for (let i = 1; i < outer.length; i++) s.lineTo(outer[i][0], outer[i][1]);
  for (let i = inner.length - 1; i >= 0; i--) s.lineTo(inner[i][0], inner[i][1]);
  s.closePath();
  return s;
}

type Pt = [number, number];
function shapeFrom(start: Pt, curves: [Pt, Pt][]) {
  const s = new THREE.Shape();
  s.moveTo(start[0], start[1]);
  for (const [c, p] of curves) s.quadraticCurveTo(c[0], c[1], p[0], p[1]);
  s.closePath();
  return s;
}

function finGeometry(
  shape: THREE.Shape,
  depth: number,
  matrix: THREE.Matrix4,
) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.006,
    bevelSegments: 2,
    curveSegments: 18,
  });
  g.translate(0, 0, -depth / 2);
  g.applyMatrix4(matrix);
  g.computeVertexNormals();
  // ExtrudeGeometry is already non-indexed; calling toNonIndexed() anyway is
  // what produced ~5 console warnings per page load.
  return g.index ? g.toNonIndexed() : g;
}

const mat4 = (
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  scale = 1,
) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(scale, scale, scale),
  );

/** Whole fish (body + fins) merged into one geometry so the swim wave is continuous. */
export function buildFishGeometry(quality: "high" | "low" = "high") {
  const seg = quality === "high" ? 96 : 52;
  const rings = quality === "high" ? 56 : 32;
  const half = FISH_LENGTH / 2;

  // caudal (tail) — forked
  const tail = shapeFrom([0, 0], [
    [[-0.16, 0.3], [-0.66, 0.5]],
    [[-0.44, 0.14], [-0.3, 0]],
    [[-0.44, -0.14], [-0.66, -0.5]],
    [[-0.16, -0.3], [0, 0]],
  ]);

  // dorsal — a long low sail that grows out of the back curve
  const dorsal = ribbonShape(
    -0.74,
    0.54,
    bodyTop,
    (u) => 0.26 * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.45)), 1.12),
    // deeper inset: at 0.07 the fin root ended on the silhouette and left a
    // bright seam along the back
    0.12,
  );

  // anal fin — small, following the belly line behind the middle
  const anal = ribbonShape(
    -0.86,
    -0.14,
    bodyBottom,
    (u) => -0.16 * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.25)), 1.1),
    -0.06,
  );

  // pectoral — a swept leaf just behind the gills
  const pectoral = shapeFrom([0, 0], [
    [[-0.13, 0.06], [-0.33, -0.03]],
    [[-0.21, -0.16], [-0.03, -0.08]],
    [[0.0, -0.04], [0, 0]],
  ]);

  // seated on the flank rather than lying flat against it, and pitched out so
  // the blade catches light edge-on instead of blowing out to a white crescent
  const pectoralX = 0.58;
  const pectoralZ = bodyHalfWidth(pectoralX) * 0.88;

  const parts: THREE.BufferGeometry[] = [
    bodyGeometry(seg, rings),
    finGeometry(tail, 0.022, mat4([-half + 0.04, 0.0, 0])),
    finGeometry(dorsal, 0.02, mat4([0, 0, 0])),
    finGeometry(anal, 0.016, mat4([0, 0, 0])),
    finGeometry(pectoral, 0.012, mat4([pectoralX, -0.09, pectoralZ], [0.72, 0.26, -0.42], 0.76)),
    finGeometry(pectoral, 0.012, mat4([pectoralX, -0.09, -pectoralZ], [-0.72, -0.26, -0.42], 0.76)),
  ];

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? parts[0];
}

/* ------------------------------------------------------------
   Materials
   ------------------------------------------------------------ */

/**
 * Brushed brass. `far` is the ghost fish in the background — dimmer, rougher,
 * semi-transparent, so the hero fish reads as the one in focus.
 */
export function goldMaterial(variant: "hero" | "far" = "hero") {
  const hero = variant === "hero";
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hero ? "#bb9147" : "#5a482b"),
    metalness: 1,
    roughness: hero ? 0.23 : 0.44,
    anisotropy: hero ? 0.42 : 0.18,
    anisotropyRotation: Math.PI / 2,
    clearcoat: hero ? 0.6 : 0.18,
    clearcoatRoughness: 0.26,
    iridescence: hero ? 0.3 : 0.12,
    iridescenceIOR: 1.5,
    iridescenceThicknessRange: [140, 560],
    sheen: hero ? 0.55 : 0.2,
    sheenColor: new THREE.Color("#7ba8b6"),
    sheenRoughness: 0.55,
    envMapIntensity: hero ? 1.75 : 0.6,
    transparent: !hero,
    opacity: hero ? 1 : 0.26,
    depthWrite: hero,
  });
}

/**
 * Injects a travelling sine wave into any material's vertex stage so the fish
 * genuinely swims: amplitude grows toward the tail, phase runs head → tail.
 */
export function applySwim(
  material: THREE.Material,
  uniforms: { uTime: { value: number }; uAmp: { value: number } },
) {
  const halfLen = (FISH_LENGTH / 2).toFixed(3);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uAmp = uniforms.uAmp;
    shader.vertexShader =
      `uniform float uTime;
       uniform float uAmp;
       float mabWave(float x, out float slope){
         float tt  = clamp((x + ${halfLen}) / ${FISH_LENGTH.toFixed(3)}, 0.0, 1.0);
         float amp = pow(1.0 - tt, 1.75) * uAmp;
         float ph  = uTime * 2.15 - tt * 3.9;
         slope = cos(ph) * amp * (3.9 / ${FISH_LENGTH.toFixed(3)});
         return sin(ph) * amp;
       }
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      "#include <beginnormal_vertex>",
      `#include <beginnormal_vertex>
       float mabSlopeN;
       mabWave(position.x, mabSlopeN);
       objectNormal = normalize(vec3(
         objectNormal.x + mabSlopeN * objectNormal.z,
         objectNormal.y,
         objectNormal.z - mabSlopeN * objectNormal.x
       ));`,
    );

    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       float mabSlopeP;
       transformed.z += mabWave(position.x, mabSlopeP);
       transformed.y += sin(uTime * 1.05 + position.x * 0.7) * 0.014;`,
    );
  };
  material.customProgramCacheKey = () => "mab-swim-v1";
  material.needsUpdate = true;
}

/* ------------------------------------------------------------
   Procedural environment — no HDRI download.
   A warm lantern-lit room for the metal to reflect.
   ------------------------------------------------------------ */
export function makeEnvironment() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#05080a");
  grad.addColorStop(0.3, "#123039");
  grad.addColorStop(0.42, "#8a5f24");
  grad.addColorStop(0.48, "#fdf0cf");
  grad.addColorStop(0.55, "#8a5c22");
  grad.addColorStop(0.78, "#0d1a1f");
  grad.addColorStop(1.0, "#05070a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // lantern pools of light
  const lanterns: [number, number, number, number][] = [
    [140, 250, 150, 0.62],
    [420, 190, 110, 0.45],
    [690, 280, 130, 0.5],
    [910, 210, 90, 0.38],
  ];
  ctx.globalCompositeOperation = "lighter";
  for (const [x, y, r, a] of lanterns) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(255, 214, 148, ${a})`);
    rg.addColorStop(1, "rgba(255, 214, 148, 0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // a cool window on one side for contrast in the highlights
  const win = ctx.createRadialGradient(512, 90, 0, 512, 90, 220);
  win.addColorStop(0, "rgba(150, 190, 255, 0.3)");
  win.addColorStop(1, "rgba(150, 190, 255, 0)");
  ctx.fillStyle = win;
  ctx.fillRect(300, 0, 430, 260);
  ctx.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft round sprite for the floating gold dust. */
export function makeDustTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const rg = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, "rgba(255,236,196,1)");
  rg.addColorStop(0.35, "rgba(226,190,124,0.55)");
  rg.addColorStop(1, "rgba(226,190,124,0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
