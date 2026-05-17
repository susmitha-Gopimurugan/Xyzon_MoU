import React, { useState, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import SignaturePad from '../components/SignaturePad';
import { STATES, getDistricts } from '../data/indiaDistricts';
import './MOUForm.css';

import {
  GraduationCap,
  Building2,
  User,
  ClipboardList,
  Eye,
  PenTool,
  ShieldCheck,
  ImageIcon,
  Check,
  X,
  Plus,
  ArrowLeft,
  ArrowRight,
  Download,
  FileText,
  School,
} from "lucide-react";

const INITIAL = {
  collegeName:'', departmentName:'', affiliatedUniversity:'',
  collegeAddress:'', collegeState:'', collegeCity:'',
  collegePincode:'', collegePhone:'', collegeEmail:'',
  collegeWebsite:'', collegeLogoBase64:'',
  hodName:'', hodDesignation:'Head of Department', hodPhone:'', hodEmail:'',
  principalName:'', principalPhone:'', principalEmail:'',
  naacGrade:'', nbaAccredited:'', yearOfEstablishment:'', totalStudents:'',
  mouDate:'', duration:'3', durationOther:'', mouPurpose:[],
  authorizedSignatory:'', signatoryDesignation:'', additionalClauses:'',
  witnesses:[], partySignature:'',
};

const MOU_PURPOSES = [
  'Industrial Training & Visits','Internships & Placement Assistance',
  'Skill Development Programs','Faculty Development Programs',
  'Guest Lectures & Seminars','Research Collaboration',
  'Certification Programs','Hackathons & Competitions',
];

const isValidEmail = (email) => {
  const v = email.trim().toLowerCase();

  // Required validation
  if (!v) {
    return 'This field is required.';
  }

  // Basic email format
  const emailRegex =
    /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

  if (!emailRegex.test(v)) {
    return 'Enter a valid email address.';
  }

  // Split email
  const parts = v.split('@');

  if (parts.length !== 2) {
    return 'Enter a valid email address.';
  }

  const localPart = parts[0];
  const domain = parts[1];

  // Prevent consecutive dots
  if (
    localPart.includes('..') ||
    domain.includes('..')
  ) {
    return 'Email cannot contain consecutive dots.';
  }

  // Prevent dot at start/end
  if (
    localPart.startsWith('.') ||
    localPart.endsWith('.')
  ) {
    return 'Invalid email format.';
  }

  // Common typo domains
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

  // Suggest correction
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
const isValidPhone = v => /^[6-9]\d{9}$/.test(v.replace(/\s/g,''));
const isValidPin   = v => /^\d{6}$/.test(v);
const isValidYear  = v => /^\d{4}$/.test(v) && +v>=1800 && +v<=new Date().getFullYear();
const isValidUrl   = v => /^(https?:\/\/)?([\w-]+\.)+[\w]{2,}(\/\S*)?$/.test(v.trim());

const MANDATORY_STEP = {
  1:['collegeName','departmentName','collegeAddress','collegeState','collegeCity','collegeLogoBase64',
     'collegePincode','collegePhone','collegeEmail','collegeWebsite',
     'naacGrade','nbaAccredited','yearOfEstablishment','totalStudents'],
  2:['hodName','hodEmail','hodPhone','principalName','principalEmail','principalPhone','authorizedSignatory','signatoryDesignation'],
  3:['mouDate'],
  4:[],
  5:['partySignature'],
};

function FE({err}){ return err ? <p className="field-error">⚠ {err}</p> : null; }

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
const stepTitles=['Institution Details','Contacts & Authority','MOU Terms','Witnesses','Review & Sign'];
const stepIcons = [
  Building2,
  User,
  ClipboardList,
  Eye,
  PenTool,
];
export default function AcademicMOUForm(){
  const navigate = useNavigate();
  const location = useLocation();
const [form, setForm] = useState(
  location.state?.prefill || INITIAL
);
  const [errors,setErrors]=useState({});
  const [touched,setTouched]=useState({});
  const [loading,setLoading]=useState(false);
  const [step,setStep]=useState(1);
  const [apiError,setApiError]=useState('');
  const logoRef=useRef(null);

  const set=(f,v)=>{
    setForm(p=>({...p,[f]:v}));
    if(errors[f]) setErrors(e=>({...e,[f]:''}));
  };

  const vf=useCallback((field,value)=>{
    const v=(value||'').trim();
const req = Object.values(MANDATORY_STEP).flat();    if(req.includes(field)&&!v) return 'This field is required.';
    if(!v) return '';
    if(['collegePhone','hodPhone','principalPhone'].includes(field)&&!isValidPhone(v))
      return 'Must be a 10-digit Indian mobile number starting with 6–9.';
if (
  ['collegeEmail', 'hodEmail', 'principalEmail'].includes(field)
) {
  const emailError = isValidEmail(v);

  if (emailError) {
    return emailError;
  }
}
    if(field==='collegeWebsite'&&!isValidUrl(v)) return 'Enter a valid website URL.';
    if(field==='collegePincode'&&!isValidPin(v)) return 'Must be exactly 6 digits.';
    if(field==='yearOfEstablishment'&&!isValidYear(v)) return 'Enter a valid 4-digit year.';
    if(field==='hodPhone'&&v===form.collegePhone) return 'Must differ from institution phone.';
    if(field==='principalPhone'&&v===form.hodPhone) return 'Must differ from HOD phone.';
    return '';
  },[form]);

  const blur=f=>{
    setTouched(t=>({...t,[f]:true}));
    setErrors(e=>({...e,[f]:vf(f,form[f])}));
  };

  const validateStep=s=>{
    const ne={};let ok=true;
    (MANDATORY_STEP[s]||[]).forEach(f=>{
      const err=vf(f,form[f]);
      if(err){ne[f]=err;ok=false;}
    });
    if(s===3&&form.mouPurpose.length===0){ne._purpose='Please select at least one area.';ok=false;}
    if(s===3&&!form.mouDate){ne.mouDate='Please select the commencement date.';ok=false;}
    if(s===3&&form.duration==='other'&&!form.durationOther.trim()){ne.durationOther='Please specify the duration.';ok=false;}
    if(s===5&&!form.partySignature){ne._sig='Please provide your signature.';ok=false;}
    setErrors(e=>({...e,...ne}));
    return ok;
  };

  const next=()=>{ if(validateStep(step)){setStep(s=>s+1);window.scrollTo({top:0,behavior:'smooth'});} };
  const prev=()=>{ setStep(s=>s-1);setApiError('');window.scrollTo({top:0,behavior:'smooth'}); };

  const handleLogoUpload=e=>{
    const file=e.target.files[0];
    if(!file) return;
    const reader=new FileReader();
    reader.onload=ev=>set('collegeLogoBase64',ev.target.result);
    reader.readAsDataURL(file);
  };

  const addWitness=()=>setForm(f=>({...f,witnesses:[...f.witnesses,{name:'',address:'',phone:''}]}));
  const removeWitness=i=>setForm(f=>({...f,witnesses:f.witnesses.filter((_,idx)=>idx!==i)}));
  const setWitness=(i,field,val)=>setForm(f=>{
    const w=[...f.witnesses];
    w[i]={...w[i],[field]:val};
    return {...f,witnesses:w};
  });

  const handleSubmit = () => {
    if (!validateStep(5)) return;

    const target = location.state?.returnTo || '/preview';
    navigate(target, {
      state: {
        form,
        type: 'academic',
      },
    });
  };
  const togglePurpose=p=>{
    setForm(f=>({...f,mouPurpose:f.mouPurpose.includes(p)?f.mouPurpose.filter(x=>x!==p):[...f.mouPurpose,p]}));
    setErrors(e=>({...e,_purpose:''}));
  };

  const districts=getDistricts(form.collegeState);

  return (
    <div className="mou-page fade-in">
      <div className="mou-page-header academic">
        <div className="mou-page-header-inner">
<div className="mou-header-badge">
  <GraduationCap size={18} />
  <span>Academic Partnership</span>
</div>          <h1>Academic MOU Application</h1>
          <p>Fields marked <span style={{color:'#f07a42'}}>*</span> are mandatory.</p>
        </div>
      </div>

      <div className="mou-form-container">
        {/* Stepper */}
        <div className="stepper">
  {stepTitles.map((title,i)=>{
    const Icon = stepIcons[i];

    return (
      <React.Fragment key={i}>

        <div
          className={`step-item${step===i+1?' active':''}${step>i+1?' done':''}`}
        >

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
              <div className="section-divider">
<div className="icon">
  <Building2 size={22} />
</div>
<h3>Institution Information</h3></div>

              {/* Logo upload */}
              <div className="form-group">
                <label className="form-label">Institution Logo <span className="required">*</span></label>
                <p className="field-hint-inline">Upload your college/university logo — appears on the MOU cover page</p>
                <div className="logo-upload-area" onClick={()=>logoRef.current?.click()}>
                  {form.collegeLogoBase64
                    ?<img src={form.collegeLogoBase64} alt="College logo" className="logo-preview"/>
                    :<div className="logo-placeholder">
                      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                      <span>Click to upload logo</span>
                      
                      <small>PNG or JPG recommended</small>
                    </div>}
                </div>
                  <input ref={logoRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleLogoUpload}/>
                  {form.collegeLogoBase64&&<button type="button" className="logo-remove-btn" onClick={()=>set('collegeLogoBase64','')}>Remove logo</button>}
                </div>

              <FI label="College / Institution Name" required value={form.collegeName}
                onChange={e=>set('collegeName',e.target.value)} onBlur={()=>blur('collegeName')}
                error={touched.collegeName&&errors.collegeName} placeholder="e.g. Anna University, Chennai"/>

              <div className="form-grid-2">
                <FI label="Department Name" required value={form.departmentName}
                  onChange={e=>set('departmentName',e.target.value)} onBlur={()=>blur('departmentName')}
                  error={touched.departmentName&&errors.departmentName} placeholder="e.g. Computer Science & Engineering"/>
                <FI label="Affiliated University" value={form.affiliatedUniversity}
                  onChange={e=>set('affiliatedUniversity',e.target.value)} placeholder="e.g. Anna University"/>
              </div>

              <div className="form-group">
                <label className="form-label">Institution Address <span className="required">*</span></label>
                <p className="field-hint-inline">Full address — building, street, area (no abbreviations)</p>
                <textarea className={`form-input${touched.collegeAddress&&errors.collegeAddress?' input-error':''}`}
                  rows={3} value={form.collegeAddress}
                  onChange={e=>set('collegeAddress',e.target.value)} onBlur={()=>blur('collegeAddress')}
                  placeholder="e.g. 100 Feet Road, Vadapalani, Chennai"/>
                <FE err={touched.collegeAddress&&errors.collegeAddress}/>
              </div>

              <div className="form-grid-2">
                <FS label="State" required value={form.collegeState}
                  onChange={e=>{set('collegeState',e.target.value);set('collegeCity','');}}
                  error={touched.collegeState&&errors.collegeState}>
                  <option value="">Select State</option>
                  {STATES.map(s=><option key={s} value={s}>{s}</option>)}
                </FS>
                <FS label="District / City" required value={form.collegeCity}
                  onChange={e=>set('collegeCity',e.target.value)}
                  error={touched.collegeCity&&errors.collegeCity}>
                  <option value="">{form.collegeState?'Select District':'Select state first'}</option>
                  {districts.map(d=><option key={d} value={d}>{d}</option>)}
                </FS>
              </div>

              <div className="form-grid-3">
                <FI label="PIN Code" required value={form.collegePincode}
                  onChange={e=>set('collegePincode',e.target.value.replace(/\D/,'').slice(0,6))}
                  onBlur={()=>blur('collegePincode')} error={touched.collegePincode&&errors.collegePincode}
                  placeholder="600001" maxLength={6} inputMode="numeric"/>
                <PhF label="Phone" required value={form.collegePhone}
                  onChange={v=>set('collegePhone',v)} onBlur={()=>blur('collegePhone')}
                  error={touched.collegePhone&&errors.collegePhone}/>
                <FI label="Email" required type="email" value={form.collegeEmail}
                  onChange={e=>set('collegeEmail',e.target.value)} onBlur={()=>blur('collegeEmail')}
                  error={touched.collegeEmail&&errors.collegeEmail} placeholder="admin@college.edu.in"/>
              </div>

              <div className="form-grid-2">
                <FI label="Website" required value={form.collegeWebsite}
                  onChange={e=>set('collegeWebsite',e.target.value)} onBlur={()=>blur('collegeWebsite')}
                  error={touched.collegeWebsite&&errors.collegeWebsite} placeholder="www.college.edu.in"/>
                <FI label="Year of Establishment" required value={form.yearOfEstablishment}
                  onChange={e=>set('yearOfEstablishment',e.target.value.replace(/\D/,'').slice(0,4))}
                  onBlur={()=>blur('yearOfEstablishment')} error={touched.yearOfEstablishment&&errors.yearOfEstablishment}
                  placeholder="1985" maxLength={4} inputMode="numeric"/>
              </div>

              <div className="form-grid-3">
                <FS label="NAAC Grade" required value={form.naacGrade}
                  onChange={e=>set('naacGrade',e.target.value)} error={touched.naacGrade&&errors.naacGrade}>
                  <option value="">Select Grade</option>
                  {['A++','A+','A','B++','B+','B','C','Not Accredited'].map(g=><option key={g} value={g}>{g}</option>)}
                </FS>
                <FS label="NBA Accredited" required value={form.nbaAccredited} onChange={e=>set('nbaAccredited',e.target.value)}>
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </FS>
                <FI label="Total Students" required value={form.totalStudents}
                  onChange={e=>set('totalStudents',e.target.value.replace(/\D/,''))}
                  onBlur={()=>blur('totalStudents')} error={touched.totalStudents&&errors.totalStudents}
                  placeholder="4500" inputMode="numeric"/>
              </div>
            </div>
          )}

          {/* ── STEP 2 ── */}
          {step===2&&(
            <div className="form-step fade-in">
              <div className="section-divider"><div className="icon">
  <User size={22} />
</div><h3>HOD / Department Contact</h3></div>
              <div className="form-grid-2">
                <FI label="HOD / Coordinator Name" required value={form.hodName}
                  onChange={e=>set('hodName',e.target.value)} onBlur={()=>blur('hodName')}
                  error={touched.hodName&&errors.hodName} placeholder="Dr. / Prof. Full Name"/>
                <FI label="HOD Designation" required value={form.hodDesignation}
                  onChange={e=>set('hodDesignation',e.target.value)} onBlur={()=>blur('hodDesignation')}
                  error={touched.hodDesignation&&errors.hodDesignation} placeholder="Head of Department"/>
              </div>
              <div className="form-grid-2">
<PhF label="HOD Phone" required value={form.hodPhone}                  onChange={v=>set('hodPhone',v)} onBlur={()=>blur('hodPhone')}
                  error={touched.hodPhone&&errors.hodPhone}/>
                <FI label="HOD Email" required type="email" value={form.hodEmail}
                  onChange={e=>set('hodEmail',e.target.value)} onBlur={()=>blur('hodEmail')}
                  error={touched.hodEmail&&errors.hodEmail} placeholder="hod@college.edu.in"/>
              </div>

              <div className="section-divider"><div className="icon">
  <School size={22} />
</div><h3>Principal / Director</h3></div>
              <div className="form-grid-2">
                <FI label="Name" required value={form.principalName}
                  onChange={e=>set('principalName',e.target.value)} onBlur={()=>blur('principalName')}
                  error={touched.principalName&&errors.principalName} placeholder="Dr. Full Name"/>
                <FI label="Email" required type="email" value={form.principalEmail}
                  onChange={e=>set('principalEmail',e.target.value)} onBlur={()=>blur('principalEmail')}
                  error={touched.principalEmail&&errors.principalEmail} placeholder="principal@college.edu.in"/>
              </div>
<PhF label="Phone" required value={form.principalPhone}                onChange={v=>set('principalPhone',v)} onBlur={()=>blur('principalPhone')}
                error={touched.principalPhone&&errors.principalPhone}/>

              <div className="section-divider"><div className="icon">
  <PenTool size={22} />
</div><h3>Authorized Signatory</h3></div>
              <div className="form-grid-2">
                <FI label="Full Name" required value={form.authorizedSignatory}
                  onChange={e=>set('authorizedSignatory',e.target.value)} onBlur={()=>blur('authorizedSignatory')}
                  error={touched.authorizedSignatory&&errors.authorizedSignatory} placeholder="Signing authority name"/>
                <FI label="Designation" required value={form.signatoryDesignation}
                  onChange={e=>set('signatoryDesignation',e.target.value)} onBlur={()=>blur('signatoryDesignation')}
                  error={touched.signatoryDesignation&&errors.signatoryDesignation} placeholder="Principal / Director"/>
              </div>
              <div className="confidential-notice">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span>All personal information is collected solely for MOU documentation and kept strictly confidential.</span>
              </div>
            </div>
          )}

          {/* ── STEP 3 ── */}
          {step===3&&(
            <div className="form-step fade-in">
              <div className="section-divider"><div className="icon">
  <ClipboardList size={22} />
</div><h3>MOU Terms & Scope</h3></div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Commencement Date <span className="required">*</span></label>
                  <input type="date" className={`form-input${errors.mouDate?' input-error':''}`}
                    value={form.mouDate} min={new Date().toISOString().split('T')[0]}
                    onChange={e=>{set('mouDate',e.target.value);setErrors(er=>({...er,mouDate:''}));}}/>
                  <FE err={errors.mouDate}/>
                </div>
                <div className="form-group">
                  <label className="form-label">Duration</label>
                  <select className="form-select" value={form.duration} onChange={e=>set('duration',e.target.value)}>
                    {['1 Year','2 Years','3 Years','5 Years','Other'].map(d=>(
                      <option key={d} value={d.toLowerCase().replace(' ','').startsWith('other')?'other':d.split(' ')[0]}>{d}</option>
                    ))}
                  </select>
                  {form.duration==='other'&&(
                    <input className={`form-input${errors.durationOther?' input-error':''}`}
                      style={{marginTop:'0.5rem'}}
                      value={form.durationOther}
                      onChange={e=>set('durationOther',e.target.value)}
                      placeholder="Specify duration (e.g. 18 months, 4 years)"/>
                  )}
                  <FE err={errors.durationOther}/>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Areas of Collaboration <span className="required">*</span></label>
                <p className="field-hint-inline">Select all applicable — minimum 1 required</p>
                <div className="purpose-grid">
                  {MOU_PURPOSES.map(p=>(
                    <button key={p} type="button"
                      className={`purpose-chip${form.mouPurpose.includes(p)?' selected':''}`}
                      onClick={()=>togglePurpose(p)}>
                      {form.mouPurpose.includes(p)&&<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                      {p}
                    </button>
                  ))}
                </div>
                <FE err={errors._purpose}/>
              </div>

              <div className="form-group">
                <label className="form-label">Additional Clauses</label>
                <textarea className="form-input" rows={3} value={form.additionalClauses}
                  onChange={e=>set('additionalClauses',e.target.value)} placeholder="Any special terms or conditions..."/>
              </div>

              <div className="mou-preview-card">
                <h4 className="summary-title">
  <FileText size={18} />
  MOU Summary Preview
</h4>

                <table className="preview-table"><tbody>
                  <tr><td>Institution</td><td>{form.collegeName||'—'}</td></tr>
                  <tr><td>Department</td><td>{form.departmentName||'—'}</td></tr>
                  <tr><td>Second Party</td><td>Xyzon Innovations Pvt. Ltd.</td></tr>
                  <tr><td>Duration</td><td>{form.duration==='other'?form.durationOther:form.duration+' Year(s)'}</td></tr>
                  <tr><td>Scope</td><td>{form.mouPurpose.length>0?form.mouPurpose.join(', '):'—'}</td></tr>
                </tbody></table>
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
                  <p>Add one or more witnesses to validate the MOU. Their details and signature space will appear on the document. Click "Add Witness" to add each witness.</p>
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
              {form.witnesses.length===0&&(
                <p className="no-witness-note">No witnesses added yet. You can proceed without witnesses or click above to add.</p>
              )}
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
                  <h4>Institution Details</h4>
                  {[['College',form.collegeName],['Dept',form.departmentName],
                    ['District',[form.collegeCity,form.collegeState].filter(Boolean).join(', ')],
                    ['PIN',form.collegePincode],['Phone','+91 '+form.collegePhone],
                    ['Email',form.collegeEmail],['Website',form.collegeWebsite],
                    ['NAAC',form.naacGrade],['Est.',form.yearOfEstablishment],
                    ['Students',form.totalStudents]
                  ].map(([l,v])=><div key={l} className="review-row"><span>{l}</span><strong>{v||'—'}</strong></div>)}
                </div>
                <div className="review-section">
                  <h4>Contacts & Terms</h4>
                  {[['HOD',form.hodName],['Principal',form.principalName],
                    ['Signatory',form.authorizedSignatory],
                    ['Duration',form.duration==='other'?form.durationOther:form.duration+' Yr(s)'],
                    ['Scope',form.mouPurpose.length+' areas'],
                    ['Witnesses',form.witnesses.length>0?form.witnesses.map(w=>w.name).join(', '):'None']
                  ].map(([l,v])=><div key={l} className="review-row"><span>{l}</span><strong>{v||'—'}</strong></div>)}
                </div>
              </div>

              <div className="section-divider" style={{marginTop:'2rem'}}><div className="icon">
  <PenTool size={22} />
</div><h3>Authorized Signature <span className="required">*</span></h3></div>
              <div className="sig-info-box">
                <p>Choose to draw your signature or upload a signature image. This will be embedded in the MOU PDF.</p>
              </div>
              <SignaturePad label={`Signature of ${form.authorizedSignatory||'Authorized Signatory'}`}
                value={form.partySignature}
                onChange={val=>{set('partySignature',val);setErrors(e=>({...e,_sig:''}));}}/>
              <FE err={errors._sig}/>

              <div className="final-declaration">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <p>I declare that all information provided is true and accurate. I am duly authorized by <strong>{form.collegeName||'my institution'}</strong> to enter into this MOU with Xyzon Innovations Pvt. Ltd.</p>
              </div>
            </div>
          )}

          <div className="form-nav">
            {step>1&&(
              <button type="button" className="btn-secondary" onClick={prev}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
                Back
              </button>
            )}
            <div className="step-progress-text">Step {step} of {TOTAL_STEPS}</div>
            {step<TOTAL_STEPS
              ?<button type="button" className="btn-primary" onClick={next}>
                  Save & Continue
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </button>
              :<button type="button" className="btn-primary btn-generate" onClick={handleSubmit} disabled={loading}>
                  {loading?<><div className="spinner"/>Generating PDF...</>
                    :<><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>Preview & Download MOU</>}
                </button>}
          </div>
        </div>
      </div>
    </div>
  );
}
