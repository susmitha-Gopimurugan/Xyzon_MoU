# Xyzon Innovations — MOU Portal

A full-stack MERN application for generating Academic and Corporate MOU PDFs with Xyzon branding.

---

## ⚠️ PREREQUISITES (Install These First)

### 1. Node.js (v16 or above)
Download from: https://nodejs.org/

### 2. Python (v3.8 or above)
Download from: https://www.python.org/downloads/
- ✅ During install on Windows, check **"Add Python to PATH"**

### 3. ReportLab (Python PDF library)
Open a terminal / command prompt and run:
```
pip install reportlab
```

---

## 🚀 HOW TO RUN

### Step 1 — Install server dependencies
```
cd server
npm install
```

### Step 2 — Install client dependencies
```
cd client
npm install
```

### Step 3 — Start the server (keep this terminal open)
```
cd server
npm start
```
Server runs on: http://localhost:5000

### Step 4 — Start the client (open a NEW terminal)
```
cd client
npm start
```
App opens at: http://localhost:3000

---

## 🛠️ TROUBLESHOOTING

### "python is not recognized" error (Windows)
- Make sure Python is installed with **"Add to PATH"** checked.
- Try running `py` instead of `python`. If `py` works, open `server/controllers/mouController.js` and change:
  ```js
  const PYTHON = process.platform === 'win32' ? 'python' : 'python3';
  ```
  to:
  ```js
  const PYTHON = process.platform === 'win32' ? 'py' : 'python3';
  ```

### "No module named reportlab" error
Run: `pip install reportlab`  
Or: `pip3 install reportlab`  
Or: `python -m pip install reportlab`

### Port already in use
Change the port in `server/index.js`:  `const PORT = 5001;`  
And in `client/package.json`:  `"proxy": "http://localhost:5001"`

---

## 📂 PROJECT STRUCTURE

```
xyzon-mou/
├── client/                          ← React frontend
│   ├── public/index.html
│   └── src/
│       ├── App.js                   ← Routes
│       ├── components/
│       │   ├── Navbar.js/css        ← Xyzon navbar with Partner dropdown
│       │   ├── MOUAdvantages.js/css ← Benefits page + agreement checkbox
│       │   └── SignaturePad.js/css  ← Digital signature canvas
│       └── pages/
│           ├── Home.js/css          ← Landing page
│           ├── AcademicAdvantages.js  ← Benefits page for Academic
│           ├── CompanyAdvantages.js   ← Benefits page for Company
│           ├── AcademicMOUForm.js   ← 4-step Academic form with validation
│           ├── CompanyMOUForm.js    ← 4-step Company form with validation
│           └── MOUForm.css
│
└── server/                          ← Express backend
    ├── index.js
    ├── routes/mou.js
    └── controllers/
        ├── mouController.js         ← API endpoints (cross-platform)
        ├── gen_academic.py          ← Academic MOU PDF generator (ReportLab)
        └── gen_company.py           ← Company Agreement PDF generator (ReportLab)
```

---

## 🔄 USER FLOW

```
Home Page
  └─ Navbar → "Partner With Us"
        ├─ Academic → Benefits page → ✅ Agree checkbox → Proceed
        │     └─ 4-step Form (Institution / Contacts / Terms / Sign)
        │           └─ "Submit & Download MOU" → PDF auto-downloaded
        │
        └─ Company → Benefits page → ✅ Agree checkbox → Proceed
              └─ 4-step Form (Company / Contacts & Bank / Scope / Sign)
                    └─ "Submit & Download Agreement" → PDF auto-downloaded
```

---

## ✅ FORM VALIDATION RULES

| Field | Rule |
|---|---|
| Phone | 10 digits, must start with 6–9 (Indian mobile) |
| Email | Valid email format |
| PIN Code | Exactly 6 digits |
| GST Number | 15-char format: `27AAAAA0000A1Z5` |
| PAN Number | 10-char format: `AAAAA0000A` |
| IFSC Code | 11-char format: `HDFC0001234` |
| Account No. | 9 to 18 digits only |
| Year | Valid 4-digit year |
| Duplicate phones | HOD phone ≠ institution phone |
| Signature | Must draw before submit |
| Collaboration scope | Minimum 1 area must be selected |

---

© 2025 Xyzon Innovations Private Limited | xyzon.in
