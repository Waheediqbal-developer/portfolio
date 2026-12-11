"use client";
import { useEffect, useRef } from "react";

/* Small neural networks drifting very slowly behind the page. Now and then a signal runs
   through one, layer by layer, lighting the nodes it reaches. Paused when the tab is hidden;
   drawn once, without motion, for people who prefer reduced motion. */
type Net = {
  x: number; y: number; vx: number; vy: number; rot: number; vr: number; scale: number;
  layers: number[]; nodes: { x: number; y: number; l: number }[]; edges: [number, number][];
  pulse: number; next: number; glow: number[];
};

const SHAPES = [[3, 4, 2], [2, 4, 4, 1], [3, 5, 3], [4, 3, 3, 2], [2, 3, 2], [3, 4, 4, 3]];

function makeNet(w: number, h: number): Net {
  const layers = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const nodes: Net["nodes"] = [], edges: Net["edges"] = [];
  const dx = 30, dy = 18;
  layers.forEach((n, l) => {
    for (let i = 0; i < n; i++) nodes.push({ x: (l - (layers.length - 1) / 2) * dx, y: (i - (n - 1) / 2) * dy, l });
  });
  let start = 0;
  for (let l = 0; l < layers.length - 1; l++) {
    const next = start + layers[l];
    for (let a = start; a < next; a++) for (let b = next; b < next + layers[l + 1]; b++) edges.push([a, b]);
    start = next;
  }
  const speed = 4 + Math.random() * 5; // px per second: very slow
  const ang = Math.random() * Math.PI * 2;
  return {
    x: Math.random() * w, y: Math.random() * h, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
    rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.05, scale: 1 + Math.random() * 0.6,
    layers, nodes, edges, pulse: -1, next: 1 + Math.random() * 6, glow: nodes.map(() => 0),
  };
}

export default function Background() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0, last = performance.now();
    let nets: Net[] = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => {
      w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const want = w < 640 ? 4 : w < 1100 ? 6 : 9;
      while (nets.length < want) nets.push(makeNet(w, h));
      nets = nets.slice(0, want);
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, w, h);
      for (const n of nets) {
        if (!reduce) {
          n.x += n.vx * dt; n.y += n.vy * dt; n.rot += n.vr * dt;
          const m = 90; // wrap around the edges
          if (n.x < -m) n.x = w + m; if (n.x > w + m) n.x = -m; if (n.y < -m) n.y = h + m; if (n.y > h + m) n.y = -m;
          // signals: a pulse travels from the input layer to the output layer
          n.next -= dt;
          if (n.pulse < 0 && n.next <= 0) { n.pulse = 0; }
          if (n.pulse >= 0) {
            n.pulse += dt * 1.4; // layers per second
            const reached = Math.floor(n.pulse);
            n.nodes.forEach((nd, i) => { if (nd.l === reached) n.glow[i] = 1; });
            if (n.pulse > n.layers.length) { n.pulse = -1; n.next = 4 + Math.random() * 9; }
          }
          for (let i = 0; i < n.glow.length; i++) n.glow[i] = Math.max(0, n.glow[i] - dt * 1.2);
        }
        const cos = Math.cos(n.rot) * n.scale, sin = Math.sin(n.rot) * n.scale;
        const P = n.nodes.map((nd) => ({ x: n.x + nd.x * cos - nd.y * sin, y: n.y + nd.x * sin + nd.y * cos }));
        // edges, brighter along the layer the signal is crossing
        for (const [a, b] of n.edges) {
          const active = n.pulse >= 0 && n.nodes[a].l === Math.floor(n.pulse);
          ctx.strokeStyle = active ? "rgba(79,209,197,0.22)" : "rgba(148,163,184,0.11)";
          ctx.lineWidth = active ? 1 : 0.8;
          ctx.beginPath(); ctx.moveTo(P[a].x, P[a].y); ctx.lineTo(P[b].x, P[b].y); ctx.stroke();
          if (active) { // the signal itself, sliding along the edge
            const f = n.pulse - Math.floor(n.pulse);
            ctx.fillStyle = "rgba(79,209,197,0.55)";
            ctx.beginPath(); ctx.arc(P[a].x + (P[b].x - P[a].x) * f, P[a].y + (P[b].y - P[a].y) * f, 1.3, 0, Math.PI * 2); ctx.fill();
          }
        }
        // nodes
        P.forEach((p, i) => {
          const g = n.glow[i];
          ctx.fillStyle = g > 0.02 ? `rgba(255,178,36,${0.22 + g * 0.5})` : "rgba(255,178,36,0.18)";
          ctx.beginPath(); ctx.arc(p.x, p.y, 2 + g * 1.5, 0, Math.PI * 2); ctx.fill();
        });
      }
      if (!reduce && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const onVis = () => { if (!document.hidden && !reduce) { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); } };
    size(); frame(performance.now());
    window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden>
      <div className="absolute inset-0 grid-bg" />
      <div className="absolute left-1/2 top-[-20%] h-[60vh] w-[80vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,178,36,0.07),transparent)]" />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
