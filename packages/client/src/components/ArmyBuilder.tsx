/**
 * Army Builder - standalone UI for creating/editing saved armies
 */

import { useState } from 'react';
import type { BoardSize } from '@hyper-fairy-chess/shared';
import {
  createEmptyDraft,
  addPieceToDraft,
  removePieceFromDraft,
  PIECE_BY_ID,
  BUDGET_PRESETS,
  MIN_BUDGET,
  BUDGET_STEP,
  getMaxBudget,
  type PlayerDraft,
  type PieceType,
} from '@hyper-fairy-chess/shared';
import { useAuth } from '../context/AuthContext';
import { ArmySelector } from './ArmySelector';
import { createArmy, updateArmy, type SavedArmy, type ArmyPiece } from '../api/armies';
import './ArmyBuilder.css';

interface ArmyBuilderProps {
  editingArmy: SavedArmy | null;
  onClose: () => void;
}


function draftFromArmyPieces(pieces: ArmyPiece[]): PlayerDraft {
  let draft = createEmptyDraft();
  for (const ap of pieces) {
    const pieceType = PIECE_BY_ID[ap.pieceTypeId];
    if (!pieceType) continue;
    for (let i = 0; i < ap.count; i++) {
      draft = addPieceToDraft(draft, pieceType);
    }
  }
  return draft;
}

export function ArmyBuilder({ editingArmy, onClose }: ArmyBuilderProps) {
  const { token } = useAuth();

  const [name, setName] = useState(editingArmy?.name ?? '');
  const [budget, setBudget] = useState(editingArmy?.budget ?? 400);
  const [boardSize, setBoardSize] = useState<BoardSize>('8x8');
  const [draft, setDraft] = useState<PlayerDraft>(() =>
    editingArmy ? draftFromArmyPieces(editingArmy.pieces) : createEmptyDraft()
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const overBudget = draft.budgetSpent > budget;



  const handleAdd = (pieceType: PieceType) => {
    setDraft((d) => addPieceToDraft(d, pieceType));
  };

  const handleRemove = (pieceTypeId: string) => {
    setDraft((d) => removePieceFromDraft(d, pieceTypeId));
  };

  const handleSave = async () => {
    if (!token) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter an army name');
      return;
    }

    setSaving(true);
    setError(null);

    const pieces: ArmyPiece[] = draft.selections.map((s) => ({
      pieceTypeId: s.pieceTypeId,
      count: s.count,
    }));

    // Save with actual points spent, not the selected max budget
    const budgetToSave = draft.budgetSpent;
    let result;
    if (editingArmy) {
      result = await updateArmy(token, editingArmy.id, trimmedName, pieces, budgetToSave);
    } else {
      result = await createArmy(token, trimmedName, pieces, budgetToSave);
    }

    setSaving(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error);
    }
  };


  return (
    <div className="army-builder">
      <div className="builder-container">
        <header className="builder-header">
          <h2>{editingArmy ? 'Edit Army' : 'Create Army'}</h2>
          <button className="cancel-btn" onClick={onClose}>
            ✕ Cancel
          </button>
        </header>

        <div className="builder-settings">
          <div className="setting-group">
            <label htmlFor="army-name">Army Name</label>
            <input
              id="army-name"
              type="text"
              className="army-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter army name..."
              maxLength={50}
            />
          </div>

          <div className="setting-group">
            <label>Budget</label>
            <div className="budget-controls">
              <div className="budget-presets">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    className={`preset-btn ${budget === preset.value ? 'active' : ''}`}
                    onClick={() => setBudget(preset.value)}
                    title={preset.description}
                  >
                    {preset.label} ({preset.value})
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={MIN_BUDGET}
                max={getMaxBudget(boardSize)}
                step={BUDGET_STEP}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="budget-slider"
              />
              <span className="budget-display">{budget} pts</span>
            </div>
          </div>

          <div className="setting-group">
            <label>Board Size (for slot limits)</label>
            <div className="board-size-options">
              {(['8x8', '10x8', '10x10'] as BoardSize[]).map((size) => (
                <button
                  key={size}
                  className={`size-btn ${boardSize === size ? 'active' : ''}`}
                  onClick={() => setBoardSize(size)}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        </div>

        <ArmySelector
          title="Army"
          layout="embedded"
          draft={draft}
          budget={budget}
          boardSize={boardSize}
          onAdd={handleAdd}
          onRemove={handleRemove}
          onReplace={setDraft}
          footerMessage={error}
          actions={
            <>
              <button type="button" className="as-btn as-btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="as-btn as-btn-primary"
                onClick={handleSave}
                disabled={saving || overBudget}
              >
                {saving ? 'Saving...' : editingArmy ? 'Save Changes' : 'Save Army'}
              </button>
            </>
          }
        />
      </div>
    </div>
  );
}
