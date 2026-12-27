/** Grasshopper checks, the squares a piece defends, and captured-piece totals. */

import { describe, it, expect } from 'vitest';
import type { BoardState, PieceInstance, PlayerColor, Position, File, Rank } from '../types';
import { positionToString } from '../types';
import { ALL_PIECES, PIECE_BY_ID } from '../pieces/pieceDefinitions';
import { createPositionMap } from '../board/boardUtils';
import { generatePseudoLegalMoves } from '../board/moveGeneration';
import { generateLegalMoves, getDefendedSquares, isInCheck } from './checkDetection';
import { calculateVictoryPoints, getCapturedPieces } from './gameEndDetection';

type Spec = [typeId: string, owner: PlayerColor, square: string];

function board(...specs: Spec[]): BoardState {
  const pieces: PieceInstance[] = specs.map(([typeId, owner, s]) => ({
    id: `${owner}-${typeId}-${s}`,
    typeId,
    owner,
    position: { file: s[0] as File, rank: Number(s.slice(1)) as Rank },
    hasMoved: true,
    isFrozen: false,
  }));
  return { dimensions: { files: 8, ranks: 8 }, pieces, positionMap: createPositionMap(pieces) };
}

const names = (squares: Position[]) => squares.map(positionToString).sort();
/** What the first piece defends */
const defended = (...specs: Spec[]) => {
  const b = board(...specs);
  return names(getDefendedSquares(b, b.pieces[0]));
};

describe('Grasshopper checks', () => {
  for (const royal of ['regent', 'king', 'phantom-king']) {
    it(`checks a ${royal} right behind the hurdle`, () => {
      expect(isInCheck(board(['grasshopper', 'white', 'd1'], ['pawn', 'black', 'd7'], [royal, 'black', 'd8']), 'black')).toBe(true);
    });
  }

  it('does not check without a hurdle, past a gap, or over a Fool', () => {
    const g: Spec = ['grasshopper', 'white', 'd1'];
    const r: Spec = ['regent', 'black', 'd8'];
    expect(isInCheck(board(g, r), 'black')).toBe(false);
    expect(isInCheck(board(g, ['pawn', 'black', 'd6'], r), 'black')).toBe(false);
    expect(isInCheck(board(g, ['fool', 'black', 'd7'], r), 'black')).toBe(false);
  });

  it('is copied by a Chameleon, which must land right behind the hurdle too', () => {
    const takes = (hurdle: string) => {
      const b = board(['chameleon', 'white', 'd1'], ['pawn', 'white', hurdle], ['grasshopper', 'black', 'd6']);
      return names(generatePseudoLegalMoves(b, b.pieces[0], null)).includes('d6');
    };
    expect(takes('d5')).toBe(true);
    expect(takes('d3')).toBe(false);
  });
});

describe('Camel taking the last royalty beside a Regent', () => {
  const position = (blackRegent: string) => {
    const b = board(
      ['lancer', 'black', 'f4'], ['regent', 'black', blackRegent], ['fairy-queen', 'black', 'e8'],
      ['regent', 'white', 'd1'], ['fairy-queen', 'white', 'e1'], ['grasshopper', 'white', 'g1']
    );
    b.hadMultipleRoyals = { white: true, black: true };
    return names(generateLegalMoves(b, b.pieces[0], null));
  };

  it('is illegal when the Regent, now a Queen, would attack your own Regent', () => {
    expect(position('d8')).toContain('g1');
    expect(position('d8')).not.toContain('e1');
  });

  it('is legal otherwise', () => {
    expect(position('b8')).toContain('e1');
  });
});

describe('getDefendedSquares', () => {
  it('marks friends a piece could recapture on, not enemies or blocked friends', () => {
    expect(
      defended(['rook', 'white', 'a1'], ['pawn', 'white', 'a4'], ['pawn', 'white', 'a6'], ['knight', 'black', 'd1'], ['bishop', 'white', 'b2'])
    ).toEqual(['a4']);
  });

  it('uses how a piece captures, not how it moves', () => {
    const friends: Spec[] = [['knight', 'white', 'd5'], ['knight', 'white', 'e5'], ['knight', 'white', 'f5']];
    expect(defended(['pawn', 'white', 'e4'], ...friends)).toEqual(['d5', 'f5']);
    expect(defended(['cannon', 'white', 'a1'], ['pawn', 'white', 'a3'], ['pawn', 'white', 'a6'])).toEqual(['a6']);
    expect(defended(['grasshopper', 'white', 'a1'], ['pawn', 'white', 'a3'], ['pawn', 'white', 'a4'])).toEqual(['a4']);
    expect(defended(['checker', 'white', 'c1'], ['pawn', 'white', 'd2'])).toEqual(['d2']);
    expect(defended(['immobilizer', 'white', 'a1'], ['pawn', 'white', 'a3'])).toEqual([]);
  });

  it('leaves out Kings and pieces that cannot be captured', () => {
    expect(defended(['queen', 'white', 'd4'], ['king', 'white', 'd5'], ['fool', 'white', 'e5'], ['pawn', 'white', 'e4'])).toEqual(['e4']);
  });
});

describe('captured pieces and points', () => {
  it('lists lost pieces by value and splits the points into taken and remaining', () => {
    const b = board(['king', 'white', 'a1'], ['pawn', 'white', 'a2'], ['queen', 'white', 'b1'], ['rook', 'white', 'c1'], ['rook', 'black', 'c8']);
    b.pieces = b.pieces.map((p) => (['pawn', 'queen'].includes(p.typeId) ? { ...p, position: null } : p));
    const lost = getCapturedPieces(b, 'white');
    expect(lost.pieces.map((p) => p.typeId)).toEqual(['queen', 'pawn']);
    expect(lost.points).toBe(105);
    expect(calculateVictoryPoints(b, 'white')).toBe(50);
    expect(getCapturedPieces(b, 'black')).toEqual({ pieces: [], points: 0 });
  });
});

describe('piece data', () => {
  it('says where every piece comes from', () => {
    expect(ALL_PIECES.filter((p) => !p.origin).map((p) => p.id)).toEqual([]);
  });

  it('prices the Camel at 17', () => {
    expect(PIECE_BY_ID['lancer']).toMatchObject({ name: 'Camel', cost: 17, victoryPoints: 17 });
  });
});
