import type {SavedLine} from './shot-library';

export const TIMBER_KEEPS_KEY: string;
export type TimberKeep = {id: string; line: SavedLine; build: string; label: string};
export function createTimberKeeps(host?: {readonly localStorage?: Pick<Storage, 'getItem' | 'setItem'>}): {
  entries(): TimberKeep[];
  warning(): string;
  keep(memory: SavedLine, build: string, label: string): string;
  remove(id: string): void;
};
