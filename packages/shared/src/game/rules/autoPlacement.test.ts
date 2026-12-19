import { describe, it, expect } from 'vitest';
import type { BoardSize, BoardState, PieceInstance, PlayerColor } from '../types';
import { positionToString } from '../types';
import { PIECE_BY_ID } from '../pieces/pieceDefinitions';
import {
  createEmptyDraft,
  addPieceToDraft,
  createPiecesFromDraft,
  generateRandomDraft,
  getAvailablePieces,
} from './draft';
import { getPlacementZones } from './placement';
import { applyPlacementClick, planAutoPlacement } from './autoPlacement';
import {
  createEmptyGameState,
  createThreePlayerGameState,
  createFourPlayerGameState,
} from './moveExecution';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function emptyBoard(boardSize: BoardSize): BoardState {
  if (boardSize === '3player') return createThreePlayerGameState(0).board;
  if (boardSize === '4player') return createFourPlayerGameState(0).board;
  return createEmptyGameState(boardSize, 0).board;
}

const SEATS: Record<string, PlayerColor[]> = {
  '8x8': ['white', 'black'],
  '10x8': ['white', 'black'],
  '10x10': ['white', 'black'],
  '3player': ['white', 'black', 'red'],
  '4player': ['white', 'blue', 'black', 'red'],
};

/** Every placed piece sits on its own square, and every square is distinct. */
function expectConsistent(board: BoardState) {
  const keys = board.pieces.map((p) => positionToString(p.position!));
  expect(new Set(keys).size).toBe(keys.length);
  for (const p of board.pieces) {
    expect(board.positionMap.get(positionToString(p.position!))).toBe(p.id);
  }
}

describe('planAutoPlacement', () => {
  for (const boardSize of Object.keys(SEATS) as BoardSize[]) {
    it(`places every piece of random armies on ${boardSize}`, () => {
      for (let seed = 1; seed <= 15; seed++) {
        const rng = seeded(seed);
        let board = emptyBoard(boardSize);
        for (const color of SEATS[boardSize]) {
          const multi = boardSize === '3player' || boardSize === '4player';
          // Heralds can't always be placed on the 3- and 4-player boards even by
          // hand (a known placement-rule gap), so leave them out there.
          const available = multi
            ? getAvailablePieces().filter((p) => p.id !== 'herald')
            : getAvailablePieces();
          const draft = generateRandomDraft(available, 600, multi ? '8x8' : boardSize, rng);
          const pieces = createPiecesFromDraft(draft, color);
          const plan = planAutoPlacement(board, pieces, color, boardSize, rng);
          expect(plan.steps.length, `${boardSize} ${color} seed ${seed}`).toBe(pieces.length);
          board = plan.board;
          expectConsistent(board);
        }
      }
    });
  }

  it('puts each piece inside its owner\'s placement zone', () => {
    const rng = seeded(7);
    let board = emptyBoard('8x8');
    for (const color of ['white', 'black'] as PlayerColor[]) {
      const draft = generateRandomDraft(getAvailablePieces(), 900, '8x8', rng);
      board = planAutoPlacement(board, createPiecesFromDraft(draft, color), color, '8x8', rng).board;
      const zoneKeys = new Set(getPlacementZones('8x8', color).map((z) => positionToString(z.position)));
      for (const p of board.pieces.filter((q) => q.owner === color)) {
        expect(zoneKeys.has(positionToString(p.position!))).toBe(true);
      }
    }
  });

  it('handles Heralds: they stand on the pawn rank, and every pawn still fits', () => {
    let draft = createEmptyDraft();
    draft = addPieceToDraft(draft, PIECE_BY_ID['herald']!);
    draft = addPieceToDraft(draft, PIECE_BY_ID['herald']!);
    for (let i = 0; i < 8; i++) draft = addPieceToDraft(draft, PIECE_BY_ID['pawn']!);
    for (let seed = 1; seed <= 20; seed++) {
      const pieces = createPiecesFromDraft(draft, 'white');
      const plan = planAutoPlacement(emptyBoard('8x8'), pieces, 'white', '8x8', seeded(seed));
      expect(plan.steps.length).toBe(pieces.length);
      for (const h of plan.board.pieces.filter((p) => p.typeId === 'herald')) {
        expect(h.position!.rank).toBe(2);
      }
      expectConsistent(plan.board);
    }
  });
});

describe('applyPlacementClick', () => {
  const pieces = (color: PlayerColor, ...ids: string[]): PieceInstance[] => {
    let d = createEmptyDraft();
    for (const id of ids) d = addPieceToDraft(d, PIECE_BY_ID[id]!);
    return createPiecesFromDraft(d, color);
  };

  it('rejects a square outside the placement zone', () => {
    const [rook] = pieces('white', 'rook');
    expect(applyPlacementClick(emptyBoard('8x8'), rook, { file: 'd', rank: 5 } as any, 'white', '8x8')).toBeNull();
  });

  it('moves a pawn to the back rank when a Herald takes its square', () => {
    const army = pieces('white', 'pawn', 'herald');
    const pawn = army.find((p) => p.typeId === 'pawn')!;
    const herald = army.find((p) => p.typeId === 'herald')!;
    let board = applyPlacementClick(emptyBoard('8x8'), pawn, { file: 'a', rank: 2 } as any, 'white', '8x8')!;
    board = applyPlacementClick(board, herald, { file: 'a', rank: 1 } as any, 'white', '8x8')!;
    const byId = (id: string) => board.pieces.find((p) => p.id === id)!.position;
    expect(byId(herald.id)).toEqual({ file: 'a', rank: 2 });
    expect(byId(pawn.id)).toEqual({ file: 'a', rank: 1 });
    expectConsistent(board);
  });
});
