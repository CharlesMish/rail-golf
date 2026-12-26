// Inn kit: a small set of parts for Japanese inns, gates and halls.
//
// No engine, no textures. It needs batch.js and roof-kit.js beside it. Units are metres, y is up and the
// front of the building faces +z. buildInn() returns a list of named parts.
// Each part has three batches of flat-coloured triangles:
//
//   solid   walls, decks, posts and roof shells. Use these for collision.
//   paint   lattice, tiles, rafters, trim. Drawn only.
//   glass   window panes and lanterns. Drawn only, separate so it can glow.
//
//   import {buildInn, merge} from './inn-kit.js';
//   const inn = buildInn({bays: 3, storeys: 3});
//   const {positions, normals, colors, indices} = merge(inn.parts, 'solid', {babylon: true});
//
// Colours are plain sRGB, 0 to 1, RGBA. That is what Babylon's StandardMaterial
// expects. Convert to linear for three.js or glTF (see `linear` in merge()).

import {Batch, bounds, merge, count, streams, add, sub, mul, unit, lerp, clamp, UP, DOWN, hex, shade, disc} from './batch.js';
import {dress, shellColor, roofOptions, SKINS} from './roof-kit.js';
export {Batch, bounds, merge, count};

// ---------------------------------------------------------------- palettes

export const PALETTES = {
  inn: {
    tile: '46525f', tileLight: '7b8894', tileDark: '2b343f', seam: '3f4650', seamLight: '6d7681',
    wood: '8b5232', bar: '8b5232', woodLight: 'b57442', woodDark: '5c3625', soffit: '4a3028', rafter: '7a4c31', rafterEnd: 'c9a071',
    porch: 'c58a4a', porchLight: 'e2b26d', porchDark: '7d4f2a', plaster: 'efe8dc', plasterShade: 'c3bccb',
    glass: '5f99a6', glassLight: 'a3cfd2', glow: 'ffc877', brass: 'e6b250', brassDark: 'a4702c',
    stone: 'a7a49b', stoneLight: 'c9c5ba', stoneDark: '77756f', cloth: '2f4a7a', metal: '37363c',
  },
  // Sampled from Rail Golf's Autumn Court so the two can stand side by side.
  autumn: {
    tile: '344c58', tileLight: '819698', tileDark: '222e3b', seam: '33464f', seamLight: '6f8488',
    wood: '9d321e', bar: '51332c', woodLight: 'c83d1b', woodDark: '51332c', soffit: '4a2620', rafter: '842d1e', rafterEnd: 'ecb169',
    porch: 'b5371c', porchLight: 'e06c31', porchDark: '6b271d', plaster: 'edd39c', plasterShade: 'c79f74',
    glass: 'c99c62', glassLight: 'ffce82', glow: 'ffd28a', brass: 'eeb455', brassDark: 'a4702c',
    roof: {base: '3f5866', light: '8ba1a6', dark: '1f2b36', trim: 'aab5ae', accent: '7e959b'},
    stone: '777365', stoneLight: 'a6a28c', stoneDark: '4d4d45', cloth: '242735', metal: '222e3b',
  },
};

const part = (name, level) => ({name, level, solid: new Batch(), paint: new Batch(), glass: new Batch()});

// Seven steps between the wall and the front of a post, as shares of the
// relief. Each is far enough from the next that they do not flicker at range.
const press = k => [[0, 0], [.026, .24], [.036, .4], [.047, .54], [.062, .68], [.092, .8], [.122, .9]].find(([limit]) => k <= limit)?.[1] ?? 1;

// A wall is addressed as (u along, v up, k out), so one bay drawing works on
// all four sides of a building.
// `flat` presses the relief into a few shallow layers and drops the sides of
// every moulding. That is for windows seen across a court.
function wall(origin, along, out, flat = 0) {
  const at = (u, v, depth = 0) => {
    const k = flat ? flat * press(depth) : depth;
    return add(origin, [along[0] * u + out[0] * k, v, along[2] * u + out[2] * k]);
  };
  return {
    at, out,
    flat(batch, u, v, w, h, k, color) {
      batch.face([at(u, v, k), at(u + w, v, k), at(u + w, v + h, k), at(u, v + h, k)], out, color);
    },
    // A raised slab with no back. `skip` drops l r t d sides.
    slab(batch, u, v, w, h, k0, k1, color, skip = '') {
      const U = u + w, V = v + h;
      this.flat(batch, u, v, w, h, k1, color);
      if (flat) return;
      if (!skip.includes('l')) batch.face([at(u, v, k0), at(u, V, k0), at(u, V, k1), at(u, v, k1)], mul(along, -1), color);
      if (!skip.includes('r')) batch.face([at(U, v, k0), at(U, V, k0), at(U, V, k1), at(U, v, k1)], along, color);
      if (!skip.includes('t')) batch.face([at(u, V, k0), at(U, V, k0), at(U, V, k1), at(u, V, k1)], UP, color);
      if (!skip.includes('d')) batch.face([at(u, v, k0), at(U, v, k0), at(U, v, k1), at(u, v, k1)], DOWN, color);
    },
  };
}

// The four sides of a rectangle centred on the origin. `half` runs along the
// side, `reach` is how far out it stands.
const sidesOf = (a, b) => [
  {key: 'front', u: [1, 0, 0], n: [0, 0, 1], half: a, reach: b},
  {key: 'back', u: [-1, 0, 0], n: [0, 0, -1], half: a, reach: b},
  {key: 'right', u: [0, 0, -1], n: [1, 0, 0], half: b, reach: a},
  {key: 'left', u: [0, 0, 1], n: [-1, 0, 0], half: b, reach: a},
];

// ------------------------------------------------------------------- roofs
//
// Everything on a roof (shell, tiles, rim, soffit, rafters, ridges) samples
// one height function, so nothing floats or pokes through when it is bent.
// x runs along the eave, s runs inward from it. Tile columns are measured
// from the corners. Two sides therefore share the exact same points along
// their hip and the shell closes without a seam.

// Evenly spaced distances up a slope. Everything that has to share an edge
// takes its points from here.
const stations = (from, to, n) => Array.from({length: n + 1}, (_, i) => from + (to - from) * i / n);

function roofSurface({y, height, kick, kickLength, kickRun}) {
  return (side, x, s, drop = 0) => {
    const corner = clamp(1 - (side.half - s - Math.abs(x)) / kickLength);
    const lift = kick * corner * corner * clamp(1 - s / kickRun) ** 2;
    const k = side.reach - s;
    return [side.u[0] * x + side.n[0] * k, y + height(s) + lift - drop, side.u[2] * x + side.n[2] * k];
  };
}

// One sloping side: shell, eave edge, soffit and rafters, then its covering.
// `stop` is how far in it runs when no hip cuts it short. `gable`, on the long
// sides of a hip-and-gable roof, is where the hip ends. `opening` lets a porch
// roof in: between its two edges, only the part of the slope that stands above
// the porch roof is built. Returns the slope, ready for the roof kit.
function roofSide(out, side, surface, o) {
  const {pitch, stop, gable, overhang, thickness, c, opening, roof} = o;
  const P = (x, s, d) => surface(side, x, s, d);
  const columns = Math.round(2 * side.half / pitch);
  const X = Array.from({length: columns + 1}, (_, i) => -side.half + i * pitch);
  const low = o.low, high = o.high ?? 0, tones = o.stream(`${o.name} ${side.key} shell`);
  // The opening starts at the first column clear of the porch frame.
  const cut = opening ? X.find(x => x >= opening.clear - 1e-6) : -1;
  const within = x => Math.abs(x) < cut - 1e-6;
  const cover = x => {
    let a = 0, b = stop;
    if (P(x, b)[1] < opening.top(x)) return b;
    for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (P(x, m)[1] < opening.top(x)) a = m; else b = m; }
    return b;
  };
  const tall = x => gable !== undefined && Math.abs(x) <= side.half - gable + 1e-6;
  const reach = x => Math.max(0, Math.min(side.half - Math.abs(x), gable ?? stop));
  const run = x => {
    const e = reach(x), s = stations(0, e, low);
    if (tall(x)) s.push(...stations(e, stop, high).slice(1));
    return s;
  };
  const trimmed = x => { const s = run(x), k = cover(x); return s.map(v => Math.max(v, Math.min(k, s.at(-1)))); };
  const facing = add(UP, mul(side.n, .4));
  const slope = {
    name: `${o.name} ${side.key}`, u: side.u, n: side.n, half: side.half, depth: stop, columns: X, lip: thickness, mitre: true,
    at: (x, s, h = 0) => P(x, s, -h),
    // Under a gable the two slopes meet flush, so coverings stop at the seam.
    end: x => { const e = run(x).at(-1); return e > o.hipEnd && side.half - Math.abs(x) < stop + pitch / 2 ? o.hipEnd : e; },
    start: x => (opening && within(x) ? Math.min(cover(x), run(x).at(-1)) : 0),
    creases: x => {
      const from = slope.start(x), to = slope.end(x);
      return [from, ...run(x).filter(v => v > from + 1e-6 && v < to - 1e-6), Math.max(from, to)];
    },
  };

  for (let i = 0; i < columns; i++) {
    const [a, b] = [X[i], X[i + 1]], m = (a + b) / 2, open = within(m), [sa, sb] = (open ? [trimmed(a), trimmed(b)] : [run(a), run(b)]);
    const n = Math.min(sa.length, sb.length), tone = .97 + tones() * .06;
    for (let j = 1; j < n; j++) {
      const color = [[a, sa[j - 1]], [b, sb[j - 1]], [b, sb[j]], [a, sa[j]]].map(([x, v]) => shade(shellColor(roof, slope, x, v), tone));
      out.solid.face([P(a, sa[j - 1]), P(b, sb[j - 1]), P(b, sb[j]), P(a, sa[j])], facing, color);
    }
    if (open) continue;
    // Rim: roof edge above, timber fascia below.
    const lip = thickness * .45, edge = roof.skin === 'copper' ? shade(shellColor(roof, slope, m, 0), .8) : roof.c.dark;
    out.solid.face([P(a, 0), P(b, 0), P(b, 0, lip), P(a, 0, lip)], side.n, edge);
    out.solid.face([P(a, 0, lip), P(b, 0, lip), P(b, 0, thickness), P(a, 0, thickness)], side.n, hex(c.woodLight));
    // Soffit, darker towards the wall.
    const ia = Math.min(side.half - Math.abs(a), overhang), ib = Math.min(side.half - Math.abs(b), overhang);
    const near = hex(c.soffit), deep = shade(near, .62);
    out.solid.face([P(a, 0, thickness), P(b, 0, thickness), P(b, ib, thickness), P(a, ia, thickness)], DOWN, [near, near, deep, deep]);
    // A skirt roof is closed where it meets the wall.
    if (stop === overhang) out.solid.face([P(a, ia), P(b, ib), P(b, ib, thickness), P(a, ia, thickness)], mul(side.n, -1), deep);
  }

  // Return the cut ends of the slope, roof edge over timber like the eave.
  if (opening) for (const x of [-cut, cut]) {
    const s = run(x).filter(v => v < overhang - 1e-6).concat(overhang), lip = thickness * .45, inwards = mul(side.u, -Math.sign(x));
    for (let j = 1; j < s.length; j++) {
      const [p, q] = [s[j - 1], s[j]];
      out.solid.face([P(x, p), P(x, q), P(x, q, lip), P(x, p, lip)], inwards, roof.c.dark);
      out.solid.face([P(x, p, lip), P(x, q, lip), P(x, q, thickness), P(x, p, thickness)], inwards, hex(c.woodLight));
    }
  }

  // Rafters follow the soffit, including where it lifts.
  const step = o.detail ? 1 : 2, wood = hex(c.rafter), tip = hex(c.rafterEnd);
  for (let i = 0; i < columns; i += step) {
    const x = X[i] + pitch / 2, end = Math.min(side.half - Math.abs(x), overhang);
    if (end < .3 || (opening && within(x))) continue;
    const a = P(x, .1, thickness), b = P(x, end, thickness);
    out.paint.bar([a, b], side.u, DOWN, .085, .1, wood, {ends: ''});
    const w = mul(side.u, .0425), d = [0, -.1, 0];
    out.paint.face([sub(a, w), add(a, w), add(add(a, w), d), add(sub(a, w), d)], side.n, tip);
  }
  return slope;
}

// The four hip lines, lower end first.
function hipLines(sides, surface, from, to) {
  return sides.slice(0, 2).flatMap(side => [-1, 1].map(sign => {
    const line = stations(from, to, 5).map(s => surface(side, sign * (side.half - s), s, 0));
    const dir = unit([line[5][0] - line[0][0], 0, line[5][2] - line[0][2]]);
    return {line, across: [dir[2], 0, -dir[0]]};
  }));
}

// The layered edge of a thick covering, seen from the gable.
function strataEdge(batch, P, s, t, depth, n, roof) {
  const k = 4;
  for (let i = 0; i < k; i++) {
    const [p, q] = [depth * i / k, depth * (i + 1) / k], o = .13 - .012 * i;
    batch.face([P(s, p, o), P(t, p, o), P(t, q, o), P(s, q, o)], n, shade(lerp(roof.c.base, roof.c.light, i ? .35 : 0), i % 2 ? .82 : 1.05));
    if (!i) batch.face([P(s, 0, o), P(t, 0, o), P(t, 0, -.1), P(s, 0, -.1)], UP, roof.c.base);
  }
}

// A skirt roof between two storeys. It meets the wall at (w, d).
function skirtRoof(out, {w, d, top, run, rise, kick, thickness, sag, low = 2, name, opening, roof}, ctx) {
  const pitch = w / Math.round(w / ctx.tile);
  // Snap the overhang to whole tiles so both directions share one pitch.
  const a = w / 2 + pitch * Math.round(run / pitch), reach = a - w / 2;
  const half = pitch * Math.round((d / 2 + reach) / pitch);
  const sides = sidesOf(a, half);
  const y = top - rise, bend = 1 - sag;
  const height = s => rise * (bend * (s / reach) + (1 - bend) * (s / reach) ** 2);
  const surface = roofSurface({y, height, kick, kickLength: 2, kickRun: reach});
  const slopes = sides.map(side => roofSide(out, side, surface, {...ctx, roof, name, pitch, stop: reach, overhang: reach, thickness, low, opening: side.key === 'front' ? opening : undefined}));
  dress(out, {slopes, hips: hipLines(sides, surface, 0, reach)}, roof);
  // A flashing course where the roof meets the wall.
  const t = roof.skin === 'copper' ? shade(shellColor(roof, slopes[0], 0, reach), 1.2) : roof.c.light, y0 = top - .03;
  out.paint.box(0, y0, d / 2 + .06, w + .3, .11, .14, t, 'bd');
  out.paint.box(0, y0, -d / 2 - .06, w + .3, .11, .14, t, 'fd');
  out.paint.box(w / 2 + .06, y0, 0, .14, .11, d + .2, t, 'ld');
  out.paint.box(-w / 2 - .06, y0, 0, .14, .11, d + .2, t, 'rd');
}

// The main hip-and-gable roof (irimoya). The ridge runs along x.
function mainRoof(out, {w, d, wallTop, overhang, rise, kick, sag, opening, roof}, ctx) {
  const {c} = ctx, thickness = roof.lip;
  const pitch = (w + 2 * overhang) / Math.round((w + 2 * overhang) / ctx.tile);
  const a = w / 2 + overhang, b = pitch * Math.round((d / 2 + overhang) / pitch);
  const gable = pitch * Math.round(Math.min(overhang + .75, a - 1) / pitch), inset = pitch * 2;
  const bend = 1 - sag;
  const height = s => rise * (bend * (s / b) + (1 - bend) * (s / b) ** 2);
  const y = wallTop + thickness - height(overhang);
  const surface = roofSurface({y, height, kick, kickLength: 2.6, kickRun: gable});
  const sides = sidesOf(a, b), [front, back] = sides;
  const o = {...ctx, roof, name: 'main', pitch, overhang, thickness, low: 4, high: 4};
  const slopes = [
    ...[front, back].map(side => roofSide(out, side, surface, {...o, stop: b, gable, opening: side.key === 'front' ? opening : undefined})),
    ...sides.slice(2).map(side => roofSide(out, side, surface, {...o, stop: gable + inset, hipEnd: gable, low: 5})),
  ];
  const verges = [], ends = [];

  const verge = a - gable, wallX = verge - inset, S = stations(gable, b, o.high);
  const board = hex(c.woodLight), trim = hex(c.brass);
  for (const sign of [-1, 1]) {
    const out_ = [sign, 0, 0];
    for (const side of [front, back]) {
      const x = sign * verge * side.u[0];
      const P = (s, drop, dx = 0) => add(surface(side, x, s, drop), [sign * dx, 0, 0]);
      for (let i = 1; i < S.length; i++) {
        const [s, t] = [S[i - 1], S[i]];
        out.solid.face([P(s, 0), P(t, 0), P(t, thickness), P(s, thickness)], out_, roof.c.dark);
        out.solid.face([P(s, thickness), P(t, thickness), P(t, thickness, -inset), P(s, thickness, -inset)], DOWN, hex(c.soffit));
        // Bargeboard, deeper towards the peak.
        const h0 = Math.max(.07, thickness - .2), e = v => h0 + .27 + .1 * (v - gable) / (b - gable);
        if (h0 > .1) strataEdge(out.paint, P, s, t, h0, out_, roof);
        out.paint.face([P(s, h0, .07), P(t, h0, .07), P(t, e(t), .07), P(s, e(s), .07)], out_, board);
        out.paint.face([P(s, h0, .07), P(t, h0, .07), P(t, h0), P(s, h0)], UP, board);
        out.paint.face([P(s, e(s), .07), P(t, e(t), .07), P(t, e(t)), P(s, e(s))], DOWN, shade(board, .7));
        // The gable wall behind it.
        const foot = y + height(gable + inset) - .12;
        const top0 = P(s, thickness, -inset), top1 = P(t, thickness, -inset);
        const low0 = [top0[0], Math.min(foot, top0[1]), top0[2]], low1 = [top1[0], Math.min(foot, top1[1]), top1[2]];
        out.solid.face([low0, low1, top1, top0], out_, hex(c.plaster));
      }
      verges.push({line: S.map(s => surface(side, x - Math.sign(x) * .2, s, 0)), across: [1, 0, 0]});
    }
    // Slats and a king post on the gable wall.
    const gx = sign * (wallX + .03), peak = y + rise - thickness, foot = y + height(gable + inset);
    const F = wall([gx, 0, 0], [0, 0, -sign], out_);
    const wide = v => { // half width of the gable at height v
      let s = b;
      while (s > gable && y + height(s) - thickness > v) s -= .04;
      return b - s;
    };
    for (let v = foot + .1; v < peak - .3; v += .3) {
      const h = wide(v + .1) - .1;
      if (h > .15) F.slab(out.paint, -h, v, 2 * h, .09, 0, .05, hex(c.wood), 'lr');
    }
    F.slab(out.paint, -.1, foot - .1, .2, peak - foot, 0, .09, hex(c.woodDark), 't');
    pendant(out.paint, [sign * (verge + .1), y + rise - .3 - Math.max(.07, thickness - .2), 0], [0, 0, -sign], out_, .8, trim, hex(c.brassDark));
    // Where the short slope runs in under the gable.
    out.paint.box(gx, foot - .06, 0, .22, .16, 2 * (b - gable - inset) - .7, roof.skin === 'copper' ? shellColor(roof, slopes[2], 0, gable) : roof.c.light, 'd');
  }

  // Main ridge. It rises a little at the ends.
  const L = verge + .1, line = [-1, -.72, -.35, .35, .72, 1].map(t => [t * L, y + rise - .1 + .16 * t ** 4, 0]);
  const [cw, ch] = {tile: [.38, .36], pantile: [.32, .24], copper: [.36, .3], bark: [.4, .4], shingle: [.3, .05], thatch: [.6, .1]}[roof.skin];
  out.solid.bar(line, [0, 0, 1], UP, cw, ch, roof.c.dark, {taper: .8});
  for (const sign of [-1, 1]) ends.push([[sign * (L + .04), line[0][1], 0], [sign, 0, 0]]);
  dress(out, {slopes, hips: hipLines(sides, surface, 0, gable), verges, ridge: {line, across: [0, 0, 1], ends}}, roof);
  return {top: y + rise + .55, overhang, height: s => y + height(s), span: b};
}

// --------------------------------------------------------------- ornaments

// A scalloped fan: the end tile of a ridge, or the crest over a porch.
function crest(batch, base, u, n, size, light, dark) {
  const rim = [], lobes = 7;
  for (let i = 0; i <= lobes * 3; i++) {
    const t = i / (lobes * 3), a = Math.PI * (1.08 - 1.16 * t);
    const r = size * (.86 + .14 * Math.abs(Math.sin(Math.PI * t * lobes))) * (1 + .12 * Math.sin(Math.PI * t));
    rim.push([r * Math.cos(a), size * .16 + r * Math.sin(a)]);
  }
  const at = ([x, y], k) => add(base, add(add(mul(u, x), [0, y, 0]), mul(n, k)));
  const d = size * .14;
  for (let i = 1; i < rim.length; i++) {
    const mid = [(rim[i][0] + rim[i - 1][0]) / 2, (rim[i][1] + rim[i - 1][1]) / 2];
    batch.face([at([0, 0], d), at(rim[i - 1], d), at(rim[i], d)], n, [dark, light, light]);
    batch.face([at([0, 0], -d), at(rim[i - 1], -d), at(rim[i], -d)], mul(n, -1), light);
    batch.face([at(rim[i - 1], d), at(rim[i], d), at(rim[i], -d), at(rim[i - 1], -d)], add(mul(u, mid[0]), [0, mid[1], 0]), dark);
  }
  disc(batch, at([0, size * .34], d + .015), u, n, size * .27, dark, 10);
  disc(batch, at([0, size * .34], d + .03), u, n, size * .19, light, 10);
}

// The hanging ornament under a gable peak.
function pendant(batch, top, u, n, size, light, dark) {
  const half = [[0, 0], [.3, -.04], [.36, -.2], [.2, -.3], [.22, -.44], [.1, -.52], [0, -.68]];
  const at = (x, y, k) => add(top, add(mul(u, x * size), add([0, y * size, 0], mul(n, k))));
  for (const s of [-1, 1]) for (let i = 1; i < half.length; i++) {
    const [a, b] = [half[i - 1], half[i]];
    batch.face([at(0, -.3, .05), at(s * a[0], a[1], .05), at(s * b[0], b[1], .05)], n, light);
    batch.face([at(s * a[0], a[1], .05), at(s * b[0], b[1], .05), at(s * b[0], b[1], 0), at(s * a[0], a[1], 0)],
      add(mul(u, s * (b[1] - a[1]) * -1), [0, (b[0] - a[0]), 0]), dark);
  }
  disc(batch, at(0, -.24, .065), u, n, size * .11, dark, 6);
}

// ------------------------------------------------------------------- walls

// Upper storey bay: panel, offset lattice window, plaster band with a vent.
function upperBay(out, F, u0, B, H, ctx) {
  const {c, lit} = ctx, {paint, glass} = out;
  const wood = hex(c.wood), bar = hex(c.bar), dark = hex(c.woodDark), sill = .5, head = 2;
  F.flat(paint, u0, 0, B, sill, .02, shade(dark, 1.12));
  for (let i = 1; i < 12; i++) F.flat(paint, u0 + B * i / 12 - .012, 0, .024, sill, .03, shade(dark, .72));
  const warm = ctx.lamp() < .72 && lit;
  for (let leaf = 0; leaf < 2; leaf++) {
    const L = u0 + .11 + leaf * (B - .22) / 2, W = (B - .22) / 2, rows = 3, h = (head - sill) / rows;
    for (let r = 0; r < rows; r++) {
      // Middle row is offset, so the bars step like brickwork.
      const cuts = r === 1 ? [0, .25, .62, 1] : [0, .42, .76, 1];
      const x = leaf ? cuts.map(t => 1 - t).reverse() : cuts;
      for (let i = 1; i < x.length; i++) {
        pane(glass, F, L + W * x[i - 1], sill + h * r, W * (x[i] - x[i - 1]), h, r / rows, warm, ctx);
        if (i < x.length - 1) F.slab(paint, L + W * x[i] - .022, sill + h * r, .044, h, .02, .055, bar, 'td');
      }
      if (r) F.slab(paint, L, sill + h * r - .022, W, .044, .02, .058, bar, 'lr');
    }
    for (const e of [L, L + W - .06]) F.slab(paint, e, sill, .06, head - sill, .02, .07, wood, 'td');
  }
  F.slab(paint, u0, sill - .1, B, .14, 0, .12, wood, 'lr');
  F.slab(paint, u0, head - .02, B, .15, 0, .1, wood, 'lr');
  // Plaster, shaded where the eave shadows it.
  const p0 = hex(c.plaster), p1 = hex(c.plasterShade), v = head + .13, top = H - .18;
  paint.face([F.at(u0, v, .02), F.at(u0 + B, v, .02), F.at(u0 + B, top, .02), F.at(u0, top, .02)], F.out, [p0, p0, p1, p1]);
  vent(paint, F, u0 + B / 2, v + (top - v) * .5, 1.25, (top - v) * .62, c);
  F.slab(paint, u0, H - .2, B, .2, 0, .11, wood, 'lrt');
}

function pane(glass, F, u, v, w, h, level, warm, {c, pane: draw, lit}) {
  const k = .93 + draw() * .14;
  const [low, high] = warm
    ? [shade(hex(c.glow), 1.02 * k), shade(hex(c.glow), .86 * k)]
    : [.1 + level * .45, .45 + level * .5].map(t => shade(lerp(hex(c.glass), hex(c.glassLight), t), k * (lit ? .34 : 1)));
  glass.face([F.at(u, v, .025), F.at(u + w, v, .025), F.at(u + w, v + h, .025), F.at(u, v + h, .025)], F.out, [low, low, high, high]);
}

// A low window with a stepped, rounded head and upright slats.
function vent(paint, F, u, v, w, h, c) {
  const shape = k => [[-.5, -.5], [.5, -.5], [.5, .12], [.36, .2], [.28, .5], [-.28, .5], [-.36, .2], [-.5, .12]]
    .map(([x, y]) => [x * (w + k), y * (h + k)]);
  const layer = (k, depth, color) => {
    const pts = shape(k);
    // The outline is not convex at the steps, so draw it as two boxes and a cap.
    F.flat(paint, u + pts[0][0], v + pts[0][1], pts[1][0] - pts[0][0], pts[2][1] - pts[1][1], depth, color);
    paint.face([pts[7], pts[2], pts[3], pts[6]].map(([x, y]) => F.at(u + x, v + y, depth)), F.out, color);
    paint.face([pts[6], pts[3], pts[4], pts[5]].map(([x, y]) => F.at(u + x, v + y, depth)), F.out, color);
  };
  layer(.12, .035, hex(c.woodDark));
  layer(0, .045, shade(hex(c.woodDark), .5));
  for (let i = -4; i <= 4; i++) {
    const x = i * w / 9.6, tall = Math.abs(x) < w * .3 ? h * .98 : h * .62;
    F.slab(paint, u + x - .022, v - h / 2, .044, tall, .045, .075, hex(c.wood), 'td');
  }
}

// Ground storey bay: tall sliding screens under a glazed transom.
function groundBay(out, F, u0, B, H, ctx) {
  const {c, lit} = ctx, {paint, glass} = out;
  const wood = hex(c.wood), bar = hex(c.bar), n = 4, W = (B - .22) / n, head = 2.15, kickboard = .42;
  const warm = ctx.lamp() < .85 && lit;
  for (let i = 0; i < n; i++) {
    const L = u0 + .11 + i * W, k = i % 2 ? .05 : .075;
    F.flat(paint, L, .06, W, kickboard, .03, shade(wood, .8));
    pane(glass, F, L, kickboard, W, .85, 0, warm, ctx);
    pane(glass, F, L, kickboard + .85, W, head - kickboard - .85, .5, warm, ctx);
    for (const e of [L, L + W - .055]) F.slab(paint, e, .06, .055, head - .06, .02, k, bar, 'td');
    for (const v of [kickboard - .04, kickboard + .83, head - .07]) F.slab(paint, L, v, W, .06, .02, k - .005, bar, 'lr');
    pane(glass, F, L, head + .14, W, H - .24 - head - .14, .6, warm, ctx);
    F.slab(paint, L - .02, head + .14, .04, H - head - .38, .02, .06, bar, 'td');
  }
  F.slab(paint, u0, 0, B, .08, 0, .12, wood, 'lrd');
  F.slab(paint, u0, head, B, .15, 0, .11, wood, 'lr');
  F.slab(paint, u0, H - .24, B, .24, 0, .12, wood, 'lrt');
}

// The entrance bay: an open doorway, set back, with a split curtain.
function entranceBay(out, F, u0, B, H, ctx) {
  const {c} = ctx, {paint, glass} = out, wood = hex(c.wood), dark = hex(c.woodDark);
  const side = .52, head = 2.35, W = B - 2 * side;
  for (const u of [u0 + .11, u0 + B - side]) {
    F.flat(paint, u, .06, side - .11, 1, .02, shade(wood, .8));
    paint.face([F.at(u, 1.06, .02), F.at(u + side - .11, 1.06, .02), F.at(u + side - .11, head, .02), F.at(u, head, .02)], F.out,
      [hex(c.plaster), hex(c.plaster), hex(c.plasterShade), hex(c.plasterShade)]);
    F.slab(paint, u, 1.02, side - .11, .08, 0, .06, wood, 'lr');
  }
  // Four sliding doors, two of them pushed open onto a dark hall.
  F.flat(paint, u0 + side, .04, W, head, .02, shade(dark, .42));
  const door = W / 4;
  for (const i of [0, 3]) {
    const L = u0 + side + i * door;
    pane(glass, F, L, .5, door, head - .5, .2, ctx.lit, ctx);
    F.flat(paint, L, .06, door, .45, .035, wood);
    for (let j = 0; j <= 4; j++) F.slab(paint, L + (door - .04) * j / 4, .06, .04, head - .06, .02, .06, wood, 'td');
    for (const v of [.48, 1.2, 1.85]) F.slab(paint, L, v, door, .045, .02, .058, wood, 'lr');
  }
  for (const u of [u0 + side - .1, u0 + B - side - .02]) F.slab(paint, u, 0, .12, head, 0, .13, wood, 'td');
  // Curtain: four hanging panels with a soft fold at the hem.
  const cloth = hex(c.cloth), drop = .78, span = W - .1, n = 4;
  for (let i = 0; i < n; i++) {
    const a = u0 + side + .05 + span * i / n + .015, b = a + span / n - .03, m = (a + b) / 2, y = head - .1;
    const k = .17, sway = .05 * (i % 2 ? 1 : -1);
    for (const [p, q, t] of [[a, m, 1], [m, b, .88]]) {
      const kp = p === m ? k + .06 + sway : k, kq = q === m ? k + .06 + sway : k;
      paint.face([F.at(p, y, k), F.at(q, y, k), F.at(q, y - drop, kq), F.at(p, y - drop, kp)], F.out, shade(cloth, t));
    }
    paint.face([F.at(m - .11, y - .32, k + .05), F.at(m, y - .43, k + .07), F.at(m + .11, y - .32, k + .05), F.at(m, y - .21, k + .05)], F.out, hex(c.plaster));
  }
  F.slab(paint, u0, head - .06, B, .18, 0, .15, wood, 'lr');
  F.flat(paint, u0, head + .1, B, H - head - .1, .02, shade(wood, .8));
  F.slab(paint, u0, H - .24, B, .24, 0, .12, wood, 'lrt');
}

function posts(out, F, B, n, H, c) {
  for (let i = 0; i <= n; i++) F.slab(out.paint, i * B - (i === 0 ? 0 : i === n ? .22 : .11), 0, .22, H, 0, .14, hex(c.wood), 'td');
}

// ------------------------------------------------------------------- porch

// Undulating gable (karahafu). s runs 0 at the crown to 1 at the tips:
// round over the middle, hollow towards the ends, with a last upward flick.
export const karahafu = s => .5 + .5 * Math.cos(Math.PI * Math.pow(s, 1.12)) + .1 * clamp((s - .66) / .34) ** 2;

// Sizes that the porch, the railing and the roofs behind it all need. A
// one-bay building gets a narrower porch, so it stays inside the corners.
function porchPlan(bays) {
  const small = bays === 1, half = small ? 2.28 : 3.75, rise = small ? 1.15 : 1.62, eave = 3.42, postX = small ? 1.4 : 2.35;
  const roofY = x => eave + rise * karahafu(clamp(Math.abs(x) / half));
  // Clear of the posts and their brackets. The slope beds slightly into the porch roof.
  return {half, rise, eave, postX, depth: 4.3, roofY, opening: {clear: postX + .48, top: x => roofY(x) - .05}};
}

function porch(parts, {z0, back}, plan, ctx) {
  const {c, lit, porchRoof: skin} = ctx, {half, rise, eave, postX, depth} = plan, front = z0 + depth;
  const paveRng = ctx.stream('paving'), tones = ctx.stream('porch shell');
  const gold = hex(c.porch), goldLight = hex(c.porchLight), goldDark = hex(c.porchDark);

  // Floor: crazy paving inside a pale kerb, and two steps to the door.
  const ground = part('porch floor', -1); parts.push(ground);
  const fw = 2 * postX + 1.2, fd = depth + .35, fz = z0 + fd / 2;
  ground.solid.box(0, 0, fz, fw, .1, fd, hex(c.stoneDark), 'd');
  for (const s of [-1, 1]) ground.paint.box(s * (fw / 2 - .1), .1, fz, .2, .035, fd, hex(c.stoneLight), 'd');
  ground.paint.box(0, .1, z0 + fd - .1, fw - .4, .035, .2, hex(c.stoneLight), 'd');
  paving(ground.paint, -fw / 2 + .22, z0 + .05, fw / 2 - .22, z0 + fd - .22, .118, paveRng, c);
  const out0 = z0 + 1.28;
  ground.solid.box(0, .1, out0 + .3, Math.min(3.2, fw - .9), .16, .62, hex(c.stoneLight), 'd');
  ground.solid.box(0, 0, out0 - .02, Math.min(2.9, fw - 1.2), .4, .5, hex(c.stone), 'db');

  // Frame.
  const frame = part('porch frame', 0); parts.push(frame);
  const zs = [front - .55, z0 + 1.45], h = 2.95;
  for (const x of [-postX, postX]) for (const z of zs) {
    frame.solid.box(x, .1, z, .56, .16, .56, hex(c.stoneLight), 'd');
    frame.solid.box(x, .26, z, .27, h - .26, .27, gold, 'dt');
    frame.paint.box(x, .26, z, .31, .34, .31, hex(c.metal), 'd');
    frame.paint.box(x, .6, z, .325, .045, .325, hex(c.brass), '');
    // Bracket: a bearing block and two stepped arms.
    frame.paint.box(x, h - .3, z, .37, .12, .37, goldDark, '');
    frame.paint.box(x, h - .18, z, .9, .18, .2, goldLight, '');
    frame.paint.box(x, h - .18, z, .2, .18, .9, goldLight, '');
  }
  const beam = (x, y, z, w, hh, d, col) => frame.solid.box(x, y, z, w, hh, d, col);
  beam(0, h, zs[0], 2 * postX + 1.1, .42, .3, gold);
  beam(0, h, zs[1], 2 * postX + .4, .42, .26, goldDark);
  for (const x of [-postX, postX]) beam(x, h, (front - .55 + z0) / 2, .28, .4, depth - .6, gold);
  // Ceiling closes off the roof space.
  const cz = (zs[0] + z0) / 2, cd = zs[0] - z0;
  frame.solid.box(0, h + .3, cz, 2 * postX, .05, cd, shade(goldDark, .8), 'lrfb');
  for (let i = 1; i < 8; i++) frame.paint.box(-postX + i * postX / 4, h + .24, cz, .07, .06, cd, goldDark, 'tfb');
  for (let i = 1; i < 5; i++) frame.paint.box(0, h + .22, z0 + cd * i / 5, 2 * postX, .06, .07, goldDark, 'tlr');
  // Carved band along the front beam.
  const F = wall([0, h, zs[0] + .15], [1, 0, 0], [0, 0, 1]);
  F.slab(frame.paint, -postX - .55, .33, 2 * postX + 1.1, .06, 0, .04, goldLight);
  F.slab(frame.paint, -postX - .55, .03, 2 * postX + 1.1, .06, 0, .04, goldLight);
  const studs = Math.floor((postX - .2) / .235);
  for (let i = -studs; i <= studs; i++) if (Math.abs(i) > 1) {
    const u = i * .235, s = .085;
    frame.paint.face([F.at(u - s, .21, .02), F.at(u, .12, .035), F.at(u + s, .21, .02), F.at(u, .3, .035)], F.out, i % 2 ? hex(c.brass) : goldLight);
  }
  crest(frame.paint, F.at(0, .1, .06), [1, 0, 0], [0, 0, 1], .2, hex(c.brass), hex(c.brassDark));
  for (const s of [-1, 1]) lantern(frame, [s * postX * .69, h - .1, zs[0] - .35], c, lit);

  // Roof.
  const roof = part('porch roof', 1.2); parts.push(roof);
  const N = 14, T = Array.from({length: 2 * N + 1}, (_, i) => (i - N) / N);
  const zBack = z0 - back, long = front - zBack, rows = Math.round(long / ctx.tile), pz = long / rows;
  const Y = t => eave + rise * karahafu(Math.abs(t));
  const normal = t => {
    const e = .002, a = Math.max(-1, t - e), b = Math.min(1, t + e);
    return unit([-(Y(b) - Y(a)), (b - a) * half, 0]);
  };
  const at = (t, z, drop = 0) => add([t * half, Y(t), z], mul(normal(t), -drop));
  const th = .2;
  // Each half of the curve is a slope of its own, from the tip in to the crown.
  const middle = (zBack + front) / 2;
  const slopes = [-1, 1].map(sign => {
    const tAt = s => sign * (1 - s / half), stops = T.filter(t => t * sign >= 0).map(t => (1 - Math.abs(t)) * half).sort((a, b) => a - b);
    return {
      name: 'porch ' + sign, u: [0, 0, 1], n: [sign, 0, 0], half: long / 2, depth: half, lip: th,
      columns: Array.from({length: rows + 1}, (_, i) => -long / 2 + i * pz),
      at: (x, s, h = 0) => at(tAt(Math.max(s, 0)), middle + x, -h), end: () => half, creases: () => stops,
    };
  });
  for (let r = 0; r < rows; r++) {
    const [za, zb] = [zBack + r * pz, zBack + (r + 1) * pz], tone = .95 + tones() * .1;
    for (let i = 1; i < T.length; i++) {
      const [p, q] = [T[i - 1], T[i]], m = normal((p + q) / 2);
      roof.solid.face([at(p, za), at(q, za), at(q, zb), at(p, zb)], m, shade(shellColor(skin, slopes[p + q > 0 ? 1 : 0], za + pz / 2 - middle, (1 - Math.abs((p + q) / 2)) * half), tone));
    }
  }
  for (let i = 1; i < T.length; i++) {
    const [p, q] = [T[i - 1], T[i]], m = normal((p + q) / 2);
    roof.solid.face([at(p, zBack, th), at(q, zBack, th), at(q, front, th), at(p, front, th)], mul(m, -1), hex(c.soffit));
    roof.solid.face([at(p, front), at(q, front), at(q, front, th), at(p, front, th)], [0, 0, 1], skin.c.dark);
    if (back === 0) roof.solid.face([at(p, zBack), at(q, zBack), at(q, zBack, th), at(p, zBack, th)], [0, 0, -1], skin.c.dark);
  }
  for (const t of [-1, 1]) roof.solid.face([at(t, zBack), at(t, front), at(t, front, th), at(t, zBack, th)], [t, 0, 0], hex(c.woodLight));
  for (let r = 0; r < rows; r++) for (const s of [-1, 1]) {
    const z = zBack + (r + .5) * pz;
    roof.paint.bar([at(s * .985, z, th), at(s * .66, z, th)], [0, 0, 1], DOWN, .08, .1, hex(c.rafterEnd), {ends: 'a'});
  }

  // The front board: three mouldings that all follow the one curve.
  const moulding = (d0, d1, z1, z2, col) => {
    for (let i = 1; i < T.length; i++) {
      const [p, q] = [T[i - 1], T[i]], m = normal((p + q) / 2);
      const k = t => 1 - .22 * Math.abs(t) ** 2; // slimmer at the tips
      const A = (t, d, z) => at(t, z, d * k(t));
      roof.solid.face([A(p, d0, z2), A(q, d0, z2), A(q, d1, z2), A(p, d1, z2)], [0, 0, 1], col);
      roof.solid.face([A(p, d1, z1), A(q, d1, z1), A(q, d1, z2), A(p, d1, z2)], mul(m, -1), shade(col, .62));
      roof.solid.face([A(p, d0, z1), A(q, d0, z1), A(q, d0, z2), A(p, d0, z2)], m, col);
      roof.solid.face([A(p, d0, z1), A(q, d0, z1), A(q, d1, z1), A(p, d1, z1)], [0, 0, -1], shade(col, .7));
    }
    for (const t of [-1, 1]) {
      const k = .78;
      roof.solid.face([at(t, z1, d0 * k), at(t, z2, d0 * k), at(t, z2, d1 * k), at(t, z1, d1 * k)], [t, 0, 0], shade(col, .85));
    }
  };
  moulding(.03, .15, front - .1, front + .1, hex(c.woodLight));
  moulding(.15, .52, front - .16, front + .04, gold);
  moulding(.45, .56, front - .16, front + .075, goldLight);

  // Plaster behind the board, with a strut shaped like a frog's legs.
  const pz1 = zs[0] + .02, base = h + .42;
  for (let i = 1; i < T.length; i++) {
    const [p, q] = [T[i - 1], T[i]];
    if (Math.max(Math.abs(p), Math.abs(q)) * half > postX + .42) continue;
    const a = at(p, pz1, th), b = at(q, pz1, th);
    roof.solid.face([[a[0], base, pz1], [b[0], base, pz1], b, a], [0, 0, 1], [hex(c.plaster), hex(c.plaster), hex(c.plasterShade), hex(c.plasterShade)]);
  }
  const G = wall([0, base, pz1], [1, 0, 0], [0, 0, 1]);
  for (const s of [-1, 1]) {
    const leg = [[0, .62, 0, .4], [.28, .55, .24, .32], [.52, .34, .48, .14], [.9, .12, .82, 0]];
    for (let i = 1; i < leg.length; i++) {
      const [a, b] = [leg[i - 1], leg[i]];
      roof.paint.face([G.at(s * a[0], a[1], .1), G.at(s * b[0], b[1], .1), G.at(s * b[2], b[3], .1), G.at(s * a[2], a[3], .1)], G.out, gold);
      roof.paint.face([G.at(s * a[0], a[1], .1), G.at(s * b[0], b[1], .1), G.at(s * b[0], b[1], 0), G.at(s * a[0], a[1], 0)], UP, goldLight);
    }
  }
  pendant(roof.paint, [0, Y(0) - .34, front + .08], [1, 0, 0], [0, 0, 1], .92, hex(c.brass), hex(c.brassDark));

  // Ridge and crest.
  const top = Y(0) - .02, zl = [[0, top, zBack], [0, top, front + .05]];
  roof.solid.bar(zl, [1, 0, 0], UP, .3, .24, skin.c.dark, {taper: .85});
  dress(roof, {slopes, ridge: {line: zl, across: [1, 0, 0]}}, {...skin, size: .8});
  crest(roof.paint, [0, top + .06, front + .08], [1, 0, 0], [0, 0, 1], .62, hex(c.brass), hex(c.brassDark));
}

function lantern(out, [x, y, z], c, lit) {
  const r = [.1, .19, .215, .19, .1], h = .56, n = 8, warm = hex(lit ? c.glow : 'fff3dc');
  out.paint.box(x, y, z, .02, .3, .02, hex(c.metal), 'td');
  const ring = (i, k = 1) => Array.from({length: n}, (_, j) => {
    const a = j / n * 2 * Math.PI;
    return [x + r[i] * k * Math.cos(a), y - h * i / 4, z + r[i] * k * Math.sin(a)];
  });
  for (let i = 1; i < 5; i++) {
    const a = ring(i - 1), b = ring(i);
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, o = sub(lerp(a[j], b[k], .5), [x, y - h * (i - .5) / 4, z]);
      out.glass.face([a[j], a[k], b[k], b[j]], o, shade(warm, i % 2 ? 1 : .94));
    }
  }
  for (const v of [y - .035, y - h - .02]) out.paint.box(x, v, z, .22, .06, .22, hex(c.metal), '');
}

// Irregular paving: each stone is the rectangle clipped to the ground nearer
// to its own seed than to any other.
function paving(batch, x0, z0, x1, z1, y, rng, c) {
  const seeds = [], nx = Math.round((x1 - x0) / .8), nz = Math.round((z1 - z0) / .72);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    seeds.push([x0 + (x1 - x0) * (i + .5 + (rng() - .5) * .85) / nx, z0 + (z1 - z0) * (j + .5 + (rng() - .5) * .85) / nz]);
  }
  for (const [sx, sz] of seeds) {
    let poly = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    for (const [tx, tz] of seeds) {
      if (tx === sx && tz === sz) continue;
      const nx_ = tx - sx, nz_ = tz - sz, len = Math.hypot(nx_, nz_);
      if (len > 3) continue;
      const lim = len / 2 - .028, d = p => ((p[0] - sx) * nx_ + (p[1] - sz) * nz_) / len - lim, next = [];
      poly.forEach((p, i) => {
        const q = poly[(i + 1) % poly.length], a = d(p), b = d(q);
        if (a <= 0) next.push(p);
        if (a * b < 0) next.push([p[0] + (q[0] - p[0]) * a / (a - b), p[1] + (q[1] - p[1]) * a / (a - b)]);
      });
      poly = next;
    }
    if (poly.length > 2) batch.face(poly.map(([x, z]) => [x, y, z]), UP, shade(hex(c.stoneLight), .84 + rng() * .2));
  }
}

// ---------------------------------------------------------------- building

// Roof kit options for one roof, using the palette's own tile colours.
function roofLook(kind, base, c, extra) {
  const tones = base.tones ?? (c.roof && /tile/.test(kind) ? c.roof : null);
  return {lip: SKINS[kind].lip, ...roofOptions({...base, skin: kind, tones}), ...extra};
}

// Four posts and a roof: a well house, a rest stop, or a stand for roof samples.
export function buildShelter(options = {}) {
  const o = {width: 3.9, depth: 3, height: 2.7, overhang: 1.15, rise: 2.5, lift: .42, sag: .42, roof: 'tile', tones: null, age: .3, detail: 2, palette: 'inn', seed: 7, ...options};
  const c = typeof o.palette === 'string' ? PALETTES[o.palette] : o.palette, stream = streams(o.seed);
  if (!SKINS[o.roof]) throw new RangeError('Unknown roof: ' + o.roof);
  const ctx = {c, stream, detail: o.detail, lit: false, tile: .3}, {width: W, depth: D, height: H} = o;
  const frame = part('shelter frame', 0), roof = part('shelter roof', 1), wood = hex(c.wood), pale = hex(c.woodLight);
  frame.solid.box(0, 0, 0, W + 1.1, .22, D + 1.1, hex(c.stone), 'd');
  frame.paint.box(0, .22, 0, W + .9, .03, D + .9, hex(c.stoneLight), 'd');
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const [px, pz] = [x * (W / 2 - .13), z * (D / 2 - .13)];
    frame.solid.box(px, .22, pz, .5, .16, .5, hex(c.stoneDark), 'd');
    frame.solid.box(px, .38, pz, .24, H - .38, .24, wood, 'dt');
    frame.paint.box(px, H - .52, pz, .32, .12, .32, pale, '');
    frame.paint.box(px, H - .4, pz, 1, .13, .16, pale, ''); frame.paint.box(px, H - .4, pz, .16, .13, 1, pale, '');
  }
  for (const z of [-1, 1]) { frame.solid.box(0, H - .27, z * (D / 2 - .13), W + .5, .3, .22, wood); frame.solid.box(0, 1, z * (D / 2 - .13), W - .3, .1, .08, wood, 'lr'); }
  for (const x of [-1, 1]) { frame.solid.box(x * (W / 2 - .13), H - .27, 0, .22, .3, D + .5, wood); }
  frame.solid.box(0, H - .02, 0, W - .1, .05, D - .1, shade(hex(c.soffit), .9));
  const {top} = mainRoof(roof, {w: W, d: D, wallTop: H, overhang: o.overhang, rise: o.rise, kick: o.lift, sag: o.sag, roof: roofLook(o.roof, {name: 'shelter ' + o.roof, age: o.age, detail: o.detail, stream, tones: o.tones}, c, {})}, ctx);
  const parts = [frame, roof], visible = bounds(parts), [w, h, d] = visible.max.map((v, i) => v - visible.min[i]);
  return {parts, options: o, size: {width: w, height: h, depth: d}, top};
}

function check(o) {
  const whole = (key, max) => {
    if (!Number.isInteger(o[key]) || o[key] < 1 || o[key] > max) throw new RangeError(`${key} must be a whole number from 1 to ${max}, not ${o[key]}`);
  };
  const within = (key, lo, hi) => {
    if (typeof o[key] !== 'number' || !(o[key] >= lo && o[key] <= hi)) throw new RangeError(`${key} must be a number from ${lo} to ${hi}, not ${o[key]}`);
  };
  for (const key of ['roof', 'skirt']) if (!SKINS[o[key]]) throw new RangeError(`${key} must be one of ${Object.keys(SKINS).join(', ')}, not ${o[key]}`);
  if (![0, 1, 2].includes(o.detail)) throw new RangeError('detail must be 0, 1 or 2, not ' + o.detail);
  within('age', 0, 1);
  whole('bays', 40); whole('deep', 40); whole('storeys', 3);
  within('lift', 0, 1.5); within('sag', 0, .8);
  if (!Number.isFinite(o.seed)) throw new RangeError('seed must be a number, not ' + o.seed);
}

export const DEFAULTS = Object.freeze({
  bays: 3,          // bays along the front, 3.64 m each. Odd when there is a porch
  deep: 2,          // bays front to back
  storeys: 3,       // 1 to 3
  porch: true,
  lift: .5,         // how far the roof corners rise, metres
  sag: .4,          // roof curve: 0 is a straight slope, .7 is a deep one
  roof: 'tile',     // tile, pantile, copper, bark, shingle or thatch
  skirt: 'copper',  // the same choices, for the low roofs between storeys
  tones: null,      // roof colours: a name in TONES, or your own
  age: .3,          // weather: 0 is new, 1 is a century
  detail: 1,        // roofs and railings: 0 lines, 1 for games, 2 for close-ups
  lit: false,       // warm windows
  palette: 'inn',   // a name in PALETTES, or your own object with the same keys
  seed: 7,
});

export const BAY = 3.636; // two ken

export function buildInn(options = {}) {
  const o = {...DEFAULTS, ...options};
  if ('raised' in o) o.detail = options.detail ?? (o.raised ? 1 : 0); // the old name for this
  check(o);
  const c = typeof o.palette === 'string' ? PALETTES[o.palette] : o.palette;
  if (!c) throw Error('Unknown palette: ' + o.palette);
  if (o.porch && o.bays % 2 === 0) throw Error('A porch needs an odd number of bays, so there is a middle one.');
  const stream = streams(o.seed), plan = o.porch ? porchPlan(o.bays) : null;
  const ctx = {c, stream, detail: o.detail, lit: o.lit, tile: .3};
  const skin = (kind, name, extra = {}) => roofLook(kind, {name, age: o.age, detail: o.detail, stream, tones: o.tones}, c, extra);
  const main_ = skin(o.roof, 'main');
  ctx.porchRoof = skin({thatch: 'bark', shingle: 'copper', pantile: 'tile'}[o.roof] ?? o.roof, 'porch');
  const W = o.bays * BAY, D = o.deep * BAY, parts = [], floor = .55, deck = 1.25;
  const wood = hex(c.wood), dark = hex(c.woodDark), slim = lerp(hex(c.woodLight), hex(c.porchLight), .5);

  // Base: stone kerb, stub posts and the veranda deck with its railing.
  const base = part('veranda', 0); parts.push(base);
  base.solid.box(0, 0, 0, W + .5, floor - .12, D + .5, shade(hex(c.stoneDark), .8), 'd');
  base.solid.box(0, floor - .12, 0, W + 2 * deck, .12, D + 2 * deck, hex(c.woodLight));
  for (const side of sidesOf(W / 2 + deck, D / 2 + deck)) {
    const F = wall(add(mul(side.n, side.reach), mul(side.u, -side.half)), side.u, side.n), L = 2 * side.half;
    const n = Math.round(L / (BAY / 2)), gap = o.porch && side.key === 'front' ? plan.postX + .27 : 0;
    const spans = gap ? [[0, L / 2 - gap], [L / 2 + gap, L]] : [[0, L]];
    for (let i = 1; i * .3 < deck; i++) base.paint.face([F.at(0, floor + .006, -i * .3), F.at(L, floor + .006, -i * .3), F.at(L, floor + .006, -i * .3 + .022), F.at(0, floor + .006, -i * .3 + .022)], UP, dark);
    for (let i = 0; i <= n; i++) {
      const p = F.at(clamp(i * L / n, .1, L - .1), 0, -.12);
      base.paint.box(p[0], 0, p[2], .34, .1, .34, hex(c.stoneLight), 'd');
      base.paint.box(p[0], .1, p[2], .16, floor - .22, .16, dark, 'dt');
    }
    for (const [a, b] of spans) {
      const m = Math.max(1, Math.round((b - a) / (BAY / 2)));
      for (let i = 0; i <= m; i++) {
        const p = F.at(clamp(a + (b - a) * i / m, a + .05, b - .05), 0, -.08);
        base.solid.box(p[0], floor, p[2], .1, .92, .1, wood, 'd');
        base.paint.box(p[0], floor + .92, p[2], .13, .06, .13, hex(c.brass), 'd');
      }
      const rail = (v, w, h) => base.solid.bar([F.at(a, floor + v, -.08), F.at(b, floor + v, -.08)], side.n, UP, w, h, wood, {open: true});
      rail(.8, .1, .07); rail(.12, .07, .06);
      const bars = Math.round((b - a) / (o.detail ? .22 : .34));
      for (let i = 1; i < bars; i++) {
        const u = a + (b - a) * i / bars;
        // Uprights are drawn only. They are slim and pale because a ball passes between them.
        F.slab(base.paint, u - .015, floor + .18, .03, .62, -.095, -.065, slim, 'td');
        F.flat(base.paint, u - .015, floor + .18, .03, .62, -.095, slim); // seen from inside
      }
    }
  }

  // Storeys and the skirt roofs between them.
  const heights = [3.1, 2.95, 2.95], skirts = [{run: 1.8, rise: .8}, {run: 1.2, rise: .55}];
  let y = floor;
  for (let s = 0; s < o.storeys; s++) {
    const H = heights[s], storey = part('storey ' + (s + 1), s), last = s === o.storeys - 1;
    parts.push(storey);
    storey.solid.box(0, y, 0, W, H + .14, D, dark, s ? '' : 'd');
    for (const side of sidesOf(W / 2, D / 2)) {
      const F = wall(add(add(mul(side.n, side.reach), mul(side.u, -side.half)), [0, y, 0]), side.u, side.n);
      const n = Math.round(2 * side.half / BAY);
      for (let i = 0; i < n; i++) {
        const middle = o.porch && s === 0 && side.key === 'front' && i === (n - 1) / 2;
        const id = `storey ${s + 1} ${side.key} ${i}`;
        (middle ? entranceBay : s ? upperBay : groundBay)(storey, F, i * BAY, BAY, H, {...ctx, pane: stream(id + ' glass'), lamp: stream(id + ' lamp')});
      }
      posts(storey, F, BAY, n, H, c);
    }
    if (!last) {
      const eave = part('eave ' + (s + 1), s + .5), {run, rise} = skirts[s], thickness = .2, kind = s ? o.roof : o.skirt;
      parts.push(eave);
      y += H + thickness;
      skirtRoof(eave, {name: 'eave ' + (s + 1), opening: s === 0 ? plan?.opening : undefined, w: W, d: D, top: y, run, rise, kick: o.lift * .45, thickness, sag: o.sag * .7, roof: skin({thatch: 'shingle'}[kind] ?? kind, 'eave ' + (s + 1), {lip: thickness})}, ctx);
    } else y += H;
  }
  const roof = part('main roof', o.storeys);
  parts.push(roof);
  const low = o.storeys === 1;
  const main = mainRoof(roof, {w: W, d: D, wallTop: y, overhang: 1.5, rise: 3.1, kick: o.lift, sag: o.sag, opening: low ? plan?.opening : undefined, roof: main_}, ctx);
  if (plan) {
    // On a low building the porch ridge runs back until the main roof covers it.
    let back = 0;
    if (low) while (back + main.overhang < main.span && main.height(back + main.overhang) < plan.roofY(0) + .42) back += .05;
    porch(parts, {z0: D / 2, back}, plan, ctx);
  }
  const visible = bounds(parts, ['solid', 'paint', 'glass']), [w, h, d] = visible.max.map((v, i) => v - visible.min[i]);
  return {
    parts, options: o,
    size: {width: w, depth: d, height: h},   // everything you can see
    bounds: {visible, solid: bounds(parts, ['solid'])}, // {min, max}. A porch makes the depth lopsided
    walls: {width: W, depth: D},             // the plan inside the posts, centred on the origin
  };
}

// A run of inn windows for a wall that already exists. Nothing in it is solid:
// it dresses a face, and whatever the wall did before, it still does.
// The run stands on y = 0, centred on x = 0, and faces +z from z = 0. Bands go
// from the ground up: sliding screens first, then the stepped lattice with its
// vents. `length` may be longer than the bays; end posts take up the rest.
export function buildScreens(options = {}) {
  const o = {bays: 10, bands: [2.9, 2.9], length: 0, relief: .05, palette: 'inn', lit: false, seed: 7, band: false, ...options};
  const c = typeof o.palette === 'string' ? PALETTES[o.palette] : o.palette, run = o.bays * BAY, length = o.length || run;
  if (!c) throw Error('Unknown palette: ' + o.palette);
  if (!Number.isInteger(o.bays) || o.bays < 1) throw new RangeError('bays must be a whole number from 1, not ' + o.bays);
  if (!(length >= run - 1e-9)) throw new RangeError(`${o.bays} bays need ${run.toFixed(2)} m, and length is ${o.length}`);
  if (!o.bands.length || !o.bands.every(h => h >= 2.6 && h <= 4)) throw new RangeError('each band must be 2.6 to 4 m tall');
  if (!(o.relief > 0 && o.relief <= .2)) throw new RangeError('relief must be a depth up to 0.2 m');
  const stream = streams(o.seed), ctx = {c, stream, lit: o.lit}, out = part('screens', 0);
  let y = 0;
  o.bands.forEach((H, s) => {
    const F = wall([-run / 2, y, 0], [1, 0, 0], [0, 0, 1], o.relief);
    for (let i = 0; i < o.bays; i++) {
      const id = `screen ${s + 1} ${i}`;
      (s ? upperBay : groundBay)(out, F, i * BAY, BAY, H, {...ctx, pane: stream(id + ' glass'), lamp: stream(id + ' lamp')});
      // A painted band between the posts, level with their faces.
      if (o.band) F.flat(out.paint, i * BAY + (i ? .11 : .22), H - .16, BAY - (i ? .11 : .22) - (i === o.bays - 1 ? .22 : .11), .085, .14, hex(c.porchLight));
    }
    posts(out, F, BAY, o.bays, H, c);
    const spare = (length - run) / 2;
    if (spare > 1e-6) for (const u of [-spare, run]) F.flat(out.paint, u, 0, spare, H, .14, hex(c.wood));
    y += H;
  });
  return {parts: [out], options: o, size: {width: length, height: y, depth: o.relief}};
}
