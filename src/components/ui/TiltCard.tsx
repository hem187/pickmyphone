"use client";
import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";

/** 3D tilt with a moving glare, in the style of Aceternity's Comet Card. Mouse only; touch and reduced motion stay flat. */
export function TiltCard({ children, className = "", max = 12 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0), hover = useMotionValue(0);
  const spring = { stiffness: 180, damping: 22 };
  const sx = useSpring(x, spring), sy = useSpring(y, spring), glare = useSpring(hover, spring);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-max, max]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [max, -max]);
  const gx = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const gy = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const background = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgb(255 255 255 / 0.16), transparent 55%)`;

  return (
    <div style={{ perspective: 1000 }} className={className}>
      <motion.div ref={ref} style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} className="relative h-full"
        onPointerMove={(e) => {
          if (still || e.pointerType !== "mouse" || !ref.current) return;
          const r = ref.current.getBoundingClientRect();
          x.set((e.clientX - r.left) / r.width - 0.5); y.set((e.clientY - r.top) / r.height - 0.5); hover.set(1);
        }}
        onPointerLeave={() => { x.set(0); y.set(0); hover.set(0); }}>
        {children}
        <motion.div aria-hidden="true" style={{ background, opacity: glare }} className="pointer-events-none absolute inset-0 rounded-[inherit]" />
      </motion.div>
    </div>
  );
}
