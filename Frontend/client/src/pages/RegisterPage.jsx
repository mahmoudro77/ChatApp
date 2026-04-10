import { useState } from 'react';

export default function RegisterPage({ onRegister, onGoLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onRegister(username, password, profileImage);
    } catch (err) {
      setError(err?.message || 'Register failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <h1 className="auth-title">Create account</h1>
        <p className="auth-subtitle">سجّل حسابك</p>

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
          <div className="field-wrap">
            <label className="field-label">Profile image URL (optional)</label>
            <input
              className="field-input"
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
              placeholder="https://..."
            />
          </div>

          {error ? <div className="auth-error">{error}</div> : null}

          <button
            disabled={loading}
            className="primary-button"
          >
            {loading ? 'Loading...' : 'Register'}
          </button>
        </form>

        <div className="auth-switch">
          لديك حساب؟{' '}
          <button className="text-link" onClick={onGoLogin} type="button">
            Login
          </button>
        </div>
      </div>
    </div>
  );
}

