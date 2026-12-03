import React, {useState} from 'react';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './app.css';

import { Login } from './login/login';
import { Friends } from './friends/friends';
import { Generator } from './generator/generator';
import { Ideas } from './ideas/ideas';

export default function App() {
  const [userName, setUserName] = useState(localStorage.getItem('userName') || '');
  const [authState, setAuthState] = useState(Boolean(localStorage.getItem('userName')));

  function handleAuthChange(newUserName, isAuthenticated){
    setUserName(newUserName);
    setAuthState(isAuthenticated);
  }
  
  return (
    <BrowserRouter> 
      <div className="body">
        <header className="app-header">
          <div className="header-container">
            <div className="brand">
              <span className="brand-icon">❤️</span>
              <span className="brand-text">Date Generator</span>
            </div>
            <nav>
              <ul className="nav-links">
                <li>
                  <NavLink to="/" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                    Login
                  </NavLink>
                </li>
          
                <li>
                  <NavLink to="/generator" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                    Generator
                  </NavLink>
                </li>

                <li>
                  <NavLink to="/friends" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                    Friends
                  </NavLink>
                </li>
                
                <li>
                  <NavLink to="/ideas" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
                    Saved Ideas
                  </NavLink>
                </li>
              </ul>
            </nav>
          </div>
        </header>

        <Routes>
          <Route
            path="/"
            element={
              <Login
                userName={userName}
                authState={authState}
                onAuthChange={handleAuthChange}
              />
            }
          />
          <Route
            path="/register"
            element={
              <Login
                userName={userName}
                authState={authState}
                onAuthChange={handleAuthChange}
                isRegister={true}
              />
            }
          />
          <Route path="/friends" element={<Friends />} />
          <Route path="/generator" element={<Generator />} />
          <Route path="/ideas" element={<Ideas />} />
          <Route path="*" element={<NotFound />} />
        </Routes>

        <footer className="bg-dark text-white-50">
          <div className="container-fluid">
            <span className="text-reset">Tyler Koch</span>
            <a className="text-reset" href="https://github.com/tylego59/startup">Github Source</a>
          </div>
        </footer>
      </div>
    </BrowserRouter> 
  );
}

function NotFound() {
  return <main className="container-fluid bg-secondary text-center">404: Return to sender. Address unknown.</main>;
}