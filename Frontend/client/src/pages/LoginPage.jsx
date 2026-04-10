import { useState } from 'react';

export default function LoginPage({ onLogin, onGoRegister }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin(username, password);
    } catch (err) {
      setError(err?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <h1 className="auth-title">Login</h1>
        <p className="auth-subtitle">ادخل لحسابك</p>

        <form onSubmit={submit} className="auth-form">
          <div className="field-wrap">
            <label className="field-label">Username</label>
            <input
              className="field-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username"
              required
            />
          </div>
          <div className="field-wrap">
            <label className="field-label">Password</label>
            <input
              type="password"
              className="field-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              required
            />
          </div>

          {error ? <div className="auth-error">{error}</div> : null}

          <button
            disabled={loading}
            className="primary-button"
          >
            {loading ? 'Loading...' : 'Login'}
          </button>
        </form>

        <div className="auth-switch">
          ليس لديك حساب؟{' '}
          <button className="text-link" onClick={onGoRegister} type="button">
            Create account
          </button>
        </div>
      </div>
    </div>
  );
}

