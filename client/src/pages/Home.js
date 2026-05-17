import React from 'react';
import { Link } from 'react-router-dom';
import './Home.css';

import {
  Rocket,
  GraduationCap,
  Building2,
  Briefcase,
  ClipboardList,
  PenTool,
  MousePointer,
  Signature,
  ArrowRight,
  University,
  Download,
} from "lucide-react";

const testimonials = [
  { name: 'Dr. Priya Ramesh', role: 'HOD, CSE — Sri Venkateswara College, Chennai', text: 'The MOU with Xyzon transformed our placement season. 87% of our final-year students secured internships within 2 months of signing.' },
  { name: 'Arun Krishnamurthy', role: 'CTO — Nexa Technologies Pvt. Ltd.', text: 'Partnering with Xyzon gave us access to a ready-to-deploy talent pipeline. The agreement process was seamless and professionally handled.' },
  { name: 'Dr. Meena Sundar', role: 'Principal — PSG Institute of Technology', text: 'Our faculty benefited immensely from Xyzon\'s development programs. The MOU framework is well-structured and industry-aligned.' },
];

const stats = [
  {
    num: '500+',
    label: 'Institutions Partnered',
    icon: <University />
  },
  {
    num: '50K+',
    label: 'Students Trained',
    icon: <GraduationCap />
  },
  {
    num: '200+',
    label: 'Corporate Partners',
    icon: <Building2 />
  },
  {
    num: '95%',
    label: 'Placement Success Rate',
    icon: <Briefcase />
  },
];

const Home = () => {
  return (
    <div className="home">

      {/* ── HERO ── */}
      
      <section className="hero">
        <center>
        <div className="hero-content">
<div className="hero-badge">
  <Rocket className="badge-icon" />
  <span>Viksit Bharat 2047 Initiative</span>
</div>
          <h1 className="hero-title">
            Building India's Next<br />
            <span className="hero-orange">Generation Workforce</span>
          </h1>
          <p className="hero-desc">
            Partner with us to bridge the gap between academia and industry.
            Skill your students, empower your faculty, and unlock global opportunities — right from Tier 2 &amp; 3 cities.
          </p>
          <div className="hero-actions">
            <Link to="/partner/academic" className="btn-primary">Partner as Institution</Link>
            <Link to="/partner/company" className="btn-outline">Partner as Company →</Link>
          </div>
          <div className="hero-trust">
            <span>Trusted by</span>
            <span className="trust-pill">Anna University</span>
            <span className="trust-pill">SRM Institute</span>
            <span className="trust-pill">VIT</span>
            <span className="trust-more">+497 more</span>
          </div>
        </div>
        </center>
      </section>

      {/* ── STATS ── */}
      <section className="stats-section">
        <div className="stats-inner">
          {stats.map((s, i) => (
            <div key={i} className="stat-card">
              <div className="stat-icon">{s.icon}</div>
              <div className="stat-num">{s.num}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── PARTNERSHIP TYPES ── */}
      <section className="partner-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">MOU Programs</span>
            <h2>Two Partnership Tracks, One Common Goal</h2>
            <p>Whether you're an academic institution or a corporate entity, Xyzon has a structured MOU program designed for your needs.</p>
          </div>

          <div className="partner-cards">
            <Link to="/partner/academic" className="partner-card academic">
              <div className="partner-card-top">
<div className="partner-card-icon">
  <GraduationCap />
</div>
                <span className="partner-tag academic-tag">For Institutions</span>
              </div>
              <h3>Academic MOU</h3>
              <p>Designed for colleges, universities, and polytechnics seeking industry collaboration, student development, and placement pipelines.</p>
              <ul className="partner-perks">
                <li>✓ Internship & Placement Assistance</li>
                <li>✓ Skill Development & Certification</li>
                <li>✓ Faculty Upskilling Programs</li>
                <li>✓ Guest Lectures & Industry Visits</li>
                <li>✓ Joint Research Initiatives</li>
              </ul>
              <div className="partner-cta">
                Start Academic MOU
<ArrowRight size={18} />              </div>
            </Link>

            <Link to="/partner/company" className="partner-card company">
              <div className="partner-card-top">
<div className="partner-card-icon">
  <Building2 />
</div>
                <span className="partner-tag company-tag">For Corporates</span>
              </div>
              <h3>Company Agreement</h3>
              <p>Tailored for businesses and corporates seeking technology services, event management, ticketing, co-branding, and talent pipelines.</p>
              <ul className="partner-perks">
                <li>✓ Software & Product Engineering</li>
                <li>✓ Event Management & Ticketing</li>
                <li>✓ Co-Branding & Marketing</li>
                <li>✓ Platform & Analytics Services</li>
                <li>✓ Trained Talent Pipeline Access</li>
              </ul>
              <div className="partner-cta">
                Start Company Agreement
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="how-section">
        <div className="section-container">
          <div className="section-header light">
            <span className="section-tag-light">Simple Process</span>
            <h2>Generate Your MOU in 4 Steps</h2>
            <p>Our streamlined digital process takes under 5 minutes. No paperwork. No back-and-forth.</p>
          </div>
          <div className="how-steps">
            {[
              { num: '01', icon: <MousePointer />, title: 'Choose Partnership Type', desc: 'Click "Partner With Us" in the navbar and select Academic or Company.' },
              { num: '02', icon: <ClipboardList />, title: 'Review MOU Benefits', desc: 'Go through the partnership advantages and check the agreement box to proceed.' },
              { num: '03', icon: <PenTool />, title: 'Fill the Professional Form', desc: 'Complete our secure 4-step form with your institution or company details and digital signature.' },
              { num: '04', icon: <Download />, title: 'Download Your MOU PDF', desc: 'Instantly download a legally structured, Xyzon-branded MOU ready for signing.' },
            ].map((s, i) => (
              <div key={i} className="how-step">
                <div className="how-step-num">{s.num}</div>
                <div className="how-step-icon">{s.icon}</div>
                <h4>{s.title}</h4>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="testimonials-section">
        <div className="section-container">
          <div className="section-header">
            <span className="section-tag">Success Stories</span>
            <h2>What Our Partners Say</h2>
          </div>
          <div className="testimonials-grid">
            {testimonials.map((t, i) => (
              <div key={i} className="testimonial-card">
                <div className="testimonial-quote">"</div>
                <p className="testimonial-text">{t.text}</p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">{t.name[0]}</div>
                  <div>
                    <div className="testimonial-name">{t.name}</div>
                    <div className="testimonial-role">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ── */}
      <section className="cta-section">
        <div className="cta-inner">
          <h2>Ready to Partner with Xyzon?</h2>
          <p>Join 500+ institutions and 200+ companies already transforming India's workforce together.</p>
          <div className="cta-actions">
            <Link to="/partner/academic" className="btn-primary">Academic Partnership</Link>
            <Link to="/partner/company" className="btn-primary" style={{ background: 'rgba(255,255,255,0.15)', border: '2px solid rgba(255,255,255,0.4)' }}>Company Agreement</Link>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <div className="footer-logo">
              <div className="footer-logo-box"><span>XI</span></div>
              <div>
                <div className="footer-logo-name">XYZON INNOVATIONS</div>
                <div className="footer-logo-sub">Private Limited</div>
              </div>
            </div>
            <p>Transforming India into The Global Development Hub — empowering aspirants with world-class certifications and global opportunities.</p>
            <p className="footer-address">Campus-1A, MGR Main Rd, Kodandarama Nagar, Perungudi, Chennai — 600096</p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2025 Xyzon Innovations Private Limited. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;