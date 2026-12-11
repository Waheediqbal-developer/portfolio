"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { profile } from "@/data/content";
import { SectionHead } from "./Reveal";
import { GitHubIcon } from "./Icons";

type Repo = { name: string; html_url: string; description: string | null; language: string | null; stargazers_count: number; pushed_at: string; fork: boolean };
type Day = { date: string; count: number; level: number };

const LANG: Record<string, string> = { Python: "#4fd1c5", TypeScript: "#7aa2ff", JavaScript: "#f7df73", HTML: "#ff8a5c", "Jupyter Notebook": "#ffb224", CSS: "#b48cff" };

/* Fallback: daily commit counts from GitHub's own public events API (last ~90 days). */
async function fromEvents(user: string): Promise<{ days: Day[]; total: number }> {
  const counts: Record<string, number> = {};
  for (let page = 1; page <= 3; page++) {
    const r = await fetch(`https://api.github.com/users/${user}/events/public?per_page=100&page=${page}`);
    if (!r.ok) break;
    const evs: { type: string; created_at: string; payload: { size?: number; commits?: unknown[] } }[] = await r.json();
    for (const e of evs) {
      const day = e.created_at.slice(0, 10);
      const n = e.type === "PushEvent" ? e.payload.size ?? e.payload.commits?.length ?? 1 : ["CreateEvent", "PullRequestEvent", "IssuesEvent", "ReleaseEvent"].includes(e.type) ? 1 : 0;
      if (n) counts[day] = (counts[day] || 0) + n;
    }
    if (evs.length < 100) break;
  }
  const days: Day[] = [];
  const today = new Date();
  for (let i = 90; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
    const c = counts[d] || 0;
    days.push({ date: d, count: c, level: c === 0 ? 0 : c < 3 ? 1 : c < 6 ? 2 : c < 10 ? 3 : 4 });
  }
  return { days, total: days.reduce((s, d) => s + d.count, 0) };
}

function ago(iso: string) {
  const d = Math.round((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : `${Math.round(d / 30)} mo ago`;
}

export default function GitHubActivity() {
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [days, setDays] = useState<Day[] | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [range, setRange] = useState("last 12 months");

  useEffect(() => {
    const u = profile.githubUser;
    fetch(`https://api.github.com/users/${u}/repos?per_page=100&sort=pushed`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((rs: Repo[]) => setRepos(rs.filter((r) => !r.fork)))
      .catch(() => setFailed(true));
    fetch(`https://github-contributions-api.jogruber.de/v4/${u}?y=last`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { if (!d.contributions?.length) throw new Error(); setDays(d.contributions); setTotal(d.total?.lastYear ?? null); })
      .catch(() => fromEvents(u).then(({ days, total }) => { setDays(days); setTotal(total); setRange("last 90 days"); }).catch(() => setDays([])));
  }, []);

  const weeks = useMemo(() => {
    if (!days?.length) return [];
    const out: Day[][] = [];
    const first = new Date(days[0].date).getDay();
    let w: (Day | null)[] = Array(first).fill(null);
    for (const d of days) { w.push(d); if (w.length === 7) { out.push(w as Day[]); w = []; } }
    if (w.length) out.push(w as Day[]);
    return out;
  }, [days]);

  const langs = useMemo(() => {
    const c: Record<string, number> = {};
    repos?.forEach((r) => { if (r.language) c[r.language] = (c[r.language] || 0) + 1; });
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [repos]);

  const active = days?.length ? days.filter((d) => d.count > 0).length : days ? "–" : null;
  const statItems = [
    [`Contributions, ${range}`, days && !days.length ? "–" : total],
    ["Active days", active],
    ["Public repositories", repos?.length ?? null],
    ["Last push", repos?.length ? ago(repos[0].pushed_at) : null],
  ] as const;

  return (
    <section id="github" aria-labelledby="github-title" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <SectionHead id="github" title="Shipping in public." intro="Live from my GitHub profile." />
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <a href={profile.github} className="flex items-center gap-2.5 font-medium hover:text-accent"><GitHubIcon /> {profile.githubUser}</a>
          <span className="flex items-center gap-2 text-xs text-muted"><span className={`h-1.5 w-1.5 rounded-full ${failed ? "bg-muted" : "animate-pulse bg-ok"}`} />{failed ? "GitHub is rate-limiting this browser; showing what loaded" : "live"}</span>
        </div>
        <dl className="grid grid-cols-2 border-b border-line md:grid-cols-4">
          {statItems.map(([k, v], i) => (
            <div key={k} className={`px-6 py-5 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t md:border-t-0" : ""} ${i === 2 ? "md:border-l" : ""} border-line`}>
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight">{v ?? <span className="inline-block h-6 w-12 animate-pulse rounded bg-white/5" />}</dd>
            </div>
          ))}
        </dl>
        <div className="grid gap-0 lg:grid-cols-[1.5fr_1fr]">
          <div className="border-b border-line p-6 lg:border-b-0 lg:border-r">
            <p className="mb-4 text-sm text-muted">Contributions, {range}</p>
            {weeks.length ? (
              <div className="overflow-x-auto pb-2">
                <div className="flex gap-[3px]" style={{ minWidth: weeks.length * 13 }}>
                  {weeks.map((w, i) => (
                    <motion.div key={i} className="flex flex-col gap-[3px]" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.012 }}>
                      {Array.from({ length: 7 }).map((_, j) => {
                        const d = w[j];
                        const shades = ["rgba(255,255,255,0.05)", "rgba(255,178,36,0.28)", "rgba(255,178,36,0.5)", "rgba(255,178,36,0.75)", "#ffb224"];
                        return <span key={j} title={d ? `${d.count} contribution${d.count === 1 ? "" : "s"} on ${d.date}` : ""} className="h-[10px] w-[10px] rounded-[2px]" style={{ background: d ? shades[d.level] : "transparent" }} />;
                      })}
                    </motion.div>
                  ))}
                </div>
              </div>
            ) : days ? <p className="text-sm text-muted">The contribution calendar is unavailable right now.</p> : <div className="h-[100px] animate-pulse rounded-lg bg-white/[0.03]" />}
            {langs.length > 0 && (
              <div className="mt-6">
                <p className="mb-2 text-sm text-muted">Languages across repositories</p>
                <div className="flex flex-wrap gap-4 text-sm">
                  {langs.map(([l, n]) => <span key={l} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: LANG[l] || "#8b97a9" }} />{l} <span className="text-muted">{n}</span></span>)}
                </div>
              </div>
            )}
          </div>
          <div className="p-6">
            <p className="mb-3 text-sm text-muted">Recently pushed</p>
            <ul className="space-y-1">
              {(repos ?? []).slice(0, 5).map((r) => (
                <li key={r.name}>
                  <a href={r.html_url} className="-mx-3 flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition hover:bg-white/[0.04]">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{r.name}</span>
                      <span className="flex items-center gap-2 text-xs text-muted">{r.language && <><span className="h-2 w-2 rounded-full" style={{ background: LANG[r.language] || "#8b97a9" }} />{r.language} ·</>} {ago(r.pushed_at)}</span>
                    </span>
                    <span className="text-muted">→</span>
                  </a>
                </li>
              ))}
              {!repos && !failed && Array.from({ length: 4 }).map((_, i) => <li key={i} className="h-12 animate-pulse rounded-lg bg-white/[0.03]" />)}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
