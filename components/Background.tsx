"use client";
import { useEffect, useRef } from "react";

/* Small neural networks drifting very slowly behind the page. Each one keeps evolving:
   it grows and shrinks, turns at a changing speed, gains and loses nodes and layers
   (new parts fade in, removed parts fade out, the rest glide into the new layout),
   and eventually fades away while a new one is born elsewhere. Now and then a signal
   runs through a net layer by layer, lighting the nodes it reaches.
   Paused when the tab is hidden; drawn once, still, for people who prefer reduced motion. */

type Node = { layer: number; x: number; y: number; tx: number; ty: number; a: number; dying: boolean; glow: number };
type Net = {
  x: number; y: number; vx: number; vy: number;
  rot: number; vr: number; vrTarget: number;
  base: number; baseTarget: number; breath: number; breathSpeed: number;
  nodes: Node[]; layers: number;
  pulse: number; nextPulse: number; nextMutation: number;
  life: number; age: number; fade: number;
};

const DX = 30, DY = 18, MAX_LAYERS = 5, MAX_PER_LAYER = 6;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

function layout(net: Net) {
  // target positions: layers spread along x, nodes centred along y
  const live = net.nodes.filter((n) => !n.dying);
  for (let l = 0; l < net.layers; l++) {
    const col = live.filter((n) => n.layer === l);
    col.forEach((n, i) => { n.tx = (l - (net.layers - 1) / 2) * DX; n.ty = (i - (col.length - 1) / 2) * DY; });
  }
}

function addNode(net: Net, layer: number, appear = true) {
  const n: Node = { layer, x: 0, y: 0, tx: 0, ty: 0, a: appear ? 0 : 1, dying: false, glow: 0 };
  net.nodes.push(n); layout(net);
  n.x = n.tx; n.y = n.ty + (appear ? rand(-6, 6) : 0);
}

function makeNet(w: number, h: number, appear: boolean): Net {
  const speed = rand(4, 9), ang = rand(0, Math.PI * 2);
  const net: Net = {
    x: rand(0, w), y: rand(0, h), vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
    rot: rand(0, Math.PI * 2), vr: 0, vrTarget: rand(-0.12, 0.12),
    base: rand(0.9, 1.5), baseTarget: rand(0.8, 1.7), breath: rand(0, 6.28), breathSpeed: rand(0.15, 0.4),
    nodes: [], layers: Math.floor(rand(2, 5)),
    pulse: -1, nextPulse: rand(1, 7), nextMutation: rand(3, 8),
    life: rand(40, 90), age: 0, fade: appear ? 0 : 1,
  };
  for (let l = 0; l < net.layers; l++) {
    const k = Math.floor(rand(2, 5));
    for (let i = 0; i < k; i++) addNode(net, l, false);
  }
  layout(net);
  net.nodes.forEach((n) => { n.x = n.tx; n.y = n.ty; });
  return net;
}

function mutate(net: Net) {
  const live = net.nodes.filter((n) => !n.dying);
  const count = (l: number) => live.filter((n) => n.layer === l).length;
  const r = Math.random();
  if (r < 0.35) {                                       // grow: a new node in some layer
    const l = Math.floor(rand(0, net.layers));
    if (count(l) < MAX_PER_LAYER) addNode(net, l);
  } else if (r < 0.65) {                                // prune: drop a node (keep 1+ per layer)
    const l = Math.floor(rand(0, net.layers));
    const col = live.filter((n) => n.layer === l);
    if (col.length > 1) col[Math.floor(rand(0, col.length))].dying = true;
  } else if (r < 0.83) {                                // deepen: a whole new layer
    if (net.layers < MAX_LAYERS) { const l = net.layers++; for (let i = 0, k = Math.floor(rand(1, 4)); i < k; i++) addNode(net, l); }
  } else if (net.layers > 2) {                          // shrink: the last layer fades away
    const l = net.layers - 1;
    live.filter((n) => n.layer === l).forEach((n) => (n.dying = true));
    net.layers--;
  }
  layout(net);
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
      while (nets.length < want) nets.push(makeNet(w, h, false));
      nets = nets.slice(0, want);
    };

    const step = (n: Net, dt: number) => {
      n.age += dt;
      n.x += n.vx * dt; n.y += n.vy * dt;
      const m = 110;
      if (n.x < -m) n.x = w + m; if (n.x > w + m) n.x = -m; if (n.y < -m) n.y = h + m; if (n.y > h + m) n.y = -m;
      // rotation: angular speed drifts toward a target that changes now and then
      if (Math.random() < dt * 0.15) n.vrTarget = rand(-0.18, 0.18);
      n.vr += (n.vrTarget - n.vr) * dt * 0.4; n.rot += n.vr * dt;
      // size: slow breathing around a base size that itself wanders
      if (Math.random() < dt * 0.08) n.baseTarget = rand(0.75, 1.8);
      n.base += (n.baseTarget - n.base) * dt * 0.25; n.breath += n.breathSpeed * dt;
      // structure
      n.nextMutation -= dt;
      if (n.nextMutation <= 0) { mutate(n); n.nextMutation = rand(2.5, 7); }
      for (const nd of n.nodes) {
        nd.x += (nd.tx - nd.x) * Math.min(1, dt * 1.6); nd.y += (nd.ty - nd.y) * Math.min(1, dt * 1.6);
        nd.a = nd.dying ? Math.max(0, nd.a - dt * 0.8) : Math.min(1, nd.a + dt * 0.8);
        nd.glow = Math.max(0, nd.glow - dt * 1.2);
      }
      n.nodes = n.nodes.filter((nd) => !(nd.dying && nd.a <= 0));
      // whole-net life cycle: fade in, live, fade out
      n.fade = n.age > n.life ? Math.max(0, n.fade - dt * 0.35) : Math.min(1, n.fade + dt * 0.35);
      // signals
      n.nextPulse -= dt;
      if (n.pulse < 0 && n.nextPulse <= 0) n.pulse = 0;
      if (n.pulse >= 0) {
        n.pulse += dt * 1.3;
        const reached = Math.floor(n.pulse);
        n.nodes.forEach((nd) => { if (nd.layer === reached && !nd.dying) nd.glow = 1; });
        if (n.pulse > n.layers) { n.pulse = -1; n.nextPulse = rand(4, 11); }
      }
    };

    const draw = (n: Net) => {
      const s = n.base * (1 + 0.18 * Math.sin(n.breath));
      const cos = Math.cos(n.rot) * s, sin = Math.sin(n.rot) * s;
      const P = n.nodes.map((nd) => ({ x: n.x + nd.x * cos - nd.y * sin, y: n.y + nd.x * sin + nd.y * cos }));
      const F = n.fade;
      for (let i = 0; i < n.nodes.length; i++) {
        const a = n.nodes[i];
        for (let j = 0; j < n.nodes.length; j++) {
          const b = n.nodes[j];
          if (b.layer !== a.layer + 1) continue;
          const alpha = Math.min(a.a, b.a) * F;
          if (alpha <= 0.01) continue;
          const active = n.pulse >= 0 && a.layer === Math.floor(n.pulse);
          ctx.strokeStyle = active ? `rgba(79,209,197,${0.24 * alpha})` : `rgba(148,163,184,${0.11 * alpha})`;
          ctx.lineWidth = active ? 1 : 0.8;
          ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke();
          if (active) {
            const f = n.pulse - Math.floor(n.pulse);
            ctx.fillStyle = `rgba(79,209,197,${0.6 * alpha})`;
            ctx.beginPath(); ctx.arc(P[i].x + (P[j].x - P[i].x) * f, P[i].y + (P[j].y - P[i].y) * f, 1.3, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      n.nodes.forEach((nd, i) => {
        const alpha = nd.a * F, g = nd.glow;
        if (alpha <= 0.01) return;
        ctx.fillStyle = `rgba(255,178,36,${(0.2 + g * 0.5) * alpha})`;
        ctx.beginPath(); ctx.arc(P[i].x, P[i].y, (2 + g * 1.5) * Math.min(1, 0.4 + nd.a), 0, Math.PI * 2); ctx.fill();
      });
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < nets.length; i++) {
        if (!reduce) step(nets[i], dt);
        if (nets[i].age > nets[i].life && nets[i].fade <= 0) nets[i] = makeNet(w, h, true); // reborn elsewhere
        draw(nets[i]);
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
