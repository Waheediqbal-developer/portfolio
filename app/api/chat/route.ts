// Proxies chat questions to the Ask Waheed RAG service, so the browser never needs CORS.
const UPSTREAM = process.env.ASK_WAHEED_URL || "https://ask-waheed.vercel.app";

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return Response.json({ detail: "Bad request." }, { status: 400 }); }
  const { message, history } = (body ?? {}) as { message?: string; history?: unknown[] };
  if (typeof message !== "string" || message.trim().length < 2 || message.length > 500) {
    return Response.json({ detail: "Ask a question between 2 and 500 characters." }, { status: 400 });
  }
  try {
    const r = await fetch(`${UPSTREAM}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forwarded-For": req.headers.get("x-forwarded-for") ?? "" },
      body: JSON.stringify({ message, history: Array.isArray(history) ? history.slice(-6) : [] }),
      signal: AbortSignal.timeout(45000),
    });
    const data = await r.json().catch(() => ({}));
    return Response.json(data, { status: r.status });
  } catch {
    return Response.json({ detail: "The assistant couldn't be reached." }, { status: 502 });
  }
}
