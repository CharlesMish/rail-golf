// Projected traces of the same recorded shots heard on the scene stems.
// Only these three bundled prints can supply trajectories. No file import
// can supply geometry or change a recorded strike.
import {YARDS, TRAINS, catalog, totalTime} from './sextet-arrangement.js';
import {sextetCues} from './scene-cues.js';

export async function loadPrints(signal) {
  const assets = await Promise.all(
    Object.keys(YARDS).map(async (world) => {
      const path = '/sextets/' + world,
        image = new Image();
      image.src = path + '.webp';
      const [response] = await Promise.all([fetch(path + '.json', {signal}), image.decode()]);
      if (!response.ok) throw Error('Could not load the sextet film.');
      const {basis, lines} = await response.json();
      return [world, {basis, lines, image, cues: sextetCues(world)}];
    }),
  );
  return Object.fromEntries(assets);
}

export function createPrint(c, art, arrangement) {
  const W = 1280,
    H = 1600;
  const g = c.getContext('2d', {alpha: false});
  if (!g) throw Error('This film needs a 2D canvas.');
  g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
  const {parts} = arrangement,
    end = totalTime(parts);
  const score = parts.map((p) => ({...art[p.world], ...p, offset: p.start, muted: p.muted || !p.level}));
  const nodes = score.map((w) =>
    w.muted ? [] : w.lines.flatMap((l) => l.notes.map((a) => ({...a, t: w.offset + l.delay + a.time}))),
  );
  const total = nodes.flat().length,
    active = score.filter((w) => !w.muted).length;
  const ink = '#0c2126',
    ivory = '#f9eed5',
    silver = '#abc2bb';

  const colors = ['#ffca77', '#78dfc5', '#ff996d'];
  const hue = ['#ffd273', '#6df6df', '#ffa89b', '#c9acff', '#c6ed88', '#8fceff'];
  const names = parts.map((p) => YARDS[p.world]);
  const titles = parts.map((p) => catalog[p.world].name);
  const tags = parts.map((p) => {
    if (p.muted || !p.level) return 'MUTED';
    if (p.world === 'exchange')
      return (
        p.trainLevel && p.train !== 'off' ? TRAINS[p.train] : p.clock && p.scene ? 'Station clock' : 'Instruments'
      ).toUpperCase();
    if (!p.scene) return 'INSTRUMENTS';
    return p.world === 'timber' ? 'ROSEWOOD   /   MILL' : 'KOTO   /   CHIMES';
  });
  const images = parts.map((p) => art[p.world].image);
  let base;
  const clamp = (t) => Math.min(1, Math.max(0, t));
  function text(s, x, y, font, color = ivory, align = 'left', space = 0) {
    g.fillStyle = color;
    g.textAlign = align;
    g.font = font;
    g.letterSpacing = space + 'px';
    g.fillText(s, x, y);
    g.letterSpacing = '0px';
  }
  function circle(x, y, r, f, l, w = 1) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    if (f) {
      g.fillStyle = f;
      g.fill();
    }
    if (l) {
      g.lineWidth = w;
      g.strokeStyle = l;
      g.stroke();
    }
  }
  function line(x, y, a, b, col, w = 1) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(a, b);
    g.stroke();
  }
  function halo(x, y, r, col) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col + 'ac');
    gr.addColorStop(0.22, col + '5e');
    gr.addColorStop(1, col + '00');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const Y = (i) => 195 + i * 397;
  const centres = parts.map((p) => (p.world === 'timber' ? 792 : 785)),
    zoom = parts.map((p) => (p.world === 'timber' ? 0.88 : p.world === 'autumn' ? 1.019 : 0.995));
  function worldAt(i) {
    g.translate(centres[i] - 500 * zoom[i], Y(i) + 197 - 210 * zoom[i]);
    g.scale(zoom[i], zoom[i]);
  }
  function background() {
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#132e33');
    grad.addColorStop(1, '#0a1a20');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    let seed = 2466,
      rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1900; i++) {
      g.fillStyle = rand() < 0.5 ? '#f9eed509' : '#00000016';
      g.fillRect(rand() * W, rand() * H, 1.4, 1.4);
    }
    text('RAIL GOLF    /    COUNTERLINE', 57, 62, 'bold 20px Arial,sans-serif', colors[1], 'left', 3);
    const name = arrangement.title.trim() || 'Three sextets';
    g.fillStyle = ivory;
    g.font = '82px Georgia,serif';
    g.textAlign = 'left';
    if (g.measureText(name).width > 870) {
      const at = name.indexOf(' ', Math.floor(name.length * 0.4)),
        split = at < 0 || at > name.length * 0.7 ? Math.ceil(name.length / 2) : at;
      g.font = '48px Georgia,serif';
      g.fillText(name.slice(0, split), 54, 119, 675);
      g.fillText(name.slice(split).trim(), 54, 169, 675);
    } else g.fillText(name, 52, 153, 670);
    text('Three sextets', 1222, 110, 'italic 38px Georgia,serif', ivory, 'right');
    text(active * 6 + ' SHOTS', 1221, 152, 'bold 18px Arial,sans-serif', silver, 'right', 3);
    for (let k = 0; k < 3; k++) {
      g.strokeStyle = colors[k];
      g.lineWidth = 2.8;
      g.beginPath();
      g.moveTo(767, 126 + k * 13);
      g.bezierCurveTo(825, 126 + k * 13, 814 + k * 8, 45 + k * 23, 912, 77 + k * 22);
      g.stroke();
      circle(912, 77 + k * 22, 5.2, colors[k]);
    }
    for (let i = 0; i < 3; i++) {
      const y = Y(i),
        col = colors[i];
      g.save();
      g.beginPath();
      g.rect(0, y + 2, W, 393);
      g.clip();
      worldAt(i);
      if (score[i].muted) g.globalAlpha = 0.3;
      g.drawImage(images[i], 0, 0, 1000, 420);
      g.restore();
      line(56, y, 1224, y, '#9ebdb650', 1.4);
      line(56, y, 132, y, col, 3.5);
      text('0' + (i + 1), 56, y + 86, '22px monospace', col);
      text(tags[i], 104, y + 85, 'bold 16px Arial,sans-serif', col, 'left', 2);
      text(
        names[i],
        54,
        y + 149,
        parts[i].world === 'timber' ? '38px Georgia,serif' : '43px Georgia,serif',
        ivory,
        'left',
        -1.1,
      );
      text(titles[i], 55, y + 195, 'italic 29px Arial,sans-serif', silver);
      if (score[i].muted) continue;
      const list = score[i].lines;
      for (let j = 0; j < 6; j++) {
        const row = y + 238 + 20 * j;
        line(81, row, 330, row, '#a4c2bd36', 1.2);
        circle(61, row, 4, hue[j] + '83');
        const l = list[j];
        for (const n of l.notes) {
          const x = 82 + ((n.time + l.delay) / 16) * 248;
          line(x, row - 4, x, row + 4, hue[j] + '64', 3.1);
        }
      }
    }
    const foot = Y(3);
    line(56, foot, 1224, foot, '#a0bdb852', 1.4);
    for (let i = 0; i <= end; i++) {
      const x = 56 + (i * 1168) / end;
      line(x, foot + 106, x, foot + 106 + (i % 4 === 0 ? 11 : 5), '#bcd4cc96', 1.5);
    }
    for (let k = 0; k < 3; k++) {
      const y = foot + 38 + k * 24;
      line(56, y, 1224, y, '#a2bcb539', 1.2);
      for (const n of nodes[k]) {
        const x = 56 + (n.t * 1168) / end;
        circle(x, y + (65 - n.midi) * 0.52, 3.6, colors[k] + '79');
      }
    }
    text('0:00', 55, 1555, '21px monospace', silver);
    text(end.toFixed(1) + ' s', 1224, 1555, '21px monospace', silver, 'right');
    const buf = document.createElement('canvas');
    buf.width = c.width;
    buf.height = c.height;
    buf.getContext('2d').drawImage(c, 0, 0);
    base = buf;
  }
  function strokePath(l, local, j) {
    const p = l.path,
      last = p.at(-1)[0];
    if (local < 0) return;
    const done = local - last,
      duration = 2.3;
    if (done > duration + 1.6) return;
    let n = 0;
    while (n + 1 < p.length && p[n + 1][0] <= local) n++;
    const a = p[n],
      b = p[n + 1] || a,
      u = b === a ? 0 : clamp((local - a[0]) / (b[0] - a[0]));
    let x = a[1] + (b[1] - a[1]) * u,
      y = a[2] + (b[2] - a[2]) * u;
    const col = hue[j];
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    let start = n;
    while (start > 0 && p[start][0] > local - duration) start--;
    for (let i = start; i < n;) {
      const h = p[i][3],
        ix = i;
      g.beginPath();
      g.moveTo(p[i][1], p[i][2]);
      do {
        i++;
        g.lineTo(p[i][1], p[i][2]);
      } while (i < n && i < ix + 10 && p[i][3] === h);
      if (i === n) g.lineTo(x, y);
      g.setLineDash(h ? [2.2, 6.2] : []);
      const v = clamp(1 - (local - p[i][0]) / duration);
      g.globalAlpha = (h ? 0.51 : 1) * Math.pow(v, 0.64);
      g.strokeStyle = '#0a1b22a0';
      g.lineWidth = 5.5;
      g.stroke();
      g.strokeStyle = col;
      g.lineWidth = 3.2;
      g.stroke();
    }
    g.setLineDash([]);
    g.globalAlpha = clamp(1 - done / 0.38);
    if (g.globalAlpha > 0.01) {
      if (!a[3]) halo(x, y, 22, col);
      circle(x, y, 8.7, '#0a1e24', col, 2.3);
      circle(x, y, 5.2, a[3] ? '#244353' : ivory);
    }
    g.restore();
  }
  function details(w, local) {
    const [o, r, u, v] = w.basis;
    const at = (x, y, z) => [0, 1].map((k) => o[k] + x * (r[k] - o[k]) + y * (u[k] - o[k]) + z * (v[k] - o[k]));
    const poly = (pts, f) => {
      g.beginPath();
      for (const [x, y, z] of pts) {
        g.lineTo(...at(x, y, z));
      }
      g.closePath();
      g.fillStyle = f;
      g.fill();
    };
    function bell(point, age, dur, col) {
      const [x, y] = at(...point);
      if (age < 0 || age >= dur) return;
      const p = age / dur;
      g.save();
      g.globalAlpha = (1 - p) ** 1.45;
      halo(x, y, 58 + 60 * p, col);
      for (const k of [0, 0.15, 0.3]) {
        const ph = p - k;
        if (ph < 0) continue;
        circle(x, y, 6 + 115 * Math.sqrt(ph), null, col, 2.5);
        circle(x, y, 3.6, ivory);
      }
      g.restore();
    }
    if (w.world === 'exchange') {
      const loc = [25, 10, 46.985],
        a = at(...loc);
      g.save();
      g.transform(r[0] - o[0], r[1] - o[1], o[0] - u[0], o[1] - u[1], ...a);
      circle(0, 0, 2.32, '#163039', '#f8ac57', 0.35);
      circle(0, 0, 1.87, '#fff1ca');
      line(0, 0, 0, -1.48, ink, 0.24);
      line(0, 0, 1.16, 0.42, ink, 0.25);
      circle(0, 0, 0.29, ink);
      g.restore();
      if (w.clock && w.scene) bell(loc, local - 6.9816667, 2.57, colors[0]);
      if (w.train === 'off' || !w.trainLevel) return;
      for (let j = 3; j >= 0; j--) {
        const x = (w.train === 'local' ? -1 : 1) * (-23 + 8.3 * (local - 0.6) - j * 7.2);
        if (x < -27 || x > 27) continue;
        g.save();
        g.globalAlpha = clamp((27 - Math.abs(x)) * 0.21);
        const L = x - 3,
          R = x + 3,
          Y = 11.75,
          Z = 33.4,
          H = Y + (j === 0 ? 3.9 : 3.3),
          B = Z + 3.2;
        poly(
          [
            [L, Y, Z],
            [L, H, Z],
            [R, H, Z],
            [R, Y, Z],
          ],
          ['#d66237', '#236963', '#cf8844', '#326562'][j],
        );
        poly(
          [
            [R, Y, Z],
            [R, H, Z],
            [R, H, B],
            [R, Y, B],
          ],
          '#4b3834',
        );
        poly(
          [
            [L, H, Z],
            [L, H, B],
            [R, H, B],
            [R, H, Z],
          ],
          j === 0 ? '#ffca77' : '#719895',
        );
        poly(
          [
            [L, Y + 0.5, Z],
            [L, Y + 0.85, Z],
            [R, Y + 0.85, Z],
            [R, Y + 0.5, Z],
          ],
          '#ffd688',
        );
        for (let k = 0; k < 3; k++) {
          const xx = L + 0.55 + k * 1.78;
          poly(
            [
              [xx, H - 0.55, Z],
              [xx + 1.25, H - 0.55, Z],
              [xx + 1.25, H - 1.68, Z],
              [xx, H - 1.68, Z],
            ],
            j === 0 ? '#ffebac' : '#143335',
          );
        }
        if (j === 0) {
          const head = at(w.train === 'local' ? L : R, Y + 1.5, 35);
          halo(...head, 25, '#ffd173');
          circle(...head, 3, ivory);
        }
        g.restore();
      }
    }
    if (w.world === 'autumn' && w.scene) {
      for (const [id, p] of Object.entries({
        gate: [1.5, 8.5, 20.6],
        inn: [19.8, 6.8, 63.6],
        tower: [-11.25, 9, 53],
      })) {
        for (const cue of w.cues.filter((z) => z.layer === id)) {
          const age = local - cue.time;
          bell(p, age, id === 'tower' ? 5 : 2.6, id === 'inn' ? '#ffe2a3' : '#ffb664');
        }
      }
      // Individual maple leaves drift from the trees during the four recorded gusts.
      const trees = [
        [-15, 8, 14],
        [13.8, 7, 14],
        [14.5, 5.2, 36],
        [-25, 8, 76],
      ];
      for (const cue of w.cues.filter((z) => z.layer === 'leaf')) {
        for (let j = 0; j < 19; j++) {
          const [tx, ty, tz] = trees[(j + Math.floor(cue.time)) % 4];
          const t = (local - cue.time - 0.097 * j) / 4.7;
          if (t <= 0 || t >= 1) continue;
          const a = 5.22 * j + cue.time;
          const [x, y] = at(
            tx + (31 + 14 * Math.sin(a)) * t + Math.sin(13 * t + a) * 1.9,
            ty * (1 - t) + Math.sin(6 * t + a) * 1.2 + 1,
            tz + 4 * Math.cos(a) + t * 10,
          );
          g.save();
          g.translate(x, y);
          g.rotate(a + t * 6);
          g.scale(1, 0.72 + 0.27 * Math.sin(a + t * 12));
          g.globalAlpha = Math.min(1, t * 8, (1 - t) * 5) * 0.95;
          g.beginPath();
          g.moveTo(-4.9, 0);
          g.quadraticCurveTo(-1, -4.9, 4.9, 0);
          g.quadraticCurveTo(0, 4, -4.9, 0);
          g.fillStyle = ['#fea656', '#e0532c', '#ffd882'][j % 3];
          g.fill();
          g.restore();
        }
      }
    }
  }

  function draw(t) {
    g.drawImage(base, 0, 0, W, H);
    let count = 0;
    for (let i = 0; i < 3; i++) {
      const col = colors[i],
        w = score[i],
        local = t - w.offset,
        y = Y(i);
      if (w.muted) continue;
      g.save();
      g.beginPath();
      g.rect(0, y + 2, W, 393);
      g.clip();
      worldAt(i);
      details(w, local);
      w.lines.forEach((l, j) => strokePath(l, local - l.delay, j));
      for (const l of w.lines)
        for (const n of l.notes) {
          const v = (local - l.delay - n.time) / 0.62;
          if (v >= 0 && v <= 1) {
            const [, , h] = n.pos,
              [x, yy] = n.pos;
            g.save();
            g.globalAlpha = (1 - v) ** 1.42 * (h ? 0.85 : 1);
            halo(x, yy, 62, col);
            circle(x, yy, 9 + 41 * Math.sqrt(v), null, ivory, 3 - v * 1.5);
            circle(x, yy, 4 + 22 * v, null, col, 2.8);
            g.restore();
          }
        }
      g.restore();
      for (let j = 0; j < 6; j++) {
        const l = w.lines[j],
          s = local - l.delay,
          row = y + 238 + 20 * j;
        if (s >= 0) {
          if (s <= l.path.at(-1)[0]) {
            circle(61, row, 6.2, hue[j]);
            circle(61, row, 9, null, hue[j] + '7d', 1.5);
          }
          for (const n of l.notes) {
            if (s < n.time) continue;
            const x = 82 + ((n.time + l.delay) / 16) * 248;
            line(x, row - 4, x, row + 4, hue[j], 3.2);
            const a = 1 - (s - n.time) / 0.47;
            if (a > 0) {
              halo(x, row, 17 * a, hue[j]);
              circle(x, row, 6 * a, ivory);
            }
          }
        }
      }
      if (local > 0 && local < 16) {
        const x = 82 + (local / 16) * 248;
        line(x, y + 225, x, y + 350, ivory + 'a2', 1.7);
      }
      for (const n of nodes[i]) {
        const a = t - n.t;
        if (a < 0) continue;
        count++;
        const x = 56 + (n.t * 1168) / end,
          yy = Y(3) + 38 + i * 24 + (65 - n.midi) * 0.52;
        circle(x, yy, 3.8, col);
        if (a < 0.5) {
          halo(x, yy, 22 * (1 - a * 2), col);
          circle(x, yy, 7 * (1 - 2 * a), ivory);
        }
      }
    }
    const pos = 56 + (t / end) * 1168;
    line(pos, Y(3) + 18, pos, Y(3) + 110, ivory, 2);
    circle(pos, Y(3) + 110, 3.5, ivory);
    text(
      String(count).padStart(2, '0') + '   /   ' + total + '    NOTES',
      640,
      1555,
      '21px monospace',
      ivory,
      'center',
      1.4,
    );
  }

  background();
  return {canvas: c, draw};
}
