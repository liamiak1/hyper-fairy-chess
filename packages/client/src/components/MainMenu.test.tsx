import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MainMenu } from './MainMenu';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: false, user: null, authAvailable: false }),
}));

function menuButtons() {
  const noop = () => {};
  const root = document.createElement('div');
  root.innerHTML = renderToStaticMarkup(
    <MainMenu
      onLocalPlay={noop}
      onAIPlay={noop}
      on4PlayerPlay={noop}
      on3PlayerPlay={noop}
      onOnlinePlay={noop}
      onProfile={noop}
    />
  );
  return [...root.querySelectorAll('.menu-btn')].map((button) => ({
    title: button.querySelector('.btn-title')?.textContent,
    icon: button.querySelector('.btn-icon')?.textContent,
  }));
}

describe('MainMenu', () => {
  it('lists local, 3-player, 4-player, AI, then online', () => {
    expect(menuButtons().map((b) => b.title)).toEqual([
      'Local Game',
      '3-Player (Local)',
      '4-Player (Local)',
      'vs AI',
      'Online Multiplayer',
    ]);
  });

  it('gives 3-player a knight icon', () => {
    expect(menuButtons()[1].icon).toBe('♞');
  });
});
