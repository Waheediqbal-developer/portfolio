"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

/* A small baby robot: its eyes follow the pointer and it blinks now and then. */
export default function RobotFace({ size = 34 }: { size?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220);
      setLook({ x: (dx / d) * 1.6 * k, y: (dy / d) * 1.3 * k });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    // Blink at uneven intervals, sometimes twice, so it feels alive rather than mechanical.
    let t: ReturnType<typeof setTimeout>;
    const schedule = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 140);
        if (Math.random() < 0.3) setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 120); }, 280);
        schedule();
      }, 2200 + Math.random() * 3200);
    };
    schedule();
    return () => { window.removeEventListener("pointermove", onMove); clearTimeout(t); };
  }, [reduce]);

  const eye = (cx: number) => (
    <g>
      <motion.ellipse cx={cx} cy={19} rx={3.1} fill="#0b1020" animate={{ ry: blink ? 0.35 : 3.4 }} transition={{ duration: 0.07 }} />
      {!blink && (
        <>
          <circle cx={cx + look.x} cy={19 + look.y} r={1.9} fill="#4fd1c5" />
          <circle cx={cx + look.x + 0.7} cy={18.2 + look.y} r={0.6} fill="#fff" />
        </>
      )}
    </g>
  );

  return (
    <svg ref={ref} width={size} height={size} viewBox="0 0 36 36" aria-hidden className="overflow-visible">
      {/* antenna */}
      <line x1="18" y1="7.5" x2="18" y2="3.5" stroke="#ffb224" strokeWidth="1.6" strokeLinecap="round" />
      <motion.circle cx="18" cy="3" r="2" fill="#ffb224"
        animate={reduce ? undefined : { opacity: [1, 0.45, 1], scale: [1, 1.15, 1] }} transition={{ duration: 1.8, repeat: Infinity }} style={{ transformOrigin: "18px 3px" }} />
      {/* ears */}
      <rect x="2.5" y="15" width="3" height="7" rx="1.5" fill="#ffb224" />
      <rect x="30.5" y="15" width="3" height="7" rx="1.5" fill="#ffb224" />
      {/* head, with a gentle idle bob */}
      <motion.g animate={reduce ? undefined : { y: [0, -0.6, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}>
        <rect x="5" y="7.5" width="26" height="23" rx="9" fill="#ffb224" />
        <rect x="8.5" y="11.5" width="19" height="14.5" rx="6" fill="#141a2b" />
        {eye(13.6)}
        {eye(22.4)}
        {/* cheeks and smile */}
        <circle cx="10.5" cy="24.5" r="1.3" fill="#ff8f6b" opacity="0.55" />
        <circle cx="25.5" cy="24.5" r="1.3" fill="#ff8f6b" opacity="0.55" />
        <path d="M15.6 23.3 Q18 25.2 20.4 23.3" stroke="#4fd1c5" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </motion.g>
    </svg>
  );
}
