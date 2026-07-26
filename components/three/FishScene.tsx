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

  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uAmp: { value: 0.3 } }), []);
  const material = useMemo(() => {
    const m = goldMaterial("hero");
    applySwim(m, uniforms);
    return m;
  }, [uniforms]);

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

  useEffect(
    () => () => {
      material.dispose();
      eyeGeo.dispose();
      eyeMat.dispose();
    },
    [material, eyeGeo, eyeMat],
  );

  // Smaller than it was, and parked clear of the headline. At full size it
  // covered ~70% of the hero and the copy sat unreadably on its flank.
  // With fins and tail the silhouette runs ~3 world units, not FISH_LENGTH, so
  // the phone floor has to be well under 0.4 or the tips clip against the edges.
  const scale = THREE.MathUtils.clamp(
    viewport.width / (compact ? 5.6 : 7.4),
    compact ? 0.29 : 0.4,
    0.8,
  );
  const anchorX = compact ? 0 : side * viewport.width * 0.21;
  const anchorY = compact ? viewport.height * 0.28 : 0.12;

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
    g.position.x = anchorX + Math.sin(t * 0.15) * 0.1 + px * 0.1 - (1 - e) * 5.6;
    g.position.y = anchorY + Math.sin(t * 0.46) * 0.07 + p * 0.62 - (1 - e) * 0.5;
    g.position.z = -p * 1.5;

    const s = scale * (0.94 + 0.06 * e);
    g.scale.setScalar(s);
  });

  return (
    <group ref={group} scale={scale}>
      <mesh geometry={geometry} material={material} />
      <mesh geometry={eyeGeo} material={eyeMat} position={[EYE.x, EYE.y, EYE.z]} />
      <mesh geometry={eyeGeo} material={eyeMat} position={[EYE.x, EYE.y, -EYE.z]} />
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

          {/* warm key from the lanterns, cool sea rim from behind */}
          <ambientLight intensity={0.32} color="#ffd9ac" />
          <directionalLight position={[3.2, 4.4, 5]} intensity={2.35} color="#ffe3ba" />
          <directionalLight position={[-4.6, -1.4, -3]} intensity={1.55} color="#7ba8b6" />
          <pointLight
            position={[-1.8, 1.6, -2.4]}
            intensity={5}
            distance={9}
            decay={2}
            color="#17505f"
          />

          <Fish quality={quality} geometry={geometry} ready={ready} compact={compact} side={side} />
          {quality === "high" && <GhostFish geometry={geometry} ready={ready} />}
          {quality === "high" && <Dust />}
        </Canvas>
      )}
    </div>
  );
}
