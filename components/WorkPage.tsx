import Link from "next/link";
import type { ReactNode } from "react";
import { projects } from "@/data/content";
import Background from "./Background";
import Nav from "./Nav";
import Footer from "./Footer";
import BackToTop from "@/components/BackToTop";
import ChatWidget from "./ChatWidget";
import { GitHubIcon, HFIcon } from "./Icons";

export default function WorkPage({ id, children, note }: { id: string; children: ReactNode; note?: ReactNode }) {
  const p = projects.find((x) => x.id === id)!;
  const others = projects.filter((x) => x.demo && x.id !== id);
  return (
    <>
      <Background />
      <Nav />
      <main className="mx-auto max-w-6xl px-5 pb-10 pt-28 sm:px-8">
        <Link href="/#projects" className="text-sm text-muted transition hover:text-ink">← All projects</Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm text-accent">{p.category}</p>
            <h1 className="balance mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">{p.title}</h1>
            <p className="mt-3 text-lg text-muted">{p.tagline}</p>
          </div>
          {p.metric && <div className="text-right"><p className="text-4xl font-semibold tracking-tight text-ok">{p.metric.value}</p><p className="text-sm text-muted">{p.metric.label}</p></div>}
        </div>
        {note && <p className="mt-6 max-w-3xl text-sm text-muted">{note}</p>}

        <div id="demo" className="mt-8 scroll-mt-24">{children}</div>

        <section id="case-study" className="mt-14 grid scroll-mt-24 gap-8 border-t border-line pt-10 md:grid-cols-3">
          {([["The problem", p.problem], ["What I built", p.built], ["Result", p.result]] as const).map(([k, v]) => (
            <div key={k}>
              <h2 className={`text-sm font-semibold ${k === "Result" ? "text-accent" : "text-muted"}`}>{k}</h2>
              <p className="mt-2 leading-relaxed text-ink/85">{v}</p>
            </div>
          ))}
        </section>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          {p.stack.map((s) => <span key={s} className="rounded-md bg-white/[0.04] px-2 py-0.5 text-xs text-muted">{s}</span>)}
          <span className="flex-1" />
          {p.model && <a href={p.model} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-sm font-medium transition hover:border-muted"><HFIcon className="h-4 w-4" /> Model</a>}
          {p.code && <a href={p.code} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-sm font-medium transition hover:border-muted"><GitHubIcon className="h-4 w-4" /> Code and evaluation</a>}
        </div>

        <nav className="mt-14 grid gap-4 sm:grid-cols-2" aria-label="Other projects">
          {others.map((o) => (
            <Link key={o.id} href={o.demo!} className="card group p-5 transition hover:border-muted/60">
              <p className="text-xs text-muted">Next project</p>
              <p className="mt-1 font-semibold">{o.title} <span className="inline-block transition group-hover:translate-x-1">→</span></p>
              <p className="text-sm text-muted">{o.tagline}</p>
            </Link>
          ))}
        </nav>
      </main>
      <Footer />
      <BackToTop />
      <ChatWidget />
    </>
  );
}
