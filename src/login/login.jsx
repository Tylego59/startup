import React from 'react';

export function Login() {
  return (
    <main className="container-fluid bg-secondary d-flex justify-content-center align-items-center">
      <div className="card shadow-lg p-4 login-card text-center">
        <div className="card=body">
          <h2 className="card-title mb-4">Login</h2>
          <form method="get" action="generator.html">

            <div className="mb-3">
              <label htmlFor="user-email" className="formlabel text-muted small fw-semibold">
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
            
            <div className="d-grid gap-2">
              <button type="submit" className="btn btn-primary">Login</button>
              <button type="button" className="btn btn-outline-light">Create</button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}