import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';

const Auth = ({ setAuth }) => {
  const [error, setError] = useState('');

  const handleSuccess = (credentialResponse) => {
    // The credential is the Google JWT
    const token = credentialResponse.credential;
    localStorage.setItem('token', token);
    // Since we don't extract the username without decoding the JWT on the frontend,
    // we can just rely on the token for now.
    setAuth(true);
  };

  const handleError = () => {
    setError('Google Sign-In failed. Please try again.');
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2 className="auth-title">Welcome to PersonaAI</h2>
        <p className="auth-subtitle">
          Sign in with Google to start chatting
        </p>
        
        {error && <div className="auth-error">{error}</div>}
        
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '30px' }}>
          <GoogleLogin
            onSuccess={handleSuccess}
            onError={handleError}
            useOneTap
            theme="filled_black"
            shape="pill"
          />
        </div>
      </div>
    </div>
  );
};

export default Auth;
