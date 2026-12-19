/**
 * Game info display - shows turn, check status, and result
 */

import type { PlayerColor } from '@hyper-fairy-chess/shared';
import './GameInfo.css';

interface GameInfoProps {
  currentTurn: PlayerColor;
  isCheck: boolean;
  isGameOver: boolean;
  resultDescription: string | null;
  moveCount: number;
  /** How many players take turns; defaults to 2. Used for the move number. */
  playerCount?: number;
}

const COLOR_NAME: Record<PlayerColor, string> = {
  white: 'White',
  black: 'Black',
  red: 'Red',
  blue: 'Blue',
};

export function GameInfo({
  currentTurn,
  isCheck,
  isGameOver,
  resultDescription,
  moveCount,
  playerCount = 2,
}: GameInfoProps) {
  return (
    <div className="game-info">
      {isGameOver ? (
        <div className="result-banner">
          <span className="result-text">{resultDescription}</span>
        </div>
      ) : (
        <div className="turn-indicator">
          <div className={`turn-color ${currentTurn}`} />
          <span className="turn-text">
            {COLOR_NAME[currentTurn]} to move
          </span>
          {isCheck && <span className="check-badge">CHECK!</span>}
        </div>
      )}

      <div className="move-counter">
        Move {Math.floor(moveCount / Math.max(1, playerCount)) + 1}
      </div>
    </div>
  );
}
