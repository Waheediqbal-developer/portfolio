"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { projects, type Category, type Project } from "@/data/content";
import { SectionHead } from "./Reveal";
import { ArrowIcon, GitHubIcon } from "./Icons";

const FILTERS: ("All" | Category)[] = ["All", "Agents", "LLM & RAG", "Computer vision", "Data"];

function Links({ p }: { p: Project }) {
  return (
    <div className="flex flex-wrap gap-2">
      {p.demo && <Link href={p.demo} data-track="demo_open" data-project={p.id} className="group/btn inline-flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-bg transition hover:bg-white">Try live demo <ArrowIcon className="h-3.5 w-3.5 transition group-hover/btn:translate-x-0.5" /></Link>}
      {p.demo && <Link href={`${p.demo}#case-study`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-sm font-medium transition hover:border-muted">View case study</Link>}
      {p.code && <a href={p.code} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-sm font-medium transition hover:border-muted"><GitHubIcon className="h-4 w-4" /> Code</a>}
    </div>
  );
}

function Story({ p }: { p: Project }) {
  const parts: [string, string][] = [["Problem", p.problem], ["Built", p.built], ["Result", p.result]];
  return (
    <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {parts.map(([k, v]) => (
        <div key={k} className={k === "Result" ? "rounded-xl border border-accent/25 bg-accent-soft p-4 sm:col-span-2" : ""}>
          <p className={`mb-1.5 text-xs font-semibold uppercase tracking-wider ${k === "Result" ? "text-accent" : "text-muted"}`}>{k}</p>
          <p className="text-sm leading-relaxed text-ink/85">{v}</p>
        </div>
      ))}
    </div>
  );
}

function Featured({ p }: { p: Project }) {
  return (
    <article className="card group overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-accent/40">
      <div className="grid lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col border-b border-line bg-panel-2/60 lg:border-b-0 lg:border-r">
          <Link href={p.demo || "#projects"} className="block overflow-hidden" aria-label={`Try the ${p.title} demo`}>
            <div className="flex items-center gap-1.5 border-b border-line px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-white/10" /><span className="h-2.5 w-2.5 rounded-full bg-white/10" /><span className="h-2.5 w-2.5 rounded-full bg-white/10" />
              <span className="ml-3 truncate font-mono text-[11px] text-muted">waheed-iqbal.vercel.app{p.demo}</span>
            </div>
            {p.preview ? (
              <div className="relative aspect-[16/10] overflow-hidden border-b border-line bg-black">
                <Image src={p.preview.before} alt={`${p.title}: original X-ray`} fill sizes="(max-width: 1024px) 100vw, 540px" className="object-contain transition duration-500 group-hover:scale-[1.02]" />
                <Image src={p.preview.after} alt={`${p.title}: teeth outlined and numbered by the model`} fill sizes="(max-width: 1024px) 100vw, 540px" className="preview-after object-contain transition duration-500 group-hover:scale-[1.02]" />
                <span className="preview-label absolute bottom-3 left-3 rounded-md bg-black/70 px-2 py-1 font-mono text-[11px] text-ink/90 backdrop-blur" aria-hidden />
              </div>
            ) : p.image && (
              <div className="relative aspect-[16/10] overflow-hidden border-b border-line">
                <Image src={p.image} alt={`Screenshot of ${p.title}`} fill sizes="(max-width: 1024px) 100vw, 540px" className="object-cover object-top transition duration-500 group-hover:scale-[1.02]" />
              </div>
            )}
          </Link>
          <div className="flex flex-1 flex-col justify-between gap-5 p-6">
            {p.metric && (
              <div>
                <p className="text-5xl font-semibold tracking-tight text-ok">{p.metric.value}</p>
                <p className="mt-1 text-sm text-muted">{p.metric.label}</p>
              </div>
            )}
            <ul className="flex flex-wrap gap-1.5">{p.stack.map((s) => <li key={s} className="rounded-md bg-white/[0.04] px-2 py-0.5 text-xs text-muted">{s}</li>)}</ul>
          </div>
        </div>
        <div className="flex flex-col gap-6 p-6 sm:p-8">
          <div>
            <p className="mb-2 text-sm text-accent">{p.category}</p>
            <h3 className="text-2xl font-semibold tracking-tight">{p.title}</h3>
            <p className="mt-1.5 text-muted">{p.tagline}</p>
          </div>
          <Story p={p} />
          <div className="mt-auto border-t border-line pt-5"><Links p={p} /></div>
        </div>
      </div>
    </article>
  );
}

function Compact({ p }: { p: Project }) {
  return (
    <article className="card flex h-full flex-col gap-4 p-6">
      <div>
        <p className="mb-2 text-sm text-accent">{p.category}</p>
        <h3 className="text-xl font-semibold tracking-tight">{p.title}</h3>
        <p className="mt-1 text-sm text-muted">{p.tagline}</p>
      </div>
      <p className="text-sm leading-relaxed text-ink/85">{p.built}</p>
      <p className="rounded-xl border border-accent/25 bg-accent-soft p-3 text-sm text-ink/90"><span className="mr-1.5 font-semibold text-accent">Result</span>{p.result}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
        <ul className="flex flex-wrap gap-1.5">{p.stack.map((s) => <li key={s} className="rounded-md bg-white/[0.04] px-2 py-0.5 text-xs text-muted">{s}</li>)}</ul>
        <Links p={p} />
      </div>
    </article>
  );
}

export default function Projects() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const shown = projects.filter((p) => filter === "All" || p.category === filter);
  const featured = shown.filter((p) => p.featured);
  const rest = shown.filter((p) => !p.featured);

  return (
    <section id="projects" aria-labelledby="projects-title" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <SectionHead id="projects" title="Projects, with the numbers to back them." intro="Every project has a live demo or open code, and every result comes from a test you can rerun. The demos run right here on this site." />
      <LayoutGroup>
        <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Filter projects">
          {FILTERS.map((f) => (
            <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
              className={`relative rounded-full px-4 py-2 text-sm transition-colors ${filter === f ? "text-bg" : "text-muted hover:text-ink"}`}>
              {filter === f && <motion.span layoutId="filter-pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", bounce: 0.15, duration: 0.45 }} />}
              <span className="relative">{f}</span>
            </button>
          ))}
        </div>
        <motion.div layout className="space-y-6">
          <AnimatePresence mode="popLayout">
            {featured.map((p) => (
              <motion.div key={p.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                <Featured p={p} />
              </motion.div>
            ))}
          </AnimatePresence>
          <div className="grid gap-6 md:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {rest.map((p) => (
                <motion.div key={p.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                  <Compact p={p} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </motion.div>
      </LayoutGroup>
    </section>
  );
}
