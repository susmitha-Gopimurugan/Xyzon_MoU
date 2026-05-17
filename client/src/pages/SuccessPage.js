import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './SuccessPage.css';

const SuccessPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const type = location.state?.type || 'academic';
  const name = location.state?.name || '';

  return (
    <div className="success-page">
      <div className="success-card">
        <div className="success-icon">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h1>Submission Successful!</h1>
        <p className="success-sub">
          Your {type === 'academic' ? 'Academic MOU' : 'Company Agreement'} has been generated and downloaded successfully.
        </p>
        {name && <div className="success-name">{name}</div>}
        <div className="success-steps">
          <div className="success-step">
            <span className="step-num">1</span>
            <span>Check your <strong>Downloads</strong> folder for the PDF</span>
          </div>
          <div className="success-step">
            <span className="step-num">2</span>
            <span>Print and get <strong>physical signatures</strong> from both parties</span>
          </div>
          <div className="success-step">
            <span className="step-num">3</span>
            <span>Affix <strong>company seal / stamp</strong> on the signature page</span>
          </div>
          <div className="success-step">
            <span className="step-num">4</span>
            <span>Send a signed copy to <strong>xyzoninnovations@gmail.com</strong></span>
          </div>
        </div>
        <div className="success-actions">
          <button className="btn-back" onClick={() => navigate(type === 'academic' ? '/partner/academic' : '/partner/company')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M19 12H5M12 5l-7 7 7 7"/>
            </svg>
            Go back to Partnership Page
          </button>
          <button className="btn-home" onClick={() => navigate('/')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
            Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuccessPage;
