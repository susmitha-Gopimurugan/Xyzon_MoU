import React, { useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  FileCheck2,
  Scale,
  Database,
  X
} from 'lucide-react';

import './PrivacyPolicyModal.css';

const PrivacyPolicyModal = ({ onClose }) => {

  // Close on ESC key
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEsc);

    // Disable body scroll
document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', handleEsc);
document.body.classList.remove('modal-open');    };
  }, [onClose]);

  return (

    <div
      className="ppm-overlay"
      onClick={onClose}
    >

      <div
        className="ppm-modal"
        onClick={(e) => e.stopPropagation()}
      >

        {/* HEADER */}
        <div className="ppm-header">

          <div className="ppm-title-wrap">

            <div className="ppm-logo">
              XI
            </div>

            <div>
              <h2>
                Privacy Policy & MOU Terms
              </h2>

              <p>
                Xyzon Innovations Private Limited
              </p>
            </div>

          </div>

          <button
            className="ppm-close"
            onClick={onClose}
          >
            <X size={20} />
          </button>

        </div>

        {/* BODY */}
        <div className="ppm-body">

          <div className="ppm-section">

            <div className="ppm-icon">
              <ShieldCheck size={22} />
            </div>

            <div>
              <h3>Information Collection</h3>

              <p>
                We collect institutional, company,
                contact, legal, and financial
                information solely for generating,
                processing, and executing the
                Memorandum of Understanding (MOU).
              </p>
            </div>

          </div>

          <div className="ppm-section">

            <div className="ppm-icon">
              <Lock size={22} />
            </div>

            <div>
              <h3>Data Security & Confidentiality</h3>

              <p>
                All submitted data is encrypted
                and securely handled with restricted
                access controls. Xyzon does not sell,
                rent, or share your information
                with third parties for marketing
                purposes.
              </p>
            </div>

          </div>

          <div className="ppm-section">

            <div className="ppm-icon">
              <FileCheck2 size={22} />
            </div>

            <div>
              <h3>Legally Binding Agreement</h3>

              <p>
                Once digitally executed by both
                parties, the MOU becomes legally
                binding under applicable Indian law
                and subject to Chennai jurisdiction.
              </p>
            </div>

          </div>

          <div className="ppm-section">

            <div className="ppm-icon">
              <Database size={22} />
            </div>

            <div>
              <h3>Data Retention</h3>

              <p>
                MOU-related records may be retained
                for compliance, audit, and legal
                purposes as required under Indian
                regulations and business obligations.
              </p>
            </div>

          </div>

          <div className="ppm-section">

            <div className="ppm-icon">
              <Scale size={22} />
            </div>

            <div>
              <h3>User Consent</h3>

              <p>
                By proceeding with the MOU process,
                you confirm that the information
                provided is accurate and that you
                are authorized to enter into the
                agreement on behalf of your
                institution or organization.
              </p>
            </div>

          </div>

          {/* FOOT NOTE */}
          <div className="ppm-note">

            <strong>
              Note:
            </strong>

            <span>
              This policy is presented in summary
              form for partnership onboarding.
              Additional legal clauses may apply
              within the final MOU document.
            </span>

          </div>

        </div>

        {/* FOOTER */}
        <div className="ppm-footer">

         <button
  type="button"
  className="ppm-secondary-btn"
  onClick={onClose}
>
  Close
</button>

<button
  type="button"
  className="ppm-primary-btn"
  onClick={onClose}
>
  I Understand
</button>

        </div>

      </div>

    </div>
  );
};

export default PrivacyPolicyModal;