/**
 * Board utility functions for position manipulation and board state helpers
 */

import type {
  Rank,
  Position,
  BoardDimensions,
  BoardState,
  BoardSize,
  PieceInstance,
  PlayerColor,
} from '../types';
import { positionToString } from '../types';
import { getTopology, isHomeSection, type Step } from './topology';
import { PIECE_BY_ID } from '../pieces/pieceDefinitions';

// =============================================================================
// File/Rank Conversion
// =============================================================================

import { FILES, fileToIndex, indexToFile } from './files';
export { FILES, fileToIndex, indexToFile };

// =============================================================================
// Position Manipulation
// =============================================================================

/**
 * Offset a position by dx (files) and dy (ranks)
 * Returns null if the resulting position would be off the board or in a void square
 */
export function offsetPosition(
  pos: Position,
  dx: number,
  dy: number,
  dimensions: BoardDimensions & { boardSize?: BoardSize }
): Position | null {
  return getTopology(dimensions).offset(pos, dx, dy);
}

/**
 * Move one square in direction (dx, dy), reporting the direction to carry on in.
 *
 * On every rectangular board the direction comes back unchanged, so a sliding
 * piece behaves exactly as it always has. On the folded 3-player board a step
 * through the centre seam flips the direction, and threading that returned
 * direction back in is what keeps a rook going the right way afterwards.
 *
 * Sliding loops should use this rather than calling offsetPosition repeatedly
 * with the original direction.
 */
export function stepPosition(
  pos: Position,
  dx: number,
  dy: number,
  dimensions: BoardDimensions & { boardSize?: BoardSize }
): Step | null {
  return getTopology(dimensions).step(pos, dx, dy);
}

/**
 * A board's geometry: its dimensions together with which board it is.
 *
 * BoardState keeps `dimensions` and `boardSize` as separate fields, but the
 * topology needs both — dimensions alone cannot tell a 12x12 rectangle from the
 * 4-player cross, or a 24x4 rectangle from the folded 3-player board. Every
 * call that used to pass `board.dimensions` should pass this instead.
 *
 * Memoised per board object, so the extra object is allocated once per position
 * rather than once per move generated.
 */
type Geometry = BoardDimensions & { boardSize?: BoardSize; centreAlternate?: boolean };

const geometryCache = new WeakMap<object, Geometry>();

export function geometryOf(board: BoardState): Geometry {
  const cached = geometryCache.get(board);
  if (cached) return cached;
  const geometry: Geometry = { ...board.dimensions, boardSize: board.boardSize };
  if (board.centreAlternate) geometry.centreAlternate = true;
  geometryCache.set(board, geometry);
  return geometry;
}

const alternateCache = new WeakMap<object, BoardState>();

/**
 * On the 3-player board, the same position seen through the other exit from
 * the centre point; null on every other board (and on a view that already is
 * the alternate). Move and attack generation run on both and merge, which is
 * how a diagonal into the centre can come out on either side.
 */
export function withCentreAlternate(board: BoardState): BoardState | null {
  if (board.boardSize !== '3player' || board.centreAlternate) return null;
  let alt = alternateCache.get(board);
  if (!alt) {
    alt = { ...board, centreAlternate: true };
    alternateCache.set(board, alt);
  }
  return alt;
}

/** Merge position lists, dropping duplicates and keeping first-seen order. */
export function unionPositions(a: Position[], b: Position[]): Position[] {
  const seen = new Set(a.map((p) => `${p.file}${p.rank}`));
  const out = [...a];
  for (const p of b) {
    const key = `${p.file}${p.rank}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(p);
    }
  }
  return out;
}

/** True if the square holds a piece that may not be jumped over (the Fool). */
export function isUnjumpable(board: BoardState, pos: Position): boolean {
  const piece = getPieceAt(board, pos);
  if (!piece) return false;
  return PIECE_BY_ID[piece.typeId]?.canBeJumpedOver === false;
}

/**
 * Where a leap of (dx, dy) lands, or null if it leaves the board or is blocked.
 *
 * Leaps jump everything except a Fool. A straight or diagonal leap is blocked
 * by a Fool on any square it passes over. A knight-like leap has two routes
 * (diagonal-then-straight and straight-then-diagonal) and is blocked only if
 * both are.
 */
export function leapDestination(
  board: BoardState,
  pos: Position,
  dx: number,
  dy: number
): Position | null {
  const routes = getTopology(geometryOf(board)).leapRoutes(pos, dx, dy);
  if (routes.length === 0) return null;
  const to = routes[0].to;
  const open = routes.some(
    (r) =>
      r.to.file === to.file &&
      r.to.rank === to.rank &&
      !r.passed.some((sq) => isUnjumpable(board, sq))
  );
  return open ? to : null;
}

/**
 * The square one further on from a square you reached by walking.
 *
 * Pieces that jump a screen or a captured piece — cannon, grasshopper, long
 * leaper, checkers — need the square beyond the one they are looking at. That
 * has to continue in the direction the walk is *now* facing, which on a folded
 * board is not the direction it set off in.
 */
export function stepPositionFrom(
  pos: Position,
  walked: Step | null,
  dimensions: BoardDimensions & { boardSize?: BoardSize }
): Position | null {
  if (!walked) return null;
  const next = getTopology(dimensions).step(pos, walked.dx, walked.dy);
  return next ? next.pos : null;
}

/**
 * Walk square by square in a direction, following the board's topology.
 *
 * Yields each square reached along with the direction to continue in, and stops
 * at the edge of the board. On a folded board the direction changes as the walk
 * passes through a seam, which is exactly what a sliding piece needs; callers
 * that want the square *beyond* the one they are looking at should step from
 * the yielded `dx`/`dy`, not from the direction they started with.
 *
 * `limit` guards against a topology that loops back on itself.
 */
export function* walkDirection(
  pos: Position,
  dx: number,
  dy: number,
  dimensions: BoardDimensions & { boardSize?: BoardSize },
  limit = 64
): Generator<Step> {
  let cursor: Step = { pos, dx, dy };
  for (let i = 0; i < limit; i++) {
    const next = getTopology(dimensions).step(cursor.pos, cursor.dx, cursor.dy);
    if (!next) return;
    yield next;
    cursor = next;
  }
}

/**
 * Check if a position is valid within the given board dimensions
 */
export function isValidPosition(pos: Position, dimensions: BoardDimensions): boolean {
  const fileIndex = fileToIndex(pos.file);
  return (
    fileIndex >= 0 &&
    fileIndex < dimensions.files &&
    pos.rank >= 1 &&
    pos.rank <= dimensions.ranks
  );
}

/**
 * Get the distance between two positions (Chebyshev distance)
 */
export function getDistance(from: Position, to: Position): number {
  const dx = Math.abs(fileToIndex(to.file) - fileToIndex(from.file));
  const dy = Math.abs(to.rank - from.rank);
  return Math.max(dx, dy);
}

/**
 * Check if two positions are adjacent (including diagonally)
 */
export function areAdjacent(a: Position, b: Position): boolean {
  return getDistance(a, b) === 1;
}

// =============================================================================
// Board State Helpers
// =============================================================================

/**
 * Get the piece at a given position, or null if empty
 */
export function getPieceAt(board: BoardState, pos: Position): PieceInstance | null {
  const posKey = positionToString(pos);
  const pieceId = board.positionMap.get(posKey);
  if (!pieceId) return null;
  return board.pieces.find((p) => p.id === pieceId) ?? null;
}

/**
 * Get a piece by its ID
 */
export function getPieceById(board: BoardState, id: string): PieceInstance | null {
  return board.pieces.find((p) => p.id === id) ?? null;
}

/**
 * Get the royal piece (King or king-replacing piece) for a given color
 * Looks for pieces with isRoyal: true (King, Phantom King, Regent)
 */
export function getKing(board: BoardState, color: PlayerColor): PieceInstance | null {
  return board.pieces.find((p) => {
    if (p.owner !== color || p.position === null) return false;
    const pieceType = PIECE_BY_ID[p.typeId];
    return pieceType?.isRoyal === true;
  }) ?? null;
}

/**
 * Get all pieces for a given color that are still on the board
 */
export function getAllPieces(board: BoardState, color: PlayerColor): PieceInstance[] {
  return board.pieces.filter((p) => p.owner === color && p.position !== null);
}

/**
 * Get all pieces of a specific type for a color
 */
export function getPiecesOfType(
  board: BoardState,
  color: PlayerColor,
  typeId: string
): PieceInstance[] {
  return board.pieces.filter(
    (p) => p.owner === color && p.typeId === typeId && p.position !== null
  );
}

/**
 * Check if a square is empty
 */
export function isSquareEmpty(board: BoardState, pos: Position): boolean {
  return getPieceAt(board, pos) === null;
}

/**
 * Check if a square contains an enemy piece
 */
export function hasEnemyPiece(
  board: BoardState,
  pos: Position,
  friendlyColor: PlayerColor
): boolean {
  const piece = getPieceAt(board, pos);
  return piece !== null && piece.owner !== friendlyColor;
}

/**
 * Check if a square contains an enemy piece that CAN be captured
 * (Fool and Jester have canBeCaptured: false)
 */
export function hasCapturableEnemyPiece(
  board: BoardState,
  pos: Position,
  friendlyColor: PlayerColor
): boolean {
  const piece = getPieceAt(board, pos);
  if (!piece || piece.owner === friendlyColor) return false;

  const pieceType = PIECE_BY_ID[piece.typeId];
  return pieceType?.canBeCaptured !== false;
}

/**
 * Check if a square contains a friendly piece
 */
export function hasFriendlyPiece(
  board: BoardState,
  pos: Position,
  friendlyColor: PlayerColor
): boolean {
  const piece = getPieceAt(board, pos);
  return piece !== null && piece.owner === friendlyColor;
}

// =============================================================================
// Board State Manipulation
// =============================================================================

/**
 * Create a position map from a list of pieces
 */
export function createPositionMap(pieces: PieceInstance[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const piece of pieces) {
    if (piece.position) {
      map.set(positionToString(piece.position), piece.id);
    }
  }
  return map;
}

/**
 * Clone a board state (deep copy)
 */
export function cloneBoardState(board: BoardState): BoardState {
  const clonedPieces = board.pieces.map((p) => ({
    ...p,
    position: p.position ? { ...p.position } : null,
  }));

  return {
    dimensions: { ...board.dimensions },
    pieces: clonedPieces,
    positionMap: createPositionMap(clonedPieces),
    // Preserve royalty tracking for Regent logic
    hadMultipleRoyals: board.hadMultipleRoyals
      ? { ...board.hadMultipleRoyals }
      : undefined,
    activePlayers: board.activePlayers ? [...board.activePlayers] : undefined,
    boardSize: board.boardSize,
    lastMovedTypeId: board.lastMovedTypeId,
    enPassantPieceId: board.enPassantPieceId,
  };
}

/**
 * The piece as its moves and captures see it: a Mimic becomes the kind of piece
 * that moved last, and any other piece is itself. In every other way (value,
 * freezing, promotion, castling) a Mimic is still a Mimic.
 */
export function movesAs(board: BoardState, piece: PieceInstance): PieceInstance {
  return piece.typeId === 'mimic' && board.lastMovedTypeId
    ? { ...piece, typeId: board.lastMovedTypeId }
    : piece;
}

/** The board's `lastMovedTypeId` once `piece` has moved */
export function lastMovedAfter(board: BoardState, piece: PieceInstance): string | undefined {
  const { typeId } = movesAs(board, piece);
  return typeId === 'mimic' ? undefined : typeId;
}

/**
 * Create an initial board state with given pieces
 */
export function createBoardState(
  dimensions: BoardDimensions,
  pieces: PieceInstance[]
): BoardState {
  return {
    dimensions,
    pieces,
    positionMap: createPositionMap(pieces),
  };
}

/**
 * Count royalty-tier pieces for a player (Queen, Fairy Queen, Withdrawer, Jester, etc.)
 * Used for Regent logic - Regent gains queen powers when other royalty is captured
 */
export function countRoyaltyTierPieces(pieces: PieceInstance[], color: PlayerColor): number {
  let count = 0;
  for (const piece of pieces) {
    if (piece.owner === color) {
      const pieceType = PIECE_BY_ID[piece.typeId];
      if (pieceType?.tier === 'royalty') {
        count++;
      }
    }
  }
  return count;
}

/**
 * Initialize hadMultipleRoyals tracking based on current pieces
 * Call this at the end of placement phase
 * Tracks royalty-tier pieces (not just isRoyal) for Regent logic
 */
export function initializeRoyalTracking(board: BoardState): BoardState {
  const players = board.activePlayers ?? ['white', 'black'];
  const hadMultipleRoyals: Partial<Record<import('../types').PlayerColor, boolean>> = {};
  for (const color of players) {
    hadMultipleRoyals[color] = countRoyaltyTierPieces(board.pieces, color) > 1;
  }

  return {
    ...board,
    hadMultipleRoyals,
  };
}

/**
 * Update a piece's position in the board state
 * Returns a new board state (immutable update)
 */
export function movePiece(
  board: BoardState,
  pieceId: string,
  newPosition: Position | null
): BoardState {
  const newPieces = board.pieces.map((p) => {
    if (p.id === pieceId) {
      return { ...p, position: newPosition, hasMoved: true };
    }
    return p;
  });

  return {
    ...board,
    pieces: newPieces,
    positionMap: createPositionMap(newPieces),
  };
}

/**
 * Remove a piece from the board (set position to null)
 */
export function removePiece(board: BoardState, pieceId: string): BoardState {
  return movePiece(board, pieceId, null);
}

// =============================================================================
// Direction Vectors
// =============================================================================

export interface DirectionVector {
  dx: number;
  dy: number;
}

export const ORTHOGONAL_DIRECTIONS: DirectionVector[] = [
  { dx: 0, dy: 1 },   // up
  { dx: 0, dy: -1 },  // down
  { dx: 1, dy: 0 },   // right
  { dx: -1, dy: 0 },  // left
];

export const DIAGONAL_DIRECTIONS: DirectionVector[] = [
  { dx: 1, dy: 1 },   // up-right
  { dx: 1, dy: -1 },  // down-right
  { dx: -1, dy: 1 },  // up-left
  { dx: -1, dy: -1 }, // down-left
];

export const ALL_DIRECTIONS: DirectionVector[] = [
  ...ORTHOGONAL_DIRECTIONS,
  ...DIAGONAL_DIRECTIONS,
];

/**
 * Get direction vectors for a slide direction type
 */
export function getDirectionVectors(slideDir: 'orthogonal' | 'diagonal' | 'all'): DirectionVector[] {
  switch (slideDir) {
    case 'orthogonal':
      return ORTHOGONAL_DIRECTIONS;
    case 'diagonal':
      return DIAGONAL_DIRECTIONS;
    case 'all':
      return ALL_DIRECTIONS;
  }
}

// =============================================================================
// Leap Offset Expansion
// =============================================================================

/**
 * Expand a leap offset with symmetry into all actual offsets
 * For example, (2,1) symmetric becomes all 8 knight moves
 */
export function expandLeapOffset(leap: { dx: number; dy: number; symmetric: boolean }): DirectionVector[] {
  if (!leap.symmetric) {
    return [{ dx: leap.dx, dy: leap.dy }];
  }

  const offsets: DirectionVector[] = [];
  const { dx, dy } = leap;

  // Add all sign combinations
  const signs = [1, -1];
  for (const sx of signs) {
    for (const sy of signs) {
      offsets.push({ dx: dx * sx, dy: dy * sy });
      // If dx !== dy, also swap them
      if (dx !== dy) {
        offsets.push({ dx: dy * sx, dy: dx * sy });
      }
    }
  }

  // Remove duplicates (e.g., when dx or dy is 0)
  const seen = new Set<string>();
  return offsets.filter((o) => {
    const key = `${o.dx},${o.dy}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// =============================================================================
// Pawn Helpers
// =============================================================================

/**
 * Which way is "forwards" for this player's pawns.
 *
 * On rectangular boards this depends only on the colour: white and black move
 * vertically, red and blue horizontally.
 *
 * On the folded 3-player board it also depends on WHERE the piece is. All three
 * players advance towards the centre, which is +rank inside their own section;
 * once a pawn has crossed the fold it is in an opponent's section, heading down
 * their ranks towards the back rank it will promote on, so forwards is -rank.
 * A pawn can only ever cross once — after crossing it moves away from the seam
 * — so the section it stands in is enough to say which way it faces.
 *
 * Pass the piece's position and the board geometry to get this right on a
 * folded board; without them it falls back to the colour-only answer.
 */
export function getForwardVector(
  color: PlayerColor,
  pos?: Position,
  geometry?: BoardDimensions & { boardSize?: BoardSize }
): { dx: number; dy: number } {
  if (geometry?.boardSize === '3player' && pos) {
    return isHomeSection(pos, color) ? { dx: 0, dy: 1 } : { dx: 0, dy: -1 };
  }

  switch (color) {
    case 'white': return { dx: 0, dy: 1 };
    case 'black': return { dx: 0, dy: -1 };
    case 'red':   return { dx: 1, dy: 0 };
    case 'blue':  return { dx: -1, dy: 0 };
  }
}

/**
 * Get the forward direction for a player color (2-player helper, kept for backward compat)
 * Returns ±1 (dy) for white/black, and ±1 (dx) for red/blue mapped to dy
 */
export function getPawnDirection(
  color: PlayerColor,
  pos?: Position,
  geometry?: BoardDimensions & { boardSize?: BoardSize }
): number {
  const { dx, dy } = getForwardVector(color, pos, geometry);
  return dy !== 0 ? dy : dx;
}

/**
 * Check if a position is a void (corner) square on the 4-player board.
 * The 4-player board is a 12×12 cross with 2×2 corners cut out.
 */
export function isVoidSquare(pos: Position, boardSize: BoardSize): boolean {
  if (boardSize !== '4player') return false;
  const fi = fileToIndex(pos.file) + 1; // 1-indexed
  const r = pos.rank;
  return (fi <= 2 || fi >= 11) && (r <= 2 || r >= 11);
}

/**
 * Get the starting rank for pawns of a given color
 */
export function getPawnStartRank(color: PlayerColor): Rank {
  return color === 'white' ? 2 : 7;
}

/**
 * Get the promotion rank for a given color (white/black only; use isOnPromotionLine for 4-player)
 */
export function getPromotionRank(color: PlayerColor, dimensions: BoardDimensions): Rank {
  return color === 'white' ? (dimensions.ranks as Rank) : 1;
}

/**
 * Check if a pawn can double-move from its current position
 * For white/black: checks rank-based start zone.
 * For red/blue: checks file-based start zone.
 */
export function canPawnDoubleMove(
  piece: PieceInstance,
  color: PlayerColor,
  dimensions?: BoardDimensions & { boardSize?: BoardSize }
): boolean {
  if (!piece.position) return false;
  if (piece.hasMoved) return false;

  if ((dimensions as { boardSize?: BoardSize } | undefined)?.boardSize === '3player') {
    return isInPawnStartZone(piece, color, dimensions!);
  }

  if (color === 'red' || color === 'blue') {
    if (!dimensions) return false;
    return isInPawnStartZone(piece, color, dimensions);
  }

  // White/Black (vertical pawns) - classic rank check
  if (color === 'white') {
    return piece.position.rank <= 2;
  } else {
    return piece.position.rank >= 7;
  }
}

// =============================================================================
// Castling Helpers
// =============================================================================

/**
 * Get the home rank for a player
 */
export function getHomeRank(color: PlayerColor): Rank {
  return color === 'white' ? 1 : 8;
}

/**
 * Get the opponent's color (2-player)
 */
export function getOpponentColor(color: PlayerColor): PlayerColor {
  return color === 'white' ? 'black' : 'white';
}

/**
 * Get all opponent colors for a player (supports 4-player via activePlayers on board)
 */
export function getOpponentColors(board: BoardState, color: PlayerColor): PlayerColor[] {
  const players = board.activePlayers ?? ['white', 'black'];
  return players.filter(p => p !== color);
}

// =============================================================================
// Player Elimination (3- and 4-player)
// =============================================================================

/**
 * The players still in the game.
 *
 * `activePlayers` is the single source of truth for who is still playing.
 * A board without it is a classic 2-player game.
 */
export function getActivePlayers(board: BoardState): PlayerColor[] {
  return board.activePlayers ?? ['white', 'black'];
}

/**
 * Is this player still in the game?
 *
 * An eliminated player's pieces stay on the board as neutral obstacles: they
 * never move, never give check, and can be captured by any survivor for
 * Victory Points. Everything that makes them inert derives from this check
 * rather than from a flag on the pieces, so there is nothing to keep in sync.
 */
export function isPlayerActive(board: BoardState, color: PlayerColor): boolean {
  return getActivePlayers(board).includes(color);
}

/**
 * Remove a player from the game, leaving their pieces on the board.
 *
 * No-op if they are already out. Returns the same board reference when
 * nothing changes so callers can cheaply detect "did anyone get eliminated".
 */
export function eliminatePlayer(board: BoardState, color: PlayerColor): BoardState {
  const players = getActivePlayers(board);
  if (!players.includes(color)) return board;
  return { ...board, activePlayers: players.filter(p => p !== color) };
}

/**
 * Check if a pawn-type piece is in its starting zone (for double-move eligibility).
 * Supports all 4 player colors.
 */
export function isInPawnStartZone(
  piece: PieceInstance,
  color: PlayerColor,
  dimensions: BoardDimensions & { boardSize?: BoardSize }
): boolean {
  if (!piece.position || piece.hasMoved) return false;

  // 3-player: pawns start on rank 2 of their own section and advance inwards.
  // A pawn that has crossed the fold is never on its starting square again.
  if ((dimensions as { boardSize?: BoardSize }).boardSize === '3player') {
    return isHomeSection(piece.position, color) && piece.position.rank <= 2;
  }

  const fi = fileToIndex(piece.position.file) + 1; // 1-indexed
  switch (color) {
    case 'white': return piece.position.rank <= 2;
    case 'black': return piece.position.rank >= dimensions.ranks - 1;
    case 'red':   return fi <= 2;
    case 'blue':  return fi >= dimensions.files - 1;
  }
}

/**
 * Check if a position is on the promotion line for a given color.
 * Supports all 4 player colors.
 */
export function isOnPromotionLine(
  pos: Position,
  color: PlayerColor,
  dimensions: BoardDimensions & { boardSize?: BoardSize }
): boolean {
  // 3-player: promote on an OPPONENT's back rank, reached by crossing the fold
  // and walking down their section. Rank 1 of your own section is where your
  // pieces started, and is behind your pawns, not in front of them.
  if ((dimensions as { boardSize?: BoardSize }).boardSize === '3player') {
    return pos.rank === 1 && !isHomeSection(pos, color);
  }

  const fi = fileToIndex(pos.file) + 1; // 1-indexed
  switch (color) {
    case 'white': return pos.rank === dimensions.ranks;
    case 'black': return pos.rank === 1;
    case 'red':   return fi === dimensions.files;
    case 'blue':  return fi === 1;
  }
}

// =============================================================================
// Capture Type Helpers
// =============================================================================

/**
 * Check if a piece can capture by displacement (landing on enemy piece)
 * Pieces with special capture types (coordinator, boxer, withdrawal, thief, long-leap, none)
 * cannot capture by displacement - they have other capture mechanics
 */
export function canCaptureByDisplacement(piece: PieceInstance): boolean {
  const pieceType = PIECE_BY_ID[piece.typeId];
  if (!pieceType) return false;

  // These capture types cannot capture by landing on pieces
  const nonDisplacementCaptures = ['coordinator', 'boxer', 'withdrawal', 'thief', 'long-leap', 'none'];
  return !nonDisplacementCaptures.includes(pieceType.captureType);
}

// =============================================================================
// Position Hashing (for threefold repetition detection)
// =============================================================================

/**
 * Create a unique hash string for a board position.
 * Used for threefold repetition detection.
 *
 * The hash includes:
 * - All piece positions and types (sorted for consistency)
 * - Current turn
 * - Castling rights (which castle-capable pieces haven't moved)
 * - En passant target square
 */
export function hashPosition(
  board: BoardState,
  currentTurn: PlayerColor,
  enPassantTarget: Position | null
): string {
  const parts: string[] = [];

  // Sort pieces by position for consistent hashing
  const sortedPieces = board.pieces
    .filter(p => p.position !== null)
    .sort((a, b) => {
      const posA = positionToString(a.position!);
      const posB = positionToString(b.position!);
      return posA.localeCompare(posB);
    });

  // Add each piece: position:type:owner:hasMoved(for castling pieces)
  for (const piece of sortedPieces) {
    const pieceType = PIECE_BY_ID[piece.typeId];
    const pos = positionToString(piece.position!);

    // Include hasMoved for pieces that can castle (affects castling rights)
    if (pieceType?.canCastle) {
      parts.push(`${pos}:${piece.typeId}:${piece.owner}:${piece.hasMoved ? 'm' : 'u'}`);
    } else {
      parts.push(`${pos}:${piece.typeId}:${piece.owner}`);
    }
  }

  // What a Mimic can do depends on the last piece moved
  if (board.lastMovedTypeId && sortedPieces.some((p) => p.typeId === 'mimic')) {
    parts.push(`mimic:${board.lastMovedTypeId}`);
  }

  // Add current turn
  parts.push(`turn:${currentTurn}`);

  // Add en passant target (only if it exists and is capturable)
  if (enPassantTarget) {
    parts.push(`ep:${positionToString(enPassantTarget)}`);
  }

  return parts.join('|');
}
