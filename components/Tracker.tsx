"use client";
import { useEffect } from "react";
import { track } from "@vercel/analytics";

/* Counts clicks on anything marked data-track (CV downloads, demo opens, profile links). */
export default function Tracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-track]");
      if (el) track(el.dataset.track!, el.dataset.project ? { project: el.dataset.project } : undefined);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
