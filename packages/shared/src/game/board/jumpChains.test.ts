/** Chained jumps must end, and must keep going straight across the 3-player fold. */

import { describe, it, expect } from 'vitest';
import type { BoardState, PieceInstance, PlayerColor, Position, File, Rank } from '../types';
import { createPositionMap } from './boardUtils';
import { generatePseudoLegalMoves } from './moveGeneration';

function piece(typeId: string, owner: PlayerColor, square: string): PieceInstance {
  const position: Position = { file: square[0] as File, rank: Number(square.slice(1)) as Rank };
  return { id: `${owner}-${typeId}-${square}`, typeId, owner, position, hasMoved: true, isFrozen: false };
}

function moves(pieces: PieceInstance[], threePlayer = false): string[] {
  const board: BoardState = {
    dimensions: threePlayer ? { files: 24, ranks: 4 } : { files: 8, ranks: 8 },
    pieces,
    positionMap: createPositionMap(pieces),
    ...(threePlayer
      ? { boardSize: '3player' as const, activePlayers: ['white', 'black', 'red'] as PlayerColor[] }
      : {}),
  };
  return generatePseudoLegalMoves(board, pieces[0], null).map((m) => `${m.file}${m.rank}`);
}

describe('jump chains on 8x8', () => {
  it('Chameleon can chain two diagonal jumps without looping', () => {
    const found = moves([
      piece('chameleon', 'white', 'a1'),
      piece('checker', 'black', 'b2'),
      piece('checker', 'black', 'd4'),
    ]);
    expect(found).toContain('c3');
    expect(found).toContain('e5');
  });

  it('Chameleon needs a checker in the chain, but not first', () => {
    const found = moves([
      piece('chameleon', 'white', 'a1'),
      piece('rook', 'black', 'b2'),
      piece('checker', 'black', 'd4'),
    ]);
    expect(found).not.toContain('c3');
    expect(found).toContain('e5');
  });
});

describe('jumps across the 3-player fold', () => {
  // The d-file runs d1..d4 and then down the u-file, u4..u1.
  for (const mover of ['long-leaper', 'chameleon']) {
    it(`${mover} keeps going the same way after jumping a piece at the fold`, () => {
      for (const target of ['d3', 'd4', 'u4', 'u3']) {
        const found = moves([piece(mover, 'white', 'd1'), piece('long-leaper', 'black', target)], true);
        expect(found, target).toContain('u2');
        expect(found, target).toContain('u1');
      }
    });

    it(`${mover} can move from any square past any single piece without looping`, () => {
      const squares = [...'abcdefghijklmnopqrstuvwx'].flatMap((f) => [1, 2, 3, 4].map((r) => `${f}${r}`));
      for (const start of ['a1', 'c2', 'd4', 'e4', 'h3']) {
        for (const at of squares) {
          if (at === start) continue;
          const pieces = [piece(mover, 'white', start), piece('long-leaper', 'black', at)];
          expect(() => moves(pieces, true), `${start} past ${at}`).not.toThrow();
        }
      }
    });
  }
});
