// Roof kit: six Japanese roof coverings that fit any slope.
//
// The shell of a roof (what a ball hits, what holds the shape) belongs to
// whoever built it. This kit only draws on top. It asks each slope for points
// on its own surface, so tiles follow whatever curve they are given.
//
// A slope is a plain object:
//   u, n        unit vectors along the eave and outward from it
//   half        half the length of the eave
//   at(x, s, h) the point x along the eave, s in from it, h above the surface
//   end(x)      how far in the surface runs at x (hips cut it short)
//   start(x)    where it begins, normally 0. More where a porch roof covers it
//   creases(x)  the s values where the shell bends, from start to end
//   columns     x values that follow the curve of the eave
//   lip         thickness of the eave edge
//   mitre       true when both ends of the eave turn a corner
//
//   dress(out, {slopes, hips, verges, ridge}, {skin, tones, size, detail, age})
//
// size    scales every tile. Use about 2 for a building seen across a court.
// ridge   scales the ridges, if they should differ from the tiles
// detail  0 lines, 1 game, 2 close-up
// age     0 is new, 1 is a century of weather

import {add, sub, mul, dot, unit, lerp, clamp, UP, DOWN, hex, shade, streams, ribbon, disc} from './batch.js';

export const SKINS = {
  tile: {label: 'Round tile', name: 'hongawara', lip: .27, use: 'Temples, castles and town gates'},
  pantile: {label: 'Wave tile', name: 'sangawara', lip: .24, use: 'Houses, inns and shops'},
  copper: {label: 'Copper', name: 'dōban', lip: .2, use: 'Shrines, castle keeps and curved porches'},
  bark: {label: 'Cypress bark', name: 'hiwada', lip: .42, use: 'Shrines and palaces'},
  shingle: {label: 'Split shingle', name: 'ishioki', lip: .2, use: 'Mountain inns and tea houses'},
  thatch: {label: 'Thatch', name: 'kayabuki', lip: .6, use: 'Farmhouses and garden gates'},
};

// base: the covering. light: what catches the sun. dark: gaps and undersides.
// trim: joints and ridge courses. accent: crests. wood: ridge boxes and poles.
export const TONES = {
  tile: {base: '5a6672', light: '93a0ab', dark: '2a323c', trim: 'c3c7c4', accent: '8b97a2', wood: '4a3426'},
  red: {base: '9a4a33', light: 'c97a55', dark: '4a2219', trim: 'd9b394', accent: 'b9674a', wood: '4a3426'},
  celadon: {base: '4f8274', light: '8fbfa9', dark: '22413a', trim: 'd8d3b4', accent: 'd9a94e', wood: '4a3426'},
  pantile: {base: '4e5964', light: '8794a0', dark: '262d36', trim: 'b8bdbc', accent: '7e8a95', wood: '4a3426'},
  copper: {base: '9a5c3f', light: 'd08c62', dark: '3c4a44', trim: 'a9d0bd', accent: 'e0b052', wood: '4a3426'},
  bark: {base: '77604d', light: 'a08970', dark: '3f3028', trim: '6d9484', accent: 'e0b052', wood: '46301f'},
  shingle: {base: '8d8172', light: 'b9ad9a', dark: '4a4239', trim: '9a9182', accent: '8b897f', wood: '6f5a45'},
  thatch: {base: 'a98d5b', light: 'd1b67c', dark: '5f4b2e', trim: 'c9b06a', accent: '7c5e3a', wood: '6a4c30'},
};
const MOSS = hex('7f8752'), MOSS_DARK = hex('596239');

// ----------------------------------------------------------------- weather

const cell = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 73244475);
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
};
// Smooth noise, 0 to 1. The same place always weathers the same way.
export function noise(x, y, z) {
  const [i, j, k] = [x, y, z].map(Math.floor), f = [x - i, y - j, z - k].map(t => t * t * (3 - 2 * t));
  let v = 0;
  for (let a = 0; a < 8; a++) {
    const [p, q, r] = [a & 1, a >> 1 & 1, a >> 2 & 1];
    v += cell(i + p, j + q, k + r) * (p ? f[0] : 1 - f[0]) * (q ? f[1] : 1 - f[1]) * (r ? f[2] : 1 - f[2]);
  }
  return v;
}

// Copper goes from bright, to brown, to green. Rain draws the green in streaks.
const PATINA = [[0, 'c77f56'], [.22, '8a5640'], [.45, '5f5147'], [.62, '56796b'], [.82, '6fa08c'], [1, '97c3ae']].map(([t, h]) => [t, hex(h)]);
function patina(p, x, age, bias = 0) {
  const t = clamp(age + bias + ((noise(p[0] * .45, p[1] * .6, p[2] * .45) - .5) * .42 + (noise(x * 2.6, p[1] * .35, 7) - .5) * .34) * Math.sin(Math.PI * clamp(age * .8 + .12)));
  let i = 1;
  while (i < PATINA.length - 1 && t > PATINA[i][0]) i++;
  const [a, b] = [PATINA[i - 1], PATINA[i]];
  return lerp(a[1], b[1], clamp((t - a[0]) / (b[0] - a[0])));
}

// How much moss a point has. It likes the damp lower edge and shaded slopes.
const LIKES = {tile: .5, pantile: .45, copper: 0, bark: 1, shingle: .9, thatch: 1.15};
function moss(o, p, s, depth, n) {
  const like = LIKES[o.skin] * o.age;
  if (!like) return 0;
  const damp = .16 * (1 - clamp(s / (depth * .8))) + .1 * clamp(-n[2]) + .05 * clamp(n[0]);
  const patch = .62 * noise(p[0] * .7 / o.size, p[1] * .7 / o.size, p[2] * .7 / o.size) + .38 * noise(p[0] * 2.3 / o.size, 3 + p[1] * 2 / o.size, p[2] * 2.3 / o.size);
  return clamp((patch + damp - (.88 - .34 * like)) * 4.5) * .75;
}
function weather(o, slope, x, s, k = 1, color = o.c.base) {
  const p = slope.at(x, s, 0);
  if (o.skin === 'copper') return shade(patina(p, x, o.age), k);
  const old = o.skin === 'bark' ? lerp(hex('865a3e'), lerp(color, hex('6e675d'), o.age * .7), clamp(o.age * 2.2 + .15)) : o.skin === 'shingle' ? lerp(hex('a8764c'), color, clamp(.25 + o.age * 1.3)) : o.skin === 'thatch' ? lerp(shade(color, 1.08), shade(color, .74), o.age) : color;
  const m = moss(o, p, s, slope.depth, slope.n);
  return lerp(shade(old, k), shade(lerp(MOSS_DARK, MOSS, noise(p[0] * 3, p[1] * 3, p[2] * 3)), k), m);
}

function options(o) {
  const skin = o.skin ?? 'tile';
  if (!SKINS[skin]) throw Error('Unknown roof: ' + skin);
  const t = typeof o.tones === 'string' ? TONES[o.tones] : {...TONES[skin], ...o.tones};
  if (!t) throw Error('Unknown roof colours: ' + o.tones);
  const c = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, typeof v === 'string' ? hex(v) : v]));
  return {size: 1, detail: 1, age: .3, name: 'roof', stream: streams(7), ...o, skin, c};
}

// The colour for a patch of bare shell under a covering.
export function shellColor(opts, slope, x, s) {
  const o = opts.c ? opts : options(opts);
  const under = {tile: .62, pantile: .7, copper: .96, bark: 1, shingle: .55, thatch: .9}[o.skin];
  return weather(o, slope, x, s, under * (o.skin === 'bark' || o.skin === 'thatch' ? .93 + .14 * noise(x * 1.7, s * 2.2, 4) : 1));
}

// ----------------------------------------------------------------- helpers

const start = (slope, x) => slope.start?.(x) ?? 0;

// A tile that runs down the slope: `profile` is half its outline, foot first.
function cover(batch, slope, x, cuts, w, h, profile, color, lip = 0) {
  const outline = [...profile.map(([a, b]) => [-a, b]), ...profile.slice().reverse().map(([a, b]) => [a, b])]
    .filter(([a, b], i, l) => !i || a !== l[i - 1][0] || b !== l[i - 1][1]);
  const ring = (s, k) => outline.map(([a, b]) => slope.at(x + a * w * k, s, b * h * k - (b ? 0 : .02)));
  for (let i = 1; i < cuts.length; i++) {
    const A = ring(cuts[i - 1], 1 + lip), B = ring(cuts[i], 1), base = color(cuts[i - 1], i);
    for (let j = 1; j < outline.length; j++) {
      const m = (outline[j][0] + outline[j - 1][0]) / 2, k = 1.1 - .24 * Math.abs(m) * 2 - .1 * m;
      batch.face([A[j - 1], A[j], B[j], B[j - 1]], add(UP, mul(slope.u, m * 5)), shade(base, k));
    }
    if (lip) batch.face(A, add(slope.n, mul(DOWN, .2)), shade(base, .6));
  }
}
const ROUND = [[.5, 0], [.38, .68], [.14, 1]], HALF = [[.5, 0], [.22, 1]];

function cutsFor(slope, x, step) {
  const c = slope.creases(x), from = c[0], to = c.at(-1);
  if (!step) return c;
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({length: n + 1}, (_, i) => from + (to - from) * i / n);
}
const linesOf = (slope, pitch) => {
  const n = Math.max(1, Math.round(2 * slope.half / pitch)), p = 2 * slope.half / n;
  return {p, xs: Array.from({length: n + 1}, (_, i) => -slope.half + i * p)};
};
// Pairs of neighbouring eave columns that are really at the eave.
function* eave(slope, every = 1) {
  const c = slope.columns;
  for (let i = 0; i < c.length - 1; i += every) {
    const a = c[i], b = c[Math.min(i + every, c.length - 1)];
    if (start(slope, (a + b) / 2) > .001) continue;
    yield [a, b];
  }
}
// A point on the eave face, `k` proud of it. Corners move out on both sides, so
// the edges of two neighbouring slopes meet.
const out_ = (slope, x, drop, k) => {
  const p = add(slope.at(x, 0, -drop), mul(slope.n, k));
  return slope.mitre && Math.abs(x) > slope.half - 1e-6 ? add(p, mul(slope.u, Math.sign(x) * k)) : p;
};

// --------------------------------------------------------------- coverings

const COVER = {
  // Round covers over flat pans. Each row ends in a disc at the eave.
  tile(b, slope, o) {
    const {size: z, detail, c} = o, {xs} = linesOf(slope, .3 * z), draw = o.stream(o.name + ' covers'), fine = detail > 1;
    for (const [i, x] of xs.entries()) {
      const k = .95 + draw() * .12, cuts = cutsFor(slope, x, fine ? .34 * z : 0), run = cuts.at(-1) - cuts[0];
      if (run < .16 * z) continue;
      if (!detail) { ribbon(b, cuts.map(s => slope.at(x, s, 0)), slope.u, .05 * z, c.light); continue; }
      cover(b, slope, x, cuts, .165 * z, .088 * z, fine ? ROUND : HALF, s => weather(o, slope, x, s, k * (fine ? .93 + draw() * .16 : 1.0) * 1.12), fine ? .1 : 0);
      if (cuts[0] > .001) continue;
      const r = .087 * z, mid = out_(slope, x, -.012 * z, .02);
      disc(b, mid, slope.u, slope.n, r, c.light, fine ? 10 : 6);
      if (fine) { disc(b, add(mid, mul(slope.n, .006)), slope.u, slope.n, r * .7, c.dark, 10); disc(b, add(mid, mul(slope.n, .012)), slope.u, slope.n, r * .42, c.light, 8); }
      const next = xs[i + 1];
      if (next === undefined || start(slope, (x + next) / 2) > .001) continue;
      // The pan's front hangs between the discs in a shallow curve.
      const at = (t, d) => out_(slope, lerp([x], [next], t)[0], d * z, .012);
      b.face([at(.2, -.01), at(.8, -.01), at(.8, .03), at(.5, .085), at(.2, .03)], slope.n, shade(c.base, 1.15));
    }
    if (fine) for (let i = 1; i < xs.length; i++) {
      const [a, d] = [xs[i - 1], xs[i]], m = (a + d) / 2, cuts = cutsFor(slope, m, .27 * z);
      for (let j = 1; j < cuts.length; j++) {
        const e = x => [Math.min(cuts[j - 1], slope.end(x)), Math.min(cuts[j], slope.end(x))], [la, ha] = e(a), [ld, hd] = e(d);
        const lift = .03 * z, col = weather(o, slope, m, cuts[j - 1], (.74 + draw() * .12));
        b.face([slope.at(a, la, lift), slope.at(d, ld, lift), slope.at(d, hd, .004), slope.at(a, ha, .004)], UP, col);
        b.face([slope.at(a, la, lift), slope.at(d, ld, lift), slope.at(d, ld, 0), slope.at(a, la, 0)], slope.n, c.dark);
      }
    }
  },

  // One wave per tile, laid in steps, so the roof reads as rows and columns.
  pantile(b, slope, o) {
    const {size: z, detail, c} = o, fine = detail > 1, {p, xs} = linesOf(slope, (fine ? .29 : .4) * z), draw = o.stream(o.name + ' waves');
    const step = (fine ? .27 : .5) * z, F = [0, .55, .78, 1], H = [.008, .008, .062, .008].map(h => h * z * (fine ? 1 : 1.3)), K = [1, 1.2, .78];
    if (!detail) { for (const x of xs) ribbon(b, slope.creases(x).map(s => slope.at(x, s, 0)), slope.u, .06 * z, c.light); return; }
    for (let i = 1; i < xs.length; i++) {
      const X = F.map(f => xs[i - 1] + p * f), E = X.map(x => slope.end(x)), S = X.map(x => start(slope, x)), top = Math.max(...E), low = Math.min(...S);
      for (let s = Math.floor(low / step) * step, j = 0; s < top - 1e-6; s += step, j++) {
        const lap = .034 * z, clip = (f, v) => clamp(v, S[f], Math.max(S[f], E[f]));
        const L = X.map((x, f) => slope.at(x, clip(f, s), H[f] + lap)), U = X.map((x, f) => slope.at(x, clip(f, s + step), H[f]));
        const base = weather(o, slope, X[1], clip(1, s), .92 + draw() * .16);
        for (let f = 1; f < 4; f++) {
          b.face([L[f - 1], L[f], U[f], U[f - 1]], add(UP, mul(slope.u, [0, -1.4, 1.4][f - 1])), shade(base, K[f - 1]));
          if (fine || s <= low + 1e-6) b.face([L[f - 1], L[f], slope.at(X[f], clip(f, s), -.01), slope.at(X[f - 1], clip(f - 1, s), -.01)], slope.n, shade(c.dark, 1.1));
        }
        if (s <= .001 && low <= .001) {
          const at = (t, d) => out_(slope, xs[i - 1] + p * t, d * z, .014);
          b.face([at(.03, -.03), at(.62, -.03), at(.62, .035), at(.33, .075), at(.03, .035)], slope.n, shade(c.base, 1.2));
          disc(b, at(.79, -.025), slope.u, slope.n, .058 * z, c.light, fine ? 8 : 6);
        }
      }
    }
  },

  // Wide sheets with standing seams. The colour does most of the talking.
  copper(b, slope, o) {
    const {size: z, detail} = o, {xs} = linesOf(slope, .46 * z), draw = o.stream(o.name + ' sheets'), fine = detail > 1;
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i], next = xs[i + 1];
      if (next !== undefined && detail) {
        const m = (x + next) / 2, c = slope.creases(m), sheet = 1.35 * z, joints = [];
        for (let s = c[0] + sheet * (i % 2 ? .5 : 1); s < c.at(-1) - .2 * z; s += sheet) joints.push(s);
        const cuts = [...c, ...(fine ? joints : [])].sort((p, q) => p - q);
        let tone = .97 + draw() * .1;
        for (let j = 1; j < cuts.length; j++) {
          if (joints.includes(cuts[j - 1])) tone = .95 + draw() * .13;
          const e = q => [Math.min(cuts[j - 1], slope.end(q)), Math.min(cuts[j], slope.end(q))], [la, ha] = e(x), [ld, hd] = e(next);
          const lo = weather(o, slope, m, cuts[j - 1], tone), hi = weather(o, slope, m, cuts[j], tone);
          b.face([slope.at(x, la, .008), slope.at(next, ld, .008), slope.at(next, hd, .008), slope.at(x, ha, .008)], UP, [lo, lo, hi, hi]);
          if (fine && joints.includes(cuts[j])) b.face([slope.at(x, ha - .03, .014), slope.at(next, hd - .03, .014), slope.at(next, hd, .014), slope.at(x, ha, .014)], UP, shade(lo, .7));
        }
      }
      const s = slope.creases(x);
      if (s.at(-1) - s[0] < .2 * z) continue;
      if (detail) cover(b, slope, x, s, .05 * z, .055 * z, [[.5, 0], [.36, 1]], v => weather(o, slope, x, v, 1.2));
      else ribbon(b, s.map(v => slope.at(x, v, 0)), slope.u, .04 * z, weather(o, slope, x, s[0], 1.3));
    }
    for (const [a, d] of eave(slope)) fold(b, slope, a, d, [[-.02, 0], [-.02, .05], [.075, .05]], () => patina(slope.at(a, 0, 0), a, o.age, .12), z);
  },

  // Thin bark in hundreds of layers. No lines on top, and a deep curved edge.
  bark(b, slope, o) {
    const {size: z, detail} = o;
    if (detail) bands(b, slope, (detail > 1 ? .16 : .42) * z, detail > 1 ? 2 : 3, (x, s) => weather(o, slope, x, s, .8 + .16 * noise(x * .8, s * 5, 2)), .008 * z, .022 * z);
    strata(b, slope, o, detail > 1 ? 7 : 4, .085, .0);
  },

  // Split boards held down by poles and river stones.
  shingle(b, slope, o) {
    const {size: z, detail, c} = o, fine = detail > 1, step = (fine ? .24 : .46) * z, draw = o.stream(o.name + ' boards');
    let row = 0;
    if (detail) for (let s = 0; s < slope.depth - 1e-6; s += step, row++) {
      let x = -slope.half - draw() * .2 * z;
      while (x < slope.half) {
        const w = (fine ? .11 + draw() * .13 : .24 + draw() * .22) * z, A = Math.max(x, -slope.half), D = Math.min(x + w, slope.half), gap = .008 * z, tone = .84 + draw() * .3, wonky = draw() * .02 * z;
        x += w;
        if (D - A < .03) continue;
        const e = q => Math.max(start(slope, q), slope.end(q)), a = A + gap, d = D - gap, lo = q => clamp(s - wonky, start(slope, q), e(q)), hi = q => clamp(s + step, start(slope, q), e(q));
        if (hi(a) - lo(a) < 1e-4 && hi(d) - lo(d) < 1e-4) continue;
        const lift = .036 * z, col = weather(o, slope, (a + d) / 2, s, tone);
        b.face([slope.at(a, lo(a), lift), slope.at(d, lo(d), lift), slope.at(d, hi(d), .006), slope.at(a, hi(a), .006)], UP, col);
        b.face([slope.at(a, lo(a), lift), slope.at(d, lo(d), lift), slope.at(d, lo(d), s ? 0 : -.03), slope.at(a, lo(a), s ? 0 : -.03)], slope.n, shade(col, .58));
      }
    }
    if (!detail) { bands(b, slope, .5 * z, 2, (x, s) => weather(o, slope, x, s, .7), .01); return; }
    const each = 1.05 * z, rows = Math.max(1, Math.round((slope.depth - .5 * z) / each));
    for (let r = 0; r < rows; r++) {
      const s = .4 * z + r * each, xs = slope.columns.filter(x => slope.end(x) > s + .15 * z && start(slope, x) < s - .05);
      if (xs.length < 3) continue;
      for (const part of runs(xs, slope)) {
        const line = part.filter((x, i, l) => i % 3 === 0 || i === l.length - 1).map(x => slope.at(x, s, .035 * z));
        if (line.length < 2) continue;
        b.bar(line, unit(sub(slope.at(part[0], s + .1, 0), slope.at(part[0], s, 0))), UP, .06 * z, .055 * z, c.wood, {taper: .6});
        for (let x = part[0] + (.2 + draw() * .5) * z; x < part.at(-1) - .1; x += (.62 + draw() * .7) * z) {
          stone(b, slope.at(x, s + .03, .13 * z), (.12 + draw() * .07) * z, shade(lerp(c.accent, hex('8f867a'), draw()), .82 + draw() * .2), draw);
        }
      }
    }
  },

  // Deep reed, cut square at the eave and soft everywhere else.
  thatch(b, slope, o) {
    const {size: z, detail, c} = o, draw = o.stream(o.name + ' reeds'), area = slope.half * slope.depth * 2;
    if (detail) {
      for (let i = 0; i < area * (detail > 1 ? 48 : 9) / (z * z); i++) {
        const x = (draw() * 2 - 1) * slope.half, s = draw() * slope.depth, len = (.14 + draw() * .3) * z, w = (.012 + draw() * .024) * z * (detail > 1 ? 1 : 1.8), tone = draw() < .6 ? .78 + draw() * .14 : 1.02 + draw() * .12, slant = (draw() - .5) * .08 * z;
        if (s < start(slope, x) || s + len > slope.end(x)) continue;
        b.face([slope.at(x - w, s, .02 * z), slope.at(x + w, s, .026 * z), slope.at(x + w * .4 + slant, s + len, .012), slope.at(x - w * .4 + slant, s + len, .012)], UP, weather(o, slope, x, s, tone));
      }
    }
    strata(b, slope, o, 3, .07, .035, true);
    // Cut reed ends show as fine upright strokes along the edge.
    if (detail > 1) for (const [a, d] of eave(slope)) for (let i = 0; i < 7; i++) {
      const x = a + (d - a) * draw(), y = slope.lip * (.04 + draw() * .6), l = slope.lip * (.1 + draw() * .2), w = .009 * z;
      b.face([out_(slope, x - w, y, .078 * z), out_(slope, x + w, y, .078 * z), out_(slope, x + w, y + l, .072 * z), out_(slope, x - w, y + l, .072 * z)], slope.n, shade(c.base, draw() < .5 ? .72 : 1.12));
    }
  },
};

// Split a list of eave columns wherever the slope is interrupted.
function runs(xs, slope) {
  const list = [[]];
  xs.forEach((x, i) => {
    if (i && slope.columns.indexOf(x) - slope.columns.indexOf(xs[i - 1]) > 1) list.push([]);
    list.at(-1).push(x);
  });
  return list.filter(l => l.length > 1);
}

function stone(b, p, r, color, draw) {
  const n = 7, turn = draw() * 6, grow = Array.from({length: n}, () => .82 + draw() * .3), flat = .5 + draw() * .25;
  const ring = (k, y) => grow.map((g, i) => { const a = turn + i / n * 2 * Math.PI; return add(p, [r * g * k * 1.2 * Math.cos(a), r * y * flat, r * g * k * Math.sin(a)]); });
  const levels = [ring(.7, -.75), ring(1, -.1), ring(.86, .5), ring(.45, .85)], tone = [.62, .92, 1.12];
  for (let l = 1; l < 4; l++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, q = [levels[l - 1][i], levels[l - 1][j], levels[l][j], levels[l][i]];
    b.face(q, sub(lerp(q[0], q[2], .5), p), shade(color, tone[l - 1]));
  }
  b.face(levels[3], UP, shade(color, 1.2));
}

// Shadow lines that run level across a slope, one per course.
function bands(b, slope, step, every, color, lift, width = step * .24) {
  const c = slope.columns;
  for (let s = step; s < slope.depth - step * .4; s += step) for (let i = 0; i < c.length - 1; i += every) {
    let a = c[i], d = c[Math.min(i + every, c.length - 1)];
    const v = s + width, ok = q => slope.end(q) >= v && start(slope, q) <= s;
    if (!ok(a) && !ok(d)) continue;
    // Where a hip or a porch cuts the course, stop exactly there.
    if (!ok(a) || !ok(d)) {
      let good = ok(a) ? a : d, poor = ok(a) ? d : a;
      for (let k = 0; k < 9; k++) { const m = (good + poor) / 2; if (ok(m)) good = m; else poor = m; }
      if (ok(a)) d = good; else a = good;
    }
    b.face([slope.at(a, s, lift), slope.at(d, s, lift), slope.at(d, v, .004), slope.at(a, v, .004)], UP, color((a + d) / 2, s));
  }
}

// A section, [drop, out] point by point, swept along one piece of the eave.
function fold(b, slope, a, d, section, color, z = 1) {
  for (let i = 1; i < section.length; i++) {
    const [[p, k], [q, m]] = [section[i - 1], section[i]];
    b.face([out_(slope, a, p * z, k * z), out_(slope, d, p * z, k * z), out_(slope, d, q * z, m * z), out_(slope, a, q * z, m * z)],
      Math.abs(q - p) > Math.abs(m - k) ? slope.n : UP, color(i));
  }
}

// The cut edge of a layered roof. It leans back as it goes down.
function strata(b, slope, o, layers, front, back, rough = false) {
  const {c} = o, H = slope.lip, z = Math.min(o.size, 1.4);
  const wobble = x => (rough ? noise(x * 6, 3, 1) * .05 * z : 0);
  for (const [a, d] of eave(slope)) {
    const K = i => lerp([front * z], [back * z], i / layers)[0];
    const top = [weather(o, slope, a, .16), weather(o, slope, d, .16), weather(o, slope, d, 0, 1.06), weather(o, slope, a, 0, 1.06)];
    b.face([slope.at(a, .16, .006), slope.at(d, .16, .006), out_(slope, d, 0, K(0) + wobble(d, 0)), out_(slope, a, 0, K(0) + wobble(a, 0))], UP, top);
    for (let i = 0; i < layers; i++) {
      const y0 = H * i / layers, y1 = H * (i + 1) / layers, tone = (i % 2 ? (rough ? .9 : .8) : 1.06) * (1 - .1 * i / layers) * (rough ? .94 + .12 * noise(a * 1.5, i, 9) : 1);
      const col = shade(i ? lerp(c.base, c.light, .35) : c.base, tone);
      b.face([out_(slope, a, y0, K(i) + wobble(a, i)), out_(slope, d, y0, K(i) + wobble(d, i)), out_(slope, d, y1, K(i) - .004 + wobble(d, i)), out_(slope, a, y1, K(i) - .004 + wobble(a, i))], slope.n, col);
      if (i === layers - 1) b.face([out_(slope, a, y1, K(i) + wobble(a, i)), out_(slope, d, y1, K(i) + wobble(d, i)), out_(slope, d, y1, 0), out_(slope, a, y1, 0)], DOWN, shade(col, .6));
    }
  }
}

// ------------------------------------------------------------------ ridges

const raise = (line, h) => line.map(p => add(p, [0, h, 0]));
const lengthOf = line => line.slice(1).reduce((t, p, i) => t + Math.hypot(...sub(p, line[i])), 0);
// Points at even spacing along a line, with the direction there.
function* along(line, gap, inset = 0) {
  const total = lengthOf(line), n = Math.max(1, Math.round((total - 2 * inset) / gap));
  for (let i = 0; i <= n; i++) {
    let d = inset + (total - 2 * inset) * i / n, j = 1;
    for (let l; j < line.length - 1 && d > (l = Math.hypot(...sub(line[j], line[j - 1]))); j++) d -= l;
    const v = sub(line[j], line[j - 1]);
    yield [add(line[j - 1], mul(v, clamp(d / Math.hypot(...v)))), unit(v), i / n];
  }
}

// Flat courses with pale joints, narrowing upward, and a round cap on top.
function stack(b, line, across, o, courses, w, h) {
  const {c} = o, fine = o.detail > 1;
  let y = 0;
  b.bar(line, across, UP, w * 1.12, h * .9, shade(c.base, .8), {taper: .94}); y += h * .9;
  for (let i = 0; i < courses; i++) {
    const k = 1 - .1 * i;
    b.bar(raise(line, y), across, UP, w * k, h * .3, c.trim, {}); y += h * .24;
    b.bar(raise(line, y), across, UP, w * (k + .08), h * .74, shade(c.base, i % 2 ? 1.02 : 1.2), {taper: .96}); y += h * .74;
  }
  const top = raise(line, y), cap = w * .56;
  b.bar(top, across, UP, cap, h * .72, shade(c.light, .92), {taper: .72});
  b.bar(raise(top, h * .72), across, UP, cap * .72, h * .4, c.light, {taper: .4});
  if (fine) for (const [p, dir] of along(top, .36 * o.size, .1)) b.bar([p, add(p, mul(dir, .035 * o.size))], across, UP, cap * 1.14, h * 1.16, shade(c.base, 1.1), {taper: .5});
  return y + h * 1.1;
}

const RIDGE = {
  tile(b, line, across, o, ends) {
    const z = o.size, h = stack(b, line, across, o, o.detail > 1 ? 4 : 3, .44 * z, .1 * z);
    for (const [p, n] of ends) demon(b, p, across, n, .56 * z, o);
    return h;
  },
  pantile(b, line, across, o, ends) {
    const z = o.size, h = stack(b, line, across, o, 2, .38 * z, .09 * z);
    for (const [p, n] of ends) demon(b, p, across, n, .4 * z, o, false);
    return h;
  },
  copper(b, line, across, o, ends) {
    const z = o.size, tone = (k, bias) => shade(patina(line[0], line[0][0], o.age, bias), k);
    b.bar(line, across, UP, .5 * z, .34 * z, tone(1, 0), {taper: .72});
    b.bar(raise(line, .34 * z), across, UP, .5 * z, .06 * z, tone(1.15, .1));
    b.bar(raise(line, .4 * z), across, UP, .26 * z, .1 * z, tone(1.05, .14), {taper: .6});
    if (o.detail) for (const [p, dir] of along(line, 1.1 * z, .3)) b.bar([p, add(p, mul(dir, .07 * z))], across, UP, .54 * z, .36 * z, tone(.78, 0), {taper: .74});
    for (const [p, n] of ends) { crestDisc(b, add(p, [0, .19 * z, 0]), across, n, .15 * z, o); }
    return .5 * z;
  },
  // A lidded timber box with crests, the way palace roofs carry their ridge.
  bark(b, line, across, o, ends) {
    const {size: z, c} = o;
    b.bar(line, across, UP, .74 * z, .1 * z, shade(c.base, .9), {taper: .8});
    b.bar(raise(line, .1 * z), across, UP, .46 * z, .34 * z, c.wood, {taper: 1});
    b.bar(raise(line, .13 * z), across, UP, .49 * z, .035 * z, shade(c.accent, .8));
    b.bar(raise(line, .44 * z), across, UP, .72 * z, .07 * z, c.trim, {taper: .86});
    b.bar(raise(line, .51 * z), across, UP, .3 * z, .08 * z, shade(c.trim, 1.12), {taper: .5});
    const n = Math.max(1.3, Math.min(1.9, lengthOf(line) / 3)) * z;
    if (o.detail) for (const [p] of along(line, n, .55 * z)) for (const s of [-1, 1]) crestDisc(b, add(add(p, [0, .29 * z, 0]), mul(across, s * .235 * z)), unit(sub(line.at(-1), line[0])), mul(across, s), .1 * z, o);
    for (const [p, q] of ends) crestDisc(b, add(p, [0, .28 * z, 0]), across, q, .13 * z, o);
    return .6 * z;
  },
  shingle(b, line, across, o) {
    const {size: z, c} = o, draw = o.stream(o.name + ' ridge stones');
    b.bar(line, across, UP, .5 * z, .07 * z, weatherTone(o, 1), {taper: .9});
    b.bar(raise(line, .07 * z), across, UP, .2 * z, .09 * z, c.wood, {taper: .7});
    if (o.detail) for (const [p] of along(line, .85 * z, .3 * z)) stone(b, add(p, [0, .22 * z, 0]), (.11 + draw() * .05) * z, shade(c.accent, .9 + draw() * .3), draw);
    return .3 * z;
  },
  // A saddle of bark held by bamboo and crossed timbers.
  thatch(b, line, across, o) {
    const {size: z, c} = o, dir = unit(sub(line.at(-1), line[0]));
    b.bar(raise(line, -.08 * z), across, UP, 1.15 * z, .2 * z, shade(c.accent, .92), {taper: .74, open: true});
    b.bar(raise(line, .12 * z), across, UP, .85 * z, .16 * z, shade(c.accent, 1.12), {taper: .4});
    for (const s of [-1, 1]) b.bar(line.map(p => add(p, add(mul(across, s * .36 * z), [0, .13 * z, 0]))), across, UP, .07 * z, .07 * z, c.trim, {taper: .6});
    for (const [p] of along(line, .95 * z, .4 * z)) for (const s of [-1, 1]) {
      const a = add(add(p, mul(across, s * .62 * z)), add([0, -.12 * z, 0], mul(dir, s * .045 * z))), d = add(add(p, mul(across, -s * .2 * z)), add([0, .52 * z, 0], mul(dir, s * .045 * z)));
      const up = unit([-(d[1] - a[1]) * across[0] * -s, Math.abs(dot(sub(d, a), across)), -(d[1] - a[1]) * across[2] * -s]);
      b.bar([a, d], dir, up, .085 * z, .07 * z, c.wood, {});
    }
    return .5 * z;
  },
};
const weatherTone = (o, k) => shade(o.skin === 'shingle' ? lerp(hex('a8764c'), o.c.base, clamp(.25 + o.age * 1.3)) : o.c.base, k);

// Hips and verges use a lighter version of the same idea.
function minor(b, line, across, o, kind) {
  const {size: z, c, skin} = o;
  if (skin === 'tile' || skin === 'pantile') {
    const w = (skin === 'tile' ? .3 : .26) * z, h = .075 * z, n = kind === 'hip' && skin === 'tile' ? 2 : 1;
    b.bar(raise(line, -.1 * z), across, UP, w * 1.1, .1 * z + h, shade(c.base, .8), {taper: .92});
    stack(b, raise(line, h * .4), across, o, n, w, h);
    if (kind === 'hip') { const d = unit([line[0][0] - line.at(-1)[0], 0, line[0][2] - line.at(-1)[2]]); demon(b, add(line[0], mul(d, .02)), across, d, .27 * z, o, false); }
  } else if (skin === 'copper') {
    b.bar(raise(line, -.06 * z), across, UP, .17 * z, .15 * z, patina(line[0], line[0][0], o.age, .08), {taper: .55});
  } else if (skin === 'shingle') {
    b.bar(raise(line, -.06 * z), across, UP, .24 * z, .13 * z, weatherTone(o, .9), {taper: .85});
  }
  // Bark and thatch have no ridge here. They simply turn the corner.
}

// The end tile of a ridge: shoulders, a boss and curled feet.
function demon(b, p, u, n, r, o, horns = true) {
  const {c} = o, shape = [[-.62, -.16], [-.7, .12], [-.5, .2], [-.52, .62], [-.3, .92], [0, 1.04]];
  const at = (x, y, k) => add(p, add(mul(u, x * r), add([0, y * r, 0], mul(n, k * r)))), pts = [...shape, ...shape.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], d = pts[(i + 1) % pts.length], m = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2 - .35];
    b.face([at(0, .35, .2), at(...a, .14), at(...d, .14)], n, [c.light, shade(c.base, 1.1), shade(c.base, 1.1)]);
    b.face([at(0, .35, -.1), at(...a, -.1), at(...d, -.1)], mul(n, -1), c.base);
    b.face([at(...a, .14), at(...d, .14), at(...d, -.1), at(...a, -.1)], add(mul(u, m[0]), [0, m[1], 0]), shade(c.base, .8));
  }
  disc(b, at(0, .42, .21), u, n, r * .33, c.dark, 10);
  disc(b, at(0, .42, .23), u, n, r * .25, c.accent, 10);
  // A round tile that juts forward over the face.
  if (horns) b.bar([at(0, .98, -.12), at(0, 1.1, .3), at(0, 1.28, .62)], u, UP, r * .3, r * .2, c.light, {taper: .5});
}

function crestDisc(b, p, u, n, r, o) {
  const {c} = o;
  disc(b, add(p, mul(n, .012)), u, n, r, shade(c.accent, .72), 12);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = add(p, add(mul(u, Math.cos(a) * r * .6), add([0, Math.sin(a) * r * .6, 0], mul(n, .02)))); disc(b, q, u, n, r * .25, c.accent, 5); }
  disc(b, add(p, mul(n, .026)), u, n, r * .24, c.accent, 6);
}

// ------------------------------------------------------------------- dress

// hips, verges: [{line, across}], lower end first. ridge: {line, across, ends}
// where ends is a list of [point, outward direction].
export function dress(out, {slopes = [], hips = [], verges = [], ridge = null}, opts = {}) {
  const o = options(opts), b = out.paint, r = {...o, size: o.ridge ?? o.size};
  slopes.forEach((slope, i) => COVER[o.skin](b, slope, {...o, name: `${o.name} ${slope.name ?? i}`}));
  if (o.detail || o.skin === 'tile') {
    for (const {line, across} of hips) minor(b, line, across, r, 'hip');
    for (const {line, across} of verges) minor(b, line, across, r, 'verge');
  }
  return ridge ? RIDGE[o.skin](b, ridge.line, ridge.across, r, ridge.ends ?? []) : 0;
}

export {options as roofOptions};
