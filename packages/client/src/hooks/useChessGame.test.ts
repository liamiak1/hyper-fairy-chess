/**
 * Local games: giving the other players the same random army or placement.
 */

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlayerColor } from '@hyper-fairy-chess/shared';
import { generateRandomDraft, getAvailablePieces, getMatchingSquare } from '@hyper-fairy-chess/shared';
import { useChessGame } from './useChessGame';

type Mode = Parameters<typeof useChessGame>[0];
let root: Root;
let game: ReturnType<typeof useChessGame>;

function start(mode: Mode, aiColor?: PlayerColor, seats?: PlayerColor[]) {
  const Host = () => {
    // eslint-disable-next-line react-hooks/globals -- hands the hook to the tests
    game = useChessGame(mode, aiColor, seats);
    return null;
  };
  root = createRoot(document.createElement('div'));
  act(() => root.render(createElement(Host)));
  act(() => game.startDraft(500));
}

function draftRandom(sameForOthers: boolean) {
  const types = getAvailablePieces().filter((p) => p.id !== 'herald');
  act(() => game.loadDraft(generateRandomDraft(types, 500, game.gameState.boardSize)));
  act(() => game.confirmDraft(sameForOthers));
}

function expectSamePlacement(from: PlayerColor, to: PlayerColor) {
  const { board, boardSize } = game.gameState;
  const model = board.pieces.filter((p) => p.owner === from);
  expect(model.length).toBeGreaterThan(1);
  for (const piece of model) {
    const square = getMatchingSquare(piece.position!, from, to, boardSize)!;
    const twin = board.pieces.find((p) => p.id === board.positionMap.get(`${square.file}${square.rank}`));
    expect(twin).toMatchObject({ owner: to, typeId: piece.typeId });
  }
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('Worker', class { postMessage() {} terminate() {} });
  vi.useFakeTimers();
});
afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('same random army', () => {
  it('skips the other drafts and gives everyone the army', () => {
    start('draft', undefined, ['white', 'black', 'red', 'blue']);
    expect(game.sameArmyRecipients).toEqual(['blue', 'black', 'red']);
    draftRandom(true);
    expect(game.isPlacementPhase).toBe(true);
    const types = (list?: { typeId: string }[]) => list?.map((p) => p.typeId);
    const ps = game.placementState!;
    for (const list of [ps.blackPiecesToPlace, ps.redPiecesToPlace, ps.bluePiecesToPlace]) {
      expect(types(list)).toEqual(types(ps.whitePiecesToPlace));
    }
  });

  it('is optional, and never replaces an army already confirmed', () => {
    start('draft');
    draftRandom(false);
    expect(game.showHandoff).toBe(true);
    act(() => game.acknowledgeHandoff());
    expect(game.currentDrafter).toBe('black');
    expect(game.sameArmyRecipients).toEqual([]);
  });
});

describe('same random placement', () => {
  it('gives the opponent the same placement and starts the game', () => {
    start('draft');
    draftRandom(true);
    act(() => game.autoPlace());
    expect(game.samePlacementOffer).toEqual({ from: 'white', to: ['black'] });
    act(() => game.respondSamePlacement(true));
    expect(game.gameState.phase).toBe('play');
    expectSamePlacement('white', 'black');
  });

  it('works for several players, leaving out one who places their own', () => {
    start('draft', undefined, ['white', 'black', 'red', 'blue']);
    draftRandom(true);
    act(() => game.autoPlace());
    act(() => game.selectPieceToPlace(game.piecesToPlace[0]));
    act(() => game.placePiece(game.validPlacementSquares[0]));
    expect(game.samePlacementOffer).toEqual({ from: 'white', to: ['black', 'red'] });
    act(() => game.respondSamePlacement(true));
    expectSamePlacement('white', 'black');
    expectSamePlacement('white', 'red');
    expect(game.placementState!.currentPlacer).toBe('blue');
    expect(game.placementState!.bluePiecesToPlace!.length).toBeGreaterThan(0);
  });

  it('holds the AI until the player answers', () => {
    start('draft', 'black');
    draftRandom(true);
    act(() => game.autoPlace());
    const placed = game.gameState.board.pieces.length;
    act(() => vi.advanceTimersByTime(2_000));
    expect(game.gameState.board.pieces.length).toBe(placed);
    act(() => game.respondSamePlacement(false));
    act(() => vi.advanceTimersByTime(200));
    expect(game.gameState.board.pieces.length).toBeGreaterThan(placed);
  });

  it('is not offered when the armies differ', () => {
    start('draft');
    draftRandom(false);
    act(() => game.acknowledgeHandoff());
    act(() => game.confirmDraft());
    act(() => game.autoPlace());
    expect(game.samePlacementOffer).toBeNull();
  });
});
