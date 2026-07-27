"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useLang } from "@/lib/i18n";
import { useStageReady } from "@/lib/stage";
import {
  EYE,
  applySwim,
  buildFishGeometry,
  goldMaterial,
  makeDustTexture,
  makeEnvironment,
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

/* ---------- camera parallax: the room moves, not just the fish ---------- */
function CameraRig({ enabled }: { enabled: boolean }) {
  const camera = useThree((s) => s.camera);
  const smooth = useRef({ x: 0, y: 0 });
  useFrame((state, delta) => {
    if (!enabled) return;
    const d = Math.min(delta, 0.05);
    smooth.current.x += (state.pointer.x - smooth.current.x) * Math.min(1, d * 1.8);
    smooth.current.y += (state.pointer.y - smooth.current.y) * Math.min(1, d * 1.8);
    camera.position.x = smooth.current.x * 0.5;
    camera.position.y = smooth.current.y * 0.3;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

/* ---------- the hero fish ---------- */
function Fish({
  quality,
  geometry,
  ready,
  compact,
  side,
}: {
  quality: "high" | "low";
  geometry: THREE.BufferGeometry;
  ready: boolean;
  /** phone-sized: stack the fish above the copy instead of beside it */
  compact: boolean;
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
  const scale = THREE.MathUtils.clamp(
    viewport.width / (compact ? 6.4 : 9.2),
    compact ? 0.26 : 0.34,
    0.62,
  );
  const anchorX = compact ? 0 : side * viewport.width * 0.16;
  const anchorY = compact ? viewport.height * 0.28 : 0.1;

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
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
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

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 9.5;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 5.8;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 5.4 - 0.4;
    }
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [count]);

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

  useFrame((_, delta) => {
    const p = points.current;
    if (!p) return;
    p.rotation.y += delta * 0.016;
    const attr = p.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < attr.count; i++) {
      let y = attr.getY(i) + delta * 0.048;
      if (y > 2.95) y = -2.95;
      attr.setY(i, y);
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
  const [reduce, setReduce] = useState(false);
  const [hasWebGL, setHasWebGL] = useState(true);

  // the copy runs along the inline-start edge, so the fish takes the other half
  const side: 1 | -1 = lang === "ar" ? -1 : 1;

  useEffect(() => {
    const small = window.matchMedia("(max-width: 820px)").matches;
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
          <ambientLight intensity={0.35} color="#ffd9ac" />
          <directionalLight position={[3.4, 4.2, 4.6]} intensity={2.1} color="#ffe3ba" />
          <directionalLight position={[-3.8, 1.2, -4.2]} intensity={3.4} color="#9fd2e4" />
          {/* Belly bounce, kept well under the key so the fish still reads as
              lit from above rather than floodlit from every side. */}
          <directionalLight position={[-0.6, -4.2, 2.6]} intensity={0.9} color="#d99a4e" />

          {quality === "high" && <Shafts />}
          <Fish quality={quality} geometry={geometry} ready={ready} compact={compact} side={side} />
          {quality === "high" && <GhostFish geometry={geometry} ready={ready} />}
          {quality === "high" && <Dust />}
        </Canvas>
      )}
    </div>
  );
}
