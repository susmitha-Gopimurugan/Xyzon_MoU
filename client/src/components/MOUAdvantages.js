import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PrivacyPolicyModal from '../pages/PrivacyPolicyModal';
import './MOUAdvantages.css';

import {
  GraduationCap,
  Briefcase,
  Award,
  Users,
  FlaskConical,
  Globe,
  FileText,
  Zap,
  BarChart3,
  Handshake,
  Target,
  FileCheck,
  Sparkles,
  Building2
} from "lucide-react";

const academicAdvantages = [
  {
    icon: GraduationCap,
    title: "Industry-Aligned Curriculum",
    desc: "Bridge the gap between academic theory and real-world industry requirements with Xyzon's cutting-edge curriculum guidance."
  },

  {
    icon: Briefcase,
    title: "Internship & Placement Support",
    desc: "Students gain priority access to internships and job placements through Xyzon's corporate network across India."
  },

  {
    icon: Award,
    title: "Global Certifications",
    desc: "Earn globally recognized certifications in emerging technologies like AI, Cloud, and Full-Stack Development."
  },

  {
    icon: Users,
    title: "Faculty Development Programs",
    desc: "Specialized training programs to upskill faculty on the latest industry tools, platforms, and methodologies."
  },

  {
    icon: FlaskConical,
    title: "Research Collaboration",
    desc: "Joint research initiatives, innovation labs, and product engineering collaborations for breakthrough outcomes."
  },

  {
    icon: Globe,
    title: "Global Exposure",
    desc: "Access to Xyzon's global network, live projects, and international opportunity pathways for students and faculty."
  },
];



const companyAdvantages = [
  {
    icon: Zap,
    title: "Technology Partnership",
    desc: "Access Xyzon's full-stack product engineering, AI/ML solutions, and digital transformation capabilities."
  },

  {
    icon: BarChart3,
    title: "Platform & Analytics Access",
    desc: "Leverage Xyzon's proprietary platforms for event management, ticketing, analytics, and audience insights."
  },

  {
    icon: Handshake,
    title: "Co-Branding Opportunities",
    desc: "Joint marketing campaigns, co-branded events, and cross-promotional activities to amplify your reach."
  },

  {
    icon: Target,
    title: "Skilled Talent Pipeline",
    desc: "Direct access to Xyzon's trained talent pool for project staffing, consulting, and contract-based engagements."
  },

  {
    icon: FileCheck,
    title: "Compliance & Legal Support",
    desc: "Structured agreements with full legal backing under Indian law, ensuring transparent and secure partnerships."
  },

  {
    icon: Sparkles,
    title: "Viksit Bharat 2047 Vision",
    desc: "Be part of India's transformation journey — aligned with national goals of innovation, skill, and global competitiveness."
  },
];


const MOUAdvantages = ({ type }) => {
  const [agreed, setAgreed] = useState(false);
  const [policyOpened, setPolicyOpened] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
const handleOpenPolicy = (e) => {
  e.preventDefault();
  e.stopPropagation();

  setPolicyOpened(true);
  setShowPolicyModal(true);
};
  const navigate = useNavigate();
  const isAcademic = type === 'academic';
  const advantages = isAcademic ? academicAdvantages : companyAdvantages;

  const handleProceed = () => {
    if (!agreed) return;
    navigate(isAcademic ? '/partner/academic/form' : '/partner/company/form');
  };

  return (
    <div className="adv-wrapper fade-in">
      <div className="adv-hero">
<div className="adv-hero-badge">
  {isAcademic ? (
    <>
      <GraduationCap size={18} />
      <span>Academic Partnership</span>
    </>
  ) : (
    <>
      <Building2 size={18} />
      <span>Corporate Partnership</span>
    </>
  )}
</div>        <h1 className="adv-title">Why Partner with <span className="text-orange">Xyzon Innovations?</span></h1>
        <p className="adv-subtitle">
          {isAcademic
            ? 'Empower your institution with industry-grade training, global certifications, and unmatched placement support — focused on Tier 2 & 3 impact.'
            : "Accelerate your business growth with Xyzon's technology expertise, platform capabilities, and India-wide talent network."}
        </p>
      </div>

       <div className="adv-grid">
  {advantages.map((adv, i) => (
    <div
      key={i}
      className="adv-card"
      style={{ animationDelay: `${i * 0.08}s` }}
    >

      <div className="adv-icon">
        <adv.icon size={32} />
      </div>

      <h3 className="adv-card-title">
        {adv.title}
      </h3>

      <p className="adv-card-desc">
        {adv.desc}
      </p>

    </div>
  ))}
</div>

      <div className="adv-stats">
        <div className="stat-item"><span className="stat-num">500+</span><span className="stat-label">Institutions</span></div>
        <div className="stat-divider" />
        <div className="stat-item"><span className="stat-num">50K+</span><span className="stat-label">Students Trained</span></div>
        <div className="stat-divider" />
        <div className="stat-item"><span className="stat-num">Global</span><span className="stat-label">Certifications</span></div>
        <div className="stat-divider" />
        <div className="stat-item"><span className="stat-num">100%</span><span className="stat-label">Legally Backed MOU</span></div>
      </div>

      

      <div className="adv-agreement-box">

  <div className="agreement-inner">

    <div className="agreement-icon">
      <FileText size={34} />
    </div>

    <div className="agreement-text">
      <h3>Ready to formalise your partnership?</h3>

      <p>
        By proceeding, you agree to enter into a
        Memorandum of Understanding with
        Xyzon Innovations Pvt. Ltd. under the
        terms governed by Indian law.
        The MOU is legally binding upon
        mutual execution.
      </p>
    </div>

  </div>

  {/* PRIVACY POLICY LINK */}

  <div className="pp-link-row">

    <button
      type="button"
      className="pp-link-btn"
      onClick={handleOpenPolicy}
    >
      Read Privacy Policy & MOU Terms ↗
    </button>

    {policyOpened && (
      <span className="pp-opened-badge">
        ✓ Opened
      </span>
    )}

  </div>

  <label
    className="agreement-checkbox-wrap"
    style={{ cursor: 'pointer' }}
  >

    <input
      type="checkbox"
      style={{ display: 'none' }}
      checked={agreed}
      onChange={(e) =>
        setAgreed(e.target.checked)
      }
    />

    <div
      className={`checkbox-custom ${
        agreed ? 'checked' : ''
      }`}
    >

      {agreed && (
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth="3.5"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      )}

    </div>

    <span className="checkbox-label">
      I have read the partnership benefits
      and agree to proceed with the MOU
      process with Xyzon Innovations Pvt. Ltd.
    </span>

  </label>

  <button
    className={`adv-proceed-btn ${
      !agreed ? 'btn-locked' : ''
    }`}
    onClick={handleProceed}
    disabled={!agreed}
  >

    Proceed to MOU Form

    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>

  </button>

  {!agreed && (
    <p className="agree-hint">
      ☝️ Please check the box above to enable the form.
    </p>
  )}

</div>

{showPolicyModal && (
  <PrivacyPolicyModal
    onClose={() => setShowPolicyModal(false)}
  />
)}
    </div>
  );
};

export default MOUAdvantages;
