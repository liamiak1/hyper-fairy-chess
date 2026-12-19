/**
 * "Random Army" button for draft / army-building screens: replaces the current
 * draft with a random army that tries to spend the whole budget.
 */

import type { BoardSize, PlayerDraft } from '@hyper-fairy-chess/shared';
import { generateRandomDraft, getAvailablePieces } from '@hyper-fairy-chess/shared';
import './SavedArmyMenu.css';

interface RandomArmyButtonProps {
  budget: number;
  boardSize: BoardSize;
  onGenerate: (draft: PlayerDraft) => void;
  disabled?: boolean;
}

export function RandomArmyButton({ budget, boardSize, onGenerate, disabled = false }: RandomArmyButtonProps) {
  return (
    <button
      type="button"
      className="saved-army-toggle random-army-btn"
      disabled={disabled}
      title="Replace your army with a random one that fills your budget"
      onClick={() => onGenerate(generateRandomDraft(getAvailablePieces(), budget, boardSize))}
    >
      🎲 Random Army
    </button>
  );
}
