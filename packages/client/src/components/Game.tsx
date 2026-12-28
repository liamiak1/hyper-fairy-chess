/**
 * Main game component - connects Board with game logic
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useChessGame } from '../hooks/useChessGame';
import type { GameMode } from '../hooks/useChessGame';
import type { Position, PlayerColor, PieceType } from '@hyper-fairy-chess/shared';
import { PIECE_BY_ID, getCheckedKingSquares, getCheckmatedKingSquares, getCaptureSquares, getDefendedSquares } from '@hyper-fairy-chess/shared';
import { Board } from './Board';
import { BoardSides } from './CapturedPieces';
import { GameInfo } from './GameInfo';
import { PromotionDialog } from './PromotionDialog';
import { SameForOthersBanner } from './SameForOthers';
import { colorName } from './ArmySelector';
import { PlacementUI } from './PlacementUI';
import { SetupScreen } from './SetupScreen';
import { DraftUI } from './DraftUI';
import { HandoffScreen } from './HandoffScreen';
import { PieceInfoPopup } from './PieceInfoPopup';
import './Game.css';

interface GameProps {
  mode?: GameMode;
  aiColor?: PlayerColor;
  playerColors?: PlayerColor[];
}

interface PieceInfoState {
  pieceType: PieceType;
  color: PlayerColor;
  x: number;
  y: number;
}

export function Game({ mode = 'draft', aiColor, playerColors }: GameProps) {
  const [hoveredMove, setHoveredMove] = useState<Position | null>(null);
  const [pieceInfo, setPieceInfo] = useState<PieceInfoState | null>(null);

  // Close popup on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && pieceInfo) {
        setPieceInfo(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pieceInfo]);

  const handlePieceRightClick = useCallback((pieceTypeId: string, color: PlayerColor, x: number, y: number) => {
    const pieceType = PIECE_BY_ID[pieceTypeId];
    if (pieceType) {
      setPieceInfo({ pieceType, color, x, y });
    }
  }, []);

  const {
    gameState,
    selectedPiece,
    validMoves,
    specialCaptureTargets,
    promotionPending,
    promotionOptions,

    // Placement state
    placementState,
    piecesToPlace,
    selectedPieceToPlace,
    validPlacementSquares,
    isPlacementPhase,

    // Draft state
    isSetupPhase,
    isDraftPhase,
    showHandoff,
    currentDrafter,
    nextDrafter,
    currentDraft,
    availablePieces,
    budget,

    selectSquare,
    selectPromotion,
    cancelPromotion,
    resetGame,
    resign,
    undoMove,
    canUndo,

    // Placement actions
    selectPieceToPlace,
    placePiece,
    autoPlace,
    samePlacementOffer,
    respondSamePlacement,

    // Draft actions
    startDraft,
    addToDraft,
    removeFromDraft,
    loadDraft,
    confirmDraft,
    sameArmyRecipients,
    acknowledgeHandoff,

    isCheck,
    isGameOver,
    resultDescription,
    currentTurn,
    isAIThinking,
  } = useChessGame(mode, aiColor, playerColors);

  const checkedKings = useMemo(
    () => (isPlacementPhase ? [] : getCheckedKingSquares(gameState)),
    [gameState, isPlacementPhase]
  );
  const checkmatedKings = useMemo(
    () => (isPlacementPhase ? [] : getCheckmatedKingSquares(gameState)),
    [gameState, isPlacementPhase]
  );

  const isOffTurnView =
    !isPlacementPhase && selectedPiece !== null && selectedPiece.owner !== gameState.currentTurn;

  const threatSquares = useMemo(
    () => (selectedPiece && !isPlacementPhase ? getCaptureSquares(gameState.board, selectedPiece) : []),
    [gameState.board, selectedPiece, isPlacementPhase]
  );

  const defendedSquares = useMemo(
    () => (selectedPiece && !isPlacementPhase ? getDefendedSquares(gameState.board, selectedPiece) : []),
    [gameState.board, selectedPiece, isPlacementPhase]
  );

  // Handle board click - different behavior for placement vs play
  const handleSquareClick = (position: { file: string; rank: number }) => {
    if (isPlacementPhase) {
      placePiece(position as any);
    } else {
      selectSquare(position as any);
    }
  };

  // Setup phase - budget selection
  if (isSetupPhase) {
    return <SetupScreen onStartGame={startDraft} />;
  }

  // Draft phase - show handoff screen between players (skip for AI)
  if (showHandoff && aiColor !== 'black') {
    return <HandoffScreen nextPlayer={nextDrafter} onReady={acknowledgeHandoff} />;
  }

  // Draft phase - piece selection (skip DraftUI when it's the AI's turn)
  if (isDraftPhase && currentDraft) {
    if (aiColor && currentDrafter === aiColor) {
      return (
        <div className="ai-draft-waiting">
          <p>AI is building its army…</p>
        </div>
      );
    }
    return (
      <DraftUI
        availablePieces={availablePieces}
        currentDraft={currentDraft}
        budget={budget}
        boardSize={gameState.boardSize}
        playerColor={currentDrafter}
        onAddPiece={addToDraft}
        onRemovePiece={removeFromDraft}
        onLoadArmy={loadDraft}
        sameArmyRecipients={sameArmyRecipients}
        aiColor={aiColor}
        onConfirmDraft={confirmDraft}
      />
    );
  }

  // Placement and Play phases
  return (
    <div className="game-container">
      <h1 className="game-title">Hyper Fairy Chess</h1>

      {!isPlacementPhase && (
        <GameInfo
          currentTurn={currentTurn}
          isCheck={isCheck}
          isGameOver={isGameOver}
          resultDescription={resultDescription}
          moveCount={gameState.moveHistory.length}
          playerCount={gameState.boardSize === '3player' ? 3 : gameState.boardSize === '4player' ? 4 : 2}
        />
      )}

      <BoardSides
        className="game-main"
        gameState={isPlacementPhase ? null : gameState}
        onPieceRightClick={handlePieceRightClick}
      >
        <div className="board-wrapper">
          <Board
            size={gameState.boardSize}
            pieces={gameState.board.pieces}
            selectedSquare={isPlacementPhase ? null : (selectedPiece?.position ?? null)}
            validMoves={isPlacementPhase ? [] : validMoves}
            onSquareClick={handleSquareClick}
            lastMove={
              gameState.moveHistory.length > 0
                ? gameState.moveHistory[gameState.moveHistory.length - 1]
                : null
            }
            validPlacementSquares={validPlacementSquares}
            isPlacementMode={isPlacementPhase}
            specialCaptureTargets={isPlacementPhase ? [] : specialCaptureTargets}
            hoveredMove={hoveredMove}
            onSquareHover={isPlacementPhase ? undefined : setHoveredMove}
            currentTurn={gameState.currentTurn}
            onPieceRightClick={handlePieceRightClick}
            flipped={aiColor === 'white'}
            isViewingEnemy={isOffTurnView}
            threatSquares={threatSquares}
            defendedSquares={defendedSquares}
            checkmatedKings={checkmatedKings}
            checkedKings={checkedKings}
          />
        </div>

        {isPlacementPhase && placementState && (
          <PlacementUI
            piecesToPlace={piecesToPlace}
            selectedPiece={selectedPieceToPlace}
            onSelectPiece={selectPieceToPlace}
            currentPlacer={placementState.currentPlacer}
            whitePiecesRemaining={placementState.whitePiecesToPlace.length}
            blackPiecesRemaining={placementState.blackPiecesToPlace.length}
            redPiecesRemaining={placementState.redPiecesToPlace?.length}
            bluePiecesRemaining={placementState.bluePiecesToPlace?.length}
            onAutoPlace={autoPlace}
            autoPlaceLabel={`🎲 Auto-place ${placementState.currentPlacer}'s pieces`}
            autoPlaceDisabled={aiColor === placementState.currentPlacer || piecesToPlace.length === 0}
            sameOption={
              samePlacementOffer && (
                <SameForOthersBanner
                  buttons={[
                    { label: '👥 Same placement', primary: true, onClick: () => respondSamePlacement(true) },
                    { label: 'No, place their own', onClick: () => respondSamePlacement(false) },
                  ]}
                >
                  {colorName(samePlacementOffer.from)} was placed at random. Give{' '}
                  {samePlacementOffer.to.map((c) => (c === aiColor ? 'the AI' : colorName(c))).join(' and ')} the
                  same placement?
                </SameForOthersBanner>
              )
            }
          />
        )}
      </BoardSides>

      {promotionPending && (
        <PromotionDialog
          options={promotionOptions}
          color={promotionPending.piece.owner}
          onSelect={selectPromotion}
          onCancel={cancelPromotion}
        />
      )}

      {isAIThinking && (
        <div className="ai-thinking-overlay">
          <span>AI is thinking…</span>
        </div>
      )}

      {pieceInfo && (
        <PieceInfoPopup
          pieceType={pieceInfo.pieceType}
          color={pieceInfo.color}
          x={pieceInfo.x}
          y={pieceInfo.y}
          lastMovedTypeId={gameState.board.lastMovedTypeId}
          onClose={() => setPieceInfo(null)}
        />
      )}

      <div className="game-controls">
        <button className="btn btn-secondary" onClick={resetGame}>
          New Game
        </button>
        {!isGameOver && !isPlacementPhase && canUndo && (
          <button className="btn btn-secondary" onClick={undoMove}>
            Undo
          </button>
        )}
        {!isGameOver && !isPlacementPhase && (
          <button
            className="btn btn-danger"
            onClick={() => resign(currentTurn)}
          >
            Resign
          </button>
        )}
      </div>

      {gameState.moveHistory.length > 0 && (
        <div className="move-history">
          <h3>Moves</h3>
          <div className="moves-list">
            {gameState.moveHistory.map((move, i) => (
              <span key={i} className="move">
                {i % 2 === 0 && <span className="move-number">{Math.floor(i / 2) + 1}.</span>}
                {move.notation}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
