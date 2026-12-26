import { describe, it, expect } from 'vitest';
import type { PieceInstance, PlayerColor, Position, File, Rank, BoardDimensions, BoardSize, GameState } from '../types';
import { ALL_PIECES, PIECE_BY_ID } from '../pieces/pieceDefinitions';
import { getPromotionDescription, getPromotionOptionsForPiece, isPawnType, isPromotionMove } from './promotion';

function sq(s: string): Position {
  return { file: s[0] as File, rank: Number(s.slice(1)) as Rank };
}

function pawn(owner: PlayerColor, square: string): PieceInstance {
  return {
    id: `${owner}-pawn`,
    typeId: 'pawn',
    owner,
    position: sq(square),
    hasMoved: true,
    isFrozen: false,
  };
}

const PAWN = PIECE_BY_ID['pawn']!;
const THREE: BoardDimensions & { boardSize: BoardSize } = { files: 24, ranks: 4, boardSize: '3player' };
const EIGHT: BoardDimensions & { boardSize: BoardSize } = { files: 8, ranks: 8, boardSize: '8x8' };

// 3-player sections: a-h white, i-p black, q-x red. Rank 1 is each player's
// back rank; rank 4 is the inner rank at the centre of the board.

describe('isPromotionMove on the 3-player board', () => {
  const seats: { color: PlayerColor; home: string; opponents: string[] }[] = [
    { color: 'white', home: 'a', opponents: ['i', 'q'] },
    { color: 'black', home: 'i', opponents: ['q', 'a'] },
    { color: 'red', home: 'q', opponents: ['a', 'i'] },
  ];

  for (const { color, home, opponents } of seats) {
    describe(color, () => {
      it("promotes on each opponent's back rank", () => {
        for (const f of opponents) {
          const file = String.fromCharCode(f.charCodeAt(0) + 3); // a mid-section file
          expect(isPromotionMove(pawn(color, `${file}2`), PAWN, sq(`${file}1`), THREE)).toBe(true);
        }
      });

      it('does not promote at the centre of the board (any inner rank)', () => {
        for (const f of [home, ...opponents]) {
          const file = String.fromCharCode(f.charCodeAt(0) + 3);
          expect(isPromotionMove(pawn(color, `${file}3`), PAWN, sq(`${file}4`), THREE)).toBe(false);
        }
      });

      it('does not promote on its own back rank', () => {
        const file = String.fromCharCode(home.charCodeAt(0) + 3);
        expect(isPromotionMove(pawn(color, `${file}2`), PAWN, sq(`${file}1`), THREE)).toBe(false);
      });
    });
  }

  it('ignores non-pawn pieces', () => {
    const rook = { ...pawn('white', 'l2'), typeId: 'rook' };
    expect(isPromotionMove(rook, PIECE_BY_ID['rook']!, sq('l1'), THREE)).toBe(false);
  });
});

describe('isPromotionMove on a standard board (unchanged)', () => {
  it('white promotes on rank 8, black on rank 1', () => {
    expect(isPromotionMove(pawn('white', 'e7'), PAWN, sq('e8'), EIGHT)).toBe(true);
    expect(isPromotionMove(pawn('black', 'e2'), PAWN, sq('e1'), EIGHT)).toBe(true);
    expect(isPromotionMove(pawn('white', 'e6'), PAWN, sq('e7'), EIGHT)).toBe(false);
  });
});

describe('getPromotionDescription', () => {
  it('describes every draftable pawn-tier piece, matching the actual rule', () => {
    const pawns = ALL_PIECES.filter((p) => p.tier === 'pawn' && !p.promotionOnly);
    for (const p of pawns) {
      const text = getPromotionDescription(p);
      if (!isPawnType(p)) {
        expect(text, p.id).toBe('Does not promote.');
        continue;
      }
      const options = getPromotionOptionsForPiece(p, { board: { pieces: [] } } as unknown as GameState);
      // No pieces in play: fixed promotions give one option, the rest fall back to four
      expect(text, p.id).toContain(options.length === 1 ? `promotes to ${options[0].name}: ` : 'any capturing piece');
    }
  });

  it('says how the promoted piece moves', () => {
    expect(getPromotionDescription(PIECE_BY_ID['lance']!)).toBe(
      'On the last rank, promotes to Promoted Lance: Moves like a Gold General: orthogonally or diagonally forward.'
    );
  });

  it('is null for non-pawns and already-promoted pieces', () => {
    expect(getPromotionDescription(PIECE_BY_ID['rook']!)).toBeNull();
    expect(getPromotionDescription(PIECE_BY_ID['tokin']!)).toBeNull();
  });
});
