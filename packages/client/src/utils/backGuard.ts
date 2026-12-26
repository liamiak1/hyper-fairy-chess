/**
 * Browser back-button guard.
 *
 * While active, a spare history entry sits on top of the page's own, so
 * pressing Back lands on the page's entry instead of leaving the site. We then
 * step forward onto the spare entry again and let the app decide what to do.
 */

const GUARD_KEY = 'hfcBackGuard';

function onGuardEntry(): boolean {
  return Boolean(window.history.state?.[GUARD_KEY]);
}

export interface BackGuardOptions {
  /** Intercept Back. When false, Back leaves the site as usual. */
  active: boolean;
  /** Also show the browser's own warning on reload, tab close, etc. */
  warnOnUnload: boolean;
  onBack: () => void;
}

/** Install the guard; returns a function that removes its listeners. */
export function installBackGuard({ active, warnOnUnload, onBack }: BackGuardOptions): () => void {
  if (active && !onGuardEntry()) {
    window.history.pushState({ [GUARD_KEY]: true }, '');
  }

  const handlePopState = () => {
    if (onGuardEntry()) return; // our own step forward
    if (active) {
      window.history.forward();
      onBack();
    } else {
      // Back from the menu with a leftover guard entry: really leave.
      window.history.back();
    }
  };

  const handleBeforeUnload = (e: BeforeUnloadEvent) => {
    e.preventDefault();
    e.returnValue = ''; // older browsers
  };

  window.addEventListener('popstate', handlePopState);
  if (warnOnUnload) window.addEventListener('beforeunload', handleBeforeUnload);
  return () => {
    window.removeEventListener('popstate', handlePopState);
    window.removeEventListener('beforeunload', handleBeforeUnload);
  };
}
