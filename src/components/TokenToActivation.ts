import styles from "../styles/token-to-activation.css?inline";

// Real GPT-2 small residual stream for " chat" (token 8537, position 1) in "Le chat dort.":
// the embedding, then the stream after each of blocks 1–6 (hidden_states[0..6]).
// Each character is one of the 768 slots, encoding (|value| / s)^0.6 on a 0–61 scale,
// with s = 5.84, the 98th percentile of |value| after block 6 (one scale for all rows).
const LAYERS = [
  "5756259236807653465j41762386185455227532119723813843l945b24964856749236b80656976226348o65567476664552988472436217446l25957318484742628267778439a8662746661a469784491436c57359656a563417255546584861791197473246575276d7375316a6527257444b32321a90a763a873257265862215ab7236111de3225i59634444224f9414886a274r2346641725g87475521h24856636341298356757151652492789456p50231394747571796735j63848747557b5738743128725474617615224837628795514282b57457596h41364736665138aa4518838453a845957355866866354923b46268568f1488525182345295873b3656346454n64756986544n43a8753134l78a40447455412g44877411351453f346a42b55734594a5482864432a4666384c474a29c92691659a12835372549c2458535544b977e61a3b53876p414s6735l375714a4455258a5788e545932b66984644546c3cd1315656a658396625a81363g8756273576p58675617534",
  "gbdk8aDn8irp98dnuidppiuqco97fvmdjck74aohm77lojrigfyhrn9ensjGs96oZbmab9olb4x787u5kbamowDjlreypghlvinKiZn9hmdfdIs9bCtgtnlkwejadiabf5kk499eb57emch0CiydDu8Fsockija5lqocm2jxaaco4fak4iAp1nfxpsk49vaoq7nuhl896gEtusibtedseImnbkuoc6h3hba4jjhtd6a8y7pn3rm5nisk9dpl5nby7e7lxebeofZCuxMy4cBtzhslnfmjiHehZDbG7hkpns4yumynl85hB6bvk9gls9fvrnjze7Z241cfnbkgqpbnzbkshaofsiv686eoc3fihFjekomcimdioZAIbOg4jpnm8s5lddjhkqte644s4pq8aeemaf9wdcuniku6vjcht4l7imd9njgx1n9sbf6ozr9Z6llaf95oBv2wpEwpup7bh8rsvpdb58riYekjFlnslbkptEgkgqdojdEiurkhfbqjdeqFkfolnucf7m7eG3jeljvHocrdurixbgjqlmgC3zGc29af7tis9oeh7lFxbb5jjl5gtlexkf2ecg8lau9nybk286lagl9kicotssjfjqnrjgbzandv3j7xjc8wf29gzkryggbfdjdGqp8dujqs6byanhcij5m8c2xcmt7L9dv69Dtcmmfeecrj3fihfcmn88kcncBlrcdrjoDedih6soBkawvjgikhfeeA4ls4gvNeel38cn7gV8n8gsl4ucaj",
  "o99ahgzukhqlfjgwsodfxlvta5bajumcnjmamcnld2ekiAyrkiDnwignhyqFzhciZdh59gokbgw336y7ohdjzDzjkyezf1newjhKdZjfisei6Qqd6Crhnwkpsgoe2mbnfainieegh89awdqbImJhzz5GCmdecArnivrcm8uth9fo5lci9uEr2sfymrodkBkqugsohldeamEsvsdbkirudHjigktocabplefcekoppee9wdrpkjn8kgxk5fsngqdzdkjou6j8p4ZMwDKxjbEtxitvsg7stKkkZz9zefkqkA2Aokzqgi8bA5liodllz9gncmixf8Zp20jhs4707wkuL9ii8m2rrex4k8iq88fjnBl7bol2i9i4vZFLkPd5mvvdj7dmmhoiiyq15adulmec9qq5cg9E5bCvwdBbA5cgx4jeihp6ffgCcucv77emysjZgfmj1ibszz5zuDrgtzgk65omytlfj6xdXmrkLinCefapxOeipqepd3Gfrse5njs8chouqggohycibhn9CbilohrDq5rnruvBblhqxpcG7CH7b74qjxtv5jhp2wKt6baejmp6yg8snfgb7a7n9u7gvikd4dmbpk9p4cgnutffjukv4i6FjtnDb5dvp8mqb2jcNuqBga54bpaDqba2shqpfnDahidpocb2cmgiqlaUhjtg9xsdBmmh9bfi99kk6hmtghkfs9Bus7ayesCbikcbtwwlfvzjfllqjj2yaduf2uKb9w8a0245Ucoj5tlnzb3r",
  "ll42cgAkefpmekpqukjnDcCxh677lxmbsoqhq7ic93lnjDyk4pBpqjho3xkApbhlZpq9c8zanfwbchB9wg9ftLxojBaykhsayceGfZ94qnhn5UpgfBl9tpdBxkilfmdtd2sr6goieg6hwhv6LqKfwzbGvigcnzt3iww7oqrpa5fqfh8mdyCpcu4zkin0lE9jupqnjoe7aoDjtwkjhftlgFm5geIqbbbphdcgcku5ohg1w6xshduiheAu4jwjanftgllsB9eamaZJxCMAi6CuthstxjauuVaiZsgCebnqpA5F7hzwmnagw8okq3hoBdfiginy6aZk1gwgrh9e1vexPmejllbtsjBnfikd4enbuJ3bfqr7c2kfyZHOhOkbuzp7t47pr8vsawlh6fdupjec7rqfnidD5jvrB9A4rf7ezgichekg9sdBlwbpga4voApZflrd2p7wnoeDqCtgBxbr8iliByjkn5ubWnroIkpzfl3kAR2knqfqjaFfiu46hcog9npsmnfkhEf27esiAielxssHvisajwvz9kgkwpmHfBQdfaimqFwnasog9sQu97d28rrdu38puggbcf6l7viapk7kj7v4edhddcjjrv9jdznueflIstiG93awnehqi9m2VtyB79a1fk9ItlaiumttclK8a5fkpdd4gtckng6Umiso5yz8wpmcb88laehkbbcte9gkA8yBrabHhoB9kcabyvusaxIgemnrkq6wbgwn3jO75ub4h9jezael7wosD8gk",
  "gkdheiwom2qtcqrtqgggCizwkdfclDeetmqlc6fh85efoCzujhxwlehnarmH45qhZuwiodA4nmHdbew7Gnd8tNBrmC3seiAmB9lBgZ9aulibhZmeizhims3Euklq9mkt5kBt3puhio8lydv6QqNhHDgHrs46syua5Fx6osFe37kope2zbAGuguhncgsdnCfiplukrzhh6nLlrJlek9w7dGfpkbWheegshji5iaxmuemfAeBp4ctouaAB4kxtgmaDjowpG4eixnZNzJOyd6ECtnplBh5upRi8ZvmIbimvxCfA9kCAwu5qB6odj26pB9k7dgqAheZ28fGqqoclgAltQs9gqo8sxmAspmnsf2ldBPlmlrene9bmEZKRcSb6wJjerfiwlczvdAorf7nABj9cqqgoHnfGd9DwDivmifi8Cpbfg4of7DeIvsdkglbtgwrZ6kydhv2EwulWeMxgGA5k8aogDElm3er9V9ArSlzDdtelxVmso5vkp5Efmshjg9wnkpmqvgfjbM8ddsx5xfkrzFsIvrrchxtIdrgkAnsGnyPbcakwzHwokopgmyTv4ea3ddwjnnclwt96gkfluG5hp3f4poAalgnsb6jilqlheCiwdftHBqoIkfgqngiqn15dZqxHahm8ddqEnokazfwDeuQ0bjlcsn5cqukkejnSsmCubBBcDrpfh5jtfde66gctfem9zamvrldH6ozlhfdmwkDqdADg9kstdm1FfeCjdwNe7Dig3ezevgln7lnszbqr",
  "8jhnjjxcp4quhxnCqifoHkyregc3rBhbAkthih8i3d25ozzyanvpp9jlbmoDa6reZrBphfzpmiGf5aw2RsbjsQFqsDctdmCpDnfFiZcdrpeleZtrqBmlaB5FujqkfufxamHyhsj8hqedtovoSpPhNJmGqshhyuwabMufstB37jqms6hwbCLvoD8i79rklJdbqgslkGpjchQnCKuw49vfhCenqiWfibkpqbo6ddvltcr8AlGo45AjxczE1nFrmncGlnzkG5elDdZLBGNJrlwzxlnoBl9ApVb2ZmlI9mkqywfBefJvCEdvAhxoqcagBofefrmwkpZg8oLsmjcriDqrWwcfhnhryvDuvnmqoelbDSbonw6jan1nBZOT6S4kzGfjlkgEoiAwgDpu9adBFt6ihudeUudH9aHtElwhe4lnCrdgn6neeL8yyyblc8bs5wwZ9lwpltaCqkdZdNwjMzbq3lugHEcqd3n7VywmS9AHbphfyXnvfgyow9J6hvjgnfrjaloqykn9aOfjhoBcDnirvDtIAmxlkzqOcm5mOplFyAWcb08uHCEl2plgfGXsn77bdbB7fq7muqpbiAcqwzlgpcgilkBfn9vxg4iiirjldCgze6sEFvtPupbsa4fylhdhZptH92s4jiuIoprdFwpF6vSg7rjgtmgliypprnfUskFzkAH5Dst6skawc7acfj2egkhbvagBwx6L8xDtd89gmtHf9BFgasps3feAgkHrdKN5bD7fgqCgDpeo8wrxH6ml",
  "ei9tAkwvvfwvjDoEnp7jDjwokssdmDk9Bfk7ks7qegehlwBygpAixklfldbB7bD6ZpCp88HxciGl7lweZqegAVLqyC9AbryAEveDjZnctDombZtyuIvnmx6Cvhv2bCbEkhMF7vjbfpa9tsFvScSkOBqDxqsqvxrk4QvkwxPbc2wkybsy8BOkmL5e93p8wSfmqfsnfIjmfeZoCJqy8rxmnEhqFkVkskmonkvglpugu6tawpzq99Bpo9yEp8GykwpIjnBcFd2hJ9ZFJFKJruyxzronIgmF5Y6lZkeEge1qyw8y5lOmzCluqxspyqjeHunesClztnZm4pPqpqjubwxsXCj35ljytBzrwtCuukt6CUdnsG8iaqlnwZOWeV9dAEanAdoAwnFAjGxBnghxGmaonrf7REiGd5JAOrro9cspDvhhrm3q8LjFECreahfkrpAZ8txuxtgGvkcZmHwvWGgrjylaKDbveiq9VZz9Z5xHilkoGYpB98wusfNjkvrefntdqyrtueln9QcqbxBeDgjizGuKBeyoqviU9m65PrtHGCZ89a7uMFKj9ocdoBWmy5ea4jzmuthcvAvgmAbpGAmkligl9uFqo8ujnivplugqbC7DelqMBApSAkhwiccsmlnjZtpK91plhivEfrfcKimG6wSjazttspbsnBoitvdXhoIzmFI7rqzmol3EdgklgmccapgcC77yND3IbrFve25gjtOjoEJgbwuz1kmDqpKH8ZT3cLciqtC6KogqgpnxNhB9",
];

const ALPHA =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
const L = LAYERS.map((row) =>
  Float32Array.from(row, (c) => ALPHA.indexOf(c) / 61),
);
const N = 768;
const SAE_LAYER = 6;
const BLOCKS = 12;

// ---- timeline (ms) ---------------------------------------------------------
const T = {
  hl: [300, 1100] as const, // the token lights up
  emb: [1100, 1500] as const, // embedding station fills
  fill: [1300, 2600] as const, // dots appear (embedding pattern)
  block0: 3000, // block k starts at block0 + (k-1) * per
  per: 1500,
  move: 450,
  morph: [450, 1150] as const,
  tap: [12000, 12600] as const,
  fade: [15600, 16400] as const,
  cycle: 16900,
};
const FINAL = 14000; // a moment in the final hold, used for reduced motion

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
    <div class="tf-anim" role="img" aria-label="The token “chat”, from the sentence “Le chat dort”, enters GPT-2 small. Its embedding is a faint pattern of 768 dots. As it passes blocks 1 to 6, each block adds to the pattern and it grows brighter and more varied. After block 6 the pattern is copied out to inspect, while blocks 7 to 12 carry on.">
      <div class="tf-sentence" aria-hidden="true"><span class="tf-ctx">Le</span><span class="tf-tok"> chat</span> dort.</div>

      <div class="tf-track" aria-hidden="true">
        <div class="tf-line"></div>
        <div class="tf-fill"></div>
        <div class="tf-stations"></div>
        <div class="tf-tap">we read here</div>
      </div>

      <canvas class="tf-grid" aria-hidden="true"></canvas>

      <div class="tf-legend">
        <span class="tf-legend-text" aria-hidden="true">768 numbers<span class="tf-wide"> · one dot each</span> · brighter = larger</span>
        <button class="tf-replay" type="button">replay</button>
      </div>
    </div>
    <figcaption>GPT-2 turns the token “chat” into a list of 768 numbers, drawn here as dots and wrapped into rows like text. Each block adds to these numbers rather than replacing them. After block 6, we pull this list out to inspect it.</figcaption>
  </figure>
`;

interface Station {
  el: HTMLDivElement;
  box: HTMLSpanElement;
  state: string;
}

class TokenToActivation extends HTMLElement {
  private root = this.attachShadow({ mode: "open" });
  private cleanup?: () => void;

  connectedCallback() {
    this.cleanup?.();
    this.root.replaceChildren(template.content.cloneNode(true));

    const fig = this.root.querySelector<HTMLElement>(".sae-fig")!;
    const anim = fig.querySelector<HTMLElement>(".tf-anim")!;
    const tok = fig.querySelector<HTMLElement>(".tf-tok")!;
    const track = fig.querySelector<HTMLElement>(".tf-track")!;
    const line = fig.querySelector<HTMLElement>(".tf-line")!;
    const fill = fig.querySelector<HTMLElement>(".tf-fill")!;
    const tap = fig.querySelector<HTMLElement>(".tf-tap")!;
    const stationsEl = fig.querySelector<HTMLElement>(".tf-stations")!;
    const canvas = fig.querySelector<HTMLCanvasElement>(".tf-grid")!;
    const ctx = canvas.getContext("2d");
    const replay = fig.querySelector<HTMLButtonElement>(".tf-replay")!;
    if (!ctx) return;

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

    // ---- layout ------------------------------------------------------------
    let cols = 48;
    let rows = 16;
    let pitch = 14;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let centers: number[] = [];

    const layout = () => {
      const w = anim.clientWidth;
      cols = w >= 520 ? 48 : 32;
      rows = N / cols;
      pitch = Math.min(14, Math.floor((w / cols) * 10) / 10);
      W = cols * pitch;
      H = rows * pitch;
      dpr = window.devicePixelRatio || 1;
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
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

    // ---- state at time t ---------------------------------------------------
    const frame = (t: number) => {
      const fade = easeInOut(prog(t, T.fade));
      const keep = 1 - fade;

      // token
      tok.classList.toggle("is-on", t >= T.hl[0] && t < T.fade[0] + 200);

      // which block are we in?
      const k = clamp(Math.floor((t - T.block0) / T.per) + 1, 0, SAE_LAYER);
      const local = t - T.block0 - (k - 1) * T.per; // ms into block k
      const morph = k >= 1 ? easeInOut(prog(local, T.morph)) : 0;

      // residual stream line + stations
      let pos = 0; // float station index reached by the stream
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

      // dots
      const appear = easeOut(prog(t, T.fill)) * keep;
      const from = L[Math.max(0, k - 1)];
      const to = L[k];
      const bell = Math.sin(Math.PI * morph);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (let j = 0; j < N; j++) {
        const c = j % cols;
        const r = (j / cols) | 0;
        // staggered appearance, left to right
        const a = clamp(appear * 1.6 - (c / cols) * 0.6);
        const v = k >= 1 ? lerp(from[j], to[j], morph) : L[0][j];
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

    // ---- playback: only while visible --------------------------------------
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

if (!customElements.get("token-to-activation")) {
  customElements.define("token-to-activation", TokenToActivation);
}
