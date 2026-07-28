"use client";

import * as m from "motion/react-m";
import { useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";

export default function Cursor() {
  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const rx = useSpring(x, { stiffness: 260, damping: 28, mass: 0.45 });
  const ry = useSpring(y, { stiffness: 260, damping: 28, mass: 0.45 });
  const [hot, setHot] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const el = e.target as HTMLElement | null;
      setHot(Boolean(el?.closest?.("a, button, [data-cursor]")));
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);

  return (
    <>
      <m.div className="cursor-dot" style={{ x, y }} />
      <m.div
        className="cursor-ring"
        style={{ x: rx, y: ry }}
        animate={{ scale: hot ? 1.75 : 1, opacity: hot ? 1 : 0.55 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      />
    </>
  );
}
