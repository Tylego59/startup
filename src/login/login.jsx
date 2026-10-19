import React from 'react';

export function Login() {
  return (
    <main className="container-fluid bg-secondary d-flex justify-content-center align-items-center">
      <div className="card shadow-lg p-4 login-card text-center">
        <div className="card=body">
          <h2 className="card-title mb-4">Login</h2>
          <form method="get" action="generator.html">
            <div className="input-group mb-3">
              <span className="input-group-text">@</span>
              <input className="form-control" type="text" placeholder="user@email.com" />
            </div>
            <div className="input-group mb-3">
              <span className="input-group-text">🔒</span>
              <input className="form-control" type="password" placeholder="password" />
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