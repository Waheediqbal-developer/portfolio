"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

type Msg = { role: "user" | "assistant"; content: string; sources?: string[]; error?: boolean };
const SUGGEST = ["What did Waheed do at Turing?", "Which computer vision models has he trained?", "How does the payroll agent avoid mistakes?"];

function render(t: string) {
  return t.split(/\n+/).filter(Boolean).map((line, i) => {
    const html = line.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!)).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    const li = /^\s*[-*•]\s+/.test(line);
    return <p key={i} className={li ? "pl-3 before:-ml-3 before:mr-1.5 before:content-['•']" : ""} dangerouslySetInnerHTML={{ __html: li ? html.replace(/^\s*[-*•]\s+/, "") : html }} />;
  });
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener("open-chat", h);
    return () => window.removeEventListener("open-chat", h);
  }, []);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 250); }, [open]);
  useEffect(() => { log.current?.scrollTo({ top: 1e6, behavior: "smooth" }); }, [msgs, busy]);

  async function ask(text: string) {
    const question = text.trim();
    if (question.length < 2 || busy) return;
    const history = msgs.filter((m) => !m.error).slice(-6).map(({ role, content }) => ({ role, content }));
    setMsgs((m) => [...m, { role: "user", content: question }]);
    setQ(""); setBusy(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: question, history }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.detail || "The assistant is busy. Try again in a moment.");
      setMsgs((m) => [...m, { role: "assistant", content: d.answer, sources: d.sources }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", content: `${(e as Error).message} You can also email waheed.src@gmail.com.`, error: true }]);
    } finally { setBusy(false); }
  }

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ delay: 0.4 }}
            onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full border border-line bg-panel/90 p-2.5 sm:py-2.5 sm:pl-3 sm:pr-4 text-sm font-medium shadow-[0_12px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl transition hover:border-accent/50">
            <span className="relative grid h-7 w-7 place-items-center rounded-full bg-accent text-[13px] font-bold text-[#111]">AI<span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-panel bg-ok" /></span>
            <span className="hidden sm:inline">Ask about me</span>
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.aside role="dialog" aria-label="Ask Waheed's AI assistant"
            initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.97 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 bottom-3 z-50 flex max-h-[min(640px,calc(100vh-24px))] flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[400px]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div><p className="font-semibold">Ask about Waheed</p><p className="text-xs text-muted">Answers come from my CV and projects, with sources.</p></div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-xl leading-none text-muted hover:text-ink" aria-label="Close">×</button>
            </div>
            <div ref={log} className="flex-1 space-y-3 overflow-y-auto px-5 py-4" aria-live="polite">
              {msgs.length === 0 && (
                <div className="space-y-2">
                  <p className="text-sm text-muted">Try one of these:</p>
                  {SUGGEST.map((s) => <button key={s} onClick={() => ask(s)} className="block w-full rounded-xl border border-line px-3.5 py-2.5 text-left text-sm transition hover:border-accent/50">{s}</button>)}
                </div>
              )}
              {msgs.map((m, i) => (
                <div key={i} className={`max-w-[90%] space-y-1.5 rounded-2xl px-3.5 py-2.5 text-[14.5px] leading-relaxed ${m.role === "user" ? "ml-auto rounded-br-md bg-ink text-bg" : `rounded-bl-md bg-white/[0.05] ${m.error ? "text-muted" : ""}`}`}>
                  {m.role === "user" ? <p>{m.content}</p> : render(m.content)}
                  {m.sources && m.sources.length > 0 && <p className="pt-1 text-xs text-muted">Sources: {m.sources.slice(0, 2).join("; ")}</p>}
                </div>
              ))}
              {busy && <div className="flex w-16 gap-1 rounded-2xl rounded-bl-md bg-white/[0.05] px-4 py-3.5">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${i * 120}ms` }} />)}</div>}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2 border-t border-line p-3">
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder="Ask a question" aria-label="Your question"
                className="flex-1 rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted focus:border-accent/60" />
              <button disabled={busy} className="rounded-xl bg-accent px-4 text-sm font-semibold text-[#111] transition disabled:opacity-50">Ask</button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
