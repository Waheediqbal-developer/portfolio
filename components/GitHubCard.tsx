import { profile } from "@/data/content";
import { Reveal } from "./Reveal";
import { ArrowIcon, GitHubIcon } from "./Icons";

const LANG: Record<string, string> = { Python: "#3572A5", TypeScript: "#3178c6", JavaScript: "#f1e05a" };
const REPOS = [
  { name: "dental-xray-segmentation", about: "Training, evaluation and the in-browser demo", lang: "Python" },
  { name: "payroll-agent", about: "Tool-calling agent with an approval gate and tests", lang: "Python" },
  { name: "paperlens", about: "Hybrid retrieval, reranking and the CI eval", lang: "Python" },
  { name: "ask-waheed", about: "The chatbot on this site and its eval suite", lang: "Python" },
  { name: "portfolio", about: "This website", lang: "TypeScript" },
];

export default function GitHubCard() {
  return (
    <section id="code" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16 sm:px-8">
      <Reveal>
        <div className="card grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <GitHubIcon className="h-8 w-8" />
            <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">All of the code is open.</h2>
            <p className="mt-3 max-w-md text-muted">Each project has its tests, evaluation scripts and a README that explains how to reproduce the numbers on this page.</p>
            <a href={profile.github} target="_blank" rel="noopener" className="btn-fx btn-glow-ink group mt-6 inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-bg hover:bg-white">
              See my GitHub <ArrowIcon className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {REPOS.map((r) => (
              <li key={r.name}>
                <a href={`${profile.github}/${r.name}`} target="_blank" rel="noopener" className="flex items-center gap-4 px-4 py-3 transition hover:bg-white/[0.03]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-sm">{r.name}</span>
                    <span className="block truncate text-xs text-muted">{r.about}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted"><span className="h-2.5 w-2.5 rounded-full" style={{ background: LANG[r.lang] }} />{r.lang}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
