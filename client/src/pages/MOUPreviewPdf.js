import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './MOUPreview.css';

const PreviewPdf = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { form, type } = location.state || {};
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfBlob, setPdfBlob] = useState(null);

  const isAcademic = type === 'academic';

  useEffect(() => {
    if (!form) {
      navigate('/');
      return;
    }

    let active = true;
    let createdUrl = '';

    const loadPdf = async () => {
      setLoading(true);
      setError('');
      try {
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
        const normalizedBlob = blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' });
        createdUrl = URL.createObjectURL(normalizedBlob);
        if (!active) {
          URL.revokeObjectURL(createdUrl);
          return;
        }
        setPdfBlob(normalizedBlob);
        setPdfUrl(createdUrl);
      } catch (e) {
        if (active) {
          setError('Failed to load PDF preview: ' + e.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadPdf();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [form, isAcademic, navigate, type]);

  const handleBack = () => {
    navigate('/preview', { state: { form, type } });
  };

  const handleEdit = () => {
    navigate(isAcademic ? '/partner/academic/form' : '/partner/company/form', {
      state: { prefill: form, returnTo: '/preview/pdf' },
    });
  };

  const handleDownload = () => {
    if (!pdfBlob) return;
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement('a');
    a.href = url;
    const name = isAcademic
      ? `Xyzon_Academic_MOU_${(form.collegeName || 'Draft').replace(/\s+/g, '_')}.pdf`
      : `Xyzon_Agreement_${(form.companyName || 'Draft').replace(/\s+/g, '_')}.pdf`;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  };

  return (
    <div className="preview-page fade-in">
      <div className={`preview-header ${isAcademic ? 'academic' : 'company'}`}>
        <div className="preview-header-inner">
          <div className="preview-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            {isAcademic ? 'Academic MOU Preview' : 'Company Agreement Preview'}
          </div>
          <h1>Output PDF Preview</h1>
          <p>View the generated PDF below. Use the buttons to return to details or download the file.</p>
        </div>
      </div>

      <div className="preview-container">
        {error && <div className="alert alert-error">⚠️ {error}</div>}

        <div className="preview-actions">
          <button type="button" className="preview-edit-btn" onClick={handleBack}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 5l-7 7 7 7"/>
            </svg>
            Back to Details Preview
          </button>
          <button type="button" className="preview-edit-btn" onClick={handleEdit}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 5l7 7-7 7M5 12h16"/>
            </svg>
            Edit Details
          </button>
          <button type="button" className="preview-download-btn" onClick={handleDownload} disabled={loading || !pdfBlob}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
            </svg>
            Download PDF
          </button>
        </div>

        {loading ? (
          <div className="preview-loading">Generating PDF preview...</div>
        ) : (
          pdfUrl ? (
            <iframe
              src={pdfUrl}
              title="PDF Preview"
              className="pdf-preview-frame"
            />
          ) : (
            <div className="preview-empty">PDF preview will appear here once generated.</div>
          )
        )}
      </div>
    </div>
  );
};

export default PreviewPdf;
