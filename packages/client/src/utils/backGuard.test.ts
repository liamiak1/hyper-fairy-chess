import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { installBackGuard } from './backGuard';

function nextPopState(): Promise<void> {
  return new Promise((resolve) =>
    window.addEventListener('popstate', () => resolve(), { once: true })
  );
}

describe('installBackGuard', () => {
  let remove: () => void = () => {};
  beforeEach(() => window.history.pushState(null, ''));
  afterEach(() => remove());

  it('catches every Back press while active and stays on the page', async () => {
    const onBack = vi.fn();
    remove = installBackGuard({ active: true, warnOnUnload: true, onBack });

    for (let press = 1; press <= 2; press++) {
      const popped = nextPopState();
      window.history.back();
      await popped;
      expect(onBack).toHaveBeenCalledTimes(press);
      await nextPopState(); // the guard stepping forward again
      expect(window.history.state).toEqual({ hfcBackGuard: true });
    }
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('does not stack history entries when reinstalled', () => {
    remove = installBackGuard({ active: true, warnOnUnload: false, onBack: vi.fn() });
    const length = window.history.length;
    remove();
    remove = installBackGuard({ active: true, warnOnUnload: false, onBack: vi.fn() });
    expect(window.history.length).toBe(length);
  });

  it('warns on unload only when asked', () => {
    const fire = () => {
      const e = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(e);
      return e.defaultPrevented;
    };
    remove = installBackGuard({ active: true, warnOnUnload: true, onBack: vi.fn() });
    expect(fire()).toBe(true);
    remove();
    remove = installBackGuard({ active: false, warnOnUnload: false, onBack: vi.fn() });
    expect(fire()).toBe(false);
  });
});
