import Link from "next/link";
import { achievements } from "@/data/content";
import { Reveal, SectionHead } from "./Reveal";

export default function Achievements() {
  return (
    <section id="achievements" aria-labelledby="achievements-title" className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
      <SectionHead id="achievements" title="Results I can point to." />
      <Reveal>
        <ul className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
          {achievements.map((a) => (
            <li key={a.value} className="bg-panel">
              <Link href={a.href} className="flex h-full flex-col gap-2 p-5 transition hover:bg-panel-2">
                <span className="text-2xl font-semibold tracking-tight text-ok">{a.value}</span>
                <span className="text-sm leading-snug text-muted">{a.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
