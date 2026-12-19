/**
 * Placing a piece by "clicking" a square, and auto-placing a whole army.
 *
 * applyPlacementClick is the single implementation of what a placement click
 * does — including the Herald rule (a Herald clicked on the back rank stands on
 * the pawn rank in front, bumping a pawn already there to the back rank) and
 * its mirror (a pawn clicked in a file where a Herald stands goes to the back
 * rank). The server applies the same rules to the same click, so a plan of
 * clicks made here can be replayed online.
 *
 * planAutoPlacement places a player's remaining pieces on random valid squares.
 */

import type { BoardState, BoardSize, PieceInstance, PlayerColor, Position } from '../types';
import { positionToString } from '../types';
import { PIECE_BY_ID } from '../pieces/pieceDefinitions';
import {
  getPlacementZones,
  getValidPlacementSquares,
  isValidPlacement,
  isHerald,
  getHeraldActualPosition,
  getPawnSwapPosition,
  shouldPawnSwapToBackRank,
} from './placement';

/** One placement click: which piece, and the square clicked. */
export interface PlacementStep {
  pieceId: string;
  position: Position;
}

/**
 * Place `piece` for `color` by clicking `clicked`. Returns the new board, or
 * null if the click is not a legal placement.
 */
export function applyPlacementClick(
  board: BoardState,
  piece: PieceInstance,
  clicked: Position,
  color: PlayerColor,
  boardSize: BoardSize
): BoardState | null {
  const zones = getPlacementZones(boardSize, color);
  if (!isValidPlacement(board, piece, clicked, zones, boardSize)) return null;

  const dims = board.dimensions;
  const rankBased = color !== 'red' && color !== 'blue';
  let actual = clicked;
  let bumped: { piece: PieceInstance; to: Position } | null = null;

  if (isHerald(piece)) {
    actual = getHeraldActualPosition(clicked, color, dims);
    const occupantId = board.positionMap.get(positionToString(actual));
    if (occupantId) {
      const occupant = board.pieces.find((p) => p.id === occupantId);
      const isOwnPawn =
        occupant?.owner === color && PIECE_BY_ID[occupant.typeId]?.tier === 'pawn';
      // Only an own pawn can make way for a Herald (on rank-based sides).
      if (!occupant || !isOwnPawn || !rankBased) return null;
      bumped = { piece: occupant, to: getPawnSwapPosition(actual.file, color, dims) };
      if (board.positionMap.has(positionToString(bumped.to))) return null;
    }
  } else if (
    rankBased &&
    PIECE_BY_ID[piece.typeId]?.tier === 'pawn' &&
    shouldPawnSwapToBackRank(board, clicked.file, color, dims)
  ) {
    actual = getPawnSwapPosition(clicked.file, color, dims);
  }

  if (board.positionMap.has(positionToString(actual)) && !bumped) return null;

  const placed: PieceInstance = { ...piece, position: actual };
  const positionMap = new Map(board.positionMap);
  let pieces = [...board.pieces, placed];

  if (bumped) {
    const { piece: pawn, to } = bumped;
    pieces = pieces.map((p) => (p.id === pawn.id ? { ...p, position: to } : p));
    positionMap.delete(positionToString(pawn.position!));
    positionMap.set(positionToString(to), pawn.id);
  }
  positionMap.set(positionToString(actual), placed.id);

  return { ...board, pieces, positionMap };
}

/**
 * Most constrained first, so nothing is left without a square: Heralds (edge
 * files only), then royalty, then pieces, then pawns (pawns can also use the
 * back-rank square behind a Herald).
 */
function placementPriority(piece: PieceInstance): number {
  if (isHerald(piece)) return 0;
  switch (PIECE_BY_ID[piece.typeId]?.tier) {
    case 'royalty': return 1;
    case 'piece': return 2;
    case 'pawn': return 3;
    default: return 4;
  }
}

/**
 * Plan placements for all of `pieces` (one player's remaining pieces) on
 * random valid squares. Returns the clicks in order and the resulting board.
 * A piece with no valid square left is skipped rather than failing the plan.
 */
export function planAutoPlacement(
  board: BoardState,
  pieces: PieceInstance[],
  color: PlayerColor,
  boardSize: BoardSize,
  rng: () => number = Math.random
): { steps: PlacementStep[]; board: BoardState } {
  const ordered = [...pieces].sort((a, b) => placementPriority(a) - placementPriority(b));
  const zones = getPlacementZones(boardSize, color);
  const steps: PlacementStep[] = [];
  let current = board;

  for (const piece of ordered) {
    const squares = getValidPlacementSquares(current, piece, zones, current.dimensions, boardSize);
    // Try squares in random order until one is accepted.
    const shuffled = [...squares];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    for (const square of shuffled) {
      const next = applyPlacementClick(current, piece, square, color, boardSize);
      if (next) {
        current = next;
        steps.push({ pieceId: piece.id, position: square });
        break;
      }
    }
  }

  return { steps, board: current };
}
