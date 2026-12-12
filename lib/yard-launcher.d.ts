export const LAUNCHER_GAIN: number;
export function launcherBus(context: BaseAudioContext, destination: AudioNode): GainNode;
export type Tone = (start: number, end: number, seconds: number, level: number, type: OscillatorType) => void;
export function pressLauncher(mode: 'hold' | 'set', tone: Tone): boolean;
export function configureCharge(oscillator: OscillatorNode, gain: GainNode): void;
export function updateCharge(oscillator: OscillatorNode, gain: GainNode, power: number, now: number): void;
export function releaseLauncher(power: number, tone: Tone, noise: (duration: number, level: number) => void): void;
