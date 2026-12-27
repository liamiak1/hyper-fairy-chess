/** Remembers the Random Army tick boxes between drafts and visits. */

import type { RandomDraftOptions } from '@hyper-fairy-chess/shared';

const KEY = 'hyper-fairy-chess-random-army';

export function loadRandomArmyOptions(): Required<RandomDraftOptions> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { fillPieces: saved?.fillPieces === true, fillPawns: saved?.fillPawns === true };
  } catch {
    return { fillPieces: false, fillPawns: false };
  }
}

export function saveRandomArmyOptions(options: Required<RandomDraftOptions>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(options));
  } catch {
    // Storage blocked or full: the choice just isn't remembered
  }
}
