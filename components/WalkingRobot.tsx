"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useAnimationControls, useReducedMotion, type AnimationDefinition } from "framer-motion";
import RobotFace, { type RobotBody } from "./RobotFace";

/* The chat button's robot. It rests in its slot inside the button, then flaps its arms
   like wings and floats up onto the button's top edge, strolls left and right (bobbing
   with each step), and hops back in along a gravity arc, squashing as it lands.
   On small screens, or with reduced motion, it stays in the slot and watches and blinks. */
const SIZE = 40;              // robot width in px
const H = (SIZE * 46) / 36;   // height with body and legs
const SLOT = { x: 10, y: 32 - H * (19 / 46) };   // head centred in the 64 px tall button
const TOP_Y = -H + 3;         // feet resting on the button's top edge
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* Points along a ballistic hop: x moves at constant speed, y follows a parabola (gravity). */
function arc(x0: number, y0: number, x1: number, y1: number, height: number, n = 14) {
  const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    xs.push(x0 + (x1 - x0) * t);
    ys.push(y0 + (y1 - y0) * t - height * 4 * t * (1 - t));
  }
  return { x: xs, y: ys };
}

export default function WalkingRobot() {
  const box = useRef<HTMLSpanElement>(null);
  const pos = useAnimationControls();    // where the robot is
  const pose = useAnimationControls();   // squash and stretch, anchored at the feet
  const reduce = useReducedMotion();
  const [body, setBody] = useState<RobotBody>("stand");
  const [inside, setInside] = useState(true);
  const [facing, setFacing] = useState<1 | -1>(1);

  useEffect(() => {
    pos.set({ x: SLOT.x, y: SLOT.y });
    if (reduce || !window.matchMedia("(min-width: 640px)").matches) return;
    let alive = true;
    const move = async (to: AnimationDefinition) => { if (alive) await pos.start(to); };
    const squash = async (sx: number, sy: number, d = 0.12) => { if (alive) await pose.start({ scaleX: sx, scaleY: sy, transition: { duration: d, ease: "easeOut" } }); };
    const settle = () => pose.start({ scaleX: 1, scaleY: 1, transition: { type: "spring", stiffness: 500, damping: 14 } });

    (async () => {
      await sleep(2500);
      while (alive) {
        const W = box.current?.parentElement?.offsetWidth ?? 180;

        // 1. Take off: crouch, then flap slowly and float up with a gentle sway.
        setInside(false); setFacing(1); setBody("stand");
        await squash(1.12, 0.84, 0.18);
        setBody("fly"); settle();
        const lift = SLOT.y - TOP_Y;
        await move({
          x: [SLOT.x, SLOT.x + 4, SLOT.x - 2, SLOT.x + 5, SLOT.x + 8],
          y: [SLOT.y, SLOT.y - lift * 0.35, SLOT.y - lift * 0.7, TOP_Y - 6, TOP_Y],
          transition: { duration: 2.2, times: [0, 0.3, 0.6, 0.85, 1], ease: "easeInOut" },
        });
        setBody("stand");
        await squash(1.1, 0.88, 0.08); await settle();
        let x = SLOT.x + 8;

        // 2. Stroll: ease in and out of each walk, bobbing with every step (see the inner span below).
        for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n && alive; i++) {
          const nx = 6 + Math.random() * (W - SIZE - 12);
          if (Math.abs(nx - x) < 18) continue;
          setFacing(nx >= x ? 1 : -1);
          await sleep(180);                      // turn, then start walking
          setBody("walk");
          await move({ x: nx, y: TOP_Y, transition: { duration: Math.max(0.8, Math.abs(nx - x) / 34), ease: [0.45, 0, 0.55, 1] } });
          x = nx; setBody("stand");
          await sleep(700 + Math.random() * 1600);
        }

        // 3. Hop back in: crouch (anticipation), fly a gravity arc, squash on landing.
        setFacing(SLOT.x >= x ? 1 : -1); setBody("stand");
        await squash(1.14, 0.8, 0.16);
        const a = arc(x, TOP_Y, SLOT.x, SLOT.y, 26);
        pose.start({ scaleX: 0.92, scaleY: 1.1, transition: { duration: 0.15 } });   // stretch in the air
        await move({ x: a.x, y: a.y, transition: { duration: 0.75, ease: "linear" } });
        await squash(1.18, 0.8, 0.07); await settle();
        setInside(true); setFacing(1);
        await sleep(4000 + Math.random() * 4000);
      }
    })();
    return () => { alive = false; pos.stop(); pose.stop(); };
  }, [pos, pose, reduce]);

  return (
    <span ref={box} className="pointer-events-none absolute left-0 top-0 z-10" aria-hidden>
      {/* the empty slot, faintly outlined while the robot is out */}
      <span className={`absolute left-[12px] top-[12px] h-10 w-10 rounded-full border border-dashed border-accent/40 transition-opacity duration-300 ${inside ? "opacity-0" : "opacity-100"}`} />
      <motion.span animate={pos} className="absolute left-0 top-0 block" style={{ width: SIZE, height: H }}>
        <motion.span animate={pose} className="block" style={{ transformOrigin: "50% 100%" }}>
          {/* step bob: up on each stride while walking, a slow hover while flying */}
          <motion.span className="block"
            animate={body === "walk" ? { y: [0, -1.8, 0] } : body === "fly" ? { y: [0, -2.5, 0] } : { y: 0 }}
            transition={body === "walk" ? { duration: 0.22, repeat: Infinity, ease: "easeOut" } : body === "fly" ? { duration: 0.7, repeat: Infinity, ease: "easeInOut" } : { duration: 0.15 }}>
            <span className="block" style={{ transform: `scaleX(${facing})` }}>
              <RobotFace size={SIZE} body={inside ? "stand" : body} gaze={inside ? undefined : { x: body === "walk" ? 1.4 : 0.6, y: body === "fly" ? -1.2 : 0 }} />
            </span>
          </motion.span>
        </motion.span>
      </motion.span>
    </span>
  );
}
