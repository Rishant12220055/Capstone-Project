import React, { useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import './Layout.css';

const Layout: React.FC = () => {
  const location = useLocation();
  console.log('Layout rendering, pathname:', location.pathname);
  
  useEffect(() => {
    console.log('Layout pathname changed to:', location.pathname);
  }, [location.pathname]);

  const isActive = (path: string) => {
    return location.pathname.startsWith(path);
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1 className="app-title">⚡ Quick Screening</h1>
          <p className="app-subtitle">AI-Powered Recruitment</p>
        </div>
        
        <nav className="nav">
          <Link 
            to="/recruiter/dashboard" 
            className={`nav-item ${isActive('/recruiter/dashboard') ? 'active' : ''}`}
          >
            <span className="nav-icon">📊</span>
            <span>Dashboard</span>
          </Link>
          
          <Link 
            to="/recruiter/candidates" 
            className={`nav-item ${isActive('/recruiter/candidates') ? 'active' : ''}`}
          >
            <span className="nav-icon">👥</span>
            <span>Candidates</span>
          </Link>
          
          <Link 
            to="/recruiter/job-descriptions" 
            className={`nav-item ${isActive('/recruiter/job-descriptions') ? 'active' : ''}`}
          >
            <span className="nav-icon">📋</span>
            <span>Job Descriptions</span>
          </Link>

          <Link 
            to="/recruiter/interviews" 
            className={`nav-item ${isActive('/recruiter/interviews') ? 'active' : ''}`}
          >
            <span className="nav-icon">🎥</span>
            <span>Interviews</span>
          </Link>
          
          <div className="nav-divider"></div>
          
          <Link 
            to="/recruiter/settings" 
            className={`nav-item ${isActive('/recruiter/settings') ? 'active' : ''}`}
          >
            <span className="nav-icon">⚙️</span>
            <span>Settings</span>
          </Link>
        </nav>
        
        <div className="sidebar-footer">
          <p className="version">Version 1.0.0 (MVP)</p>
          <p className="phase-badge">Phase 1: Resume Intelligence</p>
        </div>
      </aside>
      
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
