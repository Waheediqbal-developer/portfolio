"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PersonDetector } from "@/lib/people/detector";
import { Tracker, type Track } from "@/lib/people/tracker";
import { Analytics, feet, type Line, type Point, type Zone } from "@/lib/people/analytics";

/* Live people analytics in the browser: detect, track, count line crossings, watch zones.
   Video never leaves the visitor's device. */

export type Clip = { src: string; label: string; credit: string; creditUrl: string; line: Line | null; zones: Omit<Zone, "alertAfter">[] };
/* Free Pexels clips (see public/demos/people/CREDITS.md), each with a counting line and zones set for its scene. */
export const CLIPS: Clip[] = [
  {
    src: "/demos/people/mall-corridor.mp4", label: "Mall corridor", credit: "Anvar Tushakov", creditUrl: "https://www.pexels.com/video/people-shopping-inside-a-mall-4750083/",
    line: { a: { x: 0.15, y: 0.6 }, b: { x: 0.92, y: 0.6 } },
    zones: [{ id: "far", name: "Far corridor", poly: [{ x: 0.34, y: 0.1 }, { x: 0.74, y: 0.1 }, { x: 0.8, y: 0.42 }, { x: 0.3, y: 0.42 }] }],
  },
  {
    src: "/demos/people/airport-hall.mp4", label: "Airport hall", credit: "Taryn Elliott", creditUrl: "https://www.pexels.com/video/video-of-people-walking-around-airport-4684131/",
    line: { a: { x: 0.5, y: 0.72 }, b: { x: 0.5, y: 1 } },
    zones: [{ id: "queue", name: "Queue area", poly: [{ x: 0, y: 0.5 }, { x: 1, y: 0.5 }, { x: 1, y: 0.71 }, { x: 0, y: 0.71 }] }],
  },
  {
    src: "/demos/people/london-street.mp4", label: "London street", credit: "Martyn Day", creditUrl: "https://www.pexels.com/video/pedestrians-in-city-13617819/",
    line: null,
    zones: [
      { id: "pavement", name: "Pavement", poly: [{ x: 0, y: 0.62 }, { x: 0.44, y: 0.62 }, { x: 0.46, y: 1 }, { x: 0, y: 1 }] },
      { id: "road", name: "Road", poly: [{ x: 0.48, y: 0.62 }, { x: 0.57, y: 0.62 }, { x: 1, y: 0.93 }, { x: 1, y: 1 }, { x: 0.48, y: 1 }] },
    ],
  },
];

const DEFAULT_LINE: Line = { a: { x: 0.5, y: 0.25 }, b: { x: 0.5, y: 0.95 } };
const DEFAULT_ZONE: Omit<Zone, "alertAfter"> = { id: "z1", name: "Zone A", poly: [{ x: 0.08, y: 0.55 }, { x: 0.36, y: 0.55 }, { x: 0.36, y: 0.95 }, { x: 0.08, y: 0.95 }] };
const hue = (id: number) => (id * 67) % 360;
const fmt = (s: number) => (s < 60 ? `${s.toFixed(0)}s` : `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`);

type Mode = "none" | "line" | "zone";
type Stats = ReturnType<Analytics["update"]> & { inCount: number; outCount: number; ms: number; fps: number };

export default function PeopleDemo() {
  const video = useRef<HTMLVideoElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const det = useRef<PersonDetector | null>(null);
  const tracker = useRef(new Tracker());
  const an = useRef(new Analytics());
  const trails = useRef(new Map<number, Point[]>());
  const tracks = useRef<Track[]>([]);
  const running = useRef(false);
  const lastT = useRef(-1);
  const draft = useRef<Point[]>([]);
  const stream = useRef<MediaStream | null>(null);

  const [status, setStatus] = useState<{ text: string; ready: boolean; error?: boolean }>({ text: "Loading the person detector…", ready: false });
  const [progress, setProgress] = useState(0);
  const [source, setSource] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("none");
  const [show, setShow] = useState({ boxes: true, trails: true, heat: false });
  const [alertAfter, setAlertAfter] = useState(8);
  const [stats, setStats] = useState<Stats | null>(null);
  const [events, setEvents] = useState(an.current.events.slice(0, 8));
  const [draftLen, setDraftLen] = useState(0);
  const [credit, setCredit] = useState<{ name: string; url: string } | null>(null);
  const [autoStart, setAutoStart] = useState(false);
  const showRef = useRef(show); showRef.current = show;
  const statsRef = useRef<Stats | null>(null);
  const modeRef = useRef(mode); modeRef.current = mode;

  useEffect(() => {
    const d = new PersonDetector(); det.current = d;
    d.load((p) => { setProgress(p); setStatus({ text: `Downloading the person detector (5 MB, first visit only)… ${Math.round(p * 100)}%`, ready: false }); })
      .then(() => { setStatus({ text: "Ready. Pick a clip, upload a video or use your webcam.", ready: true }); setAutoStart(true); })
      .catch((e) => setStatus({ text: `${(e as Error).message} Reload to try again.`, ready: false, error: true }));
    an.current.line = DEFAULT_LINE;
    an.current.setZones([{ ...DEFAULT_ZONE, alertAfter: 8 }]);
    return () => { running.current = false; stream.current?.getTracks().forEach((t) => t.stop()); };
  }, []);

  useEffect(() => { an.current.setZones(an.current.zones.map((z) => ({ ...z, alertAfter }))); }, [alertAfter]);

  const resetAnalytics = useCallback(() => {
    tracker.current.reset(); an.current.reset(); trails.current.clear(); tracks.current = []; lastT.current = -1;
    statsRef.current = null; setStats(null); setEvents([]);
  }, []);

  /* ---------- drawing ---------- */
  const draw = useCallback(() => {
    const v = video.current, cv = overlay.current;
    if (!v || !cv || !v.videoWidth) return;
    const W = v.videoWidth, H = v.videoHeight;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = cv.getContext("2d")!;
    c.clearRect(0, 0, W, H);
    const s = Math.max(1, W / 960), a = an.current, sh = showRef.current;

    if (sh.heat && a.peak > 0) {   // movement heatmap, blue → amber → red
      const cw = W / a.gridW, ch = H / a.gridH;
      for (let gy = 0; gy < a.gridH; gy++) for (let gx = 0; gx < a.gridW; gx++) {
        const v2 = a.heat[gy * a.gridW + gx] / a.peak;
        if (v2 < 0.02) continue;
        const k = Math.sqrt(v2);
        c.fillStyle = `hsla(${220 - 210 * k}, 90%, 55%, ${0.15 + 0.45 * k})`;
        c.fillRect(gx * cw, gy * ch, cw + 0.5, ch + 0.5);
      }
    }
    for (const z of a.zones) {
      const st = statsRef.current?.zones.find((q) => q.id === z.id);
      const alert = !!st && st.longest >= z.alertAfter && st.occupancy > 0;
      c.beginPath(); z.poly.forEach((p, i) => (i ? c.lineTo(p.x * W, p.y * H) : c.moveTo(p.x * W, p.y * H))); c.closePath();
      c.fillStyle = alert ? "rgba(248,113,113,0.16)" : "rgba(79,209,197,0.10)"; c.fill();
      c.lineWidth = 2 * s; c.strokeStyle = alert ? "rgba(248,113,113,0.9)" : "rgba(79,209,197,0.8)"; c.setLineDash([8 * s, 6 * s]); c.stroke(); c.setLineDash([]);
      const top = z.poly.reduce((m, p) => (p.y < m.y ? p : m), z.poly[0]);
      label(c, `${z.name} · ${st?.occupancy ?? 0} inside`, top.x * W, top.y * H - 6 * s, alert ? "#f87171" : "#4fd1c5", s);
    }
    if (a.line) {
      const A = { x: a.line.a.x * W, y: a.line.a.y * H }, B = { x: a.line.b.x * W, y: a.line.b.y * H };
      c.lineWidth = 3 * s; c.strokeStyle = "#ffb224"; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke();
      // arrow showing the "in" direction (the side counted as in)
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L, al = 26 * s;
      c.beginPath(); c.moveTo(mx - nx * al, my - ny * al); c.lineTo(mx + nx * al, my + ny * al); c.stroke();
      c.beginPath(); c.moveTo(mx + nx * al, my + ny * al); c.lineTo(mx + nx * al * 0.55 - ny * 9 * s, my + ny * al * 0.55 + nx * 9 * s);
      c.moveTo(mx + nx * al, my + ny * al); c.lineTo(mx + nx * al * 0.55 + ny * 9 * s, my + ny * al * 0.55 - nx * 9 * s); c.stroke();
      label(c, `in ${a.counts.in} · out ${a.counts.out}`, A.x, A.y - 8 * s, "#ffb224", s);
    }
    for (const t of tracks.current) {
      const col = `hsl(${hue(t.id)}, 85%, 62%)`;
      if (sh.trails) {
        const tr = trails.current.get(t.id) ?? [];
        c.lineWidth = 2.5 * s; c.strokeStyle = col; c.globalAlpha = 0.7; c.beginPath();
        tr.forEach((p, i) => (i ? c.lineTo(p.x * W, p.y * H) : c.moveTo(p.x * W, p.y * H))); c.stroke(); c.globalAlpha = 1;
      }
      if (sh.boxes) {
        const [x1, y1, x2, y2] = t.box;
        c.lineWidth = 2 * s; c.strokeStyle = col; c.strokeRect(x1, y1, x2 - x1, y2 - y1);
        label(c, `#${t.id}`, x1, y1 - 4 * s, col, s);
      }
      const f = feet(t, W, H); c.fillStyle = col; c.beginPath(); c.arc(f.x * W, f.y * H, 3.5 * s, 0, Math.PI * 2); c.fill();
    }
    if (draft.current.length) {   // shape being drawn
      c.strokeStyle = "#fff"; c.lineWidth = 2 * s; c.setLineDash([6 * s, 4 * s]); c.beginPath();
      draft.current.forEach((p, i) => (i ? c.lineTo(p.x * W, p.y * H) : c.moveTo(p.x * W, p.y * H))); c.stroke(); c.setLineDash([]);
      draft.current.forEach((p) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(p.x * W, p.y * H, 4 * s, 0, Math.PI * 2); c.fill(); });
    }
  }, []);

  /* ---------- processing loop ---------- */
  const loop = useCallback(async () => {
    const v = video.current, d = det.current;
    if (!running.current || !v || !d) return;
    let lastUi = 0, frames = 0, fpsT = performance.now(), fps = 0, ms = 0;
    while (running.current) {
      if (v.readyState >= 2 && !v.paused && v.videoWidth) {
        const t = v.currentTime;
        if (t < lastT.current - 0.5) resetAnalytics();          // the clip looped: start counting afresh
        if (t !== lastT.current) {
          lastT.current = t;
          const r = await d.detect(v, v.videoWidth, v.videoHeight);
          ms = 0.8 * ms + 0.2 * r.ms;
          tracks.current = tracker.current.update(r.dets, t);
          const st = an.current.update(tracks.current, v.videoWidth, v.videoHeight, t);
          statsRef.current = { ...st, inCount: an.current.counts.in, outCount: an.current.counts.out, ms, fps };
          for (const k of tracks.current) {
            const f = feet(k, v.videoWidth, v.videoHeight), tr = trails.current.get(k.id) ?? [];
            tr.push(f); if (tr.length > 40) tr.shift(); trails.current.set(k.id, tr);
          }
          frames++;
          const now = performance.now();
          if (now - fpsT > 1000) { fps = (frames * 1000) / (now - fpsT); frames = 0; fpsT = now; }
          if (now - lastUi > 250) {                              // refresh the panel 4x a second
            lastUi = now;
            setStats(statsRef.current);
            setEvents(an.current.events.slice(0, 8));
          }
        }
      }
      draw();
      await new Promise((r) => requestAnimationFrame(r));
    }
  }, [draw, resetAnalytics]);

  async function start(src: { url?: string; webcam?: boolean; clip?: Clip }) {
    const v = video.current; if (!v) return;
    running.current = false;
    stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null;
    resetAnalytics();
    const clip = src.clip;
    an.current.line = clip ? clip.line : DEFAULT_LINE;
    an.current.setZones((clip ? clip.zones : [DEFAULT_ZONE]).map((z) => ({ ...z, alertAfter })));
    setCredit(clip ? { name: clip.credit, url: clip.creditUrl } : null);
    try {
      if (src.webcam) {
        const ms = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        stream.current = ms; v.srcObject = ms; v.loop = false; setSource("webcam");
      } else {
        v.srcObject = null; v.src = src.url!; v.loop = true; setSource(clip?.label ?? "your video");
      }
      v.muted = true; await v.play();
      running.current = true; loop();
    } catch (e) {
      setStatus({ text: src.webcam ? "The webcam couldn't be opened. Check the browser's camera permission." : `The video couldn't be played (${(e as Error).message}).`, ready: true, error: true });
    }
  }

  // play the first clip as soon as the model is ready, so the page shows something working at once
  useEffect(() => { if (autoStart && !source) start({ url: CLIPS[0].src, clip: CLIPS[0] }); setAutoStart(false); }, [autoStart]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- drawing tools ---------- */
  function point(e: React.MouseEvent<HTMLCanvasElement>): Point {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  }
  function onCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (modeRef.current === "none") return;
    const p = point(e);
    if (modeRef.current === "line") {
      draft.current.push(p);
      if (draft.current.length === 2) { an.current.line = { a: draft.current[0], b: draft.current[1] }; an.current.counts = { in: 0, out: 0 }; draft.current = []; setMode("none"); }
    } else {
      const first = draft.current[0], r = e.currentTarget.getBoundingClientRect();
      if (first && draft.current.length >= 3 && Math.hypot((p.x - first.x) * r.width, (p.y - first.y) * r.height) < 14) finishZone();
      else draft.current.push(p);
    }
    setDraftLen(draft.current.length); draw();
  }
  function finishZone() {
    if (draft.current.length >= 3) {
      const n = an.current.zones.length;
      an.current.setZones([...an.current.zones, { id: `z${Date.now()}`, name: `Zone ${String.fromCharCode(65 + n)}`, poly: draft.current, alertAfter }]);
    }
    draft.current = []; setDraftLen(0); setMode("none"); draw();
  }
  function clearShapes() { an.current.line = null; an.current.setZones([]); draft.current = []; setDraftLen(0); setMode("none"); draw(); }

  const btn = "btn-fx rounded-full border px-3.5 py-1.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40";
  const off = "border-line text-muted hover:border-muted hover:text-ink";
  const on = "border-accent bg-accent-soft text-ink";

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="card overflow-hidden">
        <div className="relative grid min-h-[280px] place-items-center bg-[#05080e]">
          <video ref={video} playsInline muted className={`block h-auto w-full ${source ? "" : "hidden"}`} aria-label="Video being analysed" />
          {source ? (
            <canvas ref={overlay} onClick={onCanvasClick} className={`absolute inset-0 h-full w-full ${mode !== "none" ? "cursor-crosshair" : ""}`} aria-label="Detections, counting line and zones" />
          ) : (
            <div className="px-6 py-16 text-center">
              <p className="text-lg font-medium">Pick a clip to analyse</p>
              <p className="mt-1 text-sm text-muted">Everything runs in your browser: videos and webcam frames never leave your device.</p>
            </div>
          )}
          {mode !== "none" && (
            <div className="absolute left-3 top-3 rounded-lg bg-black/75 px-3 py-2 text-sm backdrop-blur">
              {mode === "line" ? `Click two points to place the counting line (${draftLen}/2)` : `Click to add zone corners (${draftLen}). Click the first corner to finish.`}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line p-4">
          {CLIPS.map((c) => (
            <button key={c.src} disabled={!status.ready} onClick={() => start({ url: c.src, clip: c })} className={`${btn} ${source === c.label ? on : off}`}>{c.label}</button>
          ))}
          <label className={`${btn} ${off} cursor-pointer ${!status.ready ? "pointer-events-none opacity-40" : ""}`}>
            Upload a video
            <input type="file" accept="video/*" className="sr-only" disabled={!status.ready} onChange={(e) => { const f = e.target.files?.[0]; if (f) start({ url: URL.createObjectURL(f) }); }} />
          </label>
          <button disabled={!status.ready} onClick={() => start({ webcam: true })} className={`${btn} ${source === "webcam" ? on : off}`}>Use my webcam</button>
          {credit && <a href={credit.url} target="_blank" rel="noopener" className="ml-auto text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink">Clip: {credit.name} on Pexels</a>}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 text-sm">
          <button onClick={() => { draft.current = []; setDraftLen(0); setMode(mode === "line" ? "none" : "line"); }} disabled={!source} className={`${btn} ${mode === "line" ? on : off}`}>Draw counting line</button>
          <button onClick={() => { draft.current = []; setDraftLen(0); setMode(mode === "zone" ? "none" : "zone"); }} disabled={!source} className={`${btn} ${mode === "zone" ? on : off}`}>Draw zone</button>
          {mode === "zone" && draftLen >= 3 && <button onClick={finishZone} className={`${btn} ${on}`}>Finish zone</button>}
          <button onClick={clearShapes} disabled={!source} className={`${btn} ${off}`}>Clear</button>
          <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
          {(["boxes", "trails", "heat"] as const).map((k) => (
            <label key={k} className="flex items-center gap-1.5 text-muted">
              <input type="checkbox" checked={show[k]} onChange={(e) => setShow({ ...show, [k]: e.target.checked })} className="accent-[#ffb224]" />
              {k === "heat" ? "Heatmap" : k === "boxes" ? "Boxes" : "Trails"}
            </label>
          ))}
        </div>
      </div>

      <aside className="card flex flex-col gap-5 p-5">
        <div>
          <p className={`text-sm ${status.error ? "text-red-400" : status.ready ? "text-ok" : "text-muted"}`}>{status.text}</p>
          {!status.ready && !status.error && <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/5"><motion.div className="h-full bg-accent" animate={{ width: `${progress * 100}%` }} /></div>}
        </div>
        <dl className="grid grid-cols-2 gap-3">
          {[["People now", stats?.people ?? 0], ["Unique people", stats?.unique ?? 0], ["Crossed in", stats?.inCount ?? 0], ["Crossed out", stats?.outCount ?? 0]].map(([k, v]) => (
            <div key={k as string} className="rounded-xl border border-line bg-bg/50 p-3">
              <dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 text-2xl font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <div>
          <p className="mb-2 text-sm font-medium">Zones</p>
          {(stats?.zones.length ?? an.current.zones.length) === 0 ? <p className="text-sm text-muted">No zones. Use Draw zone to add one.</p> : (
            <ul className="space-y-2">
              {(stats?.zones ?? an.current.zones.map((z) => ({ id: z.id, name: z.name, occupancy: 0, visitors: 0, longest: 0, alerts: 0 }))).map((z) => (
                <li key={z.id} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2 text-sm">
                  <span>{z.name}</span>
                  <span className="text-muted tabular-nums">{z.occupancy} inside · {z.visitors} visits · longest {fmt(z.longest)}{z.alerts > 0 && <span className="text-red-400"> · {z.alerts} alert{z.alerts > 1 ? "s" : ""}</span>}</span>
                </li>
              ))}
            </ul>
          )}
          <label className="mt-3 flex items-center gap-3 text-sm text-muted">Alert after
            <input type="range" min={3} max={60} step={1} value={alertAfter} onChange={(e) => setAlertAfter(Number(e.target.value))} className="flex-1 accent-[#ffb224]" />
            <span className="w-9 text-right font-mono">{alertAfter}s</span>
          </label>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Events</p>
          {events.length === 0 ? <p className="text-sm text-muted">Crossings, zone visits and alerts appear here.</p> : (
            <ul className="space-y-1 font-mono text-xs">
              {events.map((e, i) => (
                <li key={`${e.time}-${i}`} className={e.kind === "alert" ? "text-red-400" : e.kind === "in" || e.kind === "out" ? "text-accent" : "text-muted"}>
                  <span className="text-muted/70">{fmt(e.time)}</span> {e.text}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-line pt-4 text-xs text-muted">
          <span>{stats ? `${stats.ms.toFixed(0)} ms per frame · ${stats.fps.toFixed(1)} frames/s analysed` : "YOLO26n · ByteTrack-style tracker"}</span>
          <button onClick={resetAnalytics} disabled={!source} className="underline underline-offset-4 hover:text-ink disabled:opacity-40">Reset counts</button>
        </div>
      </aside>
    </div>
  );
}

function label(c: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, s: number) {
  c.font = `600 ${13 * s}px ui-sans-serif, system-ui, sans-serif`;
  const w = c.measureText(text).width + 10 * s, h = 18 * s;
  c.fillStyle = "rgba(7,10,18,0.85)"; c.fillRect(x, y - h, w, h);
  c.fillStyle = color; c.textBaseline = "middle"; c.fillText(text, x + 5 * s, y - h / 2);
}
