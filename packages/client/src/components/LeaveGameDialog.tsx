/**
 * Warning shown when the browser's back button is pressed during a game.
 */

import './PromotionDialog.css';

interface LeaveGameDialogProps {
  onStay: () => void;
  onLeave: () => void;
}

export function LeaveGameDialog({ onStay, onLeave }: LeaveGameDialogProps) {
  return (
    <div className="promotion-overlay" onClick={onStay}>
      <div
        className="promotion-dialog"
        role="alertdialog"
        aria-label="Leave game?"
        onClick={(e) => e.stopPropagation()}
      >
        <h3>Leave game?</h3>
        <p style={{ color: '#e2e8f0' }}>You'll go back to the main menu and may lose your current game.</p>
        <div className="promotion-options">
          <button className="btn btn-secondary" onClick={onStay} autoFocus>
            Stay
          </button>
          <button className="btn btn-danger" onClick={onLeave}>
            Leave
          </button>
        </div>
      </div>
    </div>
  );
}
