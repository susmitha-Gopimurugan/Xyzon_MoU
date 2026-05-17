import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import './Navbar.css';

const Navbar = () => {
  const [partnerOpen, setPartnerOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setPartnerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setPartnerOpen(false);
  }, [location]);

  return (
    <nav className="navbar">
      <div className="navbar-container">
        {/* Logo */}
        <Link to="/" className="navbar-logo">
          <div className="logo-box">
            <span className="logo-xi">XI</span>
            <div className="logo-text-wrap">
              <span className="logo-name">XYZON</span>
              <span className="logo-sub">Innovations</span>
            </div>
          </div>
          <span className="logo-tagline">Exclusive Youth Zone</span>
        </Link>

        {/* Desktop Nav */}
        <div className={`navbar-links ${mobileOpen ? 'mobile-open' : ''}`}>
          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
            Home
          </Link>

          <div className="nav-dropdown-wrap">
            <button className="nav-link nav-link-btn">
              Company <span className="chevron">›</span>
            </button>
          </div>

          <div className="nav-dropdown-wrap">
            <button className="nav-link nav-link-btn">
              Learn <span className="chevron">›</span>
            </button>
          </div>

          <div className="nav-dropdown-wrap">
            <button className="nav-link nav-link-btn">
              Explore <span className="nav-badge">NEW</span> <span className="chevron">›</span>
            </button>
          </div>

          {/* Partner With Us */}
          <div className="nav-dropdown-wrap partner-wrap" ref={dropdownRef}>
            <button
              className={`nav-link nav-link-btn partner-btn ${partnerOpen ? 'active' : ''} ${location.pathname.startsWith('/partner') ? 'active' : ''}`}
              onClick={() => setPartnerOpen(!partnerOpen)}
            >
              Partner With Us
              <svg className={`chevron-icon ${partnerOpen ? 'rotated' : ''}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {partnerOpen && (
              <div className="partner-dropdown">
                <div className="dropdown-header">
                  <span>Choose Partnership Type</span>
                </div>

                <Link
                  to="/partner/academic"
                  className="dropdown-item"
                  onClick={() => setPartnerOpen(false)}
                >
                  <div className="dropdown-icon academic-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                      <path d="M6 12v5c3 3 9 3 12 0v-5" />
                    </svg>
                  </div>
                  <div className="dropdown-content">
                    <span className="dropdown-title">Academic</span>
                    <span className="dropdown-desc">For colleges & universities</span>
                  </div>
                  <svg className="dropdown-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </Link>

                <Link
                  to="/partner/company"
                  className="dropdown-item"
                  onClick={() => setPartnerOpen(false)}
                >
                  <div className="dropdown-icon company-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="2" y="7" width="20" height="14" rx="2" />
                      <path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
                    </svg>
                  </div>
                  <div className="dropdown-content">
                    <span className="dropdown-title">Company</span>
                    <span className="dropdown-desc">For businesses & corporates</span>
                  </div>
                  <svg className="dropdown-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="navbar-actions">
          <button className="btn-signin">Sign In</button>
          <button className="btn-getstarted">Get Started</button>
          <button className="hamburger" onClick={() => setMobileOpen(!mobileOpen)}>
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
