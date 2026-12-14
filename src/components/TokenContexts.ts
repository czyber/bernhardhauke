import styles from "../styles/token-contexts.css?inline";
import layerData from "../data/token-contexts.json";

const ALPHA =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

const decode = (rows: string[]) =>
  rows.map((row) => Float32Array.from(row, (c) => ALPHA.indexOf(c) / 61));

// Real GPT-2 small residual stream for " chat" (token 8537, position 1)
// in "Le chat dort." vs "We chat often.", layers 0..6 (embedding + blocks 1–6).
const LAYERS_A = decode(layerData.le_chat);
const LAYERS_B = decode(layerData.we_chat);

const N = 768;
const SAE_LAYER = 6;
const BLOCKS = 12;

// ---- timeline (ms) — same pacing as TokenToActivation ----------------------
const T = {
  hl: [300, 1100] as const,
  emb: [1100, 1500] as const,
  fill: [1300, 2600] as const,
  block0: 3000,
  per: 1500,
  move: 450,
  morph: [450, 1150] as const,
  tap: [12000, 12600] as const,
  fade: [15600, 16400] as const,
  cycle: 16900,
};
const FINAL = 14000;

const C0 = [54, 54, 52] as const;
const CLO = [70, 70, 66] as const;
const CHI = [227, 225, 219] as const;
const CGLOW = [252, 250, 245] as const;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t: number, [a, b]: readonly [number, number]) =>
  clamp((t - a) / (b - a));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);
const easeInOut = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const lerp = (a: number, b: number, x: number) => a + (b - a) * x;

const template = document.createElement("template");
template.innerHTML = `
  <style>${styles}</style>
  <figure class="sae-fig">
    <div class="tf-anim" role="img" aria-label="Side-by-side comparison of the token “chat” in “Le chat dort.” and “We chat often.” passing through GPT-2 small from the embedding through block 6. Both start with the exact same 768-dot pattern at the embedding, then diverge at block 1 and continue diverging through block 6.">
      <div class="tf-track" aria-hidden="true">
        <div class="tf-line"></div>
        <div class="tf-fill"></div>
        <div class="tf-stations"></div>
        <div class="tf-tap">we read here</div>
      </div>

      <div class="tf-pair" aria-hidden="true">
        <div class="tf-col" data-col="a">
          <div class="tf-sentence"><span class="tf-ctx">Le</span><span class="tf-tok"> chat</span> dort.</div>
          <canvas class="tf-grid"></canvas>
        </div>
        <div class="tf-col" data-col="b">
          <div class="tf-sentence"><span class="tf-ctx">We</span><span class="tf-tok"> chat</span> often.</div>
          <canvas class="tf-grid"></canvas>
        </div>
      </div>

      <div class="tf-legend">
        <span class="tf-legend-text" aria-hidden="true">768 numbers each<span class="tf-wide"> · identical at emb</span> · brighter = larger</span>
        <button class="tf-replay" type="button">replay</button>
      </div>
    </div>
  </figure>
`;

interface Station {
  el: HTMLDivElement;
  box: HTMLSpanElement;
  state: string;
}

interface GridTarget {
  col: HTMLElement;
  tok: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  layers: Float32Array[];
  cols: number;
  rows: number;
  pitch: number;
  W: number;
  H: number;
}

class TokenContexts extends HTMLElement {
  private root = this.attachShadow({ mode: "open" });
  private cleanup?: () => void;

  connectedCallback() {
    this.cleanup?.();
    this.root.replaceChildren(template.content.cloneNode(true));

    const fig = this.root.querySelector<HTMLElement>(".sae-fig")!;
    const track = fig.querySelector<HTMLElement>(".tf-track")!;
    const line = fig.querySelector<HTMLElement>(".tf-line")!;
    const fill = fig.querySelector<HTMLElement>(".tf-fill")!;
    const tap = fig.querySelector<HTMLElement>(".tf-tap")!;
    const stationsEl = fig.querySelector<HTMLElement>(".tf-stations")!;
    const replay = fig.querySelector<HTMLButtonElement>(".tf-replay")!;

    const colA = fig.querySelector<HTMLElement>('[data-col="a"]')!;
    const colB = fig.querySelector<HTMLElement>('[data-col="b"]')!;
    const canvasA = colA.querySelector<HTMLCanvasElement>(".tf-grid")!;
    const canvasB = colB.querySelector<HTMLCanvasElement>(".tf-grid")!;
    const ctxA = canvasA.getContext("2d");
    const ctxB = canvasB.getContext("2d");
    if (!ctxA || !ctxB) return;

    const grids: GridTarget[] = [
      {
        col: colA,
        tok: colA.querySelector<HTMLElement>(".tf-tok")!,
        canvas: canvasA,
        ctx: ctxA,
        layers: LAYERS_A,
        cols: 32,
        rows: 24,
        pitch: 10.8,
        W: 0,
        H: 0,
      },
      {
        col: colB,
        tok: colB.querySelector<HTMLElement>(".tf-tok")!,
        canvas: canvasB,
        ctx: ctxB,
        layers: LAYERS_B,
        cols: 32,
        rows: 24,
        pitch: 10.8,
        W: 0,
        H: 0,
      },
    ];

    const stations: Station[] = [];
    for (let i = 0; i <= BLOCKS; i++) {
      const st = document.createElement("div");
      st.className =
        "tf-st" +
        (i === 0 ? " is-emb" : "") +
        (i > SAE_LAYER ? " is-later" : "");
      st.innerHTML = `<span class="tf-box"></span><span class="tf-lab">${i === 0 ? "emb" : i}</span>`;
      stationsEl.append(st);
      stations.push({
        el: st,
        box: st.firstElementChild as HTMLSpanElement,
        state: "",
      });
    }

    let dpr = 1;
    let centers: number[] = [];

    const layout = () => {
      dpr = window.devicePixelRatio || 1;
      for (const g of grids) {
        const w = g.col.clientWidth;
        g.cols = 32;
        g.rows = N / g.cols;
        g.pitch = Math.min(11, Math.floor((w / g.cols) * 10) / 10);
        g.W = g.cols * g.pitch;
        g.H = g.rows * g.pitch;
        g.canvas.style.width = g.W + "px";
        g.canvas.style.height = g.H + "px";
        g.canvas.width = Math.round(g.W * dpr);
        g.canvas.height = Math.round(g.H * dpr);
      }

      const tr = track.getBoundingClientRect();
      centers = stations.map((s) => {
        const r = s.box.getBoundingClientRect();
        return r.left + r.width / 2 - tr.left;
      });
      const x0 = centers[0];
      const x1 = centers[BLOCKS];
      line.style.left = fill.style.left = x0 + "px";
      line.style.width = fill.style.width = x1 - x0 + "px";
      tap.style.left = centers[SAE_LAYER] + "px";
    };

    const drawDots = (
      g: GridTarget,
      k: number,
      morph: number,
      appear: number,
      bell: number,
    ) => {
      const from = g.layers[Math.max(0, k - 1)];
      const to = g.layers[k];
      const { ctx, cols, pitch, W, H } = g;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (let j = 0; j < N; j++) {
        const c = j % cols;
        const r = (j / cols) | 0;
        const a = clamp(appear * 1.6 - (c / cols) * 0.6);
        const v = k >= 1 ? lerp(from[j], to[j], morph) : g.layers[0][j];
        const glow = k >= 1 ? clamp(Math.abs(to[j] - from[j]) * 3) * bell : 0;
        const rad =
          lerp(pitch * 0.07, pitch * (0.08 + 0.3 * v), a) +
          glow * pitch * 0.08;
        const m = Math.pow(v, 0.9);
        let col = [0, 1, 2].map((q) => lerp(CLO[q], CHI[q], m));
        col = col.map((x, q) => lerp(C0[q], x, a));
        col = col.map((x, q) => lerp(x, CGLOW[q], glow * 0.55));
        ctx.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
        ctx.beginPath();
        ctx.arc(
          c * pitch + pitch / 2,
          r * pitch + pitch / 2,
          rad,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    };

    const frame = (t: number) => {
      const fade = easeInOut(prog(t, T.fade));
      const keep = 1 - fade;

      const tokOn = t >= T.hl[0] && t < T.fade[0] + 200;
      for (const g of grids) g.tok.classList.toggle("is-on", tokOn);

      const k = clamp(Math.floor((t - T.block0) / T.per) + 1, 0, SAE_LAYER);
      const local = t - T.block0 - (k - 1) * T.per;
      const morph = k >= 1 ? easeInOut(prog(local, T.morph)) : 0;

      let pos = 0;
      if (k >= 1) pos = k - 1 + easeOut(prog(local, [0, T.move]));
      const xs = centers.length ? centers : [0];
      const span = xs[BLOCKS] - xs[0] || 1;
      const xPos = lerp(
        xs[Math.floor(pos)],
        xs[Math.ceil(pos)] ?? xs[BLOCKS],
        pos % 1,
      );
      const embOn = t >= T.emb[0];
      fill.style.transform = `scaleX(${embOn ? ((xPos - xs[0]) / span) * keep : 0})`;

      for (let i = 0; i <= BLOCKS; i++) {
        let s = "idle";
        if (i === 0 && embOn) s = k === 0 ? "current" : "past";
        if (i >= 1 && i < k) s = "past";
        if (i >= 1 && i === k && local >= T.move * 0.7)
          s = morph < 1 ? "current" : "past";
        if (i === SAE_LAYER && t >= T.tap[0]) s = "current";
        if (fade > 0.5) s = "idle";
        const st = stations[i];
        if (st.state !== s) {
          st.state = s;
          st.box.style.transition = "background-color .5s, border-color .5s";
          st.box.style.background =
            s === "current"
              ? "var(--text)"
              : s === "past"
                ? "var(--gray-500)"
                : "var(--bg)";
          st.box.style.borderColor =
            s === "current"
              ? "var(--text)"
              : s === "past"
                ? "var(--gray-600)"
                : "var(--gray-500)";
        }
      }
      tap.style.opacity = (easeOut(prog(t, T.tap)) * keep).toFixed(3);

      const appear = easeOut(prog(t, T.fill)) * keep;
      const bell = Math.sin(Math.PI * morph);
      for (const g of grids) drawDots(g, k, morph, appear, bell);
    };

    const controller = new AbortController();
    const { signal } = controller;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let t = 0;
    let last: number | null = null;
    let raf: number | null = null;
    let inView = false;

    const tick = (now: number) => {
      if (last !== null) t = (t + Math.min(now - last, 100)) % T.cycle;
      last = now;
      frame(t);
      raf = requestAnimationFrame(tick);
    };

    const update = () => {
      const run = inView && !document.hidden && !reduce.matches;
      if (run && raf === null) {
        last = null;
        raf = requestAnimationFrame(tick);
      }
      if (!run && raf !== null) {
        cancelAnimationFrame(raf);
        raf = null;
      }
      if (reduce.matches) frame(FINAL);
    };

    replay.addEventListener(
      "click",
      () => {
        t = 0;
        last = null;
        frame(0);
      },
      { signal },
    );
    replay.hidden = reduce.matches;
    reduce.addEventListener?.(
      "change",
      () => {
        replay.hidden = reduce.matches;
        update();
      },
      { signal },
    );

    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        update();
      },
      { threshold: 0.25 },
    );
    io.observe(fig);

    document.addEventListener("visibilitychange", update, { signal });

    const ro = new ResizeObserver(() => {
      layout();
      frame(reduce.matches ? FINAL : t);
    });
    ro.observe(fig);

    this.cleanup = () => {
      if (raf !== null) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      controller.abort();
    };

    layout();
    frame(reduce.matches ? FINAL : 0);
  }

  disconnectedCallback() {
    this.cleanup?.();
    this.cleanup = undefined;
  }
}

if (!customElements.get("token-contexts")) {
  customElements.define("token-contexts", TokenContexts);
}
