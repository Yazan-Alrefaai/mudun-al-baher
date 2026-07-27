"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { useLang } from "@/lib/i18n";
import { useStageReady } from "@/lib/stage";
import {
  EYE,
  applySwim,
  buildFishGeometry,
  goldMaterial,
  makeDustTexture,
  makeEnvironment,
  makeGlowTexture,
  makeShaftTexture,
} from "./fish";

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/* ---------- scroll progress across the first screen ---------- */
function useScrollProgress() {
  const ref = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      const h = window.innerHeight || 1;
      ref.current = Math.min(window.scrollY / h, 1.4);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return ref;
}

/* ---------- procedural lantern-lit environment for the metal ---------- */
function Environment() {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const tex = makeEnvironment();
    if (!tex) return;
    scene.environment = tex;
    return () => {
      scene.environment = null;
      tex.dispose();
    };
  }, [scene]);
  return null;
}

/* ---------- camera parallax and dolly ---------- */
function CameraRig({ enabled }: { enabled: boolean }) {
  const camera = useThree((s) => s.camera);
  const smooth = useRef({ x: 0, y: 0 });
  const scroll = useScrollProgress();
  const dolly = useRef(0);
  const base = useMemo(() => camera.position.z, [camera]);

  useFrame((state, delta) => {
    if (!enabled) return;
    const d = Math.min(delta, 0.05);
    smooth.current.x += (state.pointer.x - smooth.current.x) * Math.min(1, d * 1.8);
    smooth.current.y += (state.pointer.y - smooth.current.y) * Math.min(1, d * 1.8);

    // The camera pulls back and rises as the hero scrolls away, so the fish
    // swims past rather than merely sliding up the page. Damped rather than
    // driven straight off scrollY: lenis emits fast, and a hard follow makes
    // the parallax feel attached to the wheel instead of to the room.
    dolly.current += (scroll.current - dolly.current) * Math.min(1, d * 3.2);
    const p = dolly.current;

    camera.position.x = smooth.current.x * 0.5 - p * 0.35;
    camera.position.y = smooth.current.y * 0.3 + p * 0.42;
    camera.position.z = base + p * 1.15;
    camera.lookAt(0, p * 0.24, 0);
  });
  return null;
}

/* ---------- soft-box key, the way metal is actually photographed ---------- */
function AreaKey() {
  const key = useRef<THREE.RectAreaLight>(null);
  const kicker = useRef<THREE.RectAreaLight>(null);

  // The rect-area BRDF ships as a pair of lookup textures that have to be
  // uploaded before the first light is used, or the term evaluates to black.
  useEffect(() => RectAreaLightUniformsLib.init(), []);

  useEffect(() => {
    key.current?.lookAt(0, 0, 0);
    kicker.current?.lookAt(0, 0, 0);
  }, []);

  /* A point light on a mirror finish is a round dot; a rectangle is a streak,
     which is why every studio shot of metal uses a soft box. These two draw the
     long highlight down the flank and the cold edge along the back — the
     environment map alone gave the shape but nothing crisp enough to read as a
     specular. */
  return (
    <>
      <rectAreaLight
        ref={key}
        position={[2.6, 2.2, 3.4]}
        width={5.5}
        height={1.6}
        intensity={0.9}
        color="#ffdfb2"
      />
      <rectAreaLight
        ref={kicker}
        position={[-3.2, 0.9, -2.6]}
        width={4.2}
        height={0.9}
        intensity={0.5}
        color="#9fd2e4"
      />
    </>
  );
}

/* ---------- the hero fish ---------- */
function Fish({
  quality,
  geometry,
  ready,
  compact,
  short,
  side,
}: {
  quality: "high" | "low";
  geometry: THREE.BufferGeometry;
  ready: boolean;
  /** phone-sized: stack the fish above the copy instead of beside it */
  compact: boolean;
  /** a squat window — a laptop with devtools open, or a phone in landscape */
  short: boolean;
  /** +1 puts the fish on the right of the copy, -1 on the left */
  side: 1 | -1;
}) {
  const group = useRef<THREE.Group>(null);
  const scroll = useScrollProgress();
  const pointer = useRef({ x: 0, y: 0 });
  const intro = useRef(0);
  const viewport = useThree((s) => s.viewport);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmp: { value: 0.3 },
      // the caustic pass is three iterations of noise per fragment, so the
      // low tier does without it entirely
      uCaustic: { value: quality === "high" ? 0.55 : 0 },
    }),
    [quality],
  );
  const material = useMemo(() => {
    const m = goldMaterial("hero");
    applySwim(m, quality === "high" ? uniforms : { uTime: uniforms.uTime, uAmp: uniforms.uAmp });
    return m;
  }, [uniforms, quality]);

  const eyeGeo = useMemo(() => new THREE.SphereGeometry(EYE.radius, 24, 18), []);
  const eyeMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#0a0a09"),
        metalness: 0.15,
        roughness: 0.05,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        envMapIntensity: 2.2,
      }),
    [],
  );

  // The orbital rim. A dark sphere set straight into a metal head reads as a
  // sticker; the ring gives the eye an edge to catch light on.
  const socketGeo = useMemo(
    () => new THREE.TorusGeometry(EYE.socket, EYE.radius * 0.3, 10, 28),
    [],
  );
  const socketMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#8a6a34"),
        metalness: 1,
        roughness: 0.34,
        envMapIntensity: 1.5,
      }),
    [],
  );

  const glowMap = useMemo(() => (quality === "high" ? makeGlowTexture() : null), [quality]);
  useEffect(() => () => glowMap?.dispose(), [glowMap]);

  useEffect(
    () => () => {
      material.dispose();
      eyeGeo.dispose();
      eyeMat.dispose();
      socketGeo.dispose();
      socketMat.dispose();
    },
    [material, eyeGeo, eyeMat, socketGeo, socketMat],
  );

  // Smaller than it was, and parked clear of the headline. At full size it
  // covered ~70% of the hero and the copy sat unreadably on its flank.
  // With fins and tail the silhouette runs ~3 world units, not FISH_LENGTH, so
  // the phone floor has to be well under 0.4 or the tips clip against the edges.
  // Stacked above the copy, the fish is competing with it for height rather
  // than width, so a squat window has to shrink it and lift it — otherwise the
  // tail lands across the open/closed chip and the first line of the headline.
  const scale = THREE.MathUtils.clamp(
    viewport.width / (compact ? 6.4 : 9.2),
    compact ? 0.26 : 0.34,
    0.62,
  ) * (compact && short ? 0.68 : 1);
  const anchorX = compact ? 0 : side * viewport.width * 0.16;
  const anchorY = compact ? viewport.height * (short ? 0.36 : 0.28) : 0.1;

  // The silhouette is not centred on the group origin: the tail sweeps to
  // x = -1.86 while the nose stops at +1.2, so the visual centre sits 0.33
  // behind it. Without this the fish always hangs off the outer edge.
  const centerOffset = 0.33 * scale;

  useFrame((state, delta) => {
    const d = Math.min(delta, 0.05);
    uniforms.uTime.value += d;

    const g = group.current;
    if (!g) return;

    // entrance: glides in from off-screen, tail beating harder, then settles
    if (ready && intro.current < 1) intro.current = Math.min(1, intro.current + d / 2.7);
    const e = easeOutExpo(intro.current);
    uniforms.uAmp.value = 0.3 + (1 - e) * 0.26;

    pointer.current.x += (state.pointer.x - pointer.current.x) * Math.min(1, d * 2.4);
    pointer.current.y += (state.pointer.y - pointer.current.y) * Math.min(1, d * 2.4);

    const t = state.clock.elapsedTime;
    const p = scroll.current;
    const { x: px, y: py } = pointer.current;

    // closer to side-on than it was: at -0.56 the head turned far enough toward
    // the camera that both eyes were in shot at once
    g.rotation.y = -0.32 + Math.sin(t * 0.2) * 0.19 + px * 0.22 - p * 0.85 - (1 - e) * 0.5;
    g.rotation.z = Math.sin(t * 0.31) * 0.05 - py * 0.09 + (1 - e) * 0.16;
    g.rotation.x = 0.05 + py * 0.06;
    // always enters from the left, because the fish is modelled swimming right
    g.position.x = anchorX + centerOffset + Math.sin(t * 0.15) * 0.1 + px * 0.1 - (1 - e) * 5.6;
    g.position.y = anchorY + Math.sin(t * 0.46) * 0.07 + p * 0.62 - (1 - e) * 0.5;
    g.position.z = -p * 1.5;

    const s = scale * (0.94 + 0.06 * e);
    g.scale.setScalar(s);
  });

  return (
    <group ref={group} scale={scale}>
      {/* Bloom, without a bloom pass. A sprite ignores the group's rotation, so
          it stays square to the camera as the fish turns, and against a page
          this dark an additive halo is what the composer was being asked to
          produce anyway — for one draw call instead of a second full-screen
          pass over an HDR target. */}
      {quality === "high" && glowMap && (
        <sprite scale={[3.6, 2.0, 1]} position={[-0.16, 0.02, -0.3]}>
          <spriteMaterial
            map={glowMap}
            transparent
            opacity={0.34}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      )}
      <mesh geometry={geometry} material={material} />
      {/* Near eye only. The hero fish never turns past profile, so the far one
          was never legitimately in shot — it was the far cap breaking through a
          head barely thicker than the gap between the two sockets. */}
      <mesh geometry={eyeGeo} material={eyeMat} position={[EYE.x, EYE.y, EYE.z]} />
      <mesh
        geometry={socketGeo}
        material={socketMat}
        position={[EYE.x, EYE.y, EYE.surface - EYE.radius * 0.15]}
      />
      {quality === "high" && (
        <pointLight
          position={[1.4, 0.5, 1.2]}
          intensity={2.4}
          distance={4}
          decay={2}
          color="#ffd79c"
        />
      )}
    </group>
  );
}

/* ---------- a second fish far behind, out of focus: depth ---------- */
function GhostFish({ geometry, ready }: { geometry: THREE.BufferGeometry; ready: boolean }) {
  const group = useRef<THREE.Group>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uAmp: { value: 0.34 } }), []);
  const material = useMemo(() => {
    const m = goldMaterial("far");
    applySwim(m, uniforms);
    return m;
  }, [uniforms]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, delta) => {
    const d = Math.min(delta, 0.05);
    uniforms.uTime.value += d * 0.82;
    const g = group.current;
    if (!g || !ready) return;
    const t = state.clock.elapsedTime;
    // drifts slowly across the back of the scene — pushed further back than it
    // was, where it read as a second fish rather than as depth
    g.position.set(2.6 - ((t * 0.16) % 7), -1.15 + Math.sin(t * 0.3) * 0.12, -4.8);
    g.rotation.y = Math.PI + 0.35 + Math.sin(t * 0.18) * 0.12;
    g.rotation.z = Math.sin(t * 0.24) * 0.06;
  });

  return (
    <group ref={group} scale={0.44} position={[3, -1.15, -4.8]}>
      <mesh geometry={geometry} material={material} />
    </group>
  );
}

/* ---------- shafts of lantern light through the water ---------- */
function Shafts() {
  const group = useRef<THREE.Group>(null);
  const map = useMemo(() => makeShaftTexture(), []);

  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: map ?? undefined,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        // Tone-mapped like everything else. Left unmapped these additive quads
        // stayed at full intensity through the composer, and the depth blur then
        // smeared them into one white sheet across the whole hero.
        toneMapped: true,
      }),
    [map],
  );
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      map?.dispose();
    },
    [geometry, material, map],
  );

  // width, height, x, z, tilt, drift speed
  const shafts: [number, number, number, number, number, number][] = useMemo(
    () => [
      [1.5, 7.0, -1.9, -3.4, 0.22, 0.05],
      [0.9, 6.2, -0.4, -2.8, 0.15, 0.08],
      [2.1, 7.4, 1.6, -4.0, 0.3, 0.036],
      [0.7, 5.6, 2.7, -2.4, 0.19, 0.065],
    ],
    [],
  );

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.children.forEach((child, i) => {
      const [, , , , tilt, speed] = shafts[i];
      child.rotation.z = tilt + Math.sin(t * speed * 2.4 + i) * 0.03;
      // each shaft breathes on its own cycle, so the set never pulses together
      (child as THREE.Mesh).scale.x = 1 + Math.sin(t * speed * 3.1 + i * 1.7) * 0.12;
    });
  });

  return (
    <group ref={group} position={[0, 1.4, 0]}>
      {shafts.map(([w, h, x, z, tilt], i) => (
        <mesh
          key={i}
          geometry={geometry}
          material={material}
          position={[x, 0, z]}
          rotation={[0, 0, tilt]}
          scale={[w, h, 1]}
        />
      ))}
    </group>
  );
}

/* ---------- floating gold dust ---------- */
function Dust({ count = 220 }: { count?: number }) {
  const points = useRef<THREE.Points>(null);
  const map = useMemo(() => makeDustTexture(), []);

  /* Where each mote would be with nothing disturbing it. The rendered position
     is this plus a displacement that decays back to zero, which is what makes
     the cloud part around the cursor and then close again — pushing the render
     buffer directly just drove the dust permanently out of the frame. */
  const home = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 9.5;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 5.8;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 5.4 - 0.4;
    }
    return arr;
  }, [count]);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(home.slice(), 3));
    return g;
  }, [home]);

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.046,
        map: map ?? undefined,
        color: new THREE.Color("#eed6a4"),
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    [map],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      map?.dispose();
    },
    [geometry, material, map],
  );

  const push = useMemo(() => new Float32Array(count * 2), [count]);
  const cursor = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const p = points.current;
    if (!p) return;
    const d = Math.min(delta, 0.05);
    p.rotation.y += d * 0.016;

    /* The pointer is normalised device coordinates; the dust occupies a slab
       around z = -0.4, so cast the pointer ray and intersect that plane. Using
       the pointer as if it were world x/y put the repulsion in the wrong place
       at every viewport but one. */
    cursor.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera);
    dir.copy(cursor).sub(state.camera.position).normalize();
    const hit = Math.abs(dir.z) < 1e-4 ? 0 : (-0.4 - state.camera.position.z) / dir.z;
    cursor.copy(state.camera.position).addScaledVector(dir, hit);

    // the cloud rotates, so the cursor has to come into its frame to be compared
    const cos = Math.cos(-p.rotation.y);
    const sin = Math.sin(-p.rotation.y);
    const cx = cursor.x * cos - cursor.z * sin;

    const attr = p.geometry.attributes.position as THREE.BufferAttribute;
    const radius = 1.2;
    const relax = Math.min(1, d * 1.7);

    for (let i = 0; i < attr.count; i++) {
      // drift: the home position rises and wraps, the displacement rides on top
      let hy = home[i * 3 + 1] + d * 0.048;
      if (hy > 2.95) hy = -2.95;
      home[i * 3 + 1] = hy;

      const hx = home[i * 3];
      const dx = hx + push[i * 2] - cx;
      const dy = hy + push[i * 2 + 1] - cursor.y;
      const len = Math.hypot(dx, dy);
      if (len < radius && len > 1e-4) {
        // squared falloff, so the cloud parts around the cursor instead of
        // snapping outward the instant it crosses the boundary
        const f = (1 - len / radius) ** 2 * d * 4.2;
        push[i * 2] += (dx / len) * f;
        push[i * 2 + 1] += (dy / len) * f;
      }
      push[i * 2] -= push[i * 2] * relax;
      push[i * 2 + 1] -= push[i * 2 + 1] * relax;

      attr.setXY(i, hx + push[i * 2], hy + push[i * 2 + 1]);
    }
    attr.needsUpdate = true;
  });

  return <points ref={points} geometry={geometry} material={material} />;
}

/* ---------- scene ---------- */
export default function FishScene() {
  const host = useRef<HTMLDivElement>(null);
  const ready = useStageReady();
  const { lang } = useLang();
  const [active, setActive] = useState(true);
  const [quality, setQuality] = useState<"high" | "low">("low");
  const [compact, setCompact] = useState(true);
  const [short, setShort] = useState(false);
  const [reduce, setReduce] = useState(false);
  const [hasWebGL, setHasWebGL] = useState(true);

  // the copy runs along the inline-start edge, so the fish takes the other half
  const side: 1 | -1 = lang === "ar" ? -1 : 1;

  useEffect(() => {
    const small = window.matchMedia("(max-width: 820px)").matches;
    setShort(window.matchMedia("(max-height: 620px)").matches);
    const noMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduce(noMotion);
    setCompact(small);
    setQuality(small || noMotion ? "low" : "high");

    // Probe before mounting the Canvas: three throws an uncaught error when it
    // cannot get a context, and a hero decoration must never do that.
    try {
      const probe = document.createElement("canvas");
      setHasWebGL(Boolean(probe.getContext("webgl2") ?? probe.getContext("webgl")));
    } catch {
      setHasWebGL(false);
    }

    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), {
      threshold: 0.01,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const geometry = useMemo(() => buildFishGeometry(quality), [quality]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <div ref={host} className="absolute inset-0" aria-hidden="true">
      {hasWebGL && (
        <Canvas
          frameloop={active ? "always" : "never"}
          dpr={[1, 1.8]}
          camera={{ position: [0, 0, 4.6], fov: 34 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.12;
          }}
        >
          <Environment />
          <CameraRig enabled={!reduce} />

          {/* Three-point rig. On a metal surface these mostly serve the fins and
              the eye — the flank is carried by the environment map — so the rim
              is the strongest of them: it is what stops the lower silhouette
              from dissolving into a black page. */}
          <ambientLight intensity={0.3} color="#ffd9ac" />
          {/* Pulled down from 2.1 / 3.4 / 0.9 when the soft boxes arrived: the
              directionals were carrying the whole exposure on their own, and
              adding area light on top blew the flank to white. */}
          <directionalLight position={[3.4, 4.2, 4.6]} intensity={1.7} color="#ffe3ba" />
          <directionalLight position={[-3.8, 1.2, -4.2]} intensity={2.6} color="#9fd2e4" />
          {/* Belly bounce, kept well under the key so the fish still reads as
              lit from above rather than floodlit from every side. */}
          <directionalLight position={[-0.6, -4.2, 2.6]} intensity={0.7} color="#d99a4e" />

          {quality === "high" && <AreaKey />}
          {quality === "high" && <Shafts />}
          <Fish
            quality={quality}
            geometry={geometry}
            ready={ready}
            compact={compact}
            short={short}
            side={side}
          />
          {quality === "high" && <GhostFish geometry={geometry} ready={ready} />}
          {quality === "high" && <Dust />}


        </Canvas>
      )}
    </div>
  );
}
