import { makeTools } from "./geometry.js";
import { build } from "./furniture.js";


const MAXL = 10; // lamps per light group
const LOW = 1.05; // cut height of walls towards the viewer
const DEG = Math.PI / 180;
const FLOORS = { wood: "#d3ab7c", tile: "#8d8f93", concrete: "#aaa8a3", deck: "#a5835f", paving: "#b9b5ad" };
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function createScene(THREE, canvas, house, requestDraw) {
  let _h;
  const { Bag, Pen } = makeTools(THREE);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.3, 120);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb59a7c, 1), sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  scene.add(hemi, sun, sun.target);

  // ---- materials: every light group has its own lamps, so light never leaks through walls ----
  const groups = new Map();
  const group = (id) => {
    if (!groups.has(id)) groups.set(id, { uP: { value: Array.from({ length: MAXL }, () => new THREE.Vector4(0, 0, 0, 1)) }, uC: { value: Array.from({ length: MAXL }, () => new THREE.Color(0, 0, 0)) }, n: 0 });
    return groups.get(id);
  };
  const mats = new Map();
  function material(gid, opt = {}) {
    const key = gid + JSON.stringify(opt);
    if (mats.has(key)) return mats.get(key);
    const g = group(gid), mat = new THREE.MeshLambertMaterial({ vertexColors: !opt.map, map: opt.map ? texture(opt.map, opt.color) : null, side: opt.double ? THREE.DoubleSide : THREE.FrontSide });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uP = g.uP; s.uniforms.uC = g.uC;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP = (modelMatrix * vec4(position,1.)).xyz; vWN = normalize(mat3(modelMatrix) * normal);");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform vec4 uP[${MAXL}]; uniform vec3 uC[${MAXL}];`)
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
          vec3 lampSum = vec3(0.);
          for (int i = 0; i < ${MAXL}; i++) { vec3 L = uP[i].xyz - vWP; float d2 = dot(L, L); float nl = max((dot(normalize(vWN), L / sqrt(d2 + .0001)) + .25) / 1.25, 0.); lampSum += uC[i] * nl / (1. + uP[i].w * d2); }
          reflectedLight.directDiffuse += diffuseColor.rgb * lampSum;`);
    };
    mat.customProgramCacheKey = () => "raum3d";
    mats.set(key, mat);
    return mat;
  }
  const texs = new Map();
  function texture(kind, color) {
    const key = kind + color; if (texs.has(key)) return texs.get(key);
    const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
    const x = c.getContext("2d"), base = new THREE.Color(color), rnd = ((a) => () => ((a = (a * 16807) % 2147483647) / 2147483647))(7);
    const tone = (f) => `#${base.clone().multiplyScalar(f).getHexString()}`;
    x.fillStyle = tone(1); x.fillRect(0, 0, S, S);
    if (kind === "wood" || kind === "deck") { // planks run along x, 2 m tile
      const n = kind === "deck" ? 14 : 12, h = S / n;
      for (let i = 0; i < n; i++) { let o = -rnd() * S * 0.6; while (o < S) { const w = S * (0.45 + rnd() * 0.3); x.fillStyle = tone(0.86 + rnd() * 0.24); x.fillRect(o, i * h, w, h); x.globalAlpha = 0.12; for (let k = 0; k < 7; k++) { x.fillStyle = tone(0.6); x.fillRect(o, (i + rnd()) * h, w, 0.8); } x.globalAlpha = 0.55; x.fillStyle = tone(0.55); x.fillRect(o, i * h, 1.2, h); x.fillRect(o, i * h, w, kind === "deck" ? 3 : 1.1); x.globalAlpha = 1; o += w; } }
    } else if (kind === "tile" || kind === "paving") {
      const n = kind === "tile" ? 4 : 10, h = S / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = tone(0.94 + rnd() * 0.1); x.fillRect(j * h + 1.5, i * h + 1.5, h - 3, h - 3); }
      x.globalCompositeOperation = "destination-over"; 
    } else for (let i = 0; i < 2500; i++) { x.fillStyle = tone(0.92 + rnd() * 0.16); x.fillRect(rnd() * S, rnd() * S, 3, 3); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.5); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    texs.set(key, t); return t;
  }
  const glass = new THREE.MeshBasicMaterial({ color: 0xbfd8e6, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });

  // ---- house ----
  const rooms = new Map(), walls = [], covers = [], doors = [], lamps = [], hits = [], floors = [];
  const mesh = (bag, mat, parent, cast = true) => { if (bag.empty) return null; const m = new THREE.Mesh(bag.geometry(), mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
  const wallColor = (room) => room?.wall ?? (room?.outside || !room ? "#d8cfc2" : "#f3ede3");

  house.floors.forEach((fl, index) => {
    const root = new THREE.Group(); scene.add(root);
    const F = { ...fl, index, root, extras: new THREE.Group() }; root.add(F.extras); floors.push(F);
    const byId = new Map(fl.rooms.map((r) => [r.id, r]));
    const gid = (rid) => `${fl.id}:${byId.get(rid)?.group ?? rid ?? "out"}`;

    if (fl.ground) {
      const s = new THREE.Shape(fl.ground.map(([x, y]) => new THREE.Vector2(x, y)));
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.06, bevelSegments: 3 }); g.rotateX(-Math.PI / 2); g.translate(0, -0.38, 0);
      const bag = new Bag(); bag.add(g, new THREE.Matrix4(), "#a3b585"); const m = mesh(bag, material(gid(fl.rooms.find((r) => r.outside)?.id)), F.extras, false); m.receiveShadow = true;
    }
    for (const r of fl.rooms) {
      const grp = new THREE.Group(); root.add(grp);
      const shape = new THREE.Shape(r.poly.map(([x, y]) => new THREE.Vector2(x, y)));
      const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2);
      const f = new THREE.Mesh(g, material(gid(r.id), { map: r.floor ?? "wood", color: r.color ?? FLOORS[r.floor] ?? FLOORS.wood })); f.receiveShadow = true;
      if (r.outside && fl.ground) f.position.y = -0.02;
      const xs = r.poly.map((p) => p[0]), ys = r.poly.map((p) => p[1]);
      const R = { ...r, floorId: fl.id, F, grp, mesh: f, min: [Math.min(...xs), Math.min(...ys)], max: [Math.max(...xs), Math.max(...ys)], height: fl.height };
      R.center = [(R.min[0] + R.max[0]) / 2, (R.min[1] + R.max[1]) / 2];
      f.userData.room = R; grp.add(f); hits.push(f); rooms.set(r.id, R);
      // slab edge
      const sl = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }); sl.rotateX(-Math.PI / 2); sl.translate(0, r.outside && fl.ground ? -0.15 : -0.13, 0);
      const bag = new Bag(); bag.add(sl, new THREE.Matrix4(), "#9c9388"); mesh(bag, material(gid(r.id)), grp, false);
    }

    // walls: three heights per wall (full, cut, footprint), the camera decides which one shows
    const thick = (p, self) => { let t = 0; for (const w of fl.walls) { if (w === self || (w.h ?? 9) < 0.5) continue; const e = [w.a, w.b].some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.02); const par = Math.abs((w.b[0] - w.a[0]) * (self.b[1] - self.a[1]) - (w.b[1] - w.a[1]) * (self.b[0] - self.a[0])) < 0.05; if (e && !par) t = Math.max(t, w.t / 2); } return t; };
    fl.walls.forEach((w) => {
      const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), dir = [(w.b[0] - w.a[0]) / L, (w.b[1] - w.a[1]) / L], nL = [-dir[1], dir[0]];
      const W = { ...w, F, nL, mid: [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], var: {}, hang: new THREE.Group(), state: null }; root.add(W.hang);
      const H = w.h ?? fl.height, e0 = thick(w.a, w), e1 = thick(w.b, w);
      const ang = Math.atan2(dir[1], dir[0]);
      const toWorld = new THREE.Matrix4().makeRotationY(ang).setPosition(w.a[0], 0, -w.a[1]);
      for (const [name, cut] of [["full", H], ["low", Math.min(H, LOW)], ["foot", Math.min(H, 0.06)]]) {
        const g = new THREE.Group(); g.visible = false; root.add(g); W.var[name] = g;
        const bags = { l: new Bag(), r: new Bag() };
        const slab = (x0, x1, y0, y1) => {
          y1 = Math.min(y1, cut); if (x1 - x0 < 0.003 || y1 - y0 < 0.003) return;
          const b = new THREE.BoxGeometry(x1 - x0, y1 - y0, w.t).toNonIndexed(); b.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
          const P = b.attributes.position.array, N = b.attributes.normal.array; // faces: +x -x +y -y +z -z, 6 vertices each
          for (let f = 0; f < 6; f++) {
            const sub = new THREE.BufferGeometry(); sub.setAttribute("position", new THREE.BufferAttribute(P.slice(f * 18, f * 18 + 18), 3)); sub.setAttribute("normal", new THREE.BufferAttribute(N.slice(f * 18, f * 18 + 18), 3));
            const side = f === 5 ? "l" : f === 4 ? "r" : w.l && !byId.get(w.l)?.outside ? "l" : "r"; // plan left = world -z
            bags[side].add(sub, toWorld, f === 2 ? (cut < H ? "#8b7f72" : "#e9e2d6") : wallColor(byId.get(w[side])));
          }
        };
        const op = [...(w.o ?? [])].sort((a, b) => a.x - b.x); let x = -e0;
        for (const o of op) { const a = o.x - o.w / 2, b = o.x + o.w / 2; slab(x, a, 0, H); slab(a, b, 0, o.s); slab(a, b, o.s + o.h, H); x = b; }
        slab(x, L + e1, 0, H);
        mesh(bags.l, material(gid(w.l)), g); mesh(bags.r, material(gid(w.r)), g);
        if (name === "foot") continue;
        const inner = w.l && !byId.get(w.l)?.outside ? w.l : w.r, trim = new Bag(), pen = new Pen(trim, w.a[0], 0, -w.a[1], (-ang) / DEG);
        for (const o of op) {
          const y0 = o.s, y1 = Math.min(o.s + o.h, cut), h = y1 - y0; if (h < 0.03) continue;
          const top = o.s + o.h <= cut;
          if (o.k === "win" || o.k === "glass") {
            const c = "#fbfaf7", t = 0.06, d = Math.min(w.t, 0.1);
            pen.box(o.x - o.w / 2 + t / 2, y0, 0, t, h, d, c, 0).box(o.x + o.w / 2 - t / 2, y0, 0, t, h, d, c, 0).box(o.x, y0, 0, o.w, t, d, c, 0);
            if (top) pen.box(o.x, y1 - t, 0, o.w, t, d, c, 0);
            if (o.w > 1.4) { const n = Math.round(o.w / 0.95); for (let i = 1; i < n; i++) pen.box(o.x - o.w / 2 + (o.w / n) * i, y0, 0, t, h, d, c, 0); }
            if (o.k === "win" && o.s > 0.4) pen.box(o.x, y0 - 0.03, 0, o.w + 0.06, 0.03, w.t + 0.1, "#efeae1", 0.006);
            const pane = new THREE.Mesh(new THREE.PlaneGeometry(o.w - t, h), glass); pane.applyMatrix4(new THREE.Matrix4().makeTranslation(o.x, y0 + h / 2, 0).premultiply(toWorld)); g.add(pane);
          } else {
            const t = 0.05, c = o.k === "garage" ? "#dcdcd9" : "#fdfcf9";
            pen.box(o.x - o.w / 2 + t / 2, y0, 0, t, h, w.t + 0.03, c, 0).box(o.x + o.w / 2 - t / 2, y0, 0, t, h, w.t + 0.03, c, 0);
            if (top) pen.box(o.x, y1 - t, 0, o.w, t, w.t + 0.03, c, 0);
            const bag = new Bag(), dp = new Pen(bag, 0, 0, 0), lw = o.w - 2 * t, col = o.k === "garage" ? "#c9ccce" : o.sensor ? "#6f7d74" : "#f7f4ee";
            if (o.k === "garage") { const n = Math.max(1, Math.round(h / 0.45)); for (let i = 0; i < n; i++) dp.box(lw / 2, (h / n) * i, 0, lw, h / n - 0.012, 0.05, col, 0.01); }
            else { dp.box(lw / 2, 0.01, 0, lw, h - 0.02, 0.045, col, 0.004); if (h > 1) for (const s of [-1, 1]) dp.box(lw - 0.09, 1, s * 0.05, 0.12, 0.02, 0.02, "#a8acb0", 0.006); }
            const piv = new THREE.Group(), hold = new THREE.Group(); hold.applyMatrix4(new THREE.Matrix4().makeTranslation(o.x - lw / 2, y0, 0).premultiply(toWorld)); hold.add(piv); g.add(hold);
            mesh(bag, material(gid(inner)), piv); doors.push({ o, piv, h });
          }
          if (o.cover) { // roller shutter, scaled by position
            const bag = new Bag(), sp = new Pen(bag, 0, 0, 0), n = Math.round(o.h / 0.09);
            for (let i = 0; i < n; i++) sp.box(0, -(o.h / n) * (i + 1), 0, o.w - 0.04, o.h / n - 0.008, 0.02, "#a9adb0", 0.005);
            const out = w.l && !byId.get(w.l)?.outside ? 1 : -1, s = new THREE.Group(); s.applyMatrix4(new THREE.Matrix4().makeTranslation(o.x, o.s + o.h, out * (w.t / 2 - 0.03)).premultiply(toWorld)); g.add(s);
            const sm = mesh(bag, material(gid(inner)), s); covers.push({ e: o.cover, m: sm, cutTop: top, full: name === "full" });
          }
        }
        mesh(trim, material(gid(inner)), g);
      }
      walls.push(W);
    });

    // furniture
    const bags = new Map(), hang = new Map();
    for (const it of fl.items ?? []) {
      const e = it.e ?? 0; if (e > 2.25) continue;
      const onWall = it.wall != null;
      let bag;
      if (onWall) { if (!hang.has(it.wall)) hang.set(it.wall, new Map()); const h = hang.get(it.wall); if (!h.has(it.room)) h.set(it.room, new Bag()); bag = h.get(it.room); }
      else { const k = `${it.room ?? ""}|${e >= 1.2 ? 1 : 0}`; if (!bags.has(k)) bags.set(k, new Bag()); bag = bags.get(k); }
      build(new Pen(bag, it.at[0], e, -it.at[1], it.rot ?? 0), it, fl);
    }
    for (const s of fl.stairs ?? []) { // U-shaped flight: run, landing, run, landing, run
      const k = `${s.room ?? ""}|0`; if (!bags.has(k)) bags.set(k, new Bag());
      let [x, y] = s.from, a = s.dir * DEG, z = 0; const turn = s.left ? Math.PI / 2 : -Math.PI / 2, total = s.runs.reduce((p, c) => p + c, 0), n = s.steps - 2, rise = s.climb / s.steps;
      const step = (len) => { z += rise; const p = new Pen(bags.get(k), x + (Math.cos(a) * len) / 2, 0, -(y + (Math.sin(a) * len) / 2), (-a) / DEG); p.box(0, Math.max(0, z - 0.16), 0, len + 0.02, Math.min(0.13, z), s.w, "#d8d3ca", 0).box(0, z - 0.03, 0, len + 0.04, 0.035, s.w, "#b98d62", 0.008); x += Math.cos(a) * len; y += Math.sin(a) * len; };
      s.runs.forEach((run, i) => { const c = Math.max(1, Math.round((n * run) / total)); for (let j = 0; j < c; j++) step(run / c); if (i < s.runs.length - 1) { step(s.w); x -= (Math.cos(a) * s.w) / 2; y -= (Math.sin(a) * s.w) / 2; a += turn; x += (Math.cos(a) * s.w) / 2; y += (Math.sin(a) * s.w) / 2; } });
    }
    for (const [k, b] of bags) { const [rid, high] = k.split("|"), R = rooms.get(rid), m = mesh(b, material(gid(rid || undefined)), R?.grp ?? F.extras); if (m && high === "1") m.userData.high = true; if (m && R) { m.userData.room = R; hits.push(m); } }
    for (const [i, h] of hang) for (const [rid, b] of h) { const W = walls.filter((x) => x.F === F)[i], m = mesh(b, material(gid(rid)), W.hang); if (m) m.userData.rid = rid; }

    // lamps
    for (const d of fl.devices ?? []) {
      if (!d.e.startsWith("light.") && !d.e.startsWith("switch.")) continue;
      const g = group(gid(d.room)), i = g.n++; if (i >= MAXL) { console.warn(`raum3d-card: more than ${MAXL} lamps in one light group, ${d.e} does not glow`); continue; }
      const R = rooms.get(d.room), h = d.h ?? 1.2, [x, y] = d.at, grp = R?.grp ?? root;
      const bulb = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
      halo.position.set(x, h, -y); grp.add(halo);
      const r = { table: 0.085, floor: 0.12, point: 0.1, spot: 0.04, strip: 0.03 }[d.k] ?? 0.08;
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), bulb); b.position.set(x, h, -y); grp.add(b);
      if (d.k === "floor" || d.k === "table") { const bag = new Bag(), y0 = d.k === "floor" ? 0 : Math.max(0, h - 0.24), p = new Pen(bag, x, y0, -y); p.cyl(0, 0, 0, d.k === "floor" ? 0.13 : 0.07, d.k === "floor" ? 0.14 : 0.075, 0.02, "#3a3a3c").cyl(0, 0.02, 0, 0.011, 0.011, h - y0 - r, "#3a3a3c", 8); mesh(bag, material(gid(d.room)), grp); }
      lamps.push({ d, g, i, b, halo, r, floorY: () => F.root.position.y });
    }
  });
  function haloTex() { if (_h) return _h; const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,.75)"); g.addColorStop(0.25, "rgba(255,255,255,.28)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (_h = new THREE.CanvasTexture(c)); }

  // ---- live state ----
  let states = {}, day = 1, view = { mode: "floor", floor: floors[0].id, room: null };
  const on = (s) => s?.state === "on";
  function applyLamps() {
    const gain = lerp(1.9, 0.35, day);
    for (const l of lamps) {
      const s = states[l.d.e], lit = on(s), a = s?.attributes ?? {}, c = new THREE.Color();
      if (Array.isArray(a.rgb_color)) c.setRGB(...a.rgb_color.map((v) => v / 255), THREE.SRGBColorSpace).lerp(new THREE.Color("#ffb877"), 0.25); else c.set("#ffb265");
      const k = lit ? 0.35 + 0.65 * ((a.brightness ?? 220) / 255) : 0, w = { point: 1.5, spot: 1.4, floor: 1.15, table: 0.85, strip: 0.7 }[l.d.k] ?? 1;
      const gr = l.g; gr.uC.value[l.i].copy(c).multiplyScalar(k * w * gain * 2.1); gr.uP.value[l.i].set(l.d.at[0], (l.d.h ?? 1.2) + l.floorY() + 0.05, -l.d.at[1], 0.55);
      l.b.material.color.copy(lit ? c.clone().lerp(new THREE.Color("#ffffff"), 0.55) : new THREE.Color(s && s.state !== "unavailable" ? "#e9e4da" : "#a8a5a0").multiplyScalar(lerp(0.35, 0.95, day)));
      l.halo.visible = lit; l.halo.material.color.copy(c).multiplyScalar(lerp(0.9, 0.35, day) * k); l.halo.scale.setScalar(l.r * 11);
    }
  }
  function setStates(next) {
    states = next; applyLamps();
    for (const c of covers) { const s = next[c.e], pos = s?.attributes?.current_position ?? (s?.state === "closed" ? 0 : 100), f = 1 - pos / 100; c.m.visible = f > 0.02 && c.full; c.m.scale.y = Math.max(f, 0.001); }
    for (const d of doors) { const open = d.o.sensor && on(next[d.o.sensor]); if (d.o.k === "garage") { d.piv.scale.y = open ? 0.12 : 1; d.piv.position.y = open ? d.h * 0.88 : 0; } else d.piv.rotation.y = open ? -1.25 : 0; }
    shadows(); requestDraw();
  }
  /** v: 1 = day, 0 = night, between = dusk */
  function setDay(v, warm) {
    day = v;
    hemi.intensity = lerp(0.75, 1.9, v); hemi.color.set("#7f8fb8").lerp(new THREE.Color("#fff8ee"), v); hemi.groundColor.set("#3a3038").lerp(new THREE.Color("#cdb598"), v);
    sun.intensity = lerp(0.16, 2.3, v); sun.color.set("#93a7d8").lerp(new THREE.Color(warm ? "#ffd2a0" : "#fff1dc"), v);
    glass.color.set("#26324c").lerp(new THREE.Color("#cfe6f2"), v); renderer.toneMappingExposure = lerp(1.05, 0.92, v);
    applyLamps(); requestDraw();
  }
  function shadows() { renderer.shadowMap.needsUpdate = true; }

  // ---- camera ----
  const cam = { az: 28 * DEG, pitch: 50 * DEG, dist: 20, t: new THREE.Vector3() };
  let goal = null, t0 = 0, from = null, inset = { top: 60, bottom: 20 }, W = 1, H = 1;
  function place() {
    const c = Math.cos(cam.pitch);
    camera.position.set(cam.t.x + Math.sin(cam.az) * c * cam.dist, cam.t.y + Math.sin(cam.pitch) * cam.dist, cam.t.z + Math.cos(cam.az) * c * cam.dist);
    camera.lookAt(cam.t); camera.updateMatrixWorld();
  }
  function box() {
    const pts = [], add = (r, h) => { for (const [x, y] of r.poly) for (const z of [0, h]) pts.push(new THREE.Vector3(x, r.F.root.position.y + z, -y)); };
    for (const r of rooms.values()) { if (view.mode === "room" ? r.id === view.room : view.mode === "house" || r.floorId === view.floor) add(r, view.mode === "room" && !r.outside ? r.height : r.outside ? 0 : 1.1); }
    return pts;
  }
  function fit(az, pitch) { // smallest distance at which every corner is inside the free part of the picture
    const save = { ...cam, t: cam.t.clone() }, pts = box(), b = new THREE.Box3().setFromPoints(pts), c = b.getCenter(new THREE.Vector3());
    Object.assign(cam, { az, pitch }); cam.t.copy(c);
    const y1 = 1 - (2 * inset.top) / H, y0 = -1 + (2 * inset.bottom) / H, x1 = 0.95, v = new THREE.Vector3(); let lo = 2, hi = 90;
    const spans = () => { place(); let a = [9, -9, 9, -9]; for (const p of pts) { v.copy(p).project(camera); a = [Math.min(a[0], v.x), Math.max(a[1], v.x), Math.min(a[2], v.y), Math.max(a[3], v.y)]; } return a; };
    for (let i = 0; i < 24; i++) { cam.dist = (lo + hi) / 2; const a = spans(); (a[1] - a[0] < 2 * x1 && a[3] - a[2] < (y1 - y0) * 0.97 ? (hi = cam.dist) : (lo = cam.dist)); }
    cam.dist = hi;
    for (let i = 0; i < 3; i++) { // centre it
      const a = spans(), dx = (a[0] + a[1]) / 2, dy = (a[2] + a[3]) / 2 - (y0 + y1) / 2, hh = Math.tan((camera.fov * DEG) / 2) * cam.dist;
      cam.t.add(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(dx * hh * camera.aspect)).add(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(dy * hh));
    }
    const res = { az, pitch, dist: cam.dist, t: cam.t.clone() }; Object.assign(cam, save); cam.t.copy(save.t); place(); return res;
  }
  function show(v, animate = true) {
    view = { ...view, ...v };
    const r = view.mode === "room" ? rooms.get(view.room) : null; if (r) view.floor = r.floorId;
    floors.forEach((f) => { f.root.position.y = view.mode === "house" ? f.index * (H > W * 1.15 ? 7.2 : 4.6) : 0; f.root.visible = view.mode === "house" || f.id === view.floor; f.extras.visible = !r || !!r.outside; });
    for (const q of rooms.values()) { q.grp.visible = !r || q.id === r.id; q.grp.children.forEach((m) => { if (m.userData.high) m.visible = !!r; }); }
    const pts = box(), b = new THREE.Box3().setFromPoints(pts), c = b.getCenter(new THREE.Vector3()), rad = b.getSize(new THREE.Vector3()).length() / 2 + 1.5;
    sun.position.set(c.x - rad * 0.75, c.y + rad * 1.9, c.z + rad * 0.9); sun.target.position.copy(c); const s = sun.shadow.camera; s.left = s.bottom = -rad; s.right = s.top = rad; s.near = 0.1; s.far = rad * 5; s.updateProjectionMatrix();
    applyLamps();
    const tall = H > W * 1.15, pitch = (r ? (tall ? 54 : 44) : view.mode === "house" ? (tall ? 36 : 30) : tall ? 64 : 54) * DEG;
    const tries = r?.view != null ? [r.view] : r ? [24, -24, 40, -40] : tall ? [10] : [24], g = tries.map((a) => fit(a * DEG, pitch)).reduce((p, q) => (q.dist < p.dist * 0.97 ? q : p));
    wallStates(g.az); shadows();
    if (animate) { from = { ...cam, t: cam.t.clone() }; goal = g; t0 = performance.now(); } else { Object.assign(cam, g); cam.t = g.t.clone(); goal = null; place(); }
    requestDraw();
  }
  function wallStates(az = cam.az) {
    const r = view.mode === "room" ? rooms.get(view.room) : null, look = [Math.sin(az), -Math.cos(az)]; // plan direction towards the viewer
    let changed = false;
    for (const w of walls) {
      let st;
      if (!w.F.root.visible) st = null;
      else if (r) { const side = w.l === r.id ? 1 : w.r === r.id ? -1 : 0; st = !side ? null : w.l === w.r ? "low" : (w.nL[0] * look[0] + w.nL[1] * look[1]) * side > -0.05 ? "full" : "foot"; if ((w.h ?? 9) < 1.2 && side) st = "full"; }
      else { const ext = !w.l || !w.r || w.F.rooms.find((q) => q.id === (w.l))?.outside || w.F.rooms.find((q) => q.id === (w.r))?.outside; st = "low"; if (ext && view.mode === "floor") { const inL = w.l && !w.F.rooms.find((q) => q.id === w.l)?.outside; if ((w.nL[0] * look[0] + w.nL[1] * look[1]) * (inL ? 1 : -1) > 0.3) st = "full"; } }
      if (st === w.state) continue;
      changed = true; w.state = st; for (const k in w.var) w.var[k].visible = k === st;
      w.hang.visible = st === "full";
    }
    for (const w of walls) for (const m of w.hang.children) m.visible = !r || m.userData.rid === r.id;
    if (changed) shadows();
  }
  function tick(now) {
    if (goal) { const k = Math.min(1, (now - t0) / 750), e = ease(k); for (const p of ["az", "pitch", "dist"]) cam[p] = lerp(from[p], goal[p], e); cam.t.lerpVectors(from.t, goal.t, e); place(); if (k >= 1) goal = null; }
    renderer.render(scene, camera);
    return !!goal;
  }
  const v3 = new THREE.Vector3(), ray = new THREE.Raycaster();
  return {
    rooms, floors, show, setStates, setDay, tick, get view() { return view; }, get info() { return renderer.info.render; },
    resize(w, h, ins) { W = w; H = h; if (ins) inset = ins; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    rotate(dx, dy) { goal = null; cam.az -= dx * 0.006; cam.pitch = Math.max(12 * DEG, Math.min(88 * DEG, cam.pitch + dy * 0.005)); place(); wallStates(); requestDraw(); },
    zoom(f) { goal = null; cam.dist = Math.max(2, Math.min(70, cam.dist * f)); place(); requestDraw(); },
    pan(dx, dy) { goal = null; const k = (2 * Math.tan((camera.fov * DEG) / 2) * cam.dist) / H; cam.t.add(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(-dx * k)).add(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).multiplyScalar(dy * k)); place(); requestDraw(); },
    project(x, h, y, floorId) { const f = floors.find((q) => q.id === floorId); v3.set(x, h + (f?.root.position.y ?? 0), -y).project(camera); return [((v3.x + 1) / 2) * W, ((1 - v3.y) / 2) * H]; },
    pick(px, py) { ray.setFromCamera(new THREE.Vector2((px / W) * 2 - 1, 1 - (py / H) * 2), camera); const h = ray.intersectObjects(hits.filter((m) => m.visible && m.userData.room.grp.visible && m.userData.room.F.root.visible), false)[0]; return h?.object.userData.room ?? null; },
    dispose() { scene.traverse((o) => { o.geometry?.dispose(); }); for (const m of mats.values()) m.dispose(); for (const t of texs.values()) t.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
