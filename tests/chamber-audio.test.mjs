import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createChamberPhrase, chamberPart, createChamberComposition } from '../lib/chamber-model.js';
import { chamberAudioPlan, chamberAttackOverlap, createChamberAudio, chamberBufferToWav, renderChamberAudio, renderChamberWav } from '../lib/chamber-audio.js';
import { counterlineRecordedImpacts } from '../lib/counterline-recording.js';
import { scheduleImpact, resonanceMixInput, RESONANCE_VOICES } from '../lib/worldcraft-resonance.js';

const captures = JSON.parse(await readFile(new URL('../public/refinement/counterline-examples.json', import.meta.url))).recordings;
const fixtures = JSON.parse(await readFile(new URL('../docs/experiments/instrument-exhibition/ensemble-audio-fixtures.json', import.meta.url))).cases;
const copy = structuredClone;
function composition({ dense = false, repeats = 2 } = {}) {
  const record = dense ? fixtures.find(f => f.id === 'dense-hairpin').record : null;
  const sources = (record ? [{ line: record.sources[0], acoustics: record.acoustics[0] }] : captures).map((s, i) => createChamberPhrase(s.line, s.acoustics, `Source ${i + 1}`));
  return createChamberComposition({ id: 'audio-test', name: 'Recorded test', sources,
    parts: Array.from({ length: 4 }, (_, i) => ({ ...chamberPart(`part-${i + 1}`), pan: (i - 1.5) / 2, transpose: [0, -12, 12, 7][i] })),
    clips: Array.from({ length: 4 }, (_, i) => ({ id: `clip-${i + 1}`, sourceId: sources[dense ? 0 : i].id, partId: `part-${i + 1}`, start: dense ? 0 : i * .7, repeats, interval: dense ? 10 : 6 })) });
}
class Events {
  hidden = false; listeners = new Map();
  addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type, new Set()); this.listeners.get(type).add(fn); }
  removeEventListener(type, fn) { this.listeners.get(type)?.delete(fn); }
  emit(type) { for (const fn of this.listeners.get(type) ?? []) fn(); }
}
function fixture({ suspended = false, broken = false } = {}) {
  const contexts = [], scheduled = [], timers = new Set(), notices = [], doc = new Events(), win = new Events(); let resume;
  class Context {
    constructor() { this.state = suspended ? 'suspended' : 'running'; this.currentTime = 0; this.closed = 0; contexts.push(this); }
    resume() { return new Promise(resolve => { resume = () => { this.state = 'running'; resolve(); }; }); }
    close() { this.state = 'closed'; this.closed++; return Promise.resolve(); }
  }
  const player = createChamberAudio({ Context, document: doc, window: win,
    makeRoutes(ctx, parts) { return { get: id => parts.find(part => part.id === id), dispose() { ctx.routesDisposed = true; } }; },
    schedule(ctx, time, impact, part) {
      if (broken) throw Error('Deliberate source failure');
      const voice = impact.material === 'timber' && impact.role === 'bank' && impact.sound === 'tuned-even' ? RESONANCE_VOICES.timberTunedLong : RESONANCE_VOICES[impact.material];
      const nodes = Array.from({ length: voice.partials.length + 1 }, () => ({ stop() { this.stopped = true; }, disconnect() { this.disconnected = true; }, addEventListener(type, fn) { this.ended = fn; } }));
      scheduled.push({ time, impact, part, nodes }); return nodes;
    }, setInterval(fn) { timers.add(fn); return fn; }, clearInterval(fn) { timers.delete(fn); }, onState(notice) { notices.push(notice); } });
  return { player, contexts, scheduled, timers, notices, doc, win, resume: () => resume(),
    advance(time) { contexts.at(-1).currentTime = time; for (const fn of [...timers]) fn(); },
    completeNodes() { for (const item of scheduled) for (const node of item.nodes) node.ended(); } };
}

test('arrangement derives repeated unquantized events with explicit transpose, gain and captured timbre; originals stay unchanged', () => {
  const input = composition(), before = JSON.stringify(input), plan = chamberAudioPlan(input);
  assert.equal(plan.attacks, 26); assert.equal(plan.duration, plan.physicalDuration + 2.4);
  for (const instance of plan.instances) {
    const impacts = counterlineRecordedImpacts(instance.source.line, instance.source.acoustics);
    const events = plan.events.filter(event => event.instanceId === instance.id);
    assert.equal(events.length, impacts.filter(impact => impact.gain > 0).length);
    for (const event of events) {
      const impact = impacts[event.impactIndex];
      assert.equal(event.impact.time, instance.start + impact.time);
      assert.equal(event.impact.hz, impact.hz * 2 ** (instance.part.transpose / 12));
      assert.equal(event.impact.gain, impact.gain * instance.part.gain);
      assert.equal(event.impact.sound, impact.sound); assert.equal(event.originalTime, impact.time);
    }
  }
  assert.equal(JSON.stringify(input), before);
  for (const transpose of [-13, 13, .5]) { const bad = copy(input); bad.parts[0].transpose = transpose; assert.throws(() => chamberAudioPlan(bad)); }
});

test('four real dense Hairpin captures fail the shared budget before any source; mute admits complete remaining histories', async () => {
  const input = composition({ dense: true, repeats: 1 });
  assert.throws(() => chamberAudioPlan(input), /overlapping attacks/);
  const f = fixture(); await f.player.prepare(); assert.equal(f.player.play(input), false);
  assert.equal(f.scheduled.length, 0); assert.equal(f.player.state().audit.status, 'unavailable'); assert.equal(f.contexts[0].closed, 1);
  input.parts[3].muted = true; const plan = chamberAudioPlan(input);
  assert.equal(plan.overlap, 30); assert.equal(plan.attacks, 30);
  assert.equal(chamberAttackOverlap([...Array(36).fill(0), 2.4]), 36);
  assert.equal(chamberAttackOverlap([...Array(36).fill(0), 2.399]), 37);
});

test('rolling playback schedules each complete event once on a common audio clock; film zero excludes startup buffer and tails finish', async () => {
  const f = fixture(), input = composition(), plan = chamberAudioPlan(input);
  await f.player.prepare(); assert.equal(f.player.play(input), true); assert.equal(f.player.elapsed(), 0);
  f.advance(.05); assert.equal(f.player.elapsed(), 0);
  for (let time = .07; time < plan.duration + .14; time += .02) f.advance(time);
  assert.equal(f.scheduled.length, plan.attacks);
  plan.events.forEach((event, i) => assert.equal(f.scheduled[i].time, .1 + event.impact.time));
  assert.equal(f.player.state().audit.late.length, 0); assert.equal(f.player.state().audit.status, 'finished');
  assert.equal(f.player.elapsed(), null); assert.equal(f.timers.size, 0); assert.equal(f.contexts[0].closed, 1);
  assert.ok(f.player.state().sources.every(source => source.active === 0));
  f.player.dispose(); assert.equal(f.doc.listeners.get('visibilitychange').size, 0); assert.equal(f.win.listeners.get('pagehide').size, 0);
});

test('ordinary timer variation preserves the exact target times; empty editing state never starts playback or export', async () => {
  const input = composition({ repeats: 1 }), plan = chamberAudioPlan(input), f = fixture();
  await f.player.prepare(); f.player.play(input);
  let time = 0, index = 0;
  while (time < plan.duration + .12) { time += [.014, .027, .041, .018, .033][index++ % 5]; f.advance(time); }
  assert.equal(f.player.state().audit.status, 'finished'); assert.equal(f.scheduled.length, plan.attacks);
  assert.deepEqual(f.scheduled.map(event => event.time), plan.events.map(event => .1 + event.impact.time));
  const empty = createChamberComposition(); await f.player.prepare(); assert.equal(f.player.play(empty), false);
  assert.match(f.player.state().audit.detail, /Add a recorded phrase/);
  await assert.rejects(renderChamberWav(empty), /Add a recorded phrase/); f.player.dispose();
});

test('a delayed UI timer cannot cut already scheduled tails, but pending notes still enforce the original stall bound', async () => {
  const input = composition({ repeats: 1 }), plan = chamberAudioPlan(input), f = fixture();
  await f.player.prepare(); f.player.play(input);
  let time = 0;
  while (f.player.state().pending > 0) { time += .02; f.advance(time); }
  assert.equal(f.scheduled.length, plan.attacks); assert.equal(f.player.state().active, true);
  const sounding = f.player.state().sources.reduce((sum, source) => sum + source.active, 0);
  assert.ok(sounding > 0);
  f.advance(time + .7); // No unscheduled attacks; AudioContext continues their tails.
  assert.equal(f.player.state().audit.status, 'playing');
  assert.equal(f.player.state().sources.reduce((sum, source) => sum + source.active, 0), sounding);
  f.advance(.1 + plan.duration + .5); // Cleanup timer arrives after natural completion.
  assert.equal(f.player.state().audit.status, 'finished'); assert.equal(f.scheduled.length, plan.attacks);
  assert.equal(f.player.state().audit.late.length, 0); assert.equal(f.contexts[0].closed, 1);
  assert.ok(f.player.state().sources.every(source => source.active === 0)); f.player.dispose();

  for (const delayedUntil of [.121, .1 + plan.duration + .5]) {
    const pending = fixture(); await pending.player.prepare(); pending.player.play(input);
    assert.ok(pending.player.state().pending > 0);
    pending.advance(delayedUntil);
    assert.equal(pending.player.state().audit.status, 'interrupted');
    assert.equal(pending.scheduled.length, 0); assert.equal(pending.contexts[0].closed, 1);
    pending.player.dispose();
  }
});

test('Stop, hidden page, navigation and disposal invalidate a pending unlock instead of starting later', async () => {
  for (const action of ['stop', 'hidden', 'pagehide', 'dispose']) {
    const f = fixture({ suspended: true }), pending = f.player.prepare();
    if (action === 'hidden') { f.doc.hidden = true; f.doc.emit('visibilitychange'); }
    else if (action === 'pagehide') f.win.emit('pagehide');
    else f.player[action]();
    f.resume(); assert.equal(await pending, false, action); assert.equal(f.player.play(composition()), false, action);
    assert.equal(f.contexts[0].closed, 1); assert.equal(f.timers.size, 0); f.player.dispose();
  }
});

test('audio suspension, scheduling stall, hidden document and source failure stop all voices explicitly', async () => {
  for (const action of ['suspend', 'stall', 'hidden', 'throw']) {
    const f = fixture({ broken: action === 'throw' }); await f.player.prepare(); f.player.play(composition());
    if (action === 'suspend') { f.contexts[0].state = 'suspended'; f.contexts[0].onstatechange(); }
    else if (action === 'hidden') { f.doc.hidden = true; f.doc.emit('visibilitychange'); }
    else if (action === 'stall') f.advance(.4);
    else for (let time = .02; time < 2; time += .02) f.advance(time);
    assert.equal(f.player.state().audit.status, 'interrupted', action); assert.equal(f.timers.size, 0, action);
    assert.ok(f.player.state().sources.every(source => source.active === 0)); f.player.dispose();
  }
});

test('the unchanged 2.4-second attack window bounds every supported resonator and at most216 source nodes', () => {
  for (const voice of Object.values(RESONANCE_VOICES)) {
    assert.ok(Math.max(...voice.partials.map(partial => partial.decay + .02), voice.noiseDecay + .01) <= 2.4);
    assert.ok(voice.partials.length + (voice.noise > 0 ? 1 : 0) <= 6);
  }
  assert.equal(36 * 6, 216);
});

test('repeated preparation, playback and stopping close contexts and release every scheduled source', async () => {
  const f = fixture();
  for (let i = 0; i < 15; i++) {
    await f.player.prepare(); f.player.play(composition()); for (let t = .02; t < 2; t += .02) f.advance(t);
    f.player.stop(); assert.equal(f.timers.size, 0); assert.ok(f.player.state().sources.every(s => s.started === s.cleaned + s.finished && s.active === 0));
  }
  assert.ok(f.contexts.every(context => context.closed === 1 && context.routesDisposed));
  f.player.dispose(); assert.equal(await f.player.prepare(), false);
});

function graphContext() {
  const graph = [], ctx = { sampleRate: 44100, destination: { id: 'destination' }, graph };
  const param = () => ({ value: 1, events: [], setValueAtTime(...args) { this.events.push(['set', ...args]); }, exponentialRampToValueAtTime(...args) { this.events.push(['ramp', ...args]); } });
  const node = type => { const n = { type, connections: [], connect(dest) { this.connections.push(dest); }, disconnect() { this.disconnected = true; }, start(time) { this.startTime = time; }, stop(time) { this.stopTime = time; }, addEventListener() {} }; graph.push(n); return n; };
  ctx.createGain = () => Object.assign(node('gain'), { gain: param() });
  ctx.createStereoPanner = () => Object.assign(node('pan'), { pan: param() });
  ctx.createOscillator = () => Object.assign(node('oscillator'), { frequency: param() });
  ctx.createWaveShaper = () => node('limiter'); ctx.createBufferSource = () => node('noise');
  ctx.createBiquadFilter = () => Object.assign(node('filter'), { frequency: param(), Q: param() });
  ctx.createBuffer = (channels, length, rate) => ({ getChannelData: () => new Float32Array(length), sampleRate: rate });
  return ctx;
}

test('additive output routing leaves historical synthesis unchanged and all four stereo paths share one original limiter', () => {
  const impact = counterlineRecordedImpacts(captures[0].line, captures[0].acoustics)[0];
  const old = graphContext(), routed = graphContext();
  const oldNodes = scheduleImpact(old, .1, impact);
  const master = resonanceMixInput(routed), pans = Array.from({ length: 4 }, () => { const node = routed.createStereoPanner(); node.connect(master); return node; });
  const newNodes = scheduleImpact(routed, .1, impact, pans[0]);
  const sourceShape = nodes => nodes.map(node => ({ type: node.type, frequency: node.frequency?.events, start: node.startTime, stop: node.stopTime }));
  assert.deepEqual(sourceShape(newNodes), sourceShape(oldNodes));
  assert.deepEqual(old.graph.filter(n => n.type === 'gain').map(n => n.gain.events), routed.graph.filter(n => n.type === 'gain').map(n => n.gain.events));
  for (const pan of pans.slice(1)) scheduleImpact(routed, .1, impact, pan);
  assert.equal(routed.graph.filter(n => n.type === 'limiter').length, 1); assert.ok(pans.every(pan => pan.connections[0] === master));
  assert.equal(old.graph.filter(n => n.type === 'limiter').length, 1); assert.equal(old.graph.find(n => n.type === 'limiter').connections[0], old.destination);
});

test('stereo WAV contains interleaved channels, stereo rate/block size and explicit finite samples', () => {
  const buffer = { numberOfChannels: 2, sampleRate: 44100, getChannelData: channel => Float32Array.from(channel ? [1, -.5, .25] : [0, .5, -1]) };
  const bytes = chamberBufferToWav(buffer), view = new DataView(bytes.buffer);
  assert.equal(view.getUint16(22, true), 2); assert.equal(view.getUint32(28, true), 176400); assert.equal(view.getUint16(32, true), 4);
  assert.equal(view.getUint32(40, true), 12); assert.equal(bytes.length, 56);
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => view.getInt16(44 + i * 2, true)), [0, 32767, 16383, -16384, -32768, 8191]);
  assert.throws(() => chamberBufferToWav({ ...buffer, numberOfChannels: 1 }), /stereo/);
  assert.throws(() => chamberBufferToWav({ ...buffer, getChannelData: () => Float32Array.of(NaN) }), /invalid audio sample/);
});

test('offline scheduling uses the same events at exact arrangement times, then releases routes; cancellation discards results', async () => {
  const contexts = []; let finish;
  class OfflineContext {
    constructor(channels, length, sampleRate) {
      Object.assign(this, graphContext(), { channels, length, sampleRate }); contexts.push(this);
    }
    startRendering() { return new Promise(resolve => { finish = () => resolve({ numberOfChannels: this.channels, sampleRate: this.sampleRate, length: this.length, getChannelData: () => new Float32Array(this.length) }); }); }
  }
  const input = composition({ repeats: 1 }), plan = chamberAudioPlan(input), pending = renderChamberWav(input, { OfflineAudioContext: OfflineContext });
  finish(); const result = await pending;
  assert.equal(result.metrics.attacks, plan.attacks); assert.equal(result.metrics.clippedSamples, 0);
  const sourceTimes = contexts[0].graph.filter(n => n.type === 'noise').map(n => n.startTime);
  assert.deepEqual(sourceTimes, plan.events.map(event => event.impact.time));
  assert.equal(contexts[0].graph.filter(n => n.type === 'limiter').length, 1);
  assert.ok(contexts[0].graph.filter(n => n.type === 'pan').every(n => n.disconnected));
  const controller = new AbortController(), cancelled = renderChamberAudio(input, { OfflineAudioContext: OfflineContext, signal: controller.signal });
  controller.abort(); finish(); await assert.rejects(cancelled, /cancelled/);
  assert.ok(contexts[1].graph.filter(n => n.type === 'pan').every(n => n.disconnected));
  await assert.rejects(renderChamberWav(input, { OfflineAudioContext: OfflineContext, signal: controller.signal }), /cancelled/);
});
