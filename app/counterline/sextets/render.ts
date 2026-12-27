import {partCues, totalTime, type Part} from '@/lib/sextet-arrangement';

const rate = 48000;
type Cache = Map<string, Promise<AudioBuffer>>;

// Only rendering and preview share these buffers. No game audio settings,
// microphone, hidden yard or running simulation are needed for export.
export async function render(parts: Part[], cache: Cache, signal: AbortSignal) {
  const plan = parts.map(partCues);
  const urls = [...new Set(plan.flat().map((c) => c.url))];
  if (!urls.length) throw Error('Bring up at least one part to hear the piece.');
  const ctx = new OfflineAudioContext(2, Math.round(rate * totalTime(parts)), rate);
  const buffers = new Map<string, AudioBuffer>();
  await Promise.all(
    urls.map(async (url) => {
      let result = cache.get(url);
      if (!result) {
        result = fetch(url, {signal})
          .then((r) => {
            if (!r.ok) throw Error('Sound file unavailable. Try again when connected.');
            return r.arrayBuffer();
          })
          .then((bytes) => ctx.decodeAudioData(bytes));
        cache.set(url, result);
        const job = result;
        result.catch(() => {
          if (cache.get(url) === job) cache.delete(url);
        });
      }
      buffers.set(url, await result);
    }),
  );
  signal.throwIfAborted();
  parts.forEach((p, i) => {
    if (!plan[i].length) return;
    const strip = ctx.createGain(),
      pan = ctx.createStereoPanner();
    strip.gain.value = p.level / 100;
    pan.pan.value = p.pan / 100;
    strip.connect(pan).connect(ctx.destination);
    for (const cue of plan[i]) {
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      source.buffer = buffers.get(cue.url)!;
      source.playbackRate.value = cue.rate;
      const start = cue.at;
      const duration = Math.min(cue.duration, (source.buffer.duration - cue.offset) / cue.rate);
      if (duration <= 0) throw Error('A sound file was incomplete. Reload and try again.');
      const end = start + duration;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(cue.gain, start + Math.min(0.003, duration / 4));
      const release = cue.layer === 'air' || cue.layer === 'leaf' ? 0.85 : 0.025;
      gain.gain.setValueAtTime(cue.gain, end - Math.min(release, duration / 3));
      gain.gain.linearRampToValueAtTime(0, end);
      source.connect(gain);
      if (cue.pan) {
        const seat = ctx.createStereoPanner();
        seat.pan.value = cue.pan;
        gain.connect(seat).connect(strip);
      } else gain.connect(strip);
      source.start(start, cue.offset);
      source.stop(end);
    }
  });
  const buffer = await ctx.startRendering();
  signal.throwIfAborted();
  // Linked stereo peak guard. 5 ms lookahead and a slow recovery keep even
  // three in-phase copies bounded without lifting a deliberately quiet mix.
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1);
  const step = 240,
    blocks = Math.ceil(buffer.length / step);
  const target = new Float32Array(blocks + 1).fill(1);
  for (let i = 0; i < blocks; i++) {
    let peak = 0;
    for (let j = i * step; j < Math.min((i + 1) * step, left.length); j++)
      peak = Math.max(peak, Math.abs(left[j]), Math.abs(right[j]));
    if (!Number.isFinite(peak)) throw Error('Could not render the mix.');
    target[i] = Math.min(0.9 / Math.max(peak, 0.001), 1.23);
  }
  let last = target[0];
  for (let i = 0; i < blocks; i++) {
    const next = Math.min(target[i], target[i + 1], last + 0.027);
    for (let j = 0; j < step && i * step + j < left.length; j++) {
      const gain = last + ((next - last) * j) / step;
      left[i * step + j] *= gain;
      right[i * step + j] *= gain;
    }
    last = next;
  }
  return buffer;
}
