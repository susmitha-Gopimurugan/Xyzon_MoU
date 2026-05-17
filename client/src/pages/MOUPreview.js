import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './MOUPreview.css';

const Section = ({ title, rows }) => (
  <div className="preview-section">
    <div className="preview-section-title">{title}</div>
    <div className="preview-table">
      {rows.filter(([, v]) => v).map(([label, value]) => (
        <div key={label} className="preview-row">
          <span className="preview-label">{label}</span>
          <span className="preview-value">{value}</span>
        </div>
      ))}
    </div>
  </div>
);

export default function MOUPreview() {
  const navigate = useNavigate();
  const location = useLocation();
  const { form, type } = location.state || {};
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!form) {
    navigate('/');
    return null;
  }

  const isAcademic = type === 'academic';

  const fetchPdfBlob = async () => {
    const endpoint = isAcademic ? '/api/mou/academic' : '/api/mou/company';
    const payload = { ...form };
    if (form.duration === 'other') payload.duration = form.durationOther;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errBody = await res.text();
      let message = 'Server error';
      try {
        const json = JSON.parse(errBody);
        message = json.details || json.error || message;
      } catch (_e) {
        message = errBody || message;
      }
      throw new Error(message);
    }
    const blob = await res.blob();
    const name = isAcademic
      ? `Xyzon_Academic_MOU_${(form.collegeName||'Draft').replace(/\s+/g,'_')}.pdf`
      : `Xyzon_Agreement_${(form.companyName||'Draft').replace(/\s+/g,'_')}.pdf`;
    return { blob, name };
  };

  const handleDownload = async () => {
    setLoading(true); setError('');
    try {
      const { blob, name } = await fetchPdfBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      navigate('/success', { state: { type, name: isAcademic ? form.collegeName : form.companyName } });
    } catch (e) {
      setError('Failed to generate PDF: ' + e.message);
    }
    setLoading(false);
  };

  const handlePreviewPdf = () => {
    navigate('/preview/pdf', { state: { form, type } });
  };

  const handleEdit = () => {
    navigate(isAcademic ? '/partner/academic/form' : '/partner/company/form',
      { state: { prefill: form } });
  };

  return (
    <div className="preview-page fade-in">
      {/* Header */}
      <div className={`preview-header ${isAcademic ? 'academic' : 'company'}`}>
        <div className="preview-header-inner">
          <div className="preview-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            {isAcademic ? 'Academic MOU Preview' : 'Company Agreement Preview'}
          </div>
          <h1>Review Your Details</h1>
          <p>Please verify all information carefully before generating the PDF. Once downloaded, you will need to resubmit to make changes.</p>
        </div>
      </div>

      <div className="preview-container">
        {error && <div className="alert alert-error">⚠️ {error}</div>}

        <div className="preview-notice">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span>This is a <strong>preview of your submitted details</strong>. Check every field before downloading the legally binding MOU document.</span>
        </div>

        {/* Signature preview */}
        {form.partySignature && (
          <div className="preview-sig-box">
            <div className="preview-sig-label">Your Signature</div>
            <img src={form.partySignature} alt="Signature" className="preview-sig-img"/>
            <div className="preview-sig-name">
              {isAcademic ? form.authorizedSignatory : form.authorizedSignatory}
              {' — '}{isAcademic ? form.signatoryDesignation : form.signatoryDesignation}
            </div>
          </div>
        )}

        {/* Logo preview for academic */}
        {isAcademic && form.collegeLogoBase64 && (
          <div className="preview-logo-box">
            <div className="preview-sig-label">Institution Logo</div>
            <img src={form.collegeLogoBase64} alt="College Logo" className="preview-logo-img"/>
          </div>
        )}

        {/* Academic sections */}
        {isAcademic && (
          <>
            <Section title="Institution Details" rows={[
              ['College Name', form.collegeName],
              ['Department', form.departmentName],
              ['Affiliated University', form.affiliatedUniversity],
              ['Address', form.collegeAddress],
              ['District', form.collegeCity],
              ['State', form.collegeState],
              ['PIN Code', form.collegePincode],
              ['Phone', '+91 ' + form.collegePhone],
              ['Email', form.collegeEmail],
              ['Website', form.collegeWebsite],
              ['NAAC Grade', form.naacGrade],
              ['NBA Accredited', form.nbaAccredited],
              ['Year Established', form.yearOfEstablishment],
              ['Total Students', form.totalStudents],
            ]}/>
            <Section title="Contacts & Authority" rows={[
              ['HOD Name', form.hodName],
              ['HOD Designation', form.hodDesignation],
              ['HOD Email', form.hodEmail],
              ['HOD Phone', form.hodPhone ? '+91 '+form.hodPhone : ''],
              ['Principal / Director', form.principalName],
              ['Principal Email', form.principalEmail],
              ['Principal Phone', form.principalPhone ? '+91 '+form.principalPhone : ''],
              ['Authorized Signatory', form.authorizedSignatory],
              ['Signatory Designation', form.signatoryDesignation],
            ]}/>
            <Section title="MOU Terms" rows={[
              ['Commencement Date', form.mouDate],
              ['Duration', form.duration === 'other' ? form.durationOther : form.duration + ' Year(s)'],
              ['Areas of Collaboration', (form.mouPurpose||[]).join(', ')],
              ['Additional Clauses', form.additionalClauses || 'None'],
              ['Second Party', 'Xyzon Innovations Private Limited'],
              ['Jurisdiction', 'Chennai, Tamil Nadu'],
            ]}/>
          </>
        )}

        {/* Company sections */}
        {!isAcademic && (
          <>
            <Section title="Company Details" rows={[
              ['Company Name', form.companyName],
              ['Company Type', form.companyType],
              ['Address', form.companyAddress],
              ['District', form.companyCity],
              ['State', form.companyState],
              ['PIN Code', form.companyPincode],
              ['Website', form.companyWebsite],
              ['GST Number', form.gstNumber],
              ['PAN Number', form.panNumber],
              ['Phone', '+91 ' + form.companyPhone],
              ['Email', form.companyEmail],
            ]}/>
            <Section title="Signatory & Banking" rows={[
              ['Authorized Signatory', form.authorizedSignatory],
              ['Designation', form.signatoryDesignation],
              ['Signatory Email', form.signatoryEmail],
              ['Signatory Phone', form.signatoryPhone ? '+91 '+form.signatoryPhone : ''],
              ['Bank Account Name', form.bankAccountName],
              ['Bank & Branch', form.bankName],
              ['Account Number', form.accountNumber ? '••••' + form.accountNumber.slice(-4) : ''],
              ['IFSC Code', form.ifscCode],
            ]}/>
            <Section title="Agreement Terms" rows={[
              ['Agreement Date', form.agreementDate],
              ['Duration', form.duration === 'other' ? form.durationOther : form.duration + ' Months'],
              ['Commission / Fee', form.commissionRate],
              ['Payment Terms', form.paymentTerms],
              ['Exclusivity', form.exclusivity],
              ['Scope of Collaboration', (form.collaborationScope||[]).join(', ')],
              ['Event / Service Description', form.eventDescription || 'Not specified'],
              ['Additional Terms', form.additionalTerms || 'None'],
            ]}/>
          </>
        )}

        {/* Witnesses */}
        {(form.witnesses||[]).length > 0 && (
          <Section title="Witnesses" rows={
            form.witnesses.map((w, i) => [
              `Witness ${i+1}`,
              `${w.name}${w.address ? ' — ' + w.address : ''}${w.phone ? ' — +91 ' + w.phone : ''}`
            ])
          }/>
        )}

        {/* Action Buttons */}
        <div className="preview-actions">
          <button type="button" className="preview-edit-btn" onClick={handleEdit}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 5l-7 7 7 7"/>
            </svg>
            Back to Details
          </button>

          <button type="button" className="preview-preview-btn" onClick={handlePreviewPdf} disabled={loading}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4h16v16H4z"/>
              <path d="M8 8h8v8H8z"/>
            </svg>
            Preview Output PDF
          </button>

          <button type="button" className="preview-download-btn" onClick={handleDownload} disabled={loading}>
            {loading ? (
              <><div className="spinner"/> Generating PDF...</>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                </svg>
                Confirm & Download MOU PDF
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}