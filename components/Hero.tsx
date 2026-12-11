"use client";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { profile, stats } from "@/data/content";
import { ArrowIcon, GitHubIcon, LinkedInIcon, HFIcon } from "./Icons";

const EASE = [0.22, 1, 0.36, 1] as const;

/* Landmarks in the photo's own pixel space (900 x 944), so the overlay lines up at any size. */
const W = 900, H = 944;
const FACE = { x: 286, y: 22, w: 324, h: 438 };
const POINTS: [number, number][] = [[392, 215], [508, 215], [448, 268], [410, 322], [450, 330], [490, 322], [448, 436]];
const MESH: [number, number][] = [[0, 1], [0, 2], [1, 2], [2, 3], [2, 5], [3, 4], [4, 5], [3, 6], [5, 6]];

function DetectionPortrait() {
  const reduce = useReducedMotion();
  const t = (d: number) => (reduce ? { duration: 0 } : { duration: 0.7, delay: d, ease: EASE });
  const corner = (x: number, y: number, dx: number, dy: number) => `M${x + dx * 46},${y} L${x},${y} L${x},${y + dy * 46}`;
  const { x, y, w, h } = FACE;

  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      {/* backlight */}
      <div className="absolute inset-x-6 bottom-0 top-16 rounded-[28px] bg-[radial-gradient(60%_55%_at_50%_45%,rgba(255,178,36,0.22),transparent_70%)] blur-2xl" aria-hidden />
      <div className="card relative overflow-hidden rounded-[28px] px-6 pt-8">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-70" aria-hidden />
        <div className="relative aspect-[900/944]">
          <Image src="/img/waheed-v2.webp" alt="Portrait of Waheed Iqbal" fill priority sizes="(max-width: 768px) 90vw, 460px" className="object-contain object-bottom" />
          <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
            {/* face box: corners draw in, then a label */}
            {[corner(x, y, 1, 1), corner(x + w, y, -1, 1), corner(x, y + h, 1, -1), corner(x + w, y + h, -1, -1)].map((d, i) => (
              <motion.path key={i} d={d} fill="none" stroke="#ffb224" strokeWidth="5" strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={t(0.5 + i * 0.08)} />
            ))}
            <motion.rect x={x} y={y} width={w} height={h} rx="6" fill="none" stroke="#ffb224" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="6 8"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t(1.0)} />
            {/* landmark mesh */}
            {MESH.map(([a, b], i) => (
              <motion.line key={i} x1={POINTS[a][0]} y1={POINTS[a][1]} x2={POINTS[b][0]} y2={POINTS[b][1]} stroke="#4fd1c5" strokeOpacity="0.55" strokeWidth="1.5"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={t(1.25 + i * 0.04)} />
            ))}
            {POINTS.map(([px, py], i) => (
              <motion.circle key={i} cx={px} cy={py} r="5" fill="#4fd1c5"
                initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={reduce ? { duration: 0 } : { delay: 1.15 + i * 0.06, type: "spring", stiffness: 400, damping: 18 }}
                style={{ transformOrigin: `${px}px ${py}px` }} />
            ))}
            {/* scan line sweeps once */}
            {!reduce && (
              <motion.rect x="0" width="900" height="70" fill="url(#scan)" initial={{ y: -80, opacity: 0 }} animate={{ y: [-80, H], opacity: [0, 1, 1, 0] }}
                transition={{ duration: 1.8, delay: 0.2, ease: "easeInOut" }} />
            )}
            <defs>
              <linearGradient id="scan" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#ffb224" stopOpacity="0" />
                <stop offset="1" stopColor="#ffb224" stopOpacity="0.28" />
              </linearGradient>
            </defs>
          </svg>
          {/* label tag, in HTML so it stays crisp */}
          <motion.div className="absolute flex items-center gap-2 rounded-md bg-accent px-2.5 py-1 font-mono text-[11px] font-semibold text-[#111] shadow-lg"
            style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, translateY: "-120%" }}
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={t(1.0)}>
            waheed_iqbal <span className="opacity-60">0.99</span>
          </motion.div>
        </div>
        <motion.div className="relative -mx-6 flex items-center justify-between border-t border-line bg-panel/90 px-5 py-3 font-mono text-[11px] text-muted backdrop-blur"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t(1.6)}>
          <span>{profile.location}</span>
          <span>onsite or remote</span>
        </motion.div>
      </div>
    </div>
  );
}

export default function Hero() {
  const reduce = useReducedMotion();
  // One orchestrated entrance: identity, headline, description, actions, then proof.
  const up = (d: number) => ({ initial: reduce ? false : { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.55, delay: d, ease: EASE } });
  const icon = "grid h-10 w-10 place-items-center rounded-xl border border-line text-muted transition hover:border-muted hover:text-ink";

  return (
    <section id="top" className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-16 pt-28 sm:px-8 md:grid-cols-[1.15fr_1fr] md:pt-36 lg:gap-20">
      <div>
        <motion.div {...up(0)} className="mb-6 flex flex-wrap items-center gap-3 text-sm">
          <span className="font-medium text-ink">{profile.name}</span>
          <span className="text-muted">{profile.role}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-ok/30 bg-[rgba(79,209,197,0.08)] px-2.5 py-1 text-xs font-medium text-ok">
            <span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" /><span className="relative h-1.5 w-1.5 rounded-full bg-ok" /></span>
            Open to work
          </span>
        </motion.div>
        <motion.h1 {...up(0.08)} className="balance text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[4.2rem]">
          I build AI that sees, reads and decides.
        </motion.h1>
        <motion.ul {...up(0.16)} className="mt-6 flex flex-wrap gap-2" aria-label="Focus areas">
          {["LLM applications", "AI agents", "Computer vision", "Evaluation"].map((t) => (
            <li key={t} className="rounded-lg border border-line bg-panel/60 px-3 py-1 text-sm text-ink/85">{t}</li>
          ))}
        </motion.ul>
        <motion.p {...up(0.22)} className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
          I build AI products with measured results, backed by LLM training and evaluation work at Turing and AI teaching at GIK Institute.
        </motion.p>
        <motion.div {...up(0.3)} className="mt-8 flex flex-wrap items-center gap-3">
          <a href="#projects" className="group inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 font-medium text-bg transition hover:bg-white">
            Explore projects <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
          <a href="/Waheed-Iqbal-Applied-AI-Engineer-CV.pdf" download data-track="cv_download" className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 font-medium text-[#111] transition hover:brightness-110">
            Download CV <span aria-hidden>↓</span>
          </a>
          <a href="#contact" className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel/60 px-5 py-3 font-medium transition hover:border-muted">Contact me</a>
        </motion.div>
        <motion.div {...up(0.36)} className="mt-5 flex flex-wrap items-center gap-2">
          <a href={profile.linkedin} target="_blank" rel="noopener" aria-label="LinkedIn" data-track="linkedin" className={icon}><LinkedInIcon /></a>
          <a href={profile.github} target="_blank" rel="noopener" aria-label="GitHub" data-track="github" className={icon}><GitHubIcon /></a>
          <a href={profile.huggingface} target="_blank" rel="noopener" aria-label="Hugging Face" className={icon}><HFIcon className="h-5 w-5" /></a>
          <button onClick={() => window.dispatchEvent(new Event("open-chat"))} className="ml-2 text-sm text-muted underline decoration-line underline-offset-4 transition hover:text-ink hover:decoration-ok">
            or ask my AI assistant about me
          </button>
        </motion.div>
        <motion.dl {...up(0.44)} className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-6">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="sr-only">{s.label}</dt>
              <dd className="text-2xl font-semibold tracking-tight">{s.value}</dd>
              <dd className="mt-1 text-sm leading-snug text-muted">{s.label}</dd>
            </div>
          ))}
        </motion.dl>
      </div>
      <motion.div initial={reduce ? false : { opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1, ease: EASE }}>
        <DetectionPortrait />
      </motion.div>
    </section>
  );
}
