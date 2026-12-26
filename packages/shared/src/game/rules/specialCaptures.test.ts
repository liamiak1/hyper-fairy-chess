/**
 * Special captures (jumping, withdrawing, boxing in, ...) on every board.
 * The main property: a King is in check exactly when some move captures it.
 */

import { describe, it, expect } from 'vitest';
import type { BoardSize, BoardState, GameState, PieceInstance, PlayerColor, Position, File, Rank } from '../types';
import { positionToString } from '../types';
import { createPositionMap, isVoidSquare } from '../board/boardUtils';
import { FILES } from '../board/files';
import { generatePseudoLegalMoves } from '../board/moveGeneration';
import { isSquareAttacked } from './checkDetection';
import {
  createEmptyGameState,
  createFourPlayerGameState,
  createThreePlayerGameState,
  executeMove,
  prepareMoveFromPositions,
} from './moveExecution';

function sq(s: string): Position {
  return { file: s[0] as File, rank: Number(s.slice(1)) as Rank };
}

function piece(typeId: string, owner: PlayerColor, square: string): PieceInstance {
  return { id: `${owner}-${typeId}-${square}`, typeId, owner, position: sq(square), hasMoved: true, isFrozen: false };
}

function game(size: BoardSize, pieces: PieceInstance[]): GameState {
  const base =
    size === '3player' ? createThreePlayerGameState(0)
    : size === '4player' ? createFourPlayerGameState(0)
    : createEmptyGameState(size, 0);
  const board: BoardState = { ...base.board, pieces, positionMap: createPositionMap(pieces) };
  return { ...base, board, phase: 'play', currentTurn: pieces[0].owner };
}

/** Squares emptied by moving the first piece to `to`, or null if it can't go there. */
function captured(size: BoardSize, pieces: PieceInstance[], to: string): string[] | null {
  const state = game(size, pieces);
  const mover = pieces[0];
  if (!generatePseudoLegalMoves(state.board, mover, null).some((m) => positionToString(m) === to)) return null;
  const move = prepareMoveFromPositions(state, mover, mover.position!, sq(to))!;
  const after = executeMove(state, move).board.pieces;
  return pieces
    .filter((p) => after.find((q) => q.id === p.id)!.position === null)
    .map((p) => positionToString(p.position!))
    .sort();
}

describe('3-player board: captures work in every section and across the fold', () => {
  // Kings out of the way, so the game carries on after the move
  const kings = [piece('king', 'white', 'h1'), piece('king', 'black', 'p1'), piece('king', 'red', 'q1')];
  const cases: [string, PlayerColor, string, [string, PlayerColor, string][], string, string[]][] = [
    ['long-leaper', 'black', 'l1', [['rook', 'white', 'l2']], 'l3', ['l2']],
    ['long-leaper', 'red', 'u1', [['rook', 'white', 'u2']], 'u4', ['u2']],
    ['long-leaper', 'white', 'd3', [['rook', 'red', 'd4']], 'u4', ['d4']],
    ['long-leaper', 'white', 'd2', [['rook', 'red', 'd3'], ['rook', 'red', 'u4']], 'u3', ['d3', 'u4']],
    ['withdrawer', 'black', 'l3', [['rook', 'white', 'l4']], 'l2', ['l4']],
    ['withdrawer', 'white', 'd4', [['rook', 'red', 'u4']], 'd2', ['u4']],
    ['withdrawer', 'white', 'd4', [['rook', 'red', 'd3']], 'u4', ['d3']],
    ['thief', 'black', 'l1', [['rook', 'white', 'l4']], 'l3', ['l4']],
    ['thief', 'white', 'd2', [['rook', 'red', 'u4']], 'd4', ['u4']],
    ['thief', 'white', 'd3', [['rook', 'red', 'u3']], 'u4', ['u3']],
    ['boxer', 'black', 'l1', [['rook', 'white', 'm3'], ['pawn', 'black', 'n3']], 'l3', ['m3']],
    ['boxer', 'white', 'd1', [['rook', 'red', 'u4'], ['pawn', 'white', 'u3']], 'd4', ['u4']],
    ['checker', 'black', 'l1', [['rook', 'white', 'm2']], 'n3', ['m2']],
    ['checker', 'white', 'c3', [['rook', 'red', 'b4']], 'x4', ['b4']],
    ['chameleon', 'black', 'l1', [['long-leaper', 'white', 'l2']], 'l3', ['l2']],
    ['chameleon', 'white', 'd4', [['king', 'red', 'u4']], 'u4', ['u4']],
  ];

  for (const [type, color, from, others, to, expected] of cases) {
    it(`${type} ${from} to ${to} takes ${expected.join(', ')}`, () => {
      const pieces = [piece(type, color, from), ...others.map((o) => piece(...o)), ...kings];
      expect(captured('3player', pieces, to)).toEqual(expected);
    });
  }

  it('does not treat h and i as neighbours: they are opposite rims of the board', () => {
    const pieces = [piece('chameleon', 'white', 'h2'), piece('king', 'black', 'i2'), piece('king', 'white', 'a1')];
    expect(captured('3player', pieces, 'i2')).toBeNull();
  });
});

describe('4-player board: captures work beyond file j', () => {
  it('Long Leaper and Withdrawer capture on files k and l', () => {
    const kings = [piece('king', 'white', 'c1'), piece('king', 'black', 'c12'), piece('king', 'red', 'a3'), piece('king', 'blue', 'l10')];
    expect(captured('4player', [piece('long-leaper', 'white', 'j5'), piece('rook', 'blue', 'k5'), ...kings], 'l5')).toEqual(['k5']);
    expect(captured('4player', [piece('withdrawer', 'white', 'k5'), piece('rook', 'blue', 'l5'), ...kings], 'j5')).toEqual(['l5']);
  });
});

describe('Checkers chains', () => {
  it('capture every piece jumped, including when the chain turns', () => {
    const kings = [piece('king', 'white', 'h1'), piece('king', 'black', 'h8')];
    const pieces = [piece('checker', 'white', 'c1'), piece('rook', 'black', 'd2'), piece('rook', 'black', 'd4'), ...kings];
    expect(captured('8x8', pieces, 'c5')).toEqual(['d2', 'd4']);
  });
});

describe('Chameleon capturing a Vao', () => {
  const vao = piece('vao', 'black', 'f6');
  const kings = [piece('king', 'white', 'h1'), piece('king', 'black', 'a8')];

  it('hops diagonally over exactly one piece, but not a Fool', () => {
    const chameleon = piece('chameleon', 'white', 'b2');
    expect(captured('8x8', [chameleon, vao, ...kings], 'f6')).toBeNull();
    expect(captured('8x8', [chameleon, vao, piece('pawn', 'white', 'd4'), ...kings], 'f6')).toEqual(['f6']);
    expect(captured('8x8', [chameleon, vao, piece('fool', 'black', 'd4'), ...kings], 'f6')).toBeNull();
  });

  it('does not hop in a straight line', () => {
    const chameleon = piece('chameleon', 'white', 'f1');
    expect(captured('8x8', [chameleon, vao, piece('pawn', 'white', 'f3'), ...kings], 'f6')).toBeNull();
  });
});

describe('a King is in check exactly when it can be captured', () => {
  const attackers = [
    'long-leaper', 'checker', 'checker-king', 'withdrawer', 'thief', 'boxer', 'coordinator', 'chameleon', 'cannon', 'vao',
  ];
  const fillers = ['pawn', 'rook', 'long-leaper', 'checker', 'fool', 'withdrawer', 'knight'];

  let seed = 12345;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const pick = <T,>(list: T[]) => list[Math.floor(rng() * list.length)];

  for (const size of ['8x8', '3player', '4player'] as BoardSize[]) {
    it(`on random ${size} positions`, () => {
      const { files, ranks } = game(size, [piece('king', 'white', 'c1')]).board.dimensions;
      const squares = FILES.slice(0, files)
        .flatMap((f) => Array.from({ length: ranks }, (_, i) => `${f}${i + 1}`))
        .filter((s) => !isVoidSquare(sq(s), size));
      const mismatches: string[] = [];
      let checks = 0;

      for (let n = 0; n < 4000; n++) {
        const free = [...squares];
        const place = (type: string, owner: PlayerColor) =>
          piece(type, owner, free.splice(Math.floor(rng() * free.length), 1)[0]);
        const attacker = place(attackers[n % attackers.length], 'white');
        const target = place('king', 'black');
        const pieces = [attacker, target, place('king', 'white')];
        const count = 4 + Math.floor((rng() * squares.length) / 4);
        for (let i = 0; i < count; i++) pieces.push(place(pick(fillers), rng() < 0.5 ? 'white' : 'black'));

        const state = game(size, pieces);
        const canCapture = generatePseudoLegalMoves(state.board, attacker, null).some((to) => {
          const move = prepareMoveFromPositions(state, attacker, attacker.position!, to)!;
          return (
            move.capturedPieceId === target.id ||
            (move.additionalCaptures?.some((c) => c.pieceId === target.id) ?? false)
          );
        });
        // Only this attacker: freeze every other white piece
        const alone = pieces.map((p) => (p.owner === 'white' && p !== attacker ? { ...p, isFrozen: true } : p));
        const inCheck = isSquareAttacked({ ...state.board, pieces: alone }, target.position!, 'white');
        if (canCapture) checks++;
        if (canCapture !== inCheck) {
          mismatches.push(`${attacker.typeId} captures=${canCapture} check=${inCheck}: ${pieces.map((p) => p.id).join(' ')}`);
        }
      }
      expect(mismatches.slice(0, 5)).toEqual([]);
      expect(checks).toBeGreaterThan(50);
    });
  }
});
