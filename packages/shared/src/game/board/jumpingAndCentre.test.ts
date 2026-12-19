/**
 * Rules about jumping, and the 3-player centre point:
 *  - the Inquisitor slides 1-2 diagonally and does not jump;
 *  - Fools cannot be jumped over (knight-like leaps need both routes blocked);
 *  - on the 3-player board a diagonal into the centre point can exit either side.
 */

import { describe, it, expect } from 'vitest';
import type { BoardState, PieceInstance, PlayerColor, Position, File, Rank, BoardSize } from '../types';
import { positionToString } from '../types';
import { createPositionMap } from './boardUtils';
import { generatePseudoLegalMoves, getAttackedSquares } from './moveGeneration';

function sq(s: string): Position {
  return { file: s[0] as File, rank: Number(s.slice(1)) as Rank };
}

let n = 0;
function piece(typeId: string, owner: PlayerColor, square: string): PieceInstance {
  return { id: `${owner}-${typeId}-${++n}`, typeId, owner, position: sq(square), hasMoved: true, isFrozen: false };
}

function board8(pieces: PieceInstance[]): BoardState {
  return {
    dimensions: { files: 8, ranks: 8 },
    pieces,
    positionMap: createPositionMap(pieces),
    boardSize: '8x8' as BoardSize,
  } as BoardState;
}

function board3(pieces: PieceInstance[]): BoardState {
  return {
    dimensions: { files: 24, ranks: 4 },
    pieces,
    positionMap: createPositionMap(pieces),
    boardSize: '3player',
    activePlayers: ['white', 'black', 'red'],
  } as BoardState;
}

function moves(b: BoardState, p: PieceInstance): string[] {
  return generatePseudoLegalMoves(b, p, null).map(positionToString).sort();
}

// Kings far away so boards are realistic; they never interfere below.
const kings8 = () => [piece('king', 'white', 'a1'), piece('king', 'black', 'h8')];

describe('Inquisitor', () => {
  it('moves 1-2 squares diagonally on an open board', () => {
    const inq = piece('inquisitor', 'white', 'd4');
    const m = moves(board8([inq, ...kings8()]), inq);
    expect(m).toEqual(['b2', 'b6', 'c3', 'c5', 'e3', 'e5', 'f2', 'f6'].sort());
  });

  it('cannot jump over a piece in between', () => {
    const inq = piece('inquisitor', 'white', 'd4');
    const blocker = piece('pawn', 'white', 'e5');
    const m = moves(board8([inq, blocker, ...kings8()]), inq);
    expect(m).not.toContain('f6');
    expect(m).not.toContain('e5');
  });

  it('cannot jump over a Fool either, and cannot capture', () => {
    const inq = piece('inquisitor', 'white', 'd4');
    const fool = piece('fool', 'black', 'c5');
    const enemy = piece('rook', 'black', 'e5');
    const m = moves(board8([inq, fool, enemy, ...kings8()]), inq);
    expect(m).not.toContain('b6');
    expect(m).not.toContain('e5'); // no capturing
  });
});

describe('Fools cannot be jumped over', () => {
  it('blocks a straight leap (alfil) but other pieces do not', () => {
    const alfil = piece('alfil', 'white', 'd4');
    const pawn = piece('pawn', 'black', 'e5');
    const fool = piece('fool', 'black', 'c5');
    const m = moves(board8([alfil, pawn, fool, ...kings8()]), alfil);
    expect(m).toContain('f6'); // jumps the ordinary pawn
    expect(m).not.toContain('b6'); // blocked by the Fool
  });

  it('blocks a knight only when both routes are blocked', () => {
    // d4 -> e6 passes e5 (diagonal first) or d5 (straight first).
    const knight = piece('knight', 'white', 'd4');
    const one = moves(board8([knight, piece('fool', 'black', 'e5'), ...kings8()]), knight);
    expect(one).toContain('e6');

    const both = moves(
      board8([knight, piece('fool', 'black', 'e5'), piece('fool', 'black', 'd5'), ...kings8()]),
      knight
    );
    expect(both).not.toContain('e6');
  });

  it('cannot be used as a grasshopper hurdle', () => {
    const hopper = piece('grasshopper', 'white', 'd1');
    const fool = piece('fool', 'black', 'd4');
    const m = moves(board8([hopper, fool, ...kings8()]), hopper);
    expect(m).not.toContain('d5');
  });

  it('cannot be used as a cannon screen', () => {
    const cannon = piece('cannon', 'white', 'd1');
    const fool = piece('fool', 'black', 'd4');
    const target = piece('rook', 'black', 'd7');
    const m = moves(board8([cannon, fool, target, ...kings8()]), cannon);
    expect(m).not.toContain('d7');
  });
});

describe('3-player centre point', () => {
  // d4 is white's inner-rank square touching the centre. The other two
  // same-coloured squares touching it are black's d4 (l4) and red's d4 (t4).
  it('lets a bishop come out of the centre on either side', () => {
    const bishop = piece('bishop', 'white', 'd4');
    const m = moves(board3([bishop]), bishop);
    for (const s of ['l4', 'k3', 'j2', 'i1', 't4', 's3', 'r2', 'q1']) {
      expect(m, s).toContain(s);
    }
  });

  it('works from the other side of the centre too (e4 heading left)', () => {
    const bishop = piece('bishop', 'white', 'e4');
    const m = moves(board3([bishop]), bishop);
    expect(m).toContain('m4'); // black e4
    expect(m).toContain('u4'); // red e4
  });

  it('lets a king step diagonally into either square', () => {
    const king = piece('king', 'white', 'd4');
    const m = moves(board3([king]), king);
    expect(m).toContain('l4');
    expect(m).toContain('t4');
  });

  it('counts both exits as attacked squares (for check)', () => {
    const bishop = piece('bishop', 'white', 'd4');
    const attacked = getAttackedSquares(board3([bishop]), bishop).map(positionToString);
    expect(attacked).toContain('l4');
    expect(attacked).toContain('t4');
  });

  it('a blocker on one exit does not block the other', () => {
    const bishop = piece('bishop', 'white', 'd4');
    const blocker = piece('pawn', 'white', 't4');
    const m = moves(board3([bishop, blocker]), bishop);
    expect(m).not.toContain('s3');
    expect(m).toContain('k3');
  });
});
