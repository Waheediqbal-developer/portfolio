"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useAnimationControls, useReducedMotion, type AnimationDefinition } from "framer-motion";
import RobotFace, { type RobotBody } from "./RobotFace";

/* The chat button's robot. It rests in its slot inside the button, then climbs out,
   strolls left and right along the button's top edge, and jumps back in. On small
   screens, or with reduced motion, it stays in the slot and just watches and blinks. */
const SIZE = 40;              // robot width in px
const H = (SIZE * 46) / 36;   // height with body and legs
const SLOT = { x: 10, y: 32 - H * (19 / 46) };   // head centred in the 64 px tall button
const TOP_Y = -H + 3;         // feet resting on the button's top edge
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function WalkingRobot() {
  const box = useRef<HTMLSpanElement>(null);
  const ctl = useAnimationControls();
  const reduce = useReducedMotion();
  const [body, setBody] = useState<RobotBody>("stand");
  const [inside, setInside] = useState(true);
  const [facing, setFacing] = useState<1 | -1>(1);

  useEffect(() => {
    ctl.set({ x: SLOT.x, y: SLOT.y });
    if (reduce || !window.matchMedia("(min-width: 640px)").matches) return;
    let alive = true;
    const go = async (to: AnimationDefinition) => { if (alive) await ctl.start(to); };

    (async () => {
      await sleep(2500);
      while (alive) {
        const W = box.current?.parentElement?.offsetWidth ?? 180;
        // climb out of the slot, up onto the top edge
        setInside(false); setBody("climb"); setFacing(1);
        await go({ x: [SLOT.x, SLOT.x + 3, SLOT.x - 2, SLOT.x + 6], y: [SLOT.y, SLOT.y - 14, SLOT.y - 30, TOP_Y], transition: { duration: 1.2, ease: "easeInOut" } });
        let x = SLOT.x + 6;
        // a few strolls along the top
        for (let i = 0, n = 2 + Math.floor(Math.random() * 3); i < n && alive; i++) {
          const nx = 6 + Math.random() * (W - SIZE - 12);
          setFacing(nx >= x ? 1 : -1); setBody("walk");
          await go({ x: nx, y: TOP_Y, transition: { duration: Math.max(0.6, Math.abs(nx - x) / 38), ease: "linear" } });
          x = nx; setBody("stand");
          await sleep(600 + Math.random() * 1600);
        }
        // hop back into the slot
        setFacing(SLOT.x >= x ? 1 : -1); setBody("stand");
        await go({ x: [x, (x + SLOT.x) / 2, SLOT.x], y: [TOP_Y, TOP_Y - 22, SLOT.y], transition: { duration: 0.7, times: [0, 0.45, 1], ease: "easeOut" } });
        setInside(true); setFacing(1);
        await sleep(4000 + Math.random() * 4000);
      }
    })();
    return () => { alive = false; ctl.stop(); };
  }, [ctl, reduce]);

  return (
    <span ref={box} className="pointer-events-none absolute left-0 top-0 z-10" aria-hidden>
      {/* the empty slot, faintly outlined while the robot is out walking */}
      <span className={`absolute left-[12px] top-[12px] h-10 w-10 rounded-full border border-dashed border-accent/40 transition-opacity duration-300 ${inside ? "opacity-0" : "opacity-100"}`} />
      <motion.span animate={ctl} className="absolute left-0 top-0 block" style={{ width: SIZE, height: H }}>
        <span className="block transition-transform duration-150" style={{ transform: `scaleX(${facing})` }}>
          <RobotFace size={SIZE} body={inside ? "stand" : body} gaze={inside ? undefined : { x: body === "walk" ? 1.4 : 0.6, y: body === "climb" ? -1.2 : 0 }} />
        </span>
      </motion.span>
    </span>
  );
}
