/**
 * Piece definitions for Hyper Fairy Chess
 * Based on playtested values from physical game
 */

import type { PieceType, MovementPattern } from '../types';

// =============================================================================
// Movement Pattern Helpers
// =============================================================================

const ORTHOGONAL_SLIDES: MovementPattern = {
  slides: ['orthogonal'],
  leaps: [],
  special: [],
};

const DIAGONAL_SLIDES: MovementPattern = {
  slides: ['diagonal'],
  leaps: [],
  special: [],
};

const QUEEN_SLIDES: MovementPattern = {
  slides: ['all'],
  leaps: [],
  special: [],
};

const KNIGHT_LEAP: MovementPattern = {
  slides: [],
  leaps: [{ dx: 2, dy: 1, symmetric: true }],
  special: [],
};

const KING_MOVEMENT: MovementPattern = {
  slides: [],
  leaps: [],
  special: ['king-one-square'],
};

// =============================================================================
// Tier 1: Pawns
// =============================================================================

export const PAWN: PieceType = {
  id: 'pawn',
  name: 'Pawn',
  tier: 'pawn',
  cost: 10,
  victoryPoints: 10,
  symbol: '♟',
  description: 'Moves forward one square, or two on its first move. Captures diagonally forward, including en passant.',
  origin: 'Orthodox chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['pawn-forward', 'pawn-capture-diagonal'],
  },
  captureType: 'standard',
};

export const SHOGI_PAWN: PieceType = {
  id: 'shogi-pawn',
  name: 'Shogi Pawn',
  tier: 'pawn',
  cost: 9,
  victoryPoints: 9,
  symbol: '歩',
  description: 'Moves and captures forward one square only. No diagonal capture.',
  origin: 'Shogi',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['shogi-pawn'],
  },
  captureType: 'standard',
};

export const PEASANT: PieceType = {
  id: 'peasant',
  name: 'Peasant',
  tier: 'pawn',
  cost: 13,
  victoryPoints: 13,
  symbol: '⚒',
  description: 'Moves diagonally forward one square, or two on its first move. Captures straight forward, including en passant.',
  origin: 'Fairy chess problems, as the Berolina Pawn',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['peasant-diagonal', 'peasant-capture-forward'], // Moves diagonally, captures forward
  },
  captureType: 'standard',
};

export const BOXER: PieceType = {
  id: 'boxer',
  name: 'Boxer',
  tier: 'pawn',
  cost: 23,
  victoryPoints: 23,
  symbol: '⛨',
  description: 'Slides orthogonally. After moving, captures any orthogonally adjacent enemy that has a friendly piece directly on the opposite side.',
  origin: 'Ultima (Baroque Chess), as the Pincer Pawn',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: ['orthogonal'], // Slides orthogonally for movement
    leaps: [],
    special: [],
  },
  captureType: 'boxer', // Captures "boxed in" enemies after moving
};

export const SOLDIER: PieceType = {
  id: 'soldier',
  name: 'Mann',
  tier: 'pawn',
  cost: 36,
  victoryPoints: 36,
  symbol: '◎',
  description: 'Moves one square in any direction, like a King but without royal status.',
  origin: 'Courier Chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['king-one-square'], // Moves 1 square in any direction
  },
  captureType: 'standard',
};

export const GOLD_GENERAL: PieceType = {
  id: 'gold-general',
  name: 'Gold General',
  tier: 'pawn',
  cost: 29,
  victoryPoints: 29,
  symbol: '⬡',
  description: 'Moves one square orthogonally or diagonally forward. Cannot move diagonally backward.',
  origin: 'Shogi',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['gold-general'],
  },
  captureType: 'standard',
};

export const SILVER_GENERAL: PieceType = {
  id: 'silver-general',
  name: 'Silver General',
  tier: 'pawn',
  cost: 18,
  victoryPoints: 18,
  symbol: '⬢',
  description: 'Moves one square diagonally (any direction) or straight forward. Cannot move orthogonally backward or sideways.',
  origin: 'Shogi',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['silver-general'],
  },
  captureType: 'standard',
};

export const DABBABA: PieceType = {
  id: 'dabbaba',
  name: 'Dabbaba',
  tier: 'pawn',
  cost: 5,
  victoryPoints: 5,
  symbol: '⊡',
  description: 'Leaps exactly 2 squares orthogonally. Severely color-restricted: can only reach 1/4 of all squares.',
  origin: 'Tamerlane Chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [{ dx: 2, dy: 0, symmetric: true }],
    special: [],
  },
  captureType: 'standard',
};

export const ALFIL: PieceType = {
  id: 'alfil',
  name: 'Alfil',
  tier: 'pawn',
  cost: 4,
  victoryPoints: 4,
  symbol: '◈',
  description: 'Leaps exactly 2 squares diagonally. The historical elephant piece — can only reach 1/8 of all squares.',
  origin: 'Shatranj',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [{ dx: 2, dy: 2, symmetric: true }],
    special: [],
  },
  captureType: 'standard',
};

export const FERZ: PieceType = {
  id: 'ferz',
  name: 'Ferz',
  tier: 'pawn',
  cost: 15,
  victoryPoints: 15,
  symbol: '◇',
  description: 'Moves one square diagonally in any direction. The predecessor to the modern Queen.',
  origin: 'Shatranj',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [{ dx: 1, dy: 1, symmetric: true }],
    special: [],
  },
  captureType: 'standard',
};

export const WAZIR: PieceType = {
  id: 'wazir',
  name: 'Wazir',
  tier: 'pawn',
  cost: 16,
  victoryPoints: 16,
  symbol: '▫',
  description: 'Moves one square orthogonally in any direction.',
  origin: 'Tamerlane Chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [{ dx: 1, dy: 0, symmetric: true }],
    special: [],
  },
  captureType: 'standard',
};

export const LANCE: PieceType = {
  id: 'lance',
  name: 'Lance',
  tier: 'pawn',
  cost: 24,
  victoryPoints: 24,
  symbol: '⬆',
  description: 'Slides forward any number of squares but cannot move backward or sideways. Powerful late-game piece.',
  origin: 'Shogi',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['lance'],
  },
  captureType: 'standard',
};

export const FOOL: PieceType = {
  id: 'fool',
  name: 'Fool',
  tier: 'pawn',
  cost: 27,
  victoryPoints: 27,
  symbol: '🕷',
  description: 'Cannot be captured. Cannot be jumped over. Moves and captures forward one square only.',
  origin: 'Original to Hyper Fairy Chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: false, // Cannot be captured!
  canFreeze: false,
  canBeJumpedOver: false, // Cannot be jumped over!
  movement: {
    slides: [],
    leaps: [],
    special: ['shogi-pawn'], // Moves like Shogi Pawn
  },
  captureType: 'standard', // Can capture by replacement
};

export const CHECKER: PieceType = {
  id: 'checker',
  name: 'Checker',
  tier: 'pawn',
  cost: 11,
  victoryPoints: 11,
  symbol: '◉',
  description: 'Moves diagonally forward 1 square. Captures by jumping diagonally forward over an enemy.',
  origin: 'Checkers (Draughts)',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['checkers-forward'], // Diagonal forward move, jump capture forward
  },
  captureType: 'checkers', // Diagonal jump capture only
};

export const CHECKER_KING: PieceType = {
  id: 'checker-king',
  name: 'Checker King',
  tier: 'piece',
  cost: 35,
  victoryPoints: 35,
  symbol: '◎',
  description: 'Promoted Checker piece. Moves diagonally 1 square any direction. Captures by jumping diagonally over enemies.',
  origin: 'Checkers (Draughts)',
  isRoyal: false,
  isMandatory: false,
  promotionOnly: true, // Can only be obtained by promoting a Checker piece
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [
      { dx: 1, dy: 1, symmetric: true }, // 1 square diagonally any direction
    ],
    special: ['checkers-king'], // Can also do checker-style jumps
  },
  captureType: 'checkers', // Diagonal jump capture only
};

export const TOKIN: PieceType = {
  id: 'tokin',
  name: 'Tokin',
  tier: 'pawn',
  cost: 29,
  victoryPoints: 29,
  symbol: 'と',
  description: 'Promoted Shogi Pawn. Moves like a Gold General: orthogonally or diagonally forward.',
  origin: 'Shogi',
  isRoyal: false,
  isMandatory: false,
  promotionOnly: true,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['gold-general'],
  },
  captureType: 'standard',
};

export const PROMOTED_SILVER: PieceType = {
  id: 'promoted-silver',
  name: 'Promoted Silver',
  tier: 'pawn',
  cost: 29,
  victoryPoints: 29,
  symbol: '全',
  description: 'Promoted Silver General. Moves like a Gold General: orthogonally or diagonally forward.',
  origin: 'Shogi',
  isRoyal: false,
  isMandatory: false,
  promotionOnly: true,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['gold-general'],
  },
  captureType: 'standard',
};

export const PROMOTED_LANCE: PieceType = {
  id: 'promoted-lance',
  name: 'Promoted Lance',
  tier: 'pawn',
  cost: 29,
  victoryPoints: 29,
  symbol: '杏',
  description: 'Promoted Lance. Moves like a Gold General: orthogonally or diagonally forward.',
  origin: 'Shogi',
  isRoyal: false,
  isMandatory: false,
  promotionOnly: true,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['gold-general'],
  },
  captureType: 'standard',
};

// =============================================================================
// Tier 2: Pieces
// =============================================================================

export const CATAPULT: PieceType = {
  id: 'catapult',
  name: 'Catapult',
  tier: 'piece',
  cost: 2,
  victoryPoints: 2,
  symbol: '⛢',
  description: 'Leaps exactly 3 squares orthogonally. Jumps over any pieces in the way.',
  origin: 'Fairy Chess (the board game). Moves like the older Threeleaper.',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [{ dx: 3, dy: 0, symmetric: true }], // 3-square orthogonal leap
    special: [],
  },
  captureType: 'standard',
};

export const LANCER: PieceType = {
  id: 'lancer',
  name: 'Camel',
  tier: 'piece',
  cost: 17,
  victoryPoints: 17,
  symbol: '↟',
  description: 'Leaps in an extended L-shape (3 squares in one direction, 1 perpendicular). Like a stretched knight.',
  origin: 'Tamerlane Chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [{ dx: 3, dy: 1, symmetric: true }], // Extended knight leap (3-1)
    special: [],
  },
  captureType: 'standard',
};

export const ZEBRA: PieceType = {
  id: 'zebra',
  name: 'Zebra',
  tier: 'piece',
  cost: 12,
  victoryPoints: 12,
  symbol: '⋄',
  description: 'Leaps in a (3,2) pattern — like a knight but stretched. Always lands on a different color square.',
  origin: 'Fairy chess problems',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [{ dx: 3, dy: 2, symmetric: true }],
    special: [],
  },
  captureType: 'standard',
};

export const WIZARD: PieceType = {
  id: 'wizard',
  name: 'Wizard',
  tier: 'piece',
  cost: 40,
  victoryPoints: 40,
  symbol: '✴',
  description: 'Bishop + Camel combined. Slides diagonally any number of squares, or leaps in a (3,1) pattern.',
  origin: 'Traditional fairy chess piece, as the Caliph. (The Wizard of Omega Chess is a Ferz + Camel.)',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: ['diagonal'],  // bishop slides
    leaps: [{ dx: 3, dy: 1, symmetric: true }],  // camel leap
    special: [],
  },
  captureType: 'standard',
};

export const BISON: PieceType = {
  id: 'bison',
  name: 'Bison',
  tier: 'piece',
  cost: 35,
  victoryPoints: 35,
  symbol: '⬟',
  description: 'Camel + Zebra combined. Leaps in either a (3,1) or (3,2) pattern.',
  origin: 'Fairy chess problems',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [
      { dx: 3, dy: 1, symmetric: true },  // camel leap
      { dx: 3, dy: 2, symmetric: true },  // zebra leap
    ],
    special: [],
  },
  captureType: 'standard',
};

export const FERFIL: PieceType = {
  id: 'ferfil',
  name: 'Ferfil',
  tier: 'piece',
  cost: 14,
  victoryPoints: 14,
  symbol: '◐',
  description: 'Ferz + Alfil combined. Moves 1 or 2 squares diagonally in any direction.',
  origin: 'Traditional fairy chess piece; also the Elephant of Shako',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [
      { dx: 1, dy: 1, symmetric: true },  // ferz
      { dx: 2, dy: 2, symmetric: true },  // alfil
    ],
    special: [],
  },
  captureType: 'standard',
};

export const ALIBABA: PieceType = {
  id: 'alibaba',
  name: 'Alibaba',
  tier: 'piece',
  cost: 20,
  victoryPoints: 20,
  symbol: '⊠',
  description: 'Alfil + Dabbaba combined. Leaps exactly 2 squares orthogonally or diagonally.',
  origin: 'Traditional fairy chess piece',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [
      { dx: 2, dy: 0, symmetric: true },  // dabbaba
      { dx: 2, dy: 2, symmetric: true },  // alfil
    ],
    special: [],
  },
  captureType: 'standard',
};

export const MAO: PieceType = {
  id: 'mao',
  name: 'Mao',
  tier: 'piece',
  cost: 22,
  victoryPoints: 22,
  symbol: '馬',
  description: 'Moves like a knight but the first orthogonal step must be unoccupied. Can be blocked by pieces in its path.',
  origin: 'Xiangqi (Chinese chess), as the Horse',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['mao'],
  },
  captureType: 'standard',
};

export const VAO: PieceType = {
  id: 'vao',
  name: 'Vao',
  tier: 'piece',
  cost: 34,
  victoryPoints: 34,
  symbol: '✕',
  description: 'Diagonal cannon. Slides diagonally freely but can only capture by hopping over another piece diagonally.',
  origin: 'Fairy chess problems, based on the Xiangqi Cannon',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['vao'],
  },
  captureType: 'standard',
};

export const WILDEBEEST: PieceType = {
  id: 'wildebeest',
  name: 'Wildebeest',
  tier: 'piece',
  cost: 46,
  victoryPoints: 46,
  symbol: '⊹',
  description: 'Knight + Camel combined. Leaps in a (2,1) or (3,1) L-shape.',
  origin: 'Wildebeest Chess, by R. Wayne Schmittberger',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [
      { dx: 2, dy: 1, symmetric: true },  // knight
      { dx: 3, dy: 1, symmetric: true },  // camel
    ],
    special: [],
  },
  captureType: 'standard',
};

export const CENTAUR: PieceType = {
  id: 'centaur',
  name: 'Centaur',
  tier: 'piece',
  cost: 58,
  victoryPoints: 58,
  symbol: '⊛',
  description: 'Knight + King combined. Leaps like a knight or moves one square in any direction.',
  origin: 'Traditional fairy chess piece',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [{ dx: 2, dy: 1, symmetric: true }],  // knight
    special: ['king-one-square'],                 // king moves
  },
  captureType: 'standard',
};

export const CHAMBERLAIN: PieceType = {
  id: 'chamberlain',
  name: 'Chamberlain',
  tier: 'piece',
  cost: 18,
  victoryPoints: 18,
  symbol: '⚷',
  description: 'Leaps 2 squares orthogonally (Dabbaba). Can swap with adjacent King. Can castle.',
  origin: 'Fairy Chess (the board game)',
  isRoyal: false,
  isMandatory: false,
  canCastle: true, // Can castle!
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [{ dx: 2, dy: 0, symmetric: true }], // Dabbaba leap
    special: ['swap-king'], // Can swap with adjacent King
  },
  captureType: 'standard',
};

export const COURTESAN: PieceType = {
  id: 'courtesan',
  name: 'Courtesan',
  tier: 'piece',
  cost: 22,
  victoryPoints: 22,
  symbol: '⊕',
  description: 'Leaps 1 or 2 squares diagonally (Ferz + Alfil combined).',
  origin: 'Fairy Chess (the board game). Moves like the older Ferfil.',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [
      { dx: 1, dy: 1, symmetric: true }, // 1 diagonal (Ferz)
      { dx: 2, dy: 2, symmetric: true }, // 2 diagonal (Alfil)
    ],
    special: [],
  },
  captureType: 'standard',
};

export const THIEF: PieceType = {
  id: 'thief',
  name: 'Thief',
  tier: 'piece',
  cost: 29,
  victoryPoints: 29,
  symbol: '◆',
  description: 'Leaps 2 squares in any direction. Captures the piece on the square past its landing spot.',
  origin: 'Fairy Chess (the board game)',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [
      { dx: 2, dy: 0, symmetric: true },  // 2 squares orthogonally
      { dx: 0, dy: 2, symmetric: true },
      { dx: 2, dy: 2, symmetric: true },  // 2 squares diagonally
    ],
    special: [],
  },
  captureType: 'thief', // Captures piece on square past landing
};

export const KNIGHT: PieceType = {
  id: 'knight',
  name: 'Knight',
  tier: 'piece',
  cost: 31,
  victoryPoints: 31,
  symbol: '♞',
  description: 'Leaps in an L-shape: 2 squares in one direction, then 1 square perpendicular.',
  origin: 'Orthodox chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: KNIGHT_LEAP,
  captureType: 'standard',
};

export const HERALD: PieceType = {
  id: 'herald',
  name: 'Herald',
  tier: 'piece',
  cost: 32,
  victoryPoints: 32,
  symbol: '⚑',
  description: 'Moves 2 squares orthogonally (blockable). Cannot capture but freezes ALL adjacent pieces, friendly ones included.',
  origin: 'Fairy Chess (the board game)',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: true, // Freezes ALL adjacent pieces (friendly and enemy)!
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['herald-orthogonal'], // 2 squares orthogonally (blockable)
  },
  captureType: 'none', // Cannot capture - only freezes!
};

export const BISHOP: PieceType = {
  id: 'bishop',
  name: 'Bishop',
  tier: 'piece',
  cost: 34,
  victoryPoints: 34,
  symbol: '♝',
  description: 'Slides any number of squares diagonally.',
  origin: 'Orthodox chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: DIAGONAL_SLIDES,
  captureType: 'standard',
};

export const PONTIFF: PieceType = {
  id: 'pontiff',
  name: 'Pontiff',
  tier: 'piece',
  cost: 47,
  victoryPoints: 47,
  symbol: '✟',
  description: 'Slides diagonally like a Bishop. Can bounce off board edges to continue moving.',
  origin: 'Fairy Chess (the board game). Moves like the older Reflecting Bishop.',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: ['diagonal'],
    leaps: [],
    special: ['bounce'], // Can bounce off board edges
  },
  captureType: 'standard',
};

export const ROOK: PieceType = {
  id: 'rook',
  name: 'Rook',
  tier: 'piece',
  cost: 50,
  victoryPoints: 50,
  symbol: '♜',
  description: 'Slides any number of squares orthogonally (horizontally or vertically). Can castle.',
  origin: 'Orthodox chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: true, // Can castle!
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: ORTHOGONAL_SLIDES,
  captureType: 'standard',
};

export const DRAGON_HORSE: PieceType = {
  id: 'dragon-horse',
  name: 'Dragon Horse',
  tier: 'piece',
  cost: 56,
  victoryPoints: 56,
  symbol: '⋈',
  description: 'Slides diagonally like a Bishop, plus can step 1 square orthogonally.',
  origin: 'Shogi, as the promoted Bishop',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: ['diagonal'],
    leaps: [
      { dx: 1, dy: 0, symmetric: true }, // 1 square orthogonally
    ],
    special: [],
  },
  captureType: 'standard',
};

export const DRAGON: PieceType = {
  id: 'dragon',
  name: 'Dragon',
  tier: 'piece',
  cost: 64,
  victoryPoints: 64,
  symbol: '龍',
  description: 'Slides orthogonally like a Rook, plus can step 1 square diagonally. Can castle.',
  origin: 'Shogi, as the promoted Rook',
  isRoyal: false,
  isMandatory: false,
  canCastle: true, // Can castle!
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: ['orthogonal'],
    leaps: [
      { dx: 1, dy: 1, symmetric: true }, // 1 square diagonally
    ],
    special: [],
  },
  captureType: 'standard',
};

export const CHAMELEON: PieceType = {
  id: 'chameleon',
  name: 'Chameleon',
  tier: 'piece',
  cost: 67,
  victoryPoints: 67,
  symbol: '☯',
  description: 'Moves and captures like whatever piece it is capturing. Very versatile.',
  origin: 'Ultima (Baroque Chess), by Robert Abbott',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['chameleon'], // Moves/captures like the piece it's capturing
  },
  captureType: 'chameleon', // Captures like what it captures!
};

export const MIMIC: PieceType = {
  id: 'mimic',
  name: 'Mimic',
  tier: 'piece',
  cost: 35,
  victoryPoints: 35,
  symbol: '〃',
  description:
    "Moves and captures like the last piece that moved, whoever's it was. Can't move until something else has. Doesn't freeze, castle or promote.",
  origin: 'Original to Hyper Fairy Chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: [], // Borrowed from the last piece moved: see movesAs()
  },
  captureType: 'standard', // Borrowed too
};

export const COORDINATOR: PieceType = {
  id: 'coordinator',
  name: 'Coordinator',
  tier: 'piece',
  cost: 69,
  victoryPoints: 69,
  symbol: '✠',
  description: 'Slides like a Queen. Captures enemies at squares aligned with both itself and your King.',
  origin: 'Ultima (Baroque Chess), by Robert Abbott',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: QUEEN_SLIDES,
  captureType: 'coordinator', // Captures at King-aligned squares
};

export const LONG_LEAPER: PieceType = {
  id: 'long-leaper',
  name: 'Long Leaper',
  tier: 'piece',
  cost: 78,
  victoryPoints: 78,
  symbol: '⟿',
  description: 'Moves by jumping over enemies (checker-style). Can make multiple jumps in one turn.',
  origin: 'Ultima (Baroque Chess), by Robert Abbott',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['long-leap'], // Moves by jumping over enemies (checker-style, multiple jumps allowed)
  },
  captureType: 'long-leap', // Captures by jumping over (checker-style)
};

export const INQUISITOR: PieceType = {
  id: 'inquisitor',
  name: 'Inquisitor',
  tier: 'piece',
  cost: 80,
  victoryPoints: 80,
  symbol: '⚖',
  description: 'Moves 1-2 squares diagonally. Cannot capture but freezes adjacent enemies.',
  origin: 'Fairy Chess (the board game)',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: true, // Freezes adjacent enemies!
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    // 1-2 squares diagonally; blocked by a piece in between (it does not jump)
    special: ['inquisitor-diagonal'],
  },
  captureType: 'none', // Cannot capture - only freezes!
};

export const IMMOBILIZER: PieceType = {
  id: 'immobilizer',
  name: 'Immobilizer',
  tier: 'piece',
  cost: 160,
  victoryPoints: 160,
  symbol: '❄',
  description: 'Slides like a Queen. Cannot capture but freezes all adjacent enemies.',
  origin: 'Ultima (Baroque Chess), by Robert Abbott',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: true, // Freezes adjacent enemies!
  canBeJumpedOver: true,
  movement: QUEEN_SLIDES,
  captureType: 'none', // Cannot capture!
};

// Classic fairy chess pieces

export const ARCHBISHOP: PieceType = {
  id: 'archbishop',
  name: 'Archbishop',
  tier: 'piece',
  cost: 72,
  victoryPoints: 72,
  symbol: '☩',
  description: 'Combines Bishop and Knight movement. Can slide diagonally or leap like a knight.',
  origin: 'Capablanca Chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: ['diagonal'],
    leaps: [{ dx: 2, dy: 1, symmetric: true }],
    special: [],
  },
  captureType: 'standard',
};

export const CHANCELLOR: PieceType = {
  id: 'chancellor',
  name: 'Chancellor',
  tier: 'piece',
  cost: 85,
  victoryPoints: 85,
  symbol: '⛫',
  description: 'Combines Rook and Knight movement. Can slide orthogonally or leap like a knight.',
  origin: 'Capablanca Chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: true,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: ['orthogonal'],
    leaps: [{ dx: 2, dy: 1, symmetric: true }],
    special: [],
  },
  captureType: 'standard',
};

export const GRASSHOPPER: PieceType = {
  id: 'grasshopper',
  name: 'Grasshopper',
  tier: 'piece',
  cost: 28,
  victoryPoints: 28,
  symbol: '⌖',
  description: 'Moves along Queen lines but must hop over exactly one piece, landing immediately beyond it.',
  origin: 'Fairy chess problems, by T. R. Dawson',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['grasshopper'],
  },
  captureType: 'standard',
};

export const NIGHTRIDER: PieceType = {
  id: 'nightrider',
  name: 'Nightrider',
  tier: 'piece',
  cost: 70,
  victoryPoints: 70,
  symbol: '♘',
  description: 'Repeats knight moves in the same direction. Like a knight that can keep going.',
  origin: 'Fairy chess problems, by T. R. Dawson',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['nightrider'],
  },
  captureType: 'standard',
};

export const CANNON: PieceType = {
  id: 'cannon',
  name: 'Cannon',
  tier: 'piece',
  cost: 48,
  victoryPoints: 48,
  symbol: '砲',
  description: 'Moves like a Rook. Captures by hopping over exactly one piece (the screen) to hit a target beyond.',
  origin: 'Xiangqi (Chinese chess)',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['cannon-move'],
  },
  captureType: 'cannon',
};

// =============================================================================
// Tier 3: Royalty
// =============================================================================

export const KING: PieceType = {
  id: 'king',
  name: 'King',
  tier: 'royalty',
  cost: 0,
  victoryPoints: 0,
  symbol: '♚',
  description: 'Moves one square in any direction. Must be protected from checkmate. Can castle.',
  origin: 'Orthodox chess',
  isRoyal: true, // Can be checkmated
  isMandatory: true, // Must be included
  canCastle: true,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: KING_MOVEMENT,
  captureType: 'standard',
};

export const PHANTOM_KING: PieceType = {
  id: 'phantom-king',
  name: 'Phantom King',
  tier: 'royalty',
  cost: 26,
  victoryPoints: 26,
  symbol: '♔',
  description: 'Moves one square like a King. Can also swap places with any adjacent friendly piece.',
  origin: 'Fairy Chess (the board game)',
  isRoyal: true, // Can be checkmated
  isMandatory: false,
  replacesKing: true, // Mutually exclusive with King
  canCastle: true,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['king-one-square', 'swap-adjacent'],
  },
  captureType: 'standard',
};

export const WITHDRAWER: PieceType = {
  id: 'withdrawer',
  name: 'Withdrawer',
  tier: 'royalty',
  cost: 34,
  victoryPoints: 34,
  symbol: '⇤',
  description: 'Slides like a Queen. Captures by moving directly away from an adjacent enemy.',
  origin: 'Ultima (Baroque Chess), by Robert Abbott',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: QUEEN_SLIDES,
  captureType: 'withdrawal', // Captures by moving away
};

export const JESTER: PieceType = {
  id: 'jester',
  name: 'Jester',
  tier: 'royalty',
  cost: -15,
  victoryPoints: -15, // Negative VP!
  symbol: '☆',
  description: 'Slides like a Queen. Cannot capture or be captured. Worth negative victory points!',
  origin: 'Fairy Chess (the board game)',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: false, // Cannot be captured!
  canFreeze: false,
  canBeJumpedOver: true,
  movement: QUEEN_SLIDES,
  captureType: 'none', // Cannot capture!
};

export const QUEEN: PieceType = {
  id: 'queen',
  name: 'Queen',
  tier: 'royalty',
  cost: 95,
  victoryPoints: 95,
  symbol: '♛',
  description: 'Slides any number of squares in any direction (orthogonal or diagonal).',
  origin: 'Orthodox chess',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: QUEEN_SLIDES,
  captureType: 'standard',
};

export const FAIRY_QUEEN: PieceType = {
  id: 'fairy-queen',
  name: 'Amazon',
  tier: 'royalty',
  cost: 130,
  victoryPoints: 130,
  symbol: '✧',
  description: 'Queen + Knight combined. Slides in any direction or leaps like a knight.',
  origin: 'Traditional fairy chess piece; also the Maharajah of The Maharajah and the Sepoys',
  isRoyal: false,
  isMandatory: false,
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: ['all'],
    leaps: [{ dx: 2, dy: 1, symmetric: true }], // Queen + Knight
    special: [],
  },
  captureType: 'standard',
};

export const REGENT: PieceType = {
  id: 'regent',
  name: 'Regent',
  tier: 'royalty',
  cost: 155,
  victoryPoints: 155,
  symbol: '⚜',
  description: 'Replaces King. Moves 2 squares any direction normally. Becomes a Queen if your other royal is captured.',
  origin: 'Fairy Chess (the board game)',
  isRoyal: true, // Can be checkmated (acts as king)
  isMandatory: false,
  replacesKing: true, // Mutually exclusive with King and Phantom King
  canCastle: true, // Can castle!
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['regent-conditional'], // 2 squares when other royal exists, queen when alone
  },
  captureType: 'standard',
};

// =============================================================================
// Other
// =============================================================================

export const MERCENARY: PieceType = {
  id: 'mercenary',
  name: 'Mercenary',
  tier: 'other',
  cost: 0,
  victoryPoints: 5,
  symbol: '⛏',
  description: 'A captured pawn that switched sides. Moves and captures like a standard Pawn.',
  origin: 'Fairy Chess (the board game)',
  isRoyal: false,
  isMandatory: false,
  promotionOnly: true, // Spawned in-game only, not draftable
  canCastle: false,
  canBeCaptured: true,
  canFreeze: false,
  canBeJumpedOver: true,
  movement: {
    slides: [],
    leaps: [],
    special: ['pawn-forward', 'pawn-capture-diagonal'],
  },
  captureType: 'standard',
};

// =============================================================================
// Piece Registry
// =============================================================================

export const ALL_PIECES: PieceType[] = [
  // Tier 1: Pawns
  PAWN,
  SHOGI_PAWN,
  PEASANT,
  BOXER,
  SOLDIER,
  GOLD_GENERAL,
  SILVER_GENERAL,
  DABBABA,
  ALFIL,
  FERZ,
  WAZIR,
  LANCE,
  FOOL,
  CHECKER,

  // Tier 2: Pieces
  CATAPULT,
  LANCER,
  ZEBRA,
  FERFIL,
  ALIBABA,
  MAO,
  WIZARD,
  VAO,
  BISON,
  WILDEBEEST,
  CENTAUR,
  CHAMBERLAIN,
  COURTESAN,
  THIEF,
  KNIGHT,
  HERALD,
  BISHOP,
  PONTIFF,
  ROOK,
  DRAGON_HORSE,
  DRAGON,
  CHAMELEON,
  MIMIC,
  COORDINATOR,
  LONG_LEAPER,
  INQUISITOR,
  IMMOBILIZER,
  ARCHBISHOP,
  CHANCELLOR,
  GRASSHOPPER,
  NIGHTRIDER,
  CANNON,
  CHECKER_KING,
  TOKIN,
  PROMOTED_SILVER,
  PROMOTED_LANCE,

  // Tier 3: Royalty
  KING,
  PHANTOM_KING,
  WITHDRAWER,
  JESTER,
  QUEEN,
  FAIRY_QUEEN,
  REGENT,

  // Other
  MERCENARY,
];

export const PIECE_BY_ID: Record<string, PieceType> = Object.fromEntries(
  ALL_PIECES.map((p) => [p.id, p])
);

export const PIECES_BY_TIER: Record<string, PieceType[]> = {
  pawn: ALL_PIECES.filter((p) => p.tier === 'pawn'),
  piece: ALL_PIECES.filter((p) => p.tier === 'piece'),
  royalty: ALL_PIECES.filter((p) => p.tier === 'royalty'),
  other: ALL_PIECES.filter((p) => p.tier === 'other'),
};
