// Adapted from CharlesMish/hatchery e85d89827280af7e728bd9718422465188668290.
// Fixed Husk Clap patch; no genome interpreter, feedback, pitch contour or vibrato.
// Deterministic noise offset and complete graph cleanup are adapter changes.
const SAT = (() => {
    const n = 257;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * 2 - 1;
        curve[i] = Math.tanh(x * 1.55) / Math.tanh(1.55);
    }
    return curve;
})();
// One second of white noise, generated once per sample rate and copied (natively)
// into one AudioBuffer per context. Voices start it at a random offset so
// overlapping notes don't share the same noise and comb-filter each other.
const noiseData = new Map();
const noiseBuffers = new WeakMap();
function noiseBuffer(ctx) {
    const cached = noiseBuffers.get(ctx);
    if (cached)
        return cached;
    const length = Math.max(1, Math.floor(ctx.sampleRate));
    let data = noiseData.get(length);
    if (!data) {
        data = new Float32Array(length);
        let x = 123456789;
        for (let i = 0; i < length; i++) {
            x = (Math.imul(1103515245, x) + 12345) >>> 0;
            data[i] = (x / 4294967296) * 2 - 1;
        }
        noiseData.set(length, data);
    }
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    noiseBuffers.set(ctx, buffer);
    return buffer;
}
const midiHz = midi => 440 * 2 ** ((midi - 69) / 12);
export const HUSK_CLAP = {
    "carrierRatio": 1,
    "modRatio": 1,
    "modIndex": 0.043232407393164696,
    "fmBloom": 0,
    "fmBloomTime": 0.12671552489198792,
    "feedback": 0,
    "cutoff": 1920.332655244132,
    "resonance": 6.911124148594798,
    "filterMode": "bandpass",
    "filterTrack": 0.3,
    "filterSweep": 1.768,
    "filterSweepTime": 0.03158024517224801,
    "noiseColor": 1248.9995996796797,
    "noiseBed": 0.009570608074076302,
    "noiseHit": 0.72,
    "noiseHitDecay": 0.04460773162856365,
    "noiseHitColor": 5669.257018567631,
    "attack": 0.004,
    "decay": 0.14124540328892138,
    "sustain": 0,
    "release": 0.09952679263837431,
    "pitchSemis": 0,
    "pitchTime": 0.0970090509866036,
    "pitchCurve": 0.3,
    "vibratoRate": 1.008580582138695,
    "vibratoDepth": 0
};
export function scheduleVoice(ctx, destination, _genome, midi, time, gate, trim, 
/** Seconds into the shared noise loop; null = pinned zero in this fixed acoustic adapter. */
noiseOffset = null, 
/** 0..1. Below 1 a note is quieter and a little less bright (less FM depth). */
velocity = 1) {
    const p = HUSK_CLAP;
    const graph = [];
    const tracked = node => { graph.push(node); return node; };
    const vel = Math.min(1, Math.max(0, Number.isFinite(velocity) ? velocity : 1));
    // Gentle curves: velocity 0.5 is about -8 dB and keeps ~78 % of its FM depth.
    const velGain = 0.12 + 0.88 * Math.pow(vel, 1.6);
    const velFm = 0.55 + 0.45 * vel;
    const noteHz = midiHz(midi);
    const ratio = Math.pow(2, ((midi - 60) / 12) * p.filterTrack);
    const cutoff = Math.min(14000, Math.max(48, p.cutoff * ratio));
    const startCut = Math.min(15000, cutoff * Math.pow(2, p.filterSweep));
    const modHz = Math.max(1, noteHz * p.modRatio);
    const carHz = Math.max(1, noteHz * p.carrierRatio);
    const A = p.attack;
    const D = p.decay;
    const S = p.sustain;
    const R = p.release;
    const stopAt = time + Math.max(gate, 0.02) + R + 0.06;
    const carrier = tracked(ctx.createOscillator());
    carrier.type = "sine";
    carrier.frequency.setValueAtTime(carHz, time);
    const mod = tracked(ctx.createOscillator());
    mod.type = "sine";
    mod.frequency.setValueAtTime(modHz, time);
    const modGain = tracked(ctx.createGain());
    const peakDev = Math.max(0, (p.modIndex + p.fmBloom) * modHz * velFm);
    const restDev = Math.max(0, p.modIndex * modHz * velFm);
    if (peakDev < 0.5 && restDev < 0.5) {
        modGain.gain.setValueAtTime(peakDev, time);
    }
    else {
        modGain.gain.setValueAtTime(Math.max(peakDev, 0.5), time);
        modGain.gain.exponentialRampToValueAtTime(Math.max(restDev, 0.5), time + Math.max(0.02, p.fmBloomTime));
    }
    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    const stops = [carrier, mod];
    const filter = tracked(ctx.createBiquadFilter());
    filter.type = p.filterMode;
    const q = p.filterMode === "bandpass" ? Math.max(1.35, p.resonance) : p.resonance;
    filter.Q.setValueAtTime(q, time);
    filter.frequency.setValueAtTime(Math.max(40, startCut), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, cutoff), time + Math.max(0.02, p.filterSweepTime));
    carrier.connect(filter);
    const useBed = p.noiseBed > 0.004;
    const useHit = p.noiseHit > 0.008;
    let noise = null;
    if (useBed || useHit) {
        noise = tracked(ctx.createBufferSource());
        noise.buffer = noiseBuffer(ctx);
        noise.loop = true;
        stops.push(noise);
    }
    if (noise && useBed) {
        const bedFilter = tracked(ctx.createBiquadFilter());
        bedFilter.type = "bandpass";
        bedFilter.frequency.setValueAtTime(p.noiseColor, time);
        bedFilter.Q.setValueAtTime(0.7, time);
        const bed = tracked(ctx.createGain());
        bed.gain.setValueAtTime(p.noiseBed, time);
        noise.connect(bedFilter);
        bedFilter.connect(bed);
        bed.connect(filter);
    }
    const amp = tracked(ctx.createGain());
    scheduleAmp(amp.gain, time, A, D, S, R, gate);
    filter.connect(amp);
    const shaper = tracked(ctx.createWaveShaper());
    shaper.curve = SAT;
    shaper.oversample = "2x";
    amp.connect(shaper);
    if (noise && useHit) {
        // The chiff has its own short envelope and joins *after* the amp envelope,
        // so a slow-attack voice still gets its onset click (it used to be swallowed
        // by the amp ramp). 1.5 ms linear fade-in avoids a hard step. It still goes
        // through the shaper and `out`, so measureTrim levels it with the body.
        const hitFilter = tracked(ctx.createBiquadFilter());
        hitFilter.type = "bandpass";
        hitFilter.frequency.setValueAtTime(p.noiseHitColor, time);
        hitFilter.Q.setValueAtTime(0.85, time);
        const hit = tracked(ctx.createGain());
        const hitPeak = time + 0.0015;
        const hitEnd = time + Math.min(p.noiseHitDecay, Math.max(gate, 0.02) + R);
        hit.gain.setValueAtTime(0, time);
        hit.gain.linearRampToValueAtTime(Math.max(0.0008, p.noiseHit), hitPeak);
        hit.gain.exponentialRampToValueAtTime(0.0008, Math.max(hitPeak + 0.012, hitEnd));
        hit.gain.linearRampToValueAtTime(0, Math.max(hitPeak + 0.012, hitEnd) + 0.005);
        noise.connect(hitFilter);
        hitFilter.connect(hit);
        hit.connect(shaper);
    }
    const out = tracked(ctx.createGain());
    out.gain.setValueAtTime(Math.max(0, trim * velGain), time);
    shaper.connect(out);
    out.connect(destination);
    carrier.start(time);
    mod.start(time);
    carrier.stop(stopAt);
    mod.stop(stopAt);
    if (noise) {
        const dur = noise.buffer?.duration ?? 1;
        noise.start(time, (noiseOffset ?? 0) % dur);
        noise.stop(stopAt);
    }
    // Remove completed graphs from the master bus, including feedback loops.
    let remaining = stops.length;
    let cleaned = false;
    const disconnects = graph.map(node => node.disconnect.bind(node));
    const cleanup = () => {if (cleaned) return; cleaned = true; disconnects.forEach(fn => fn());};
    for (const source of stops) source.disconnect = cleanup;
    for (const source of stops)
        source.addEventListener("ended", () => { if (--remaining === 0)
            cleanup(); }, { once: true });
    return stops;
}
function scheduleAmp(param, time, attack, decay, sustain, release, gate) {
    const floor = 0.0008;
    const held = Math.max(floor, sustain);
    const rel = time + Math.max(gate, 0.02);
    const atk = time + Math.max(attack, 0.004);
    const relEnd = rel + Math.max(release, 0.02);
    param.setValueAtTime(floor, time);
    if (rel <= atk) {
        const u = Math.max(0.04, (rel - time) / Math.max(attack, 0.004));
        param.exponentialRampToValueAtTime(Math.max(floor, Math.min(1, u)), rel);
        param.exponentialRampToValueAtTime(floor, relEnd);
        return;
    }
    param.exponentialRampToValueAtTime(1, atk);
    const dec = atk + Math.max(decay, 0.01);
    if (rel > dec + 0.005) {
        param.exponentialRampToValueAtTime(held, dec);
        param.setValueAtTime(held, rel);
    }
    else if (rel > atk + 0.005) {
        const u = (rel - atk) / Math.max(decay, 0.01);
        const level = Math.max(floor, 1 + (held - 1) * Math.min(1, u));
        param.exponentialRampToValueAtTime(level, rel);
    }
    param.exponentialRampToValueAtTime(floor, relEnd);
}
