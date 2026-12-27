import { describe, it, expect } from 'vitest';
import type { BoardState, PieceInstance, PlayerColor, Position, File, Rank } from '../types';
import { createPositionMap } from '../board/boardUtils';
import { getCaptureSquares } from './checkDetection';

function piece(typeId: string, owner: PlayerColor, square: string): PieceInstance {
  const position: Position = { file: square[0] as File, rank: Number(square.slice(1)) as Rank };
  return { id: `${owner}-${typeId}-${square}`, typeId, owner, position, hasMoved: true, isFrozen: false };
}

function threats(...pieces: PieceInstance[]): string[] {
  const board: BoardState = {
    dimensions: { files: 8, ranks: 8 },
    pieces,
    positionMap: createPositionMap(pieces),
  };
  return getCaptureSquares(board, pieces[0]).map((p) => `${p.file}${p.rank}`).sort();
}

describe('getCaptureSquares', () => {
  it('is empty without a screen', () => {
    expect(threats(piece('cannon', 'white', 'd1'))).toEqual([]);
  });

  it('gives the empty squares beyond a cannon screen, up to the next piece', () => {
    expect(
      threats(piece('cannon', 'white', 'd1'), piece('pawn', 'black', 'd3'), piece('rook', 'black', 'd6'))
    ).toEqual(['d4', 'd5']);
  });

  it('works diagonally for a vao, and only diagonally', () => {
    expect(
      threats(piece('vao', 'white', 'a1'), piece('pawn', 'white', 'f6'), piece('pawn', 'white', 'a2'))
    ).toEqual(['g7', 'h8']);
  });

  it('does not use a Fool as a screen', () => {
    expect(threats(piece('cannon', 'white', 'd1'), piece('fool', 'black', 'd3'))).toEqual([]);
  });

  it('is empty for frozen pieces and for pieces that capture where they move', () => {
    const screen = piece('pawn', 'black', 'd3');
    expect(threats({ ...piece('cannon', 'white', 'd1'), isFrozen: true }, screen)).toEqual([]);
    expect(threats(piece('rook', 'white', 'd1'), screen)).toEqual([]);
  });

  it('stays empty for every ordinary piece, with or without others around', () => {
    const others = [piece('pawn', 'black', 'd6'), piece('knight', 'white', 'f4'), piece('king', 'white', 'e3')];
    for (const type of ['queen', 'bishop', 'knight', 'king', 'phantom-king', 'regent', 'shogi-pawn', 'lance', 'mao', 'pontiff', 'nightrider', 'grasshopper', 'gold-general']) {
      expect(threats(piece(type, 'white', 'd4')), type).toEqual([]);
      expect(threats(piece(type, 'white', 'd4'), ...others), type).toEqual([]);
    }
  });

  it('shows a Pawn taking diagonally forward, for both colours and at the edge', () => {
    expect(threats(piece('pawn', 'white', 'd2'))).toEqual(['c3', 'e3']);
    expect(threats(piece('pawn', 'black', 'd7'))).toEqual(['c6', 'e6']);
    expect(threats(piece('pawn', 'white', 'a2'))).toEqual(['b3']);
    // an enemy already there is shown as an ordinary capture
    expect(threats(piece('pawn', 'white', 'd2'), piece('rook', 'black', 'c3'))).toEqual(['e3']);
  });

  it('shows how the other special pieces take', () => {
    expect(threats(piece('peasant', 'white', 'd2'))).toEqual(['d3']);
    expect(threats(piece('checker', 'white', 'd2'))).toEqual(['c3', 'e3']);
    expect(threats(piece('withdrawer', 'white', 'a1'))).toEqual([]);
    expect(threats(piece('withdrawer', 'white', 'b1'))).toEqual(['a1', 'c1']);
    expect(threats(piece('immobilizer', 'white', 'd4'))).toEqual([]);
  });

  it('works on the 3-player board, across the fold', () => {
    const pawn = piece('pawn', 'white', 'c4');
    const board: BoardState = {
      dimensions: { files: 24, ranks: 4 },
      pieces: [pawn],
      positionMap: createPositionMap([pawn]),
      boardSize: '3player',
      activePlayers: ['white', 'black', 'red'],
    };
    expect(getCaptureSquares(board, pawn)).toHaveLength(2);
  });
});
