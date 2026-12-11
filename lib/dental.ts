/* In-browser tooth segmentation + FDI numbering with ONNX Runtime Web.
   Port of the dental-xray-segmentation demo, whose post-processing is tested against
   Ultralytics (same teeth and numbers, mask IoU 0.96). */

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global { interface Window { ort?: any } }

const ORT = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
const MODEL_FILE = "yolo26s-seg-teeth-fp16w.onnx";
const MODEL_SOURCES = [
  `https://huggingface.co/Waheed007/dental-teeth-yolo26s-seg/resolve/main/${MODEL_FILE}`,
  `https://waheediqbal-developer.github.io/dental-xray-segmentation/models/${MODEL_FILE}`,
];
const CACHE_NAME = "dental-model-v1";
const IN_W = 1024, IN_H = 512, NC = 32, NM = 32, IOU = 0.5, MAX_DET = 300;
export const FDI = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28, 38, 37, 36, 35, 34, 33, 32, 31, 41, 42, 43, 44, 45, 46, 47, 48];
const TYPES = ["central incisor", "lateral incisor", "canine", "first premolar", "second premolar", "first molar", "second molar", "third molar"];
const QUAD: Record<number, string> = { 1: "upper right", 2: "upper left", 3: "lower left", 4: "lower right" };
const HUE: Record<number, number> = { 1: 262, 2: 172, 3: 32, 4: 338 };

export type Detection = { cls: number; fdi: number; score: number; box: number[]; coeffs: number[]; center?: number[] };
export type Letterbox = { r: number; left: number; top: number; rw: number; rh: number; w: number; h: number };
export type Result = { dets: Detection[]; overlay: HTMLCanvasElement; lb: Letterbox; ms: number };

export const toothName = (fdi: number) => `${QUAD[Math.floor(fdi / 10)]} ${TYPES[(fdi % 10) - 1]}`;
export const toothColor = (fdi: number, a = 1) => `hsla(${HUE[Math.floor(fdi / 10)]}, 72%, ${fdi % 2 ? 58 : 44}%, ${a})`;

let rgbCache: Record<number, Uint8ClampedArray> | null = null;
function rgb(fdi: number) {
  if (!rgbCache) {
    const c = document.createElement("canvas").getContext("2d")!;
    rgbCache = Object.fromEntries(FDI.map((f) => { c.fillStyle = toothColor(f); c.fillRect(0, 0, 1, 1); return [f, c.getImageData(0, 0, 1, 1).data]; }));
  }
  return rgbCache[fdi];
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (window.ort) return resolve();
    const s = document.createElement("script");
    s.src = src; s.async = true; s.onload = () => resolve(); s.onerror = () => reject(new Error("Couldn't load the inference engine."));
    document.head.appendChild(s);
  });
}

async function download(url: string, onProgress: (p: number) => void) {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
  const total = Number(res.headers.get("content-length")) || 21e6;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); got += value.length;
    onProgress(Math.min(0.99, got / total));
  }
  const buf = new Uint8Array(got);
  let o = 0;
  for (const c of chunks) { buf.set(c, o); o += c.length; }
  return buf;
}

let session: any = null;

export async function loadModel(onProgress: (p: number, cached: boolean) => void) {
  if (session) return session;
  await loadScript(`${ORT}ort.wasm.min.js`);
  const ort = window.ort;
  ort.env.wasm.wasmPaths = ORT;
  ort.env.wasm.numThreads = 1;
  let buf: Uint8Array | null = null;
  let cache: Cache | null = null;
  try {
    cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(MODEL_FILE);
    if (hit) { buf = new Uint8Array(await hit.arrayBuffer()); onProgress(1, true); }
  } catch { cache = null; }
  if (!buf) {
    let last: unknown;
    for (const url of MODEL_SOURCES) {
      try { buf = await download(url, (p) => onProgress(p, false)); break; } catch (e) { last = e; }
    }
    if (!buf) throw new Error(`The model couldn't be downloaded (${String(last)}).`);
    try { await cache?.put(MODEL_FILE, new Response(buf.slice().buffer)); } catch { /* storage full or blocked */ }
  }
  session = await ort.InferenceSession.create(buf, { executionProviders: ["wasm"] });
  return session;
}

function letterbox(img: HTMLImageElement) {
  const w = img.naturalWidth, h = img.naturalHeight;
  const r = Math.min(IN_H / h, IN_W / w);
  const rw = Math.round(w * r), rh = Math.round(h * r);
  const left = Math.floor((IN_W - rw) / 2), top = Math.floor((IN_H - rh) / 2);
  const c = document.createElement("canvas"); c.width = IN_W; c.height = IN_H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "rgb(114,114,114)"; ctx.fillRect(0, 0, IN_W, IN_H);
  ctx.drawImage(img, left, top, rw, rh);
  const px = ctx.getImageData(0, 0, IN_W, IN_H).data, n = IN_W * IN_H;
  const x = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) { x[i] = px[4 * i] / 255; x[n + i] = px[4 * i + 1] / 255; x[2 * n + i] = px[4 * i + 2] / 255; }
  return { tensor: new window.ort.Tensor("float32", x, [1, 3, IN_H, IN_W]), lb: { r, left, top, rw, rh, w, h } };
}

function iou(a: number[], b: number[]) {
  const ix = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]));
  const iy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const inter = ix * iy;
  return inter / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter + 1e-9);
}

function decode(out0: any, conf: number): Detection[] {
  const N = out0.dims[2], d = out0.data as Float32Array;
  const cands: { i: number; cls: number; score: number; box: number[] }[] = [];
  for (let i = 0; i < N; i++) {
    let best = -1, score = conf;
    for (let c = 0; c < NC; c++) { const s = d[(4 + c) * N + i]; if (s > score) { score = s; best = c; } }
    if (best < 0) continue;
    const cx = d[i], cy = d[N + i], bw = d[2 * N + i], bh = d[3 * N + i];
    cands.push({ i, cls: best, score, box: [cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2] });
  }
  cands.sort((a, b) => b.score - a.score);
  const keep: typeof cands = [];
  for (const c of cands) {                                 // per-class NMS
    if (keep.every((k) => k.cls !== c.cls || iou(k.box, c.box) <= IOU)) keep.push(c);
    if (keep.length === MAX_DET) break;
  }
  return keep.map((k) => ({ ...k, fdi: FDI[k.cls], coeffs: Array.from({ length: NM }, (_, m) => d[(4 + NC + m) * N + k.i]) }));
}

function masksOverlay(dets: Detection[], protos: any) {
  const [, , PH, PW] = protos.dims as number[];
  const P = protos.data as Float32Array, sx = PW / IN_W, sy = PH / IN_H;
  const best = new Float32Array(PH * PW), owner = new Int16Array(PH * PW).fill(-1);
  dets.forEach((det, j) => {
    const x0 = Math.max(Math.floor(det.box[0] * sx), 0), x1 = Math.min(Math.ceil(det.box[2] * sx), PW);
    const y0 = Math.max(Math.floor(det.box[1] * sy), 0), y1 = Math.min(Math.ceil(det.box[3] * sy), PH);
    let area = 0, mx = 0, my = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const p = y * PW + x;
      let v = 0;
      for (let m = 0; m < NM; m++) v += det.coeffs[m] * P[m * PH * PW + p];
      const prob = 1 / (1 + Math.exp(-v));
      if (prob > 0.5) { area++; mx += x; my += y; if (prob > best[p]) { best[p] = prob; owner[p] = j; } }
    }
    det.center = area ? [mx / area / sx, my / area / sy] : [(det.box[0] + det.box[2]) / 2, (det.box[1] + det.box[3]) / 2];
  });
  const img = new ImageData(PW, PH);
  for (let p = 0; p < PH * PW; p++) {
    if (owner[p] < 0) continue;
    const c = rgb(dets[owner[p]].fdi);
    img.data[4 * p] = c[0]; img.data[4 * p + 1] = c[1]; img.data[4 * p + 2] = c[2]; img.data[4 * p + 3] = 150;
  }
  const c = document.createElement("canvas"); c.width = PW; c.height = PH;
  c.getContext("2d")!.putImageData(img, 0, 0);
  return c;
}

export async function run(img: HTMLImageElement, conf: number): Promise<Result> {
  const t0 = performance.now();
  const { tensor, lb } = letterbox(img);
  const out = await session.run({ [session.inputNames[0]]: tensor });
  const [o0, o1] = session.outputNames.map((n: string) => out[n]);
  const dets = decode(o0, conf);
  const overlay = masksOverlay(dets, o1);
  return { dets, overlay, lb, ms: Math.round(performance.now() - t0) };
}

export function draw(cv: HTMLCanvasElement, img: HTMLImageElement, res: Result, showMasks: boolean, showNumbers: boolean) {
  const { lb, overlay, dets } = res;
  const ctx = cv.getContext("2d")!;
  cv.width = lb.w; cv.height = lb.h;
  ctx.drawImage(img, 0, 0);
  if (showMasks) {
    const s = overlay.width / IN_W;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(overlay, lb.left * s, lb.top * s, lb.rw * s, lb.rh * s, 0, 0, lb.w, lb.h);
  }
  if (showNumbers) {
    const fs = Math.max(12, Math.round(lb.w / 75));
    ctx.font = `700 ${fs}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const d of dets) {
      const x = (d.center![0] - lb.left) / lb.r, y = (d.center![1] - lb.top) / lb.r;
      ctx.lineWidth = Math.max(3, fs / 4); ctx.strokeStyle = "rgba(10,20,30,.85)";
      ctx.strokeText(String(d.fdi), x, y); ctx.fillStyle = "#fff"; ctx.fillText(String(d.fdi), x, y);
    }
  }
}
