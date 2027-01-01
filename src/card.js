import { createScene } from "./scene.js";
const loadThree = () => import("three");

const T = {
  de: { house: "Haus", auto: "Auto", day: "Tag", evening: "Abend", night: "Nacht", back: "Zurück", lights: "an", nolight: "Alles aus", loading: "Haus wird aufgebaut …", fail: "3D konnte nicht geladen werden", nohouse: "In der Karte fehlt „house“ (Hausdaten).", open: "offen", leak: "Wasser!", none: "Keine Geräte in diesem Raum", reset: "Ansicht zentrieren", unavailable: "nicht erreichbar", look: "Lichtstimmung" },
  en: { house: "House", auto: "Auto", day: "Day", evening: "Evening", night: "Night", back: "Back", lights: "on", nolight: "All off", loading: "Building the house …", fail: "3D could not be loaded", nohouse: "The card needs \"house\" (house data).", open: "open", leak: "Water!", none: "No devices in this room", reset: "Centre view", unavailable: "unavailable", look: "Mood" },
};
const MODES = ["auto", "day", "evening", "night"];
const MODE_ICON = { auto: "mdi:theme-light-dark", day: "mdi:weather-sunny", evening: "mdi:weather-sunset", night: "mdi:weather-night" };
const KIND_ICON = { climate: "mdi:radiator", cover: "mdi:window-shutter", media: "mdi:television", contact: "mdi:door", leak: "mdi:water-alert", motion: "mdi:motion-sensor", camera: "mdi:cctv", point: "mdi:ceiling-light", spot: "mdi:spotlight-beam", floor: "mdi:floor-lamp", table: "mdi:lamp", strip: "mdi:led-strip-variant" };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const CSS = `
:host{display:block;height:100%}
ha-card{display:block;position:relative;overflow:hidden;height:var(--h);min-height:360px;border-radius:var(--ha-card-border-radius,16px);transition:background 1s;color:var(--ink);background:linear-gradient(var(--b1),var(--b2));
 --ink:#3b332a;--glass:rgba(255,253,249,.86);--line:rgba(80,60,40,.14);--acc:#b4632a;--b1:#f4ebdd;--b2:#e2d3bd}
ha-card.dark{--ink:#f6ece0;--glass:rgba(44,38,44,.84);--line:rgba(255,235,210,.16);--acc:#ffb566;--b1:#1d2030;--b2:#3a2d30}
ha-card.dusk{--ink:#f9eee2;--glass:rgba(66,48,46,.84);--line:rgba(255,235,210,.18);--acc:#ffb566;--b1:#4b4560;--b2:#a86f54}
canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;outline:none}
.top{position:absolute;left:12px;right:12px;top:12px;display:flex;gap:8px;align-items:flex-start;pointer-events:none}
.top>*{pointer-events:auto}.sp{flex:1;pointer-events:none}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.pill{background:var(--glass);border:1px solid var(--line);border-radius:22px;height:44px;display:flex;align-items:center;box-sizing:border-box}
.seg{padding:3px}.seg button{height:36px;min-width:44px;padding:0 14px;border-radius:18px;font-weight:600;font-size:14px}.seg button[aria-pressed=true]{background:var(--acc);color:#fff}.dark .seg button[aria-pressed=true],.dusk .seg button[aria-pressed=true]{color:#2b1c10}
.ic{width:44px;justify-content:center;padding:0;--mdc-icon-size:22px}
.ttl{padding:0 16px 0 4px;gap:8px;max-width:100%;min-width:0}.ttl button{width:40px;height:42px;padding:0}.ttl b{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ttl span{font-size:13px;opacity:.8;white-space:nowrap}
.layer{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.lb,.mk{position:absolute;left:0;top:0;pointer-events:auto;will-change:transform}
.lb{padding:5px 10px;border-radius:14px;background:var(--glass);border:1px solid var(--line);font-size:12.5px;font-weight:600;line-height:1.25;white-space:nowrap;text-align:center}
.lb i{font-style:normal;font-weight:500;opacity:.8;margin-left:5px}.lb.on{border-color:var(--acc)}.lb.on::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--acc);margin-right:6px;vertical-align:1px}
.lb.bad{background:#b3261e;color:#fff}.lb[hidden],.mk[hidden]{display:none}
.mk{width:44px;height:44px;display:grid;place-items:center}.mk span{width:32px;height:32px;border-radius:50%;background:var(--glass);border:1px solid var(--line);display:grid;place-items:center;--mdc-icon-size:18px}
.mk.on span{background:var(--c,var(--acc));color:#2b1c10}.mk.off span{opacity:.92}.mk.na span{opacity:.5}.mk.bad span{background:#b3261e;color:#fff}
.dock{position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px;overflow-x:auto;padding:10px 12px 14px;scrollbar-width:none}.dock::-webkit-scrollbar{display:none}
.dv{flex:none;height:52px;padding:0 14px 0 10px;border-radius:16px;background:var(--glass);border:1px solid var(--line);display:flex;align-items:center;gap:9px;text-align:left;--mdc-icon-size:22px}
.dv.on{border-color:var(--acc)}.dv.on ha-icon{color:var(--c,var(--acc))}.dv.na{opacity:.6}.dv.bad{background:#b3261e;color:#fff}.dv b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap}.dv small{display:block;font-size:12px;opacity:.8;white-space:nowrap}
.msg{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px;font-size:15px;pointer-events:none}
.hint{padding:14px;opacity:.8;font-size:13.5px}`;

/** house: object | name registered in window.raum3dHouses | path of a JSON file */
async function getHouse(h) {
  if (typeof h !== "string") return h;
  if (/^(\/|https?:)/.test(h)) { const r = await fetch(h); if (!r.ok) throw new Error(`${h}: ${r.status}`); return r.json(); }
  for (let i = 0; i < 100; i++) { const d = window.raum3dHouses?.[h]; if (d) return d; await new Promise((ok) => setTimeout(ok, 100)); }
  throw new Error(h);
}

class Raum3dCard extends HTMLElement {
  setConfig(config) {
    const h = config.house;
    if (typeof h !== "string" && !h?.floors?.length) throw new Error(T.de.nohouse + " / " + T.en.nohouse);
    const changed = this._cfg && JSON.stringify(this._cfg) !== JSON.stringify(config);
    this._cfg = config; this._mode ??= config.mode ?? "auto";
    if (changed) { this._stop(); if (this.isConnected) this._start(); }
  }
  static getStubConfig() { return { house: { floors: [{ id: "eg", name: "Demo", height: 2.5, rooms: [{ id: "a", name: "Room", floor: "wood", poly: [[0, 0], [4, 0], [4, 3], [0, 3]] }], walls: [{ a: [0, 0], b: [4, 0], t: 0.2, l: "a", r: null }, { a: [4, 0], b: [4, 3], t: 0.2, l: "a", r: null }, { a: [4, 3], b: [0, 3], t: 0.2, l: "a", r: null }, { a: [0, 3], b: [0, 0], t: 0.2, l: "a", r: null }], items: [], devices: [] }] } }; }
  getCardSize() { return 12; }
  getGridOptions() { return { columns: "full", rows: 10, min_rows: 6 }; }
  connectedCallback() { this._start(); }
  disconnectedCallback() { this._stop(); }
  get _t() { return T[(this._hass?.locale?.language ?? this._hass?.language ?? "de").startsWith("de") ? "de" : "en"]; }

  set hass(hass) {
    const old = this._hass; this._hass = hass;
    if (!this._s) return;
    if (old && this._ids.every((id) => old.states[id] === hass.states[id])) return;
    this._sync();
  }

  async _start() {
    if (this._alive || !this._cfg) return;
    const run = (this._alive = {});
    const root = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${CSS}</style><ha-card style="--h:${esc(this._cfg.height ?? "calc(100dvh - var(--header-height,56px) - 16px)")}"><canvas></canvas><div class="layer"></div><div class="top"></div><div class="dock"></div><div class="msg">${this._t.loading}</div></ha-card>`;
    this._el = { card: root.querySelector("ha-card"), canvas: root.querySelector("canvas"), layer: root.querySelector(".layer"), top: root.querySelector(".top"), dock: root.querySelector(".dock"), msg: root.querySelector(".msg") };
    let house;
    try { house = await getHouse(this._cfg.house); } catch (e) { if (this._alive === run) this._el.msg.textContent = `${this._t.nohouse} (${e.message})`; return; }
    if (this._alive !== run) return;
    this._house = house;
    this._ids = [...new Set(["sun.sun", ...house.floors.flatMap((f) => [...(f.devices ?? []).map((d) => d.e), ...f.rooms.flatMap((r) => [r.temp, r.hum]), ...f.walls.flatMap((w) => (w.o ?? []).flatMap((o) => [o.sensor, o.cover]))])].filter(Boolean))];
    try {
      const THREE = await loadThree();
      if (this._alive !== run) return;
      this._s = createScene(THREE, this._el.canvas, house, () => this._draw());
    } catch (e) {
      console.error("raum3d-card", e);
      if (this._alive === run) this._el.msg.textContent = `${this._t.fail}: ${e.message}`;
      return;
    }
    this._el.msg.remove();
    this._ro = new ResizeObserver(() => this._resize()); this._ro.observe(this._el.card);
    this._lost = (e) => { e.preventDefault(); this._stop(); setTimeout(() => this.isConnected && this._start(), 300); };
    this._el.canvas.addEventListener("webglcontextlost", this._lost);
    this._vis = () => { if (!document.hidden) this._draw(); }; document.addEventListener("visibilitychange", this._vis);
    this._input();
    this._v = this._v ?? { mode: "floor", floor: house.floors.some((f) => f.id === this._cfg.start) ? this._cfg.start : house.floors[0].id };
    if (this._cfg.start === "house" && !this._moved) this._v.mode = "house";
    if (this._cfg.room && this._s.rooms.has(this._cfg.room)) this._v = { mode: "room", room: this._cfg.room, floor: this._s.rooms.get(this._cfg.room).floorId };
    this._size(); this._go(this._v, false); this._sync();
  }
  _stop() {
    this._alive = null; cancelAnimationFrame(this._raf); this._raf = 0; this._ro?.disconnect(); document.removeEventListener("visibilitychange", this._vis);
    this._el?.canvas.removeEventListener("webglcontextlost", this._lost); this._s?.dispose(); this._s = null;
  }
  _size() { const r = this._el.card.getBoundingClientRect(); this._w = Math.max(r.width, 50); this._h = Math.max(r.height, 50); this._s.resize(this._w, this._h, { top: 72, bottom: this._v?.mode === "room" ? 92 : 24 }); }
  _resize() { if (!this._s) return; const r = this._el.card.getBoundingClientRect(); if (r.width < 50 || (Math.abs(r.width - this._w) < 1 && Math.abs(r.height - this._h) < 1)) return; this._size(); this._s.show(this._v, false); }
  _draw() { if (this._raf || !this._s) return; this._raf = requestAnimationFrame((t) => { this._raf = 0; if (!this._s || document.hidden) return; const more = this._s.tick(t); this._overlay(); if (more) this._draw(); }); }

  _go(v, animate = true) {
    this._v = { ...this._v, ...v }; this._moved = true; this._size(); this._s.show(this._v, animate && !matchMedia("(prefers-reduced-motion: reduce)").matches);
    this._v.floor = this._s.view.floor; this._ui(); this._marks();
  }
  _entity(id) { return this._hass?.states?.[id]; }
  _fmt(id) { const s = this._entity(id); if (!s || Number.isNaN(parseFloat(s.state))) return ""; return `${parseFloat(s.state).toLocaleString(this._hass.language, { maximumFractionDigits: 1 })} ${s.attributes.unit_of_measurement ?? ""}`.trim(); }
  _light() { // 0 night .. 1 day
    if (this._mode === "day") return 1; if (this._mode === "evening") return 0.3; if (this._mode === "night") return 0;
    const el = this._entity("sun.sun")?.attributes?.elevation; if (el == null) { const h = new Date().getHours(); return h > 8 && h < 18 ? 1 : 0.15; }
    return Math.max(0, Math.min(1, (el + 7) / 17));
  }
  _sync() {
    const v = this._light(); this._s.setDay(v, v < 0.95); this._s.setStates(this._hass?.states ?? {});
    this._el.card.classList.toggle("dark", v < 0.2); this._el.card.classList.toggle("dusk", v >= 0.2 && v < 0.6);
    this._ui(); this._marks(); this._draw();
  }
  _devices(rid) { return this._house.floors.flatMap((f) => (f.devices ?? []).filter((d) => d.room === rid).map((d) => ({ ...d, floor: f.id }))); }
  _look(d) {
    const s = this._entity(d.e), a = s?.attributes ?? {}, dom = d.e.split(".")[0], t = this._t;
    const na = !s || s.state === "unavailable" || s.state === "unknown";
    let cls = na ? "na" : "off", text = na ? t.unavailable : this._hass.formatEntityState?.(s) ?? s.state, color = "";
    if (!na) {
      if (dom === "light" || dom === "switch") { if (s.state === "on") { cls = "on"; if (a.rgb_color) color = `rgb(${a.rgb_color})`; if (a.brightness) text += ` · ${Math.round(a.brightness / 2.55)} %`; } }
      else if (dom === "climate") { if (a.hvac_action === "heating") cls = "on"; if (a.temperature != null) text = `${a.temperature} °C`; }
      else if (dom === "cover") { if (a.current_position != null && a.current_position > 0 && a.current_position < 100) text += ` · ${a.current_position} %`; }
      else if (d.k === "leak") { if (s.state === "on") cls = "bad"; }
      else if (dom === "media_player") { if (s.state === "playing" || (s.state === "on" && a.device_class === "tv")) cls = "on"; }
      else if (s.state === "on") cls = "on";
    }
    const name = d.name ?? a.friendly_name?.trim() ?? d.e;
    return { cls, text, color, name, icon: d.icon ?? a.icon ?? KIND_ICON[d.k] ?? "mdi:help-circle-outline" };
  }
  _act(id) {
    const s = this._entity(id), dom = id.split(".")[0];
    if ((dom === "light" || dom === "switch") && s && s.state !== "unavailable") this._hass.callService(dom, "toggle", { entity_id: id });
    else this._more(id);
  }
  _more(id) { this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true })); }
  _press(el, id) { // tap = switch, long press = details
    let timer, long = false;
    el.addEventListener("pointerdown", () => { long = false; timer = setTimeout(() => { long = true; this._more(id); }, 550); });
    for (const e of ["pointerup", "pointerleave", "pointercancel"]) el.addEventListener(e, () => clearTimeout(timer));
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("click", () => { if (!long) this._act(id); });
  }

  _ui() {
    const t = this._t, { top, dock } = this._el, H = this._house, room = this._v.mode === "room" ? this._s.rooms.get(this._v.room) : null;
    const mode = `<button class="pill ic" data-mode aria-label="${t.look}: ${t[this._mode]}" title="${t.look}: ${t[this._mode]}"><ha-icon icon="${MODE_ICON[this._mode]}"></ha-icon></button>`;
    if (room) {
      const c = [this._fmt(room.temp), this._fmt(room.hum)].filter(Boolean).join(" · ");
      top.innerHTML = `<div class="pill ttl"><button data-back aria-label="${t.back}"><ha-icon icon="mdi:arrow-left"></ha-icon></button><b>${esc(room.name)}</b><span>${esc(c)}</span></div><div class="sp"></div>${mode}`;
    } else {
      const seg = [...(H.floors.length > 1 ? [["house", t.house]] : []), ...H.floors.map((f) => [f.id, f.short ?? f.name])];
      top.innerHTML = `<div class="pill seg" role="group">${seg.map(([id, n]) => `<button data-f="${esc(id)}" aria-pressed="${id === "house" ? this._v.mode === "house" : this._v.mode === "floor" && this._v.floor === id}">${esc(n)}</button>`).join("")}</div><div class="sp"></div><button class="pill ic" data-reset aria-label="${t.reset}" title="${t.reset}"><ha-icon icon="mdi:image-filter-center-focus"></ha-icon></button>${mode}`;
    }
    top.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => this._go(b.dataset.f === "house" ? { mode: "house" } : { mode: "floor", floor: b.dataset.f })));
    top.querySelector("[data-back]")?.addEventListener("click", () => this._go({ mode: "floor" }));
    top.querySelector("[data-reset]")?.addEventListener("click", () => this._go({}));
    top.querySelector("[data-mode]").onclick = () => { this._mode = MODES[(MODES.indexOf(this._mode) + 1) % MODES.length]; this._sync(); };
    const devs = room ? this._devices(room.id) : [], key = room ? room.id : "";
    const scroll = this._dockKey === key ? dock.scrollLeft : 0; this._dockKey = key;
    dock.innerHTML = !room ? "" : !devs.length ? `<div class="pill hint">${t.none}</div>` : devs.map((d) => { const l = this._look(d); return `<button class="dv ${l.cls}" data-e="${esc(d.e)}" style="${l.color ? `--c:${l.color}` : ""}"><ha-icon icon="${esc(l.icon)}"></ha-icon><span><b>${esc(l.name)}</b><small>${esc(l.text)}</small></span></button>`; }).join("");
    dock.scrollLeft = scroll; dock.querySelectorAll("[data-e]").forEach((b) => this._press(b, b.dataset.e));
  }
  _marks() {
    const { layer } = this._el; layer.innerHTML = ""; this._m = []; const shown = new Set();
    const add = (el, x, h, y, f, label) => { layer.append(el); this._m.push({ el, x, h, y, f, label, w: el.offsetWidth, hh: el.offsetHeight }); };
    if (this._v.mode === "room") {
      for (const d of this._devices(this._v.room)) { const l = this._look(d), b = document.createElement("button"); b.className = `mk ${l.cls}`; b.setAttribute("aria-label", `${l.name}: ${l.text}`); if (l.color) b.style.setProperty("--c", l.color); b.innerHTML = `<span><ha-icon icon="${esc(l.icon)}"></ha-icon></span>`; this._press(b, d.e); add(b, d.at[0], (d.h ?? 1) + 0.28, d.at[1], d.floor, false); }
    } else for (const r of [...this._s.rooms.values()].sort((a, b) => area(b) - area(a))) {
      if (this._v.mode === "house" ? r.outside : r.floorId !== this._v.floor) continue;
      const devs = this._devices(r.id), lit = devs.some((d) => /^(light|switch)\./.test(d.e) && this._entity(d.e)?.state === "on"), leak = devs.some((d) => d.k === "leak" && this._entity(d.e)?.state === "on"), b = document.createElement("button");
      b.className = `lb${lit ? " on" : ""}${leak ? " bad" : ""}`; b.innerHTML = `${esc(r.name)}${leak ? `<i>${this._t.leak}</i>` : r.temp && !shown.has(r.temp) && shown.add(r.temp) && this._fmt(r.temp) ? `<i>${esc(this._fmt(r.temp))}</i>` : ""}`;
      b.onclick = () => this._go({ mode: "room", room: r.id }); add(b, r.center[0], 0.3, r.center[1], r.floorId, true);
    }
    this._draw();
  }
  _overlay() {
    const taken = [];
    for (const m of this._m ?? []) {
      const [x, y] = this._s.project(m.x, m.h, m.y, m.f); let px = x, py = y;
      if (!m.label) for (let k = 0; k < 6; k++) { const c = taken.find((q) => Math.hypot(q[0] - px, q[1] - py) < 36); if (!c) break; const a = Math.atan2(py - c[1] || 0.5, px - c[0] || 1); px = c[0] + Math.cos(a) * 38; py = c[1] + Math.sin(a) * 38; }
      const box = [px - m.w / 2, py - m.hh / 2, px + m.w / 2, py + m.hh / 2], hide = m.label && taken.some((q) => q.b && box[0] < q.b[2] + 3 && box[2] > q.b[0] - 3 && box[1] < q.b[3] + 3 && box[3] > q.b[1] - 3);
      m.el.hidden = hide; if (hide) continue;
      const e = [px, py]; e.b = m.label ? box : null; taken.push(e);
      m.el.style.transform = `translate(${box[0].toFixed(1)}px,${box[1].toFixed(1)}px)`;
    }
  }
  _input() {
    const c = this._el.canvas, P = new Map(); let moved = 0, multi = false, last = null;
    const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, pos(e)); if (P.size === 1) { moved = 0; multi = false; } else multi = true; last = null; };
    c.onpointermove = (e) => {
      if (!P.has(e.pointerId)) return; const a = P.get(e.pointerId), b = pos(e); P.set(e.pointerId, b);
      if (P.size === 1) { moved += Math.hypot(b[0] - a[0], b[1] - a[1]); if (moved > 6) e.shiftKey || e.buttons === 2 ? this._s.pan(b[0] - a[0], b[1] - a[1]) : this._s.rotate(b[0] - a[0], b[1] - a[1]); }
      else { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (last) { this._s.zoom(last.d / d); this._s.pan(m[0] - last.m[0], m[1] - last.m[1]); } last = { d, m }; }
    };
    c.onpointerup = (e) => { const had = P.delete(e.pointerId); last = null; if (had && !P.size && !multi && moved < 7 && this._v.mode !== "room") { const r = this._s.pick(...pos(e)); if (r) this._go({ mode: "room", room: r.id }); } };
    c.onpointercancel = (e) => { P.delete(e.pointerId); last = null; };
    c.oncontextmenu = (e) => e.preventDefault();
    c.addEventListener("wheel", (e) => { e.preventDefault(); this._s.zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
  }
}
const area = (r) => (r.max[0] - r.min[0]) * (r.max[1] - r.min[1]);
if (!customElements.get("raum3d-card")) {
  customElements.define("raum3d-card", Raum3dCard);
  (window.customCards = window.customCards || []).push({ type: "raum3d-card", name: "Raum 3D Card", description: "Cosy live 3D rooms" });
  console.info(`raum3d-card ${__VERSION__}`);
}
