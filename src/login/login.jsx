import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export function Login({ userName, authState, onAuthChange, isRegister = false }) {
  const [usernameInput, setUsernameInput] = useState(userName || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayError, setDisplayError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setDisplayError('');

    const endpoint = isRegister ? '/api/auth/create' : '/api/auth/login';
    const payload = isRegister
      ? { username: usernameInput, email, password }
      : { username: usernameInput, password };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const data = await response.json();
      localStorage.setItem('userName', data.username);
      onAuthChange(data.username, true);
      navigate('/generator');
    } else {
      const body = await response.json().catch(() => ({}));
      setDisplayError(
        body.msg || (isRegister ? 'Could not create account.' : 'Invalid username or password.')
      );
    }
  }

  function handleLogout() {
    fetch('/api/auth/logout', { method: 'DELETE' }).finally(() => {
      localStorage.removeItem('userName');
      onAuthChange('', false);
    });
  }

  return (
    <main className="container-fluid bg-secondary text-center py-4">
      <div className="login-card mx-auto p-4 text-start">
        {authState ? (
          <div className="text-center">
            <h2 className="mb-3">Welcome, {userName}!</h2>
            <p className="mb-4" style={{ color: '#b8b3cc' }}>
              You are signed in and ready to generate and review date ideas.
            </p>
            <div className="d-grid gap-2">
              <button
                type="button"
                className="btn btn-login"
                onClick={() => navigate('/generator')}
              >
                Go to Generator
              </button>
              <button
                type="button"
                className="btn btn-outline-light"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="text-center mb-4">
              {isRegister ? 'Create Account' : 'Login'}
            </h2>

            {displayError && (
              <div className="alert alert-warning py-2 small">{displayError}</div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label htmlFor="username-input" className="form-label">
                  Username
                </label>
                <div className="input-group custom-input-group">
                  <span className="input-group-text">@</span>
                  <input
                    id="username-input"
                    type="text"
                    className="form-control"
                    placeholder="username"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    required
                  />
                </div>
              </div>

              {isRegister && (
                <div className="mb-3">
                  <label htmlFor="email-input" className="form-label">
                    Email Address
                  </label>
                  <div className="input-group custom-input-group">
                    <span className="input-group-text">✉</span>
                    <input
                      id="email-input"
                      type="email"
                      className="form-control"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="mb-4">
                <label htmlFor="password-input" className="form-label">
                  Password
                </label>
                <div className="input-group custom-input-group">
                  <span className="input-group-text">🔒</span>
                  <input
                    id="password-input"
                    type="password"
                    className="form-control"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-login w-100 mb-3">
                {isRegister ? 'Create Account' : 'Login'}
              </button>
            </form>

            <div className="create-account-link text-center small">
              {isRegister ? (
                <>
                  <span>Already have an account? </span>
                  <Link to="/" className="btn-link">
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  <span>Don&apos;t have an account? </span>
                  <Link to="/register" className="btn-link">
                    Create one
                  </Link>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}