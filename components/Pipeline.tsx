"use client";
import { motion } from "framer-motion";
import { pipeline } from "@/data/content";
import { SectionHead } from "./Reveal";

export default function Pipeline() {
  return (
    <section id="skills" aria-labelledby="skills-title" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <SectionHead id="skills" title="From pixels and text to a product people use." intro="My tools, grouped by the stage of the work they're for." />
      <div className="relative grid gap-4 md:grid-cols-5">
        <div className="absolute left-0 right-0 top-[27px] hidden h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent md:block" aria-hidden />
        {pipeline.map((s, i) => (
          <motion.article key={s.stage} className="card group relative p-5 transition-colors hover:border-accent/40"
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}>
            <div className="mb-5 flex items-center gap-2">
              <span className="relative grid h-3.5 w-3.5 place-items-center">
                <span className="absolute h-3.5 w-3.5 rounded-full bg-accent/20 transition group-hover:scale-150" />
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              <h3 className="font-semibold">{s.stage}</h3>
            </div>
            <p className="text-sm leading-relaxed text-muted">{s.text}</p>
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {s.tools.map((t) => <li key={t} className="rounded-md border border-line bg-white/[0.02] px-2 py-0.5 text-xs text-muted">{t}</li>)}
            </ul>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
