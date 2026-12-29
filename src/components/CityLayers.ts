import styles from "../styles/city-figures.css?inline";

// <city-layers base="/articles/…/layer-" layers='[["data","City data","note"], …]'>
// One place in the city, one picture per step. All pictures show exactly the same
// window, so the next step can be wiped over the last one.

type Layer = [file: string, tab: string, note: string];

class CityLayers extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    let layers: Layer[];
    try {
      layers = JSON.parse(this.getAttribute("layers") ?? "[]");
    } catch {
      return;
    }
    const base = this.getAttribute("base") ?? "";
    if (!layers.length || !base) return;

    const root = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = styles;
    const wrap = document.createElement("section");
    wrap.className = "wrap";
    wrap.setAttribute(
      "aria-label",
      this.getAttribute("label") ?? "One place, step by step",
    );
    const tabs = document.createElement("div");
    tabs.className = "tabs";
    tabs.setAttribute("role", "tablist");
    const stage = document.createElement("div");
    stage.className = "stage";
    stage.id = "stage";
    stage.setAttribute("role", "tabpanel");
    const edge = document.createElement("span");
    edge.className = "edge";
    const note = document.createElement("p");
    note.className = "note";
    note.setAttribute("aria-live", "polite");

    const images = layers.map(([file, tab], i) => {
      const img = document.createElement("img");
      img.alt = i ? "" : tab;
      img.decoding = "async";
      img.src = `${base}${file}.webp`;
      img.style.zIndex = "0";
      return img;
    });
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let current = 0;
    let order = 1;
    let running: Animation[] = [];

    const buttons = layers.map(([, tab], i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = tab;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", "stage");
      button.addEventListener("click", () => show(i));
      return button;
    });

    const show = (i: number, first = false) => {
      if (i === current && !first) return;
      const forward = i > current;
      for (const a of running) a.finish();
      running = [];
      images[i].style.zIndex = String(++order);
      edge.style.zIndex = String(order + 1);
      images[i].alt = layers[i][1];
      note.textContent = layers[i][2];
      buttons.forEach((b, k) => {
        b.setAttribute("aria-selected", String(k === i));
        b.tabIndex = k === i ? 0 : -1;
      });
      if (!first && !calm.matches) {
        const time = {
          duration: 900,
          easing: "cubic-bezier(.6,0,.2,1)",
          fill: "none" as const,
        };
        running = [
          images[i].animate(
            forward
              ? [
                  { clipPath: "inset(0 100% 0 0)" },
                  { clipPath: "inset(0 0 0 0)" },
                ]
              : [
                  { clipPath: "inset(0 0 0 100%)" },
                  { clipPath: "inset(0 0 0 0)" },
                ],
            time,
          ),
          edge.animate(
            forward
              ? [
                  { left: "0%", opacity: 1 },
                  { left: "100%", opacity: 1 },
                ]
              : [
                  { left: "100%", opacity: 1 },
                  { left: "0%", opacity: 1 },
                ],
            time,
          ),
        ];
      }
      current = i;
    };

    tabs.addEventListener("keydown", (event) => {
      const step =
        event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const next = (current + step + layers.length) % layers.length;
      show(next);
      buttons[next].focus();
    });

    tabs.append(...buttons);
    stage.append(...images, edge);
    wrap.append(tabs, stage, note);
    root.append(style, wrap);
    show(Math.max(0, Number(this.getAttribute("start")) || 0), true);
  }
}

if (!customElements.get("city-layers"))
  customElements.define("city-layers", CityLayers);
