/**
 * Captures that don't happen by landing on the captured piece: jumping over it
 * (Long Leaper, Checkers), moving away from it (Withdrawer), stopping beside or
 * before it (Boxer, Thief), or lining up with the King (Coordinator) — and the
 * Chameleon, which borrows each of these against its own kind.
 *
 * This is the single source of truth: move generation, move execution and
 * check detection all use it, so they cannot disagree. Everything walks the
 * board's topology step by step, because file/rank arithmetic is wrong across
 * the fold of the 3-player board.
 */

import type { BoardState, PieceInstance, PlayerColor, Position } from '../types';
import { positionToString } from '../types';
import { PIECE_BY_ID } from '../pieces/pieceDefinitions';
import type { Step } from './topology';
import {
  ALL_DIRECTIONS,
  geometryOf,
  getDirectionVectors,
  getForwardVector,
  getKing,
  getPieceAt,
  hasCapturableEnemyPiece,
  movesAs,
  hasFriendlyPiece,
  isSquareEmpty,
  stepPosition,
  walkDirection,
  withCentreAlternate,
} from './boardUtils';

export interface Capture {
  pieceId: string;
  position: Position;
}

/** A move by jumping: where it ends, and everything jumped on the way. */
export interface Jump {
  to: Position;
  captured: Capture[];
}

type Direction = { dx: number; dy: number };

const samePosition = (a: Position, b: Position) => a.file === b.file && a.rank === b.rank;

/** 3-player: a diagonal into the centre point can come out on either side. */
function bothExits(board: BoardState): BoardState[] {
  const alt = withCentreAlternate(board);
  return alt ? [board, alt] : [board];
}

function captureAt(board: BoardState, pos: Position, owner: PlayerColor): Capture | null {
  if (!hasCapturableEnemyPiece(board, pos, owner)) return null;
  return { pieceId: getPieceAt(board, pos)!.id, position: pos };
}

function captureTypeOf(board: BoardState, capture: Capture): string | undefined {
  const piece = getPieceAt(board, capture.position);
  return piece ? PIECE_BY_ID[movesAs(board, piece).typeId]?.captureType : undefined;
}

// =============================================================================
// Jumping over pieces
// =============================================================================

/**
 * Every square a Long Leaper can reach: it slides like a Queen, and may jump an
 * enemy with an empty square right behind it, any number of times in one line.
 */
export function longLeapJumps(board: BoardState, from: Position, owner: PlayerColor): Jump[] {
  const jumps: Jump[] = [];

  for (const view of bothExits(board)) {
    for (const dir of ALL_DIRECTIONS) {
      const captured: Capture[] = [];
      for (const step of walkDirection(from, dir.dx, dir.dy, geometryOf(view))) {
        if (isSquareEmpty(view, step.pos)) {
          jumps.push({ to: step.pos, captured: [...captured] });
          continue;
        }
        const capture = captureAt(view, step.pos, owner);
        if (!capture || captured.some((c) => c.pieceId === capture.pieceId)) break;
        const landing = stepPosition(step.pos, step.dx, step.dy, geometryOf(view));
        if (!landing || !isSquareEmpty(view, landing.pos)) break;
        captured.push(capture);
      }
    }
  }
  return jumps;
}

/**
 * Every square reachable by checkers-style jumps: over an adjacent diagonal
 * enemy to the empty square behind it, then onwards from there, turning freely
 * among the allowed directions. No piece is jumped twice.
 */
export function checkersJumps(
  board: BoardState,
  from: Position,
  owner: PlayerColor,
  directions: Direction[]
): Jump[] {
  const jumps: Jump[] = [];

  for (const view of bothExits(board)) {
    const geometry = geometryOf(view);
    const explore = (pos: Position, dirs: Direction[], captured: Capture[]) => {
      for (const dir of dirs) {
        const over = stepPosition(pos, dir.dx, dir.dy, geometry);
        const capture = over && captureAt(view, over.pos, owner);
        if (!over || !capture || captured.some((c) => c.pieceId === capture.pieceId)) continue;
        const landing = stepPosition(over.pos, over.dx, over.dy, geometry);
        if (!landing || !isSquareEmpty(view, landing.pos)) continue;

        const chain = [...captured, capture];
        jumps.push({ to: landing.pos, captured: chain });
        // Past the 3-player fold every direction points the other way.
        const crossed = Boolean(over.crossed) !== Boolean(landing.crossed);
        explore(landing.pos, crossed ? dirs.map((d) => ({ dx: -d.dx, dy: -d.dy })) : dirs, chain);
      }
    };
    explore(from, directions, []);
  }
  return jumps;
}

/** Directions a Checkers piece may jump in: forwards only, or any for a Checker King. */
export function checkersDirections(board: BoardState, piece: PieceInstance, from: Position): Direction[] {
  if (PIECE_BY_ID[movesAs(board, piece).typeId]?.movement.special.includes('checkers-king')) {
    return getDirectionVectors('diagonal');
  }
  const { dx, dy } = getForwardVector(piece.owner, from, geometryOf(board));
  return dy !== 0
    ? [{ dx: -1, dy }, { dx: 1, dy }]
    : [{ dx, dy: -1 }, { dx, dy: 1 }];
}

/** Chameleon jumps: long leaps over a Long Leaper, or checkers jumps over a Checker. */
export function chameleonJumps(board: BoardState, from: Position, owner: PlayerColor): Jump[] {
  const involving = (jumps: Jump[], captureType: string) =>
    jumps.filter((j) => j.captured.some((c) => captureTypeOf(board, c) === captureType));
  return [
    ...involving(longLeapJumps(board, from, owner), 'long-leap'),
    ...involving(checkersJumps(board, from, owner, getDirectionVectors('diagonal')), 'checkers'),
  ];
}

/** What is captured by jumping to `to`. If several routes lead there, the one capturing most. */
function capturesTo(jumps: Jump[], to: Position): Capture[] {
  let best: Capture[] = [];
  for (const jump of jumps) {
    if (samePosition(jump.to, to) && jump.captured.length > best.length) best = jump.captured;
  }
  return best;
}

export function getLongLeaperCaptures(
  board: BoardState,
  longLeaperColor: PlayerColor,
  from: Position,
  to: Position
): Capture[] {
  return capturesTo(longLeapJumps(board, from, longLeaperColor), to);
}

export function getCheckersCaptures(
  board: BoardState,
  piece: PieceInstance,
  from: Position,
  to: Position
): Capture[] {
  return capturesTo(checkersJumps(board, from, piece.owner, checkersDirections(board, piece, from)), to);
}

// =============================================================================
// Moving in line with a piece
// =============================================================================

interface Line {
  view: BoardState;
  start: Direction; // direction of the first step
  end: Step; // arrival, and the direction to carry on in
  length: number;
  clear: boolean; // nothing in between
}

/** Every straight line from one square to another, unobstructed ones first. */
function linesBetween(board: BoardState, from: Position, to: Position): Line[] {
  const lines: Line[] = [];
  for (const view of bothExits(board)) {
    for (const start of ALL_DIRECTIONS) {
      let clear = true;
      let length = 0;
      for (const step of walkDirection(from, start.dx, start.dy, geometryOf(view))) {
        length++;
        if (samePosition(step.pos, to)) {
          lines.push({ view, start, end: step, length, clear });
          break;
        }
        if (!isSquareEmpty(view, step.pos)) clear = false;
      }
    }
  }
  return lines.sort((a, b) => Number(b.clear) - Number(a.clear));
}

/** Withdrawer: captures the piece directly behind it as it moves away. */
export function getWithdrawerCapture(
  board: BoardState,
  withdrawerColor: PlayerColor,
  from: Position,
  to: Position
): Capture | null {
  for (const { view, start } of linesBetween(board, from, to)) {
    const behind = stepPosition(from, -start.dx, -start.dy, geometryOf(view));
    const capture = behind && captureAt(view, behind.pos, withdrawerColor);
    if (capture) return capture;
  }
  return null;
}

/** Thief: leaps two squares and captures the piece on the next square along. */
export function getThiefCapture(
  board: BoardState,
  thiefColor: PlayerColor,
  from: Position,
  to: Position
): Capture | null {
  for (const { view, end, length } of linesBetween(board, from, to)) {
    if (length !== 2) continue;
    const beyond = stepPosition(end.pos, end.dx, end.dy, geometryOf(view));
    const capture = beyond && captureAt(view, beyond.pos, thiefColor);
    if (capture) return capture;
  }
  return null;
}

// =============================================================================
// Captures decided by where the piece stops
// =============================================================================

/** Boxer: captures orthogonal neighbours that have a friendly piece on their far side. */
export function getBoxerCaptures(
  board: BoardState,
  boxerColor: PlayerColor,
  boxerNewPos: Position
): Capture[] {
  const captures: Capture[] = [];
  for (const dir of getDirectionVectors('orthogonal')) {
    const beside = stepPosition(boxerNewPos, dir.dx, dir.dy, geometryOf(board));
    const capture = beside && captureAt(board, beside.pos, boxerColor);
    if (!beside || !capture) continue;
    const farSide = stepPosition(beside.pos, beside.dx, beside.dy, geometryOf(board));
    if (farSide && hasFriendlyPiece(board, farSide.pos, boxerColor)) captures.push(capture);
  }
  return captures;
}

/** Coordinator: captures at (King's file, its rank) and (its file, King's rank). */
export function getCoordinatorCaptures(
  board: BoardState,
  coordinatorColor: PlayerColor,
  coordinatorNewPos: Position
): Capture[] {
  const king = getKing(board, coordinatorColor);
  if (!king?.position) return [];

  const corners: Position[] = [
    { file: king.position.file, rank: coordinatorNewPos.rank },
    { file: coordinatorNewPos.file, rank: king.position.rank },
  ];
  const captures: Capture[] = [];
  for (const corner of corners) {
    const capture = captureAt(board, corner, coordinatorColor);
    if (capture && !captures.some((c) => c.pieceId === capture.pieceId)) captures.push(capture);
  }
  return captures;
}

// =============================================================================
// Chameleon
// =============================================================================

/**
 * Captures the Chameleon makes using a borrowed special method, or undefined if
 * the move is an ordinary one (capturing, if at all, by landing on the piece).
 */
export function getChameleonCaptures(
  board: BoardState,
  chameleon: PieceInstance,
  from: Position,
  to: Position
): Capture[] | undefined {
  const { owner } = chameleon;
  const only = (captures: Capture[], captureType: string) =>
    captures.filter((c) => captureTypeOf(board, c) === captureType);

  const coordinators = only(getCoordinatorCaptures(board, owner, to), 'coordinator');
  if (coordinators.length > 0) return coordinators;

  const boxers = only(getBoxerCaptures(board, owner, to), 'boxer');
  if (boxers.length > 0) return boxers;

  const withdrawn = getWithdrawerCapture(board, owner, from, to);
  if (withdrawn && captureTypeOf(board, withdrawn) === 'withdrawal') return [withdrawn];

  const jumped = capturesTo(chameleonJumps(board, from, owner), to);
  return jumped.length > 0 ? jumped : undefined;
}

/** Does any of these captures take the piece on `pos`? */
export function capturesInclude(captures: (Capture | null)[] | undefined, pos: Position): boolean {
  const key = positionToString(pos);
  return captures?.some((c) => c !== null && positionToString(c.position) === key) ?? false;
}
