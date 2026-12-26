import { useState, useCallback, useEffect } from 'react';
import type { PlayerColor } from '@hyper-fairy-chess/shared';
import { Game } from './components/Game';
import { MainMenu } from './components/MainMenu';
import { OnlineGame } from './components/OnlineGame';
import { ProfilePage } from './components/ProfilePage';
import { ResetPasswordForm } from './components/ResetPasswordForm';
import { SocketProvider } from './context/SocketContext';
import { AuthProvider } from './context/AuthContext';
import { LeaveGameDialog } from './components/LeaveGameDialog';
import { installBackGuard } from './utils/backGuard';
import { installContextMenuBlocker } from './utils/contextMenu';
import './App.css';

type GameMode = 'menu' | 'local' | 'ai' | 'online' | 'profile' | '4player' | '3player';

function getResetToken(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get('reset_token');
}

function clearResetToken() {
  const url = new URL(window.location.href);
  url.searchParams.delete('reset_token');
  window.history.replaceState({}, '', url.toString());
}

function AppContent() {
  const [mode, setMode] = useState<GameMode>('menu');
  const [confirmLeave, setConfirmLeave] = useState(false);

  useEffect(() => installContextMenuBlocker(), []);

  // The app has no routes, so the browser's back button would drop the player
  // out of the site mid-game. Catch it: warn in a game, else go to the menu.
  useEffect(
    () =>
      installBackGuard({
        active: mode !== 'menu',
        warnOnUnload: mode !== 'menu' && mode !== 'profile',
        onBack: () => (mode === 'profile' ? setMode('menu') : setConfirmLeave(true)),
      }),
    [mode]
  );

  const goToMenu = () => {
    setConfirmLeave(false);
    setMode('menu');
  };

  return (
    <>
      <AppScreen mode={mode} setMode={setMode} />
      {confirmLeave && mode !== 'menu' && (
        <LeaveGameDialog onStay={() => setConfirmLeave(false)} onLeave={goToMenu} />
      )}
    </>
  );
}

function AppScreen({ mode, setMode }: { mode: GameMode; setMode: (mode: GameMode) => void }) {
  const [aiColor, setAiColor] = useState<PlayerColor>('black');
  const [resetToken, setResetToken] = useState<string | null>(() => getResetToken());

  const handleAIPlay = useCallback(() => {
    setAiColor(Math.random() < 0.5 ? 'black' : 'white');
    setMode('ai');
  }, [setMode]);

  const handle4PlayerPlay = useCallback(() => {
    setMode('4player');
  }, [setMode]);

  const handle3PlayerPlay = useCallback(() => {
    setMode('3player');
  }, [setMode]);

  if (resetToken) {
    return (
      <div className="app">
        <ResetPasswordForm
          token={resetToken}
          onDone={() => {
            clearResetToken();
            setResetToken(null);
          }}
        />
      </div>
    );
  }

  if (mode === 'menu') {
    return (
      <div className="app">
        <MainMenu
          onLocalPlay={() => setMode('local')}
          onAIPlay={handleAIPlay}
          on4PlayerPlay={handle4PlayerPlay}
          on3PlayerPlay={handle3PlayerPlay}
          onOnlinePlay={() => setMode('online')}
          onProfile={() => setMode('profile')}
        />
      </div>
    );
  }

  if (mode === 'local') {
    return (
      <div className="app">
        <Game />
      </div>
    );
  }

  if (mode === '4player') {
    return (
      <div className="app">
        <Game playerColors={['white', 'blue', 'black', 'red']} />
      </div>
    );
  }

  if (mode === '3player') {
    // Three seats on the folded 3-player board — the same draft, placement and
    // play flow as every other mode, since there is only one engine now.
    return (
      <div className="app">
        <Game playerColors={['white', 'black', 'red']} />
      </div>
    );
  }

  if (mode === 'ai') {
    return (
      <div className="app">
        <Game aiColor={aiColor} />
      </div>
    );
  }

  if (mode === 'profile') {
    return (
      <div className="app">
        <ProfilePage onBack={() => setMode('menu')} />
      </div>
    );
  }

  // Online mode - wrap in SocketProvider
  return (
    <div className="app">
      <SocketProvider>
        <OnlineGame onBack={() => setMode('menu')} />
      </SocketProvider>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
