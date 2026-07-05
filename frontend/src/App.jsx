import { useState, useEffect } from 'react';
import Chat from './components/Chat';
import PersonaSwitcher from './components/PersonaSwitcher';
import Auth from './components/Auth';

function App() {
  const [activePersona, setActivePersona] = useState('hitesh');
  const [isAuth, setIsAuth] = useState(!!localStorage.getItem('token'));

  useEffect(() => {
    document.body.className = `theme-${activePersona}`;
  }, [activePersona]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    setIsAuth(false);
  };

  return (
    <div className="app-container">
      <header>
        <div className="logo">PersonaAI</div>
        {isAuth && (
          <div className="header-controls">
            <PersonaSwitcher 
              activePersona={activePersona} 
              setActivePersona={setActivePersona} 
            />
            <button className="logout-btn" onClick={handleLogout}>Logout</button>
          </div>
        )}
      </header>
      
      {isAuth ? (
        <Chat activePersona={activePersona} />
      ) : (
        <Auth setAuth={setIsAuth} />
      )}
    </div>
  );
}

export default App;
