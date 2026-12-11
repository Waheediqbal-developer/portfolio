"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

type Paper = { id: string; title: string; authors?: string; year?: number };
type Source = { n: number; title: string; authors: string; year?: number; page: number; section?: string; url?: string; snippet: string };
type Answer = { answer: string; citations: { n: number }[]; sources: Source[]; stages: string[]; timings_ms?: { total?: number }; grounded: boolean; cached?: boolean };

const EXAMPLES = ["How does QLoRA reduce memory use?", "How does DPO differ from RLHF with a reward model?", "What attention changes does Mistral 7B make?", "Compare RAPTOR and GraphRAG.", "How does ReAct combine reasoning and acting?"];
const API = "/api/paperlens";
const SHORT: Record<string, string> = { react: "ReAct", "chain-of-thought": "Chain of thought", "tree-of-thoughts": "Tree of Thoughts", "self-rag": "Self-RAG", raptor: "RAPTOR", graphrag: "GraphRAG", qlora: "QLoRA", dpo: "DPO", "mistral-7b": "Mistral 7B", mamba: "Mamba" };

function Formatted({ text, onCite, active }: { text: string; onCite: (n: number) => void; active: number | null }) {
  const blocks = text.split(/\n{2,}|\n(?=\s*[-*•]\s)/).filter((b) => b.trim());
  const inline = (s: string, key: string) =>
    s.split(/(\[\d+\]|\*\*[^*]+\*\*)/g).map((part, i) => {
      const m = part.match(/^\[(\d+)\]$/);
      if (m) {
        const n = Number(m[1]);
        return <button key={`${key}-${i}`} onClick={() => onCite(n)} className={`mx-0.5 inline-grid h-[18px] min-w-[18px] translate-y-[-2px] place-items-center rounded px-1 align-middle text-[11px] font-semibold transition ${active === n ? "bg-accent text-[#111]" : "bg-accent-soft text-accent hover:bg-accent hover:text-[#111]"}`} aria-label={`Source ${n}`}>{n}</button>;
      }
      if (part.startsWith("**")) return <strong key={`${key}-${i}`}>{part.slice(2, -2)}</strong>;
      return <span key={`${key}-${i}`}>{part}</span>;
    });
  return (
    <div className="space-y-3 leading-relaxed">
      {blocks.map((b, i) => /^\s*[-*•]\s/.test(b)
        ? <ul key={i} className="list-disc space-y-1 pl-5">{b.split("\n").map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-*•]\s+/, ""), `${i}-${j}`)}</li>)}</ul>
        : <p key={i}>{inline(b.replace(/\n/g, " "), String(i))}</p>)}
    </div>
  );
}

export default function PaperLensDemo() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<Answer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => { fetch(`${API}/papers`).then((r) => r.json()).then(setPapers).catch(() => setPapers([])); }, []);

  async function ask(question: string) {
    question = question.trim();
    if (question.length < 3 || busy) return;
    setQ(question); setBusy(true); setError(null); setData(null); setActive(null);
    try {
      const r = await fetch(`${API}/ask`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, papers: selected.size ? [...selected] : null }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(typeof d.detail === "string" ? d.detail : `Request failed (${r.status}).`);
      setData(d);
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  const cite = (n: number) => { setActive(n); document.getElementById(`src-${n}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
  const used = new Set(data?.citations.map((c) => c.n));
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <div className="space-y-5">
      <div className="card p-5 sm:p-6">
        <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={400} placeholder="e.g. How does QLoRA reduce memory use?" aria-label="Your question"
            className="flex-1 rounded-xl border border-line bg-bg px-4 py-3 outline-none transition placeholder:text-muted focus:border-accent/60" />
          <button disabled={busy} className="rounded-xl bg-accent px-5 font-semibold text-[#111] transition disabled:opacity-50">{busy ? "Searching…" : "Ask"}</button>
        </form>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">Try</span>
          {EXAMPLES.map((e) => <button key={e} onClick={() => ask(e)} disabled={busy} className="rounded-full border border-line px-3 py-1 text-sm text-muted transition hover:border-muted hover:text-ink disabled:opacity-50">{e}</button>)}
        </div>
        {papers.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <span className="text-sm text-muted">Search in</span>
            <button onClick={() => setSelected(new Set())} className={`rounded-full px-3 py-1 text-sm transition ${selected.size === 0 ? "bg-ink text-bg" : "border border-line text-muted hover:text-ink"}`}>All papers</button>
            {papers.map((p) => (
              <button key={p.id} title={p.title} onClick={() => toggle(p.id)} aria-pressed={selected.has(p.id)}
                className={`rounded-full px-3 py-1 text-sm transition ${selected.has(p.id) ? "bg-accent-soft text-accent ring-1 ring-accent/50" : "border border-line text-muted hover:text-ink"}`}>{SHORT[p.id] ?? p.title.split(":")[0]}</button>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {(busy || data || error) && (
          <motion.div key={busy ? "busy" : "done"} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
            <div className="card p-6">
              <p className="mb-3 text-sm text-muted">Answer</p>
              {busy && <div className="space-y-2">{[90, 100, 75].map((w, i) => <div key={i} className="h-4 animate-pulse rounded bg-white/5" style={{ width: `${w}%` }} />)}<p className="pt-2 text-sm text-muted">Searching ten papers, reranking passages, writing a cited answer…</p></div>}
              {error && <p className="text-red-400">{error}</p>}
              {data && (
                <>
                  <Formatted text={data.answer} onCite={cite} active={active} />
                  <p className="mt-5 font-mono text-xs text-muted">{data.stages.join(" → ")} · {data.timings_ms?.total ?? "?"} ms{data.cached ? " (cached)" : ""}{!data.grounded && <span className="text-accent"> · no citations; treat with care</span>}</p>
                </>
              )}
            </div>
            {data && (
              <div className="space-y-3">
                <p className="text-sm text-muted">Sources</p>
                {data.sources.length ? data.sources.map((s) => (
                  <article id={`src-${s.n}`} key={s.n} onClick={() => setActive(s.n)}
                    className={`card cursor-pointer p-4 transition ${active === s.n ? "border-accent/60" : ""} ${used.has(s.n) ? "" : "opacity-55"}`}>
                    <p className="font-medium"><span className="mr-2 text-accent">{s.n}</span>{s.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{s.authors} {s.year ?? ""} · page {s.page}{s.section ? ` · ${s.section}` : ""}
                      {s.url && <> · <a href={s.url} target="_blank" rel="noopener" className="text-ink underline decoration-accent underline-offset-2">open page {s.page}</a></>}</p>
                    <p className="mt-2 line-clamp-4 text-sm text-muted">{s.snippet}</p>
                  </article>
                )) : <p className="text-sm text-muted">No passages matched.</p>}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
