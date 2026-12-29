import styles from "../styles/city-figures.css?inline";
import { tramPosition, type Stop } from "../lib/tram-position";

// <tram-clock>: the feed knows when a tram leaves its stops, never where it is.

const START = 14 * 3600 + 2 * 60;
const STOPS: (Stop & { short: string })[] = [
  { name: "Schwarzenbergplatz", short: "Schwarzenbergpl.", at: 0, leaves: 0 },
  { name: "Oper, Karlsplatz", short: "Oper", at: 407, leaves: 90 },
  { name: "Burgring", short: "Burgring", at: 831, leaves: 180 },
];
const DELAY = 60;
const END = 200;
const TRACK = 96;
const NS = "http://www.w3.org/2000/svg";

const clock = (seconds: number) => {
  const s = START + Math.round(seconds);
  return [s / 3600, (s / 60) % 60, s % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");
};

class TramClock extends HTMLElement {
  private stop?: () => void;

  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = styles;
    const wrap = document.createElement("section");
    wrap.className = "wrap";
    wrap.setAttribute("aria-label", "Estimating where a tram is");

    const add = (
      parent: Element,
      tag: string,
      attributes: Record<string, string | number>,
      text = "",
    ) => {
      const node = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attributes))
        node.setAttribute(k, String(v));
      node.textContent = text;
      parent.append(node);
      return node;
    };
    // a narrow drawing on phones, so the names stay readable
    const narrow = matchMedia("(max-width: 520px)").matches;
    const width = narrow ? 380 : 760;
    const LEFT = narrow ? 24 : 60;
    const RIGHT = width - LEFT;
    const rim = narrow ? 22 : 40;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${width} 168`);
    svg.setAttribute("role", "img");
    svg.setAttribute(
      "aria-label",
      "A tram between three stops on the Ringstrasse",
    );
    const x = (metres: number) =>
      LEFT + (metres / STOPS[2].at) * (RIGHT - LEFT);
    add(svg, "line", {
      x1: LEFT - rim,
      x2: RIGHT + rim,
      y1: TRACK,
      y2: TRACK,
      stroke: "var(--gray-500)",
      "stroke-width": 1,
    });
    const times = STOPS.map((s, i) => {
      const anchor = i === 0 ? "start" : i === 2 ? "end" : "middle";
      const tx = i === 0 ? LEFT - rim : i === 2 ? RIGHT + rim : x(s.at);
      add(svg, "circle", {
        cx: x(s.at),
        cy: TRACK,
        r: 4,
        fill: "var(--bg)",
        stroke: "var(--accent)",
        "stroke-width": 1.5,
      });
      add(
        svg,
        "text",
        { x: tx, y: TRACK + 34, "text-anchor": anchor, class: "strong" },
        narrow ? s.short : s.name,
      );
      return add(svg, "text", {
        x: tx,
        y: TRACK + 54,
        "text-anchor": anchor,
        class: "known",
      });
    });
    const tram = add(svg, "g", {});
    add(tram, "rect", {
      x: -24,
      y: -17,
      width: 48,
      height: 13,
      rx: 3,
      fill: "var(--text)",
    });
    add(tram, "rect", {
      x: -24,
      y: -10,
      width: 48,
      height: 6,
      fill: "var(--accent)",
    });
    const where = add(tram, "text", {
      x: 0,
      y: -30,
      "text-anchor": "middle",
      class: "strong",
    });

    const controls = document.createElement("div");
    controls.className = "controls";
    const play = document.createElement("button");
    play.type = "button";
    const range = document.createElement("input");
    range.type = "range";
    range.min = "0";
    range.max = String(END + DELAY);
    range.step = "1";
    range.value = "55";
    range.setAttribute("aria-label", "Time");
    const now = document.createElement("output");
    const late = document.createElement("button");
    late.type = "button";
    late.textContent = "Report a delay";
    late.setAttribute("aria-pressed", "false");
    controls.append(play, range, now, late);

    const note = document.createElement("p");
    note.className = "note";

    let delayed = false;
    let frame = 0;
    let last = 0;
    let time = Number(range.value);
    const plan = () =>
      STOPS.map((s, i) => ({
        ...s,
        leaves: s.leaves + (delayed && i === 2 ? DELAY : 0),
      }));
    const draw = () => {
      const stops = plan();
      const metres = tramPosition(stops, time);
      tram.setAttribute("transform", `translate(${x(metres)} ${TRACK})`);
      where.setAttribute(
        "text-anchor",
        metres < 90 ? "start" : metres > 740 ? "end" : "middle",
      );
      where.textContent = `${Math.round(metres)} m, estimated`;
      stops.forEach((s, i) => {
        times[i].textContent = `leaves ${clock(s.leaves)}`;
      });
      now.textContent = clock(time);
      range.value = String(time);
      note.textContent = delayed
        ? "The feed now says Burgring is a minute late. Same tram, same track, but it has to take longer between the last two stops."
        : "The three departure times come from the feed. Everything between them is a guess: as far along the track as the time is far along the clock.";
      play.textContent = frame ? "Pause" : "Play";
    };
    const step = (stamp: number) => {
      time += ((stamp - (last || stamp)) / 1000) * 22;
      last = stamp;
      const end = delayed ? END + DELAY : END;
      if (time >= end) {
        time = end;
        frame = 0;
      } else frame = requestAnimationFrame(step);
      draw();
    };
    this.stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    };
    play.addEventListener("click", () => {
      if (frame) this.stop?.();
      else {
        if (time >= (delayed ? END + DELAY : END)) time = 0;
        last = 0;
        frame = requestAnimationFrame(step);
      }
      draw();
    });
    range.addEventListener("input", () => {
      this.stop?.();
      time = Number(range.value);
      draw();
    });
    late.addEventListener("click", () => {
      delayed = !delayed;
      late.setAttribute("aria-pressed", String(delayed));
      draw();
    });

    wrap.append(svg, controls, note);
    root.append(style, wrap);
    draw();
  }

  disconnectedCallback() {
    this.stop?.();
  }
}

if (!customElements.get("tram-clock"))
  customElements.define("tram-clock", TramClock);
