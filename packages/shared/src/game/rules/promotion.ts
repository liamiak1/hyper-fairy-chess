/**
 * Pawn promotion handling
 */

import type {
  Position,
  BoardDimensions,
  BoardSize,
  PieceInstance,
  PieceType,
  GameState,
} from '../types';
import { PIECE_BY_ID, ALL_PIECES } from '../pieces/pieceDefinitions';
import { getPromotionRank, isOnPromotionLine } from '../board/boardUtils';

// =============================================================================
// Promotion Detection
// =============================================================================

/**
 * Check if a move is a promotion move.
 *
 * Pass the board geometry (`geometryOf(board)`), not bare `board.dimensions`:
 * the dimensions alone can't tell the folded 3-player board from a plain 24x4
 * rectangle, and on that board pawns promote on an opponent's back rank, not
 * on the far rank of the grid (which is the centre of the board).
 */
export function isPromotionMove(
  piece: PieceInstance,
  pieceType: PieceType,
  to: Position,
  geometry: BoardDimensions & { boardSize?: BoardSize }
): boolean {
  // Only pawn-type pieces can promote
  if (!isPawnType(pieceType)) return false;

  // 3-player (any colour) and red/blue use the general promotion-line rule
  if (
    geometry.boardSize === '3player' ||
    piece.owner === 'red' ||
    piece.owner === 'blue'
  ) {
    return isOnPromotionLine(to, piece.owner, geometry);
  }

  // White/Black: check promotion rank
  const promotionRank = getPromotionRank(piece.owner, geometry);
  return to.rank === promotionRank;
}

/**
 * Check if a piece type is a pawn (can promote)
 */
export function isPawnType(pieceType: PieceType): boolean {
  // Pieces with pawn-forward movement are pawn types
  return (
    pieceType.movement.special.includes('pawn-forward') ||
    pieceType.movement.special.includes('shogi-pawn') ||
    pieceType.movement.special.includes('berolina') ||
    pieceType.movement.special.includes('peasant-diagonal') ||
    pieceType.movement.special.includes('checkers-forward') ||
    pieceType.movement.special.includes('lance') ||
    pieceType.movement.special.includes('silver-general')
  );
}

// =============================================================================
// Promotion Options
// =============================================================================

/**
 * Get available promotion options for standard chess
 */
export function getStandardPromotionOptions(): PieceType[] {
  return [
    PIECE_BY_ID['queen'],
    PIECE_BY_ID['rook'],
    PIECE_BY_ID['bishop'],
    PIECE_BY_ID['knight'],
  ].filter((p): p is PieceType => p !== undefined);
}

/**
 * Get available promotion options for Hyper Fairy Chess
 * Promote to any capturing piece/royalty in the game (excludes Kings, non-capturing pieces, and pawns)
 */
export function getPromotionOptions(gameState: GameState): PieceType[] {
  // Get all piece types currently in the game
  const pieceTypesInGame = new Set<string>();

  for (const piece of gameState.board.pieces) {
    pieceTypesInGame.add(piece.typeId);
  }

  // Filter to capturing pieces only
  return ALL_PIECES.filter((pt) => {
    // Must be in the current game
    if (!pieceTypesInGame.has(pt.id)) return false;

    // Exclude pawn-tier pieces (can't promote to another pawn)
    if (pt.tier === 'pawn') return false;

    // Exclude kings (royal mandatory pieces)
    if (pt.isRoyal && pt.isMandatory) return false;

    // Exclude king-replacing pieces (Regent, Phantom King)
    if (pt.replacesKing) return false;

    // Exclude non-capturing pieces (Immobilizer, Herald, Inquisitor, Jester)
    if (pt.captureType === 'none') return false;

    return true;
  });
}

/** Pieces that always promote to one particular piece: from id -> to id */
const FIXED_PROMOTIONS: Record<string, string> = {
  fool: 'jester',
  checker: 'checker-king',
  'shogi-pawn': 'tokin',
  'silver-general': 'promoted-silver',
  lance: 'promoted-lance',
};

/**
 * Player-facing text saying what a pawn-tier piece does when it promotes.
 * Null for pieces where promotion isn't relevant (non-pawns, and pieces that
 * are themselves the result of a promotion).
 */
export function getPromotionDescription(pieceType: PieceType): string | null {
  if (pieceType.tier !== 'pawn' || pieceType.promotionOnly) return null;
  if (!isPawnType(pieceType)) return 'Does not promote.';

  const target = PIECE_BY_ID[FIXED_PROMOTIONS[pieceType.id]];
  if (target) {
    // "Promoted Lance. Moves like..." -> "Moves like..."
    const effect = target.description?.replace(/^Promoted [^.]*\. /, '');
    return `On the last rank, promotes to ${target.name}${effect ? `: ${effect}` : '.'}`;
  }
  return 'On the last rank, promotes to any capturing piece or royalty that started in this game, except Kings and their replacements.';
}

/** A piece's description, including what it promotes to if it is a pawn. */
export function getFullDescription(pieceType: PieceType): string {
  return [
    pieceType.description,
    getPromotionDescription(pieceType),
    `From: ${pieceType.origin}`,
  ].filter(Boolean).join('\n');
}

/**
 * Get promotion options for a specific piece type.
 * Some pieces promote to one fixed piece (see FIXED_PROMOTIONS).
 */
export function getPromotionOptionsForPiece(
  pieceType: PieceType,
  gameState: GameState
): PieceType[] {
  const fixedTarget = PIECE_BY_ID[FIXED_PROMOTIONS[pieceType.id]];
  if (fixedTarget) return [fixedTarget];

  // Use game-aware promotion options (fairy pieces in current game)
  const options = getPromotionOptions(gameState);

  // If no fairy pieces available, fall back to standard options
  if (options.length === 0) {
    return getStandardPromotionOptions();
  }

  return options;
}

// =============================================================================
// Promotion Validation
// =============================================================================

/**
 * Check if a promotion piece type is valid
 */
export function isValidPromotionChoice(
  pieceType: PieceType,
  promotionTypeId: string,
  currentGameState: GameState
): boolean {
  const options = getPromotionOptionsForPiece(pieceType, currentGameState);
  return options.some((opt) => opt.id === promotionTypeId);
}

/**
 * Get the default promotion piece (Queen for standard chess)
 */
export function getDefaultPromotionPiece(): PieceType {
  return PIECE_BY_ID['queen']!;
}
