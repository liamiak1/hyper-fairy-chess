/**
 * Army selection — the one piece-picking screen used everywhere an army is
 * chosen: local drafts (2, 3 and 4 player, and vs AI), online drafts, and the
 * Army Builder on the profile page.
 *
 * It owns the parts that should look and behave the same in every mode:
 *   - budget and slot counters
 *   - the piece palette (click to add; right-click to remove one, or for info
 *     on a piece you haven't picked; Shift+right-click always shows info)
 *   - the army list with remove buttons
 *   - a footer with the Armies menu and the Random Army button on the left
 *
 * Each screen supplies only what differs: the title, anything extra under it
 * (a timer, the builder's settings), and its own buttons on the right of the
 * footer (Confirm, Lock In / Unlock, Save / Cancel).
 */

import { useMemo, useState, type ReactNode } from 'react';
import type { PieceType, PlayerColor, BoardSize, PieceTier, PlayerDraft } from '@hyper-fairy-chess/shared';
import {
  canAddPiece,
  getSlotLimits,
  getPieceCountInDraft,
  getDraftPieceCount,
  getAvailablePieces,
  hasKingReplacer,
  PIECE_BY_ID,
  getFullDescription,
} from '@hyper-fairy-chess/shared';
import { getPieceRightClickAction } from '../utils/pieceRightClick';
import { PieceInfoPopup } from './PieceInfoPopup';
import { SavedArmyMenu } from './SavedArmyMenu';
import { RandomArmyButton } from './RandomArmyButton';
import './ArmySelector.css';

export interface ArmySelectorProps {
  title: ReactNode;
  /** Colour of the player choosing, for the title and the info popup. */
  playerColor?: PlayerColor;
  draft: PlayerDraft;
  budget: number;
  boardSize: BoardSize;
  /** Defaults to every draftable piece. */
  availablePieces?: PieceType[];
  /** When locked, nothing can be added, removed or replaced. */
  locked?: boolean;
  onAdd: (pieceType: PieceType) => void;
  onRemove: (pieceTypeId: string) => void;
  /** Replace the whole draft (loading a saved army, or a random one). */
  onReplace: (draft: PlayerDraft, isRandom?: boolean) => void;
  /** Rendered after the Random Army button. */
  footerExtra?: ReactNode;
  /** Rendered under the title row: a timer, opponent status, builder settings… */
  headerExtra?: ReactNode;
  /** Show the Armies (save/load) menu. Default true. */
  showSavedArmies?: boolean;
  /** Buttons on the right of the footer. */
  actions: ReactNode;
  /** A message shown above the footer, e.g. a save error. */
  footerMessage?: ReactNode;
  /** 'page' fills the viewport (drafts); 'embedded' sits inside another page. */
  layout?: 'page' | 'embedded';
}

interface PieceInfoState {
  pieceType: PieceType;
  x: number;
  y: number;
}

const TIERS: { tier: PieceTier; title: string }[] = [
  { tier: 'pawn', title: 'Pawns' },
  { tier: 'piece', title: 'Pieces' },
  { tier: 'royalty', title: 'Royalty' },
];

export function ArmySelector({
  title,
  playerColor = 'white',
  draft,
  budget,
  boardSize,
  availablePieces,
  locked = false,
  onAdd,
  onRemove,
  onReplace,
  headerExtra,
  showSavedArmies = true,
  footerExtra,
  actions,
  footerMessage,
  layout = 'page',
}: ArmySelectorProps) {
  const [pieceInfo, setPieceInfo] = useState<PieceInfoState | null>(null);

  const pieces = useMemo(() => availablePieces ?? getAvailablePieces(), [availablePieces]);
  const byTier = useMemo(() => groupByTier(pieces), [pieces]);

  const slotLimits = getSlotLimits(boardSize);
  const budgetRemaining = budget - draft.budgetSpent;
  const totalPieces = getDraftPieceCount(draft);

  const handleRightClick = (piece: PieceType, e: React.MouseEvent) => {
    e.preventDefault();
    const count = getPieceCountInDraft(draft, piece.id);
    if (getPieceRightClickAction(count, e.shiftKey, locked) === 'remove') {
      onRemove(piece.id);
      return;
    }
    setPieceInfo({ pieceType: piece, x: e.clientX, y: e.clientY });
  };

  return (
    <div className={`army-selector as-${layout}`}>
      <div className="as-header">
        <h2 className={`as-title ${playerColor}`}>{title}</h2>
        <div className="as-stats">
          <Stat value={budgetRemaining} label={`/ ${budget} pts`} kind={budgetRemaining < 0 ? 'over' : 'budget'} />
          <Stat value={draft.slotsUsed.pawn} label={`/ ${slotLimits.pawn} pawns`} />
          <Stat value={draft.slotsUsed.piece} label={`/ ${slotLimits.piece} pieces`} />
          <Stat value={draft.slotsUsed.royalty} label={`/ ${slotLimits.royalty} royalty`} />
        </div>
        {headerExtra && <div className="as-header-extra">{headerExtra}</div>}
      </div>

      <div className="as-content">
        <div className="as-panel as-available">
          <h3>
            Available Pieces <span className="as-hint">(right-click: remove one / info)</span>
          </h3>
          <div className="as-tiers">
            {TIERS.map(({ tier, title: tierTitle }) =>
              byTier[tier].length > 0 ? (
                <div key={tier} className={`as-tier as-tier-${tier}`}>
                  <h4>{tierTitle}</h4>
                  <div className="as-piece-grid">
                    {byTier[tier].map((piece) => {
                      const canAdd = !locked && canAddPiece(draft, piece, budget, boardSize);
                      const count = getPieceCountInDraft(draft, piece.id);
                      return (
                        <button
                          key={piece.id}
                          type="button"
                          className={`as-piece-btn ${!canAdd ? 'disabled' : ''}`}
                          onClick={() => canAdd && onAdd(piece)}
                          onContextMenu={(e) => handleRightClick(piece, e)}
                          // Not `disabled`: browsers drop right-clicks on disabled
                          // buttons, and right-click must still remove/inform.
                          aria-disabled={!canAdd}
                          title={`${piece.name} (${piece.cost} pts)\n${getFullDescription(piece)}`}
                        >
                          <span className="as-piece-symbol">{piece.symbol}</span>
                          <span className="as-piece-cost">{piece.cost}</span>
                          {count > 0 && <span className="as-piece-count">x{count}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null
            )}
          </div>
        </div>

        <div className="as-panel as-army">
          <h3>Your Army ({totalPieces} pieces)</h3>
          <div className="as-army-list">
            {!hasKingReplacer(draft) && (
              <div className="as-army-piece mandatory">
                <span className="as-piece-symbol">{PIECE_BY_ID['king']?.symbol || '♔'}</span>
                <span className="as-army-name">King</span>
                <span className="as-army-free">(free)</span>
              </div>
            )}

            {draft.selections.map((selection) => {
              const pieceType = PIECE_BY_ID[selection.pieceTypeId];
              if (!pieceType) return null;
              return (
                <div key={selection.pieceTypeId} className="as-army-piece">
                  <span className="as-piece-symbol">{pieceType.symbol}</span>
                  <span className="as-army-name">
                    {pieceType.name}
                    {selection.count > 1 && ` x${selection.count}`}
                  </span>
                  <span className="as-army-cost">{pieceType.cost * selection.count} pts</span>
                  {!locked && (
                    <button
                      type="button"
                      className="as-remove-btn"
                      onClick={() => onRemove(selection.pieceTypeId)}
                      title="Remove one"
                    >
                      −
                    </button>
                  )}
                </div>
              );
            })}

            {draft.selections.length === 0 && (
              <div className="as-army-empty">Add pieces from the left panel</div>
            )}
          </div>
        </div>
      </div>

      <div className="as-footer">
        {footerMessage && <div className="as-footer-message">{footerMessage}</div>}
        <div className="as-footer-row">
          <div className="as-footer-tools">
            {showSavedArmies && (
              <SavedArmyMenu
                budget={budget}
                boardSize={boardSize}
                disabled={locked}
                currentDraft={draft}
                onLoad={(loaded) => onReplace(loaded)}
              />
            )}
            <RandomArmyButton
              budget={budget}
              boardSize={boardSize}
              disabled={locked}
              onGenerate={(random) => onReplace(random, true)}
            />
            {footerExtra}
          </div>
          <div className="as-footer-actions">{actions}</div>
        </div>
      </div>

      {pieceInfo && (
        <PieceInfoPopup
          pieceType={pieceInfo.pieceType}
          color={playerColor}
          x={pieceInfo.x}
          y={pieceInfo.y}
          onClose={() => setPieceInfo(null)}
        />
      )}
    </div>
  );
}

function Stat({ value, label, kind }: { value: number; label: string; kind?: 'budget' | 'over' }) {
  return (
    <div className="as-stat">
      <span className={`as-stat-value ${kind ?? ''}`}>{value}</span>
      <span className="as-stat-label">{label}</span>
    </div>
  );
}

function groupByTier(pieces: PieceType[]): Record<PieceTier, PieceType[]> {
  const sortByCost = (a: PieceType, b: PieceType) => a.cost - b.cost;
  return {
    pawn: pieces.filter((p) => p.tier === 'pawn').sort(sortByCost),
    piece: pieces.filter((p) => p.tier === 'piece').sort(sortByCost),
    royalty: pieces.filter((p) => p.tier === 'royalty').sort(sortByCost),
    other: pieces.filter((p) => p.tier === 'other').sort(sortByCost),
  };
}

/** Display name for a player colour, e.g. in "Red's Draft". */
export function colorName(color: PlayerColor): string {
  return color.charAt(0).toUpperCase() + color.slice(1);
}
