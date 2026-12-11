"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { profile } from "@/data/content";
import { SectionHead } from "./Reveal";
import { GitHubIcon } from "./Icons";

type Repo = { name: string; html_url: string; description: string | null; language: string | null; stargazers_count: number; pushed_at: string; fork: boolean };
type Commit = { repo: string; url: string; message: string; date: string };

const LANG: Record<string, string> = { Python: "#4fd1c5", TypeScript: "#7aa2ff", JavaScript: "#f7df73", HTML: "#ff8a5c", "Jupyter Notebook": "#ffb224", CSS: "#b48cff" };
const DAY = 86400000;

function ago(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
  if (d <= 0) {
    const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
    return h <= 0 ? "just now" : `${h} h ago`;
  }
  return d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : `${Math.round(d / 30)} mo ago`;
}

export default function GitHubActivity() {
  const [repos, setRepos] = useState<Repo[] | null>(null);
  const [commits, setCommits] = useState<Commit[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const u = profile.githubUser;
    (async () => {
      try {
        const r = await fetch(`https://api.github.com/users/${u}/repos?per_page=100&sort=pushed`);
        if (!r.ok) throw new Error();
        const rs: Repo[] = (await r.json()).filter((x: Repo) => !x.fork);
        setRepos(rs);
        const recent = rs.filter((x) => Date.now() - new Date(x.pushed_at).getTime() < 30 * DAY).slice(0, 6);
        const lists = await Promise.all(recent.map(async (repo) => {
          const res = await fetch(`https://api.github.com/repos/${u}/${repo.name}/commits?per_page=30&since=${new Date(Date.now() - 30 * DAY).toISOString()}`);
          if (!res.ok) return [];
          const cs: { html_url: string; commit: { message: string; author: { date: string } } }[] = await res.json();
          return cs.map((c) => ({ repo: repo.name, url: c.html_url, message: c.commit.message.split("\n")[0], date: c.commit.author.date }));
        }));
        setCommits(lists.flat().sort((x, y) => y.date.localeCompare(x.date)));
      } catch { setFailed(true); setCommits([]); }
    })();
  }, []);

  const langs = useMemo(() => {
    const c: Record<string, number> = {};
    repos?.forEach((r) => { if (r.language) c[r.language] = (c[r.language] || 0) + 1; });
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [repos]);

  const active30 = repos?.filter((r) => Date.now() - new Date(r.pushed_at).getTime() < 30 * DAY).length ?? null;
  const statItems = [
    ["Commits, last 30 days", commits ? commits.length : null],
    ["Projects active this month", active30],
    ["Public repositories", repos?.length ?? null],
    ["Last push", repos?.length ? ago(repos[0].pushed_at) : null],
  ] as const;

  return (
    <section id="github" aria-labelledby="github-title" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <SectionHead id="github" title="Shipping in public." intro="Live from my GitHub profile." />
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <a href={profile.github} className="flex items-center gap-2.5 font-medium hover:text-accent"><GitHubIcon /> {profile.githubUser}</a>
          <span className="flex items-center gap-2 text-xs text-muted"><span className={`h-1.5 w-1.5 rounded-full ${failed ? "bg-muted" : "animate-pulse bg-ok"}`} />{failed ? "GitHub is rate-limiting this browser right now" : "live"}</span>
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
            <p className="mb-3 text-sm text-muted">Latest commits</p>
            <ul className="space-y-0.5">
              {(commits ?? []).slice(0, 7).map((c, i) => (
                <motion.li key={c.url} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                  <a href={c.url} target="_blank" rel="noopener" className="-mx-3 grid grid-cols-[auto_1fr_auto] items-baseline gap-3 rounded-lg px-3 py-2 transition hover:bg-white/[0.04]">
                    <span className="h-1.5 w-1.5 translate-y-[-2px] rounded-full bg-accent" />
                    <span className="min-w-0"><span className="block truncate text-[15px]">{c.message}</span><span className="text-xs text-muted">{c.repo}</span></span>
                    <span className="whitespace-nowrap text-xs text-muted">{ago(c.date)}</span>
                  </a>
                </motion.li>
              ))}
              {commits === null && Array.from({ length: 5 }).map((_, i) => <li key={i} className="h-11 animate-pulse rounded-lg bg-white/[0.03]" />)}
              {commits?.length === 0 && <li className="text-sm text-muted">Recent commits couldn&apos;t be loaded right now.</li>}
            </ul>
            {langs.length > 0 && (
              <div className="mt-6 border-t border-line pt-5">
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
