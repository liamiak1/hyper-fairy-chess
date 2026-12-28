/**
 * A slow AI vs AI game with random armies, shown beside the main menu.
 */

import { useEffect, useState, useSyncExternalStore } from 'react';
import type { PieceType, PlayerColor } from '@hyper-fairy-chess/shared';
import { getCheckedKingSquares, getCheckmatedKingSquares, PIECE_BY_ID } from '@hyper-fairy-chess/shared';
import type { AIMove } from '../ai/minimax';
import { createDemoGame, isDemoOver, playDemoMove } from '../utils/demoGame';
import { Board } from './Board';
import { PieceInfoPopup } from './PieceInfoPopup';

const MOVE_DELAY_MS = 2500;
const NEW_GAME_DELAY_MS = 6000;
const AI_DEPTH = 2;

// There is no room beside the menu on narrower screens (see MainMenu.css)
const wideScreen = window.matchMedia?.('(min-width: 1000px)');

function subscribe(onChange: () => void) {
  wideScreen?.addEventListener('change', onChange);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    wideScreen?.removeEventListener('change', onChange);
    document.removeEventListener('visibilitychange', onChange);
  };
}

/** Only play while the board can be seen */
const canBeSeen = () => !document.hidden && (wideScreen?.matches ?? false);

export function MenuDemoGame() {
  const [game, setGame] = useState(() => createDemoGame());
  const [info, setInfo] = useState<{ pieceType: PieceType; color: PlayerColor; x: number; y: number } | null>(null);
  const visible = useSyncExternalStore(subscribe, canBeSeen, () => false);

  useEffect(() => {
    if (!visible) return;

    if (isDemoOver(game)) {
      const timer = setTimeout(() => setGame(createDemoGame()), NEW_GAME_DELAY_MS);
      return () => clearTimeout(timer);
    }

    let worker: Worker | null = null;
    const timer = setTimeout(() => {
      worker = new Worker(new URL('../ai/aiWorker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<AIMove | null>) =>
        setGame(playDemoMove(game, e.data) ?? createDemoGame());
      worker.onerror = () => setGame(createDemoGame());
      worker.postMessage({ gameState: game, color: game.currentTurn, depth: AI_DEPTH });
    }, MOVE_DELAY_MS);
    return () => {
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [game, visible]);

  return (
    <div className="menu-demo">
      <Board
        size={game.boardSize}
        pieces={game.board.pieces}
        selectedSquare={null}
        validMoves={[]}
        onSquareClick={() => {}}
        lastMove={game.moveHistory[game.moveHistory.length - 1]}
        currentTurn={game.currentTurn}
        checkmatedKings={getCheckmatedKingSquares(game)}
        checkedKings={getCheckedKingSquares(game)}
        onPieceRightClick={(typeId, color, x, y) => setInfo({ pieceType: PIECE_BY_ID[typeId], color, x, y })}
      />
      {info && <PieceInfoPopup {...info} lastMovedTypeId={game.board.lastMovedTypeId} onClose={() => setInfo(null)} />}
    </div>
  );
}
