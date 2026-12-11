"use client";
import { useState } from "react";
import { profile, services } from "@/data/content";
import { SectionHead } from "./Reveal";
import ContactForm from "./ContactForm";
import { CopyIcon, GitHubIcon, HFIcon, LinkedInIcon, MailIcon, WhatsAppIcon } from "./Icons";

export default function Contact() {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(profile.email); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ } };
  const wa = (text: string) => `${profile.whatsappLink}?text=${encodeURIComponent(`Hi Waheed, ${text}`)}`;

  return (
    <section id="contact" aria-labelledby="contact-title" className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
      <SectionHead id="contact" title="Let's build something that works." intro="Hiring for an AI role, or have a problem AI could solve? I usually reply within a day." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        <div className="card flex flex-col gap-1 p-6">
          <div className="flex items-center justify-between gap-3 rounded-xl px-3 py-3 transition hover:bg-white/[0.03]">
            <a href={`mailto:${profile.email}`} className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"><MailIcon /></span>
              <span className="min-w-0"><span className="block text-xs text-muted">Email</span><span className="block truncate font-medium">{profile.email}</span></span></a>
            <button onClick={copy} className="shrink-0 rounded-lg border border-line p-2 text-muted transition hover:text-ink" aria-label="Copy email address">{copied ? <span className="text-xs text-ok">Copied</span> : <CopyIcon />}</button>
          </div>
          <a href={profile.whatsappLink} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-white/[0.03]">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-[rgba(79,209,197,0.12)] text-ok"><WhatsAppIcon /></span>
            <span><span className="block text-xs text-muted">WhatsApp</span><span className="font-medium">{profile.whatsapp}</span></span>
          </a>
          <div className="mt-3 border-t border-line px-3 pt-5">
            <p className="text-xs text-muted">Based in</p>
            <p className="font-medium">{profile.location} (GMT+5)</p>
            <p className="mt-1 text-sm text-muted">{profile.availability}</p>
          </div>
          <div className="mt-auto flex gap-2 px-3 pt-6">
            {[[profile.linkedin, "LinkedIn", <LinkedInIcon key="l" />], [profile.github, "GitHub", <GitHubIcon key="g" />], [profile.huggingface, "Hugging Face", <HFIcon key="h" />]].map(([href, label, icon]) => (
              <a key={label as string} href={href as string} target="_blank" rel="noopener" aria-label={label as string} className={`brand grid h-10 w-10 place-items-center rounded-lg border border-line text-muted ${label === "LinkedIn" ? "brand-linkedin" : label === "GitHub" ? "brand-github" : "brand-hf"}`}>{icon}</a>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-4 font-medium">Send me a message</p>
          <ContactForm />
          <p className="mt-4 text-sm text-muted">Prefer WhatsApp? {services.map((sv, i) => <span key={sv.title}>{i > 0 && " · "}<a href={wa(sv.ask)} target="_blank" rel="noopener" className="underline decoration-line underline-offset-4 hover:text-ink">{sv.title.toLowerCase()}</a></span>)}</p>
        </div>
      </div>
    </section>
  );
}
