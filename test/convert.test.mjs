import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { convertFloor, area, inside, splitSegments, faces } from "../tools/walkmyplan-to-raum3d.mjs";
const plan = JSON.parse(fs.readFileSync(new URL("../examples/demo-plan.json", import.meta.url)));
const ex = JSON.parse(fs.readFileSync(new URL("../examples/demo-extras.json", import.meta.url))).floors[0];
const f = convertFloor(plan, ex);
test("rooms are closed and fill the floor", () => { assert.equal(f.rooms.length, 5); assert.ok(Math.abs(f.rooms.reduce((s, r) => s + area(r.poly), 0) - 63) < 0.01); });
test("every wall knows the rooms on its sides", () => { for (const w of f.walls) assert.ok(w.l || w.r); assert.ok(f.walls.some((w) => [w.l, w.r].sort().join() === "bed,living")); });
test("all openings survive splitting and stay inside their wall", () => { const o = f.walls.flatMap((w) => (w.o ?? []).map((o) => [w, o])); assert.equal(o.length, plan.openings.length); for (const [w, q] of o) { const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]); assert.ok(q.x - q.w / 2 >= -0.01 && q.x + q.w / 2 <= L + 0.01, JSON.stringify(q)); } });
test("furniture is assigned to the room it stands in", () => { const by = Object.fromEntries(f.rooms.map((r) => [r.id, r])); for (const i of f.items) assert.ok(inside(i.at, by[i.room].poly), i.k); });
test("sensor and cover are attached", () => { const o = f.walls.flatMap((w) => w.o ?? []); assert.ok(o.some((x) => x.sensor === "binary_sensor.front_door")); assert.ok(o.some((x) => x.cover === "cover.living_blind")); });
test("open gap gives a clear error, a virtual wall closes it", () => {
  const p = { storeyHeightM: 2.5, rooms: [{ name: "A", center: [1, 1] }], openings: [], fixtures: [], walls: [[[0, 0], [3, 0]], [[3, 0], [3, 3]], [[3, 3], [0, 3]]].map(([from, to], id) => ({ id, from, to, thickM: 0.2 })) };
  assert.throws(() => convertFloor(p), /no closed outline/); assert.equal(convertFloor(p, { virtual: [[[0, 3], [0, 0]]] }).rooms.length, 1);
});
test("dead-end walls do not break a room", () => { const seg = [[[0, 0], [4, 0]], [[4, 0], [4, 4]], [[4, 4], [0, 4]], [[0, 4], [0, 0]], [[2, 0], [2, 2]]].map(([from, to]) => ({ from, to })); const fs_ = faces(splitSegments(seg)); assert.equal(fs_.length, 1); assert.ok(Math.abs(area(fs_[0]) - 16) < 1e-6); });
