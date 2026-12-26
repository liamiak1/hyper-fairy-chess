/** Check detection for the Cannon and Vao must agree with how they capture. */

import { describe, it, expect } from 'vitest';
import type { BoardState, PieceInstance, PlayerColor, Position, File, Rank } from '../types';
import { createPositionMap } from '../board/boardUtils';
import { generatePseudoLegalMoves } from '../board/moveGeneration';
import { isInCheck, isSquareAttacked } from './checkDetection';

function sq(s: string): Position {
  return { file: s[0] as File, rank: Number(s.slice(1)) as Rank };
}

function piece(typeId: string, owner: PlayerColor, square: string): PieceInstance {
  return { id: `${owner}-${typeId}-${square}`, typeId, owner, position: sq(square), hasMoved: true, isFrozen: false };
}

function board8(...pieces: PieceInstance[]): BoardState {
  return { dimensions: { files: 8, ranks: 8 }, pieces, positionMap: createPositionMap(pieces) };
}

function board3(...pieces: PieceInstance[]): BoardState {
  return {
    dimensions: { files: 24, ranks: 4 },
    pieces,
    positionMap: createPositionMap(pieces),
    boardSize: '3player',
    activePlayers: ['white', 'black', 'red'],
  };
}

describe('Cannon and Vao checks', () => {
  for (const [type, from, screen, king] of [
    ['cannon', 'd1', 'd4', 'd8'],
    ['vao', 'a1', 'c3', 'f6'],
  ]) {
    it(`${type} checks over a normal screen but not over a Fool`, () => {
      const hopper = piece(type, 'white', from);
      const k = piece('king', 'black', king);
      expect(isInCheck(board8(hopper, piece('pawn', 'black', screen), k), 'black')).toBe(true);
      expect(isInCheck(board8(hopper, piece('fool', 'black', screen), k), 'black')).toBe(false);
    });

    it(`${type} does not check without a screen, or over two`, () => {
      const hopper = piece(type, 'white', from);
      const k = piece('king', 'black', king);
      const second = type === 'cannon' ? 'd6' : 'e5';
      expect(isInCheck(board8(hopper, k), 'black')).toBe(false);
      expect(
        isInCheck(board8(hopper, piece('pawn', 'black', screen), piece('pawn', 'black', second), k), 'black')
      ).toBe(false);
    });

    it(`${type} attacks empty squares beyond the screen, not ones it slides to`, () => {
      const b = board8(piece(type, 'white', from), piece('pawn', 'black', screen));
      expect(isSquareAttacked(b, sq(king), 'white')).toBe(true);
      expect(isSquareAttacked(b, sq(type === 'cannon' ? 'd2' : 'b2'), 'white')).toBe(false);
    });

    it(`${type} checks exactly the kings it can capture on the 3-player board`, () => {
      const files = 'abcdefghijklmnopqrstuvwx';
      let acrossFold = 0;
      const mismatches: string[] = [];
      for (const start of ['c2', 'd1', 'e3', 'g4']) {
        const hopper = piece(type, 'white', start);
        const reachable = generatePseudoLegalMoves(board3(hopper), hopper, null);
        // Try a screen on every square it can slide to
        for (const s of reachable) {
          const screenPiece = { ...piece('pawn', 'red', 'a1'), position: s };
          for (const f of files) {
            for (let r = 1; r <= 4; r++) {
              const at = `${f}${r}`;
              if (at === start || at === `${s.file}${s.rank}`) continue;
              const b = board3(hopper, screenPiece, piece('king', 'black', at));
              const captures = generatePseudoLegalMoves(b, hopper, null).some(
                (m) => m.file === f && m.rank === r
              );
              const inCheck = isSquareAttacked(b, sq(at), 'white');
              if (captures !== inCheck) mismatches.push(`${start} over ${s.file}${s.rank} to ${at}`);
              if (captures && f > 'h') acrossFold++;
            }
          }
        }
      }
      expect(mismatches).toEqual([]);
      expect(acrossFold).toBeGreaterThan(0);
    });
  }
});
