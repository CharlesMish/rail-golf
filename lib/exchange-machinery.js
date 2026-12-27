// One listener per flight. Consume observations in simulation order. A pending
// reply only sounds when the ball actually reaches that step without a new hit.
const levelFloor = /^(station-platform|freight-dock|viaduct-deck)$/;
const bright = /roof|parapet|canopy|gallery/;
const heavy = /wall|pier|abutment|hall/;
const wood = ['knock', 'peg', 'knockB'];
export function exchangeMachinery(emit) {
  let high = 0,
    low = 0;
  let last,
    pending,
    previousY,
    lastTap = -Infinity,
    count = 0,
    hops = 0;
  function contact(t, piece, speed) {
    if (!Number.isFinite(t) || t < 0 || !piece || !Number.isFinite(speed) || speed < 1.25) return;
    const gap = last ? t - last.t : Infinity;
    if (gap < 0.04) return;
    const repeat = last?.piece === piece && levelFloor.test(piece);
    last = {t, piece};
    pending = null;
    hops = repeat ? hops + 1 : 0;
    if (gap < 0.22 || (repeat && speed < 1.7) || count >= 48) return;
    // On a level return, listen for the apex. For a different surface, answer
    // half the last interval, keeping isolated attacks short and unhurried.
    const wait = repeat ? null : Math.min(0.38, gap === Infinity ? 0.21 : gap / 2);
    const clip = repeat
      ? wood[(hops - 1) % wood.length]
      : bright.test(piece)
        ? high++ % 2
          ? 'catch'
          : 'clapper'
        : heavy.test(piece)
          ? low++ % 2
            ? 'lock'
            : 'drawer'
          : piece === 'loading-ramp'
            ? 'slug'
            : wood[count % wood.length];
    pending = {t, wait, clip, speed, risen: false};
  }
  function sample(t, {x, y}) {
    if (!Number.isFinite(t) || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const dy = y - previousY;
    previousY = y;
    const p = pending;
    if (!p || t <= p.t) return;
    const age = t - p.t;
    if (age > 1.24) {
      pending = null;
      return;
    }
    if (p.wait === null) {
      // At 120 Hz gravity reduces the rise by .83 mm per step. Trigger
      // within 1.5 steps of the crest, allowing for the sampled contact.
      if (dy > 0.00125) p.risen = true;
      if (!p.risen || dy > 0.00125) return;
    } else if (age + 1e-7 < p.wait) return;
    pending = null;
    if (age < 0.104 || t - lastTap < 0.2) return;
    lastTap = t;
    const strength = Math.min(1, Math.sqrt(p.speed / 17));
    const rate = hops ? Math.min(1.22, 0.88 + 0.031 * hops) : [1, 0.94, 1.04][count % 3];
    const pan = Math.max(-0.52, Math.min(0.52, x / 72 + (count % 2 ? 0.13 : -0.13)));
    count++;
    emit({
      layer: 'machinery',
      clip: 'machine-' + p.clip,
      time: t,
      rate,
      pan,
      gain:
        (0.06 + 0.44 * strength) * (hops ? 0.81 : p.clip === 'drawer' ? 0.48 : p.clip === 'lock' ? 0.44 : 1),
    });
  }
  return {contact, sample};
}

// Saved paths can drive the same listener without looking ahead at the next hit.
export function machineryCues(strikes, path) {
  const out = [],
    listener = exchangeMachinery((c) => out.push(c));
  let i = 0;
  for (const p of path) {
    while (i < strikes.length && strikes[i].time <= p.t) {
      const hit = strikes[i++];
      listener.contact(hit.time, hit.piece, hit.normalSpeed);
    }
    listener.sample(p.t, p);
  }
  return out;
}
