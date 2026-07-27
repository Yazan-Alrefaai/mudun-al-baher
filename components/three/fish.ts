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
    // Dorsal line sits a little higher than the belly — blended, not switched.
    // As a step at dirY > 0 the radius jumped from 1.07h to 0.96h across one
    // ring of vertices, which put a crease down the whole lateral line: the
    // two halves faced different directions and caught completely different
    // reflections, so the fish read as gold below and black above.
    const height = h * (0.96 + 0.11 * smoothstep(-0.45, 0.45, dirY));
    // gentle S in the spine so it never looks machined
    const spine = spineAt(t);

    pos.setXYZ(i, u * half, dirY * height + spine, dirZ * width);
  }

  pos.needsUpdate = true;

  /* The remap above sends sphere (x, y, z) to fish (y, x, z) — swapping two
     axes is a reflection, so every triangle comes out wound the wrong way and
     computeVertexNormals() then points every normal into the body. The fish
     was lit inside out: the key light fell on the belly, and the flank facing
     the camera went black along a hard line. Flip the winding back first. */
  const index = g.index;
  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      const b = index.getX(i + 1);
      index.setX(i + 1, index.getX(i + 2));
      index.setX(i + 2, b);
    }
    index.needsUpdate = true;
  }

  const flat = index ? g.toNonIndexed() : g;
  flat.computeVertexNormals();
  if (flat !== g) g.dispose();
  return flat;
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
 * The head is only ~0.31 thick at the eye line while the two sockets sit 0.22
 * apart, so any sphere that protrudes far enough to be seen on the near flank
 * also breaks the far silhouette — which is why the hero read as two eyes side
 * by side on one cheek. The scene now renders the near eye only (the hero fish
 * never turns past profile), and the cap protrudes just 0.3 of a radius, enough
 * to catch a highlight without ballooning out of the head.
 *
 * `socket` is the brass ring the eyeball sits in: a fish eye has a raised
 * orbital rim, and without it a dark sphere on a metal head reads as a sticker.
 */
export const EYE = (() => {
  const x = 0.86;
  const radius = 0.045;
  const t = tAt(x);
  const rel = 0.44; // fraction of the half-height above the mid-line
  const y = spineAt(t) + catmull(t) * 1.07 * rel;
  const surface = Math.sqrt(1 - rel * rel) * bodyHalfWidth(x);
  const z = surface - radius * 0.7;
  return { x, y, z, radius, surface, socket: radius * 1.32 };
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

  // dorsal — a long low sail that grows out of the back curve. Kept off the
  // head: running it to 0.54 crowded the skull and read as a cockscomb.
  const dorsal = ribbonShape(
    -0.78,
    0.38,
    bodyTop,
    (u) => 0.21 * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.35)), 1.2),
    // deeper inset: at 0.07 the fin root ended on the silhouette and left a
    // bright seam along the back
    0.15,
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

  // Standing off the flank, not lying on it. Flat against a bright body the
  // blade had no silhouette of its own and read as an oval decal stuck to the
  // cheek; pitched out and set further back it catches light along one edge.
  const pectoralX = 0.44;
  const pectoralZ = bodyHalfWidth(pectoralX) * 0.94;

  const parts: THREE.BufferGeometry[] = [
    bodyGeometry(seg, rings),
    finGeometry(tail, 0.022, mat4([-half + 0.04, 0.0, 0])),
    finGeometry(dorsal, 0.02, mat4([0, 0, 0])),
    finGeometry(anal, 0.016, mat4([0, 0, 0])),
    finGeometry(pectoral, 0.01, mat4([pectoralX, -0.13, pectoralZ], [1.02, 0.44, -0.72], 0.6)),
    finGeometry(pectoral, 0.01, mat4([pectoralX, -0.13, -pectoralZ], [-1.02, -0.44, -0.72], 0.6)),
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
    color: new THREE.Color(hero ? "#c69a4c" : "#5a482b"),
    metalness: 1,
    // A mirror finish (0.16) sampled this high-contrast room in hard blotches —
    // a blown highlight beside a black patch. Rougher averages the reflection
    // into streaks, which is what actually reads as brushed metal.
    roughness: hero ? 0.32 : 0.5,
    // Along the body, not across it — brushed metal on a fish runs head to tail.
    anisotropy: hero ? 0.55 : 0.18,
    anisotropyRotation: 0,
    // Wet, not lacquered: a thin clear layer over the brass, low roughness so it
    // adds a second sharper highlight rather than fogging the first.
    clearcoat: hero ? 0.85 : 0.18,
    clearcoatRoughness: hero ? 0.08 : 0.26,
    // Pulled back hard. At 0.3 the flank went petrol-blue in the mid-tones and
    // the fish stopped reading as brass at all.
    iridescence: hero ? 0.14 : 0.06,
    iridescenceIOR: 1.38,
    iridescenceThicknessRange: [180, 420],
    envMapIntensity: hero ? 1.45 : 0.6,
    transparent: !hero,
    opacity: hero ? 1 : 0.2,
    depthWrite: hero,
  });
}

/**
 * Injects a travelling sine wave into any material's vertex stage so the fish
 * genuinely swims: amplitude grows toward the tail, phase runs head → tail.
 */
export function applySwim(
  material: THREE.Material,
  uniforms: {
    uTime: { value: number };
    uAmp: { value: number };
    /** Strength of the water-light bands. 0 disables the whole fragment pass. */
    uCaustic?: { value: number };
  },
) {
  const halfLen = (FISH_LENGTH / 2).toFixed(3);
  const caustic = uniforms.uCaustic;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uAmp = uniforms.uAmp;
    if (caustic) shader.uniforms.uCaustic = caustic;
    shader.vertexShader =
      `uniform float uTime;
       uniform float uAmp;
       varying vec3 vMabWorld;
       varying vec3 vMabNormal;
       varying vec3 vMabPos;
       varying vec3 vMabTangent;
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
       transformed.y += sin(uTime * 1.05 + position.x * 0.7) * 0.014;
       vMabWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
       vMabNormal = objectNormal;
       vMabPos = position;
       // Head-to-tail axis in view space. The scale rows run along it, and the
       // fragment stage orthogonalises it against the shaded normal to get a
       // tangent frame without a uv-derived one.
       vMabTangent = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));`,
    );

    /* Scale relief. The body is a smooth remapped sphere, and a perfectly
       smooth metal surface reads as plastic at any size — the eye expects the
       highlight to break up. This is an analytic cell pattern in body-space
       cylindrical coordinates, perturbing the normal only: no map, no uv, no
       extra texture fetch, and it costs a handful of instructions. */
    shader.fragmentShader =
      `varying vec3 vMabPos;
       varying vec3 vMabTangent;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      `#include <normal_fragment_begin>
       {
         // rows around the girth, columns along the length
         float mabAng = atan(vMabPos.z, vMabPos.y);
         vec2 mabCell = vec2(vMabPos.x * 15.0, mabAng * 3.2);
         // stagger alternate rows so the scales interlock instead of gridding
         mabCell.x += mod(floor(mabCell.y), 2.0) * 0.5;
         vec2 mabF = fract(mabCell) - 0.5;
         float mabLen = length(mabF * vec2(1.0, 1.45));
         /* A smooth dome per scale. The first version used the normalised
            offset from the cell centre, which is discontinuous at that centre
            and full strength right up to the rim: on a metal surface, where the
            normal is the whole appearance, that scattered the reflection so
            badly the fish went black. sin() is zero at both the centre and the
            edge, so neighbouring scales meet flush. */
         float mabDome = sin(clamp(mabLen * 3.4, 0.0, 3.14159));
         vec2 mabGrad = mabF * mabDome * 0.024;
         // taper out at the nose and the tail joint, where scales get tiny
         mabGrad *= smoothstep(1.18, 0.92, abs(vMabPos.x));
         vec3 mabAxis = vMabTangent - normal * dot(normal, vMabTangent);
         float mabAxisLen = length(mabAxis);
         // near the nose and the tail tip the axis is parallel to the normal and
         // the frame is degenerate; leave those fragments alone
         if (mabAxisLen > 0.05) {
           vec3 mabT = mabAxis / mabAxisLen;
           vec3 mabB = cross(normal, mabT);
           normal = normalize(normal + mabT * mabGrad.x + mabB * mabGrad.y);
         }
       }`,
    );

    if (!caustic) return;

    /* Water light. Bands of focused light the way they fall through a moving
       surface — the detail that makes a metal object read as underwater rather
       than as a studio render. Three iterations is the cheapest count that
       still breaks up into cells instead of stripes, and it is masked to
       upward-facing surfaces so it never lights the belly. */
    shader.fragmentShader =
      `uniform float uTime;
       uniform float uCaustic;
       varying vec3 vMabWorld;
       varying vec3 vMabNormal;
       float mabCaustic(vec2 p, float t){
         vec2 i = p;
         float c = 1.0;
         const float inten = 0.0055;
         for (int n = 0; n < 3; n++) {
           float tt = t * (1.0 - (3.2 / float(n + 1)));
           i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
           c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
         }
         c /= 3.0;
         c = 1.17 - pow(c, 1.4);
         return pow(abs(c), 8.0);
       }
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       float mabUp = max(0.0, normalize(vMabNormal).y);
       float mabBands = mabCaustic(vMabWorld.xz * 1.9 + vec2(0.0, vMabWorld.y * 0.6), uTime * 0.42);
       totalEmissiveRadiance += vec3(0.62, 0.78, 0.86) * mabBands * mabUp * uCaustic;`,
    );
  };
  material.customProgramCacheKey = () => (caustic ? "mab-swim-scales-caustic-v2" : "mab-swim-scales-v2");
  material.needsUpdate = true;
}

/* ------------------------------------------------------------
   Procedural environment — no HDRI download.
   ------------------------------------------------------------ */

/** A soft-edged vertical strip light, the equirect equivalent of a softbox. */
function strip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colour: string,
  alpha: number,
) {
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, `rgba(${colour}, 0)`);
  g.addColorStop(0.5, `rgba(${colour}, ${alpha})`);
  g.addColorStop(1, `rgba(${colour}, 0)`);
  const fade = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(0.5, "rgba(0,0,0,1)");
  fade.addColorStop(1, "rgba(0,0,0,0)");

  // paint the strip into an offscreen pass so both gradients multiply
  const off = document.createElement("canvas");
  off.width = ctx.canvas.width;
  off.height = ctx.canvas.height;
  const o = off.getContext("2d");
  if (!o) return;
  o.fillStyle = g;
  o.fillRect(x - w / 2, y - h / 2, w, h);
  o.globalCompositeOperation = "destination-in";
  o.fillStyle = fade;
  o.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.drawImage(off, 0, 0);
}

/**
 * A lantern-lit room for the metal to reflect.
 *
 * At `metalness: 1` there is no diffuse term, so almost everything the fish
 * looks like comes from this image rather than from the lights in the scene.
 * That is why it is built like a photographic set: two soft strip lights either
 * side of the camera to draw long specular streaks down the flank, a warm
 * lantern band low and behind for the brass, and one cold window high on the
 * opposite side so the top edge separates from the black page.
 */
export function makeEnvironment() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  // The ceiling carries the back of the fish, and it has to be warm. Brass
  // multiplies whatever it reflects by its own colour, so a teal ceiling —
  // which looked right in the environment image — came back off the dorsal
  // surface as black. The cold accent survives only as a narrow rim strip.
  grad.addColorStop(0.0, "#2e2418");
  grad.addColorStop(0.26, "#4a3a24");
  grad.addColorStop(0.44, "#3a2a17");
  grad.addColorStop(0.52, "#6b4a1e");
  grad.addColorStop(0.62, "#2a1d10");
  // The floor is not black. A metal surface has no diffuse term to fall back
  // on, so a dark lower hemisphere turned the whole belly into a silhouette
  // with a hard line across the flank — this is the bounce that fills it.
  grad.addColorStop(0.82, "#3b2d1c");
  grad.addColorStop(1.0, "#4e3a23");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.globalCompositeOperation = "lighter";

  // broad warm bounce off the floor, directly under the subject
  const floor = ctx.createRadialGradient(300, 470, 0, 300, 470, 520);
  floor.addColorStop(0, "rgba(224, 170, 104, 0.62)");
  floor.addColorStop(1, "rgba(224, 170, 104, 0)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, 290, 1024, 222);

  // key and kicker: the two streaks that give the flank its shape
  strip(ctx, 250, 210, 180, 320, "255, 226, 178", 0.6);
  strip(ctx, 760, 250, 120, 260, "255, 205, 140", 0.42);
  // cold window opposite, for the rim along the back
  strip(ctx, 520, 120, 240, 240, "150, 196, 255", 0.3);

  // lantern pools sitting low, where a room's lanterns actually hang
  const lanterns: [number, number, number, number][] = [
    [120, 300, 130, 0.5],
    [430, 330, 100, 0.34],
    [700, 300, 120, 0.4],
    [930, 320, 90, 0.3],
  ];
  for (const [x, y, r, a] of lanterns) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(255, 206, 138, ${a})`);
    rg.addColorStop(1, "rgba(255, 206, 138, 0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * A single shaft of light: bright along the spine, gone at both edges, fading
 * out at the far end. Drawn additively on a quad, which is a fraction of the
 * cost of any volumetric method and, against a near-black page, reads the same.
 */
export function makeShaftTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return null;

  const across = ctx.createLinearGradient(0, 0, 128, 0);
  across.addColorStop(0, "rgba(255, 226, 176, 0)");
  across.addColorStop(0.5, "rgba(255, 235, 200, 1)");
  across.addColorStop(1, "rgba(255, 226, 176, 0)");
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, 128, 512);

  const along = ctx.createLinearGradient(0, 0, 0, 512);
  along.addColorStop(0, "rgba(0,0,0,0.95)");
  along.addColorStop(0.45, "rgba(0,0,0,0.45)");
  along.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = along;
  ctx.fillRect(0, 0, 128, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * The glow that sits behind the fish.
 *
 * This is bloom by another route. A real bloom pass was tried and removed: on a
 * transparent canvas with additive light shafts the threshold pass reads raw RGB
 * behind a low alpha, so the beams — and then the whole hero — smeared to white,
 * and postprocessing v3 has no selective bloom to exclude them with. Against a
 * near-black page an additive sprite is visually the same thing for none of the
 * cost: no HDR target, no mip chain, no second full-screen pass.
 */
export function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const rg = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, "rgba(255, 226, 170, 0.85)");
  rg.addColorStop(0.24, "rgba(233, 186, 118, 0.4)");
  rg.addColorStop(0.55, "rgba(196, 146, 82, 0.13)");
  rg.addColorStop(1, "rgba(160, 118, 64, 0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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
