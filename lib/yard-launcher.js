// The public yards each own one Web Audio context. Only their launcher cues
// use this trim, leaving the environment, projectile and music mixes alone.
export const LAUNCHER_GAIN = Math.sqrt(.35);

export function launcherBus(context, destination) {
  const bus = context.createGain();
  bus.gain.value = LAUNCHER_GAIN;
  bus.connect(destination);
  return bus;
}

// Set power cannot change during the hold. Let the latch identify the gesture
// without implying that more time on the button adds power.
export function pressLauncher(mode, tone) {
  tone(54, 92, .16, .025, 'triangle');
  return mode === 'hold';
}

export function configureCharge(oscillator, gain) {
  oscillator.type = 'sawtooth';
  oscillator.frequency.value = 62;
  gain.gain.value = .025;
}

export function updateCharge(oscillator, gain, power, now) {
  if (!Number.isFinite(power)) return;
  const amount = Math.min(1, Math.max(0, power));
  oscillator.frequency.setTargetAtTime(62 + 330 * amount, now, .025);
  gain.gain.setTargetAtTime(.022 + .035 * amount, now, .025);
}

export function releaseLauncher(power, tone, noise) {
  tone(76 + power * 54, 25, .58, .24, 'sawtooth');
  tone(760, 115, .27, .06, 'square');
  noise(.32, .12);
}
