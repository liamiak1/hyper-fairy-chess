/**
 * Online Draft UI Component
 * Simultaneous blind draft with timer and reveal. The picking screen itself is
 * the shared ArmySelector; this adds the timer, opponent status, lock-in, and
 * the reveal of both armies.
 */

import { useState } from 'react';
import type { PlayerColor, BoardSize, DraftPick, PlayerDraft, PieceType, SameOffer } from '@hyper-fairy-chess/shared';
import {
  createEmptyDraft,
  addPieceToDraft,
  removePieceFromDraft,
  PIECE_BY_ID,
} from '@hyper-fairy-chess/shared';
import { ArmySelector, colorName } from './ArmySelector';
import { OnlineSameOffer } from './SameForOthers';
import './OnlineDraftUI.css';

function toPicks(draft: PlayerDraft): DraftPick[] {
  return draft.selections.map(({ pieceTypeId, count }) => ({ pieceTypeId, count }));
}

interface OnlineDraftUIProps {
  playerColor: PlayerColor;
  budget: number;
  boardSize: BoardSize;
  timeRemaining: number | null;
  opponentReady: boolean;
  draftRevealed: boolean;
  whiteDraft: DraftPick[] | null;
  blackDraft: DraftPick[] | null;
  onSubmitDraft: (draft: DraftPick[]) => void;
  onRetractDraft: () => void;
  sameOffer: SameOffer | null;
  sameOfferDeclined: boolean;
  onOfferSame: (draft: DraftPick[]) => void;
  onRespondSame: (accept: boolean) => void;
}

export function OnlineDraftUI({
  playerColor,
  budget,
  boardSize,
  timeRemaining,
  opponentReady,
  draftRevealed,
  whiteDraft,
  blackDraft,
  onSubmitDraft,
  onRetractDraft,
  sameOffer,
  sameOfferDeclined,
  onOfferSame,
  onRespondSame,
}: OnlineDraftUIProps) {
  // A random army can be offered to the opponent until it is changed
  const [randomDraft, setRandomDraft] = useState<PlayerDraft | null>(null);
  const [draft, setDraft] = useState<PlayerDraft>(createEmptyDraft());
  const [isLocked, setIsLocked] = useState(false);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAddPiece = (pieceType: PieceType) => {
    if (isLocked) return;
    // Use proper addPieceToDraft which handles replacesKing correctly
    setDraft(current => addPieceToDraft(current, pieceType));
  };

  const handleRemovePiece = (pieceTypeId: string) => {
    if (isLocked) return;
    // Use proper removePieceFromDraft which handles replacesKing correctly
    setDraft(current => removePieceFromDraft(current, pieceTypeId));
  };

  const handleLockIn = () => {
    if (isLocked) return;

    // Convert PlayerDraft to DraftPick[]
    const draftPicks = toPicks(draft);

    console.log('[OnlineDraftUI] Lock-in clicked - budget prop:', budget, 'budgetSpent:', draft.budgetSpent);
    console.log('[OnlineDraftUI] Submitting draft picks:', draftPicks);

    setIsLocked(true);
    onSubmitDraft(draftPicks);
  };

  const canUnlock = isLocked && !opponentReady && (timeRemaining === null || timeRemaining > 0);

  const handleUnlock = () => {
    if (!canUnlock) return;
    setIsLocked(false);
    onRetractDraft();
  };


  // If draft is revealed, show both armies
  if (draftRevealed && whiteDraft && blackDraft) {
    return (
      <div className="online-draft-reveal">
        <h2>Draft Revealed!</h2>
        <div className="reveal-armies">
          <DraftRevealArmy
            title="White's Army"
            draft={whiteDraft}
            isYou={playerColor === 'white'}
          />
          <DraftRevealArmy
            title="Black's Army"
            draft={blackDraft}
            isYou={playerColor === 'black'}
          />
        </div>
        <p className="transition-notice">Placement begins shortly...</p>
      </div>
    );
  }

  return (
    <ArmySelector
      title={`${colorName(playerColor)}'s Draft`}
      playerColor={playerColor}
      draft={draft}
      budget={budget}
      boardSize={boardSize}
      locked={isLocked}
      onAdd={handleAddPiece}
      onRemove={handleRemovePiece}
      onReplace={(newDraft, isRandom) => {
        if (isLocked) return;
        setRandomDraft(isRandom ? newDraft : null);
        setDraft(newDraft);
      }}
      headerExtra={
        <>
        <div className="draft-status-row">
          {timeRemaining !== null && (
            <div className={`timer ${timeRemaining <= 30 ? 'warning' : ''}`}>
              {formatTime(timeRemaining)}
            </div>
          )}
          <div className="opponent-status">
            {opponentReady ? (
              <span className="ready">Opponent locked in</span>
            ) : (
              <span className="waiting">Opponent drafting...</span>
            )}
          </div>
        </div>
        <OnlineSameOffer
          kind="army"
          playerColor={playerColor}
          offer={sameOffer}
          declined={sameOfferDeclined}
          canOffer={!isLocked && draft === randomDraft}
          onOffer={() => onOfferSame(toPicks(draft))}
          onRespond={onRespondSame}
        />
        </>
      }
      actions={
        <>
          {canUnlock && (
            <button type="button" className="as-btn as-btn-secondary" onClick={handleUnlock}>
              Unlock Draft
            </button>
          )}
          <button
            type="button"
            className={`as-btn as-btn-primary ${isLocked ? 'locked' : ''}`}
            onClick={handleLockIn}
            disabled={isLocked}
          >
            {isLocked ? 'Draft Locked In ✓' : 'Lock In Draft'}
          </button>
        </>
      }
    />
  );
}

interface DraftRevealArmyProps {
  title: string;
  draft: DraftPick[];
  isYou: boolean;
}

function DraftRevealArmy({ title, draft, isYou }: DraftRevealArmyProps) {
  // Check if any piece in draft replaces the King
  const hasKingReplacerInDraft = draft.some(pick => {
    const pieceType = PIECE_BY_ID[pick.pieceTypeId];
    return pieceType?.replacesKing === true;
  });

  return (
    <div className={`reveal-army ${isYou ? 'you' : ''}`}>
      <h3>{title} {isYou && <span className="you-badge">(You)</span>}</h3>
      <div className="reveal-piece-list">
        {/* Only show King if no king-replacing piece was drafted */}
        {!hasKingReplacerInDraft && (
          <div className="reveal-piece">
            <span className="piece-symbol">♔</span>
            <span className="piece-name">King</span>
          </div>
        )}

        {draft.map((pick) => {
          const pieceType = PIECE_BY_ID[pick.pieceTypeId];
          if (!pieceType) return null;

          return (
            <div key={pick.pieceTypeId} className="reveal-piece">
              <span className="piece-symbol">{pieceType.symbol}</span>
              <span className="piece-name">
                {pieceType.name}
                {pick.count > 1 && ` x${pick.count}`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
