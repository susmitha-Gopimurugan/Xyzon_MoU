// This file delegates to Python for high-quality reportlab PDF generation
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

module.exports = { generateAcademicPDF, generateCompanyPDF };

function generateAcademicPDF(data, outputPath) {
  const jsonPath = '/tmp/academic_data.json';
  fs.writeFileSync(jsonPath, JSON.stringify(data));
  execSync(`python3 ${path.join(__dirname, 'gen_academic.py')} "${jsonPath}" "${outputPath}"`);
}

function generateCompanyPDF(data, outputPath) {
  const jsonPath = '/tmp/company_data.json';
  fs.writeFileSync(jsonPath, JSON.stringify(data));
  execSync(`python3 ${path.join(__dirname, 'gen_company.py')} "${jsonPath}" "${outputPath}"`);
}
