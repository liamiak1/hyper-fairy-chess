import { describe, it, expect } from 'vitest';
import { getPieceRightClickAction } from './pieceRightClick';

describe('getPieceRightClickAction', () => {
  it('removes when the piece is in the draft', () => {
    expect(getPieceRightClickAction(1, false)).toBe('remove');
    expect(getPieceRightClickAction(3, false)).toBe('remove');
  });

  it('shows info when the piece is not in the draft', () => {
    expect(getPieceRightClickAction(0, false)).toBe('info');
  });

  it('shows info on shift+right-click even if selected', () => {
    expect(getPieceRightClickAction(2, true)).toBe('info');
  });

  it('shows info when the draft is locked', () => {
    expect(getPieceRightClickAction(2, false, true)).toBe('info');
  });
});
