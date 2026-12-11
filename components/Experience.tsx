"use client";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { experience } from "@/data/content";
import { Reveal, SectionHead } from "./Reveal";

/* Oldest on the left, newest on the right; the newest is open by default. */
const steps = [...experience].reverse();

export default function Experience() {
  const [sel, setSel] = useState(steps.length - 1);
  const reduce = useReducedMotion();
  const e = steps[sel];

  return (
    <section id="experience" aria-labelledby="experience-title" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24 sm:px-8">
      <SectionHead id="experience" title="Where I've done the work." intro="Select a step to see what I did there." />
      <Reveal>
        <div className="card relative overflow-hidden px-4 pb-6 pt-10 sm:px-10">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,rgba(96,165,250,0.08),transparent_70%)]" aria-hidden />
          <div className="relative">
            {/* the beam */}
            <div className="absolute left-[12.5%] right-[12.5%] top-[26px] h-[2px] bg-gradient-to-r from-[#60a5fa] via-[#a78bfa] via-60% to-[#4fd1c5] opacity-60" aria-hidden />
            {!reduce && (
              <motion.div className="absolute top-[22px] h-[10px] w-24 rounded-full bg-white/70 blur-md" aria-hidden
                initial={{ left: "12%" }} whileInView={{ left: "78%" }} viewport={{ once: true }} transition={{ duration: 1.6, ease: "easeInOut", delay: 0.2 }} />
            )}
            <div role="tablist" aria-label="Career steps" className="relative grid grid-cols-4">
              {steps.map((s, i) => {
                const on = i === sel;
                return (
                  <button key={s.title} role="tab" aria-selected={on} aria-controls="exp-panel" onClick={() => setSel(i)}
                    className="group flex flex-col items-center gap-3 rounded-xl px-1 pb-2 outline-none focus-visible:ring-2 focus-visible:ring-accent">
                    <span className="relative grid h-[54px] w-[54px] place-items-center">
                      <span className="absolute inset-0 rounded-full transition duration-300" style={{ background: `radial-gradient(circle, ${s.hue}55, transparent 70%)`, opacity: on ? 1 : 0.35, transform: on ? "scale(1.25)" : "scale(1)" }} />
                      <span className="absolute inset-[9px] rounded-full border-2 transition duration-300" style={{ borderColor: s.hue, boxShadow: on ? `0 0 22px ${s.hue}` : "none", background: "#0b1020" }} />
                      <span className="relative h-3.5 w-3.5 rounded-full transition duration-300" style={{ background: s.hue, opacity: on ? 1 : 0.6 }} />
                    </span>
                    <span className={`text-center text-[13px] font-medium leading-tight transition sm:text-sm ${on ? "text-ink" : "text-muted group-hover:text-ink"}`}>{s.short}</span>
                    <span className="hidden text-center text-xs text-muted sm:block">{s.when}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={sel} id="exp-panel" role="tabpanel"
              initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -6 }} transition={{ duration: 0.22 }}
              className="relative mt-8 rounded-2xl border border-line bg-bg/60 p-6 sm:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-xl font-semibold">{e.title}</h3>
                  <p className="text-sm" style={{ color: e.hue }}>{e.org}</p>
                </div>
                <p className="text-sm text-muted">{e.when}</p>
              </div>
              <ul className="mt-5 space-y-2.5 text-[15px] leading-relaxed text-ink/80">
                {e.points.map((p) => <li key={p} className="flex gap-3"><span className="mt-2.5 h-1 w-1 shrink-0 rounded-full" style={{ background: e.hue }} />{p}</li>)}
              </ul>
              <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Skills">
                {e.skills.map((k) => <li key={k} className="rounded-md bg-white/[0.04] px-2 py-0.5 text-xs text-muted">{k}</li>)}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>
      </Reveal>
    </section>
  );
}
