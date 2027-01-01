// Copies the built card, the invented example home and the needed icons into docs/ (GitHub Pages).
import fs from "node:fs";
import * as mdi from "@mdi/js";
const src = fs.readFileSync("src/card.js", "utf8");
const names = [...new Set([...src.matchAll(/mdi:([a-z0-9-]+)/g)].map((m) => m[1]))];
const icons = Object.fromEntries(names.map((n) => [n, mdi["mdi" + n.split("-").map((x) => x[0].toUpperCase() + x.slice(1)).join("")]]).filter(([, p]) => p));
fs.copyFileSync("dist/raum3d-card.js", "docs/assets/raum3d-card.js");
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
fs.writeFileSync("docs/assets/demo-data.js", `export const icons=${JSON.stringify(icons)};\nexport const house=${JSON.stringify(read("examples/demo-house.json"))};\nexport const states=${JSON.stringify(read("examples/demo-states.json"))};\n`);
console.log("docs/assets ready,", names.length, "icons");
