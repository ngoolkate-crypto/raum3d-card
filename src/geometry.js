// Collects boxes and other shapes into one vertex-coloured mesh per room: few draw calls, smooth on phones.
export function makeTools(THREE) {
  const cache = new Map();
  const col = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);

  function roundedBox(w, h, d, r) {
    const key = [w, h, d, r].map((n) => n.toFixed(3)).join();
    if (cache.has(key)) return cache.get(key);
    let g;
    if (r < 0.004) g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    else {
      g = new THREE.BoxGeometry(w, h, d, 3, 3, 3).toNonIndexed();
      const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3();
      const half = [w / 2, h / 2, d / 2];
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        // move the inner grid lines to the start of the rounding
        ["x", "y", "z"].forEach((a, k) => { if (Math.abs(Math.abs(v[a]) - half[k]) > 1e-5) v[a] = Math.sign(v[a]) * (half[k] - r); });
        c.set(...["x", "y", "z"].map((a, k) => Math.max(-half[k] + r, Math.min(half[k] - r, v[a]))));
        const dir = v.clone().sub(c);
        const on = dir.lengthSq() > 1e-10;
        if (on) { dir.normalize(); v.copy(c).addScaledVector(dir, r); n.setXYZ(i, dir.x, dir.y, dir.z); }
        p.setXYZ(i, v.x, v.y, v.z);
      }
    }
    cache.set(key, g);
    return g;
  }

  class Bag {
    constructor() { this.p = []; this.n = []; this.c = []; }
    add(geo, matrix, color) {
      const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal;
      const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(matrix);
      col.set(color);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(matrix); this.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
        this.c.push(col.r, col.g, col.b);
      }
    }
    get empty() { return !this.p.length; }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
      return g;
    }
  }

  /** Local frame of one piece of furniture: x = along its back, y = up, z = towards its front. */
  class Pen {
    constructor(bag, x, y, z, rotDeg = 0) {
      this.bag = bag;
      this.base = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, (-rotDeg * Math.PI) / 180), new THREE.Vector3(1, 1, 1));
    }
    put(geo, x, y, z, color, turn) {
      q.identity(); if (turn) q.setFromEuler(new THREE.Euler(...turn));
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)).premultiply(this.base);
      this.bag.add(geo, m, color); return this;
    }
    /** y is the underside */
    box(x, y, z, w, h, d, color, r = 0.012) {
      w = Math.max(w, 0.004); h = Math.max(h, 0.004); d = Math.max(d, 0.004);
      return this.put(roundedBox(w, h, d, Math.min(r, w * 0.45, h * 0.45, d * 0.45)), x, y + h / 2, z, color);
    }
    cyl(x, y, z, r1, r2, h, color, seg = 20) { return this.put(new THREE.CylinderGeometry(r1, r2, h, seg), x, y + h / 2, z, color); }
    ball(x, y, z, r, color, sy = 1) { const g = new THREE.SphereGeometry(r, 16, 10); g.scale(1, sy, 1); return this.put(g, x, y, z, color); }
  }
  return { Bag, Pen };
}
