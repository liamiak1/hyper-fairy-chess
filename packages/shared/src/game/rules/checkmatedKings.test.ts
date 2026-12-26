import { describe, it, expect } from 'vitest';
import type { GameState, PieceInstance, PlayerColor, Position, File, Rank } from '../types';
import { createInitialGameState } from './moveExecution';
import { getCheckmatedKingSquares } from './gameEndDetection';

function piece(typeId: string, owner: PlayerColor, square: string): PieceInstance {
  const position: Position = { file: square[0] as File, rank: Number(square.slice(1)) as Rank };
  return { id: `${owner}-${typeId}-${square}`, typeId, owner, position, hasMoved: true, isFrozen: false };
}

function state(currentTurn: PlayerColor, ...pieces: PieceInstance[]): GameState {
  return { ...createInitialGameState(pieces, '8x8'), currentTurn };
}

describe('getCheckmatedKingSquares', () => {
  const kings = [piece('king', 'black', 'h8'), piece('king', 'white', 'a1')];

  it('finds the mated king', () => {
    const s = state('black', ...kings, piece('rook', 'white', 'a8'), piece('rook', 'white', 'b7'));
    expect(getCheckmatedKingSquares(s)).toEqual([{ file: 'h', rank: 8 }]);
  });

  it('is empty for a plain check', () => {
    expect(getCheckmatedKingSquares(state('black', ...kings, piece('rook', 'white', 'a8')))).toEqual([]);
  });

  it('is empty for stalemate', () => {
    expect(getCheckmatedKingSquares(state('black', ...kings, piece('queen', 'white', 'g6')))).toEqual([]);
  });

  it('includes players already knocked out of a multiplayer game', () => {
    const s = state('white', ...kings, piece('king', 'red', 'd4'));
    s.board = { ...s.board, activePlayers: ['white', 'black'] };
    expect(getCheckmatedKingSquares(s)).toEqual([{ file: 'd', rank: 4 }]);
  });
});
