/**
 * Stop the browser's right-click menu from appearing, since right-click is a
 * game control. Text fields keep theirs so paste and spell-check still work.
 * Returns a function that removes the listener.
 */
export function installContextMenuBlocker(): () => void {
  const block = (e: MouseEvent) => {
    if (e.target instanceof Element && e.target.closest('input, textarea')) return;
    e.preventDefault();
  };
  document.addEventListener('contextmenu', block);
  return () => document.removeEventListener('contextmenu', block);
}
