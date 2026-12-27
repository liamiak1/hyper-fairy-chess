/**
 * "Random Army" button for draft / army-building screens: replaces the current
 * draft with a random army that tries to spend the whole budget. Two tick boxes
 * make it fill every piece and queen slot, every pawn slot, or both.
 */

import { useState } from 'react';
import type { BoardSize, PlayerDraft } from '@hyper-fairy-chess/shared';
import { generateRandomDraft, getAvailablePieces } from '@hyper-fairy-chess/shared';
import { loadRandomArmyOptions, saveRandomArmyOptions } from '../utils/randomArmyOptions';
import './SavedArmyMenu.css';
import './SameForOthers.css';

interface RandomArmyButtonProps {
  budget: number;
  boardSize: BoardSize;
  onGenerate: (draft: PlayerDraft) => void;
  disabled?: boolean;
}

const FILL_OPTIONS = [
  { key: 'fillPieces', label: 'Fill pieces & queen', title: 'Random armies use every piece and queen slot' },
  { key: 'fillPawns', label: 'Fill pawns', title: 'Random armies use every pawn slot' },
] as const;

export function RandomArmyButton({ budget, boardSize, onGenerate, disabled = false }: RandomArmyButtonProps) {
  const [options, setOptions] = useState(loadRandomArmyOptions);

  return (
    <>
      <button
        type="button"
        className="saved-army-toggle random-army-btn"
        disabled={disabled}
        title="Replace your army with a random one that fills your budget"
        onClick={() =>
          onGenerate(generateRandomDraft(getAvailablePieces(), budget, boardSize, Math.random, 40, options))
        }
      >
        🎲 Random Army
      </button>
      {FILL_OPTIONS.map(({ key, label, title }) => (
        <label key={key} className="same-army-toggle" title={title}>
          <input
            type="checkbox"
            checked={options[key]}
            disabled={disabled}
            onChange={(e) => {
              const next = { ...options, [key]: e.target.checked };
              setOptions(next);
              saveRandomArmyOptions(next);
            }}
          />
          {label}
        </label>
      ))}
    </>
  );
}
