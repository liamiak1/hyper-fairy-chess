/**
 * Board for the folded 3-player game, drawn as one hexagon.
 *
 * The three 8x4 sections are split into six 4x4 kites around the centre — the
 * classic three-player chess board. This is the same topology the engine uses
 * (see utils/threePlayerGeometry.ts): every pair of squares joined at the fold
 * is drawn sharing an edge, so the picture needs no labels to explain it.
 */

import type { Position, PieceInstance, Move, PlayerColor } from '@hyper-fairy-chess/shared';
import { positionToString, PIECE_BY_ID, THREE_PLAYER_SEATS } from '@hyper-fairy-chess/shared';
import {
  cellPolygon,
  polygonArea,
  polygonCenter,
  sectionLabel,
  sectionOutline,
  toPointsAttr,
  type Pt,
} from '../utils/threePlayerGeometry';
import './ThreePlayerBoard.css';

interface SpecialCaptureTarget {
  position: Position;
  movePosition: Position;
}

interface ThreePlayerBoardProps {
  pieces: PieceInstance[];
  selectedSquare: Position | null;
  validMoves: Position[];
  onSquareClick: (position: Position) => void;
  lastMove?: Move | null;
  validPlacementSquares?: Position[];
  specialCaptureTargets?: SpecialCaptureTarget[];
  hoveredMove?: Position | null;
  onSquareHover?: (position: Position | null) => void;
  currentTurn?: PlayerColor;
  onPieceRightClick?: (pieceTypeId: string, color: PlayerColor, x: number, y: number) => void;
  isViewingEnemy?: boolean;
  threatSquares?: Position[];
  defendedSquares?: Position[];
  checkmatedKings?: Position[];
  checkedKings?: Position[];
}

const SECTION_LABEL: Record<PlayerColor, string> = {
  white: 'White',
  black: 'Black',
  red: 'Red',
  blue: 'Blue',
};

interface Cell {
  key: string;
  position: Position;
  local: number;
  rank: number;
  points: Pt[];
  pointsAttr: string;
  center: Pt;
  size: number; // rough linear size, for scaling pieces and dots
}

/** The 96 squares never move, so their shapes are computed once. */
const CELLS: Cell[] = (() => {
  const cells: Cell[] = [];
  for (let fi = 0; fi < 24; fi++) {
    for (let rank = 1; rank <= 4; rank++) {
      const file = String.fromCharCode(97 + fi);
      const points = cellPolygon(fi, rank);
      cells.push({
        key: `${file}${rank}`,
        position: { file, rank } as unknown as Position,
        local: fi % 8,
        rank,
        points,
        pointsAttr: toPointsAttr(points),
        center: polygonCenter(points),
        size: Math.sqrt(polygonArea(points)),
      });
    }
  }
  return cells;
})();

export function ThreePlayerBoard({
  pieces,
  selectedSquare,
  validMoves,
  onSquareClick,
  lastMove,
  validPlacementSquares = [],
  specialCaptureTargets = [],
  hoveredMove = null,
  onSquareHover,
  currentTurn,
  onPieceRightClick,
  isViewingEnemy = false,
  threatSquares = [],
  defendedSquares = [],
  checkmatedKings = [],
  checkedKings = [],
}: ThreePlayerBoardProps) {
  const pieceMap = new Map<string, PieceInstance>();
  for (const piece of pieces) {
    if (piece.position) pieceMap.set(positionToString(piece.position), piece);
  }

  const validMoveSet = new Set(validMoves.map(positionToString));
  const validPlacementSet = new Set(validPlacementSquares.map(positionToString));
  const threatSet = new Set(threatSquares.map(positionToString));
  const defendedSet = new Set(defendedSquares.map(positionToString));
  const checkmatedSet = new Set(checkmatedKings.map(positionToString));
  const checkedSet = new Set(checkedKings.map(positionToString));
  const selectedKey = selectedSquare ? positionToString(selectedSquare) : null;
  const selectedPieceOwner = selectedKey ? pieceMap.get(selectedKey)?.owner : undefined;

  const hoveredMoveKey = hoveredMove ? positionToString(hoveredMove) : null;
  const specialCaptureSet = new Set(
    specialCaptureTargets
      .filter((t) => positionToString(t.movePosition) === hoveredMoveKey)
      .map((t) => positionToString(t.position))
  );

  const lastMoveFromKey = lastMove ? positionToString(lastMove.from) : null;
  const lastMoveToKey = lastMove ? positionToString(lastMove.to) : null;

  const cells = CELLS.map((cell) => {
    const piece = pieceMap.get(cell.key);
    const isValidMove = validMoveSet.has(cell.key);
    return {
      cell,
      piece,
      pieceType: piece ? PIECE_BY_ID[piece.typeId] : undefined,
      isValidMove,
      isValidPlacement: validPlacementSet.has(cell.key),
      isSelected: cell.key === selectedKey,
      isLastMove: cell.key === lastMoveFromKey || cell.key === lastMoveToKey,
      isCapture: isValidMove && piece !== undefined && piece.owner !== selectedPieceOwner,
      isSwap: isValidMove && piece !== undefined && piece.owner === selectedPieceOwner,
      isSpecialCaptureTarget: specialCaptureSet.has(cell.key),
      isThreat: threatSet.has(cell.key),
      isDefended: defendedSet.has(cell.key),
      isCheckmated: checkmatedSet.has(cell.key),
      isChecked: checkedSet.has(cell.key),
    };
  });

  return (
    <div className={`tp-board ${currentTurn ? `${currentTurn}-turn` : ''}`}>
      <svg className="tp-svg" viewBox="-112 -102 224 204" role="img" aria-label="Three-player board">
        {/* Squares: fill colour and all the mouse handling */}
        <g>
          {cells.map(({ cell, piece, pieceType, isValidMove, isSelected, isLastMove, isCheckmated, isChecked }) => (
            <polygon
              key={cell.key}
              points={cell.pointsAttr}
              className={[
                'tp-square',
                (cell.local + cell.rank) % 2 === 1 ? 'light' : 'dark',
                isSelected ? 'selected' : isCheckmated ? 'checkmated' : isChecked ? 'in-check' : isLastMove ? 'last-move' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onSquareClick(cell.position)}
              onMouseEnter={() => isValidMove && onSquareHover?.(cell.position)}
              onMouseLeave={() => isValidMove && onSquareHover?.(null)}
              onContextMenu={(e) => {
                if (piece && onPieceRightClick) {
                  e.preventDefault();
                  onPieceRightClick(piece.typeId, piece.owner, e.clientX, e.clientY);
                }
              }}
            >
              <title>{piece && pieceType ? `${pieceType.name} (${piece.owner}), ${cell.key}` : cell.key}</title>
            </polygon>
          ))}
        </g>

        {/* Section borders, coloured by owner */}
        <g className="tp-sections">
          {THREE_PLAYER_SEATS.map((owner, s) => (
            <polygon
              key={owner}
              points={toPointsAttr(sectionOutline(s))}
              className={`tp-section-outline tp-outline-${owner}`}
            />
          ))}
        </g>

        {/* Highlight outlines, drawn after the squares so neighbours don't cover them */}
        <g className="tp-highlights">
          {cells.map(({ cell, isValidMove, isValidPlacement, isCapture, isSwap, isSpecialCaptureTarget, isThreat, isDefended }) => {
            const kind = isSpecialCaptureTarget
              ? 'special-capture-target'
              : isCapture
                ? 'capturable'
                : isSwap
                  ? 'swap-target'
                  : isValidPlacement
                    ? 'valid-placement'
                    : isThreat // before moves, which have a dot as well
                      ? 'threatened'
                      : isValidMove
                        ? 'valid-move'
                        : isDefended
                          ? 'defended'
                          : null;
            if (!kind) return null;
            return (
              <polygon
                key={cell.key}
                points={cell.pointsAttr}
                className={`tp-hl ${kind} ${isViewingEnemy && isValidMove ? 'viewing-enemy' : ''}`}
              />
            );
          })}
        </g>

        {/* Pieces and move dots */}
        <g className="tp-pieces">
          {cells.map(({ cell, piece, pieceType, isValidMove, isValidPlacement, isCheckmated }) => {
            const [x, y] = cell.center;
            if (piece && pieceType) {
              return (
                <text
                  key={cell.key}
                  x={x}
                  y={y}
                  className={`tp-piece ${piece.owner} ${piece.isFrozen ? 'frozen' : ''} ${isCheckmated ? 'checkmated' : ''}`}
                  style={{ fontSize: cell.size * 0.78 }}
                >
                  {pieceType.symbol}
                </text>
              );
            }
            if (isValidMove || isValidPlacement) {
              return (
                <circle
                  key={cell.key}
                  cx={x}
                  cy={y}
                  r={cell.size * 0.15}
                  className={isValidMove ? 'tp-move-dot' : 'tp-place-dot'}
                />
              );
            }
            return null;
          })}
        </g>

        {/* Player names outside their back rank */}
        <g className="tp-labels">
          {THREE_PLAYER_SEATS.map((owner, s) => {
            const { at, rotate } = sectionLabel(s);
            return (
              <text
                key={owner}
                x={at[0]}
                y={at[1]}
                transform={`rotate(${rotate} ${at[0]} ${at[1]})`}
                className={`tp-label tp-label-${owner} ${currentTurn === owner ? 'active' : ''}`}
              >
                {SECTION_LABEL[owner]}
              </text>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
