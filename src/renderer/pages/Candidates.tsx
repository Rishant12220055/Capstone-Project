import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './Candidates.css';

const Candidates: React.FC = () => {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    appliedPosition: '',
  });

  useEffect(() => {
    loadCandidates();
  }, []);

  const loadCandidates = async () => {
    try {
      const data = await window.electronAPI.candidate.getAll();
      setCandidates(data);
    } catch (error) {
      console.error('Error loading candidates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await window.electronAPI.candidate.create(formData);
      setShowAddModal(false);
      setFormData({ name: '', email: '', phone: '', appliedPosition: '' });
      loadCandidates();
    } catch (error) {
      console.error('Error creating candidate:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: { [key: string]: string } = {
      new: 'badge-info',
      screening: 'badge-warning',
      interview: 'badge-warning',
      shortlisted: 'badge-success',
      rejected: 'badge-danger',
      hired: 'badge-success',
    };
    return badges[status] || 'badge-secondary';
  };

  if (loading) {
    return <div className="page-loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="candidates-page">
      <div className="page-header">
        <div>
          <h1>Candidates</h1>
          <p className="text-secondary">Manage and evaluate candidate applications</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          ➕ Add Candidate
        </button>
      </div>

      {candidates.length === 0 ? (
        <div className="empty-state card">
          <span style={{ fontSize: '4rem' }}>👥</span>
          <h2>No candidates yet</h2>
          <p>Start by adding your first candidate</p>
          <button className="btn btn-primary mt-4" onClick={() => setShowAddModal(true)}>
            Add First Candidate
          </button>
        </div>
      ) : (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Position</th>
                <th>Status</th>
                <th>Resume Score</th>
                <th>Overall Score</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((candidate) => (
                <tr key={candidate.id}>
                  <td><strong>{candidate.name}</strong></td>
                  <td>{candidate.email}</td>
                  <td>{candidate.appliedPosition || '-'}</td>
                  <td>
                    <span className={`badge ${getStatusBadge(candidate.status)}`}>
                      {candidate.status}
                    </span>
                  </td>
                  <td>
                    {candidate.resumeScore ? (
                      <span className="score">{candidate.resumeScore}/100</span>
                    ) : '-'}
                  </td>
                  <td>
                    {candidate.overallScore ? (
                      <span className="score">{candidate.overallScore}/100</span>
                    ) : '-'}
                  </td>
                  <td>
                    <Link to={`/recruiter/candidates/${candidate.id}`} className="btn btn-sm btn-outline">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Add New Candidate</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Applied Position</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.appliedPosition}
                  onChange={(e) => setFormData({ ...formData, appliedPosition: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Candidate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Candidates;
