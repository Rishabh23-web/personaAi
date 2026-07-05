import React from 'react';

const PersonaSwitcher = ({ activePersona, setActivePersona }) => {
  return (
    <div className="switcher-container">
      <button 
        className={`persona-btn hitesh ${activePersona === 'hitesh' ? 'active' : ''}`}
        onClick={() => setActivePersona('hitesh')}
      >
        Hitesh Choudhary
      </button>
      <button 
        className={`persona-btn piyush ${activePersona === 'piyush' ? 'active' : ''}`}
        onClick={() => setActivePersona('piyush')}
      >
        Piyush Garg
      </button>
    </div>
  );
};

export default PersonaSwitcher;
