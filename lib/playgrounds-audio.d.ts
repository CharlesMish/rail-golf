export type PlaygroundAudio = {
  /** Mute stops active sources; enabling permits only future events. */
  setEnabled(enabled: boolean): void;
  routeSound?(output:import('./scene-audio').SceneOutput):void;
  context?():AudioContext|null;
  stop?():void;
  /** Call synchronously from a player gesture; false means audio is unavailable. */
  unlock(): boolean;
  chargeStart(mode?: 'hold' | 'set'): void;
  chargeUpdate(value: number): void;
  chargeStop(): void;
  launch(power?: number): void;
  /** Actual physical impact only. Speed is in m/s, preferably normal impact speed. */
  contact(impact: { speed: number; ground?: boolean }): void;
  terminal(reason: string): void;
  dispose(): void;
};
export function createPlaygroundAudio(options?: {publicYard?: boolean}): PlaygroundAudio & { context(): AudioContext | null };
