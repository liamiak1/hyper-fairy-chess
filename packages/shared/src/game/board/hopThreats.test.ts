import { describe, it, expect } from 'vitest';
import type { BoardState, PieceInstance, PlayerColor, Position, File, Rank } from '../types';
import { createPositionMap } from './boardUtils';
import { getHopThreatSquares } from './moveGeneration';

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
  return getHopThreatSquares(board, pieces[0]).map((p) => `${p.file}${p.rank}`).sort();
}

describe('getHopThreatSquares', () => {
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

  it('is empty for frozen pieces and for other pieces', () => {
    const screen = piece('pawn', 'black', 'd3');
    expect(threats({ ...piece('cannon', 'white', 'd1'), isFrozen: true }, screen)).toEqual([]);
    expect(threats(piece('rook', 'white', 'd1'), screen)).toEqual([]);
  });
});
