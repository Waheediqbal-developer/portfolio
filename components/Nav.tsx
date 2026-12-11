"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { profile } from "@/data/content";
import { GitHubIcon, LinkedInIcon } from "./Icons";

const links = [
  ["projects", "Projects"], ["skills", "Skills"], ["experience", "Experience"], ["about", "About"], ["contact", "Contact"],
] as const;

export default function Nav() {
  const [active, setActive] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    links.forEach(([id]) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => { window.removeEventListener("scroll", onScroll); io.disconnect(); };
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${scrolled ? "border-b border-line bg-bg/75 backdrop-blur-xl" : "border-b border-transparent"}`}>
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8" aria-label="Main">
        <a href="/#top" className="group flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="relative grid h-7 w-7 place-items-center rounded-md border border-accent/60 text-[13px] text-accent">
            W
            <span className="absolute -left-px -top-px h-2 w-2 border-l-2 border-t-2 border-accent" aria-hidden />
            <span className="absolute -bottom-px -right-px h-2 w-2 border-b-2 border-r-2 border-accent" aria-hidden />
          </span>
          Waheed Iqbal
        </a>
        <div className="hidden items-center gap-1 md:flex">
          {links.map(([id, label]) => (
            <a key={id} href={`/#${id}`} className={`relative rounded-full px-3 py-1.5 text-sm transition-colors ${active === id ? "text-ink" : "text-muted hover:text-ink"}`}>
              {active === id && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-white/[0.06]" transition={{ type: "spring", bounce: 0.2, duration: 0.5 }} />}
              <span className="relative">{label}</span>
            </a>
          ))}
          <span className="mx-2 h-4 w-px bg-line" aria-hidden />
          <a href={profile.github} target="_blank" rel="noopener" className="brand brand-github rounded-lg border border-transparent p-2 text-muted" aria-label="GitHub"><GitHubIcon /></a>
          <a href={profile.linkedin} target="_blank" rel="noopener" className="brand brand-linkedin rounded-lg border border-transparent p-2 text-muted" aria-label="LinkedIn"><LinkedInIcon /></a>
        </div>
        <button className="rounded-lg p-2 text-muted md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="border-b border-line bg-bg/95 px-5 pb-5 backdrop-blur-xl md:hidden">
            {links.map(([id, label]) => (
              <a key={id} href={`/#${id}`} onClick={() => setOpen(false)} className="block border-t border-line py-3 text-muted first:border-t-0">{label}</a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
