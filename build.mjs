import esbuild from "esbuild";
import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync("package.json"));
const v = fs.readFileSync("node_modules/three/package.json", "utf8").match(/"version": "([^"]+)"/)[1];
const common = { entryPoints: ["src/card.js"], bundle: true, minify: true, format: "esm", target: "es2021", legalComments: "none", define: { __VERSION__: JSON.stringify(pkg.version) } };
// Complete file, three.js included: nothing is loaded from the internet.
await esbuild.build({ ...common, outfile: "dist/raum3d-card.js", banner: { js: `/* raum3d-card ${pkg.version} (MIT) - includes three.js ${v}, MIT, (c) three.js authors */` } });
// Small file: loads three.js from jsDelivr on first use.
await esbuild.build({ ...common, outfile: "dist/raum3d-card.cdn.js", plugins: [{ name: "cdn", setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: `https://cdn.jsdelivr.net/npm/three@${v}/build/three.module.js`, external: true })); } }] });
for (const f of fs.readdirSync("dist")) console.log(f, Math.round(fs.statSync("dist/" + f).size / 1024) + " KB");
