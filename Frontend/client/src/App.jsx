import { useState } from 'react';
import ChatPage from './pages/ChatPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import useAuth from './hooks/useAuth';

export default function App() {
  const { token, user, socket, login, register, logout } = useAuth();
  const [mode, setMode] = useState('login'); // login | register

  if (!token || !user) {
    return mode === 'login' ? (
      <LoginPage onLogin={login} onGoRegister={() => setMode('register')} />
    ) : (
      <RegisterPage
        onRegister={register}
        onGoLogin={() => setMode('login')}
      />
    );
  }

  return <ChatPage user={user} token={token} socket={socket} logout={logout} />;
}
