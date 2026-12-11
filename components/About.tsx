import Image from "next/image";
import { about, education } from "@/data/content";
import { Reveal, SectionHead } from "./Reveal";

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <SectionHead id="about" title="Engineer first, teacher second, evaluator always." />
      <div className="grid gap-10 md:grid-cols-[1.4fr_1fr]">
        <Reveal className="space-y-5 text-lg leading-relaxed text-muted">
          {about.paragraphs.map((p) => <p key={p}>{p}</p>)}
          <figure className="!mt-8 overflow-hidden rounded-2xl border border-line">
            <div className="relative aspect-[5/3]">
              <Image src="/img/teaching.webp" alt="Waheed Iqbal speaking to students about generative AI" fill sizes="(max-width: 768px) 100vw, 640px" className="object-cover object-[50%_30%]" />
            </div>
            <figcaption className="border-t border-line bg-panel/80 px-4 py-2.5 text-sm text-muted">Teaching generative AI at GIK Institute</figcaption>
          </figure>
        </Reveal>
        <Reveal delay={0.1} className="card p-6">
          <dl className="space-y-4">
            {about.facts.map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5 border-b border-line pb-4 last:border-0 last:pb-0">
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <details className="group mt-5 border-t border-line pt-4 text-sm">
            <summary className="cursor-pointer list-none text-muted transition hover:text-ink">
              <span className="mr-1 inline-block transition group-open:rotate-90">›</span> Education and certifications
            </summary>
            <ul className="mt-3 space-y-2 text-muted">{education.map((e) => <li key={e}>{e}</li>)}</ul>
          </details>
        </Reveal>
      </div>
    </section>
  );
}
