// Export clock/path feasibility only. No rendered pixels or encoded video.
// Inputs: Chamber v1 or Musical Intent v1 and its ACTUAL offline audio receipt.
// Intent input is compiled to the normalized physical clock before film sampling.
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve, dirname} from 'node:path';
import {compileChamberComposition} from '../../lib/chamber-model.js';
import {chamberFilmFrames, prepareChamberPath, chamberPathAt} from '../../lib/chamber-film.js';
import {CHAMBER_AUDIO_TAIL, CHAMBER_SAMPLE_RATE} from '../../lib/chamber-audio.js';

const root = new URL('../../', import.meta.url);
const inputPath = process.argv[2] ? resolve(process.argv[2]) : new URL('public/chamber-studio/room-for-answers.json', root);
const audioPath = process.argv[3] ? resolve(process.argv[3]) : new URL('docs/experiments/chamber-studio/offline-initial.json', root);
const outputPath = process.argv[4] ? resolve(process.argv[4]) : new URL('docs/experiments/musical-intent/film-export-control.json', root);
const sha = value => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
const close = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-9, `${label}: ${actual} differs from ${expected}`);
const fps = 30;
const input = JSON.parse(await readFile(inputPath, 'utf8'));
const audio = JSON.parse(await readFile(audioPath, 'utf8'));
const inputBefore = JSON.stringify(input);
const intent = input.format === 'rail-golf-musical-intent'
  ? (await import('../../lib/musical-intent-model.js')).compileIntentComposition(input) : null;
const plan = compileChamberComposition(intent?.composition ?? input);
const planBefore = JSON.stringify(plan);

assert.ok(plan.instances.length > 0, 'An empty composition is not an audiovisual proof.');
assert.equal(audio.sampleRate, CHAMBER_SAMPLE_RATE, 'Use the shared engine offline sample rate.');
assert.equal(audio.tail, CHAMBER_AUDIO_TAIL, 'The complete natural tail must be present.');
assert.ok(Number.isSafeInteger(audio.frames) && audio.frames > 0, 'Audio needs an exact positive sample count.');
close(audio.physicalDuration, plan.duration, 'Physical plans must agree');
close(audio.duration, audio.frames / audio.sampleRate, 'Audio duration must match its samples');
assert.equal(audio.frames, Math.ceil((plan.duration + CHAMBER_AUDIO_TAIL) * audio.sampleRate), 'No tail crop or live startup buffer belongs in this file.');
assert.ok(audio.duration <= 30, 'This bounded export study accepts at most 30 seconds including tails.');
const preRoll = audio.preRoll ?? 0;
assert.ok(Number.isFinite(preRoll) && preRoll >= 0 && preRoll <= plan.duration, 'Pre-roll is part of the physical clock, not negative media time.');
if (intent) close(preRoll, intent.preRoll, 'Audio and film must retain the same launch pre-roll');

const sources = new Map(plan.composition.sources.map(source => [source.id, {
  source, path: prepareChamberPath(source.line), physicalSha256: sha(source.line),
}]));
const frameCount = Math.ceil(audio.frames * fps / audio.sampleRate);
const videoDuration = frameCount / fps;
const timestamps = Array.from({length: frameCount}, (_, index) => index / fps);
close(timestamps[0], 0, 'First picture keeps the original flight prelude');
assert.ok(videoDuration >= audio.duration && videoDuration - audio.duration < 1 / fps, 'Only the final still image may extend by less than a frame.');

function sample() {
  const digest = createHash('sha256');
  let pathQueries = 0;
  for (const seconds of timestamps) {
    // This is the same clock consumed by createChamberFilm.render(seconds).
    const panels = chamberFilmFrames(plan, seconds).map(frame => {
      const entry = frame.instance && sources.get(frame.instance.source.id);
      const position = entry && frame.localTime !== null ? chamberPathAt(entry.path, frame.localTime) : null;
      if (position) pathQueries++;
      return {partId: frame.part.id, instanceId: frame.instance?.id ?? null,
        active: frame.active, localTime: frame.localTime, position,
        impacts: frame.impacts.map(impact => ({piece: impact.piece, time: impact.time, index: impact.index}))};
    });
    digest.update(JSON.stringify({seconds, musicalSeconds: seconds - preRoll, panels}));
  }
  return {sampleSha256: digest.digest('hex'), pathQueries};
}
const cpuStart = performance.now();
const repeats = Array.from({length: 3}, sample);
const sampleCpuMs = performance.now() - cpuStart;
assert.ok(repeats.every(result => result.sampleSha256 === repeats[0].sampleSha256), 'Identical plans must request identical recorded poses.');
assert.equal(JSON.stringify(input), inputBefore, 'Historical input changed during sampling.');
assert.equal(JSON.stringify(plan), planBefore, 'Compiled physical plan changed during sampling.');

let encoder = {available: false};
try {
  const version = execFileSync('ffmpeg', ['-version'], {encoding: 'utf8'}).split('\n')[0];
  const available = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], {encoding: 'utf8'});
  encoder = {available: true, version, candidates: ['libx264', 'libvpx-vp9', 'aac', 'libopus'].filter(name => new RegExp(`\\b${name}\\b`).test(available))};
} catch { /* An unavailable encoder is a feasibility boundary, not a fallback movie. */ }

const report = {
  format: 'rail-golf-film-export-feasibility', version: 1,
  sourceSha: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim(),
  authority: 'Deterministic requests to the existing captured-path sampler, with an offline audio receipt. No WebGL pixels, new physics, or encoded audiovisual result.',
  composition: {id: input.id, name: input.name, sha256: sha(inputBefore), parts: plan.composition.parts.length, instances: plan.instances.length},
  audio: {receiptSha256: sha(audio), renderer: audio.renderer, sampleRate: audio.sampleRate, frames: audio.frames,
    duration: audio.duration, physicalDuration: audio.physicalDuration, tail: audio.tail, preRoll,
    attacks: audio.attacks, overlappingAttacks: audio.overlappingAttacks, clippedSamples: audio.clippedSamples},
  clock: {fps, frameCount, firstPhysicalTime: timestamps[0], firstMusicalTime: -preRoll,
    lastPhysicalTime: timestamps.at(-1), videoDuration, finalStillExtension: videoDuration - audio.duration,
    audioFrameZero: 'Physical composition time zero; musical time is physical time minus preRoll.',
    frameRule: 'Frame n requests n / 30 seconds directly; no accumulated render delta or live 100 ms unlock buffer.'},
  sourcePaths: [...sources.values()].map(({source, path, physicalSha256}) => ({id: source.id, instrument: source.line.worldSnapshot.world.name,
    physicalSha256, samples: path.points.length, maxSampleGap: path.maxSampleGap, physicalDuration: path.duration})),
  sampling: {repeatedPasses: repeats.length, ...repeats[0], totalCpuMs: sampleCpuMs, immutableSources: true,
    limitation: 'CPU bookkeeping only. No rendered frame timing, image quality, draw-call, GPU or phone evidence.'},
  encoder,
  result: {renderedFrames: 0, encodedFrames: 0, decodedAudioSamples: null, avSynchronizationVerified: false,
    limitation: 'The research browser cannot initialize WebGL. Encoder availability and clock arithmetic do not establish an audiovisual export.'},
};
const output = outputPath instanceof URL ? outputPath : resolve(outputPath);
await mkdir(output instanceof URL ? new URL('.', output) : dirname(output), {recursive: true});
await writeFile(output, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({report: String(output), framesPlanned: frameCount, renderedFrames: 0, audioSeconds: audio.duration,
  repeatedPoseDigest: repeats[0].sampleSha256, immutableSources: true, encoderAvailable: encoder.available}, null, 2));
