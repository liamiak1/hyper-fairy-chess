/** The Chameleon captures a Cannon the way a Cannon captures: over one screen. */

import { describe, it, expect } from 'vitest';
import type { BoardState, PieceInstance, PlayerColor, Position, File, Rank } from '../types';
import { createPositionMap } from './boardUtils';
import { generatePseudoLegalMoves } from './moveGeneration';

function piece(typeId: string, owner: PlayerColor, square: string): PieceInstance {
  const position: Position = { file: square[0] as File, rank: Number(square.slice(1)) as Rank };
  return { id: `${owner}-${typeId}-${square}`, typeId, owner, position, hasMoved: true, isFrozen: false };
}

function canReach(mover: PieceInstance, target: string, others: PieceInstance[], threePlayer = false): boolean {
  const pieces = [mover, ...others];
  const board: BoardState = {
    dimensions: threePlayer ? { files: 24, ranks: 4 } : { files: 8, ranks: 8 },
    pieces,
    positionMap: createPositionMap(pieces),
    ...(threePlayer
      ? { boardSize: '3player' as const, activePlayers: ['white', 'black', 'red'] as PlayerColor[] }
      : {}),
  };
  return generatePseudoLegalMoves(board, mover, null).some((m) => `${m.file}${m.rank}` === target);
}

describe('Chameleon capturing a Cannon', () => {
  const chameleon = piece('chameleon', 'white', 'd1');
  const cannon = piece('cannon', 'black', 'd7');

  it('needs exactly one screen', () => {
    const screen = piece('pawn', 'white', 'd4');
    expect(canReach(chameleon, 'd7', [cannon])).toBe(false);
    expect(canReach(chameleon, 'd7', [cannon, screen])).toBe(true);
    expect(canReach(chameleon, 'd7', [cannon, screen, piece('pawn', 'white', 'd5')])).toBe(false);
  });

  it('cannot hop over a Fool', () => {
    expect(canReach(chameleon, 'd7', [cannon, piece('fool', 'black', 'd4')])).toBe(false);
  });

  it('cannot capture a Cannon diagonally', () => {
    expect(canReach(chameleon, 'g4', [piece('cannon', 'black', 'g4'), piece('pawn', 'white', 'e2')])).toBe(false);
  });

  it('matches what a Cannon could capture everywhere on the 3-player board', () => {
    const mismatches: string[] = [];
    let acrossFold = 0;
    for (const start of ['c2', 'd1', 'e3']) {
      for (const screenSquare of ['c3', 'd2', 'd4', 'e4', 'b2', 'f3']) {
        const screen = piece('pawn', 'red', screenSquare);
        for (const f of 'abcdefghijklmnopqrstuvwx') {
          for (let r = 1; r <= 4; r++) {
            const at = `${f}${r}`;
            if (at === start || at === screenSquare) continue;
            const others = [screen, piece('cannon', 'black', at)];
            const expected = canReach(piece('cannon', 'white', start), at, others, true);
            if (canReach(piece('chameleon', 'white', start), at, others, true) !== expected) {
              mismatches.push(`${start} over ${screenSquare} to ${at}`);
            }
            if (expected && f > 'h') acrossFold++;
          }
        }
      }
    }
    expect(mismatches).toEqual([]);
    expect(acrossFold).toBeGreaterThan(0);
  });
});
