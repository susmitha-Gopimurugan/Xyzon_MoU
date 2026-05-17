import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import AcademicAdvantages from './pages/AcademicAdvantages';
import CompanyAdvantages from './pages/CompanyAdvantages';
import AcademicMOUForm from './pages/AcademicMOUForm';
import CompanyMOUForm from './pages/CompanyMOUForm';
import SuccessPage from './pages/SuccessPage';
import MOUPreview    from './pages/MOUPreview';
import PreviewPdf    from './pages/MOUPreviewPdf';
import './App.css';
import PrivacyPolicyModal from './pages/PrivacyPolicyModal';

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="App">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/partner/academic" element={<AcademicAdvantages />} />
          <Route path="/partner/company" element={<CompanyAdvantages />} />
          <Route path="/partner/academic/form" element={<AcademicMOUForm />} />
          <Route path="/partner/company/form" element={<CompanyMOUForm />} />
          <Route path="/preview"        element={<MOUPreview />} />
          <Route path="/preview/pdf"    element={<PreviewPdf />} />
          <Route path="/success"        element={<SuccessPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyModal />} />
          <Route path="/success" element={<SuccessPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
