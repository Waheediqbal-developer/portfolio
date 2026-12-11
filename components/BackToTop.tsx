"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";

/* A small rocket: the flame flickers on hover; on click it ignites, shakes, and lifts off as the page scrolls to the top. */
export default function BackToTop() {
  const [show, setShow] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [right, setRight] = useState(20 + 64 + 12); // sits on the same line, just left of the chat button

  useEffect(() => {
    const el = document.getElementById("chat-launcher");
    if (!el) return;
    const place = () => { const w = el.getBoundingClientRect().width; if (w) setRight(20 + w + 12); };
    place();
    const ro = new ResizeObserver(place); ro.observe(el);
    return () => ro.disconnect();
  }, [show]);
  const rocket = useAnimationControls();
  const reduce = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function launch() {
    if (launching) return;
    if (reduce) { window.scrollTo({ top: 0 }); return; }
    setLaunching(true);
    await rocket.start({ x: [0, -1.5, 1.5, -1.5, 1.5, 0], transition: { duration: 0.35 } }); // ignition rumble
    window.scrollTo({ top: 0, behavior: "smooth" });
    await rocket.start({ y: -260, opacity: 0, transition: { duration: 0.7, ease: [0.5, 0, 0.75, 0] } }); // lift-off
    rocket.set({ y: 0, x: 0, opacity: 1 });
    setLaunching(false);
  }

  return (
    <AnimatePresence>
      {(show || launching) && (
        <motion.button key="rocket" onClick={launch} aria-label="Back to top"
          initial={{ opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.9 }} transition={{ duration: 0.25 }}
          style={{ right }} className="group fixed bottom-5 z-40 flex h-16 w-16 flex-col items-center justify-center overflow-visible rounded-full sm:w-auto sm:flex-row sm:gap-2 sm:pl-4 sm:pr-5 border border-line bg-panel/90 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl transition-colors hover:border-accent/50">
          <motion.svg animate={rocket} viewBox="0 0 26 34" className="h-8 w-6 overflow-visible sm:-mt-1.5 sm:h-11 sm:w-[34px]" aria-hidden>
            {/* flame: idle flicker on hover, full burn while launching */}
            <g style={{ transformOrigin: "13px 24px" }}
              className={launching ? "rocket-flame rocket-flame-on" : "rocket-flame opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"}>
              <path d="M9.5 24 Q13 36 16.5 24 Z" fill="#ff7a1a" />
              <path d="M11 24 Q13 31 15 24 Z" fill="#ffd166" />
            </g>
            {/* body */}
            <path d="M13 2 C18 6 19.5 12 19 20 L7 20 C6.5 12 8 6 13 2 Z" fill="#e8ecf5" />
            <path d="M13 2 C15.5 4 17 6.5 17.8 9.5 L8.2 9.5 C9 6.5 10.5 4 13 2 Z" fill="#ffb224" />
            <circle cx="13" cy="13.5" r="2.6" fill="#141a2b" stroke="#4fd1c5" strokeWidth="1.2" />
            {/* fins and nozzle */}
            <path d="M7 15 L3.5 21.5 L7.2 21 Z" fill="#ffb224" />
            <path d="M19 15 L22.5 21.5 L18.8 21 Z" fill="#ffb224" />
            <rect x="9.5" y="20" width="7" height="4" rx="1.2" fill="#9aa3b5" />
          </motion.svg>
          <span className={`text-[10px] font-medium leading-none text-muted transition sm:text-[15px] sm:text-ink ${launching ? "opacity-0" : ""}`}>
            <span className="sm:hidden">Top</span><span className="hidden sm:inline">Back to top</span>
          </span>
          {launching && <span className="rocket-smoke pointer-events-none absolute -bottom-1 left-1/2 h-4 w-8 -translate-x-1/2 rounded-full bg-white/25 blur-md" aria-hidden />}
        </motion.button>
      )}
    </AnimatePresence>
  );
}
