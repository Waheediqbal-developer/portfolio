import { achievements, experience, profile, projects } from "@/data/content";

/* The portfolio's current facts as markdown. Ask Waheed (the chatbot) loads this when it
   starts, so editing data/content.ts updates the chatbot's knowledge on the next deploy. */
export const dynamic = "force-static";

export function GET() {
  const lines: string[] = ["# Portfolio (latest)", ""];
  lines.push("## Contact and availability", `${profile.name}, ${profile.role}, based in ${profile.location}. ${profile.availability} Email ${profile.email}, WhatsApp ${profile.whatsapp}, LinkedIn ${profile.linkedin}, GitHub ${profile.github}. Portfolio https://waheed-iqbal.vercel.app, CV https://waheed-iqbal.vercel.app/Waheed-Iqbal-Applied-AI-Engineer-CV.pdf.`, "");
  for (const e of experience) lines.push(`## ${e.title}, ${e.org} (${e.when})`, ...e.points.map((p) => `- ${p}`), "");
  for (const p of projects) {
    lines.push(`## Project: ${p.title}`, `${p.tagline} Problem: ${p.problem} Built: ${p.built} Result: ${p.result} Stack: ${p.stack.join(", ")}.`);
    if (p.demo) lines.push(`Live demo: https://waheed-iqbal.vercel.app${p.demo}`);
    if (p.code) lines.push(`Code: ${p.code}`);
    lines.push("");
  }
  lines.push("## Achievements", ...achievements.map((a) => `- ${a.value}: ${a.text}`), "");
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
