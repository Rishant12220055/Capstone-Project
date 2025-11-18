import React, { useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Candidates from './pages/Candidates';
import CandidateDetail from './pages/CandidateDetail';
import JobDescriptions from './pages/JobDescriptions';
import JobDescriptionDetail from './pages/JobDescriptionDetail';
import Interview from './pages/Interview';
import Settings from './pages/Settings';
import Login from './pages/Login';
import CandidateDashboard from './pages/candidate/CandidateDashboard';
import CVUpload from './pages/candidate/CVUpload';
import JobListings from './pages/candidate/JobListings';
import JobDetail from './pages/candidate/JobDetail';
import MyApplication from './pages/candidate/MyApplication';
import Interviews from './pages/Interviews';

// Wrapper components for debugging
const CandidateDetailWrapper: React.FC = () => {
  console.log('CandidateDetailWrapper rendering');
  return <CandidateDetail />;
};

const App: React.FC = () => {
  console.log('App component rendering');
  
  useEffect(() => {
    // Hide loading screen once React has mounted
    const loading = document.getElementById('loading');
    if (loading) {
      console.log('Hiding loading screen');
      loading.style.display = 'none';
    }
  }, []);
  
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#f8fafc' }}>
      <Router>
        <Routes>
          {/* Login Page */}
          <Route path="/" element={<Login />} />
          
          {/* Candidate Routes */}
          <Route path="/candidate/dashboard" element={<CandidateDashboard />} />
          <Route path="/candidate/cv-upload" element={<CVUpload />} />
          <Route path="/candidate/jobs" element={<JobListings />} />
          <Route path="/candidate/jobs/:id" element={<JobDetail />} />
          <Route path="/candidate/my-application" element={<MyApplication />} />
          <Route path="/candidate/interview/:candidateId" element={<Interview />} />
          
          {/* Recruiter Routes (with Layout) */}
          <Route path="/recruiter" element={<Layout />}>
            <Route index element={<Navigate to="/recruiter/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="candidates" element={<Candidates />} />
            <Route path="candidates/:id" element={<CandidateDetailWrapper />} />
            <Route path="job-descriptions" element={<JobDescriptions />} />
            <Route path="job-descriptions/:id" element={<JobDescriptionDetail />} />
            <Route path="interviews" element={<Interviews />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </Router>
    </div>
  );
};

export default App;
