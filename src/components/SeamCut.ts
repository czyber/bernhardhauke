import styles from "../styles/city-figures.css?inline";
import { cheapestCut } from "../lib/seam-cut";

// <seam-cut>: joining two paintings of the same river along the cheapest line,
// first without and then with a rule that protects the bridge.

const ROWS = 17;
const COLUMNS = 44;
const CELL = 16;
const NS = "http://www.w3.org/2000/svg";
const BRIDGE = { row: 8, from: 12, to: 32 };

// The river runs from top to bottom and leans to the right.
const river = (r: number) => 15 + r * 0.75;
const isWater = (r: number, c: number) => c >= river(r) && c < river(r) + 9;
const isBridge = (r: number, c: number) =>
  Math.abs(r - BRIDGE.row) <= 0 && c >= BRIDGE.from && c <= BRIDGE.to;
// Fixed "random" numbers: how much the two paintings disagree on land.
const wobble = (r: number, c: number) => {
  const n = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const difference = (r: number, c: number) =>
  isBridge(r, c) ? 7 : isWater(r, c) ? 1 : 5 + 4 * wobble(r, c);

class SeamCut extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = styles;
    const wrap = document.createElement("section");
    wrap.className = "wrap";
    wrap.setAttribute("aria-label", "Finding the seam between two paintings");
    const tabs = document.createElement("div");
    tabs.className = "tabs";
    const make = (label: string) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      return button;
    };
    const cheap = make("Cheapest line");
    const safe = make("Never cut a bridge");
    tabs.append(cheap, safe);

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${COLUMNS * CELL} ${ROWS * CELL}`);
    svg.setAttribute("role", "img");
    const add = (tag: string, attributes: Record<string, string | number>) => {
      const node = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attributes))
        node.setAttribute(k, String(v));
      svg.append(node);
      return node;
    };
    const cells: { r: number; c: number; node: Element }[] = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLUMNS; c++)
        cells.push({
          r,
          c,
          node: add("rect", {
            x: c * CELL + 1,
            y: r * CELL + 1,
            width: CELL - 2,
            height: CELL - 2,
          }),
        });
    const line = add("path", {
      fill: "none",
      stroke: "var(--accent)",
      "stroke-width": 3,
      "stroke-linejoin": "round",
    });
    const note = document.createElement("p");
    note.className = "note";
    note.setAttribute("aria-live", "polite");

    const draw = (protect: boolean) => {
      const cost = Array.from({ length: ROWS }, (_, r) =>
        Array.from({ length: COLUMNS }, (_, c) =>
          protect && isBridge(r, c) ? Infinity : difference(r, c),
        ),
      );
      const path = cheapestCut(cost);
      if (!path) return;
      const edge = new Array<number>(ROWS).fill(0);
      for (const [r, c] of path) edge[r] = Math.max(edge[r], c);
      // cells on the left of the line come from the old painting
      for (const { r, c, node } of cells) {
        const old = c <= edge[r];
        const [water, land, bridge] = old
          ? ["#2f4a50", "#34352f", "#d8d2c4"]
          : ["#3d6670", "#4a4d40", "#c59178"];
        node.setAttribute(
          "fill",
          isBridge(r, c) ? bridge : isWater(r, c) ? water : land,
        );
      }
      line.setAttribute(
        "d",
        path
          .map(
            ([r, c], i) =>
              `${i ? "L" : "M"}${(c + 1) * CELL} ${(r + 0.5) * CELL}`,
          )
          .join(" "),
      );
      const cut = path.filter(([r, c]) => isBridge(r, c)).length > 0;
      svg.setAttribute(
        "aria-label",
        cut
          ? "The line follows the river and cuts through the bridge"
          : "The line leaves the river and goes around the end of the bridge",
      );
      note.textContent = cut
        ? "Water looks the same in both paintings, so the line follows the river. The bridge costs a little more, but only for one step. Result: half of an old bridge meets half of a new one."
        : "Crossing the bridge now costs infinity. The line leaves the water, walks around the end of the bridge on land, and the whole bridge comes from one painting.";
      cheap.setAttribute("aria-pressed", String(!protect));
      safe.setAttribute("aria-pressed", String(protect));
    };
    cheap.addEventListener("click", () => draw(false));
    safe.addEventListener("click", () => draw(true));
    wrap.append(tabs, svg, note);
    root.append(style, wrap);
    draw(false);
  }
}

if (!customElements.get("seam-cut")) customElements.define("seam-cut", SeamCut);
