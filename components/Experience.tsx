import { experience } from "@/data/content";
import { Reveal, SectionHead } from "./Reveal";

export default function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <SectionHead id="experience" title="Where I've done the work." />
      <div role="list" className="relative space-y-6 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-line md:before:left-[207px]">
        {experience.map((e, i) => (
          <Reveal key={e.title} delay={i * 0.06}>
            <div role="listitem" className="relative grid gap-3 pl-8 md:grid-cols-[180px_1fr] md:gap-12 md:pl-0">
              <span className={`absolute left-0 top-1.5 h-[15px] w-[15px] rounded-full border-2 md:left-[200px] ${i === 0 ? "border-accent bg-accent/30" : "border-line bg-bg"}`} aria-hidden />
              <p className="pt-0.5 text-sm text-muted md:text-right">{e.when}</p>
              <div className="card p-6 md:ml-6">
                <h3 className="text-lg font-semibold">{e.title}</h3>
                <p className="text-sm text-accent">{e.org}</p>
                <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-muted">
                  {e.points.map((p) => <li key={p} className="flex gap-3"><span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-muted/60" />{p}</li>)}
                </ul>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
