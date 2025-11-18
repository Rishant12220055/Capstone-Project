import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Dashboard.css';

interface Stats {
  totalCandidates: number;
  activeJobs: number;
  shortlisted: number;
  interviewed: number;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    totalCandidates: 0,
    activeJobs: 0,
    shortlisted: 0,
    interviewed: 0,
  });
  const [recentCandidates, setRecentCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [candidates, jobs] = await Promise.all([
        window.electronAPI.candidate.getAll(),
        window.electronAPI.jobDescription.getAll(),
      ]);

      setStats({
        totalCandidates: candidates.length,
        activeJobs: jobs.length,
        shortlisted: candidates.filter((c: any) => c.status === 'shortlisted').length,
        interviewed: candidates.filter((c: any) => c.status === 'interview').length,
      });

      setRecentCandidates(candidates.slice(0, 5));
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    const statusMap: { [key: string]: string } = {
      new: 'badge-info',
      screening: 'badge-warning',
      interview: 'badge-warning',
      shortlisted: 'badge-success',
      rejected: 'badge-danger',
      hired: 'badge-success',
    };
    return statusMap[status] || 'badge-secondary';
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p className="text-secondary">Welcome to Quick Screening</p>
        </div>
        <button className="btn btn-outline" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#dbeafe' }}>
            <span style={{ fontSize: '2rem' }}>👥</span>
          </div>
          <div className="stat-content">
            <p className="stat-label">Total Candidates</p>
            <p className="stat-value">{stats.totalCandidates}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fef3c7' }}>
            <span style={{ fontSize: '2rem' }}>📋</span>
          </div>
          <div className="stat-content">
            <p className="stat-label">Active Jobs</p>
            <p className="stat-value">{stats.activeJobs}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#d1fae5' }}>
            <span style={{ fontSize: '2rem' }}>✅</span>
          </div>
          <div className="stat-content">
            <p className="stat-label">Shortlisted</p>
            <p className="stat-value">{stats.shortlisted}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#e0e7ff' }}>
            <span style={{ fontSize: '2rem' }}>🎤</span>
          </div>
          <div className="stat-content">
            <p className="stat-label">Interviewed</p>
            <p className="stat-value">{stats.interviewed}</p>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="dashboard-section">
          <div className="section-header">
            <h2>Recent Candidates</h2>
            <Link to="/recruiter/candidates" className="btn btn-outline">View All</Link>
          </div>
          
          {recentCandidates.length === 0 ? (
            <div className="empty-state">
              <p>No candidates yet</p>
              <Link to="/recruiter/candidates" className="btn btn-primary mt-4">Add First Candidate</Link>
            </div>
          ) : (
            <div className="candidates-table-container">
              <table className="candidates-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Position</th>
                    <th>Status</th>
                    <th>Overall Score</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCandidates.map((candidate) => (
                    <tr key={candidate.id}>
                      <td>{candidate.name}</td>
                      <td>{candidate.email}</td>
                      <td>{candidate.appliedPosition || '-'}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(candidate.status)}`}>
                          {candidate.status}
                        </span>
                      </td>
                      <td>
                        {candidate.overallScore ? (
                          <span className="score-badge">{candidate.overallScore}/100</span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>
                        <Link to={`/recruiter/candidates/${candidate.id}`} className="btn-link">
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="dashboard-section">
          <div className="section-header">
            <h2>Quick Actions</h2>
          </div>
          
          <div className="quick-actions">
            <Link to="/recruiter/candidates" className="action-card">
              <span className="action-icon">➕</span>
              <h3>Add Candidate</h3>
              <p>Upload resume and start screening</p>
            </Link>
            
            <Link to="/recruiter/job-descriptions" className="action-card">
              <span className="action-icon">📝</span>
              <h3>Create Job Description</h3>
              <p>Define requirements for a new role</p>
            </Link>
            
            <div className="action-card disabled">
              <span className="action-icon">🎥</span>
              <h3>Schedule Interview</h3>
              <p>Coming in Phase 2</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
