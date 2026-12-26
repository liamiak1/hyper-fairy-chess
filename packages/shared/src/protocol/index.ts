/**
 * WebSocket Protocol Types for Online Multiplayer
 */

import type {
  BoardSize,
  GameState,
  PlayerColor,
  Position,
  Move,
  GameResult,
} from '../game/types';
import type { PlacementState } from '../game/rules/placement';

// =============================================================================
// Base Types
// =============================================================================

export type PlayerRole = 'white' | 'black' | 'spectator';

// Room phase type for online multiplayer (distinct from local game phase)
export type RoomPhase = 'waiting' | 'drafting' | 'placement' | 'playing' | 'ended';

// Draft pick sent over the wire (simplified from PlayerDraft)
export interface DraftPick {
  pieceTypeId: string;
  count: number;
}

export interface PlayerInfo {
  id: string;
  name: string;
  color: PlayerColor | null;
  connected: boolean;
  isAccountUser: boolean;
  eloRating?: number; // ELO rating for account users
}

export interface RoomSettings {
  budget: number;
  boardSize: BoardSize;
  draftTimeLimit: number | null; // seconds, null = no limit
  moveTimeLimit: number | null; // seconds per move, null = no limit
  placementMode: 'alternating' | 'blind'; // alternating = take turns, blind = simultaneous hidden
  isPlaytest: boolean; // if true, game results and stats are not recorded
}

// =============================================================================
// Base Message Types
// =============================================================================

export interface ServerMessage {
  type: string;
  timestamp: number;
}

export interface ClientMessage {
  type: string;
  timestamp: number;
  roomCode?: string;
}

// =============================================================================
// Room Management Messages
// =============================================================================

// Client -> Server
export interface CreateRoomMessage extends ClientMessage {
  type: 'CREATE_ROOM';
  playerName: string;
  sessionToken?: string;
  settings: RoomSettings;
}

export interface JoinRoomMessage extends ClientMessage {
  type: 'JOIN_ROOM';
  roomCode: string;
  playerName: string;
  sessionToken?: string;
}

export interface LeaveRoomMessage extends ClientMessage {
  type: 'LEAVE_ROOM';
}

// Server -> Client
export interface ColorsAssignedMessage extends ServerMessage {
  type: 'COLORS_ASSIGNED';
  yourColor: PlayerColor;
}

export interface RoomCreatedMessage extends ServerMessage {
  type: 'ROOM_CREATED';
  roomCode: string;
  playerId: string;
  role: PlayerRole;
  settings: RoomSettings;
}

export interface RoomJoinedMessage extends ServerMessage {
  type: 'ROOM_JOINED';
  roomCode: string;
  playerId: string;
  role: PlayerRole;
  settings: RoomSettings;
  players: PlayerInfo[];
  phase: RoomPhase;
}

export interface PlayerJoinedMessage extends ServerMessage {
  type: 'PLAYER_JOINED';
  player: PlayerInfo;
}

export interface PlayerLeftMessage extends ServerMessage {
  type: 'PLAYER_LEFT';
  playerId: string;
  reason: 'left' | 'disconnected' | 'timeout';
}

export interface PlayerReconnectedMessage extends ServerMessage {
  type: 'PLAYER_RECONNECTED';
  playerId: string;
}

export interface RoomErrorMessage extends ServerMessage {
  type: 'ROOM_ERROR';
  error: 'NOT_FOUND' | 'FULL' | 'ALREADY_STARTED' | 'INVALID_CODE';
  message: string;
}

// =============================================================================
// Draft Phase Messages
// =============================================================================

// Server -> Client
export interface DraftCountdownMessage extends ServerMessage {
  type: 'DRAFT_COUNTDOWN';
  timeRemaining: number;
}

export interface DraftStartMessage extends ServerMessage {
  type: 'DRAFT_START';
  budget: number;
  boardSize: BoardSize;
  timeLimit: number; // seconds
}

// Client -> Server
export interface DraftSubmitMessage extends ClientMessage {
  type: 'DRAFT_SUBMIT';
  draft: DraftPick[];
}

// Client -> Server: retract a previously submitted draft (only valid while opponent hasn't locked)
export interface DraftRetractMessage extends ClientMessage {
  type: 'DRAFT_RETRACT';
}

// Server -> Client
export interface DraftSubmittedMessage extends ServerMessage {
  type: 'DRAFT_SUBMITTED';
  playerId: string; // Which player submitted (doesn't reveal content)
}

// Server -> Client: a player has retracted their draft
export interface DraftRetractedMessage extends ServerMessage {
  type: 'DRAFT_RETRACTED';
  playerId: string;
}

export interface DraftRevealMessage extends ServerMessage {
  type: 'DRAFT_REVEAL';
  whiteDraft: DraftPick[];
  blackDraft: DraftPick[];
}

export interface DraftTimeoutMessage extends ServerMessage {
  type: 'DRAFT_TIMEOUT';
  defaultedPlayer: PlayerColor;
}

// =============================================================================
// Placement Phase Messages
// =============================================================================

// Server -> Client
export interface PlacementStartMessage extends ServerMessage {
  type: 'PLACEMENT_START';
  placementState: PlacementState;
  gameState: GameState; // Initial empty board state
}

// Client -> Server
export interface PlacePieceMessage extends ClientMessage {
  type: 'PLACE_PIECE';
  pieceId: string;
  position: Position;
}

// Server -> Client
export interface PiecePlacedMessage extends ServerMessage {
  type: 'PIECE_PLACED';
  pieceId: string;
  position: Position;
  actualPosition?: Position; // For Herald special placement
  pawnSwap?: {
    pawnId: string;
    newPosition: Position;
  };
  nextPlacer: PlayerColor;
  placementState: PlacementState;
  gameState: GameState; // Board state with placed pieces
}

export interface PlacementErrorMessage extends ServerMessage {
  type: 'PLACEMENT_ERROR';
  error: string;
  placementState: PlacementState;
}

export interface PlacementCompleteMessage extends ServerMessage {
  type: 'PLACEMENT_COMPLETE';
  gameState: GameState;
}

// =============================================================================
// Blind Placement Phase Messages
// =============================================================================

// Client -> Server: Place a piece (position stored privately on server)
export interface BlindPlacePieceMessage extends ClientMessage {
  type: 'BLIND_PLACE_PIECE';
  pieceId: string;
  position: Position;
}

// Client -> Server: Remove a placed piece (to reposition)
export interface BlindUnplacePieceMessage extends ClientMessage {
  type: 'BLIND_UNPLACE_PIECE';
  pieceId: string;
}

// Client -> Server: Signal ready (all pieces placed)
export interface BlindPlacementReadyMessage extends ClientMessage {
  type: 'BLIND_PLACEMENT_READY';
}

// Client -> Server: Cancel ready to make changes
export interface BlindPlacementUnreadyMessage extends ClientMessage {
  type: 'BLIND_PLACEMENT_UNREADY';
}

// Server -> Client: Confirm placement to placing player only
export interface BlindPlacementConfirmMessage extends ServerMessage {
  type: 'BLIND_PLACEMENT_CONFIRM';
  pieceId: string;
  typeId: string; // Piece type ID (e.g., 'shogi-pawn', 'phantom-king')
  position: Position;
  actualPosition?: Position; // For Herald special placement
  pawnSwap?: {
    pawnId: string;
    newPosition: Position;
  };
}

// Server -> Client: Confirm unplace to placing player only
export interface BlindUnplaceConfirmMessage extends ServerMessage {
  type: 'BLIND_UNPLACE_CONFIRM';
  pieceId: string;
  piece: {
    id: string;
    typeId: string;
    owner: PlayerColor;
  };
}

// Server -> Client: Notify ready status change
export interface BlindReadyStatusMessage extends ServerMessage {
  type: 'BLIND_READY_STATUS';
  color: PlayerColor;
  ready: boolean;
}

// Server -> Client: Reveal when both ready - game starts
export interface BlindPlacementRevealMessage extends ServerMessage {
  type: 'BLIND_PLACEMENT_REVEAL';
  gameState: GameState;
}

// =============================================================================
// Play Phase Messages
// =============================================================================

// Client -> Server
export interface MakeMoveMessage extends ClientMessage {
  type: 'MAKE_MOVE';
  from: Position;
  to: Position;
  promotionPieceType?: string;
}

export interface OfferDrawMessage extends ClientMessage {
  type: 'OFFER_DRAW';
}

export interface RespondDrawMessage extends ClientMessage {
  type: 'RESPOND_DRAW';
  accept: boolean;
}

export interface ResignMessage extends ClientMessage {
  type: 'RESIGN';
}

// Server -> Client
export interface MoveMadeMessage extends ServerMessage {
  type: 'MOVE_MADE';
  move: Move;
  gameState: GameState;
}

export interface MoveRejectedMessage extends ServerMessage {
  type: 'MOVE_REJECTED';
  reason: 'INVALID_MOVE' | 'NOT_YOUR_TURN' | 'GAME_OVER';
  message: string;
  correctState: GameState; // Correct state to resync to
}

export interface DrawOfferedMessage extends ServerMessage {
  type: 'DRAW_OFFERED';
  by: PlayerColor;
}

export interface DrawDeclinedMessage extends ServerMessage {
  type: 'DRAW_DECLINED';
}

export interface GameOverMessage extends ServerMessage {
  type: 'GAME_OVER';
  result: GameResult;
  finalState: GameState;
}

export interface EloUpdateMessage extends ServerMessage {
  type: 'ELO_UPDATE';
  whiteEloChange: number;
  blackEloChange: number;
  whiteNewElo: number;
  blackNewElo: number;
}

// =============================================================================
// Lobby Messages
// =============================================================================

export interface LobbyRoom {
  code: string;
  hostName: string;
  budget: number;
  boardSize: BoardSize;
  placementMode: 'alternating' | 'blind';
  draftTimeLimit: number | null;
  isPlaytest: boolean;
}

// Client -> Server
export interface GetLobbyMessage extends ClientMessage {
  type: 'GET_LOBBY';
}

// Server -> Client
export interface LobbyListMessage extends ServerMessage {
  type: 'LOBBY_LIST';
  rooms: LobbyRoom[];
}

export interface LobbyUpdatedMessage extends ServerMessage {
  type: 'LOBBY_UPDATED';
  rooms: LobbyRoom[];
}

// =============================================================================
// Connection & Sync Messages
// =============================================================================

// Client -> Server
export interface ReconnectMessage extends ClientMessage {
  type: 'RECONNECT';
  roomCode: string;
  playerId: string;
  sessionToken?: string;
}

// Server -> Client
export interface SyncStateMessage extends ServerMessage {
  type: 'SYNC_STATE';
  phase: RoomPhase;
  settings: RoomSettings;
  players: PlayerInfo[];
  myColor: PlayerColor | null;
  gameState?: GameState;
  placementState?: PlacementState;
  whiteDraft?: DraftPick[];
  blackDraft?: DraftPick[];
  draftState?: {
    myDraft?: DraftPick[];
    opponentSubmitted: boolean;
    timeRemaining: number;
  };
  blindPlacementState?: {
    myPlacedPieces: Array<{ pieceId: string; typeId: string; position: Position }>;
    myReady: boolean;
    opponentReady: boolean;
  };
  sameOffer?: SameOffer;
}

export interface GameStartMessage extends ServerMessage {
  type: 'GAME_START';
  gameState: GameState;
}

export interface PlayerDisconnectedMessage extends ServerMessage {
  type: 'PLAYER_DISCONNECTED';
  playerId: string;
  timeoutSeconds: number;
}

// Client -> Server
export interface PingMessage extends ClientMessage {
  type: 'PING';
}

// Server -> Client
export interface PongMessage extends ServerMessage {
  type: 'PONG';
  serverTime: number;
}

// =============================================================================
// Rematch Messages
// =============================================================================

// Client -> Server
export interface ProposeRematchMessage extends ClientMessage {
  type: 'PROPOSE_REMATCH';
}

// Server -> Client
export interface RematchProposedMessage extends ServerMessage {
  type: 'REMATCH_PROPOSED';
  by: PlayerColor;
}

// Server -> Client (when both players have proposed/accepted)
export interface RematchStartMessage extends ServerMessage {
  type: 'REMATCH_START';
  placementState: PlacementState;
  gameState: GameState;
}

// =============================================================================
// Offering the opponent the same random army or placement
// =============================================================================

/**
 * An open offer. An army offer shows the army; a placement offer deliberately
 * doesn't say where the pieces are, as blind placements are secret.
 */
export type SameOffer =
  | { kind: 'army'; from: PlayerColor; draft: DraftPick[] }
  | { kind: 'placement'; from: PlayerColor };

// Client -> Server
export interface OfferSameMessage extends ClientMessage {
  type: 'OFFER_SAME';
  kind: SameOffer['kind'];
  draft?: DraftPick[]; // for an army
}

// Client -> Server: answer the opponent's offer, or (accept: false) withdraw your own
export interface RespondSameMessage extends ClientMessage {
  type: 'RESPOND_SAME';
  accept: boolean;
}

// Server -> Client: the offer now open, or null once it is answered or lapses
export interface SameOfferMessage extends ServerMessage {
  type: 'SAME_OFFER';
  offer: SameOffer | null;
  declinedBy?: PlayerColor;
}

// =============================================================================
// Union Types for Message Handling
// =============================================================================

export type ClientToServerMessage =
  | CreateRoomMessage
  | JoinRoomMessage
  | LeaveRoomMessage
  | GetLobbyMessage
  | DraftSubmitMessage
  | DraftRetractMessage
  | PlacePieceMessage
  | BlindPlacePieceMessage
  | BlindUnplacePieceMessage
  | BlindPlacementReadyMessage
  | BlindPlacementUnreadyMessage
  | MakeMoveMessage
  | OfferDrawMessage
  | RespondDrawMessage
  | ResignMessage
  | ReconnectMessage
  | PingMessage
  | OfferSameMessage
  | RespondSameMessage
  | ProposeRematchMessage;

export type ServerToClientMessage =
  | ColorsAssignedMessage
  | RoomCreatedMessage
  | RoomJoinedMessage
  | PlayerJoinedMessage
  | PlayerLeftMessage
  | PlayerReconnectedMessage
  | RoomErrorMessage
  | DraftCountdownMessage
  | DraftStartMessage
  | DraftSubmittedMessage
  | DraftRetractedMessage
  | DraftRevealMessage
  | DraftTimeoutMessage
  | PlacementStartMessage
  | PiecePlacedMessage
  | PlacementErrorMessage
  | PlacementCompleteMessage
  | BlindPlacementConfirmMessage
  | BlindUnplaceConfirmMessage
  | BlindReadyStatusMessage
  | BlindPlacementRevealMessage
  | GameStartMessage
  | MoveMadeMessage
  | MoveRejectedMessage
  | DrawOfferedMessage
  | DrawDeclinedMessage
  | GameOverMessage
  | EloUpdateMessage
  | SyncStateMessage
  | PlayerDisconnectedMessage
  | PongMessage
  | SameOfferMessage
  | RematchProposedMessage
  | RematchStartMessage
  | LobbyListMessage
  | LobbyUpdatedMessage;
