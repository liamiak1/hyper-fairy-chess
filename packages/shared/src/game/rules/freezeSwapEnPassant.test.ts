import { describe, it, expect } from 'vitest';
import type { BoardSize, File, GameState, PieceInstance, PlayerColor, Position, Rank } from '../types';
import { positionToString } from '../types';
import { createPositionMap } from '../board/boardUtils';
import { generateLegalMoves } from './checkDetection';
import { getCastlingDestinations } from './castling';
import { startPlay } from './freeze';
import {
  createEmptyGameState,
  createThreePlayerGameState,
  executeMove,
  prepareMoveFromPositions,
} from './moveExecution';

const sq = (s: string): Position => ({ file: s[0] as File, rank: Number(s.slice(1)) as Rank });

function piece(typeId: string, owner: PlayerColor, square: string): PieceInstance {
  return { id: `${owner}-${typeId}-${square}`, typeId, owner, position: sq(square), hasMoved: false, isFrozen: false };
}

function start(pieces: PieceInstance[], currentTurn: PlayerColor = 'white', size: BoardSize = '8x8'): GameState {
  const base = size === '3player' ? createThreePlayerGameState(0) : createEmptyGameState(size, 0);
  const board = startPlay({ ...base.board, pieces, positionMap: createPositionMap(pieces) });
  return { ...base, board, phase: 'play', currentTurn };
}

const at = (state: GameState, square: string) =>
  state.board.pieces.find((p) => p.position && positionToString(p.position) === square);

const movesFrom = (state: GameState, square: string) =>
  generateLegalMoves(state.board, at(state, square)!, state.enPassantTarget).map(positionToString).sort();

function play(state: GameState, from: string, to: string): GameState {
  expect(movesFrom(state, from)).toContain(to);
  return executeMove(state, prepareMoveFromPositions(state, at(state, from)!, sq(from), sq(to))!);
}

const kings = [piece('king', 'white', 'h1'), piece('king', 'black', 'h8')];

describe('Heralds freeze friendly pieces', () => {
  const pieces = [...kings, piece('herald', 'white', 'b2'), piece('knight', 'white', 'b1'), piece('rook', 'white', 'e1')];

  it('from the very start of the game, before anything has moved', () => {
    const state = start(pieces);
    expect(movesFrom(state, 'b1')).toEqual([]);
    expect(movesFrom(state, 'e1').length).toBeGreaterThan(0);
  });

  it('until the Herald moves away', () => {
    let state = play(start(pieces), 'b2', 'b4');
    state = play(state, 'h8', 'g8');
    expect(movesFrom(state, 'b1').length).toBeGreaterThan(0);
  });

  it('while other freezers only freeze enemies', () => {
    const state = start([...kings, piece('immobilizer', 'white', 'd4'), piece('rook', 'white', 'd5'), piece('rook', 'black', 'c4')]);
    expect(at(state, 'd5')!.isFrozen).toBe(false);
    expect(at(state, 'c4')!.isFrozen).toBe(true);
  });

  it('across the fold of the 3-player board', () => {
    const state = start(
      [
        piece('king', 'white', 'h1'), piece('king', 'black', 'p1'), piece('king', 'red', 'q1'),
        piece('herald', 'white', 'd4'), piece('rook', 'red', 'u4'), piece('rook', 'white', 'c3'), piece('rook', 'red', 'u2'),
      ],
      'white',
      '3player'
    );
    expect(at(state, 'u4')!.isFrozen).toBe(true);
    expect(at(state, 'c3')!.isFrozen).toBe(true);
    expect(at(state, 'u2')!.isFrozen).toBe(false);
  });

  it('so a frozen King or Rook cannot castle', () => {
    const castling = (...extra: PieceInstance[]) => {
      const state = start([piece('king', 'white', 'e1'), piece('rook', 'white', 'h1'), piece('king', 'black', 'a8'), ...extra]);
      return getCastlingDestinations(state.board, at(state, 'e1')!).map(positionToString);
    };
    expect(castling()).toEqual(['g1']);
    expect(castling(piece('herald', 'white', 'd2'))).toEqual([]);
    expect(castling(piece('herald', 'white', 'h2'))).toEqual([]);
  });
});

describe('swapping', () => {
  const around = (typeId: string, kingType: string) =>
    start([
      piece(typeId, 'white', 'd4'), piece(kingType, 'white', 'd5'), piece('rook', 'white', 'c4'),
      piece('queen', 'white', 'e4'), piece('king', 'black', 'h8'),
    ]);

  for (const king of ['king', 'phantom-king', 'regent']) {
    it(`the Chamberlain swaps with its ${king} only`, () => {
      const state = around('chamberlain', king);
      const adjacent = movesFrom(state, 'd4').filter((s) => ['d5', 'c4', 'e4'].includes(s));
      expect(adjacent).toEqual(['d5']);
      const after = play(state, 'd4', 'd5');
      expect(at(after, 'd5')!.typeId).toBe('chamberlain');
      expect(at(after, 'd4')!.typeId).toBe(king);
    });
  }

  it('the Phantom King still swaps with any friendly piece', () => {
    const state = start([piece('phantom-king', 'white', 'd4'), piece('rook', 'white', 'c4'), piece('pawn', 'white', 'd5'), kings[1]]);
    expect(movesFrom(state, 'd4')).toEqual(expect.arrayContaining(['c4', 'd5']));
  });
});

describe('en passant between Pawns and Peasants', () => {
  // [mover, from, to, capturer, its square, the square passed over]
  const cases: [string, string, string, string, string, string][] = [
    ['pawn', 'c2', 'c4', 'pawn', 'd4', 'c3'],
    ['peasant', 'b2', 'd4', 'pawn', 'b4', 'c3'],
    ['peasant', 'd2', 'b4', 'pawn', 'd4', 'c3'],
    ['peasant', 'b2', 'd4', 'peasant', 'c4', 'c3'],
  ];
  for (const [mover, from, to, taker, square, passed] of cases) {
    it(`${taker} on ${square} takes a ${mover} moving ${from}-${to}`, () => {
      let state = start([...kings, piece(mover, 'white', from), piece(taker, 'black', square)]);
      state = play(state, from, to);
      const after = play(state, square, passed);
      expect(at(after, to)).toBeUndefined();
      expect(at(after, passed)!.owner).toBe('black');
      expect(after.moveHistory[1].isEnPassant).toBe(true);

      // Only straight away
      let later = play(state, 'h8', 'g8');
      later = play(later, 'h1', 'g1');
      expect(at(play(later, 'g8', 'h8'), to)).toBeDefined();
      expect(later.enPassantTarget).toBeNull();
    });
  }

  it('merely moving to the square passed over captures nothing', () => {
    // A Pawn moves straight, and a Peasant diagonally, onto c3
    for (const [taker, square] of [['pawn', 'c4'], ['peasant', 'b4']]) {
      let state = start([...kings, piece('peasant', 'white', 'b2'), piece(taker, 'black', square)]);
      state = play(state, 'b2', 'd4');
      state = play(state, square, 'c3');
      expect(at(state, 'd4')!.typeId).toBe('peasant');
      expect(state.moveHistory[1].isEnPassant).toBe(false);
    }
  });

  it('works for White too', () => {
    let state = start([...kings, piece('peasant', 'black', 'g7'), piece('peasant', 'white', 'f5')], 'black');
    state = play(play(state, 'g7', 'e5'), 'f5', 'f6');
    expect(at(state, 'e5')).toBeUndefined();
  });

  it('is not for Shogi Pawns', () => {
    let state = start([...kings, piece('peasant', 'white', 'b2'), piece('shogi-pawn', 'black', 'c4')]);
    state = play(play(state, 'b2', 'd4'), 'c4', 'c3');
    expect(at(state, 'd4')).toBeDefined();
  });

  it('is illegal if it uncovers an attack on the King', () => {
    let state = start([
      piece('king', 'white', 'd1'), piece('rook', 'white', 'a4'), piece('king', 'black', 'h4'),
      piece('peasant', 'white', 'b2'), piece('pawn', 'black', 'b4'),
    ]);
    state = play(state, 'b2', 'd4');
    expect(movesFrom(state, 'b4')).not.toContain('c3');
  });
});
