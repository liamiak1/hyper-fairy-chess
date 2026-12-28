/**
 * Check detection and legal move filtering
 */

import type { Position, BoardState, PieceInstance, PlayerColor, Rank } from '../types';
import { positionToString } from '../types';
import { PIECE_BY_ID } from '../pieces/pieceDefinitions';
import {
  getKing,
  getAllPieces,
  cloneBoardState,
  createPositionMap,
  getOpponentColor,
  getOpponentColors,
  getPieceAt,
  hasCapturableEnemyPiece,
  isPlayerActive,
  isSquareEmpty,
  isVoidSquare,
  lastMovedAfter,
  movesAs,
  withCentreAlternate,
} from '../board/boardUtils';
import {
  getAttackedSquares,
  getChameleonCapturePositions,
  generatePseudoLegalMoves,
} from '../board/moveGeneration';
import type { Capture, Jump } from '../board/specialCaptures';
import {
  capturesInclude,
  chameleonJumps,
  checkersDirections,
  checkersJumps,
  getBoxerCaptures,
  getCoordinatorCaptures,
  getThiefCapture,
  getWithdrawerCapture,
  longLeapJumps,
} from '../board/specialCaptures';
import { FILES } from '../board/files';
import { updateFrozenStates } from './freeze';

// =============================================================================
// Special Capture Threat Detection
// =============================================================================

/**
 * The board with something to capture on `targetPos`, seen from `attacker`.
 * Asking about an empty square (as castling does) means "could a piece standing
 * here be captured?", so a stand-in is put there. Null if the square holds a
 * piece the attacker can't capture.
 */
function boardWithTarget(
  board: BoardState,
  attacker: PieceInstance,
  targetPos: Position
): BoardState | null {
  if (hasCapturableEnemyPiece(board, targetPos, attacker.owner)) return board;
  if (!isSquareEmpty(board, targetPos)) return null;

  const standIn: PieceInstance = {
    id: 'check-detection-stand-in',
    typeId: 'pawn',
    owner: getOpponentColors(board, attacker.owner)[0] ?? getOpponentColor(attacker.owner),
    position: targetPos,
    hasMoved: true,
    isFrozen: false,
  };
  const positionMap = new Map(board.positionMap);
  positionMap.set(positionToString(targetPos), standIn.id);
  return { ...board, pieces: [...board.pieces, standIn], positionMap };
}

/**
 * Check if a piece with special capture can threaten the target position.
 *
 * Asks the capture rules themselves what each move would take, so a King is in
 * check exactly when it could be captured.
 */
function canSpecialCaptureThreaten(
  board: BoardState,
  actualPiece: PieceInstance,
  targetPos: Position
): boolean {
  const piece = movesAs(board, actualPiece);
  const captureType = PIECE_BY_ID[piece.typeId]?.captureType;
  if (!captureType || !SPECIAL_CAPTURE_TYPES.has(captureType)) return false;
  if (!piece.position || piece.isFrozen || !isPlayerActive(board, piece.owner)) return false;

  const from = piece.position;
  const { owner } = piece;
  const view = boardWithTarget(board, piece, targetPos);
  if (!view) return false;

  const jumpsOver = (jumps: Jump[]) => jumps.some((j) => capturesInclude(j.captured, targetPos));
  const someMove = (captures: (to: Position) => (Capture | null)[]) =>
    generatePseudoLegalMoves(view, piece, null).some((to) =>
      capturesInclude(captures(to), targetPos)
    );

  switch (captureType) {
    case 'coordinator':
      return someMove((to) => getCoordinatorCaptures(view, owner, to));
    case 'boxer':
      return someMove((to) => getBoxerCaptures(view, owner, to));
    case 'withdrawal':
      return someMove((to) => [getWithdrawerCapture(view, owner, from, to)]);
    case 'thief':
      return someMove((to) => [getThiefCapture(view, owner, from, to)]);
    case 'long-leap':
      return jumpsOver(longLeapJumps(view, from, owner));
    case 'checkers':
      return jumpsOver(checkersJumps(view, from, owner, checkersDirections(view, piece, from)));
    case 'chameleon':
      return canChameleonThreaten(board, piece, from, targetPos);
    default:
      return false;
  }
}

const SPECIAL_CAPTURE_TYPES = new Set([
  'coordinator', 'boxer', 'withdrawal', 'thief', 'long-leap', 'checkers', 'chameleon',
]);

/**
 * How the Chameleon captures depends on what it is capturing, so it threatens
 * only occupied squares.
 */
function canChameleonThreaten(
  board: BoardState,
  chameleon: PieceInstance,
  from: Position,
  targetPos: Position
): boolean {
  const target = getPieceAt(board, targetPos);
  if (!target || !PIECE_BY_ID[target.typeId]?.canBeCaptured) return false;
  const targetType = PIECE_BY_ID[movesAs(board, target).typeId];
  if (!targetType) return false;

  const alt = withCentreAlternate(board);
  for (const view of alt ? [board, alt] : [board]) {
    const landings = getChameleonCapturePositions(view, chameleon, target, targetType);
    if (landings.some((pos) => positionToString(pos) === positionToString(targetPos))) return true;
  }
  return chameleonJumps(board, from, chameleon.owner).some((j) =>
    capturesInclude(j.captured, targetPos)
  );
}

// =============================================================================
// Check Detection
// =============================================================================

/**
 * Check if one piece attacks a square, by standard or special capture
 */
function attacksSquare(board: BoardState, piece: PieceInstance, pos: Position): boolean {
  const targetKey = positionToString(pos);
  return (
    getAttackedSquares(board, piece).some((sq) => positionToString(sq) === targetKey) ||
    canSpecialCaptureThreaten(board, piece, pos)
  );
}

/**
 * Empty squares where this piece could capture an enemy standing there, for
 * pieces that don't simply capture where they move (Pawns, Cannons, ...).
 * Empty for pieces whose moves already show it, and for a Chameleon, whose
 * captures depend on what the enemy piece is.
 */
export function getCaptureSquares(board: BoardState, actualPiece: PieceInstance): Position[] {
  const piece = movesAs(board, actualPiece);
  const captureType = PIECE_BY_ID[piece.typeId]?.captureType;
  if (captureType === 'chameleon') return [];

  const captures: Position[] = [];
  for (const file of FILES.slice(0, board.dimensions.files)) {
    for (let rank = 1; rank <= board.dimensions.ranks; rank++) {
      const pos: Position = { file, rank: rank as Rank };
      if (board.boardSize && isVoidSquare(pos, board.boardSize)) continue;
      if (!isSquareEmpty(board, pos)) continue;
      const occupied = boardWithTarget(board, piece, pos);
      if (occupied && attacksSquare(occupied, piece, pos)) captures.push(pos);
    }
  }

  // Jumpers and the like don't land on what they take, even if the squares match
  if (captureType !== 'standard') return captures;

  const moves = generatePseudoLegalMoves(board, piece, null).filter((pos) => isSquareEmpty(board, pos));
  const moveKeys = new Set(moves.map(positionToString));
  const sameAsMoves =
    captures.length === moveKeys.size && captures.every((pos) => moveKeys.has(positionToString(pos)));
  return sameAsMoves ? [] : captures;
}

/**
 * Squares of friendly pieces this piece defends: if an enemy captured there,
 * this piece could capture back. Kings and uncapturable pieces need no defence.
 * Empty for a Chameleon, whose captures depend on what the enemy piece is.
 */
export function getDefendedSquares(board: BoardState, piece: PieceInstance): Position[] {
  if (PIECE_BY_ID[movesAs(board, piece).typeId]?.captureType === 'chameleon') return [];

  return getAllPieces(board, piece.owner).flatMap((friend) => {
    const type = PIECE_BY_ID[friend.typeId];
    if (friend.id === piece.id || !friend.position || !type?.canBeCaptured || type.isRoyal) return [];

    const pieces = board.pieces.filter((p) => p.id !== friend.id);
    const emptied = { ...board, pieces, positionMap: createPositionMap(pieces) };
    const afterCapture = boardWithTarget(emptied, piece, friend.position);
    return afterCapture && attacksSquare(afterCapture, piece, friend.position) ? [friend.position] : [];
  });
}

/**
 * Check if a square is attacked by any piece of the given color
 * Includes both standard attacks and special capture mechanics
 */
export function isSquareAttacked(
  board: BoardState,
  pos: Position,
  byColor: PlayerColor
): boolean {
  return getAllPieces(board, byColor).some((piece) => attacksSquare(board, piece, pos));
}

/**
 * Check if the king of the given color is in check
 * Supports both 2-player and 4-player (via board.activePlayers)
 */
export function isInCheck(board: BoardState, color: PlayerColor): boolean {
  const king = getKing(board, color);
  if (!king || !king.position) return false;

  const opponents = getOpponentColors(board, color);
  return opponents.some(opp => isSquareAttacked(board, king.position!, opp));
}

/**
 * Get all pieces that are attacking the king
 * Includes both standard attackers and pieces with special capture mechanics
 */
export function getAttackers(
  board: BoardState,
  targetPos: Position,
  byColor: PlayerColor
): PieceInstance[] {
  return getAllPieces(board, byColor).filter((piece) => attacksSquare(board, piece, targetPos));
}

// =============================================================================
// Move Simulation
// =============================================================================

/**
 * Simulate a move on the board and return the resulting board state
 * Used for checking if a move would leave the king in check
 */
export function simulateMove(
  board: BoardState,
  piece: PieceInstance,
  to: Position,
  capturePosition?: Position
): BoardState {
  // Clone the board
  const newBoard = cloneBoardState(board);
  newBoard.lastMovedTypeId = lastMovedAfter(board, piece);

  // Find the piece in the cloned board
  const pieceIndex = newBoard.pieces.findIndex((p) => p.id === piece.id);
  if (pieceIndex === -1) return newBoard;

  // Get the original position of the moving piece
  const fromPosition = piece.position;

  // Handle capture at the destination (or en passant capture position)
  const capturePos = capturePosition || to;
  const captureKey = positionToString(capturePos);
  const targetPieceId = newBoard.positionMap.get(captureKey);

  if (targetPieceId && targetPieceId !== piece.id) {
    const targetIndex = newBoard.pieces.findIndex((p) => p.id === targetPieceId);
    if (targetIndex !== -1) {
      const targetPiece = newBoard.pieces[targetIndex];
      const pieceType = PIECE_BY_ID[movesAs(board, piece).typeId];

      // Check if this is a swap move (piece has swap-adjacent and target is friendly)
      const isSwapMove = pieceType?.movement.special.includes('swap-adjacent') &&
                         targetPiece.owner === piece.owner &&
                         fromPosition !== null;

      if (isSwapMove) {
        // Swap: move the target piece to the moving piece's original position
        newBoard.pieces[targetIndex] = {
          ...targetPiece,
          position: fromPosition,
        };
      } else {
        // Capture: remove the target piece from the board
        newBoard.pieces[targetIndex] = {
          ...targetPiece,
          position: null,
        };
      }
    }
  }

  // Move the piece
  newBoard.pieces[pieceIndex] = {
    ...newBoard.pieces[pieceIndex],
    position: to,
    hasMoved: true,
  };

  // Rebuild position map
  newBoard.positionMap = createPositionMap(newBoard.pieces);

  // Update frozen states after the move
  return updateFrozenStates(newBoard);
}

// =============================================================================
// Legal Move Filtering
// =============================================================================

/**
 * Check if a move would leave the player's king in check
 */
export function wouldBeInCheck(
  board: BoardState,
  piece: PieceInstance,
  to: Position,
  capturePosition?: Position
): boolean {
  const simulatedBoard = simulateMove(board, piece, to, capturePosition);
  return isInCheck(simulatedBoard, piece.owner);
}

/**
 * Filter pseudo-legal moves to only include legal moves
 * A move is legal if it doesn't leave the player's own king in check
 */
export function filterLegalMoves(
  board: BoardState,
  piece: PieceInstance,
  moves: Position[],
  enPassantTarget: Position | null
): Position[] {
  const pieceType = PIECE_BY_ID[movesAs(board, piece).typeId];

  return moves.filter((move) => {
    // For en passant, the capture position is different from the move position
    let capturePosition: Position | undefined;

    if (
      enPassantTarget &&
      move.file === enPassantTarget.file &&
      move.rank === enPassantTarget.rank &&
      pieceType?.movement.special.includes('pawn-capture-diagonal')
    ) {
      // En passant: the captured pawn is on the same file but different rank
      const direction = piece.owner === 'white' ? 1 : -1;
      capturePosition = {
        file: enPassantTarget.file,
        rank: (enPassantTarget.rank - direction) as Rank,
      };
    }

    return !wouldBeInCheck(board, piece, move, capturePosition);
  });
}

/**
 * Generate all legal moves for a piece
 * Combines move generation with legal move filtering
 */
export function generateLegalMoves(
  board: BoardState,
  piece: PieceInstance,
  enPassantTarget: Position | null
): Position[] {
  const pseudoLegalMoves = generatePseudoLegalMoves(board, piece, enPassantTarget);
  return filterLegalMoves(board, piece, pseudoLegalMoves, enPassantTarget);
}

// =============================================================================
// Check State Utilities
// =============================================================================

/**
 * Determine if a player has any legal moves
 */
export function hasAnyLegalMoves(
  board: BoardState,
  color: PlayerColor,
  enPassantTarget: Position | null
): boolean {
  const pieces = getAllPieces(board, color);

  for (const piece of pieces) {
    const legalMoves = generateLegalMoves(board, piece, enPassantTarget);
    if (legalMoves.length > 0) {
      return true;
    }
  }

  return false;
}

/**
 * Get all legal moves for all pieces of a color
 * Returns a map of piece ID to legal moves
 */
export function getAllLegalMoves(
  board: BoardState,
  color: PlayerColor,
  enPassantTarget: Position | null
): Map<string, Position[]> {
  const allMoves = new Map<string, Position[]>();
  const pieces = getAllPieces(board, color);

  for (const piece of pieces) {
    const legalMoves = generateLegalMoves(board, piece, enPassantTarget);
    if (legalMoves.length > 0) {
      allMoves.set(piece.id, legalMoves);
    }
  }

  return allMoves;
}
