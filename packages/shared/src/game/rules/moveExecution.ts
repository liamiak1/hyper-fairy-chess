/**
 * Move execution - applies moves to game state
 */

import type {
  Position,
  BoardState,
  GameState,
  PieceInstance,
  Move,
  PlayerColor,
  SpecialMovement,
  File,
  Rank,
} from '../types';
import { TURN_ORDER } from '../types';
import { PIECE_BY_ID } from '../pieces/pieceDefinitions';
import {
  cloneBoardState,
  createPositionMap,
  getPieceAt,
  getPieceById,
  getOpponentColor,
  fileToIndex,
  indexToFile,
  hashPosition,
  lastMovedAfter,
  movesAs,
  geometryOf,
} from '../board/boardUtils';
import {
  getBoxerCaptures,
  getChameleonCaptures,
  getCheckersCaptures,
  getCoordinatorCaptures,
  getLongLeaperCaptures,
  getThiefCapture,
  getWithdrawerCapture,
} from '../board/specialCaptures';
import { getEnPassantCapture } from '../board/moveGeneration';
import { isCastlingMove } from './castling';
import { isInCheck } from './checkDetection';
import { isPromotionMove } from './promotion';
import { updateFrozenStates } from './freeze';
import { resolveTurnTransition } from './gameEndDetection';
import { THREE_PLAYER_SEATS } from '../board/topology';

// =============================================================================
// Move Creation
// =============================================================================

/**
 * Create a Move object from move parameters
 */
export function createMove(
  board: BoardState,
  piece: PieceInstance,
  from: Position,
  to: Position,
  options: {
    isCastling?: boolean;
    castlingRookId?: string;
    castlingRookFrom?: Position;
    castlingRookTo?: Position;
    isEnPassant?: boolean;
    capturePosition?: Position;
    isPromotion?: boolean;
    promotionPieceType?: string;
    additionalCaptures?: { pieceId: string; position: Position }[];
    isSwap?: boolean;
    swapPieceId?: string;
  } = {}
): Move {
  const capturedPiece = options.capturePosition
    ? getPieceAt(board, options.capturePosition)
    : getPieceAt(board, to);

  const pieceType = PIECE_BY_ID[piece.typeId];

  // Count total captures for notation
  const hasCapture = !!capturedPiece || !!(options.additionalCaptures && options.additionalCaptures.length > 0);

  return {
    pieceId: piece.id,
    from,
    to,
    capturedPieceId: capturedPiece?.id ?? null,
    capturePosition: capturedPiece ? (options.capturePosition ?? to) : null,
    additionalCaptures: options.additionalCaptures,
    isCastling: options.isCastling ?? false,
    castlingRookId: options.castlingRookId ?? null,
    castlingRookFrom: options.castlingRookFrom ?? null,
    castlingRookTo: options.castlingRookTo ?? null,
    isEnPassant: options.isEnPassant ?? false,
    isPromotion: options.isPromotion ?? false,
    promotionPieceType: options.promotionPieceType ?? null,
    isSwap: options.isSwap,
    swapPieceId: options.swapPieceId,
    notation: generateNotation(pieceType?.symbol ?? '?', from, to, hasCapture, options),
  };
}

/**
 * Generate algebraic notation for a move
 */
function generateNotation(
  symbol: string,
  from: Position,
  to: Position,
  isCapture: boolean,
  options: {
    isCastling?: boolean;
    isPromotion?: boolean;
    promotionPieceType?: string;
  }
): string {
  // Castling notation
  if (options.isCastling) {
    const dx = fileToIndex(to.file) - fileToIndex(from.file);
    return dx > 0 ? 'O-O' : 'O-O-O';
  }

  let notation = '';

  // Piece symbol (except pawns)
  if (symbol !== 'P') {
    notation += symbol;
  }

  // Capture symbol
  if (isCapture) {
    if (symbol === 'P') {
      notation += from.file;
    }
    notation += 'x';
  }

  // Destination
  notation += `${to.file}${to.rank}`;

  // Promotion
  if (options.isPromotion && options.promotionPieceType) {
    const promoType = PIECE_BY_ID[options.promotionPieceType];
    notation += `=${promoType?.symbol ?? '?'}`;
  }

  return notation;
}

// =============================================================================
// Move Execution
// =============================================================================

/**
 * Execute a move and return the new game state
 */
export function executeMove(gameState: GameState, move: Move): GameState {
  const newBoard = cloneBoardState(gameState.board);
  const piece = getPieceById(newBoard, move.pieceId);

  if (!piece) {
    throw new Error(`Piece not found: ${move.pieceId}`);
  }

  // A Mimic moves as whatever moved before it
  const movedType = PIECE_BY_ID[movesAs(gameState.board, piece).typeId];
  newBoard.lastMovedTypeId = lastMovedAfter(gameState.board, piece);

  // Handle capture
  if (move.capturedPieceId) {
    const capturedIndex = newBoard.pieces.findIndex((p) => p.id === move.capturedPieceId);
    if (capturedIndex !== -1) {
      newBoard.pieces[capturedIndex] = {
        ...newBoard.pieces[capturedIndex],
        position: null,
      };
    }
  }

  // Handle additional captures (Coordinator, Boxer)
  if (move.additionalCaptures) {
    for (const capture of move.additionalCaptures) {
      const capturedIndex = newBoard.pieces.findIndex((p) => p.id === capture.pieceId);
      if (capturedIndex !== -1) {
        newBoard.pieces[capturedIndex] = {
          ...newBoard.pieces[capturedIndex],
          position: null,
        };
      }
    }
  }

  // Move the piece
  const pieceIndex = newBoard.pieces.findIndex((p) => p.id === move.pieceId);
  if (pieceIndex !== -1) {
    newBoard.pieces[pieceIndex] = {
      ...newBoard.pieces[pieceIndex],
      position: move.to,
      hasMoved: true,
    };
  }

  // Handle castling - move the rook
  if (move.isCastling && move.castlingRookId && move.castlingRookTo) {
    const rookIndex = newBoard.pieces.findIndex((p) => p.id === move.castlingRookId);
    if (rookIndex !== -1) {
      newBoard.pieces[rookIndex] = {
        ...newBoard.pieces[rookIndex],
        position: move.castlingRookTo,
        hasMoved: true,
      };
    }
  }

  // Handle swap - move the swapped piece to the original position
  if (move.isSwap && move.swapPieceId) {
    const swapIndex = newBoard.pieces.findIndex((p) => p.id === move.swapPieceId);
    if (swapIndex !== -1) {
      newBoard.pieces[swapIndex] = {
        ...newBoard.pieces[swapIndex],
        position: move.from,
        hasMoved: true,
      };
    }
  }

  // Handle promotion - replace pawn with promoted piece
  if (move.isPromotion && move.promotionPieceType) {
    const promoIndex = newBoard.pieces.findIndex((p) => p.id === move.pieceId);
    if (promoIndex !== -1) {
      newBoard.pieces[promoIndex] = {
        ...newBoard.pieces[promoIndex],
        typeId: move.promotionPieceType,
      };
    }
  }

  // Rebuild position map
  newBoard.positionMap = createPositionMap(newBoard.pieces);

  // Update frozen states for all pieces
  const boardWithFrozen = updateFrozenStates(newBoard);

  // Calculate new en passant target
  let enPassantTarget: Position | null = null;
  const pieceType = PIECE_BY_ID[piece.typeId];

  // A Pawn's or Peasant's double move leaves it open to capture on the square between
  const doubleMovers: SpecialMovement[] = ['pawn-forward', 'peasant-diagonal'];
  if (doubleMovers.some((special) => movedType?.movement.special.includes(special))) {
    const dx = fileToIndex(move.to.file) - fileToIndex(move.from.file);
    const dy = move.to.rank - move.from.rank;
    if (Math.abs(dy) === 2 && (dx === 0 || Math.abs(dx) === 2)) {
      enPassantTarget = {
        file: indexToFile(fileToIndex(move.from.file) + dx / 2)!,
        rank: (move.from.rank + dy / 2) as Rank,
      };
    }
  }
  boardWithFrozen.enPassantPieceId = enPassantTarget ? piece.id : undefined;

  // Switch turn — supports both 2-player and 3-/4-player
  let nextTurn: PlayerColor;
  const activePlayers = boardWithFrozen.activePlayers;
  if (activePlayers && activePlayers.length > 2) {
    // Multiplayer: cycle through TURN_ORDER skipping eliminated players
    const currentIdx = TURN_ORDER.indexOf(gameState.currentTurn);
    let nextIdx = (currentIdx + 1) % TURN_ORDER.length;
    while (!activePlayers.includes(TURN_ORDER[nextIdx])) {
      nextIdx = (nextIdx + 1) % TURN_ORDER.length;
    }
    nextTurn = TURN_ORDER[nextIdx];
  } else {
    nextTurn = getOpponentColor(gameState.currentTurn);
  }

  // Update halfmove clock for 50-move rule
  // Reset to 0 if pawn moved or any capture occurred, otherwise increment
  const isPawnMove = pieceType?.tier === 'pawn';
  const hasCapture = move.capturedPieceId !== null ||
    (move.additionalCaptures && move.additionalCaptures.length > 0);
  const newHalfmoveClock = (isPawnMove || hasCapture) ? 0 : gameState.halfmoveClock + 1;

  const movedState: GameState = {
    ...gameState,
    board: boardWithFrozen,
    currentTurn: nextTurn,
    enPassantTarget,
    inCheck: null,
    moveHistory: [...gameState.moveHistory, move],
    halfmoveClock: newHalfmoveClock,
  };

  // In 3-/4-player games, step past anyone who cannot move: a checkmated
  // player is eliminated (their pieces stay on as neutral obstacles), and a
  // stalemated player is skipped and may rejoin once someone frees them.
  // No-op in 2-player games, where checkmate and stalemate end the game.
  const resolved = resolveTurnTransition(movedState);
  const finalTurn = resolved.currentTurn;
  const finalBoard = resolved.board;

  // Increment turn number when play comes back round to the first player still
  // in the game (which is not necessarily white, once white has been knocked out)
  const remaining = finalBoard.activePlayers ?? ['white', 'black'];
  const leadPlayer = TURN_ORDER.find(c => remaining.includes(c)) ?? 'white';
  const newTurnNumber =
    finalTurn === leadPlayer ? gameState.turnNumber + 1 : gameState.turnNumber;

  // Check if the player to move is now in check
  const inCheck = isInCheck(finalBoard, finalTurn) ? finalTurn : null;

  // Calculate position hash for threefold repetition detection
  const positionHash = hashPosition(finalBoard, finalTurn, enPassantTarget);
  const newPositionHistory = [...gameState.positionHistory, positionHash];

  return {
    ...resolved,
    turnNumber: newTurnNumber,
    inCheck,
    positionHistory: newPositionHistory,
  };
}

// =============================================================================
// Move Preparation
// =============================================================================

/**
 * Prepare a move from user input (from position to position)
 * Handles special move detection (castling, en passant, promotion)
 */
export function prepareMoveFromPositions(
  gameState: GameState,
  piece: PieceInstance,
  from: Position,
  to: Position,
  promotionPieceType?: string
): Move | null {
  if (!piece.position) return null;

  const pieceType = PIECE_BY_ID[piece.typeId];
  const movedType = PIECE_BY_ID[movesAs(gameState.board, piece).typeId];
  if (!pieceType || !movedType) return null;

  // Check for castling
  if (pieceType.isRoyal) {
    const castling = isCastlingMove(piece, to, gameState.board);
    if (castling) {
      return createMove(gameState.board, piece, from, to, {
        isCastling: true,
        castlingRookId: castling.rookId,
        castlingRookFrom: castling.rookFrom,
        castlingRookTo: castling.rookTo,
      });
    }
  }

  // Check for en passant
  const capturePosition =
    getEnPassantCapture(gameState.board, piece, to, gameState.enPassantTarget) ?? undefined;

  // Check for promotion
  const isPawnPromotion = isPromotionMove(piece, pieceType, to, geometryOf(gameState.board));

  // Check for swap move (Phantom King, Chamberlain)
  let isSwap = false;
  let swapPieceId: string | undefined;

  if (movedType.movement.special.some((s) => s === 'swap-adjacent' || s === 'swap-king')) {
    const targetPiece = getPieceAt(gameState.board, to);
    if (targetPiece && targetPiece.owner === piece.owner) {
      isSwap = true;
      swapPieceId = targetPiece.id;
    }
  }

  // Check for special captures (Coordinator, Withdrawer, etc.)
  let additionalCaptures: { pieceId: string; position: Position }[] | undefined;

  if (movedType.captureType === 'coordinator') {
    const coordCaptures = getCoordinatorCaptures(gameState.board, piece.owner, to);
    if (coordCaptures.length > 0) {
      additionalCaptures = coordCaptures;
    }
  } else if (movedType.captureType === 'withdrawal') {
    const withdrawCapture = getWithdrawerCapture(gameState.board, piece.owner, from, to);
    if (withdrawCapture) {
      additionalCaptures = [withdrawCapture];
    }
  } else if (movedType.captureType === 'boxer') {
    const boxerCaptures = getBoxerCaptures(gameState.board, piece.owner, to);
    if (boxerCaptures.length > 0) {
      additionalCaptures = boxerCaptures;
    }
  } else if (movedType.captureType === 'thief') {
    const thiefCapture = getThiefCapture(gameState.board, piece.owner, from, to);
    if (thiefCapture) {
      additionalCaptures = [thiefCapture];
    }
  } else if (movedType.captureType === 'long-leap') {
    const longLeapCaptures = getLongLeaperCaptures(gameState.board, piece.owner, from, to);
    if (longLeapCaptures.length > 0) {
      additionalCaptures = longLeapCaptures;
    }
  } else if (movedType.captureType === 'checkers') {
    const checkersCaptures = getCheckersCaptures(gameState.board, piece, from, to);
    if (checkersCaptures.length > 0) {
      additionalCaptures = checkersCaptures;
    }
  } else if (movedType.captureType === 'chameleon') {
    const chameleonCaptures = getChameleonCaptures(gameState.board, piece, from, to);
    if (chameleonCaptures && chameleonCaptures.length > 0) {
      additionalCaptures = chameleonCaptures;
    }
  }

  return createMove(gameState.board, piece, from, to, {
    isEnPassant: capturePosition !== undefined,
    capturePosition,
    isPromotion: isPawnPromotion,
    promotionPieceType: isPawnPromotion ? promotionPieceType : undefined,
    additionalCaptures,
    isSwap,
    swapPieceId,
  });
}

// =============================================================================
// Initial Game State
// =============================================================================

/**
 * Create initial game state for standard chess
 */
export function createInitialGameState(
  pieces: PieceInstance[],
  boardSize: '8x8' | '10x8' | '10x10' = '8x8',
  pointBudget: number = 0
): GameState {
  const dimensions = {
    '8x8': { files: 8, ranks: 8 },
    '10x8': { files: 10, ranks: 8 },
    '10x10': { files: 10, ranks: 10 },
  }[boardSize];

  const board: BoardState = {
    dimensions,
    pieces,
    positionMap: createPositionMap(pieces),
  };

  // Calculate initial position hash for threefold repetition detection
  const initialHash = hashPosition(board, 'white', null);

  return {
    phase: 'play',
    boardSize,
    board,
    players: {
      white: { color: 'white', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
      black: { color: 'black', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
    },
    currentTurn: 'white',
    turnNumber: 1,
    pointBudget,
    placementMode: 'alternating',
    draft: null,
    inCheck: null,
    moveHistory: [],
    enPassantTarget: null,
    halfmoveClock: 0,
    positionHistory: [initialHash],
    result: null,
  };
}

/**
 * Create empty game state for placement phase
 */
export function createEmptyGameState(
  boardSize: import('../types').BoardSize = '8x8',
  pointBudget: number = 0
): GameState {
  const dimensionMap: Record<string, { files: number; ranks: number }> = {
    '8x8': { files: 8, ranks: 8 },
    '10x8': { files: 10, ranks: 8 },
    '10x10': { files: 10, ranks: 10 },
    '4player': { files: 12, ranks: 12 },
    '3player': { files: 24, ranks: 4 },
  };
  const dimensions = dimensionMap[boardSize] ?? { files: 8, ranks: 8 };

  return {
    phase: 'placement',
    boardSize,
    board: {
      dimensions,
      pieces: [],
      positionMap: new Map(),
      boardSize,
    },
    players: {
      white: { color: 'white', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
      black: { color: 'black', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
    },
    currentTurn: 'white',
    turnNumber: 1,
    pointBudget,
    placementMode: 'alternating',
    draft: null,
    inCheck: null,
    moveHistory: [],
    enPassantTarget: null,
    halfmoveClock: 0,
    positionHistory: [],
    result: null,
  };
}

/**
 * Create empty game state for 4-player placement phase
 */
export function createFourPlayerGameState(pointBudget: number = 0): GameState {
  const state = createEmptyGameState('4player', pointBudget);
  return {
    ...state,
    board: {
      ...state.board,
      activePlayers: ['white', 'blue', 'black', 'red'],
      boardSize: '4player',
    },
    players: {
      white: { color: 'white', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
      black: { color: 'black', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
      red: { color: 'red', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
      blue: { color: 'blue', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
    },
  };
}

/**
 * Create empty game state for a 3-player game.
 *
 * Three 8x4 sections folded together at the centre — see board/topology.ts.
 * Seats are white, black and red in that order, which is also the order play
 * passes round the fold.
 */
export function createThreePlayerGameState(pointBudget: number = 0): GameState {
  const state = createEmptyGameState('3player', pointBudget);
  return {
    ...state,
    board: {
      ...state.board,
      activePlayers: [...THREE_PLAYER_SEATS],
      boardSize: '3player',
    },
    players: {
      white: { color: 'white', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
      black: { color: 'black', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
      red: { color: 'red', budget: pointBudget, remainingBudget: 0, victoryPoints: 0 },
    },
  };
}

/**
 * Create standard chess starting position pieces
 */
export function createStandardChessPieces(): PieceInstance[] {
  const pieces: PieceInstance[] = [];
  let idCounter = 1;

  const createPiece = (
    typeId: string,
    owner: PlayerColor,
    file: File,
    rank: Rank
  ): PieceInstance => ({
    id: `${owner[0]}${typeId[0]}${idCounter++}`,
    typeId,
    owner,
    position: { file, rank },
    hasMoved: false,
    isFrozen: false,
  });

  // Back rank pieces
  const backRankSetup: [File, string][] = [
    ['a', 'rook'],
    ['b', 'knight'],
    ['c', 'bishop'],
    ['d', 'queen'],
    ['e', 'king'],
    ['f', 'bishop'],
    ['g', 'knight'],
    ['h', 'rook'],
  ];

  // White back rank
  for (const [file, typeId] of backRankSetup) {
    pieces.push(createPiece(typeId, 'white', file, 1));
  }

  // White pawns
  for (const file of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as File[]) {
    pieces.push(createPiece('pawn', 'white', file, 2));
  }

  // Black back rank
  for (const [file, typeId] of backRankSetup) {
    pieces.push(createPiece(typeId, 'black', file, 8));
  }

  // Black pawns
  for (const file of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as File[]) {
    pieces.push(createPiece('pawn', 'black', file, 7));
  }

  return pieces;
}
