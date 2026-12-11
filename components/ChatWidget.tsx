"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { track } from "@vercel/analytics";
import RobotFace from "./RobotFace";
import WalkingRobot from "./WalkingRobot";

type Msg = { role: "user" | "assistant"; content: string; sources?: string[]; error?: boolean };
const SUGGEST = ["What did Waheed do at Turing?", "Which computer vision models has he trained?", "How does the payroll agent avoid mistakes?"];
const FOLLOW = [...SUGGEST, "What does he teach at GIK Institute?", "How did PaperLens improve retrieval?", "Is he open to remote roles?", "What is his tech stack?", "How accurate is the tooth segmentation model?"];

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
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(Infinity); // characters of the newest answer revealed so far

  // Reveal the newest answer progressively, like it is being written.
  useEffect(() => {
    const last = msgs[msgs.length - 1];
    if (!last || last.role !== "assistant" || last.error || reduce) { setShown(Infinity); return; }
    setShown(0);
    const step = Math.max(3, Math.ceil(last.content.length / 90));
    const id = setInterval(() => setShown((n) => { if (n >= last.content.length) { clearInterval(id); return Infinity; } return n + step; }), 16);
    return () => clearInterval(id);
  }, [msgs, reduce]);
  const asked = new Set(msgs.filter((m) => m.role === "user").map((m) => m.content));
  const followUps = FOLLOW.filter((f) => !asked.has(f)).slice(0, 2);

  useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener("open-chat", h);
    return () => window.removeEventListener("open-chat", h);
  }, []);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 250); }, [open]);
  useEffect(() => { log.current?.scrollTo({ top: 1e6, behavior: "smooth" }); }, [msgs, busy, shown]);

  async function ask(text: string) {
    const question = text.trim();
    if (question.length < 2 || busy) return;
    const history = msgs.filter((m) => !m.error).slice(-6).map(({ role, content }) => ({ role, content }));
    setMsgs((m) => [...m, { role: "user", content: question }]);
    setQ(""); setBusy(true); track("chat_question");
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
            id="chat-launcher" onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-40 flex h-16 items-center gap-3 rounded-full border border-line bg-panel/90 px-2.5 sm:pl-3 sm:pr-5 text-[15px] font-medium shadow-[0_12px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl transition hover:border-accent/50">
            <span className="relative block h-11 w-11 shrink-0"><span className="absolute -right-0.5 top-0 z-20 h-3 w-3 rounded-full border-2 border-panel bg-ok" /></span><WalkingRobot />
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
              <div className="flex items-center gap-3"><RobotFace size={44} /><div><p className="font-semibold">Ask about Waheed</p><p className="text-xs text-muted">Answers come from my CV and projects, with sources.</p></div></div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-xl leading-none text-muted hover:text-ink" aria-label="Close">×</button>
            </div>
            <div ref={log} className="flex-1 space-y-3 overflow-y-auto px-5 py-4" aria-live="polite">
              {msgs.length === 0 && (
                <div className="space-y-2">
                  <p className="text-sm text-muted">Try one of these:</p>
                  {SUGGEST.map((s) => <button key={s} onClick={() => ask(s)} className="block w-full rounded-xl border border-line px-3.5 py-2.5 text-left text-sm transition hover:border-accent/50">{s}</button>)}
                </div>
              )}
              {msgs.map((m, i) => {
                const typing = i === msgs.length - 1 && shown !== Infinity;
                return (
                  <motion.div key={i} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
                    className={`max-w-[90%] space-y-1.5 rounded-2xl px-3.5 py-2.5 text-[14.5px] leading-relaxed ${m.role === "user" ? "ml-auto rounded-br-md bg-ink text-bg" : `rounded-bl-md bg-white/[0.05] ${m.error ? "text-muted" : ""}`}`}>
                    {m.role === "user" ? <p>{m.content}</p> : render(typing ? m.content.slice(0, shown) + " ▍" : m.content)}
                    {!typing && m.sources && m.sources.length > 0 && (
                      <details className="pt-1 text-xs text-muted">
                        <summary className="cursor-pointer select-none hover:text-ink">{m.sources.length} source{m.sources.length > 1 ? "s" : ""}</summary>
                        <ul className="mt-1.5 space-y-1">{m.sources.map((src) => <li key={src} className="rounded-md bg-white/[0.04] px-2 py-1">{src}</li>)}</ul>
                      </details>
                    )}
                  </motion.div>
                );
              })}
              {!busy && shown === Infinity && msgs.length > 0 && msgs[msgs.length - 1].role === "assistant" && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {followUps.map((f) => <button key={f} onClick={() => ask(f)} className="rounded-full border border-line px-3 py-1.5 text-left text-xs text-muted transition hover:border-accent/50 hover:text-ink">{f}</button>)}
                </div>
              )}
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
