import React, { useRef, useState, useCallback } from 'react';
import './SignaturePad.css';

const SignaturePad = ({ label, onChange, value }) => {
  const canvasRef = useRef(null);
  const [mode, setMode] = useState('draw'); // 'draw' | 'upload'
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const fileRef = useRef(null);

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if (e.touches) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const pos = getPos(e, canvas);
    setIsDrawing(true);
    setLastPos(pos);
  };

  const draw = (e) => {
    e.preventDefault();
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(lastPos.x, lastPos.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = '#0A1628';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    setLastPos(pos);
    setHasSignature(true);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    const dataUrl = canvas.toDataURL('image/png');
    onChange(dataUrl);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    onChange('');
  };

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      onChange(ev.target.result);
      setHasSignature(true);
    };
    reader.readAsDataURL(file);
  };

  const switchMode = (m) => {
    setMode(m);
    clearCanvas();
    onChange('');
    setHasSignature(false);
  };

  return (
    <div className="sig-pad-wrapper">
      <div className="sig-pad-label-row">
        <span className="sig-pad-label-text">{label}</span>
        <div className="sig-mode-tabs">
          <button type="button"
            className={`sig-mode-btn ${mode === 'draw' ? 'active' : ''}`}
            onClick={() => switchMode('draw')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
            </svg>
            Draw
          </button>
          <button type="button"
            className={`sig-mode-btn ${mode === 'upload' ? 'active' : ''}`}
            onClick={() => switchMode('upload')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
            </svg>
            Upload
          </button>
        </div>
        {hasSignature && (
          <button type="button" className="sig-clear-btn" onClick={clearCanvas}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>
            </svg>
            Clear
          </button>
        )}
      </div>

      {mode === 'draw' && (
        <>
          <div className={`sig-canvas-wrap ${isDrawing ? 'drawing' : ''} ${hasSignature ? 'has-sig' : ''}`}>
            <canvas ref={canvasRef} width={500} height={150} className="sig-canvas"
              onMouseDown={startDrawing} onMouseMove={draw}
              onMouseUp={stopDrawing} onMouseLeave={stopDrawing}
              onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing}/>
            {!hasSignature && (
              <div className="sig-placeholder">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
                </svg>
                <span>Draw your signature here using mouse or touch</span>
              </div>
            )}
          </div>
          <p className="sig-hint">Sign within the box. This will be embedded in the document.</p>
        </>
      )}

      {mode === 'upload' && (
        <div className="sig-upload-area">
          {value && mode === 'upload' ? (
            <div className="sig-preview">
              <img src={value} alt="Uploaded signature" style={{ maxHeight: 120, maxWidth: '100%', objectFit: 'contain' }}/>
            </div>
          ) : (
            <label className="sig-upload-label" onClick={() => fileRef.current?.click()}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
              </svg>
              <span>Click to upload signature image</span>
              <small>PNG, JPG, or JPEG — transparent background recommended</small>
            </label>
          )}
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/jpg"
            style={{ display: 'none' }} onChange={handleUpload}/>
          {value && mode === 'upload' && (
            <button type="button" className="sig-reupload-btn" onClick={() => fileRef.current?.click()}>
              Change image
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default SignaturePad;
