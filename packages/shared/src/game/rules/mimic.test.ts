/**
 * The Mimic moves and captures like the last piece that moved.
 */

import { describe, it, expect } from 'vitest';
import type { File, GameState, PieceInstance, PlayerColor, Position, Rank } from '../types';
import { positionToString } from '../types';
import { ALL_PIECES } from '../pieces/pieceDefinitions';
import { createPositionMap, hashPosition } from '../board/boardUtils';
import { generatePseudoLegalMoves, getAttackedSquares } from '../board/moveGeneration';
import { getCaptureSquares, getDefendedSquares, generateLegalMoves, isInCheck, isSquareAttacked } from './checkDetection';
import { getCastlingDestinations } from './castling';
import { createEmptyGameState, executeMove, prepareMoveFromPositions } from './moveExecution';

const sq = (s: string): Position => ({ file: s[0] as File, rank: Number(s.slice(1)) as Rank });
const names = (squares: Position[]) => [...new Set(squares.map(positionToString))].sort();

function piece(typeId: string, owner: PlayerColor, square: string, hasMoved = true): PieceInstance {
  return { id: `${owner}-${typeId}-${square}`, typeId, owner, position: sq(square), hasMoved, isFrozen: false };
}

function game(pieces: PieceInstance[], currentTurn: PlayerColor = 'white', lastMovedTypeId?: string): GameState {
  const base = createEmptyGameState('8x8', 0);
  const board = { ...base.board, pieces, positionMap: createPositionMap(pieces), lastMovedTypeId };
  return { ...base, board, phase: 'play', currentTurn };
}

const at = (state: GameState, square: string) =>
  state.board.pieces.find((p) => p.position && positionToString(p.position) === square)!;

const movesFrom = (state: GameState, square: string) =>
  names(generateLegalMoves(state.board, at(state, square), state.enPassantTarget));

function play(state: GameState, from: string, to: string, promoteTo?: string): GameState {
  expect(movesFrom(state, from)).toContain(to);
  return executeMove(state, prepareMoveFromPositions(state, at(state, from), sq(from), sq(to), promoteTo)!);
}

const kings = [piece('king', 'white', 'h1'), piece('king', 'black', 'h8')];

describe('Mimic', () => {
  it('cannot move before anything else has', () => {
    expect(movesFrom(game([...kings, piece('mimic', 'white', 'd4')]), 'd4')).toEqual([]);
  });

  it('changes with every move, by either side', () => {
    let state = game([
      ...kings,
      piece('mimic', 'black', 'a5'),
      piece('knight', 'white', 'g1'),
      piece('rook', 'white', 'e1'),
    ]);
    state = play(state, 'g1', 'f3');
    expect(movesFrom(state, 'a5')).toEqual(['b3', 'b7', 'c4', 'c6']);
    state = play(state, 'h8', 'g7');
    state = play(state, 'e1', 'e2');
    expect(movesFrom(state, 'a5')).toContain('a1');
    expect(movesFrom(state, 'a5')).not.toContain('b3');
  });

  it('that moved last leaves other Mimics copying the same piece', () => {
    let state = game([...kings, piece('mimic', 'white', 'a4'), piece('mimic', 'black', 'a5')], 'white', 'knight');
    state = play(state, 'a4', 'b6');
    expect(state.board.lastMovedTypeId).toBe('knight');
    expect(movesFrom(state, 'a5')).toEqual(['b3', 'b7', 'c4', 'c6']);
  });

  // The main property: it is exactly as good as the piece it copies
  describe('matches the piece it copies', () => {
    const others = [
      ...kings,
      piece('rook', 'black', 'd6'),
      piece('pawn', 'black', 'e5'),
      piece('knight', 'black', 'c5'),
      piece('long-leaper', 'black', 'f4'),
      piece('pawn', 'white', 'c3'),
      piece('bishop', 'white', 'd2'),
      piece('checker', 'black', 'e3'),
    ];
    for (const type of ALL_PIECES.filter((p) => p.id !== 'mimic')) {
      it(type.name, () => {
        const mimic = game([...others, piece('mimic', 'white', 'd4')], 'white', type.id);
        const real = game([...others, piece(type.id, 'white', 'd4')], 'white', type.id);
        const all = (state: GameState) => {
          const it = at(state, 'd4');
          const { board } = state;
          return {
            moves: names(generatePseudoLegalMoves(board, it, null)),
            attacks: names(getAttackedSquares(board, it)),
            takes: names(getCaptureSquares(board, it)),
            defends: names(getDefendedSquares(board, it)),
            threatens: others
              .filter((p) => p.owner === 'black' && isSquareAttacked(board, p.position!, 'white'))
              .map((p) => p.id),
          };
        };
        expect(all(mimic)).toEqual(all(real));

        const survivors = (state: GameState, to: string) =>
          names(
            executeMove(state, prepareMoveFromPositions(state, at(state, 'd4'), sq('d4'), sq(to))!)
              .board.pieces.flatMap((p) => (p.position ? [p.position] : []))
          );
        for (const to of all(real).moves) expect(survivors(mimic, to)).toEqual(survivors(real, to));
      });
    }
  });

  it('makes a move illegal if the piece moved would let an enemy Mimic take the King', () => {
    const state = game([
      piece('king', 'white', 'h1'),
      piece('king', 'black', 'a8'),
      piece('rook', 'white', 'c2'),
      piece('knight', 'white', 'c3'),
      piece('mimic', 'black', 'h5'),
    ]);
    expect(movesFrom(state, 'c2')).toEqual(['h2']); // the Mimic becomes a Rook on the h-file, so only blocking it is legal
    expect(movesFrom(state, 'c3').length).toBeGreaterThan(0);
    expect(isInCheck(state.board, 'white')).toBe(false);
  });

  it('gives check with the piece just moved', () => {
    const state = game([
      piece('king', 'white', 'a1'),
      piece('king', 'black', 'h8'),
      piece('mimic', 'white', 'h4'),
      piece('rook', 'white', 'b2'),
    ]);
    expect(play(state, 'b2', 'b3').inCheck).toBe('black');
  });

  it('lets a King castle past a square the Mimic only attacks until then', () => {
    const state = game([
      piece('king', 'white', 'e1', false),
      piece('rook', 'white', 'h1', false),
      piece('king', 'black', 'a8'),
      piece('mimic', 'black', 'f8'),
    ], 'white', 'rook');
    expect(names(getCastlingDestinations(state.board, at(state, 'e1')))).toEqual(['g1']);
  });

  it('takes en passant when copying a Pawn', () => {
    let state = game([...kings, piece('mimic', 'white', 'd5'), piece('pawn', 'black', 'e7', false)], 'black');
    state = play(state, 'e7', 'e5');
    state = play(state, 'd5', 'e6');
    expect(state.board.pieces.find((p) => p.typeId === 'pawn')!.position).toBeNull();
  });

  it('copies the pawn, not what it promoted to', () => {
    let state = game([...kings, piece('pawn', 'white', 'a7'), piece('mimic', 'black', 'd5')]);
    state = play(state, 'a7', 'a8', 'queen');
    expect(state.board.lastMovedTypeId).toBe('pawn');
  });

  it('stays a Mimic on the last rank', () => {
    let state = game([...kings, piece('mimic', 'white', 'a7')], 'white', 'pawn');
    state = play(state, 'a7', 'a8');
    expect(at(state, 'a8').typeId).toBe('mimic');
  });

  it('is captured by a Chameleon the way it currently moves', () => {
    const state = (last: string) =>
      game([...kings, piece('chameleon', 'white', 'd4'), piece('mimic', 'black', 'e6')], 'white', last);
    expect(movesFrom(state('knight'), 'd4')).toContain('e6');
    expect(movesFrom(state('rook'), 'd4')).not.toContain('e6');
  });

  it('makes positions with different last movers count as different', () => {
    const hash = (last: string, ...extra: PieceInstance[]) =>
      hashPosition(game([...kings, ...extra], 'white', last).board, 'white', null);
    expect(hash('rook', piece('mimic', 'white', 'd4'))).not.toBe(hash('knight', piece('mimic', 'white', 'd4')));
    expect(hash('rook')).toBe(hash('knight'));
  });
});
