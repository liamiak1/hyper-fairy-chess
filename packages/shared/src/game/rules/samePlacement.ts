/**
 * Giving other players the same placement as someone who has already placed
 * their army: each piece goes on the matching square of its own side (mirrored
 * for black, the same local square of the section on the 3-player board, and
 * turned to face the middle for red and blue on the 4-player one).
 */

import type { BoardSize, BoardState, PlayerColor, Position } from '../types';
import { positionToString } from '../types';
import { createPositionMap } from '../board/boardUtils';
import type { PieceInstance } from '../types';
import type { PlacementState } from './placement';
import { getPiecesToPlace, getPlacementColors, getPlacementZones } from './placement';

/** Do two armies consist of exactly the same pieces? */
export function isSameArmy(a: { typeId: string }[], b: { typeId: string }[]): boolean {
  const key = (army: { typeId: string }[]) => army.map((p) => p.typeId).sort().join(',');
  return key(a) === key(b);
}

/** The square on `to`'s side that matches `position` on `from`'s side. */
export function getMatchingSquare(
  position: Position,
  from: PlayerColor,
  to: PlayerColor,
  boardSize: BoardSize
): Position | null {
  // Every side's zones are listed in the same order.
  const index = getPlacementZones(boardSize, from).findIndex(
    (z) => positionToString(z.position) === positionToString(position)
  );
  return getPlacementZones(boardSize, to)[index]?.position ?? null;
}

/**
 * Place all of `to`'s army exactly as `from`'s stands on the board. `remaining`
 * are the pieces `to` has yet to place; any already placed are moved to match.
 * Returns null if the armies differ, since then there is no "same" placement.
 */
export function copyPlacement(
  board: BoardState,
  from: PlayerColor,
  to: PlayerColor,
  remaining: PieceInstance[],
  boardSize: BoardSize
): BoardState | null {
  const model = board.pieces.filter((p) => p.owner === from && p.position);
  const army = [...board.pieces.filter((p) => p.owner === to), ...remaining];
  if (from === to || !isSameArmy(model, army)) return null;

  const placed: PieceInstance[] = [];
  for (const { typeId, position } of model) {
    const square = getMatchingSquare(position!, from, to, boardSize);
    if (!square) return null;
    const [piece] = army.splice(army.findIndex((p) => p.typeId === typeId), 1);
    placed.push({ ...piece, position: square });
  }

  const pieces = [...board.pieces.filter((p) => p.owner !== to), ...placed];
  return { ...board, pieces, positionMap: createPositionMap(pieces) };
}

/** Players still placing who could be given the same placement as `from`. */
export function getSamePlacementRecipients(
  board: BoardState,
  state: PlacementState,
  from: PlayerColor,
  boardSize: BoardSize
): PlayerColor[] {
  return getPlacementColors(state).filter((color) => {
    const remaining = getPiecesToPlace(state, color);
    return remaining.length > 0 && copyPlacement(board, from, color, remaining, boardSize) !== null;
  });
}
