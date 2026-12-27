import { beforeEach, describe, expect, it } from 'vitest';
import { loadRandomArmyOptions, saveRandomArmyOptions } from './randomArmyOptions';

describe('random army options', () => {
  beforeEach(() => localStorage.clear());

  it('are off by default and remembered independently', () => {
    expect(loadRandomArmyOptions()).toEqual({ fillPieces: false, fillPawns: false });
    saveRandomArmyOptions({ fillPieces: false, fillPawns: true });
    expect(loadRandomArmyOptions()).toEqual({ fillPieces: false, fillPawns: true });
  });

  it('fall back to off when the saved value is unreadable', () => {
    saveRandomArmyOptions({ fillPieces: true, fillPawns: true });
    const key = localStorage.key(0)!;
    for (const bad of ['not json', 'null', '"x"']) {
      localStorage.setItem(key, bad);
      expect(loadRandomArmyOptions()).toEqual({ fillPieces: false, fillPawns: false });
    }
  });
});
