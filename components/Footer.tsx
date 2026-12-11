import { profile } from "@/data/content";

export default function Footer() {
  return (
    <footer className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-10 text-sm text-muted sm:px-8">
      <p>© {new Date().getFullYear()} {profile.name}. Built with Next.js, Tailwind and Framer Motion.</p>
      <a href="/#top" className="hover:text-ink">Back to top ↑</a>
    </footer>
  );
}
