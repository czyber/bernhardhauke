import styles from "../styles/steering-demo.css?inline";
import rawData from "../data/steering-examples.json";

type Strength = "0" | "20" | "40" | "80";

interface FeatureData {
  key: string;
  label: string;
  tag: string;
  outputs: Record<Strength, string>;
}

interface PromptData {
  prompt: string;
  short: string;
  features: FeatureData[];
}

const DATA = rawData as unknown as PromptData[];
const STRENGTHS: Strength[] = ["0", "20", "40", "80"];

class SteeringDemo extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });

    let promptIdx = 0;
    let featIdx = 0;
    let strength: Strength = "20";

    const styleEl = document.createElement("style");
    styleEl.textContent = styles;

    const wrap = document.createElement("section");
    wrap.className = "sd-wrap";
    wrap.setAttribute("aria-label", "Recorded GPT-2 steering outputs");

    const topBar = document.createElement("div");
    topBar.className = "sd-bar";

    const featTabs = document.createElement("div");
    featTabs.className = "sd-tabs";
    featTabs.setAttribute("role", "tablist");
    featTabs.setAttribute("aria-label", "Feature to steer");

    const promptGroup = document.createElement("div");
    promptGroup.className = "sd-prompts";
    promptGroup.setAttribute("role", "group");
    promptGroup.setAttribute("aria-label", "Prompt");

    topBar.append(featTabs, promptGroup);

    const ctrlBar = document.createElement("div");
    ctrlBar.className = "sd-bar";

    const strengthGroup = document.createElement("div");
    strengthGroup.className = "sd-strengths";
    strengthGroup.setAttribute("role", "group");
    strengthGroup.setAttribute("aria-label", "Steering strength");

    const strengthLbl = document.createElement("span");
    strengthLbl.className = "sd-label";
    strengthLbl.textContent = "strength";
    strengthGroup.appendChild(strengthLbl);

    const tagEl = document.createElement("span");
    tagEl.className = "sd-tag";

    ctrlBar.append(strengthGroup, tagEl);

    const output = document.createElement("pre");
    output.className = "sd-output";
    output.setAttribute("aria-live", "polite");

    const promptSpan = document.createElement("span");
    promptSpan.className = "sd-prompt";

    const genSpan = document.createElement("span");
    genSpan.className = "sd-gen";

    output.append(promptSpan, genSpan);

    const featButtons: HTMLButtonElement[] = [];
    const promptButtons: HTMLButtonElement[] = [];
    const strengthButtons: HTMLButtonElement[] = [];

    const render = () => {
      const p = DATA[promptIdx];
      const f = p.features[featIdx];
      const cont = f.outputs[strength];
      const sep = /^[,.:;!?]/.test(cont) ? "" : " ";

      featButtons.forEach((btn, i) => {
        btn.setAttribute("aria-selected", String(i === featIdx));
      });
      promptButtons.forEach((btn, i) => {
        btn.setAttribute("aria-pressed", String(i === promptIdx));
      });
      strengthButtons.forEach((btn, i) => {
        btn.setAttribute("aria-pressed", String(STRENGTHS[i] === strength));
      });

      tagEl.textContent = strength === "0" ? "baseline" : f.tag;
      promptSpan.textContent = p.prompt;
      genSpan.textContent = `${sep}${cont}`;
    };

    DATA[0].features.forEach((f, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.textContent = f.label;
      btn.addEventListener("click", () => {
        featIdx = i;
        render();
      });
      featButtons.push(btn);
      featTabs.appendChild(btn);
    });

    DATA.forEach((p, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = p.short;
      btn.addEventListener("click", () => {
        promptIdx = i;
        render();
      });
      promptButtons.push(btn);
      promptGroup.appendChild(btn);
    });

    STRENGTHS.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = s;
      btn.addEventListener("click", () => {
        strength = s;
        render();
      });
      strengthButtons.push(btn);
      strengthGroup.appendChild(btn);
    });

    wrap.append(topBar, ctrlBar, output);
    root.replaceChildren(styleEl, wrap);
    render();
  }
}

if (!customElements.get("steering-demo")) {
  customElements.define("steering-demo", SteeringDemo);
}
