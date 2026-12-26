/**
 * After a random army or a random placement: the option for the other players
 * to have the same one.
 *
 * SameForOthersBanner is the plain question-with-buttons. OnlineSameOffer adds
 * what online play needs: offering it to the opponent, waiting for an answer,
 * and answering an offer of theirs.
 */

import type { ReactNode } from 'react';
import type { DraftPick, PlayerColor, SameOffer } from '@hyper-fairy-chess/shared';
import { PIECE_BY_ID } from '@hyper-fairy-chess/shared';
import './SameForOthers.css';

interface BannerButton {
  label: string;
  onClick: () => void;
  primary?: boolean;
  title?: string;
}

export function SameForOthersBanner({ children, buttons }: { children?: ReactNode; buttons: BannerButton[] }) {
  return (
    <div className="same-for-others" role="status">
      {children && <div className="same-for-others-text">{children}</div>}
      <div className="same-for-others-buttons">
        {buttons.map((b) => (
          <button key={b.label} type="button" className={b.primary ? 'primary' : ''} title={b.title} onClick={b.onClick}>
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "Queen, Rook ×2, Pawn ×8" — with the King, unless something replaces it. */
function describeArmy(draft: DraftPick[]): string {
  const known = draft.filter((pick) => PIECE_BY_ID[pick.pieceTypeId]);
  const names = known.map(({ pieceTypeId, count }) =>
    count > 1 ? `${PIECE_BY_ID[pieceTypeId].name} ×${count}` : PIECE_BY_ID[pieceTypeId].name
  );
  if (!known.some((pick) => PIECE_BY_ID[pick.pieceTypeId].replacesKing)) names.unshift('King');
  return names.join(', ');
}

interface OnlineSameOfferProps {
  kind: SameOffer['kind'];
  playerColor: PlayerColor;
  offer: SameOffer | null;
  /** The opponent turned down the last offer. */
  declined: boolean;
  /** Whether there is something random to offer right now. */
  canOffer: boolean;
  onOffer: () => void;
  onRespond: (accept: boolean) => void;
}

export function OnlineSameOffer({
  kind,
  playerColor,
  offer,
  declined,
  canOffer,
  onOffer,
  onRespond,
}: OnlineSameOfferProps) {
  if (offer && offer.kind !== kind) return null;

  if (offer && offer.from === playerColor) {
    return (
      <SameForOthersBanner buttons={[{ label: 'Withdraw', onClick: () => onRespond(false) }]}>
        You offered your opponent the same {kind}. Waiting for their answer…
      </SameForOthersBanner>
    );
  }

  if (offer) {
    return (
      <SameForOthersBanner
        buttons={[
          { label: `Use the same ${kind}`, primary: true, onClick: () => onRespond(true) },
          { label: 'No thanks', onClick: () => onRespond(false) },
        ]}
      >
        {offer.kind === 'army' ? (
          <>
            Your opponent suggests you both play this random army: <strong>{describeArmy(offer.draft)}</strong>
          </>
        ) : (
          <>Your opponent suggests you both use their random placement, mirrored to your side. The game starts at once.</>
        )}
      </SameForOthersBanner>
    );
  }

  if (!canOffer) return null;
  return (
    <SameForOthersBanner
      buttons={[
        {
          label: `👥 Offer opponent the same ${kind}`,
          onClick: onOffer,
          title:
            kind === 'army'
              ? 'Shows this army to your opponent. If they accept, you both play it.'
              : 'If they accept, your placement is finished at random, theirs mirrors it, and the game starts.',
        },
      ]}
    >
      {declined && 'Your opponent said no thanks.'}
    </SameForOthersBanner>
  );
}
