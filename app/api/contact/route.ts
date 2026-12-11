import { NextResponse } from "next/server";

/* Sends a contact-form message to Waheed by email through Resend.
   Needs RESEND_API_KEY in the Vercel project's environment variables. */
const TO = process.env.CONTACT_TO || "waheed.src@gmail.com";
const FROM = process.env.CONTACT_FROM || "Portfolio contact <onboarding@resend.dev>";
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now(), recent = (hits.get(ip) || []).filter((t) => now - t < 3_600_000);
  recent.push(now); hits.set(ip, recent);
  return recent.length > 5;
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const field = (k: string, max: number) => String(b[k] ?? "").trim().slice(0, max);
  const name = field("name", 100), email = field("email", 200), company = field("company", 120), reason = field("reason", 80), message = field("message", 3000);

  if (field("website", 200)) return NextResponse.json({ ok: true }); // honeypot: bots fill hidden fields
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.length < 10)
    return NextResponse.json({ error: "Please add your name, a valid email and a message of at least 10 characters." }, { status: 422 });

  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ error: "Too many messages from your connection. Please try again later or email me directly." }, { status: 429 });

  const key = process.env.RESEND_API_KEY;
  if (!key) return NextResponse.json({ error: `The form isn't connected yet. Please email ${TO} or use WhatsApp.` }, { status: 503 });

  const rows: [string, string][] = [["Name", name], ["Email", email], ["Company", company || "-"], ["Reason", reason || "-"]];
  const html = `<h2>New message from your portfolio</h2><table>${rows.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v)}</td></tr>`).join("")}</table><p style="white-space:pre-wrap">${esc(message)}</p>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [TO], reply_to: email, subject: `Portfolio: ${reason || "New message"} from ${name}`, html, text: `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${message}` }),
  });
  if (!r.ok) return NextResponse.json({ error: `The message couldn't be sent. Please email ${TO} instead.` }, { status: 502 });
  return NextResponse.json({ ok: true });
}
