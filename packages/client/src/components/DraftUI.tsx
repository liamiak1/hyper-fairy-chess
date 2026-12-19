/**
 * Local draft screen (2, 3 and 4 player, and vs AI) — a thin wrapper around
 * the shared ArmySelector, adding the Confirm button.
 */

import type { PieceType, PlayerColor, BoardSize, PlayerDraft } from '@hyper-fairy-chess/shared';
import { ArmySelector, colorName } from './ArmySelector';

interface DraftUIProps {
  availablePieces: PieceType[];
  currentDraft: PlayerDraft;
  budget: number;
  boardSize: BoardSize;
  playerColor: PlayerColor;
  onAddPiece: (pieceType: PieceType) => void;
  onRemovePiece: (pieceTypeId: string) => void;
  onLoadArmy: (draft: PlayerDraft) => void;
  onConfirmDraft: () => void;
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
  onConfirmDraft,
}: DraftUIProps) {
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
      onReplace={onLoadArmy}
      actions={
        <button type="button" className="as-btn as-btn-primary" onClick={onConfirmDraft}>
          Confirm Draft
        </button>
      }
    />
  );
}
