// หน้า pixelfx ในเว็บเอโลเรีย: เอฟเฟกต์ทั้งหมดจาก github.com/patch-gg/pixelfx (MIT) เล่นสดบน canvas
// ซอร์สโค้ดอยู่ใน src/ ของโฟลเดอร์นี้ โหลดตอนกดดูโค้ด
import { effects, categories } from "./src/fx/index.js";
import { createFrame, clearFrame, createFx, createAct, actBounds, composite, backdrop, drawActor, painterFor, stockActor, actorAlphaOf } from "./src/core/index.js";

const FX = Object.entries(effects).map(([id, mod]) => {
  const meta = { fps: 30, bg: "dark", loop: false, duration: 1, tags: [], options: {}, ...mod.meta };
  return { id, cat: id.split("/")[0], name: meta.name, mod: { ...mod, meta }, meta };
});
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isScreen = (fx) => fx.meta.size[0] >= 320 && Math.abs(fx.meta.size[0] / fx.meta.size[1] - 16 / 9) < 0.05;
const $ = (s) => document.querySelector(s);
function el(tag, props = {}, kids = []) {
  const e = Object.assign(document.createElement(tag), props);
  for (const k of [].concat(kids)) e.append(k);
  return e;
}

class Player {
  constructor(canvas, fx, aspect, pad) {
    Object.assign(this, { canvas, fx, ctx: canvas.getContext("2d"), opts: {}, flip: false, actor: true, speed: 1, playing: true });
    this.bg = fx.meta.bg;
    this.layout(aspect, pad);
  }
  // the art-pixel stage: the effect's canvas plus some room, stretched to the tile's aspect; CSS scales it up
  layout(aspect, pad) {
    Object.assign(this, { aspect, pad });
    // an act needs room for the whole performance, not just the effect's canvas
    const acted = this.acted, b = acted ? { ...actBounds(this.fx.mod) } : null;
    // an act happens above the floor: don't spend the tile on bricks
    if (b) b.y1 = Math.min(b.y1, 22);
    const [w, h] = acted ? [b.x1 - b.x0, b.y1 - b.y0] : this.fx.meta.size, [ox, oy] = acted ? [-b.x0, -b.y0] : this.fx.meta.origin;
    this.W = Math.ceil(Math.max(w * (acted ? Math.min(pad, 1.1) : pad), h * (acted ? Math.min(pad, 1.1) : pad) * aspect));
    this.H = Math.ceil(this.W / aspect);
    this.x = Math.floor((this.W - w) / 2) + ox;
    // an act stands near the bottom of its tile, with the room above it
    this.y = acted ? Math.max(oy + 2, this.H - b.y1 - 2) : Math.floor((this.H - h) / 2) + oy;
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    // shrinking pixel art nearest-neighbour drops whole 1 px lines; smooth it only when it has to shrink
    const shown = this.canvas.getBoundingClientRect().width * devicePixelRatio;
    this.canvas.style.imageRendering = shown && shown < this.W ? "auto" : "";
    this.frame = createFrame(this.W, this.H);
    this.img = this.ctx.createImageData(this.W, this.H);
    this.setBg(this.bg);
    this.restart();
  }
  setBg(kind) {
    this.bg = kind;
    this.bgBuf = kind === "none" ? null : backdrop(kind, this.W, this.H, this.y);
    this.dirty = true;
  }
  // an effect with an act plays it, unless the character is switched off
  get acted() {
    return !!this.fx.mod.act && this.actor;
  }
  restart() {
    this.inst = (this.acted ? createAct : createFx)(this.fx.mod, { x: this.x, y: this.y, flip: this.flip, ...this.opts });
    this.acc = 0;
    this.wait = 0;
    this.dirty = true;
  }
  tick(dt) {
    const m = this.fx.meta, step = 1 / m.fps;
    if (this.playing) this.acc = Math.min(this.acc + dt * this.speed, 0.25);
    let moved = false;
    while (this.acc >= step) {
      this.acc -= step;
      if (!m.loop && (this.acted ? this.inst.done() : this.inst.t >= m.duration)) {
        this.wait += step;
        if (this.wait > 0.45) this.restart();
      } else this.inst.update(step);
      moved = true;
    }
    if (moved || this.dirty) this.render();
  }
  seek(t) {
    this.restart();
    this.inst.update(t);
    this.render();
  }
  render() {
    const f = clearFrame(this.frame);
    if (this.acted) {
      this.inst.draw(f);
      composite(f, this.img.data, this.bgBuf);
      const [sx, sy] = this.inst.shake;
      if (sx || sy) this.ctx.clearRect(0, 0, this.W, this.H);
      this.ctx.putImageData(this.img, sx, sy);
      this.dirty = false;
      return;
    }
    this.inst.draw(f, "back");
    const m = this.fx.meta, tt = m.loop ? this.inst.t % m.duration : Math.min(this.inst.t, m.duration);
    if (m.actor && this.actor) drawActor(painterFor(f).place(this.x, this.y, this.flip), this.inst.options.actor ?? stockActor(), actorAlphaOf(this.fx.mod, tt, this.inst.options));
    this.inst.draw(f, "front");
    composite(f, this.img.data, this.bgBuf);
    this.ctx.putImageData(this.img, 0, 0);
    this.dirty = false;
  }
}


// ---- ภาษา: ไทยเป็นค่าเริ่มต้น สลับเป็นอังกฤษได้ และจำค่าไว้ในเบราว์เซอร์
const TH = await fetch("th.json").then((r) => r.json()).catch(() => ({}));
const UI = {
  th: { copy: "คัดลอกโค้ด", copied: "คัดลอกแล้ว", loading: "กำลังโหลดโค้ด...", loadFail: "โหลดโค้ดไม่สำเร็จ", showCode: "ดูโค้ดเต็มของเอฟเฟกต์นี้", loop: "วนลูป", sec: "วินาที", all: "ทั้งหมด", search: "ค้นหา เช่น ไฟ ระเบิด ฝน", langBtn: "English" },
  en: { copy: "Copy code", copied: "Copied", loading: "Loading code...", loadFail: "Could not load the code", showCode: "Show the full source of this effect", loop: "loop", sec: "s", all: "all", search: "search: fire, blast, rain", langBtn: "ไทย" },
};
let lang = "th";
try { lang = localStorage.getItem("fxlang") === "en" ? "en" : "th"; } catch {}
const U = () => UI[lang];
const nameOf = (fx) => (lang === "th" && TH[fx.id]?.[0]) || fx.name;
const descOf = (fx) => (lang === "th" && TH[fx.id]?.[1]) || fx.meta.desc || "";
const catOf = (c) => (lang === "th" && TH._cats[c.id]) ? TH._cats[c.id] : [c.name, c.blurb];

const tiles = [];
const sections = [];
const codeCache = new Map();
const refs = { chips: [], heads: [] };

async function loadSource(id) {
  if (!codeCache.has(id)) {
    codeCache.set(id, fetch(`src/fx/${id}.js`).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }));
  }
  return codeCache.get(id);
}

function copyText(text, btn, done) {
  const ok = () => { btn.textContent = U().copied; setTimeout(() => (btn.textContent = done), 1500); };
  const fallback = () => {
    const ta = el("textarea", { value: text });
    document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); ok();
  };
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, fallback);
  else fallback();
}

function card(fx) {
  const cv = el("canvas", { ariaLabel: fx.name });
  const m = fx.meta;
  const size = `${m.size[0]}×${m.size[1]} px`;
  const t = { fx, cv, player: null, visible: false, hover: false, fig: null };
  const nameEl = el("h4");
  const descEl = el("p", { className: "desc" });
  const pre = el("pre", { className: "src" }, [el("code", { textContent: "" })]);
  const sumEl = el("summary");
  const details = el("details", { className: "code" }, [sumEl, pre]);
  const copyBtn = el("button", { className: "btn", type: "button" });
  copyBtn.addEventListener("click", async () => {
    try { copyText(await loadSource(fx.id), copyBtn, U().copy); }
    catch { copyBtn.textContent = U().loadFail; }
  });
  details.addEventListener("toggle", async () => {
    if (!details.open || pre.dataset.ok) return;
    try {
      pre.querySelector("code").textContent = await loadSource(fx.id);
      pre.dataset.ok = "1";
    } catch { pre.querySelector("code").textContent = U().loadFail; }
  });
  const figure = el("figure", { className: "card", id: fx.id.replace("/", "-") }, [
    el("div", { className: "stage" }, cv),
    el("div", { className: "body" }, [
      nameEl,
      descEl,
      el("p", { className: "meta", textContent: `${fx.id} · ${size} · ${m.loop ? U().loop : m.duration + " " + U().sec}` }),
      el("div", { className: "tags" }, (m.tags || []).map((g) => el("span", { className: "tag", textContent: g }))),
      el("div", { className: "row" }, [copyBtn, el("code", { className: "imp", textContent: `import "pixelfx/fx/${fx.id}"` })]),
      details,
    ]),
  ]);
  t.fig = figure;
  t.label = () => {
    nameEl.textContent = nameOf(fx);
    descEl.textContent = descOf(fx);
    figure.querySelector("canvas").ariaLabel = nameOf(fx);
    sumEl.textContent = U().showCode;
    copyBtn.textContent = U().copy;
    const meta = figure.querySelector(".meta");
    meta.textContent = `${fx.id} · ${size} · ${m.loop ? U().loop : m.duration + " " + U().sec}`;
  };
  t.label();
  tiles.push(t);
  return figure;
}

function applyLang() {
  document.documentElement.lang = lang === "th" ? "th" : "en";
  document.documentElement.dataset.lang = lang;
  document.querySelector("#lang").textContent = U().langBtn;
  document.querySelectorAll(".count").forEach((n) => (n.textContent = FX.length));
  document.querySelector("#q").placeholder = U().search;
  refs.chips.forEach((c) => (c.el.textContent = `${c.label()} ${c.n}`));
  refs.heads.forEach(({ sec, c, count }) => {
    const [name, blurb] = catOf(c);
    sec.querySelector("h3").textContent = `${name} (${count})`;
    sec.querySelector(".blurb").textContent = blurb;
  });
  tiles.forEach((t) => t.label());
}

function build() {
  document.querySelectorAll("#count,#count2,.count").forEach((n) => (n.textContent = FX.length));
  const main = $("#grid");
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const t = tiles.find((x) => x.fig === e.target);
      t.visible = e.isIntersecting;
      if (t.visible && !t.player) {
        t.player = isScreen(t.fx) ? new Player(t.cv, t.fx, 16 / 9, 1) : new Player(t.cv, t.fx, 6 / 5, 1.25);
        if (reduced) t.player.seek(t.fx.meta.duration * 0.4);
      }
    }
  }, { rootMargin: "200px" });
  for (const c of categories) {
    const list = FX.filter((f) => f.cat === c.id);
    if (!list.length) continue;
    const grid = el("div", { className: "grid" });
    const sec = el("section", { id: c.id }, [el("h3"), el("p", { className: "blurb" }), grid]);
    sections.push({ c, sec, list });
    refs.heads.push({ sec, c, count: list.length });
    for (const fx of list) {
      const f = card(fx);
      grid.append(f);
      io.observe(f);
    }
    main.append(sec);
  }
  const chipList = [{ id: "all", label: () => U().all, n: FX.length }, ...sections.map((s) => ({ id: s.c.id, label: () => catOf(s.c)[0], n: s.list.length }))];
  $("#chips").append(...chipList.map((c) => {
    const b = el("a", { className: "chip", href: "#" + c.id });
    refs.chips.push({ el: b, label: c.label, n: c.n });
    return b;
  }));
  $("#q").addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    for (const t of tiles) {
      const hay = [t.fx.id, t.fx.name, t.fx.meta.desc, nameOf(t.fx), descOf(t.fx), ...(t.fx.meta.tags || [])].join(" ").toLowerCase();
      t.fig.hidden = !!q && !hay.includes(q);
    }
    sections.forEach((s) => (s.sec.hidden = s.list.every((f) => tiles.find((x) => x.fx === f).fig.hidden)));
  });
  $("#lang").addEventListener("click", () => {
    lang = lang === "th" ? "en" : "th";
    try { localStorage.setItem("fxlang", lang); } catch {}
    applyLang();
  });
  const frameLoop = () => {
    for (const t of tiles) if (t.visible && t.player && !t.fig.hidden && (!reduced || t.hover)) t.player.tick(1 / 60);
    requestAnimationFrame(frameLoop);
  };
  tiles.forEach((t) => t.fig.addEventListener("pointerenter", () => (t.hover = true)));
  tiles.forEach((t) => t.fig.addEventListener("pointerleave", () => (t.hover = false)));
  requestAnimationFrame(frameLoop);
}

build();
applyLang();
