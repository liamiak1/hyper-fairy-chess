import { describe, it, expect } from 'vitest';
import type { BoardSize, BoardState, PlayerColor } from '../types';
import { positionToString } from '../types';
import { addPieceToDraft, createEmptyDraft, createPiecesFromDraft, generateRandomDraft, getAvailablePieces } from './draft';
import { planAutoPlacement } from './autoPlacement';
import { createPlacementStateFromDrafts, getPlacementZones, isPlacementComplete } from './placement';
import { PIECE_BY_ID } from '../pieces/pieceDefinitions';
import { copyPlacement, getMatchingSquare, getSamePlacementRecipients, isSameArmy } from './samePlacement';
import { createEmptyGameState, createFourPlayerGameState, createThreePlayerGameState } from './moveExecution';

const SEATS: Partial<Record<BoardSize, PlayerColor[]>> = {
  '8x8': ['white', 'black'],
  '10x8': ['white', 'black'],
  '10x10': ['white', 'black'],
  '3player': ['white', 'black', 'red'],
  '4player': ['white', 'blue', 'black', 'red'],
};

function emptyBoard(size: BoardSize): BoardState {
  if (size === '3player') return createThreePlayerGameState(0).board;
  if (size === '4player') return createFourPlayerGameState(0).board;
  return createEmptyGameState(size, 0).board;
}

const at = (board: BoardState, color: PlayerColor) =>
  Object.fromEntries(
    board.pieces.filter((p) => p.owner === color).map((p) => [positionToString(p.position!), p.typeId])
  );

describe('getMatchingSquare', () => {
  const match = (file: string, rank: number, to: PlayerColor, size: BoardSize) =>
    positionToString(getMatchingSquare({ file, rank } as never, 'white', to, size)!);

  it('mirrors for black and follows each side on the 3- and 4-player boards', () => {
    expect(match('a', 1, 'black', '8x8')).toBe('a8');
    expect(match('c', 2, 'black', '10x10')).toBe('c9');
    expect(match('b', 1, 'black', '3player')).toBe('j1');
    expect(match('b', 2, 'red', '3player')).toBe('r2');
    expect(match('c', 1, 'red', '4player')).toBe('a3');
    expect(match('j', 2, 'blue', '4player')).toBe('k10');
  });
});

describe('copyPlacement', () => {
  for (const [size, seats] of Object.entries(SEATS) as [BoardSize, PlayerColor[]][]) {
    it(`copies random placements to every side on ${size}`, () => {
      const types = getAvailablePieces().filter((p) => p.id !== 'herald' || !size.endsWith('player'));
      for (let n = 0; n < 15; n++) {
        const draft = generateRandomDraft(types, 450, size);
        const [first, ...others] = seats;
        const plan = planAutoPlacement(emptyBoard(size), createPiecesFromDraft(draft, first), first, size);
        let board = plan.board;
        for (const color of others) {
          board = copyPlacement(board, first, color, createPiecesFromDraft(draft, color), size)!;
          for (const [square, typeId] of Object.entries(at(board, first))) {
            const position = board.pieces.find((p) => p.owner === first && positionToString(p.position!) === square)!.position!;
            expect(at(board, color)[positionToString(getMatchingSquare(position, first, color, size)!)]).toBe(typeId);
          }
        }
        expect(board.positionMap.size).toBe(board.pieces.length);
        expect(board.pieces.length).toBe(plan.board.pieces.length * seats.length);
      }
    });
  }

  it('keeps a Herald and the pawn behind it in place', () => {
    let draft = createEmptyDraft();
    for (const id of ['herald', ...Array(8).fill('pawn').slice(0, 7)]) draft = addPieceToDraft(draft, PIECE_BY_ID[id]);
    const plan = planAutoPlacement(emptyBoard('8x8'), createPiecesFromDraft(draft, 'white'), 'white', '8x8');
    const board = copyPlacement(plan.board, 'white', 'black', createPiecesFromDraft(draft, 'black'), '8x8')!;
    const herald = board.pieces.find((p) => p.typeId === 'herald' && p.owner === 'black')!;
    expect(herald.position!.rank).toBe(7);
  });

  it('moves pieces that were already placed', () => {
    const draft = addPieceToDraft(createEmptyDraft(), PIECE_BY_ID['rook']);
    const white = planAutoPlacement(emptyBoard('8x8'), createPiecesFromDraft(draft, 'white'), 'white', '8x8').board;
    const [king, rook] = createPiecesFromDraft(draft, 'black');
    const half = planAutoPlacement(white, [rook], 'black', '8x8').board;
    const board = copyPlacement(half, 'white', 'black', [king], '8x8')!;
    expect(Object.values(at(board, 'black')).sort()).toEqual(['king', 'rook']);
    expect(board.positionMap.size).toBe(4);
  });

  it('refuses when the armies differ', () => {
    const rook = addPieceToDraft(createEmptyDraft(), PIECE_BY_ID['rook']);
    const white = planAutoPlacement(emptyBoard('8x8'), createPiecesFromDraft(rook, 'white'), 'white', '8x8').board;
    const king = createPiecesFromDraft(createEmptyDraft(), 'black');
    expect(copyPlacement(white, 'white', 'black', king, '8x8')).toBeNull();
    expect(isSameArmy(createPiecesFromDraft(rook, 'white'), king)).toBe(false);
  });
});

describe('getSamePlacementRecipients', () => {
  it('lists players with the same army who are still placing', () => {
    const draft = addPieceToDraft(createEmptyDraft(), PIECE_BY_ID['rook']);
    const state = createPlacementStateFromDrafts(draft, draft);
    const board = planAutoPlacement(emptyBoard('8x8'), state.whitePiecesToPlace, 'white', '8x8').board;
    const placed = { ...state, whitePiecesToPlace: [] };
    expect(getSamePlacementRecipients(board, placed, 'white', '8x8')).toEqual(['black']);
    const done = { ...placed, blackPiecesToPlace: [] };
    expect(isPlacementComplete(done)).toBe(true);
    expect(getSamePlacementRecipients(board, done, 'white', '8x8')).toEqual([]);
  });
});
