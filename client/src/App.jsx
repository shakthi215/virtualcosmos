import { useState, useEffect, useRef } from 'react';
import { useCosmosStore } from './store';
import { useSocket } from './hooks/useSocket';
import LoginScreen from './components/LoginScreen';
import CosmosCanvas from './components/CosmosCanvas';
import HUD from './components/HUD';
import ChatPanel from './components/ChatPanel';
import ToastContainer from './components/ToastContainer';

const THEME_KEY = 'nebula-theme';

function CosmosApp({ username, theme, onToggleTheme }) {
  const { sendPosition, sendMessage, sendTyping, joinCosmos } = useSocket();
  const { self, isConnected } = useCosmosStore();
  const hasJoinedRef = useRef(false);

  useEffect(() => {
    if (!username || hasJoinedRef.current) {
      return;
    }

    hasJoinedRef.current = true;
    joinCosmos(username);
  }, [username, joinCosmos]);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        position: 'relative',
        overflow: 'hidden',
        background: 'var(--cosmos-bg)',
      }}
    >
      <CosmosCanvas sendPosition={sendPosition} selfData={self} theme={theme} />
      <HUD isConnected={isConnected} theme={theme} onToggleTheme={onToggleTheme} />
      <ChatPanel onSendMessage={sendMessage} onTyping={sendTyping} />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  const [phase, setPhase] = useState('login');
  const [username, setUsername] = useState('');
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') {
      return 'light';
    }

    return window.localStorage.getItem(THEME_KEY) || 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === 'light' ? 'dark' : 'light'));
  };

  const handleJoin = (name) => {
    setUsername(name);
    setPhase('cosmos');
  };

  if (phase === 'login') {
    return <LoginScreen onJoin={handleJoin} theme={theme} onToggleTheme={handleToggleTheme} />;
  }

  return <CosmosApp username={username} theme={theme} onToggleTheme={handleToggleTheme} />;
}
