import { describe, it, expect, afterEach } from 'vitest';
import { installContextMenuBlocker } from './contextMenu';

function rightClick(tag: string): boolean {
  const el = document.body.appendChild(document.createElement(tag));
  const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  el.remove();
  return e.defaultPrevented;
}

describe('installContextMenuBlocker', () => {
  let remove: () => void = () => {};
  afterEach(() => remove());

  it('blocks the menu everywhere except text fields', () => {
    remove = installContextMenuBlocker();
    expect(rightClick('div')).toBe(true);
    expect(rightClick('button')).toBe(true);
    expect(rightClick('input')).toBe(false);
    expect(rightClick('textarea')).toBe(false);
  });

  it('stops blocking once removed', () => {
    installContextMenuBlocker()();
    expect(rightClick('div')).toBe(false);
  });
});
