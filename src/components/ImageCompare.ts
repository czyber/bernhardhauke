import styles from "../styles/city-figures.css?inline";

// <image-compare before="a.webp" after="b.webp" before-label="…" after-label="…" at="45">
// Two pictures of the same window with a divider that can be dragged or moved with the arrow keys.

class ImageCompare extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const text = (name: string) => this.getAttribute(name) ?? "";
    if (!text("before") || !text("after")) return;
    const root = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = styles;
    const wrap = document.createElement("section");
    wrap.className = "wrap";
    const stage = document.createElement("div");
    stage.className = "stage compare";
    const make = (src: string, alt: string) => {
      const img = document.createElement("img");
      img.src = src;
      img.alt = alt;
      img.loading = "lazy";
      return img;
    };
    const after = make(text("after"), text("after-alt"));
    const before = make(text("before"), text("before-alt"));
    const edge = document.createElement("span");
    edge.className = "edge";
    const grip = document.createElement("span");
    grip.className = "grip";
    const tag = (cls: string, label: string) => {
      const span = document.createElement("span");
      span.className = `tag ${cls}`;
      span.textContent = label;
      return span;
    };
    const range = document.createElement("input");
    range.type = "range";
    range.min = "0";
    range.max = "100";
    range.step = "0.5";
    range.value = text("at") || "50";
    range.setAttribute("aria-label", text("label") || "Move the divider");
    const draw = () => {
      const x = `${range.value}%`;
      before.style.clipPath = `inset(0 ${100 - Number(range.value)}% 0 0)`;
      edge.style.left = x;
      grip.style.left = x;
    };
    // the thumb of a range input is not where the pointer is: take the pointer itself
    const follow = (event: PointerEvent) => {
      const box = stage.getBoundingClientRect();
      const share = ((event.clientX - box.left) / box.width) * 100;
      range.value = String(Math.min(100, Math.max(0, share)));
      draw();
    };
    range.addEventListener("input", draw);
    stage.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      stage.setPointerCapture(event.pointerId);
      range.focus({ preventScroll: true });
      follow(event);
    });
    stage.addEventListener("pointermove", (event) => {
      if (stage.hasPointerCapture(event.pointerId)) follow(event);
    });
    stage.append(
      after,
      before,
      edge,
      grip,
      tag("before", text("before-label") || "Before"),
      tag("after", text("after-label") || "After"),
      range,
    );
    wrap.append(stage);
    root.append(style, wrap);
    draw();
  }
}

if (!customElements.get("image-compare"))
  customElements.define("image-compare", ImageCompare);
