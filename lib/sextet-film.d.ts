import type {Arrangement} from './sextet-arrangement';
export type Prints = Record<string, unknown>;
export function loadPrints(signal: AbortSignal): Promise<Prints>;
export function createPrint(
  canvas: HTMLCanvasElement,
  assets: Prints,
  arrangement: Arrangement,
): {canvas: HTMLCanvasElement; draw(t: number): void};
