import styles from "../styles/feature-firings.css?inline";
import rawFeatures from "../data/feature-firings.json";

type DotTuple = [
  val: number,
  group: number,
  isTop: number,
  before: string,
  token: string,
  after: string,
];

interface FeatureEntry {
  id: number;
  title: string;
  kind: string;
  subtitle: string;
  n: number;
  max: number;
  common: [string, number][];
  dots: DotTuple[];
}

interface PlacedPoint {
  val: number;
  isTop: boolean;
  before: string;
  token: string;
  after: string;
  x: number;
  y: number;
}

const FEATURES = rawFeatures as unknown as FeatureEntry[];
const SVG_NS = "http://www.w3.org/2000/svg";
const MAX_OTHER_DOTS = 140;

interface ZoneLabel {
  frac: number;
  text: string;
  compactText?: string;
  anchor: "start" | "middle" | "end";
  hi?: boolean;
}

const ROW_LABELS: Record<
  number,
  { name: string; note: string; zones: ZoneLabel[] }
> = {
  7990: {
    name: "poet",
    note: "clean cluster",
    zones: [
      { frac: 0, text: "weak noise", anchor: "start" },
      { frac: 1, text: '"poet"', anchor: "end", hi: true },
    ],
  },
  679: {
    name: "country",
    note: "spectrum",
    zones: [
      {
        frac: 0,
        text: "town, city, county",
        compactText: "town, city",
        anchor: "start",
      },
      { frac: 0.34, text: "countries", anchor: "middle" },
      { frac: 1, text: '"country"', anchor: "end", hi: true },
    ],
  },
  10368: {
    name: '"behind the scenes"',
    note: "top-20 trap",
    zones: [
      {
        frac: 0,
        text: "room, ers, house…",
        compactText: "compound endings",
        anchor: "start",
      },
      { frac: 1, text: '"behind the scenes"', anchor: "end", hi: true },
    ],
  },
};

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

function sampleDots(dots: DotTuple[]): DotTuple[] {
  const tops = dots.filter((d) => d[2] === 1);
  const rest = dots.filter((d) => d[2] === 0);
  if (rest.length <= MAX_OTHER_DOTS) return [...rest, ...tops];
  const step = rest.length / MAX_OTHER_DOTS;
  const picked: DotTuple[] = [];
  for (let i = 0; i < MAX_OTHER_DOTS; i++) {
    picked.push(rest[Math.floor(i * step)]);
  }
  return [...picked, ...tops];
}

class FeatureFirings extends HTMLElement {
  private root = this.attachShadow({ mode: "open" });
  private cleanup?: () => void;

  connectedCallback() {
    this.cleanup?.();

    const featAttr = this.getAttribute("feature")?.trim();
    const selected = featAttr
      ? FEATURES.filter((f) => String(f.id) === featAttr)
      : FEATURES;
    const list = selected.length > 0 ? selected : FEATURES;
    const isSingle = list.length === 1;

    const styleEl = document.createElement("style");
    styleEl.textContent = styles;

    const fig = document.createElement("figure");
    fig.className = isSingle ? "sae-fig is-single" : "sae-fig";

    const rowsEl = document.createElement("div");
    rowsEl.className = "ff-rows";

    const footEl = document.createElement("div");
    footEl.className = "ff-foot";
    footEl.setAttribute("aria-live", "polite");

    const showLegend = () => {
      footEl.replaceChildren();

      const legend = document.createElement("span");
      legend.className = "ff-legend";

      const allKey = document.createElement("span");
      allKey.className = "ff-key";
      const allSw = document.createElement("span");
      allSw.className = "ff-swatch";
      allKey.append(allSw, "other firings");

      const topKey = document.createElement("span");
      topKey.className = "ff-key";
      const topSw = document.createElement("span");
      topSw.className = "ff-swatch is-top";
      topKey.append(topSw, "top 20");

      legend.append(allKey, topKey);

      const hint = document.createElement("span");
      hint.textContent = "hover or tap a dot";

      footEl.append(legend, hint);
    };

    const showReadout = (feat: FeatureEntry, p: PlacedPoint) => {
      footEl.replaceChildren();

      const readout = document.createElement("div");
      readout.className = "ff-readout";

      const val = document.createElement("span");
      val.className = "ff-readout-val";
      val.textContent = isSingle
        ? p.val.toFixed(1)
        : `#${feat.id} ${p.val.toFixed(1)}`;

      const beforeText = p.before.length > 34 ? `…${p.before.slice(-34)}` : p.before;
      const afterText = p.after.length > 24 ? `${p.after.slice(0, 24)}…` : p.after;

      const before = document.createElement("span");
      before.textContent = beforeText;

      const tok = document.createElement("span");
      tok.className = "ff-readout-tok";
      tok.textContent = p.token;

      const after = document.createElement("span");
      after.textContent = afterText;

      readout.append(val, before, tok, after);
      footEl.appendChild(readout);
    };

    showLegend();

    const rowRenderers: Array<() => void> = [];
    let activeClearHover: (() => void) | null = null;
    const controller = new AbortController();
    const { signal } = controller;

    for (const feat of list) {
      const meta = ROW_LABELS[feat.id] ?? {
        name: feat.title,
        note: feat.kind,
        zones: [],
      };
      const dots = sampleDots(feat.dots);

      const row = document.createElement("div");
      row.className = "ff-row";

      const head = document.createElement("div");
      head.className = "ff-head";

      const label = document.createElement("span");
      label.className = "ff-label";

      const idSpan = document.createElement("span");
      idSpan.className = "ff-id";
      idSpan.textContent = `#${feat.id}`;

      const nameSpan = document.createElement("span");
      nameSpan.textContent = meta.name;

      label.append(idSpan, nameSpan);

      const note = document.createElement("span");
      note.className = "ff-label-note";
      note.textContent = meta.note;

      head.append(label, note);

      const svg = svgEl("svg", {
        class: "ff-svg",
        role: "img",
        "aria-label": `${meta.name} (${meta.note}): distribution of feature firings from 0 to ${feat.max.toFixed(1)}, with the 20 strongest highlighted.`,
      });

      row.append(head, svg);
      rowsEl.appendChild(row);

      let placedPts: PlacedPoint[] = [];
      let hoverCircle: SVGCircleElement | null = null;
      let locked = false;

      const hideHover = () => {
        locked = false;
        hoverCircle?.setAttribute("visibility", "hidden");
      };

      const render = () => {
        const rect = svg.getBoundingClientRect();
        const W = Math.max(260, Math.round(rect.width || 680));
        const H = W < 500 ? 58 : 64;
        const padL = 4;
        const padR = 6;
        const axisY = H - 15;
        const midY = (axisY - 4) / 2 + 2;
        const lim = midY - 4;
        const R = W < 500 ? 1.8 : 2.1;
        const D = R * 2 + 1.1;

        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.replaceChildren();

        svgEl(
          "line",
          { x1: padL, y1: axisY, x2: W - padR, y2: axisY, class: "ff-axis" },
          svg,
        );

        for (const z of meta.zones) {
          const zx = padL + z.frac * (W - padL - padR);
          const text = svgEl(
            "text",
            {
              x: zx.toFixed(1),
              y: H - 2,
              "text-anchor": z.anchor,
              class: z.hi ? "ff-zone is-hi" : "ff-zone",
            },
            svg,
          );
          text.textContent = W < 480 && z.compactText ? z.compactText : z.text;
        }

        const sorted: PlacedPoint[] = dots
          .map(([val, , isTop, before, token, after]) => ({
            val,
            isTop: Boolean(isTop),
            before,
            token,
            after,
            x: padL + (val / feat.max) * (W - padL - padR),
            y: midY,
          }))
          .sort((a, b) => a.x - b.x);

        let seed = feat.id * 997 + 13;
        const rnd = () => {
          seed = (seed * 16807) % 2147483647;
          return seed / 2147483647;
        };

        const placed: PlacedPoint[] = [];
        for (const p of sorted) {
          let chosenY: number | null = null;
          for (let k = 0; ; k++) {
            const off =
              k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * D;
            if (Math.abs(off) > lim) break;
            const y = midY + off;
            let free = true;
            for (
              let j = placed.length - 1;
              j >= 0 && p.x - placed[j].x < D;
              j--
            ) {
              const q = placed[j];
              const dx = p.x - q.x;
              const dy = y - q.y;
              if (dx * dx + dy * dy < D * D) {
                free = false;
                break;
              }
            }
            if (free) {
              chosenY = y;
              break;
            }
          }
          p.y = chosenY !== null ? chosenY : midY + (rnd() * 2 - 1) * lim;
          placed.push(p);
        }
        placedPts = placed;

        const g = svgEl("g", {}, svg);
        // Draw gray dots first, terracotta top-20 on top
        placed
          .filter((p) => !p.isTop)
          .forEach((p) => {
            svgEl(
              "circle",
              { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: R, class: "ff-dot" },
              g,
            );
          });
        placed
          .filter((p) => p.isTop)
          .forEach((p) => {
            svgEl(
              "circle",
              {
                cx: p.x.toFixed(1),
                cy: p.y.toFixed(1),
                r: R + 0.25,
                class: "ff-dot is-top",
              },
              g,
            );
          });

        hoverCircle = svgEl(
          "circle",
          {
            r: (R + 3).toFixed(1),
            class: "ff-hover",
            visibility: "hidden",
          },
          svg,
        );
      };

      const findNearest = (clientX: number, clientY: number) => {
        const r = svg.getBoundingClientRect();
        const mx = clientX - r.left;
        const my = clientY - r.top;
        let best: PlacedPoint | null = null;
        let bestD2 = 16 * 16;
        for (const p of placedPts) {
          const dx = p.x - mx;
          const dy = p.y - my;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestD2) {
            bestD2 = d2;
            best = p;
          }
        }
        return best;
      };

      const focusPoint = (p: PlacedPoint, lock: boolean) => {
        if (activeClearHover && activeClearHover !== hideHover) {
          activeClearHover();
        }
        activeClearHover = hideHover;
        locked = lock;
        hoverCircle?.setAttribute("cx", p.x.toFixed(1));
        hoverCircle?.setAttribute("cy", p.y.toFixed(1));
        hoverCircle?.setAttribute("visibility", "visible");
        showReadout(feat, p);
      };

      svg.addEventListener(
        "pointermove",
        (e) => {
          if (e.pointerType !== "mouse" || locked) return;
          const p = findNearest(e.clientX, e.clientY);
          if (!p) {
            hideHover();
            showLegend();
            return;
          }
          focusPoint(p, false);
        },
        { signal },
      );

      svg.addEventListener(
        "pointerleave",
        (e) => {
          if (e.pointerType !== "mouse" || locked) return;
          hideHover();
          showLegend();
        },
        { signal },
      );

      svg.addEventListener(
        "click",
        (e) => {
          const p = findNearest(e.clientX, e.clientY);
          if (!p) {
            hideHover();
            showLegend();
            return;
          }
          focusPoint(p, true);
        },
        { signal },
      );

      rowRenderers.push(render);
    }

    const customCaption = this.getAttribute("caption")?.trim();
    if (customCaption || !isSingle) {
      const caption = document.createElement("figcaption");
      caption.textContent =
        customCaption ||
        "Every dot is one firing of the feature, from weak on the left to strong on the right, with the top 20 highlighted. #7990 splits cleanly from noise; #679 ramps across related places (town, city, county → countries → country); #10368 spends 95% of its firings on compound-word endings near zero.";
      fig.append(rowsEl, footEl, caption);
    } else {
      fig.append(rowsEl, footEl);
    }
    this.root.replaceChildren(styleEl, fig);

    const drawAll = () => {
      for (const r of rowRenderers) r();
    };

    const ro = new ResizeObserver(drawAll);
    ro.observe(fig);
    drawAll();

    this.cleanup = () => {
      ro.disconnect();
      controller.abort();
    };
  }

  disconnectedCallback() {
    this.cleanup?.();
    this.cleanup = undefined;
  }
}

if (!customElements.get("feature-firings")) {
  customElements.define("feature-firings", FeatureFirings);
}
