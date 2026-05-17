const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { v4: uuidv4 } = require('uuid');

// Cross-platform temp dir: C:\Users\...\AppData\Local\Temp on Windows, /tmp on Linux/Mac
const TMP = os.tmpdir();

function quotePath(p) {
  // Double-quote and escape backslashes so Windows shell handles spaces/backslashes correctly
  return `"${p.replace(/\\/g, '/') }"`;
}

function detectPythonCommand() {
  const candidates = process.platform === 'win32'
    ? ['py -3', 'python', 'python3']
    : ['python3', 'python'];

  for (const candidate of candidates) {
    try {
      execSync(`${candidate} --version`, { stdio: 'ignore' });
      return candidate;
    } catch (_err) {
      continue;
    }
  }
  return null;
}

async function generateAcademicMOU(req, res) {
  const id      = uuidv4();
  const tmpJson = path.join(TMP, `academic_${id}.json`);
  const tmpPdf  = path.join(TMP, `academic_${id}.pdf`);

  try {
    fs.writeFileSync(tmpJson, JSON.stringify(req.body, null, 2), 'utf8');

    const pythonCmd = detectPythonCommand();
    if (!pythonCmd) {
      throw new Error('Python runtime not found. Install Python 3 and ensure `python` or `py` is on PATH.');
    }

    const script = path.join(__dirname, 'gen_academic.py');
    const cmd    = `${pythonCmd} ${quotePath(script)} ${quotePath(tmpJson)} ${quotePath(tmpPdf)}`;

    execSync(cmd, { timeout: 60000, stdio: 'pipe' });

    const pdfBuf = fs.readFileSync(tmpPdf);

    try { fs.unlinkSync(tmpJson); } catch (_) {}
    try { fs.unlinkSync(tmpPdf);  } catch (_) {}

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="Xyzon_Academic_MOU.pdf"');
    res.send(pdfBuf);

  } catch (err) {
    try { fs.unlinkSync(tmpJson); } catch (_) {}
    try { fs.unlinkSync(tmpPdf);  } catch (_) {}
    const details = err.stderr ? err.stderr.toString() : err.message;
    console.error('Academic MOU error:', details);
    res.status(500).json({
      error: 'Failed to generate Academic MOU',
      details,
      hint: 'Ensure Python is installed and run: pip install reportlab'
    });
  }
}

async function generateCompanyMOU(req, res) {
  const id      = uuidv4();
  const tmpJson = path.join(TMP, `company_${id}.json`);
  const tmpPdf  = path.join(TMP, `company_${id}.pdf`);

  try {
    fs.writeFileSync(tmpJson, JSON.stringify(req.body, null, 2), 'utf8');

    const pythonCmd = detectPythonCommand();
    if (!pythonCmd) {
      throw new Error('Python runtime not found. Install Python 3 and ensure `python` or `py` is on PATH.');
    }

    const script = path.join(__dirname, 'gen_company.py');
    const cmd    = `${pythonCmd} ${quotePath(script)} ${quotePath(tmpJson)} ${quotePath(tmpPdf)}`;

    execSync(cmd, { timeout: 60000, stdio: 'pipe' });

    const pdfBuf = fs.readFileSync(tmpPdf);

    try { fs.unlinkSync(tmpJson); } catch (_) {}
    try { fs.unlinkSync(tmpPdf);  } catch (_) {}

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="Xyzon_Company_Agreement.pdf"');
    res.send(pdfBuf);

  } catch (err) {
    try { fs.unlinkSync(tmpJson); } catch (_) {}
    try { fs.unlinkSync(tmpPdf);  } catch (_) {}
    const details = err.stderr ? err.stderr.toString() : err.message;
    console.error('Company MOU error:', details);
    res.status(500).json({
      error: 'Failed to generate Company Agreement',
      details,
      hint: 'Ensure Python is installed and run: pip install reportlab'
    });
  }
}

module.exports = { generateAcademicMOU, generateCompanyMOU };
