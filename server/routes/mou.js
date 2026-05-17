const express = require('express');
const router = express.Router();
const { generateAcademicMOU, generateCompanyMOU } = require('../controllers/mouController');

router.post('/academic', generateAcademicMOU);
router.post('/company', generateCompanyMOU);

module.exports = router;
