import React from 'react';
import { useNavigate } from 'react-router-dom';

export function Login() {
  const navigate = useNavigate();
  const [userName, setUserName] = React.useState(localStorage.getItem('userName') || '');
  const [password, setPassword] = React.useState('');
  const [errorMsg, setErrorMsg] = React.useState('');

  async function authenticate(endpoint) {
    setErrorMsg('');
    if (!userName || !password) {
      setErrorMsg('Please enter both an email and a password.');
      return;
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userName, password }),
      });

      if (response.ok) {
        localStorage.setItem('userName', userName);
        navigate('/generator');
      } else {
        const body = await response.json().catch(() => ({}));
        setErrorMsg(body.msg || 'Authentication failed. Check your email and password.');
      }
    } catch (err) {
      setErrorMsg('Unable to reach the server. Make sure the backend is running.');
    }
  }

  function handleLogin(e) {
    e.preventDefault();
    authenticate('/api/auth/login');
  }

  function handleCreateAccount() {
    authenticate('/api/auth/create');
  }

  return (
    <main className="container-fluid bg-secondary d-flex justify-content-center align-items-center">
      <div className="card shadow-lg p-4 login-card text-center">
        <div className="card-body">
          <h2 className="card-title mb-4">Login</h2>

          {errorMsg && (
            <div className="alert alert-danger py-2 small" role="alert">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="mb-3">
              <label htmlFor="user-email" className="form-label text-muted small fw-semibold">
                Email address
              </label>
              <div className="input-group custom-input-group">
                <span className="input-group-text">@</span>
                <input
                  id="user-email"
                  className="form-control"
                  type="email"
                  placeholder="user@email.com"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="user-password" className="form-label text-muted small fw-semibold">
                Password
              </label>
              <div className="input-group custom-input-group">
                <span className="input-group-text">🔒</span>
                <input
                  id="user-password"
                  className="form-control"
                  type="password"
                  placeholder="......."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold btn-login">
              Login
            </button>

            <div className="text-center mt-3 create-account-link">
              <span className="text-muted small">Don't have an account? </span>
              <button
                type="button"
                className="btn btn-link p-0 text-decoration-none small fw-semibold"
                onClick={handleCreateAccount}
              >
                Create one
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}