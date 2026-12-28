/**
 * Core type definitions for Hyper Fairy Chess
 */

// =============================================================================
// Board & Position Types
// =============================================================================

// Files run a..x. Rectangular boards use at most a..l (12); the 3-player
// board is three 8-file sections laid end to end, so it needs all 24.
export type File =
  | 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h'
  | 'i' | 'j' | 'k' | 'l' | 'm' | 'n' | 'o' | 'p'
  | 'q' | 'r' | 's' | 't' | 'u' | 'v' | 'w' | 'x';
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface Position {
  file: File;
  rank: Rank;
}

export interface BoardDimensions {
  files: number; // 8, 10, etc.
  ranks: number; // 8, 10, etc.
}

export type BoardSize = '8x8' | '10x8' | '10x10' | '4player' | '3player';

export const BOARD_CONFIGS: Record<BoardSize, BoardDimensions & { pawnSlots: number; pieceSlots: number; royaltySlots: number }> = {
  '8x8': { files: 8, ranks: 8, pawnSlots: 8, pieceSlots: 6, royaltySlots: 2 },
  '10x8': { files: 10, ranks: 8, pawnSlots: 10, pieceSlots: 8, royaltySlots: 2 },
  '10x10': { files: 10, ranks: 10, pawnSlots: 10, pieceSlots: 8, royaltySlots: 2 },
  '4player': { files: 12, ranks: 12, pawnSlots: 8, pieceSlots: 6, royaltySlots: 2 },
  // Three 8x4 sections folded together at the centre (24 x 4 = 96 squares)
  '3player': { files: 24, ranks: 4, pawnSlots: 8, pieceSlots: 6, royaltySlots: 2 },
};

// =============================================================================
// Player & Color Types
// =============================================================================

export type PlayerColor = 'white' | 'black' | 'red' | 'blue';

/** Clockwise turn order for 4-player mode */
export const TURN_ORDER: PlayerColor[] = ['white', 'blue', 'black', 'red'];

export interface Player {
  color: PlayerColor;
  budget: number;
  remainingBudget: number;
  victoryPoints: number;
}

// =============================================================================
// Piece Types
// =============================================================================

export type PieceTier = 'pawn' | 'piece' | 'royalty' | 'other';

export interface PieceType {
  id: string;
  name: string;
  tier: PieceTier;
  cost: number;
  victoryPoints: number;
  symbol: string; // Unicode or identifier for rendering
  description?: string; // Brief description of piece movement/capture for tooltips
  origin: string; // The game or chess variant the piece comes from

  // Special characteristics
  isRoyal: boolean;        // Can be checkmated (King, Phantom King)
  isMandatory: boolean;    // Must be included (King)
  replacesKing?: boolean;  // Can be selected instead of King (Phantom King, Regent)
  promotionOnly?: boolean; // Cannot be drafted, only obtained via promotion (Checkers King)
  canCastle: boolean;      // Can participate in castling
  canBeCaptured: boolean;  // Fool, Jester cannot be captured
  canFreeze: boolean;      // Immobilizer, Inquisitor, Herald
  canBeJumpedOver: boolean; // Fool cannot be jumped over

  // Movement definition
  movement: MovementPattern;

  // Special capture rules (for Chameleon, Coordinator, etc.)
  captureType: CaptureType;
}

export type CaptureType =
  | 'standard'           // Normal capture by displacement
  | 'withdrawal'         // Withdrawer: move away to capture
  | 'coordinator'        // Capture at King-aligned squares
  | 'boxer'              // Capture "boxed in" enemies (orthogonally adjacent with friendly on opposite side)
  | 'thief'              // Capture piece on square past where thief lands
  | 'long-leap'          // Long Leaper: slide then jump over enemies (any direction)
  | 'checkers'           // Checkers: diagonal jump capture only
  | 'chameleon'          // Capture like the piece being captured
  | 'cannon'             // Hop over screen to capture
  | 'none';              // Immobilizer doesn't capture

// =============================================================================
// Movement Pattern Types
// =============================================================================

export interface MovementPattern {
  // Sliding moves (can move multiple squares in a direction)
  slides: SlideDirection[];

  // Leap moves (jump to specific offset)
  leaps: LeapOffset[];

  // Special movement rules
  special: SpecialMovement[];
}

export type SlideDirection =
  | 'orthogonal'  // Rook-like
  | 'diagonal'    // Bishop-like
  | 'all';        // Queen-like (both)

export interface LeapOffset {
  dx: number;  // File offset
  dy: number;  // Rank offset
  // If symmetric, also allows (-dx, dy), (dx, -dy), (-dx, -dy), (dy, dx), etc.
  symmetric: boolean;
}

export type SpecialMovement =
  | 'pawn-forward'         // Pawn: forward 1 (2 from start)
  | 'pawn-capture-diagonal' // Pawn: capture diagonally forward
  | 'shogi-pawn'           // Forward only, capture forward
  | 'berolina'             // Inverse pawn
  | 'peasant-diagonal'     // Peasant: move diagonally forward (2 on first move)
  | 'peasant-capture-forward' // Peasant: capture forward only
  | 'regent-conditional'   // Regent: 2 squares when other royal exists, queen when alone
  | 'herald-orthogonal'    // Herald: 2 squares orthogonally (blockable)
  | 'inquisitor-diagonal'  // Inquisitor: 1-2 squares diagonally (blockable, no jumping)
  | 'king-one-square'      // King: 1 square any direction
  | 'knight-rider'         // Extended knight moves in a line
  | 'grasshopper'          // Must hop over exactly one piece
  | 'cannon-move'          // Slides freely, captures by hopping
  | 'bounce'               // Pontiff: can bounce off edges
  | 'swap-adjacent'        // Phantom King: swaps with any adjacent friendly piece
  | 'swap-king'            // Chamberlain: swaps with its adjacent King (or replacement)
  | 'nightrider'           // Repeating knight moves
  | 'long-leap'            // Long Leaper: jump over enemies to capture (multiple in one line)
  | 'chameleon'            // Chameleon: moves/captures like whatever it's capturing
  | 'checkers-forward'     // Checkers: move diagonally forward 1, jump capture diagonally forward
  | 'checkers-king'        // Checkers King: diagonal jumps in any direction
  | 'gold-general'         // Shogi Gold General: orthogonals + forward diagonals
  | 'silver-general'       // Shogi Silver General: all diagonals + forward
  | 'mao'                  // Chinese chess horse: blockable knight (orthogonal step must be empty)
  | 'lance'                // Shogi Lance: slides forward only (any number of squares)
  | 'vao';                 // Diagonal cannon: slides diagonally, captures by hopping diagonally

// =============================================================================
// Game Piece Instance (on the board)
// =============================================================================

export interface PieceInstance {
  id: string;              // Unique instance ID
  typeId: string;          // Reference to PieceType.id
  owner: PlayerColor;
  position: Position | null; // null if captured
  hasMoved: boolean;       // For castling, pawn double-move
  isFrozen: boolean;       // Adjacent to an enemy freezer, or to any Herald
}

// =============================================================================
// Board State
// =============================================================================

export interface BoardState {
  dimensions: BoardDimensions;
  pieces: PieceInstance[];

  // Quick lookup: position string -> piece ID
  positionMap: Map<string, string>;

  // Tracks if player started with multiple royal pieces (for Regent logic)
  // Set at end of placement phase, used to determine if Regent gets queen powers
  hadMultipleRoyals?: Partial<Record<PlayerColor, boolean>>;

  // Active (non-eliminated) players; undefined = 2-player ['white','black']
  activePlayers?: PlayerColor[];

  // The piece that just moved two squares and may be captured en passant
  enPassantPieceId?: string;

  // What the last piece to move moved as; Mimics move and capture like this.
  // A pawn that just promoted counts as the pawn. Unset before the first move.
  lastMovedTypeId?: string;

  // Board size reference for void-square detection
  boardSize?: BoardSize;

  // 3-player only, internal to move generation: take the other exit from a
  // diagonal through the centre point. See ThreePlayerTopology.centreExit.
  centreAlternate?: boolean;
}

// =============================================================================
// Game State
// =============================================================================

export type GamePhase =
  | 'setup'       // Choosing board, budget
  | 'draft'       // Selecting pieces
  | 'placement'   // Placing pieces on board
  | 'play'        // Active game
  | 'ended';      // Game over

export type PlacementMode = 'alternating' | 'simultaneous';

export interface DraftState {
  availablePieces: PieceType[];
  whiteArmy: PieceType[];
  blackArmy: PieceType[];
  whiteBudgetRemaining: number;
  blackBudgetRemaining: number;
}

export interface GameState {
  phase: GamePhase;
  boardSize: BoardSize;
  board: BoardState;

  // Players
  players: {
    white: Player;
    black: Player;
    red?: Player;
    blue?: Player;
  };

  // Turn tracking
  currentTurn: PlayerColor;
  turnNumber: number;

  // Game rules
  pointBudget: number;
  placementMode: PlacementMode;

  // Draft state (during draft phase)
  draft: DraftState | null;

  // Check state
  inCheck: PlayerColor | null;

  // Move history
  moveHistory: Move[];

  // En passant target (if last move was pawn double-move)
  enPassantTarget: Position | null;

  // Draw tracking
  halfmoveClock: number;        // Moves since last pawn move or capture (for 50-move rule)
  positionHistory: string[];    // Position hashes for threefold repetition detection

  // Game result
  result: GameResult | null;
}

// =============================================================================
// Move Types
// =============================================================================

export interface Move {
  pieceId: string;
  from: Position;
  to: Position;

  // Capture info
  capturedPieceId: string | null;
  capturePosition: Position | null; // May differ from 'to' (en passant, coordinator)

  // Additional captures for special pieces (Coordinator, Boxer)
  additionalCaptures?: { pieceId: string; position: Position }[];

  // Special move types
  isCastling: boolean;
  castlingRookId: string | null;
  castlingRookFrom: Position | null;
  castlingRookTo: Position | null;

  isEnPassant: boolean;
  isPromotion: boolean;
  promotionPieceType: string | null;

  // Swap move (Phantom King, Chamberlain)
  isSwap?: boolean;
  swapPieceId?: string;

  // Notation
  notation: string;
}

// =============================================================================
// Game Result
// =============================================================================

export type GameResultType =
  | 'checkmate'
  | 'stalemate'
  | 'resignation'
  | 'timeout'
  | 'draw-agreement'
  | 'draw-vp-tie'
  | 'draw-fifty-move'
  | 'draw-repetition';

export interface GameResult {
  type: GameResultType;
  winner: PlayerColor | null; // null for draws

  // VP totals for stalemate resolution.
  // Kept as named fields because the online DB records and replay UI read
  // them directly; in 3-/4-player games use `victoryPoints` instead.
  whiteVP: number;
  blackVP: number;

  /**
   * VP for every player in the game, including red and blue.
   * Present on all results; whiteVP/blackVP mirror the white and black entries.
   */
  victoryPoints?: Partial<Record<PlayerColor, number>>;

  /**
   * Players knocked out before the game ended, in elimination order.
   * Only meaningful in 3-/4-player games.
   */
  eliminated?: PlayerColor[];
}

// =============================================================================
// Utility Types
// =============================================================================

export function positionToString(pos: Position): string {
  return `${pos.file}${pos.rank}`;
}

export function stringToPosition(str: string): Position | null {
  const match = str.match(/^([a-x])(\d+)$/);
  if (!match) return null;

  const file = match[1] as File;
  const rank = parseInt(match[2], 10) as Rank;

  if (rank < 1 || rank > 12) return null;

  return { file, rank };
}

export function arePositionsEqual(a: Position, b: Position): boolean {
  return a.file === b.file && a.rank === b.rank;
}
