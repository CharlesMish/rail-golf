// Recorded-only composition audio. No runtime, scene, or Havok dependency.
// Sources remain immutable; only these derived events carry arrangement changes.
import { compileChamberComposition } from './chamber-model.js';
import { counterlineRecordedImpacts } from './counterline-recording.js';
import { createVoiceLedger, impactAcoustics, resonanceMixInput, scheduleImpact } from './worldcraft-resonance.js';

export const CHAMBER_AUDIO_LIMIT = 36;
export const CHAMBER_AUDIO_TAIL = 2.4; // Longest source stops 2.32 s after its attack.
export const CHAMBER_AUDIO_DELAY = .1;
export const CHAMBER_SAMPLE_RATE = 44100;
const clone = structuredClone;

export function chamberAttackOverlap(times) {
  const sorted = [...times].sort((a, b) => a - b);
  let left = 0, maximum = 0;
  for (let right = 0; right < sorted.length; right++) {
    while (sorted[right] - sorted[left] >= CHAMBER_AUDIO_TAIL) left++;
    maximum = Math.max(maximum, right - left + 1);
  }
  return maximum;
}

export function chamberAudioPlan(input) {
  const compiled = compileChamberComposition(input);
  const events = compiled.instances.flatMap(instance => {
    const { part, source } = instance;
    if (part.muted || part.gain === 0) return [];
    return counterlineRecordedImpacts(source.line, source.acoustics).flatMap((impact, impactIndex) => {
      if (!(impact.gain > 0)) return [];
      const voiced = { ...impact, time: instance.start + impact.time,
        hz: impact.hz * 2 ** (part.transpose / 12), gain: impact.gain * part.gain };
      const voice = impactAcoustics(voiced).voice;
      if (!voice) throw Error('This source has an unsupported recorded voice.');
      return [{ instanceId: instance.id, sourceId: source.id, partId: part.id,
        impactIndex, originalTime: impact.time, originalHz: impact.hz, pan: part.pan,
        impact: voiced, nodes: voice.partials.length + (voice.noise > 0 ? 1 : 0) }];
    });
  }).sort((a, b) => a.impact.time - b.impact.time || a.partId.localeCompare(b.partId) || a.impactIndex - b.impactIndex);
  const overlap = chamberAttackOverlap(events.map(event => event.impact.time));
  if (overlap > CHAMBER_AUDIO_LIMIT) throw Error(`This arrangement needs ${overlap} overlapping attacks; the supported limit is ${CHAMBER_AUDIO_LIMIT}. Move entrances apart or mute a part. No notes were discarded.`);
  return { ...compiled, events, overlap, attacks: events.length,
    sourceNodes: events.reduce((sum, event) => sum + event.nodes, 0),
    duration: compiled.duration + CHAMBER_AUDIO_TAIL, physicalDuration: compiled.duration };
}

function makeRoutes(ctx, parts) {
  if (typeof ctx.createStereoPanner !== 'function') throw Error('Stereo Web Audio panning is unavailable in this browser.');
  const bus = resonanceMixInput(ctx), routes = new Map();
  for (const part of parts) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = part.pan;
    panner.connect(bus);
    routes.set(part.id, panner);
  }
  return { get: id => routes.get(id), dispose() { for (const route of routes.values()) route.disconnect(); routes.clear(); } };
}

/** A rolling scheduler, never four live physical shots. Elapsed zero is audible launch. */
export function createChamberAudio(options = {}) {
  const Context = options.Context ?? globalThis.AudioContext ?? globalThis.webkitAudioContext;
  // Code-owned additive interpreters may derive a plan; imported data never supplies code.
  const planCompiler = options.planCompiler ?? chamberAudioPlan;
  const schedule = options.schedule ?? scheduleImpact;
  const routing = options.makeRoutes ?? makeRoutes;
  const setTimer = options.setInterval ?? globalThis.setInterval;
  const clearTimer = options.clearInterval ?? globalThis.clearInterval;
  const documentTarget = options.document ?? globalThis.document;
  const windowTarget = options.window ?? globalThis.window;
  let ctx = null, timer = null, routes = null, generation = 0, disposed = false;
  let plan = null, active = false, origin = 0, lastPump = 0, next = 0, lastElapsed = 0;
  let ledgers = new Map();
  let audit = { status: 'idle', detail: '', audioOrigin: null, delay: CHAMBER_AUDIO_DELAY, scheduled: [], late: [] };
  const notify = (status, detail = '') => { audit.status = status; audit.detail = detail; options.onState?.({ status, detail }); };
  const halt = (status = 'stopped', detail = '', interrupted = false) => {
    if (active && ctx) lastElapsed = Math.max(0, Math.min(plan.duration, ctx.currentTime - origin));
    generation++; active = false;
    if (timer !== null) { clearTimer(timer); timer = null; }
    for (const ledger of ledgers.values()) ledger.release();
    routes?.dispose(); routes = null;
    const closing = ctx; ctx = null;
    if (closing && closing.state !== 'closed') { try { Promise.resolve(closing.close()).catch(() => {}); } catch { /* Already closed. */ } }
    notify(status, detail);
    if (interrupted) options.onInterrupt?.(detail);
  };
  const fail = detail => halt('interrupted', detail, true);
  const emit = event => {
    const target = origin + event.impact.time, late = ctx.currentTime - target;
    if (late > .008) { audit.late.push({ partId: event.partId, time: event.impact.time, late }); fail('Audio scheduling fell behind. Playback stopped; press Play to restart explicitly.'); return; }
    try {
      const when = Math.max(target, ctx.currentTime);
      const nodes = schedule(ctx, when, event.impact, routes.get(event.partId));
      if (nodes.length !== event.nodes) throw Error('The shared voice did not schedule every expected source.');
      nodes.forEach(node => ledgers.get(event.partId).watch(node));
      audit.scheduled.push({ partId: event.partId, sourceId: event.sourceId, instanceId: event.instanceId,
        impactIndex: event.impactIndex, time: event.impact.time, target, scheduled: when,
        observedAt: ctx.currentTime, nodes: nodes.length });
    } catch (error) { fail(`Audio stopped: ${String(error.message ?? error)}`); }
  };
  const pump = () => {
    if (!active || !ctx) return;
    if (ctx.state !== 'running') { fail('Audio suspended. Playback remains stopped until an explicit Play.'); return; }
    const now = ctx.currentTime;
    // Once every attack is on the audio clock, JavaScript lateness cannot move
    // a note. Let the already scheduled tails complete even if UI work delays
    // this cleanup check. Never report completion with unscheduled events.
    if (next === plan.events.length && now >= origin + plan.duration) {
      halt('finished', 'Recorded composition finished, including its acoustic tails.'); return;
    }
    if (next < plan.events.length && now - lastPump > .12) { fail('Scheduling was interrupted. Playback stopped instead of drifting.'); return; }
    lastPump = now;
    while (active && next < plan.events.length && origin + plan.events[next].impact.time <= now + .08) emit(plan.events[next++]);
    if (active && now >= origin + plan.duration) halt('finished', 'Recorded composition finished, including its acoustic tails.');
  };
  const hidden = () => { if (ctx && documentTarget?.hidden) fail('Playback stopped when the page became hidden. Press Play explicitly on return.'); };
  const leaving = () => { if (ctx) fail('Playback stopped when leaving the page.'); };
  documentTarget?.addEventListener('visibilitychange', hidden);
  windowTarget?.addEventListener('pagehide', leaving);
  return {
    async prepare() {
      if (disposed || documentTarget?.hidden) return false;
      halt(); plan = null; next = 0; lastElapsed = 0; ledgers = new Map();
      audit = { status: 'starting', detail: '', audioOrigin: null, delay: CHAMBER_AUDIO_DELAY, scheduled: [], late: [] };
      if (!Context) { notify('unavailable', 'Web Audio is unavailable.'); return false; }
      const token = generation;
      try {
        const opening = new Context({ latencyHint: 'interactive' }); ctx = opening;
        notify('starting', 'Preparing recorded playback…');
        opening.onstatechange = () => { if (ctx === opening && active && opening.state !== 'running') fail('Audio suspended. Press Play explicitly when ready.'); };
        if (opening.state === 'suspended') await opening.resume();
        if (token !== generation || disposed) return false;
        if (opening.state !== 'running') { halt('unavailable', 'Audio could not start.'); return false; }
        notify('ready', 'Ready for explicit recorded playback.'); return true;
      } catch (error) { if (token === generation) halt('unavailable', String(error.message ?? error)); return false; }
    },
    play(input) {
      if (disposed || active || !ctx || ctx.state !== 'running' || documentTarget?.hidden) return false;
      try {
        plan = planCompiler(input); // Validate the entire budget BEFORE scheduling any source.
        if (!plan.instances.length) throw Error('Add a recorded phrase to the timeline before playing.');
        routes = routing(ctx, plan.composition.parts);
        ledgers = new Map(plan.composition.parts.map(part => [part.id, createVoiceLedger()]));
      } catch (error) { halt('unavailable', String(error.message ?? error)); return false; }
      next = 0; lastElapsed = 0; origin = ctx.currentTime + CHAMBER_AUDIO_DELAY; lastPump = ctx.currentTime; active = true;
      audit = { status: 'playing', detail: '', audioOrigin: origin, delay: CHAMBER_AUDIO_DELAY, scheduled: [], late: [] };
      notify('playing', 'Recorded playback; no physical simulation.'); pump();
      if (active) timer = setTimer(pump, 20);
      return active;
    },
    elapsed() { return active && ctx ? Math.max(0, Math.min(plan.duration, ctx.currentTime - origin)) : null; },
    stop() { halt(); },
    interrupt(detail = 'Playback interrupted. Press Play explicitly to restart.') { fail(detail); },
    state() { return { active, context: ctx?.state ?? 'uncreated', elapsed: active && ctx ? Math.max(0, ctx.currentTime - origin) : lastElapsed,
      pending: plan ? Math.max(0, plan.events.length - next) : 0, duration: plan?.duration ?? 0,
      attacks: plan?.attacks ?? 0, overlap: plan?.overlap ?? 0,
      sources: [...ledgers.entries()].map(([partId, ledger]) => ({ partId, ...ledger.counts() })), audit: clone(audit) }; },
    dispose() { if (disposed) return; disposed = true; halt(); documentTarget?.removeEventListener('visibilitychange', hidden); windowTarget?.removeEventListener('pagehide', leaving); }
  };
}

/** Interleaved stereo PCM16. Historic mono exports are deliberately untouched. */
export function chamberBufferToWav(buffer) {
  if (buffer.numberOfChannels !== 2 || !Number.isFinite(buffer.sampleRate)) throw Error('Chamber WAV needs a stereo AudioBuffer.');
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  if (left.length !== right.length) throw Error('Stereo channels have different lengths.');
  const data = left.length * 4, output = new ArrayBuffer(44 + data), view = new DataView(output);
  const word = (offset, text) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  word(0, 'RIFF'); view.setUint32(4, 36 + data, true); word(8, 'WAVE'); word(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 2, true);
  view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * 4, true);
  view.setUint16(32, 4, true); view.setUint16(34, 16, true); word(36, 'data'); view.setUint32(40, data, true);
  for (let i = 0; i < left.length; i++) for (let channel = 0; channel < 2; channel++) {
    const raw = channel === 0 ? left[i] : right[i];
    if (!Number.isFinite(raw)) throw Error('The render contains an invalid audio sample.');
    const sample = Math.max(-1, Math.min(1, raw));
    view.setInt16(44 + (i * 2 + channel) * 2, sample < 0 ? sample * 32768 : sample * 32767, true);
  }
  return new Uint8Array(output);
}

function bufferMeasurements(buffer) {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, channel) => {
    const data = buffer.getChannelData(channel); let peak = 0, squares = 0, clippedSamples = 0;
    for (const value of data) { peak = Math.max(peak, Math.abs(value)); squares += value * value; if (Math.abs(value) >= 1) clippedSamples++; }
    return { peak, rms: Math.sqrt(squares / data.length), clippedSamples };
  });
  return { sampleRate: buffer.sampleRate, channels, floatPeak: Math.max(...channels.map(channel => channel.peak)),
    duration: buffer.length / buffer.sampleRate, frames: buffer.length, clippedSamples: channels.reduce((n, channel) => n + channel.clippedSamples, 0) };
}

export async function renderChamberAudio(input, options = {}) {
  const plan = (options.planCompiler ?? chamberAudioPlan)(input), Context = options.OfflineAudioContext ?? globalThis.OfflineAudioContext;
  if (!plan.instances.length) throw Error('Add a recorded phrase to the timeline before exporting.');
  if (!Context) throw Error('OfflineAudioContext is unavailable; this browser cannot export Chamber audio.');
  if (options.signal?.aborted) throw Error('Audio export cancelled.');
  // No startup buffer in a file: frame zero IS arrangement launch zero.
  const ctx = new Context(2, Math.max(1, Math.ceil(plan.duration * CHAMBER_SAMPLE_RATE)), CHAMBER_SAMPLE_RATE);
  const routes = (options.makeRoutes ?? makeRoutes)(ctx, plan.composition.parts), ledger = createVoiceLedger();
  const schedule = options.schedule ?? scheduleImpact;
  const started = performance.now();
  try {
    for (const event of plan.events) for (const node of schedule(ctx, event.impact.time, event.impact, routes.get(event.partId))) ledger.watch(node);
    const buffer = await ctx.startRendering();
    if (options.signal?.aborted) throw Error('Audio export cancelled.');
    return { buffer, report: { renderer: 'Actual OfflineAudioContext and the shared resonance engine', ...bufferMeasurements(buffer),
      attacks: plan.attacks, overlappingAttacks: plan.overlap, sourceNodes: plan.sourceNodes,
      physicalDuration: plan.physicalDuration, tail: CHAMBER_AUDIO_TAIL, renderMs: performance.now() - started } };
  } finally { ledger.release(); routes.dispose(); }
}

export async function renderChamberWav(input, options = {}) {
  const { buffer, report } = await renderChamberAudio(input, options);
  return { bytes: chamberBufferToWav(buffer), metrics: report };
}

export async function measureChamberAudio(input, Context = globalThis.OfflineAudioContext) {
  const { report } = await renderChamberAudio(input, { OfflineAudioContext: Context });
  return report;
}

/** Explicit audible browser diagnostic; timings are Web Audio schedules, not a listening judgement. */
export async function measureChamberClock(input, { signal } = {}) {
  if (typeof globalThis.requestAnimationFrame !== 'function') throw Error('The live clock probe needs a browser.');
  let done = false, frame = 0, frames = 0, previous = null, maxFrameMs = 0, settle = null, status = null;
  const player = createChamberAudio({ onState(value) {
    status = value;
    if (['finished', 'unavailable', 'interrupted'].includes(value.status)) { done = true; settle?.(); }
  } });
  const abort = () => { done = true; player.stop(); settle?.(); };
  signal?.addEventListener('abort', abort, { once: true });
  try {
    if (signal?.aborted || !await player.prepare() || signal?.aborted || !player.play(input)) throw Error('The audio clock probe was cancelled or could not start.');
    await new Promise(resolve => {
      settle = resolve;
      const next = now => {
        if (done || signal?.aborted) { resolve(); return; }
        if (previous !== null) maxFrameMs = Math.max(maxFrameMs, now - previous);
        previous = now; frames++; frame = requestAnimationFrame(next);
      };
      frame = requestAnimationFrame(next);
    });
    const state = player.state();
    return { renderer: 'Actual browser AudioContext and rAF; recorded-only playback, no Havok', frames, maxFrameMs,
      status, duration: state.duration, attacks: state.attacks, overlap: state.overlap, audit: state.audit, sources: state.sources };
  } finally { cancelAnimationFrame(frame); signal?.removeEventListener('abort', abort); player.dispose(); }
}
