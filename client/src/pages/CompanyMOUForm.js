import React, { useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import SignaturePad from '../components/SignaturePad';
import { STATES, getDistricts } from '../data/indiaDistricts';
import './MOUForm.css';


import {
  Building2,
  Briefcase,
  Handshake,
  Eye,
  PenTool,
  Check,
  ShieldCheck,
  Landmark,
  X,
  Plus,
  ClipboardList,
  ArrowLeft,
  ArrowRight,
  Download,
  FileText,
  GraduationCap,
} from "lucide-react";

const INITIAL = {
  companyName:'', companyType:'', gstNumber:'', panNumber:'',
  companyAddress:'', companyState:'', companyCity:'', companyPincode:'',
  companyPhone:'', companyEmail:'', companyWebsite:'',
  authorizedSignatory:'', signatoryDesignation:'', signatoryPhone:'', signatoryEmail:'',
  bankAccountName:'', bankName:'', accountNumber:'', ifscCode:'',
  eventDescription:'', agreementDate:'', duration:'12', durationOther:'',
  commissionRate:'10%', paymentTerms:'As per invoice', exclusivity:'Non-exclusive',
  cancellationCharge:'NA', collaborationScope:[], additionalTerms:'',
  witnesses:[], partySignature:'',
};

const COMPANY_TYPES=['Private Limited','Public Limited','LLP','Partnership',
  'Proprietorship','One Person Company (OPC)','NGO / Trust','Other'];
const SCOPES=[
  'Technology Services & Software Development','Training & Certification Programs',
  'Event Management & Ticketing','Platform & Analytics Services',
  'Co-Branding & Marketing','Talent Acquisition & Staffing',
  'Research & Innovation','Digital Transformation Consulting',
];

const isValidEmail = (email) => {
  const v = email.trim().toLowerCase();

  // Empty check
  if (!v) {
    return 'This field is required.';
  }

  // Basic format check
  const emailRegex =
    /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

  if (!emailRegex.test(v)) {
    return 'Enter a valid email address.';
  }

  // Split local and domain
  const parts = v.split('@');

  if (parts.length !== 2) {
    return 'Enter a valid email address.';
  }

  const localPart = parts[0];
  const domain = parts[1];

  // Prevent double dots
  if (
    localPart.includes('..') ||
    domain.includes('..')
  ) {
    return 'Email cannot contain consecutive dots.';
  }

  // Prevent starting/ending dots
  if (
    localPart.startsWith('.') ||
    localPart.endsWith('.')
  ) {
    return 'Invalid email format.';
  }

  // Common typo corrections
  const typoDomains = {
    'gmil.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gmail.con': 'gmail.com',
    'gmal.com': 'gmail.com',

    'yaho.com': 'yahoo.com',
    'yhoo.com': 'yahoo.com',
    'yahoo.co': 'yahoo.com',

    'outlok.com': 'outlook.com',
    'outllok.com': 'outlook.com',
    'outlook.co': 'outlook.com',

    'hotmai.com': 'hotmail.com',
    'hotmal.com': 'hotmail.com',

    'rediifmail.com': 'rediffmail.com',
  };

  // Suggest correct domain
  if (typoDomains[domain]) {
    return `Did you mean ${typoDomains[domain]} ?`;
  }

  // Trusted domains
  const allowedDomains = [
    'gmail.com',
    'yahoo.com',
    'outlook.com',
    'hotmail.com',
    'live.com',
    'icloud.com',
    'protonmail.com',
    'rediffmail.com',
    'edu.in',
    'ac.in',
  ];

  const validDomain = allowedDomains.some(
    (d) => domain === d || domain.endsWith(`.${d}`)
  );

  if (!validDomain) {
    return 'Enter a trusted email domain.';
  }

  return '';
};
const isValidPhone=v=>/^[6-9]\d{9}$/.test(v.replace(/\s/g,''));
const isValidPin=v=>/^\d{6}$/.test(v);
const isValidGST=v=>/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(v);
const isValidPAN=v=>/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(v);
const isValidIFSC=v=>/^[A-Z]{4}0[A-Z0-9]{6}$/.test(v);
const isValidAcc=v=>/^\d{9,18}$/.test(v);
const isValidUrl=v=>/^(https?:\/\/)?([\w-]+\.)+[\w]{2,}(\/\S*)?$/.test(v.trim());

function FE({err}){ return err?<p className="field-error">⚠ {err}</p>:null; }

function FI({label,required,value,onChange,onBlur,error,hint,...rest}){
  return (
    <div className="form-group">
      <label className="form-label">{label}{required&&<span className="required"> *</span>}</label>
      {hint&&<p className="field-hint-inline">{hint}</p>}
      <input className={`form-input${error?' input-error':''}`} value={value}
        onChange={onChange} onBlur={onBlur} {...rest}/>
      <FE err={error}/>
    </div>
  );
}

function FS({label,required,value,onChange,error,children}){
  return (
    <div className="form-group">
      <label className="form-label">{label}{required&&<span className="required"> *</span>}</label>
      <select className={`form-select${error?' input-error':''}`} value={value} onChange={onChange}>
        {children}
      </select>
      <FE err={error}/>
    </div>
  );
}

function PhF({label,required,value,onChange,onBlur,error}){
  return (
    <div className="form-group">
      <label className="form-label">{label}{required&&<span className="required"> *</span>}</label>
      <div className="input-with-prefix">
        <span className="input-prefix">+91</span>
        <input className={`form-input${error?' input-error':''}`} value={value}
          onChange={e=>onChange(e.target.value.replace(/\D/,'').slice(0,10))}
          onBlur={onBlur} placeholder="9XXXXXXXXX" maxLength={10} inputMode="numeric"/>
      </div>
      <FE err={error}/>
    </div>
  );
}

const TOTAL_STEPS=5;
const stepTitles=['Company Details','Contacts & Banking','Scope & Terms','Witnesses','Review & Sign'];
const stepIcons = [
  Building2,
  Briefcase,
  Handshake,
  Eye,
  PenTool,
];
export default function CompanyMOUForm(){
  const navigate=useNavigate();
  const location = useLocation();
const [form, setForm] = useState(
  location.state?.prefill || INITIAL
);
  const [errors,setErrors]=useState({});
  const [touched,setTouched]=useState({});
  const [loading,setLoading]=useState(false);
  const [step,setStep]=useState(1);
  const [apiError,setApiError]=useState('');

  const set=(f,v)=>{
    setForm(p=>({...p,[f]:v}));
    if(errors[f]) setErrors(e=>({...e,[f]:''}));
  };

  const vf=useCallback((field,value)=>{
    const v=(value||'').trim();
    const req=['companyName','companyType','gstNumber','panNumber',
      'companyAddress','companyState','companyCity','companyPincode',
      'companyPhone','companyEmail','companyWebsite',
      'authorizedSignatory','signatoryDesignation','signatoryEmail',
      'bankAccountName','bankName','accountNumber','ifscCode','agreementDate'];
    if(req.includes(field)&&!v) return 'This field is required.';
    if(!v) return '';
    if(['companyPhone','signatoryPhone'].includes(field)&&!isValidPhone(v))
      return 'Must be a 10-digit Indian mobile number starting with 6–9.';
    if (['companyEmail', 'signatoryEmail'].includes(field)) {
  const emailError = isValidEmail(v);

  if (emailError) {
    return emailError;
  }
}
    if(field==='companyWebsite'&&!isValidUrl(v)) return 'Enter a valid website URL.';
    if(field==='companyPincode'&&!isValidPin(v)) return 'Must be exactly 6 digits.';
    if(field==='gstNumber'&&!isValidGST(v)) return 'Format: 27AAAAA0000A1Z5 (15 characters).';
    if(field==='panNumber'&&!isValidPAN(v)) return 'Format: AAAAA0000A (10 characters).';
    if(field==='ifscCode'&&!isValidIFSC(v)) return 'Format: HDFC0001234 (11 characters).';
    if(field==='accountNumber'&&!isValidAcc(v)) return 'Must be 9–18 digits.';
    if(field==='signatoryPhone'&&v===form.companyPhone) return 'Must differ from company phone.';
    if(field==='signatoryEmail'&&v.toLowerCase()===form.companyEmail.toLowerCase()) return 'Must differ from company email.';
    return '';
  },[form]);

  const blur=f=>{
    setTouched(t=>({...t,[f]:true}));
    setErrors(e=>({...e,[f]:vf(f,form[f])}));
  };

  const validateStep=s=>{
    const ne={};let ok=true;
    const sf={
      1:['companyName','companyType','gstNumber','panNumber',
         'companyAddress','companyState','companyCity','companyPincode',
         'companyPhone','companyEmail','companyWebsite'],
      2:['authorizedSignatory','signatoryDesignation','signatoryEmail',
         'bankAccountName','bankName','accountNumber','ifscCode'],
      3:['agreementDate'],
      4:[],
      5:['partySignature'],
    };
    (sf[s]||[]).forEach(f=>{
      const err=vf(f,form[f]);
      if(err){ne[f]=err;ok=false;}
    });
    if(s===3&&form.collaborationScope.length===0){ne._scope='Please select at least one area.';ok=false;}
    if(s===3&&!form.agreementDate){ne.agreementDate='Please select the agreement date.';ok=false;}
    if(s===3&&form.duration==='other'&&!form.durationOther.trim()){ne.durationOther='Please specify the duration.';ok=false;}
    if(s===5&&!form.partySignature){ne._sig='Please provide your signature.';ok=false;}
    setErrors(e=>({...e,...ne}));
    return ok;
  };

  const next=()=>{if(validateStep(step)){setStep(s=>s+1);window.scrollTo({top:0,behavior:'smooth'});}};
  const prev=()=>{setStep(s=>s-1);setApiError('');window.scrollTo({top:0,behavior:'smooth'});};

  const addWitness=()=>setForm(f=>({...f,witnesses:[...f.witnesses,{name:'',address:'',phone:''}]}));
  const removeWitness=i=>setForm(f=>({...f,witnesses:f.witnesses.filter((_,idx)=>idx!==i)}));
  const setWitness=(i,field,val)=>setForm(f=>{
    const w=[...f.witnesses];w[i]={...w[i],[field]:val};return {...f,witnesses:w};
  });

  const toggleScope=s=>{
    setForm(f=>({...f,collaborationScope:f.collaborationScope.includes(s)?f.collaborationScope.filter(x=>x!==s):[...f.collaborationScope,s]}));
    setErrors(e=>({...e,_scope:''}));
  };

  const handleSubmit = () => {
    if (!validateStep(5)) return;
    const target = location.state?.returnTo || '/preview';
    navigate(target, { state: { form, type: 'company' } });
  };
  const districts=getDistricts(form.companyState);

  return (
    <div className="mou-page fade-in">
      <div className="mou-page-header company">
        <div className="mou-page-header-inner">
          <div className="mou-header-badge">
  <Building2 size={18} />
  <span>Corporate Partnership</span>
</div>

          <h1>Company Agreement Application</h1>
          <p>Fields marked <span style={{color:'#f07a42'}}>*</span> are mandatory.</p>
        </div>
      </div>

      <div className="mou-form-container">
        <div className="stepper">
  {stepTitles.map((title,i)=>{
    const Icon = stepIcons[i];

    return (
      <React.Fragment key={i}>

        <div className={`step-item${step===i+1?' active':''}${step>i+1?' done':''}`}>

          <div className="step-circle">

            {step>i+1
              ? <Check size={14} />
              : <Icon size={18} />
            }

          </div>

          <span className="step-label">
            {title}
          </span>

        </div>

        {i<TOTAL_STEPS-1&&(
          <div className={`step-line${step>i+1?' done':''}`}/>
        )}

      </React.Fragment>
    );
  })}
</div>


        <div className="mou-form-card">
          {apiError&&<div className="alert alert-error">⚠️ {apiError}</div>}

          {/* ── STEP 1 ── */}
          {step===1&&(
            <div className="form-step fade-in">
              <div className="section-divider"><div className="icon">
  <Building2 size={22} />
</div><h3>Company Information</h3></div>
              <div className="form-grid-2">
                <FI label="Company Name" required value={form.companyName}
                  onChange={e=>set('companyName',e.target.value)} onBlur={()=>blur('companyName')}
                  error={touched.companyName&&errors.companyName} placeholder="e.g. Acme Pvt. Ltd."/>
                <FS label="Company Type" required value={form.companyType}
                  onChange={e=>set('companyType',e.target.value)} error={touched.companyType&&errors.companyType}>
                  <option value="">Select Type</option>
                  {COMPANY_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
                </FS>
              </div>

              <div className="form-group">
                <label className="form-label">Registered Address <span className="required">*</span></label>
                <p className="field-hint-inline">Full address — building, street, area (no abbreviations)</p>
                <textarea className={`form-input${touched.companyAddress&&errors.companyAddress?' input-error':''}`}
                  rows={3} value={form.companyAddress}
                  onChange={e=>set('companyAddress',e.target.value)} onBlur={()=>blur('companyAddress')}
                  placeholder="Full registered office address"/>
                <FE err={touched.companyAddress&&errors.companyAddress}/>
              </div>

              <div className="form-grid-2">
                <FS label="State" required value={form.companyState}
                  onChange={e=>{set('companyState',e.target.value);set('companyCity','');}}
                  error={touched.companyState&&errors.companyState}>
                  <option value="">Select State</option>
                  {STATES.map(s=><option key={s} value={s}>{s}</option>)}
                </FS>
                <FS label="District / City" required value={form.companyCity}
                  onChange={e=>set('companyCity',e.target.value)} error={touched.companyCity&&errors.companyCity}>
                  <option value="">{form.companyState?'Select District':'Select state first'}</option>
                  {districts.map(d=><option key={d} value={d}>{d}</option>)}
                </FS>
              </div>

              <div className="form-grid-2">
                <FI label="PIN Code" required value={form.companyPincode}
                  onChange={e=>set('companyPincode',e.target.value.replace(/\D/,'').slice(0,6))}
                  onBlur={()=>blur('companyPincode')} error={touched.companyPincode&&errors.companyPincode}
                  placeholder="400049" maxLength={6} inputMode="numeric"/>
                <FI label="Website" required value={form.companyWebsite}
                  onChange={e=>set('companyWebsite',e.target.value)} onBlur={()=>blur('companyWebsite')}
                  error={touched.companyWebsite&&errors.companyWebsite} placeholder="www.company.com"/>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">GST Number <span className="required">*</span></label>
                  <input className={`form-input${touched.gstNumber&&errors.gstNumber?' input-error':''}`}
                    value={form.gstNumber}
                    onChange={e=>set('gstNumber',e.target.value.toUpperCase().slice(0,15))}
                    onBlur={()=>blur('gstNumber')} placeholder="27AAAAA0000A1Z5" maxLength={15}/>
                  <p className="field-hint-inline">15 chars: 2 digits + 5 letters + 4 digits + letter + digit + Z + digit</p>
                  <FE err={touched.gstNumber&&errors.gstNumber}/>
                </div>
                <div className="form-group">
                  <label className="form-label">PAN Number <span className="required">*</span></label>
                  <input className={`form-input${touched.panNumber&&errors.panNumber?' input-error':''}`}
                    value={form.panNumber}
                    onChange={e=>set('panNumber',e.target.value.toUpperCase().slice(0,10))}
                    onBlur={()=>blur('panNumber')} placeholder="AAAAA0000A" maxLength={10}/>
                  <p className="field-hint-inline">10 chars: 5 letters + 4 digits + 1 letter</p>
                  <FE err={touched.panNumber&&errors.panNumber}/>
                </div>
              </div>

              <div className="form-grid-2">
                <PhF label="Phone" required value={form.companyPhone}
                  onChange={v=>set('companyPhone',v)} onBlur={()=>blur('companyPhone')}
                  error={touched.companyPhone&&errors.companyPhone}/>
                <FI label="Email" required type="email" value={form.companyEmail}
                  onChange={e=>set('companyEmail',e.target.value)} onBlur={()=>blur('companyEmail')}
                  error={touched.companyEmail&&errors.companyEmail} placeholder="contact@company.com"/>
              </div>
            </div>
          )}

          {/* ── STEP 2 ── */}
          {step===2&&(
            <div className="form-step fade-in">
              <div className="section-divider"><div className="icon">
  <Briefcase size={22} />
</div><h3>Authorized Signatory</h3></div>
              <div className="form-grid-2">
                <FI label="Full Name" required value={form.authorizedSignatory}
                  onChange={e=>set('authorizedSignatory',e.target.value)} onBlur={()=>blur('authorizedSignatory')}
                  error={touched.authorizedSignatory&&errors.authorizedSignatory} placeholder="Authorized person name"/>
                <FI label="Designation" required value={form.signatoryDesignation}
                  onChange={e=>set('signatoryDesignation',e.target.value)} onBlur={()=>blur('signatoryDesignation')}
                  error={touched.signatoryDesignation&&errors.signatoryDesignation} placeholder="CEO / Director"/>
              </div>
              <div className="form-grid-2">
                <PhF label="Phone" value={form.signatoryPhone}
                  onChange={v=>set('signatoryPhone',v)} onBlur={()=>blur('signatoryPhone')}
                  error={touched.signatoryPhone&&errors.signatoryPhone}/>
                <FI label="Email" required type="email" value={form.signatoryEmail}
                  onChange={e=>set('signatoryEmail',e.target.value)} onBlur={()=>blur('signatoryEmail')}
                  error={touched.signatoryEmail&&errors.signatoryEmail} placeholder="signatory@company.com"/>
              </div>

              <div className="section-divider"><div className="icon">
  <Landmark size={22} />
</div><h3>Bank Account Details</h3></div>
              <div className="form-grid-2">
                <FI label="Account Holder Name" required value={form.bankAccountName}
                  onChange={e=>set('bankAccountName',e.target.value)} onBlur={()=>blur('bankAccountName')}
                  error={touched.bankAccountName&&errors.bankAccountName} placeholder="Company name as in bank"/>
                <FI label="Bank Name & Branch" required value={form.bankName}
                  onChange={e=>set('bankName',e.target.value)} onBlur={()=>blur('bankName')}
                  error={touched.bankName&&errors.bankName} placeholder="HDFC Bank, Andheri Branch"/>
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Account Number <span className="required">*</span></label>
                  <input className={`form-input${touched.accountNumber&&errors.accountNumber?' input-error':''}`}
                    value={form.accountNumber}
                    onChange={e=>set('accountNumber',e.target.value.replace(/\D/,'').slice(0,18))}
                    onBlur={()=>blur('accountNumber')} placeholder="9–18 digits" maxLength={18} inputMode="numeric"/>
                  <FE err={touched.accountNumber&&errors.accountNumber}/>
                </div>
                <div className="form-group">
                  <label className="form-label">IFSC Code <span className="required">*</span></label>
                  <input className={`form-input${touched.ifscCode&&errors.ifscCode?' input-error':''}`}
                    value={form.ifscCode}
                    onChange={e=>set('ifscCode',e.target.value.toUpperCase().slice(0,11))}
                    onBlur={()=>blur('ifscCode')} placeholder="HDFC0001234" maxLength={11}/>
                  <p className="field-hint-inline">4 letters + 0 + 6 alphanumeric (11 chars)</p>
                  <FE err={touched.ifscCode&&errors.ifscCode}/>
                </div>
              </div>
              <div className="confidential-notice">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span>Bank details are kept strictly confidential and used only for payment processing.</span>
              </div>
            </div>
          )}

          {/* ── STEP 3 ── */}
          {step===3&&(
            <div className="form-step fade-in">
              <div className="section-divider"><div className="icon">
  <Handshake size={22} />
</div><h3>Scope of Collaboration</h3></div>
              <div className="form-group">
                <label className="form-label">Select all applicable areas <span className="required">*</span></label>
                <div className="purpose-grid">
                  {SCOPES.map(s=>(
                    <button key={s} type="button"
                      className={`purpose-chip${form.collaborationScope.includes(s)?' selected':''}`}
                      onClick={()=>toggleScope(s)}>
                      {form.collaborationScope.includes(s)&&<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                      {s}
                    </button>
                  ))}
                </div>
                <FE err={errors._scope}/>
              </div>

              <div className="form-group">
                <label className="form-label">Event / Service Description</label>
                <textarea className="form-input" rows={3} value={form.eventDescription}
                  onChange={e=>set('eventDescription',e.target.value)} placeholder="Describe services or events..."/>
              </div>

              <div className="section-divider"><div className="icon">
  <ClipboardList size={22} />
</div><h3>Commercial Terms</h3></div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Agreement Date <span className="required">*</span></label>
                  <input type="date" className={`form-input${errors.agreementDate?' input-error':''}`}
                    value={form.agreementDate}
                    onChange={e=>{set('agreementDate',e.target.value);setErrors(er=>({...er,agreementDate:''}));}}/>
                  <FE err={errors.agreementDate}/>
                </div>
                <div className="form-group">
                  <label className="form-label">Duration</label>
                  <select className="form-select" value={form.duration} onChange={e=>set('duration',e.target.value)}>
                    {['3 Months','6 Months','12 Months','24 Months','36 Months','Other'].map(d=>(
                      <option key={d} value={d.toLowerCase().startsWith('other')?'other':d.split(' ')[0]}>{d}</option>
                    ))}
                  </select>
                  {form.duration==='other'&&(
                    <input className={`form-input${errors.durationOther?' input-error':''}`}
                      style={{marginTop:'0.5rem'}}
                      value={form.durationOther}
                      onChange={e=>set('durationOther',e.target.value)}
                      placeholder="e.g. 18 months, 2 years"/>
                  )}
                  <FE err={errors.durationOther}/>
                </div>
              </div>
              <div className="form-grid-3">
                <FI label="Commission / Fee" value={form.commissionRate}
                  onChange={e=>set('commissionRate',e.target.value)} placeholder="e.g. 10% or ₹50,000"/>
                <FS label="Payment Terms" value={form.paymentTerms} onChange={e=>set('paymentTerms',e.target.value)}>
                  {['As per invoice','7 Days from invoice','15 Days from invoice','30 Days from invoice','Advance','Milestone-based'].map(t=><option key={t} value={t}>{t}</option>)}
                </FS>
                <FS label="Exclusivity" value={form.exclusivity} onChange={e=>set('exclusivity',e.target.value)}>
                  <option value="Non-exclusive">Non-exclusive</option>
                  <option value="Exclusive">Exclusive</option>
                </FS>
              </div>
              <div className="form-group">
                <label className="form-label">Additional Terms</label>
                <textarea className="form-input" rows={3} value={form.additionalTerms}
                  onChange={e=>set('additionalTerms',e.target.value)} placeholder="Any special conditions..."/>
              </div>
            </div>
          )}

          {/* ── STEP 4: Witnesses ── */}
          {step===4&&(
            <div className="form-step fade-in">
              <div className="witness-info-box">
                <Eye size={22} />
                <div>
                  <strong>Witness Details</strong>
                  <p>Add one or more witnesses to validate the Agreement. Their details and signature space will appear on the document.</p>
                </div>
              </div>
              {form.witnesses.map((w,i)=>(
                <div key={i} className="witness-block">
                  <div className="witness-block-header">
                    <span>Witness {i+1}</span>
                    <button type="button" className="remove-witness-btn" onClick={()=>removeWitness(i)}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
                      Remove
                    </button>
                  </div>
                  <FI label="Full Name" required value={w.name}
                    onChange={e=>setWitness(i,'name',e.target.value)} placeholder="Full legal name"/>
                  <div className="form-group">
                    <label className="form-label">Complete Address <span className="required">*</span></label>
                    <textarea className="form-input" rows={2} value={w.address}
                      onChange={e=>setWitness(i,'address',e.target.value)}
                      placeholder="Full address including city, state and PIN"/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <div className="input-with-prefix">
                      <span className="input-prefix">+91</span>
                      <input className="form-input" value={w.phone}
                        onChange={e=>setWitness(i,'phone',e.target.value.replace(/\D/,'').slice(0,10))}
                        placeholder="9XXXXXXXXX" maxLength={10} inputMode="numeric"/>
                    </div>
                  </div>
                </div>
              ))}
              <button type="button" className="add-witness-btn" onClick={addWitness}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>
                Add Witness
              </button>
              {form.witnesses.length===0&&<p className="no-witness-note">No witnesses added. You can proceed without or click above to add.</p>}
            </div>
          )}

          {/* ── STEP 5 ── */}
          {step===5&&(
            <div className="form-step fade-in">
              <div className="section-divider"><div className="icon">
  <FileText size={22} />
</div><h3>Final Review</h3></div>
              <div className="review-grid">
                <div className="review-section">
                  <h4>Company Details</h4>
                  {[['Company',form.companyName],['Type',form.companyType],
                    ['District',[form.companyCity,form.companyState].filter(Boolean).join(', ')],
                    ['GST',form.gstNumber],['PAN',form.panNumber],
                    ['Phone','+91 '+form.companyPhone],['Email',form.companyEmail]
                  ].map(([l,v])=><div key={l} className="review-row"><span>{l}</span><strong>{v||'—'}</strong></div>)}
                </div>
                <div className="review-section">
                  <h4>Agreement Terms</h4>
                  {[['Signatory',form.authorizedSignatory],
                    ['Bank A/C',form.accountNumber?'•••'+form.accountNumber.slice(-4):'—'],
                    ['IFSC',form.ifscCode],
                    ['Duration',form.duration==='other'?form.durationOther:form.duration+' Months'],
                    ['Commission',form.commissionRate],
                    ['Scope',form.collaborationScope.length+' areas'],
                    ['Witnesses',form.witnesses.length>0?form.witnesses.map(w=>w.name).join(', '):'None']
                  ].map(([l,v])=><div key={l} className="review-row"><span>{l}</span><strong>{v||'—'}</strong></div>)}
                </div>
              </div>

              <div className="section-divider" style={{marginTop:'2rem'}}><div className="icon">
  <PenTool size={22} />
</div><h3>Authorized Signature <span className="required">*</span></h3></div>
              <div className="sig-info-box">
                <p>Draw your signature or upload a signature image — it will be embedded in the Agreement PDF.</p>
              </div>
              <SignaturePad label={`Signature of ${form.authorizedSignatory||'Authorized Signatory'}`}
                value={form.partySignature}
                onChange={val=>{set('partySignature',val);setErrors(e=>({...e,_sig:''}));}}/>
              <FE err={errors._sig}/>

              <div className="final-declaration">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <p>I declare that all information provided is true and accurate. I am duly authorized by <strong>{form.companyName||'my company'}</strong> to enter into this Agreement with Xyzon Innovations Private Limited.</p>
              </div>
            </div>
          )}

          <div className="form-nav">
            {step>1&&<button type="button" className="btn-secondary" onClick={prev}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>Back
            </button>}
            <div className="step-progress-text">Step {step} of {TOTAL_STEPS}</div>
            {step<TOTAL_STEPS
              ?<button type="button" className="btn-primary" onClick={next}>Save & Continue
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </button>
              :<button type="button" className="btn-primary btn-generate" onClick={handleSubmit} disabled={loading}>
                  {loading?<><div className="spinner"/>Generating PDF...</>
                    :<><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>Preview & Download Agreement</>}
                </button>}
          </div>
        </div>
      </div>
    </div>
  );
}
