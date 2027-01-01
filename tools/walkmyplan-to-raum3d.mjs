#!/usr/bin/env node
/**
 * Converts WalkMyPlan plan structures (answer of its MCP tool `get_plan_structure`)
 * into the house format of raum3d-card.
 *
 *   node tools/walkmyplan-to-raum3d.mjs extras.json > house.json
 *
 * See docs/format.md for extras.json. Plan axes: metres, x = right, y = up on the plan.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const r2 = (n) => Math.round(n * 100) / 100;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function inside(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export const area = (poly) =>
  poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** Nearest point on segment a-b: [point, distance, t 0..1] */
export function project(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1e-9;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  const q = [a[0] + t * dx, a[1] + t * dy];
  return [q, dist(p, q), t];
}

/** Snap loose ends, split at junctions and crossings. Every piece keeps its source in `src`. */
export function splitSegments(segs, tol = 0.15) {
  const nodes = [];
  const node = (p) => { let n = nodes.find((q) => dist(p, q) < tol); if (!n) nodes.push((n = [...p])); return n; };
  const list = segs.map((s) => ({ src: s, a: node(s.from), b: node(s.to) })).filter((s) => s.a !== s.b);
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const { a, b } = list[i], { a: c, b: d } = list[j];
    const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1];
    const den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-6) continue;
    const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
    if (t > 0 && t < 1 && u > 0 && u < 1) node([a[0] + t * rx, a[1] + t * ry]);
  }
  const out = [];
  for (const s of list) {
    const on = nodes.map((n) => ({ n, p: project(n, s.a, s.b) })).filter((x) => x.p[1] < tol * 0.9).sort((x, y) => x.p[2] - y.p[2]);
    const chain = [s.a, ...on.map((x) => x.n).filter((n) => n !== s.a && n !== s.b), s.b];
    for (let i = 0; i + 1 < chain.length; i++) out.push({ src: s.src, a: chain[i], b: chain[i + 1] });
  }
  return out;
}

/** Inner faces of the planar graph. */
export function faces(pieces) {
  const key = (a, b) => `${a}|${b}`;
  const edges = new Map();
  for (const { a, b } of pieces) { edges.set(key(a, b), [a, b]); edges.set(key(b, a), [b, a]); }
  const next = ([a, b]) => {
    const back = Math.atan2(a[1] - b[1], a[0] - b[0]);
    let best, bestTurn = Infinity;
    for (const e of edges.values()) {
      if (e[0] !== b) continue;
      let turn = back - Math.atan2(e[1][1] - b[1], e[1][0] - b[0]);
      while (turn <= 1e-9) turn += Math.PI * 2;
      if (turn < bestTurn) { bestTurn = turn; best = e; }
    }
    return best;
  };
  const seen = new Set(), res = [];
  for (const [k, e] of edges) {
    if (seen.has(k)) continue;
    const poly = [];
    let cur = e, kk = k;
    while (!seen.has(kk)) { seen.add(kk); poly.push(cur[0]); cur = next(cur); kk = key(cur[0], cur[1]); }
    for (let i = 0; i < poly.length; ) { // remove dead-end spikes (a, b, a)
      const n = poly.length;
      if (n > 2 && poly[(i + n - 1) % n] === poly[(i + 1) % n]) { const j = (i + 1) % n; poly.splice(Math.max(i, j), 1); poly.splice(Math.min(i, j), 1); i = 0; } else i++;
    }
    if (poly.length > 2 && area(poly) > 0.2) res.push(poly);
  }
  return res;
}
const simplify = (poly) => poly.filter((p, i) => {
  const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length];
  return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-3;
});

export function convertFloor(plan, ex = {}) {
  const [ox, oy] = ex.offset ?? [0, 0];
  const mv = (p) => [r2(p[0] + ox), r2(p[1] + oy)];
  const walls = plan.walls.map((w) => ({ ...w, ...(ex.walls?.[w.id] ?? {}) }));
  const pieces = splitSegments([...walls, ...(ex.virtual ?? []).map(([from, to]) => ({ from, to, virtual: true }))]);
  const fs_ = faces(pieces);

  const rooms = (ex.rooms ?? plan.rooms.map((r) => ({ name: r.name, at: r.center }))).map((r, i) => {
    let poly = r.poly;
    if (!poly) {
      const hit = fs_.filter((f) => inside(r.at, f)).sort((a, b) => area(a) - area(b))[0];
      if (!hit) throw new Error(`Room "${r.name}": no closed outline around ${r.at}. Close gaps with "virtual".`);
      poly = simplify(hit);
    }
    const { at, poly: _p, ...rest } = r;
    return { id: r.id ?? `r${i}`, ...rest, raw: poly };
  });
  const roomAt = (p) => rooms.find((r) => inside(p, r.raw))?.id ?? null;

  const outWalls = pieces.filter((s) => !s.src.virtual).map(({ src, a, b }) => {
    const L = dist(a, b), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = src.thickM / 2 + 0.12;
    const w = { a: mv(a), b: mv(b), t: src.thickM, l: roomAt([m[0] + n[0] * d, m[1] + n[1] * d]), r: roomAt([m[0] - n[0] * d, m[1] - n[1] * d]), o: [], id: src.id, p: [a, b] };
    if (src.height) w.h = src.height;
    return w;
  });
  for (const o of plan.openings) {
    const cand = outWalls.filter((w) => w.id === o.wall).map((w) => ({ w, p: project(o.at, ...w.p) })).sort((x, y) => x.p[1] - y.p[1])[0];
    if (!cand) continue;
    const e = { k: o.kind === "window" ? "win" : o.style === "garage" ? "garage" : o.material === "glass" ? "glass" : "door", x: r2(cand.p[2] * dist(...cand.w.p)), w: o.widthM, s: o.sillM ?? 0, h: o.heightM };
    Object.assign(e, ex.openings?.[o.id] ?? {});
    cand.w.o.push(e);
  }
  const skip = new Set(ex.skip ?? []);
  const items = plan.fixtures.filter((f) => !skip.has(f.id) && !(ex.skipBelowHeight && f.kind === "rug" && f.heightM && f.heightM <= ex.skipBelowHeight)).map((f) => {
    let room = roomAt(f.at);
    const near = outWalls.map((w, i) => ({ w, i, p: project(f.at, ...w.p) })).sort((x, y) => x.p[1] - y.p[1])[0];
    const atWall = near && near.p[1] < near.w.t / 2 + Math.min(f.widthM, f.depthM) / 2 + 0.12;
    if (atWall && near.p[1] < near.w.t / 2) { // sits in the wall line: belongs to the side it sticks out to
      const [a, b] = near.w.p, side = (b[0] - a[0]) * (f.at[1] - a[1]) - (b[1] - a[1]) * (f.at[0] - a[0]);
      room = (side >= 0 ? near.w.l : near.w.r) ?? near.w.l ?? near.w.r;
    }
    const e = { k: f.kind, at: mv(f.at), s: [f.widthM, f.depthM, f.heightM ?? 0], room };
    const rot = Math.round(f.rotDeg) % 360; if (rot) e.rot = rot;
    if (f.elevationM) e.e = f.elevationM;
    if (f.color) e.c = f.color;
    const el = f.elevationM ?? 0; // things hanging on a wall disappear together with that wall
    if (atWall && (el >= 1.1 || (el > 0.3 && Math.min(f.widthM, f.depthM) <= 0.2 && el + (f.heightM ?? 0) > 1.2))) e.wall = near.i;
    return e;
  });
  return {
    id: ex.id, name: ex.name, short: ex.short, ground: ex.ground, level: ex.level ?? 0, height: plan.storeyHeightM,
    rooms: rooms.map(({ raw, ...r }) => ({ ...r, poly: raw.map(mv) })),
    walls: outWalls.map(({ id, p, o, ...w }) => (o.length ? { ...w, o } : w)),
    items: [...items, ...(ex.items ?? [])],
    stairs: (plan.stairs ?? []).filter((s) => s.layout === "u" && s.entry).map((s) => ({ from: mv(s.entry), to: mv(s.exit), dir: Math.round(s.directionDeg), w: s.widthM, runs: s.flightRunsM, steps: s.steps, climb: s.climbsM, left: !s.bendRight, room: roomAt(s.center) })),
    devices: ex.devices ?? [],
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) { console.error("Usage: walkmyplan-to-raum3d.mjs extras.json > house.json"); process.exit(1); }
  const ex = JSON.parse(fs.readFileSync(file, "utf8")), dir = path.dirname(path.resolve(file));
  const floors = ex.floors.map((f) => convertFloor(JSON.parse(fs.readFileSync(path.resolve(dir, f.plan), "utf8")), f));
  process.stdout.write(JSON.stringify({ floors }));
}
