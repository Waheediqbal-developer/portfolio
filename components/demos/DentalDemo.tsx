"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { draw, loadModel, run, toothColor, toothName, type Result } from "@/lib/dental";

const EXAMPLES = [
  { src: "/demos/dental/xray-150.jpg", label: "Full set of teeth" },
  { src: "/demos/dental/xray-108.jpg", label: "Fillings and root canals" },
  { src: "/demos/dental/xray-22.jpg", label: "Several missing teeth" },
];
const ROWS = [[18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28], [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]];

export default function DentalDemo() {
  const [status, setStatus] = useState<{ text: string; ready: boolean; error?: boolean }>({ text: "Loading the model…", ready: false });
  const [progress, setProgress] = useState(0);
  const [conf, setConf] = useState(0.25);
  const [masks, setMasks] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [active, setActive] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [drag, setDrag] = useState(false);
  const img = useRef<HTMLImageElement | null>(null);
  const cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    loadModel((p, cached) => { setProgress(p); setStatus({ text: cached ? "Loading the model from your browser…" : `Downloading the model (21 MB, first visit only)… ${Math.round(p * 100)}%`, ready: false }); })
      .then(() => setStatus({ text: "Model ready. Pick an X-ray.", ready: true }))
      .catch((e) => setStatus({ text: `${e.message} Reload to try again.`, ready: false, error: true }));
  }, []);

  const analyse = useCallback(async (image: HTMLImageElement, c: number) => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 30));
    try { setRes(await run(image, c)); } catch (e) { setStatus({ text: (e as Error).message, ready: true, error: true }); }
    setBusy(false);
  }, []);

  const open = useCallback((src: string, key: string) => {
    const im = new Image();
    im.onload = () => { img.current = im; setActive(key); analyse(im, conf); };
    im.onerror = () => setStatus({ text: "That file isn't an image this browser can open.", ready: true, error: true });
    im.src = src;
  }, [analyse, conf]);

  useEffect(() => { if (res && img.current && cv.current) draw(cv.current, img.current, res, masks, numbers); }, [res, masks, numbers]);

  const byFdi = useMemo(() => {
    const m: Record<number, number[]> = {};
    res?.dets.forEach((d) => (m[d.fdi] ||= []).push(d.score));
    return m;
  }, [res]);
  const found = Object.keys(byFdi).length;
  const dups = Object.entries(byFdi).filter(([, v]) => v.length > 1).map(([k]) => k);
  const missing = ROWS.flat().filter((f) => !byFdi[f]).sort((a, b) => a - b);

  const onFile = (f?: File | null) => { if (f) open(URL.createObjectURL(f), "upload"); };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="card overflow-hidden">
        <div className={`relative grid min-h-[320px] place-items-center bg-[#05080e] ${drag ? "outline-2 -outline-offset-8 outline-dashed outline-accent" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files?.[0]); }}>
          {res ? (
            <canvas ref={cv} className="block h-auto w-full" aria-label="X-ray with detected teeth" />
          ) : (
            <div className="px-6 py-14 text-center">
              <p className="text-lg font-medium">Drop a panoramic dental X-ray here</p>
              <p className="mt-1 text-sm text-muted">or try one of the test-set examples below. Nothing is uploaded: the model runs in your browser.</p>
            </div>
          )}
          {busy && <div className="absolute inset-0 grid place-items-center bg-black/40 text-sm backdrop-blur-[2px]">Finding teeth…</div>}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line p-4">
          {EXAMPLES.map((e) => (
            <button key={e.src} disabled={!status.ready || busy} onClick={() => open(e.src, e.src)}
              className={`rounded-full border px-3.5 py-1.5 text-sm transition disabled:cursor-wait disabled:opacity-40 ${active === e.src ? "border-accent bg-accent-soft text-ink" : "border-line text-muted hover:border-muted hover:text-ink"}`}>{e.label}</button>
          ))}
          <label className={`ml-auto cursor-pointer rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-bg transition hover:bg-white ${!status.ready ? "pointer-events-none opacity-40" : ""}`}>
            Upload your own
            <input type="file" accept="image/*" className="sr-only" disabled={!status.ready} onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
        </div>
      </div>

      <aside className="card flex flex-col gap-5 p-5">
        <div>
          <p className={`text-sm ${status.error ? "text-red-400" : status.ready ? "text-ok" : "text-muted"}`}>{status.text}</p>
          {!status.ready && !status.error && (
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/5"><motion.div className="h-full bg-accent" animate={{ width: `${progress * 100}%` }} /></div>
          )}
        </div>
        <div className="space-y-3 text-sm">
          <label className="flex items-center gap-3">Confidence
            <input type="range" min={0.1} max={0.9} step={0.05} value={conf} className="flex-1 accent-[#ffb224]"
              onChange={(e) => setConf(Number(e.target.value))} onMouseUp={() => img.current && analyse(img.current, conf)} onTouchEnd={() => img.current && analyse(img.current, conf)} onKeyUp={() => img.current && analyse(img.current, conf)} />
            <span className="w-9 text-right font-mono text-muted">{conf.toFixed(2)}</span>
          </label>
          <label className="flex items-center gap-2.5"><input type="checkbox" checked={masks} onChange={(e) => setMasks(e.target.checked)} className="accent-[#ffb224]" /> Tooth outlines</label>
          <label className="flex items-center gap-2.5"><input type="checkbox" checked={numbers} onChange={(e) => setNumbers(e.target.checked)} className="accent-[#ffb224]" /> FDI numbers</label>
        </div>
        {res && (
          <div className="space-y-3 border-t border-line pt-4">
            <div className="flex justify-between text-[11px] text-muted"><span>patient&apos;s right</span><span>patient&apos;s left</span></div>
            {ROWS.map((row, r) => (
              <div key={r} className="grid grid-cols-16 gap-[3px]" style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}>
                {row.map((f, i) => {
                  const hit = byFdi[f];
                  return (
                    <span key={f} title={`${f}: ${toothName(f)}${hit ? ` (confidence ${Math.max(...hit).toFixed(2)})` : ", not detected"}`}
                      className={`rounded-[4px] py-1 text-center text-[9.5px] font-semibold ${i === 7 ? "mr-[3px]" : ""} ${hit ? "text-white" : "border border-dashed border-line text-muted"} ${hit && hit.length > 1 ? "outline outline-2 outline-accent" : ""}`}
                      style={hit ? { background: toothColor(f) } : undefined}>{f}</span>
                  );
                })}
              </div>
            ))}
            <p className="text-sm"><strong>{found}</strong> of 32 tooth positions found · <span className="text-muted">{res.dets.length} teeth in {res.ms} ms</span></p>
            {missing.length > 0 && <p className="text-sm text-muted">Not detected: {missing.join(", ")}.</p>}
            {dups.length > 0 && <p className="text-sm text-accent">Number used twice: {dups.join(", ")}. The model&apos;s typical mistake is numbering a tooth as its neighbour next to a gap.</p>}
          </div>
        )}
        <p className="mt-auto border-t border-line pt-4 text-xs leading-relaxed text-muted">Research demo, not a medical device. Model: YOLO26s-seg trained on the Humans in the Loop dataset (CC0) over radiographs by López et al. (CC BY 4.0).</p>
      </aside>
    </div>
  );
}
