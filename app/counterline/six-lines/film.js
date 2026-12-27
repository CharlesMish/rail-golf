import {journeyPanel, projectJourney} from '../../../lib/journey-film.js';
import {paintJourneyPlate} from '../../../lib/journey-plate.js';
import {audible, parseCuts, colors, voices, trains} from '../../../lib/six-lines.js';

const ink = '#0a2026',
  paper = '#fff1d6',
  muted = '#a3bfb7',
  gold = '#ffcc71';
const letter = (i) => 'ABCDEF'[i];
const human = (s) => s.replaceAll('-', ' ').replace(/^./, (x) => x.toUpperCase());
const clock = (t) => (t < 10 ? '0' : '') + t.toFixed(2);
const mapWidth = 824,
  mapHeight = 766;
function buildMap(lines) {
  const panel = journeyPanel(lines[0].source.take);
  const view = projectJourney(
    {...panel, path: {points: lines.flatMap((l) => l.source.take.path)}},
    mapWidth,
    mapHeight,
  );
  const image = document.createElement('canvas');
  image.width = mapWidth;
  image.height = mapHeight;
  const g = image.getContext('2d'),
    rgba = g.createImageData(mapWidth, mapHeight);
  const hidden = paintJourneyPlate(panel, view, rgba.data);
  g.putImageData(rgba, 0, 0);
  const paths = lines.map((l) =>
    l.source.take.path.map((p) => {
      const q = view.screen(p);
      return {...q, behind: hidden(q)};
    }),
  );
  return {image, paths, view};
}
export function film(canvas, session, duration, camera, replies) {
  const {lines, title, train, arrival, rail} = session;
  const cuts = parseCuts(session.cuts, lines.length);
  const {image, paths, view} = buildMap(lines);
  const g = canvas.getContext('2d', {alpha: false});
  if (!g) throw Error('This browser needs Canvas support to show a film.');
  const block = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  function dot(x, y, r, c, weight = 0) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    if (weight) {
      g.lineWidth = weight;
      g.strokeStyle = c;
      g.stroke();
    } else {
      g.fillStyle = c;
      g.fill();
    }
  }
  function text(s, x, y, size, color = paper, face = 'mono', align = 'left', max = 1500) {
    g.fillStyle = color;
    g.textAlign = align;
    g.font =
      face === 'title'
        ? size + 'px Georgia,serif'
        : face === 'sans'
          ? '600 ' + size + 'px system-ui,sans-serif'
          : 'bold ' + size + 'px ui-monospace,monospace';
    g.fillText(s, x, y, max);
  }
  function path(points, first, end, col, width, alpha, hidden = false) {
    g.beginPath();
    let joined = false;
    for (let j = first; j <= end; j++) {
      const q = points[j];
      if (!q || q.z > 1 || q.z < 0 || !!q.behind !== hidden) {
        joined = false;
        continue;
      }
      if (joined) g.lineTo(q.x, q.y);
      else g.moveTo(q.x, q.y);
      joined = true;
    }
    if (hidden) g.setLineDash([5, 6]);
    g.lineWidth = width;
    g.strokeStyle = col;
    g.globalAlpha = alpha;
    g.stroke();
    g.globalAlpha = 1;
    g.setLineDash([]);
  }
  const notes = lines
    .flatMap((l, i) =>
      audible(l) ? l.source.take.strikes.map((s) => ({...s, i, at: l.start + s.time})) : [],
    )
    .sort((a, b) => a.at - b.at);
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const cadences = [6.75, 13.5, 20.25, 27];
  const links = cadences.map((t) => notes.filter((n) => Math.abs(n.at - t) < 0.00005));
  // The original director cues only apply while all six shots still meet on time.
  const marked =
    lines.length === 6 &&
    lines.every(audible) &&
    links[0].length === 3 &&
    links.slice(1).every((a) => a.length === 1);
  const trio = marked && lines.length === 6 && [0, 1, 2].every((i) => links[0].some((n) => n.i === i));
  function active(i, t) {
    const l = lines[i];
    return audible(l) && t >= l.start && t <= l.start + l.source.take.elapsed;
  }
  function follow(t, pin) {
    if (pin >= 0 && lines[pin]) return pin;
    const cue = cuts.findLast((c) => c.at <= t);
    if (cue && audible(lines[cue.index]) && (active(cue.index, t) || t < lines[cue.index].start))
      return cue.index;
    const live = lines.findIndex((l, i) => active(i, t));
    if (live < 0) return (notes.find((n) => n.at >= t) ?? notes.at(-1))?.i ?? -1;
    // Pick a sustained passage rather than switching on each attack.
    const now = Math.floor(t / 4) * 4;
    return notes.find((n) => n.at >= now && active(n.i, t))?.i ?? lines.findIndex((l, i) => active(i, t));
  }
  function plate(t, x, y, w, h, focus) {
    g.save();
    g.translate(x, y);
    g.scale(w / mapWidth, h / mapHeight);
    g.drawImage(image, 0, 0);
    const u = t - arrival;
    if (train !== 'off' && rail && u >= 0 && u < 11) {
      const side = train === 'local' ? -1 : 1;
      for (let j = 0; j < 3; j++) {
        const X = side * (-23 + 8.3 * (u - 0.6) - j * 7.2);
        if (Math.abs(X) > 27) continue;
        const pos = (dx, dy, dz) => view.screen({x: X + dx, y: 11.6 + dy, z: 35 + dz});
        const corners = [
          [3, 0, -1.5],
          [-3, 0, -1.5],
          [-3, 3, -1.5],
          [3, 3, -1.5],
          [3, 3, 1.5],
          [3, 0, 1.5],
          [-3, 3, 1.5],
        ].map((p) => pos(...p));
        for (const [ix, c] of [
          [[0, 1, 2, 3], j ? '#b76642' : '#286061'],
          [[0, 3, 4, 5], '#703a2d'],
          [[2, 3, 4, 6], j ? '#ffb475' : '#81ddcc'],
        ]) {
          g.beginPath();
          ix.forEach((k) => g.lineTo(corners[k].x, corners[k].y));
          g.closePath();
          g.fillStyle = c;
          g.fill();
        }
      }
    }
    for (const [i, l] of lines.entries()) {
      if (!audible(l)) continue;
      const p = paths[i],
        local = t - l.start,
        k = Math.min(p.length - 1, Math.max(0, Math.round(local * 120)));
      const a = active(i, t),
        col = colors[i];
      for (const hidden of [true, false]) {
        path(p, 0, k, col, 3.1, a ? 0.56 : 0.28, hidden);
        if (a) path(p, Math.max(0, k - 103), k, col, 4.6, 1, hidden);
      }
      if (a) {
        dot(p[k].x, p[k].y, 11, ink);
        dot(p[k].x, p[k].y, 8, col);
        if (i === focus) dot(p[k].x, p[k].y, 17, paper, 2.6);
      }
    }
    for (const n of notes) {
      const age = t - n.at;
      if (age < 0 || age > 0.55) continue;
      const p = view.screen(n.point);
      g.globalAlpha = 1 - age / 0.55;
      dot(p.x, p.y, 7 + age * 72, colors[n.i], 4);
      dot(p.x, p.y, 6, paper);
      g.globalAlpha = 1;
    }
    g.restore();
  }
  function draw(t, pin = -1) {
    const i = follow(t, pin),
      line = lines[i],
      take = line?.source.take;
    const last = notes.findLast((n) => n.at <= t);
    const next = notes.find((n) => n.at > t);
    const now = last ?? next;
    const tint = now ? colors[now.i] : gold;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    block(0, 0, 1440, 900, ink);
    block(32, 25, 3, 52, gold);
    text(title || 'Six Lines', 50, 64, 48, paper, 'title', 'left', 775);
    text('RAIL GOLF   /   EXCHANGE YARD', 1406, 39, 19, gold, 'mono', 'right');
    text(
      'COUNTERLINE     •     ' +
        lines.filter(audible).length +
        (lines.filter(audible).length === 1 ? ' VOICE' : ' VOICES') +
        '     /     ' +
        notes.length +
        (notes.length === 1 ? ' NOTE' : ' NOTES'),
      1406,
      69,
      17,
      muted,
      'mono',
      'right',
    );
    block(32, 98, 960, 500, '#102e34');
    const following = camera && line && pin !== -2;
    const split = following && pin === -1 && trio && t >= 5.55 && t < 7.11;
    if (split) {
      for (const [column, j] of [1, 0, 2].entries()) {
        const row = lines[j],
          local = t - row.start,
          tag = links[0].find((n) => n.i === j);
        const {canvas: cam, trail} = camera.frame(row.source.take, local);
        const x = 32 + column * 322;
        const last = trail.at(-1),
          cx = Math.round(Math.min(644, Math.max(0, last.x - 158)));
        g.save();
        g.translate(x, 98);
        g.beginPath();
        g.rect(0, 0, 316, 500);
        g.clip();
        g.drawImage(cam, cx, 0, 316, 500, 0, 0, 316, 500);
        const trace = trail.map((p) => ({...p, x: p.x - cx}));
        path(trace, 0, 21, colors[j], 3.3, 0.8);
        if (t >= 6.75) {
          g.globalAlpha = 1 - (t - 6.75) * 1.95;
          dot(last.x - cx, last.y, 30 + (t - 6.75) * 116, colors[j], 4);
          g.globalAlpha = 1;
        }
        block(0, 0, 316, 4, colors[j]);
        block(12, 17, 52, 32, ink);
        text(letter(j), 38, 40, 21, colors[j], 'mono', 'center');
        const a = clamp01((t - 6.53) / 0.22);
        g.globalAlpha = a;
        block(0, 438, 316, 62, '#0a2026e8');
        text(human(tag.piece), 16, 477, 18, paper, 'sans', 'left', 224);
        text(tag.note, 299, 479, 26, colors[j], 'mono', 'right');
        g.restore();
      }
    } else if (following) {
      const closing =
        marked &&
        pin === -1 &&
        t >= 28.87 &&
        lines.every((l) => !audible(l) || l.start + l.source.take.elapsed <= t);
      const {canvas: source, trail} = camera.frame(
        take,
        t - line.start,
        closing ? Math.max(0.00001, (t - 28.87) / 3.6) : 0,
      );
      g.save();
      g.translate(32, 98);
      g.beginPath();
      g.rect(0, 0, 960, 500);
      g.clip();
      g.drawImage(source, 0, 0, 960, 500);
      if (active(i, t)) {
        const head = trail.at(-1);
        for (let j = 1; j < trail.length; j++) {
          if (Math.hypot(head.x - trail[j].x, head.y - trail[j].y) < 18) continue;
          path(trail, j - 1, j, colors[i], 1 + (4 * j) / 24, (0.8 * j) / 24);
        }
        const hit = take.strikes.findLast((n) => n.time <= t - line.start);
        const age = hit ? t - line.start - hit.time : 1;
        if (age < 0.34) {
          g.globalAlpha = 1 - age / 0.34;
          dot(head.x, head.y, 29 + age * 135, colors[i], 3);
          g.globalAlpha = 1;
        }
      }
      g.restore();
      block(49, 115, 181, 35, '#0a2026e6');
      dot(68, 132, 6, closing ? gold : colors[i]);
      text(closing ? 'CODA  /  6¾' : 'FOLLOW  /  ' + letter(i), 85, 139, 17, paper, 'mono', 'left', 134);
    } else {
      plate(t, 242, 99, 536, 498, i);
      text('EXCHANGE YARD', 56, 137, 18, muted);
      text(t < 0.5 ? 'DEPARTURES' : 'ALL LINES', 56, 167, 20, gold);
    }
    block(1008, 98, 400, 500, '#113138');
    text(following ? 'LINE MAP' : 'HIT LOG', 1029, 131, 17, muted);
    text(
      (t >= arrival && t < arrival + 16.2 && rail && train !== 'off' ? trains[train] : '').toUpperCase(),
      1387,
      131,
      16,
      gold,
      'mono',
      'right',
    );
    if (following) plate(t, 1011, 135, 394, 366, i);
    else {
      const nextIndex = notes.findIndex((n) => n.at > t);
      const first = Math.max(0, (nextIndex < 0 ? notes.length : nextIndex) - 5);
      notes.slice(first, first + 9).forEach((n, j) => {
        const y = 175 + j * 39;
        if (n === last) block(1021, y - 23, 374, 34, '#24505a');
        text(clock(n.at), 1029, y, 17, muted);
        text(letter(n.i), 1103, y, 18, colors[n.i]);
        text(human(n.piece), 1136, y, 17, n === last ? paper : muted, 'sans', 'left', 191);
        text(n.note, 1386, y, 19, colors[n.i], 'mono', 'right');
      });
    }
    block(1028, 510, 360, 1, '#416266');
    if (trio && t >= 6.75 && t < 7.16) {
      text('THREE LINES    /    06.75 s', 1029, 540, 16, gold);
      text(links[0].map((n) => n.note).join('    +    '), 1029, 579, 25, paper, 'mono', 'left', 349);
    } else if (now) {
      text(
        (last ? 'LAST HIT' : 'FIRST HIT') + '   /   ' + letter(now.i) + '      ' + clock(now.at) + ' s',
        1029,
        540,
        16,
        tint,
      );
      text(human(now.piece), 1029, 576, 25, paper, 'sans', 'left', 272);
      text(now.note, 1387, 575, 32, tint, 'mono', 'right');
    }
    const left = 285,
      right = 1404,
      x = (s) => left + ((right - left) * s) / duration;
    text(clock(t) + ' / ' + clock(duration) + ' s', 33, 641, 19, paper);
    if (marked) {
      text('0 s', left, 641, 15, muted);
      for (const at of cadences) {
        const arrived = at <= t;
        block(x(at), 650, 1.3, 218, arrived ? '#917b4b' : '#3a5a58');
        text(at.toFixed(2) + ' s', x(at), 641, 17, arrived ? gold : muted, 'mono', 'center');
        dot(x(at), 650, 3.6, arrived ? gold : muted);
        if (arrived && t - at < 0.6) {
          g.globalAlpha = 0.28 * (1 - (t - at) / 0.6);
          block(x(at) - 6, 650, 12, 218, gold);
          g.globalAlpha = 1;
        }
      }
    } else
      for (let j = 0; j < duration; j += duration <= 45 ? 5 : 15) {
        block(x(j), 650, 1, 216, '#29464a');
        text(j + ' s', x(j), 641, 15, muted);
      }
    lines.forEach((l, j) => {
      const y = 671 + j * (replies.length ? 30 : 35),
        lit = active(j, t),
        col = colors[j];
      if (!audible(l)) g.globalAlpha = 0.32;
      if (split ? j <= 2 : i === j) block(32, y - 16, 235, 32, '#204248');
      dot(47, y, 10, col, lit ? 0 : 1.8);
      text(letter(j), 47, y + 5, 14, lit ? ink : col, 'mono', 'center');
      text(voices[l.voice], 71, y + 6, 18, lit ? paper : muted, 'sans', 'left', 187);
      const end = l.start + l.source.take.elapsed;
      block(x(l.start), y - 1, x(end) - x(l.start), 2, '#426268');
      if (t > l.start) block(x(l.start), y - 1, x(Math.min(end, t)) - x(l.start), 2, col);
      for (const s of l.source.take.strikes) {
        const at = l.start + s.time,
          a = t - at,
          cx = x(at),
          cy = y + (60 - s.midi) * 0.43;
        if (a >= 0 && a < 0.45) {
          g.globalAlpha = 1 - a / 0.45;
          dot(cx, cy, 7 + 18 * a, col, 2);
          g.globalAlpha = 1;
        }
        dot(cx, cy, 5.1, ink);
        dot(cx, cy, 4.3, col, a < 0 ? 1.8 : 0);
      }
      g.globalAlpha = 1;
    });
    if (replies.length) {
      const y = 671 + lines.length * 30;
      const tone = '#ffac6d';
      const played = replies.filter((c) => c.time <= t);
      const lit = t - (played.at(-1)?.time ?? -1) < 0.18;
      if (lit) block(32, y - 14, 235, 28, '#3c362d');
      dot(47, y, 10, tone, lit ? 0 : 1.8);
      text('M', 47, y + 5, 14, lit ? ink : tone, 'mono', 'center');
      text('Machinery', 71, y + 6, 18, lit ? paper : muted, 'sans');
      text(String(played.length), 254, y + 5, 15, tone, 'mono', 'right');
      const end = x(replies.at(-1).time);
      block(left, y - 1, end - left, 2, '#594f46');
      block(left, y - 1, Math.min(x(t), end) - left, 2, tone);
      for (const c of replies) {
        const cx = x(c.time),
          age = t - c.time;
        if (age >= 0 && age < 0.18) {
          g.globalAlpha = 1 - age / 0.18;
          dot(cx, y, 6 + 70 * age, tone, 2);
          g.globalAlpha = 1;
        }
        g.save();
        g.translate(cx, y);
        g.rotate(Math.PI / 4);
        block(-4, -4, 8, 8, tone);
        if (age < 0) block(-2, -2, 4, 4, ink);
        g.restore();
      }
    }
    block(x(t) - 1, 650, 2, 218, paper);
    dot(x(t), 650, 4.2, paper);
  }
  return {canvas, draw};
}
