import React from 'react';
import { useNavigate } from 'react-router-dom';

export function Login() {
  const navigate = useNavigate();
  const [userName, setUserName] = React.useState(localStorage.getItem('userName') || '');
  const [password, setPassword] = React.useState('');

  function handleLogin(e){
    e.preventDefault();
    if (!userName) return;
    localStorage.setItem('userName', userName);
    navigate('/generator');
  }
  return (
    <main className="container-fluid bg-secondary d-flex justify-content-center align-items-center">
      <div className="card shadow-lg p-4 login-card text-center">
        <div className="card=body">
          <h2 className="card-title mb-4">Login</h2>
          <form method="get" action="generator.html">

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
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="user-password" className="form-label text-muted small fw-semibold">
                Password
              </label>
              <div classNam="input-group custom-input-group">
                <span className="input-group-text">🔒</span>
                <input
                  id="user-password"
                  className="form-control"
                  type="password"
                  placeholder="......."
                  required
                />
              </div>
            </div>
            
            <button type="submit" className="btn btn-primary w-100 py-2 fw-semibold btn-login">Login</button>
            
            <div className="text-center mt-3 create-account-link">
              <span className="text-muted small">Don't have an account? </span>
              <button type="button" className="btn btn-link p-0 text-decoration-none small fw-semibold">Create one</button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}