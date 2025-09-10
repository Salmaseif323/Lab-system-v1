import React from 'react';
import { useNavigate } from 'react-router-dom';
import './LandingPage.css';

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="landing-container">
      <header className="header">
        <h1 className="header-title">Zafiri Laboratory Management System</h1>
      </header>

      <main className="hero-section">
        <div className="hero-content">
          <div className="animated-text-container">
            <h2 className="animated-text">Welcome to Zafiri Laboratory</h2>
            <p className="hero-subtitle">
              Your Trusted Partner in Laboratory Excellence.
            </p>
          </div>
          <button
            className="signup-button"
            onClick={() => navigate('/signup')}
          >
            Sign Up Now
          </button>
        </div>
      </main>

      <footer className="footer">
        <p>&copy; 2025 Zafiri Lab. All Rights Reserved.</p>
      </footer>
    </div>
  );
};

export default LandingPage;