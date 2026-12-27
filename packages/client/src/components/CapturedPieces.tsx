/**
 * The board with a panel on each side listing the pieces every player has
 * lost, the points taken from them and the points they have left.
 */

import type { ReactNode } from 'react';
import type { GameState, PlayerColor } from '@hyper-fairy-chess/shared';
import {
  calculateVictoryPoints,
  getCapturedPieces,
  PIECE_BY_ID,
  TURN_ORDER,
} from '@hyper-fairy-chess/shared';
import './CapturedPieces.css';

type PieceRightClick = (pieceTypeId: string, color: PlayerColor, x: number, y: number) => void;

interface BoardSidesProps {
  className: string;
  gameState: GameState | null; // null: no panels (pieces still being placed)
  onPieceRightClick: PieceRightClick;
  children: ReactNode;
}

export function BoardSides({ className, gameState, onPieceRightClick, children }: BoardSidesProps) {
  if (!gameState) return <div className={className}>{children}</div>;

  const colors = TURN_ORDER.filter((color) => gameState.players[color]);
  const side = (index: number) => (
    <div className="captured-side">
      {colors
        .filter((_, i) => i % 2 === index)
        .map((color) => (
          <CapturedPanel
            key={color}
            board={gameState.board}
            color={color}
            onPieceRightClick={onPieceRightClick}
          />
        ))}
    </div>
  );

  return (
    <div className={`${className} with-captured`}>
      {side(0)}
      {children}
      {side(1)}
    </div>
  );
}

interface CapturedPanelProps {
  board: GameState['board'];
  color: PlayerColor;
  onPieceRightClick: PieceRightClick;
}

function CapturedPanel({ board, color, onPieceRightClick }: CapturedPanelProps) {
  const { pieces, points } = getCapturedPieces(board, color);

  return (
    <section className="captured-panel">
      <h3>Taken from {color}</h3>
      <div className="captured-list">
        {pieces.length === 0 && <span className="captured-none">None yet</span>}
        {pieces.map((piece) => {
          const type = PIECE_BY_ID[piece.typeId];
          return (
            <span
              key={piece.id}
              className={`captured-piece piece ${color}`}
              title={`${type.name} (${color}), ${type.victoryPoints} points`}
              onContextMenu={(e) => {
                e.preventDefault();
                onPieceRightClick(piece.typeId, color, e.clientX, e.clientY);
              }}
            >
              {type.symbol}
            </span>
          );
        })}
      </div>
      <dl>
        <dt>Taken</dt>
        <dd>{points}</dd>
        <dt>Remaining</dt>
        <dd>{calculateVictoryPoints(board, color)}</dd>
      </dl>
    </section>
  );
}
