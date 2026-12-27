import {acousticRenderJob} from '../../../lib/acoustic-render-lock.js';
import {scheduleAcousticImpact} from '../../../lib/acoustic-voices.js';
import {resonanceMixInput} from '../../../lib/worldcraft-resonance.js';
import {ambience, sceneObserver} from '../../../lib/scene-cues.js';
import {CLIPS} from '../../../lib/scene-bank.js';
import {audible, planLine} from '../../../lib/six-lines.js';

// Print one flight at a time. Each passes the same source, node and attack
// checks as Journeys. Only stereo buffers meet on the final mix bus.
export async function mix(session, signal, sprite, replies) {
  const {scene, train, arrival, rail, lines} = session;
  const cues = [];
  const clips = CLIPS.exchange;
  let duration = 0,
    physicalEnd = 0;
  const stems = [];
  const add = (c, start, volume, pan) => {
    const [id, offset, length, lead] = clips[c.clip];
    const at = start + c.time + lead;
    if (volume * c.gain <= 0) return;
    const speed = c.rate ?? 1;
    cues.push({at, id, offset, length, speed, gain: c.gain * volume, pan: c.pan || pan});
    duration = Math.max(duration, at + length / speed);
  };
  for (const line of lines) {
    if (!audible(line)) continue;
    const {
      start,
      level,
      pan,
      source: {take},
    } = line;
    const plan = planLine(line);
    physicalEnd = Math.max(physicalEnd, start + take.elapsed);
    duration = Math.max(duration, start + plan.duration);
    stems.push({start, level, pan, batches: plan.batches});
    if (!scene) continue;
    const observer = sceneObserver(
      'exchange',
      (c) => {
        // Only one train crosses the yard. The approach clacks in the game
        // assume a train leaving on every fire, so omit those on this clock.
        if (c.layer !== 'close') add(c, start, (scene * level) / 10000, pan / 100);
      },
      () => {},
    );
    for (const p of take.path) observer.sample(p.t, p);
    for (const s of take.strikes) observer.contact(s.time, s.piece, s.normalSpeed);
  }
  if (!stems.length) throw Error('Bring up at least one line.');
  for (const c of replies) add(c, 0, 1, 0);
  if (train !== 'off' && rail)
    for (const c of ambience('exchange')) if (c.clip.startsWith(train)) add(c, arrival, rail / 100, 0);
  const rate = 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil((duration + 0.15) * rate), rate);
  function place(
    buffer,
    start,
    level,
    pan,
    offset = 0,
    length = buffer.duration,
    destination = ctx.destination,
    speed = 1,
  ) {
    const src = ctx.createBufferSource(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner();
    src.buffer = buffer;
    src.playbackRate.value = speed;
    const end = start + length / speed;
    p.pan.value = pan;
    g.gain.value = level;
    if (offset) {
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(level, start + 0.002);
      g.gain.setValueAtTime(level, end - 0.02);
      g.gain.linearRampToValueAtTime(0, end);
    }
    src.connect(g).connect(p).connect(destination);
    src.start(start, offset, length);
  }
  const samples = new Map();
  for (const c of cues) {
    signal.throwIfAborted();
    if (!samples.has(c.id)) samples.set(c.id, await ctx.decodeAudioData(await sprite(c.id, signal)));
    place(samples.get(c.id), c.at, c.gain, c.pan, c.offset, c.length, ctx.destination, c.speed);
  }
  for (const stem of stems) {
    signal.throwIfAborted();
    const strip = ctx.createGain(),
      pan = ctx.createStereoPanner();
    strip.gain.value = stem.level / 100;
    pan.pan.value = stem.pan / 100;
    strip.connect(pan).connect(ctx.destination);
    const bus = resonanceMixInput(ctx, strip);
    for (const batch of stem.batches) {
      signal.throwIfAborted();
      // Align the local origin on a whole sample. Recombine before limiting
      // so the tail from a previous group rings under the next attack.
      const base = Math.floor(batch.notes[0].time * rate) / rate;
      const buffer = await acousticRenderJob(async () => {
        const offline = new OfflineAudioContext(2, Math.ceil((batch.duration - base) * rate), rate);
        const nodes = batch.notes.flatMap((note) =>
          scheduleAcousticImpact(offline, note.time - base, note, offline.destination),
        );
        if (nodes.length !== batch.sources) throw Error('Incomplete instrumental voice.');
        return offline.startRendering();
      });
      place(buffer, stem.start + base, 1, 0, 0, buffer.duration, bus);
    }
  }
  const result = await ctx.startRendering();
  signal.throwIfAborted();
  const channels = [result.getChannelData(0), result.getChannelData(1)];
  let peak = 0;
  for (const data of channels) for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
  if (!(peak > 0 && Number.isFinite(peak))) throw Error('No sound was rendered.');
  const gain = Math.min(0.87 / peak, 1.65);
  for (const data of channels) for (let i = 0; i < data.length; i++) data[i] *= gain;
  // Some low resonators allocate many seconds below the 16-bit noise
  // floor. Retain every flight and at least 400 ms beyond the last -80 dB
  // sample, tapering only the final quiet fraction of a second.
  let end = result.length;
  const min = Math.ceil(physicalEnd * rate);
  while (end > min && Math.max(Math.abs(channels[0][end - 1]), Math.abs(channels[1][end - 1])) < 0.0001)
    end--;
  end = Math.min(result.length, end + Math.ceil(0.4 * rate));
  if (end === result.length) return result;
  const trimmed = ctx.createBuffer(2, end, rate);
  for (let c = 0; c < 2; c++) {
    const d = trimmed.getChannelData(c);
    d.set(channels[c].subarray(0, end));
    for (let j = 0; j < rate * 0.25; j++) d[end - 1 - j] *= j / (rate * 0.25);
  }
  return trimmed;
}
