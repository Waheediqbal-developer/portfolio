"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export type RobotBody = "none" | "stand" | "walk" | "climb" | "fly";

/* A small baby robot: its eyes follow the pointer and it blinks now and then.
   With a body, it can stand, walk (legs swing) or climb (arms up, legs scrambling). */
export default function RobotFace({ size = 34, body = "none", gaze }: { size?: number; body?: RobotBody; gaze?: { x: number; y: number } }) {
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

  const eyes = gaze ?? look;
  const eye = (cx: number) => (
    <g>
      <motion.ellipse cx={cx} cy={19} rx={3.1} fill="#0b1020" animate={{ ry: blink ? 0.35 : 3.4 }} transition={{ duration: 0.07 }} />
      {!blink && (
        <>
          <circle cx={cx + eyes.x} cy={19 + eyes.y} r={1.9} fill="#4fd1c5" />
          <circle cx={cx + eyes.x + 0.7} cy={18.2 + eyes.y} r={0.6} fill="#fff" />
        </>
      )}
    </g>
  );

  return (
    <svg ref={ref} width={size} height={body === "none" ? size : (size * 46) / 36} viewBox={body === "none" ? "0 0 36 36" : "0 0 36 46"} aria-hidden className="overflow-visible">
      {body !== "none" && <Body mode={body} reduce={!!reduce} />}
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

function Body({ mode, reduce }: { mode: Exclude<RobotBody, "none">; reduce: boolean }) {
  const moving = !reduce && (mode === "walk" || mode === "climb" || mode === "fly");
  const amp = mode === "fly" ? 8 : 22;
  const swing = (dir: 1 | -1) => (moving ? { rotate: [dir * amp, -dir * amp, dir * amp] } : { rotate: 0 });
  const t = { duration: mode === "fly" ? 1.1 : 0.44, repeat: moving ? Infinity : 0, ease: "easeInOut" as const };
  return (
    <g>
      {/* legs swing from the hips */}
      <motion.rect x="12.6" y="35" width="4" height="9" rx="2" fill="#e39a12" animate={swing(1)} transition={t} style={{ transformOrigin: "14.6px 35.5px" }} />
      <motion.rect x="19.4" y="35" width="4" height="9" rx="2" fill="#e39a12" animate={swing(-1)} transition={t} style={{ transformOrigin: "21.4px 35.5px" }} />
      <rect x="11" y="29" width="14" height="8" rx="3" fill="#ffb224" />
      <circle cx="18" cy="33" r="1.4" fill="#4fd1c5" />
      {/* arms: wings flapping slowly while flying, otherwise swinging at the sides */}
      {mode === "fly" ? (
        <>
          <motion.path d="M11 31 Q5 29 1.5 31 Q5 32.5 11 33 Z" fill="#e39a12" animate={reduce ? undefined : { rotate: [18, -28, 18] }}
            transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }} style={{ transformOrigin: "11px 32px" }} />
          <motion.path d="M25 31 Q31 29 34.5 31 Q31 32.5 25 33 Z" fill="#e39a12" animate={reduce ? undefined : { rotate: [-18, 28, -18] }}
            transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }} style={{ transformOrigin: "25px 32px" }} />
        </>
      ) : (
        <>
          <motion.line x1="11" y1="31" x2="8" y2="36" stroke="#e39a12" strokeWidth="2.4" strokeLinecap="round" animate={swing(-1)} transition={t} style={{ transformOrigin: "11px 31px" }} />
          <motion.line x1="25" y1="31" x2="28" y2="36" stroke="#e39a12" strokeWidth="2.4" strokeLinecap="round" animate={swing(1)} transition={t} style={{ transformOrigin: "25px 31px" }} />
        </>
      )}
    </g>
  );
}
