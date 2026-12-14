import styles from "../styles/superposition-star.css?inline";

interface VecDef {
  id: string;
  label: string;
  x: number;
  y: number;
}

interface ModeDef {
  key: string;
  tab: string;
  vectors: VecDef[];
  inputs: string[];
  threshold: number | null;
  aria: string;
  tags?: Record<string, string>;
}

const STAR_5: VecDef[] = [
  { id: "french", label: "French", x: 0.0, y: 1.0 },
  { id: "cat", label: "cat", x: Math.cos((18 * Math.PI) / 180), y: Math.sin((18 * Math.PI) / 180) },
  { id: "python", label: "Python", x: Math.cos((-54 * Math.PI) / 180), y: Math.sin((-54 * Math.PI) / 180) },
  { id: "math", label: "math", x: Math.cos((-126 * Math.PI) / 180), y: Math.sin((-126 * Math.PI) / 180) },
  { id: "music", label: "music", x: Math.cos((162 * Math.PI) / 180), y: Math.sin((162 * Math.PI) / 180) },
];

const ORTHO_2: VecDef[] = [
  { id: "cat", label: "cat", x: 1, y: 0 },
  { id: "french", label: "French", x: 0, y: 1 },
];

const MODES: ModeDef[] = [
  {
    key: "ortho",
    tab: "cat + French",
    vectors: ORTHO_2,
    inputs: ["cat", "french"],
    threshold: null,
    aria: "Two perpendicular vectors cat and French added together with zero bleed.",
  },
  {
    key: "single",
    tab: "cat",
    vectors: STAR_5,
    inputs: ["cat"],
    threshold: 0.5,
    aria: "Five vectors spaced 72 degrees apart with only cat active. Neighbor leaks stay below the 0.5 threshold.",
  },
  {
    key: "pair",
    tab: "cat + music",
    vectors: STAR_5,
    inputs: ["cat", "music"],
    threshold: 0.5,
    aria: "Adding cat and music cancels horizontally and points up into French, triggering a ghost while losing both inputs.",
    tags: { french: "ghost" },
  },
];

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  parent?: Element,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(el);
  return el;
}

class SuperpositionStar extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });

    let modeIdx = 1;

    const styleEl = document.createElement("style");
    styleEl.textContent = styles;

    const wrap = document.createElement("section");
    wrap.className = "ss-wrap";
    wrap.setAttribute("aria-label", "Interactive 2D superposition diagram");

    const tabsEl = document.createElement("div");
    tabsEl.className = "ss-tabs";
    tabsEl.setAttribute("role", "tablist");

    const bodyEl = document.createElement("div");
    bodyEl.className = "ss-body";

    const svg = svgEl("svg", {
      class: "ss-svg",
      viewBox: "0 0 230 230",
      role: "img",
    });

    const barsEl = document.createElement("div");
    barsEl.className = "ss-bars";

    bodyEl.append(svg, barsEl);
    wrap.append(tabsEl, bodyEl);
    root.replaceChildren(styleEl, wrap);

    const tabButtons: HTMLButtonElement[] = [];

    const drawArrow = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      cls: string,
      marker: string,
    ) => {
      svgEl(
        "line",
        {
          x1: x1.toFixed(1),
          y1: y1.toFixed(1),
          x2: x2.toFixed(1),
          y2: y2.toFixed(1),
          class: cls,
          "marker-end": `url(#${marker})`,
        },
        svg,
      );
    };

    const render = () => {
      const m = MODES[modeIdx];
      tabButtons.forEach((btn, i) => {
        btn.setAttribute("aria-selected", String(i === modeIdx));
      });

      const inputVecs = m.vectors.filter((v) => m.inputs.includes(v.id));
      const sx = inputVecs.reduce((acc, v) => acc + v.x, 0);
      const sy = inputVecs.reduce((acc, v) => acc + v.y, 0);

      const cx = 115;
      const cy = 115;
      const scale = m.key === "ortho" ? 64 : 78;
      const toX = (x: number) => cx + x * scale;
      const toY = (y: number) => cy - y * scale;

      svg.replaceChildren();
      svg.setAttribute("aria-label", m.aria);

      const defs = svgEl("defs", {}, svg);
      const addMarker = (id: string, color: string, size: number) => {
        const mk = svgEl(
          "marker",
          {
            id,
            viewBox: "0 0 8 8",
            refX: 6.5,
            refY: 4,
            markerWidth: size,
            markerHeight: size,
            orient: "auto",
          },
          defs,
        );
        svgEl("path", { d: "M1 1.5 L6.8 4 L1 6.5 z", fill: color }, mk);
      };
      addMarker("mk-muted", "#555550", 5);
      addMarker("mk-input", "#a6a39c", 5.5);
      addMarker("mk-accent", "#c59178", 6);

      svgEl("circle", { cx, cy, r: scale, class: "ss-ring" }, svg);
      svgEl("line", { x1: 18, y1: cy, x2: 212, y2: cy, class: "ss-axis" }, svg);
      svgEl("line", { x1: cx, y1: 18, x2: cx, y2: 212, class: "ss-axis" }, svg);

      if (inputVecs.length === 2) {
        const [v1, v2] = inputVecs;
        svgEl(
          "line",
          {
            x1: toX(v1.x).toFixed(1),
            y1: toY(v1.y).toFixed(1),
            x2: toX(sx).toFixed(1),
            y2: toY(sy).toFixed(1),
            class: "ss-guide",
          },
          svg,
        );
        svgEl(
          "line",
          {
            x1: toX(v2.x).toFixed(1),
            y1: toY(v2.y).toFixed(1),
            x2: toX(sx).toFixed(1),
            y2: toY(sy).toFixed(1),
            class: "ss-guide",
          },
          svg,
        );
      }

      for (const v of m.vectors) {
        const isInput = m.inputs.includes(v.id);
        const dot = sx * v.x + sy * v.y;
        const active = m.threshold === null ? dot > 0.01 : dot > m.threshold;

        if (!(inputVecs.length === 1 && isInput)) {
          drawArrow(
            cx,
            cy,
            toX(v.x),
            toY(v.y),
            isInput ? "ss-vec is-input" : "ss-vec",
            isInput ? "mk-input" : "mk-muted",
          );
        }

        const pad = m.key === "ortho" ? 1.24 : 1.2;
        const lx = toX(v.x * pad);
        const ly = toY(v.y * pad) + (v.y < -0.5 ? 6 : v.y > 0.8 ? -2 : 4);
        const anchor =
          Math.abs(v.x) < 0.2 ? "middle" : v.x > 0 ? "start" : "end";
        const lbl = svgEl(
          "text",
          {
            x: lx.toFixed(1),
            y: ly.toFixed(1),
            "text-anchor": anchor,
            class: active
              ? "ss-label is-accent"
              : isInput
                ? "ss-label is-hi"
                : "ss-label",
          },
          svg,
        );
        lbl.textContent = v.label;
      }

      drawArrow(cx, cy, toX(sx), toY(sy), "ss-sum", "mk-accent");

      barsEl.replaceChildren();

      const minScore = -1;
      const maxScore = 1.1;
      const pct = (val: number) =>
        ((val - minScore) / (maxScore - minScore)) * 100;
      const zeroPct = pct(0);
      const threshPct = m.threshold !== null ? pct(m.threshold) : null;

      for (const v of m.vectors) {
        const score = sx * v.x + sy * v.y;
        const active =
          m.threshold === null ? score > 0.01 : score > m.threshold;

        const row = document.createElement("div");
        row.className = active ? "ss-row is-active" : "ss-row";

        const name = document.createElement("span");
        name.className = "ss-name";
        name.textContent = v.label;

        const track = document.createElement("div");
        track.className = "ss-track";

        const baseline = document.createElement("div");
        baseline.className = "ss-baseline";
        track.appendChild(baseline);

        const zero = document.createElement("div");
        zero.className = "ss-zero";
        zero.style.left = `${zeroPct}%`;
        track.appendChild(zero);

        if (threshPct !== null) {
          const th = document.createElement("div");
          th.className = "ss-thresh";
          th.style.left = `${threshPct}%`;
          th.title = "threshold 0.5";
          track.appendChild(th);
        }

        const bar = document.createElement("div");
        bar.className = "ss-bar";
        const pScore = pct(Math.max(minScore, Math.min(maxScore, score)));
        bar.style.left = `${Math.min(zeroPct, pScore)}%`;
        bar.style.width = `${Math.abs(pScore - zeroPct)}%`;
        track.appendChild(bar);

        const val = document.createElement("span");
        val.className = "ss-val";
        const signed = `${score >= 0 ? "+" : ""}${score.toFixed(2)}`;
        const tag = m.tags?.[v.id];
        val.textContent = tag ? `${signed} ${tag}` : signed;

        row.append(name, track, val);
        barsEl.appendChild(row);
      }
    };

    MODES.forEach((m, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.textContent = m.tab;
      btn.addEventListener("click", () => {
        modeIdx = i;
        render();
      });
      tabButtons.push(btn);
      tabsEl.appendChild(btn);
    });

    render();
  }
}

if (!customElements.get("superposition-star")) {
  customElements.define("superposition-star", SuperpositionStar);
}
