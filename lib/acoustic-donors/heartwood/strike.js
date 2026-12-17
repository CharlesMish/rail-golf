// Pass 5 contact strike.
//
// A mallet presses on the bar for a short contact time. A harder head or a harder
// hit shortens that time, and a shorter contact excites higher frequencies. The force
// is treated as a half-sine pulse, the classic mallet-contact approximation. Its
// spectrum is approximated by a smooth envelope without sidelobe notches, so a partial never drops into an arbitrary hole
// as pitch changes. The envelope is evaluated at each partial's actual frequency,
// so low notes keep their overtones and high notes are tamed naturally.
//
// The strike buffer holds everything that is over within a few hundred milliseconds:
// the contact click, a band-limited "thock" of contact noise, and any bar modes
// shorter than FOLD_DECAY. It is deterministic. Live playback and WAV export render
// the same buffer from the same description, so the two paths stay in parity.

export const CONTACT = Object.freeze({hard: .0002, soft: .0034, curve: 1.3, velocityExponent: .5, knee: .6});
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function contactTime(soft, velocity) {
  const s = clamp(Number.isFinite(soft) ? soft : .5, 0, 1);
  const v = clamp(Number.isFinite(velocity) ? velocity : .72, .05, 1);
  return CONTACT.hard * (CONTACT.soft / CONTACT.hard) ** (s ** CONTACT.curve) * (v / .72) ** -CONTACT.velocityExponent;
}

// Matches the half-sine spectrum at f·τc = 0.5, 1 and 2 (-1.7, -9.4 and -21 dB),
// falling 12 dB per octave above the knee.
export function contactFilter(frequency, contact) {
  const x = frequency * contact / CONTACT.knee;
  return 1 / Math.sqrt(1 + x ** 4);
}

export function seedFor(...parts) {
  let h = 2166136261;
  for (const part of parts) {
    const text = String(part);
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

export function random(seed) {
  let x = seed >>> 0;
  return () => {
    x = x + 0x6D2B79F5 | 0;
    let t = Math.imul(x ^ x >>> 15, 1 | x);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Band-passed noise at unit RMS. The normalization uses the resonator's equivalent
// noise bandwidth, so the level does not depend on the sample rate.
function bandNoise(out, sr, seed, fc, q, envelope) {
  const next = random(seed), w = 2 * Math.PI * Math.min(fc, sr * .45) / sr, alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha, b0 = alpha / a0, b2 = -alpha / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - alpha) / a0;
  const norm = 1 / Math.sqrt(Math.PI * fc / (q * sr));
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < out.length; i++) {
    const x = (next() * 2 - 1) * Math.sqrt(3);
    const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    out[i] += y * norm * envelope(i / sr);
  }
}

export function strikeFrames(strike, sr) {
  return Math.max(1, Math.ceil(strike.duration * sr));
}

const strikeCache = new Map();
export function renderStrike(strike, sr) {
  const key = JSON.stringify(strike) + '@' + sr;
  if (strikeCache.has(key)) return strikeCache.get(key);
  const out = new Float32Array(strikeFrames(strike, sr));
  const {contact, click, noise} = strike;
  if (click > 0) {
    // Radiated click: one smooth cycle across the contact, the derivative of a
    // rounded force pulse, so it carries no DC and no edge discontinuity.
    const n = Math.min(out.length, Math.ceil(contact * sr));
    for (let i = 0; i < n; i++) out[i] += click * Math.sin(2 * Math.PI * (i / sr) / contact);
  }
  if (noise && noise.level > 0) {
    bandNoise(out, sr, strike.seed, noise.fc, noise.q,
      t => noise.level * (1 - Math.exp(-t / noise.rise)) * Math.exp(-t / noise.decay));
  }
  for (const m of strike.partials) {
    const w = 2 * Math.PI * m.frequency / sr, d = Math.exp(-1 / (m.decay * sr));
    let env = m.weight;
    for (let i = 0; i < out.length; i++) { out[i] += env * Math.sin(w * i); env *= d; }
  }
  const taper = Math.min(out.length, Math.round(.002 * sr));
  for (let i = 0; i < taper; i++) out[out.length - 1 - i] *= i / taper;
  if (strikeCache.size > 64) strikeCache.delete(strikeCache.keys().next().value);
  strikeCache.set(key, out);
  return out;
}
