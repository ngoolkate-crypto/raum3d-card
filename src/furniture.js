// One small builder per furniture kind. w = width along the back, d = depth, h = height.
const WOOD = "#a9805a", DARK = "#2b2d30", WHITE = "#f4f2ee", STEEL = "#b9bdc1";
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  return "#" + [16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))).toString(16).padStart(2, "0")).join("");
};
const legs = (p, w, d, h, c, t = 0.05) => { for (const x of [-1, 1]) for (const z of [-1, 1]) p.box(x * (w / 2 - t), 0, z * (d / 2 - t), t, h, t, c); };

function cabinet(p, w, d, h, c) {
  p.box(0, 0, 0, w, h, d, c);
  const cols = Math.max(1, Math.round(w / 0.55)), rows = h < 0.5 ? 1 : h < 1.3 ? Math.max(2, Math.round(h / 0.4)) : 1, g = 0.008;
  const fw = (w - g) / cols, fh = (h - 0.05) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = -w / 2 + g / 2 + fw * (i + 0.5), y = 0.04 + fh * j;
    p.box(x, y, d / 2 + 0.004, fw - g, fh - g, 0.018, shade(c, 1.03), 0.004);
    if (h >= 1.3) p.box(x + (i % 2 ? -1 : 1) * (fw / 2 - 0.05), y + fh * 0.42, d / 2 + 0.018, 0.012, 0.16, 0.014, STEEL, 0.004);
    else p.box(x, y + fh - 0.06, d / 2 + 0.018, Math.min(0.14, fw * 0.4), 0.012, 0.014, STEEL, 0.004);
  }
}
function bed(p, w, d, h, c) {
  const H = h || 0.5;
  p.box(0, 0.05, 0, w, 0.25, d, c, 0.02).box(0, 0, -d / 2 + 0.04, w, H + 0.45, 0.08, c, 0.03);
  p.box(0, 0.28, 0.03, w - 0.1, 0.2, d - 0.14, "#f7f4ee", 0.06);
  p.box(0, 0.4, d * 0.14, w - 0.04, 0.13, d * 0.66, "#a9b8a4", 0.05).box(0, 0.43, -d * 0.17, w - 0.04, 0.115, 0.22, "#eef0ea", 0.04);
  const n = w > 1.3 ? 2 : 1, pw = (w - 0.25) / n;
  for (let i = 0; i < n; i++) p.box(-w / 2 + 0.125 + pw * (i + 0.5), 0.47, -d / 2 + 0.34, pw - 0.06, 0.13, 0.4, "#ffffff", 0.06);
}
function table(p, w, d, h, c) { p.box(0, h - 0.04, 0, w, 0.04, d, c, 0.012); legs(p, w, d, h - 0.04, shade(c, 0.8), h > 0.5 ? 0.06 : 0.04); }
function chair(p, w, d, h, c) {
  const s = 0.45;
  p.box(0, s - 0.04, 0.01, w * 0.86, 0.08, d * 0.82, c, 0.03).box(0, s + 0.05, -d / 2 + 0.06, w * 0.84, h - s - 0.05, 0.07, c, 0.03);
  legs(p, w * 0.82, d * 0.82, s - 0.04, DARK, 0.03);
}
function rug(p, w, d, h, c) { p.box(0, 0.002, 0, w, 0.014, d, c, 0.006).box(0, 0.006, 0, w - 0.16, 0.013, d - 0.16, shade(c, 1.08), 0.005); }
function plant(p, w, d, h) {
  p.cyl(0, 0, 0, w * 0.28, w * 0.2, h * 0.34, "#cfc4b4");
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = w * 0.26 * (0.4 + (i % 3) * 0.3); p.ball(Math.cos(a) * r, h * (0.45 + (i % 4) * 0.14), Math.sin(a) * r, w * 0.2, i % 2 ? "#5f8a57" : "#78a06b", 1.25); }
}
function shelf(p, w, d, h, c) {
  const t = 0.022;
  p.box(-w / 2 + t / 2, 0, 0, t, h, d, c, 0.003).box(w / 2 - t / 2, 0, 0, t, h, d, c, 0.003).box(0, 0, -d / 2 + 0.006, w, h, 0.01, shade(c, 0.92), 0);
  const n = Math.max(1, Math.round(h / 0.36)), tones = ["#8fa08a", "#c98f6a", "#e6dcc8", "#6f7f8e", "#b8a58c"];
  for (let i = 0; i <= n; i++) {
    const y = ((h - t) * i) / n; p.box(0, y, 0, w - t, t, d, c, 0.003);
    if (i < n) { let x = -w / 2 + 0.06, k = i; while (x < w / 2 - 0.16) { const bw = 0.05 + ((k * 7) % 5) * 0.018, bh = ((h / n) - t) * (0.55 + ((k * 3) % 4) * 0.09); p.box(x + bw / 2, y + t, 0.01, bw - 0.006, bh, d * 0.6, tones[k % 5], 0.004); x += bw + (k % 4 === 3 ? 0.09 : 0); k++; } }
  }
}
function radiator(p, w, d, h) { p.box(0, 0, -0.02, w, h, 0.05, WHITE, 0.01); const n = Math.round(w / 0.09); for (let i = 0; i < n; i++) p.box(-w / 2 + (w / n) * (i + 0.5), 0.03, 0.02, (w / n) * 0.55, h - 0.06, 0.03, "#ffffff", 0.008); }
function toilet(p, w, d) { p.box(0, 0.38, -d / 2 + 0.09, w * 0.9, 0.42, 0.17, WHITE, 0.03).box(0, 0, 0.02, w * 0.55, 0.3, d * 0.55, WHITE, 0.05); const s = [w * 0.5, w * 0.36]; p.cyl(0, 0.28, 0.1, s[0], s[1], 0.13, "#ffffff", 24).cyl(0, 0.41, 0.1, s[0] * 1.02, s[0], 0.03, "#ffffff", 24); }
function pendant(p, w, d, h, c, room) { const H = room.height; p.cyl(0, 1.75, 0, 0.006, 0.006, H - 1.75, DARK, 6); if (w > d * 2) p.box(0, 1.62, 0, w, 0.13, Math.max(d * 0.5, 0.12), c ?? DARK, 0.04); else p.cyl(0, 1.6, 0, w * 0.18, w * 0.5, 0.2, c ?? "#efe6d6", 28); }

export const KINDS = {
  bed: (p, w, d, h, c) => bed(p, w, d, h, c ?? WOOD),
  table: (p, w, d, h, c) => table(p, w, d, h || 0.75, c ?? WOOD),
  desk: (p, w, d, h, c) => table(p, w, d, h || 0.74, c ?? WOOD),
  chair: (p, w, d, h, c) => chair(p, w, d, h || 0.85, c ?? "#6b6f6a"),
  armchair: (p, w, d, h, c = "#9aa396") => p.box(0, 0.08, 0.04, w, 0.34, d - 0.08, c, 0.06).box(0, 0.3, -d / 2 + 0.1, w, h - 0.3, 0.2, c, 0.08).box(-w / 2 + 0.07, 0.2, 0.03, 0.14, 0.38, d - 0.1, c, 0.05).box(w / 2 - 0.07, 0.2, 0.03, 0.14, 0.38, d - 0.1, c, 0.05),
  sofa: (p, w, d, h, c = "#9aa396") => p.box(0, 0.08, 0.04, w, 0.35, d - 0.08, c, 0.07).box(0, 0.3, -d / 2 + 0.12, w, (h || 0.8) - 0.3, 0.24, c, 0.09).box(-w / 2 + 0.1, 0.2, 0, 0.2, 0.4, d, c, 0.06).box(w / 2 - 0.1, 0.2, 0, 0.2, 0.4, d, c, 0.06),
  rug: (p, w, d, h, c) => rug(p, w, d, h, c ?? "#c9beae"),
  plant: (p, w, d, h) => plant(p, w, d, h || 0.6),
  shelf: (p, w, d, h, c) => shelf(p, w, d, h || 1, c ?? WOOD),
  tv: (p, w, d, h) => p.box(0, 0, 0, w, h, 0.05, "#15161a", 0.008).box(0, 0.02, 0.027, w - 0.04, h - 0.04, 0.004, "#23262d", 0),
  radiator: (p, w, d, h) => radiator(p, w, d, h),
  toilet,
  urinal: (p, w, d) => p.box(0, 0.55, 0, w * 0.9, 0.6, d * 0.7, WHITE, 0.1),
  sink: (p, w, d, h, c) => { const col = c ?? "#ffffff"; p.box(0, 0, 0, w, Math.max(h, 0.08), d, col, 0.04).box(0, Math.max(h, 0.08) - 0.004, 0.03, w * 0.72, 0.008, d * 0.58, shade(col, 0.86), 0.003).cyl(0, h, -d / 2 + 0.07, 0.014, 0.014, 0.2, STEEL, 10).box(0, h + 0.18, -d / 2 + 0.13, 0.024, 0.02, 0.14, STEEL); },
  shower: (p, w, d) => { p.box(0, 0, 0, w, 0.05, d, "#f4f5f5", 0.01).box(0, 0.05, 0, w * 0.9, 0.006, d * 0.9, "#dfe3e4", 0).cyl(-w / 2 + 0.08, 0.05, -d / 2 + 0.08, 0.012, 0.012, 2, STEEL, 8).cyl(-w / 2 + 0.22, 2.0, -d / 2 + 0.22, 0.12, 0.12, 0.02, STEEL, 20); },
  counter: (p, w, d, h, c) => { const k = c ?? WHITE; cabinet(p, w, d, h - 0.03, k); },
  fridge: (p, w, d, h, c) => cabinet(p, w, d, h, c ?? WHITE),
  closet: (p, w, d, h, c) => cabinet(p, w, d, h, c ?? WHITE),
  wardrobe: (p, w, d, h, c) => cabinet(p, w, d, h || 2.1, c ?? WHITE),
  dresser: (p, w, d, h, c) => cabinet(p, w, d, h || 0.8, c ?? WHITE),
  pendantlamp: pendant,
  generic: (p, w, d, h, c) => p.box(0, 0, 0, w, h || 0.4, d, c ?? "#c8c1b5", h > 0.18 && w > 0.3 && d > 0.3 ? 0.05 : 0.008),
};
export const build = (pen, it, floor) => (KINDS[it.k] ?? KINDS.generic)(pen, it.s[0], it.s[1], it.s[2], it.c, floor);
