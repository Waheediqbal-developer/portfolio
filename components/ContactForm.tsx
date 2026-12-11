"use client";
import { useState } from "react";
import { services } from "@/data/content";
import { track } from "@vercel/analytics";

type State = { kind: "idle" | "sending" | "sent" | "error"; text?: string };

export default function ContactForm() {
  const [st, setSt] = useState<State>({ kind: "idle" });
  const input = "w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-[15px] outline-none transition placeholder:text-muted/70 focus:border-accent/60";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setSt({ kind: "sending" });
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "The message couldn't be sent.");
      form.reset(); setSt({ kind: "sent" }); track("contact_form_sent");
    } catch (err) { setSt({ kind: "error", text: (err as Error).message }); }
  }

  if (st.kind === "sent") return (
    <div className="card grid h-full place-items-center p-8 text-center">
      <div><p className="text-lg font-semibold">Message sent.</p><p className="mt-1 text-muted">Thanks. I'll reply to your email, usually within a day.</p>
        <button onClick={() => setSt({ kind: "idle" })} className="mt-5 rounded-lg border border-line px-4 py-2 text-sm transition hover:border-muted">Send another message</button></div>
    </div>
  );

  return (
    <form onSubmit={submit} className="card grid gap-4 p-6 sm:grid-cols-2" noValidate={false}>
      <label className="grid gap-1.5 text-sm"><span className="text-muted">Name</span><input name="name" required minLength={2} maxLength={100} autoComplete="name" className={input} /></label>
      <label className="grid gap-1.5 text-sm"><span className="text-muted">Work email</span><input name="email" type="email" required maxLength={200} autoComplete="email" className={input} /></label>
      <label className="grid gap-1.5 text-sm"><span className="text-muted">Company <span className="text-muted/60">(optional)</span></span><input name="company" maxLength={120} autoComplete="organization" className={input} /></label>
      <label className="grid gap-1.5 text-sm"><span className="text-muted">Reason</span>
        <select name="reason" className={input} defaultValue={services[3].title}>{services.map((s) => <option key={s.title}>{s.title}</option>)}</select>
      </label>
      <label className="grid gap-1.5 text-sm sm:col-span-2"><span className="text-muted">Message</span><textarea name="message" required minLength={10} maxLength={3000} rows={5} className={`${input} resize-y`} /></label>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={st.kind === "sending"} className="rounded-xl bg-accent px-5 py-2.5 font-semibold text-[#111] transition hover:brightness-110 disabled:opacity-60">{st.kind === "sending" ? "Sending…" : "Send message"}</button>
        {st.kind === "error" && <p role="alert" className="text-sm text-red-400">{st.text}</p>}
        {st.kind !== "error" && <p className="text-xs text-muted">Your details are only used to reply to you.</p>}
      </div>
    </form>
  );
}
