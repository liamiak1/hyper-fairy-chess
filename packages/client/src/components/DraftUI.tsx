/**
 * Local draft screen (2, 3 and 4 player, and vs AI) — a thin wrapper around
 * the shared ArmySelector, adding the Confirm button.
 */

import { useState } from 'react';
import type { PieceType, PlayerColor, BoardSize, PlayerDraft } from '@hyper-fairy-chess/shared';
import { ArmySelector, colorName } from './ArmySelector';
import './SameForOthers.css';

interface DraftUIProps {
  availablePieces: PieceType[];
  currentDraft: PlayerDraft;
  budget: number;
  boardSize: BoardSize;
  playerColor: PlayerColor;
  onAddPiece: (pieceType: PieceType) => void;
  onRemovePiece: (pieceTypeId: string) => void;
  onLoadArmy: (draft: PlayerDraft) => void;
  /** Who would also get the army if it is shared: the players still to draft, and the AI. */
  sameArmyRecipients?: PlayerColor[];
  aiColor?: PlayerColor;
  onConfirmDraft: (sameForOthers: boolean) => void;
}

export function DraftUI({
  availablePieces,
  currentDraft,
  budget,
  boardSize,
  playerColor,
  onAddPiece,
  onRemovePiece,
  onLoadArmy,
  sameArmyRecipients = [],
  aiColor,
  onConfirmDraft,
}: DraftUIProps) {
  // The option appears after a random army, and goes once that army is changed
  const [randomDraft, setRandomDraft] = useState<PlayerDraft | null>(null);
  const [sameForOthers, setSameForOthers] = useState(false);
  const canShare = currentDraft === randomDraft && sameArmyRecipients.length > 0;
  const sharing = canShare && sameForOthers;
  const others = sameArmyRecipients.map((c) => (c === aiColor ? 'the AI' : colorName(c))).join(' and ');

  return (
    <ArmySelector
      title={`${colorName(playerColor)}'s Draft`}
      playerColor={playerColor}
      draft={currentDraft}
      budget={budget}
      boardSize={boardSize}
      availablePieces={availablePieces}
      onAdd={onAddPiece}
      onRemove={onRemovePiece}
      onReplace={(draft, isRandom) => {
        setRandomDraft(isRandom ? draft : null);
        onLoadArmy(draft);
      }}
      footerExtra={
        canShare && (
          <label className="same-army-toggle" title="Skips drafting for them: everyone listed plays this army">
            <input
              type="checkbox"
              checked={sameForOthers}
              onChange={(e) => setSameForOthers(e.target.checked)}
            />
            👥 Same army for {others}
          </label>
        )
      }
      actions={
        <button type="button" className="as-btn as-btn-primary" onClick={() => onConfirmDraft(sharing)}>
          {sharing ? 'Confirm for Everyone' : 'Confirm Draft'}
        </button>
      }
    />
  );
}
