/**
 * The AI vs AI game that plays beside the main menu.
 */

import type { GameState, PlayerColor } from '@hyper-fairy-chess/shared';
import {
  createEmptyGameState,
  createPiecesFromDraft,
  executeMove,
  generateRandomDraft,
  getAvailablePieces,
  getGameResult,
  initializeRoyalTracking,
  isInCheck,
  planAutoPlacement,
  prepareMoveFromPositions,
} from '@hyper-fairy-chess/shared';
import type { AIMove } from '../ai/minimax';

const DEMO_BUDGET = 500;
/** Games that go on longer than this are dropped for a fresh one */
export const DEMO_MAX_MOVES = 200;

function randomPosition(rng: () => number): GameState {
  const state = createEmptyGameState('8x8', DEMO_BUDGET);
  let board = state.board;
  for (const color of ['white', 'black'] as PlayerColor[]) {
    const draft = generateRandomDraft(getAvailablePieces(), DEMO_BUDGET, '8x8', rng, 40, {
      fillPieces: true,
      fillPawns: true,
    });
    board = planAutoPlacement(board, createPiecesFromDraft(draft, color), color, '8x8', rng).board;
  }
  return { ...state, board: initializeRoyalTracking(board), phase: 'play', currentTurn: 'white' };
}

/** Two random armies, randomly placed, with White to move and nobody in check */
export function createDemoGame(rng: () => number = Math.random): GameState {
  let state = randomPosition(rng);
  for (let i = 0; i < 20; i++) {
    const playable =
      !isInCheck(state.board, 'white') && !isInCheck(state.board, 'black') && !getGameResult(state);
    if (playable) break;
    state = randomPosition(rng);
  }
  return state;
}

/** Play the AI's move, or null if there is none to play */
export function playDemoMove(state: GameState, aiMove: AIMove | null): GameState | null {
  const piece = aiMove && state.board.pieces.find((p) => p.id === aiMove.pieceId);
  if (!aiMove || !piece) return null;
  const move = prepareMoveFromPositions(state, piece, aiMove.from, aiMove.to, aiMove.promotionPieceId);
  return move && executeMove(state, move);
}

export function isDemoOver(state: GameState): boolean {
  return state.moveHistory.length >= DEMO_MAX_MOVES || getGameResult(state) !== null;
}
