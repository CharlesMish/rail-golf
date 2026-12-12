import type { GameCard } from '@/lib/line-lab';
export function courtyardWriter(
  cards: readonly GameCard[],
  progressKey: string,
  libraryKey: string,
  host?: { localStorage: Pick<Storage,'getItem'|'setItem'> },
): (key: string, text: string) => void;
