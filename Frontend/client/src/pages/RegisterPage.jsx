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
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md bg-white shadow rounded p-6">
        <h1 className="text-2xl font-semibold mb-1">Create account</h1>
        <p className="text-sm text-gray-500 mb-4">سجّل حسابك</p>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="text-sm text-gray-700">Username</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username"
              required
            />
          </div>
          <div>
            <label className="text-sm text-gray-700">Password</label>
            <input
              type="password"
              className="w-full border rounded px-3 py-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              required
            />
          </div>
          <div>
            <label className="text-sm text-gray-700">Profile image URL (optional)</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
              placeholder="https://..."
            />
          </div>

          {error ? <div className="text-sm text-red-600">{error}</div> : null}

          <button
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white py-2 rounded"
          >
            {loading ? 'Loading...' : 'Register'}
          </button>
        </form>

        <div className="mt-4 text-sm text-gray-600">
          لديك حساب؟{' '}
          <button className="text-purple-600 hover:underline" onClick={onGoLogin} type="button">
            Login
          </button>
        </div>
      </div>
    </div>
  );
}

