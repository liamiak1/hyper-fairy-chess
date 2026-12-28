import { describe, it, expect } from 'vitest';
import { getAllLegalMoves, getGameResult, isInCheck } from '@hyper-fairy-chess/shared';
import { getBestMove } from '../ai/minimax';
import { createDemoGame, DEMO_MAX_MOVES, isDemoOver, playDemoMove } from './demoGame';

describe('menu demo game', () => {
  it('starts with two full armies, ready to play', () => {
    for (let i = 0; i < 10; i++) {
      const game = createDemoGame();
      expect(game.phase).toBe('play');
      expect(game.currentTurn).toBe('white');
      expect(game.board.pieces.every((p) => p.position)).toBe(true);
      for (const color of ['white', 'black'] as const) {
        // 8 pawns, 6 pieces, and a King or its replacement at least
        expect(game.board.pieces.filter((p) => p.owner === color).length).toBeGreaterThanOrEqual(15);
        expect(isInCheck(game.board, color)).toBe(false);
      }
      expect(isDemoOver(game)).toBe(false);
    }
  });

  it('plays the AI moves until the game ends', () => {
    let game = createDemoGame();
    for (let i = 0; i < 10 && !isDemoOver(game); i++) {
      const next = playDemoMove(game, getBestMove(game, game.currentTurn, 1));
      expect(next).not.toBeNull();
      expect(next!.moveHistory.length).toBe(i + 1);
      game = next!;
    }
    expect(getGameResult(game) !== null || getAllLegalMoves(game.board, game.currentTurn, null).size > 0).toBe(true);
  });

  it('gives up when there is no move, or the game drags on', () => {
    const game = createDemoGame();
    expect(playDemoMove(game, null)).toBeNull();
    const move = playDemoMove(game, getBestMove(game, 'white', 1))!.moveHistory[0];
    expect(isDemoOver({ ...game, moveHistory: Array(DEMO_MAX_MOVES).fill(move) })).toBe(true);
  });
});
