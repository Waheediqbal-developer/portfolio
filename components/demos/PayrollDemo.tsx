"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/* eslint-disable @typescript-eslint/no-explicit-any */
const API = "/api/payroll";
const KEY = "nimbus-payroll-v2";
const pkr = (n: number) => "PKR " + Number(n).toLocaleString("en-US");
const initials = (n: string) => n.split(" ").map((p) => p[0]).join("").slice(0, 2);
const MONTH: Record<string, string> = { Jan: "January", Feb: "February", Mar: "March", Apr: "April", May: "May", Jun: "June", Jul: "July", Aug: "August", Sep: "September", Oct: "October", Nov: "November", Dec: "December" };
const TITLES: Record<string, string> = {
  duplicate_task: "Task logged twice", already_paid: "Already paid in an earlier run", unusual_minutes: "Unusually long task",
  bad_approval_date: "Approval date isn't a valid date", missing_status: "Task without a status", approval_before_task: "Approved before the task date",
  missing_minutes: "Task without minutes", no_account: "No work account assigned",
};

type Issue = { title?: string; detail?: string; done?: boolean; blocking?: boolean; acts?: [string, string, string][]; note?: string };

function loadCtx() { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } }
function saveCtx(c: any) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* private mode */ } }

export default function PayrollDemo() {
  const ctx = useRef<any>({});
  const [state, setState] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [approval, setApproval] = useState<any>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [chat, setChat] = useState<{ role: string; html: string; used?: string }[]>([]);
  const [asking, setAsking] = useState(false);
  const [q, setQ] = useState("");

  const call = useCallback(async (path: string, body: any = {}) => {
    const r = await fetch(`${API}/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ctx: ctx.current, ...body }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(typeof d.detail === "string" ? d.detail : `Something went wrong (${r.status}).`);
    if (d.ctx) { ctx.current = d.ctx; saveCtx(d.ctx); }
    return d;
  }, []);

  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 3200); };

  const start = useCallback(async (fresh: boolean) => {
    ctx.current = fresh ? {} : loadCtx();
    setOpenRow(null); setApproval(null); setChat([]);
    try {
      const s = await call("state"); setState(s); setError(null);
      if (s.pending?.length) { const a = await call("prepare", { employees: s.pending[0].employees }); if (a.approval_id) setApproval(a); }
    } catch (e) { setError((e as Error).message); }
  }, [call]);

  useEffect(() => { start(false); }, [start]);

  async function decide(id: string, decision: string) {
    try { setState(await call("decide", { ids: [id], decision })); } catch (e) { flash((e as Error).message); }
  }

  async function prepare(emps: string[]) {
    setPending(true);
    try { const a = await call("prepare", { employees: emps }); if (a.error) throw new Error(a.error); setApproval(a); } catch (e) { flash((e as Error).message); }
    setPending(false);
  }

  async function approve() {
    setPending(true);
    try {
      const r = await call("approve", { approval_id: approval.approval_id });
      setApproval(null); setState(r);
      const n = r.result.committed.length, m = r.result.emails_sent_to.length;
      flash(`Paid ${n} ${n > 1 ? "people" : "person"} and sent ${m} email${m > 1 ? "s" : ""}.`);
    } catch (e) { flash((e as Error).message); }
    setPending(false);
  }

  async function cancel() { setApproval(null); try { setState(await call("reject", { approval_id: approval.approval_id })); } catch { /* ignore */ } }

  async function openFile(name: string) {
    const r = await fetch(`${API}/file`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ctx: ctx.current, kind: "invoice", name }) });
    if (r.ok) window.open(URL.createObjectURL(await r.blob()), "_blank", "noopener"); else flash("That file isn't available.");
  }

  async function ask(text: string) {
    const question = text.trim();
    if (question.length < 2 || asking) return;
    setChat((c) => [...c, { role: "user", html: esc(question) }]); setQ(""); setAsking(true);
    try {
      const r = await call("chat", { message: question });
      setChat((c) => [...c, { role: "bot", html: md(r.answer), used: [...new Set((r.steps || []).map((s: any) => s.tool.replace(/_/g, " ")))].join(", ") }]);
      setState(await call("state"));
      if (r.approval) setApproval(r.approval);
    } catch (e) { setChat((c) => [...c, { role: "bot", html: `<p class="text-muted">${esc((e as Error).message)}</p>` }]); }
    setAsking(false);
  }

  if (error) return <div className="card p-8 text-muted">The payroll demo couldn&apos;t load: {error} <button onClick={() => start(true)} className="ml-2 underline">Try again</button></div>;
  if (!state) return <div className="card p-10"><div className="space-y-3">{[1, 2, 3, 4].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-white/[0.03]" />)}</div><p className="mt-4 text-sm text-muted">Checking the team&apos;s sheets against the client&apos;s reports…</p></div>;

  const d = state.draft;
  const paid: string[] = (state.ctx?.paid || []).flat();
  const ready = d.lines.filter((l: any) => l.status === "ready");
  const pm = d.period.match(/(\d+) (\w+) - (\d+) (\w+) (\d{4})/);
  const title = pm ? (pm[2] === pm[4] ? `${+pm[1]}–${+pm[3]} ${MONTH[pm[2]]} pay run` : `${d.period} pay run`) : `${d.period} pay run`;

  function issuesFor(line: any): Issue[] {
    const out: Issue[] = [];
    const acc = new Set(d.accepted_findings), capped = new Set(state.capped || []);
    const orig: Record<string, any> = Object.fromEntries(state.verify.client_comparison.map((r: any) => [r.id, r]));
    for (const w of line.client_windows) {
      const o = orig[w.id] || {};
      if (w.state === "matches" && o.matches) continue;
      const shared = w.shared_with.length ? ` (shared with ${w.shared_with.join(", ")})` : "";
      if (w.state === "matches") { out.push({ title: "Hours now match the client", detail: `${w.window}, after your decisions.`, done: true }); continue; }
      const asLogged = Math.abs((o.sheet_hours_as_logged ?? w.sheet_hours) - w.sheet_hours) < 0.005;
      const longs = state.verify.findings.filter((f: any) => f.kind === "unusual_minutes" && f.employee === line.employee && !capped.has(f.id));
      const longH = longs.reduce((s: number, f: any) => s + f.hours_effect, 0);
      const why = longs.length && Math.abs(longH - w.difference_hours) < 0.06 ? " The unusually long task below accounts for this."
        : asLogged && (o.likely_explanation || []).length ? ` ${o.likely_explanation[0]}` : !asLogged ? " Held tasks are already left out; the rest is likely work the client hasn't approved." : "";
      out.push({ title: `Hours don't match the client (${w.difference_hours > 0 ? "+" : ""}${w.difference_hours} h)`,
        detail: `${w.window}, account ${w.account}${shared}: the client approved ${w.client_hours} h, the sheet says ${w.sheet_hours} h.${why}`,
        done: w.state === "accepted", blocking: w.state === "open", acts: [[w.state === "accepted" ? "Undo" : "Accept", w.id, w.state === "accepted" ? "undo" : "accept"]] });
    }
    for (const f of state.verify.findings.filter((f: any) => f.employee === line.employee && f.severity !== "info")) {
      const isAcc = acc.has(f.id), isCap = capped.has(f.id), held = ["duplicate_task", "already_paid"].includes(f.kind);
      let acts: [string, string, string][] = [];
      if (f.kind === "unusual_minutes") acts = [[isCap ? "Undo" : "Pay usual length", f.id, isCap ? "undo" : "pay_usual_minutes"]];
      else if (held) acts = [[isAcc ? "Hold again" : "Pay anyway", f.id, isAcc ? "undo" : "accept"]];
      if (!acts.length) { out.push({ note: `${TITLES[f.kind] || f.kind}: ${f.message}` }); continue; }
      out.push({ title: (TITLES[f.kind] || f.kind) + (held && !isAcc ? ", held back" : ""), detail: f.message, done: isAcc || isCap, acts });
    }
    return out;
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <section className="card overflow-hidden" aria-label="Pay run">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line px-6 py-5">
          <div><h3 className="text-lg font-semibold">{title}</h3><p className="text-sm text-muted">{d.lines.length + paid.length} employees · {state.inbox.reports_for_our_accounts.length} client reports checked</p></div>
          <div className="text-right"><p className="text-2xl font-semibold tracking-tight">{pkr(d.totals.net_pkr)}</p><p className="text-xs text-muted">{d.lines.length ? `${d.totals.hours} h still to pay` : "everyone is paid"}</p></div>
        </div>
        {d.lines.map((l: any) => {
          const all = issuesFor(l), issues = all.filter((i) => !i.note), notes = all.filter((i) => i.note);
          const todo = issues.filter((i) => i.blocking).length + (l.status === "ready" ? 0 : issues.filter((i) => !i.done && !i.blocking && i.title?.startsWith("Unusually")).length);
          const open = openRow === l.employee;
          return (
            <div key={l.employee} className="border-b border-line">
              <button onClick={() => setOpenRow(open ? null : l.employee)} aria-expanded={open} className="grid w-full grid-cols-[36px_1fr_auto] items-center gap-4 px-6 py-3.5 text-left transition hover:bg-white/[0.025] sm:grid-cols-[36px_1fr_auto_auto_110px]">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.06] text-xs font-semibold">{initials(l.employee)}</span>
                <span><span className="block font-medium">{l.employee}</span><span className="text-xs text-muted">{l.project} · {l.usd_per_hour} USD/h</span></span>
                <span className="hidden text-sm text-muted sm:block">{l.hours} h</span>
                <span className="text-right font-medium">{pkr(l.net_pkr)}</span>
                <span className={`col-start-2 justify-self-start rounded-full px-2.5 py-1 text-xs font-medium sm:col-start-auto sm:justify-self-end ${l.status === "ready" ? "bg-[rgba(79,209,197,0.12)] text-ok" : "bg-accent-soft text-accent"}`}>{l.status === "ready" ? "Ready" : `${Math.max(todo, 1)} to review`}</span>
              </button>
              <AnimatePresence initial={false}>
                {open && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                    <div className="px-6 pb-5 sm:pl-[76px]">
                      {issues.length ? issues.map((i, k) => (
                        <div key={k} className="flex flex-col gap-2 border-t border-dashed border-line py-3 first:border-0 sm:flex-row sm:justify-between">
                          <div><p className={`font-medium ${i.done ? "text-muted line-through decoration-white/20" : ""}`}>{i.title}</p><p className="mt-0.5 max-w-xl text-sm text-muted">{i.detail}</p></div>
                          <div className="flex shrink-0 gap-1.5 self-start">{i.acts?.map(([t, id, dec]) => <button key={t} onClick={() => decide(id, dec)} className="rounded-lg border border-line px-2.5 py-1 text-xs font-medium transition hover:border-muted">{t}</button>)}</div>
                        </div>
                      )) : <p className="py-2 text-sm text-muted">{l.tasks} approved tasks, all matching the client&apos;s report.</p>}
                      {notes.length > 0 && <details className="border-t border-dashed border-line pt-3 text-sm text-muted"><summary className="cursor-pointer">{notes.length} note{notes.length > 1 ? "s" : ""} for the sheet</summary>{notes.map((n, k) => <p key={k} className="mt-1.5">{n.note}</p>)}</details>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
        {paid.map((n) => (
          <div key={n} className="grid grid-cols-[36px_1fr_auto] items-center gap-4 border-b border-line px-6 py-3.5 opacity-60">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.06] text-xs font-semibold">{initials(n)}</span>
            <span><span className="block font-medium">{n}</span><span className="text-xs text-muted">Paid and emailed</span></span>
            <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-xs text-muted">Paid</span>
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <p className="text-sm text-muted">{!d.lines.length ? "All done." : ready.length ? `${ready.map((l: any) => l.employee.split(" ")[0]).join(" and ")} ${ready.length > 1 ? "are" : "is"} ready.` : "Open a row to see what needs a decision."}</p>
          <div className="flex gap-2">
            <button onClick={() => start(true)} className="rounded-xl border border-line px-4 py-2 text-sm transition hover:border-muted">Start over</button>
            <button disabled={!ready.length || pending} onClick={() => prepare(ready.map((l: any) => l.employee))} className="rounded-xl bg-ink px-4 py-2 text-sm font-medium text-bg transition hover:bg-white disabled:bg-white/15 disabled:text-muted">
              {ready.length ? `Prepare ${ready.length} payment${ready.length > 1 ? "s" : ""}` : "Prepare payments"}
            </button>
          </div>
        </div>
      </section>

      <aside className="card flex max-h-[640px] flex-col overflow-hidden" aria-label="Ask the payroll agent">
        <div className="border-b border-line px-5 py-4"><p className="font-semibold">Ask the agent</p><p className="text-xs text-muted">It answers from the sheets and reports through tools, and can prepare payments for your approval.</p></div>
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {chat.length === 0 && ["What's blocking this pay run?", "Why doesn't Omar match the client?", "Was anyone ever paid twice?"].map((s) => (
            <button key={s} onClick={() => ask(s)} className="block w-full rounded-xl border border-line px-3.5 py-2.5 text-left text-sm transition hover:border-accent/50">{s}</button>
          ))}
          {chat.map((m, i) => (
            <div key={i} className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed ${m.role === "user" ? "ml-auto rounded-br-md bg-ink text-bg" : "rounded-bl-md bg-white/[0.05] [&_li]:ml-4 [&_li]:list-disc [&_p]:my-1"}`}>
              <div dangerouslySetInnerHTML={{ __html: m.html }} />
              {m.used && <p className="mt-1 text-[11px] text-muted">Checked: {m.used}</p>}
            </div>
          ))}
          {asking && <p className="text-sm text-muted">Checking the sheets…</p>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2 border-t border-line p-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={600} placeholder="Ask about this pay run" aria-label="Question" className="flex-1 rounded-xl border border-line bg-bg px-3.5 py-2 text-sm outline-none focus:border-accent/60" />
          <button disabled={asking} className="rounded-xl bg-accent px-4 text-sm font-semibold text-[#111] disabled:opacity-50">Ask</button>
        </form>
      </aside>

      <AnimatePresence>
        {approval && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Approve payments">
            <motion.div initial={{ y: 16, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 16, scale: 0.98 }} className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-panel">
              <div className="max-h-[65vh] overflow-y-auto p-6">
                <h3 className="text-lg font-semibold">Approve {approval.payments.length} payment{approval.payments.length > 1 ? "s" : ""}</h3>
                <p className="mt-1 text-sm text-muted">This writes the pay run to the sheets, marks each task as paid and emails each employee their statement.</p>
                <div className="mt-4">
                  {approval.payments.map((p: any) => (
                    <div key={p.employee} className="flex justify-between border-t border-line py-3"><div><p className="font-medium">{p.employee}</p><p className="text-xs text-muted">{p.tasks} tasks · {p.hours} h × {p.usd_per_hour} USD</p></div><p className="font-semibold">{pkr(p.net_pkr)}</p></div>
                  ))}
                </div>
                {approval.emails.map((m: any) => (
                  <details key={m.to} className="mt-2 text-sm"><summary className="cursor-pointer text-muted">Email to {m.to}</summary>
                    <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-bg p-3 font-sans text-[13px] text-muted">{m.body}</pre>
                    {m.attachment && <button onClick={() => openFile(m.attachment)} className="mt-2 rounded-lg border border-line px-2.5 py-1 text-xs">Open statement PDF</button>}
                  </details>
                ))}
              </div>
              <div className="flex justify-end gap-2 border-t border-line bg-bg/50 px-6 py-4">
                <button onClick={cancel} className="rounded-xl border border-line px-4 py-2 text-sm">Cancel</button>
                <button onClick={approve} disabled={pending} className="rounded-xl bg-ok px-4 py-2 text-sm font-semibold text-[#062521] disabled:opacity-60">Approve and pay {pkr(approval.total_pkr)}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {toast && <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-bg" role="status">{toast}</motion.div>}
      </AnimatePresence>
    </div>
  );
}

function esc(s: string) { return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!)); }
function md(t: string) {
  const lines = esc(t || "").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, "$1<em>$2</em>").replace(/`([^`]+)`/g, "$1").split("\n");
  let html = "", list = false;
  for (const l of lines) {
    const m = l.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)/);
    if (m) { if (!list) { html += "<ul>"; list = true; } html += `<li>${m[1]}</li>`; continue; }
    if (list) { html += "</ul>"; list = false; }
    if (l.trim() && !/^\s*\|?[-:| ]+\|?\s*$/.test(l)) html += `<p>${l.replace(/^#+\s*/, "")}</p>`;
  }
  return html + (list ? "</ul>" : "");
}
