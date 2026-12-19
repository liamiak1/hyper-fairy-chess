/**
 * Decides what right-clicking a piece in a draft/army-builder list does.
 *
 * - Right-click on a piece already in the draft removes one copy.
 * - Right-click on a piece not in the draft shows its info popup.
 * - Shift+right-click always shows the info popup.
 * - When the draft is locked, nothing can be removed, so info is shown.
 */
export type PieceRightClickAction = 'remove' | 'info';

export function getPieceRightClickAction(
  countInDraft: number,
  shiftKey: boolean,
  locked = false
): PieceRightClickAction {
  if (shiftKey || locked || countInDraft <= 0) return 'info';
  return 'remove';
}
