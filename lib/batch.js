// Shared by the inn and roof kits: small vector maths, named random streams,
// and a batch of flat-coloured triangles. No engine and no dependencies.
// Metres, y up, colours in plain sRGB from 0 to 1.

// ------------------------------------------------------------------- maths

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => mul(a, 1 / Math.max(1e-9, Math.hypot(...a)));
export const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const UP = [0, 1, 0], DOWN = [0, -1, 0];

export const hex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const shade = (c, k) => c.map(v => clamp(v * k));

function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}

// Every part draws from its own stream, named after what it colours. Turning
// on the lights or simplifying the tiles then cannot reshuffle the paving.
export function streams(seed) {
  return name => {
    let h = 2166136261 ^ Math.trunc(seed);
    for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const next = random(h >>> 0);
    next(); next();
    return next;
  };
}

// ----------------------------------------------------------------- batches

export class Batch {
  positions = []; normals = []; colors = []; indices = [];

  // A flat convex face. `out` only says which side is the front, so callers
  // never have to think about winding. `color` is one colour or one per vertex.
  face(points, out, color) {
    let n = [0, 0, 0];
    for (let i = 2; i < points.length; i++) {
      n = add(n, cross(sub(points[i - 1], points[0]), sub(points[i], points[0])));
    }
    const area = Math.hypot(...n);
    if (area < 1e-7) return;
    const flip = dot(n, out) < 0;
    n = mul(n, (flip ? -1 : 1) / area);
    const start = this.positions.length / 3, many = Array.isArray(color[0]);
    points.forEach((p, i) => {
      this.positions.push(...p);
      this.normals.push(...n);
      this.colors.push(...(many ? color[i] : color), 1);
    });
    for (let i = 2; i < points.length; i++) {
      const [a, b, c] = [points[0], points[i - 1], points[i]];
      if (Math.hypot(...cross(sub(b, a), sub(c, a))) < 1e-7) continue;
      this.indices.push(start, start + (flip ? i : i - 1), start + (flip ? i - 1 : i));
    }
  }

  // y is the underside. `skip` drops hidden faces: any of l r f b t d.
  box(x, y, z, w, h, d, color, skip = '') {
    const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2];
    const f = (key, pts, n) => skip.includes(key) || this.face(pts, n, color);
    for (const s of [0, 1]) {
      f('lr'[s], [[X[s], Y[0], Z[0]], [X[s], Y[1], Z[0]], [X[s], Y[1], Z[1]], [X[s], Y[0], Z[1]]], [2 * s - 1, 0, 0]);
      f('bf'[s], [[X[0], Y[0], Z[s]], [X[0], Y[1], Z[s]], [X[1], Y[1], Z[s]], [X[1], Y[0], Z[s]]], [0, 0, 2 * s - 1]);
      f('dt'[s], [[X[0], Y[s], Z[0]], [X[0], Y[s], Z[1]], [X[1], Y[s], Z[1]], [X[1], Y[s], Z[0]]], [0, 2 * s - 1, 0]);
    }
  }

  // A bar that follows a line of points. `side` is its width direction and
  // `ups` its height direction (one for all, or one per point). `taper`
  // narrows the top, which turns a square bar into a tile rib.
  bar(points, side, ups, width, height, color, {taper = 1, ends = 'ab', open = false} = {}) {
    const up = i => (Array.isArray(ups[0]) ? ups[i] : ups);
    const ring = points.map((p, i) => {
      const w = mul(side, width / 2), top = add(p, mul(up(i), height));
      return [sub(p, w), sub(top, mul(w, taper)), add(top, mul(w, taper)), add(p, w)];
    });
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1], b = ring[i], u = mul(up(i), Math.sign(height));
      this.face([a[0], b[0], b[1], a[1]], mul(side, -1), color);
      this.face([a[1], b[1], b[2], a[2]], u, color);
      this.face([a[2], b[2], b[3], a[3]], side, color);
      if (open) this.face([a[0], b[0], b[3], a[3]], mul(u, -1), color);
    }
    const dir = unit(sub(points.at(-1), points[0]));
    if (ends.includes('a')) this.face(ring[0], mul(dir, -1), color);
    if (ends.includes('b')) this.face(ring.at(-1), dir, color);
  }
}

export function ribbon(batch, line, side, width, color, up = UP) {
  const w = mul(side, width / 2), h = mul(up, .014);
  for (let i = 1; i < line.length; i++) {
    const a = add(line[i - 1], h), b = add(line[i], h);
    batch.face([sub(a, w), add(a, w), add(b, w), sub(b, w)], up, color);
  }
}

export function disc(batch, centre, u, n, r, color, sides = 8, v = UP) {
  batch.face(Array.from({length: sides}, (_, i) => {
    const t = (i + .5) / sides * 2 * Math.PI;
    return add(centre, add(mul(u, r * Math.cos(t)), mul(v, r * Math.sin(t))));
  }), n, color);
}


// ------------------------------------------------------------------ output

// The box around the triangles that are really drawn, for any set of parts.
export function bounds(parts, layers = ['solid', 'paint', 'glass']) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (const layer of layers) {
    const {positions, indices} = p[layer];
    for (const i of indices) for (let k = 0; k < 3; k++) {
      const v = positions[i * 3 + k];
      if (v < min[k]) min[k] = v;
      if (v > max[k]) max[k] = v;
    }
  }
  return {min, max};
}

// Join one layer of many parts into plain arrays.
//   babylon  reverse the winding for Babylon's left-handed scenes
//   linear   convert colours from sRGB to linear (three.js, glTF)
//   scale, yaw (degrees), at [x, y, z]  place the building
export function merge(parts, layer, {babylon = false, linear = false, scale = 1, yaw = 0, at = [0, 0, 0]} = {}) {
  const positions = [], normals = [], colors = [], indices = [];
  const r = yaw * Math.PI / 180, cos = Math.cos(r), sin = Math.sin(r);
  const toLinear = v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  for (const p of parts) {
    const b = p[layer], start = positions.length / 3;
    for (let i = 0; i < b.positions.length; i += 3) {
      const [x, y, z] = b.positions.slice(i, i + 3), [a, n, d] = b.normals.slice(i, i + 3);
      positions.push(at[0] + scale * (cos * x + sin * z), at[1] + scale * y, at[2] + scale * (cos * z - sin * x));
      normals.push(cos * a + sin * d, n, cos * d - sin * a);
    }
    for (let i = 0; i < b.colors.length; i++) colors.push(linear && i % 4 < 3 ? toLinear(b.colors[i]) : b.colors[i]);
    for (let i = 0; i < b.indices.length; i += 3) {
      const [x, y_, z] = [b.indices[i], b.indices[i + 1], b.indices[i + 2]];
      indices.push(start + x, start + (babylon ? z : y_), start + (babylon ? y_ : z));
    }
  }
  return {positions, normals, colors, indices};
}

export function count(parts) {
  const n = layer => parts.reduce((t, p) => t + p[layer].indices.length / 3, 0);
  const solid = n('solid'), paint = n('paint'), glass = n('glass');
  return {solid, paint, glass, total: solid + paint + glass};
}
