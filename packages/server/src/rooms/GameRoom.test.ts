/**
 * Offering your opponent the same random army or placement.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Server, Socket } from 'socket.io';
import type { DraftPick, RoomSettings, ServerToClientMessage, GameState } from '@hyper-fairy-chess/shared';
import { GameRoom } from './GameRoom.js';

const ARMY: DraftPick[] = [
  { pieceTypeId: 'queen', count: 1 },
  { pieceTypeId: 'rook', count: 2 },
  { pieceTypeId: 'pawn', count: 8 },
];
const OTHER_ARMY: DraftPick[] = [{ pieceTypeId: 'pawn', count: 5 }];

type Sent = ServerToClientMessage & { to: string };

function setup(placementMode: 'alternating' | 'blind' = 'alternating') {
  const settings: RoomSettings = {
    budget: 600, boardSize: '8x8', draftTimeLimit: null, moveTimeLimit: null, placementMode, isPlaytest: true,
  };
  const sent: Sent[] = [];
  const io = {
    to: (to: string) => ({ emit: (_e: string, m: ServerToClientMessage) => sent.push({ ...m, to }) }),
  } as unknown as Server;
  const room = new GameRoom('TEST', settings);
  const socket = (id: string) =>
    ({ id, join: () => {}, leave: () => {}, emit: () => {}, nsp: { server: io } }) as unknown as Socket;
  room.addPlayer(socket('s1'), 'One');
  room.addPlayer(socket('s2'), 'Two');
  vi.advanceTimersByTime(20_000);

  const byColor = Object.fromEntries(room.getPlayers().map((p) => [p.color, p.id]));
  const last = <T extends ServerToClientMessage['type']>(type: T) =>
    sent.filter((m) => m.type === type).at(-1) as Extract<Sent, { type: T }> | undefined;
  return { room, sent, last, white: byColor.white, black: byColor.black };
}

/** Both draft the given armies and the reveal finishes. */
function toPlacement(t: ReturnType<typeof setup>, blackArmy = ARMY) {
  t.room.submitDraft(t.white, ARMY);
  t.room.submitDraft(t.black, blackArmy);
  vi.advanceTimersByTime(5_000);
  expect(t.room.getPhase()).toBe('placement');
}

function expectMirrored(state: GameState) {
  const squares = (color: string, flip: boolean) =>
    state.board.pieces
      .filter((p) => p.owner === color)
      .map((p) => `${p.typeId}@${p.position!.file}${flip ? 9 - p.position!.rank : p.position!.rank}`)
      .sort();
  expect(squares('white', false)).toHaveLength(12);
  expect(squares('black', true)).toEqual(squares('white', false));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('offering the same army', () => {
  it('gives both players the army when accepted, once', () => {
    const t = setup();
    expect(t.room.offerSame(t.white, 'army', ARMY).success).toBe(true);
    expect(t.last('SAME_OFFER')!.offer).toEqual({ kind: 'army', from: 'white', draft: ARMY });

    t.room.respondToSameOffer(t.black, true);
    expect(t.last('DRAFT_REVEAL')).toMatchObject({ whiteDraft: ARMY, blackDraft: ARMY });
    expect(t.last('SAME_OFFER')!.offer).toBeNull();

    t.room.respondToSameOffer(t.black, true);
    expect(t.room.offerSame(t.white, 'army', ARMY).success).toBe(false);
    expect(t.sent.filter((m) => m.type === 'DRAFT_REVEAL')).toHaveLength(1);
    vi.advanceTimersByTime(5_000);
    expect(t.room.getPhase()).toBe('placement');
  });

  it('cannot be accepted by the player offering, and changes nothing when declined', () => {
    const t = setup();
    t.room.offerSame(t.white, 'army', ARMY);
    t.room.respondToSameOffer(t.white, true);
    expect(t.last('DRAFT_REVEAL')).toBeUndefined();

    t.room.respondToSameOffer(t.black, false);
    expect(t.last('SAME_OFFER')).toMatchObject({ offer: null, declinedBy: 'black' });
    t.room.respondToSameOffer(t.black, true);
    expect(t.last('DRAFT_REVEAL')).toBeUndefined();
  });

  it('refuses an army over budget or a malformed one', () => {
    const t = setup();
    expect(t.room.offerSame(t.white, 'army', [{ pieceTypeId: 'queen', count: 50 }]).success).toBe(false);
    expect(t.room.offerSame(t.white, 'army', undefined).success).toBe(false);
    expect(t.last('SAME_OFFER')).toBeUndefined();
  });

  it('lapses when both players lock in their own armies', () => {
    const t = setup();
    t.room.offerSame(t.white, 'army', ARMY);
    toPlacement(t, OTHER_ARMY);
    expect(t.last('SAME_OFFER')!.offer).toBeNull();
    expect(t.last('DRAFT_REVEAL')!.blackDraft).toEqual(OTHER_ARMY);
  });
});

describe('offering the same placement', () => {
  it('completes a mirrored placement in alternating mode, keeping what the offerer placed', () => {
    const t = setup();
    toPlacement(t);
    const { placementState } = t.last('PLACEMENT_START')!;
    const queen = placementState.whitePiecesToPlace.find((p) => p.typeId === 'queen')!;
    const pawn = placementState.blackPiecesToPlace.find((p) => p.typeId === 'pawn')!;
    t.room.placePiece(t.white, queen.id, { file: 'e', rank: 1 });
    t.room.placePiece(t.black, pawn.id, { file: 'a', rank: 7 });

    expect(t.room.offerSame(t.white, 'placement').success).toBe(true);
    t.room.respondToSameOffer(t.black, true);
    const { gameState } = t.last('GAME_START')!;
    expectMirrored(gameState);
    expect(gameState.board.pieces.find((p) => p.id === queen.id)!.position).toEqual({ file: 'e', rank: 1 });
    expect(t.room.isPlaying()).toBe(true);
  });

  it('completes a mirrored placement in blind mode without revealing squares in the offer', () => {
    const t = setup('blind');
    toPlacement(t);
    const { placementState } = t.last('PLACEMENT_START')!;
    const king = placementState.blackPiecesToPlace.find((p) => p.typeId === 'king')!;
    t.room.handleBlindPlacePiece(t.black, king.id, { file: 'd', rank: 8 });

    t.room.offerSame(t.black, 'placement');
    expect(t.last('SAME_OFFER')!.offer).toEqual({ kind: 'placement', from: 'black' });
    t.room.respondToSameOffer(t.white, true);
    const { gameState } = t.last('GAME_START')!;
    expectMirrored(gameState);
    expect(gameState.board.pieces.find((p) => p.id === king.id)!.position).toEqual({ file: 'd', rank: 8 });
  });

  it('is refused when the armies differ', () => {
    const t = setup();
    toPlacement(t, OTHER_ARMY);
    expect(t.room.offerSame(t.white, 'placement').success).toBe(false);
  });
});
