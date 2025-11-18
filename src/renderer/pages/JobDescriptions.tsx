import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const JobDescriptions: React.FC = () => {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    try {
      const data = await window.electronAPI.jobDescription.getAll();
      setJobs(data);
    } catch (error) {
      console.error('Error loading jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="page-loading"><div className="spinner"></div></div>;
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>
      <div className="page-header" style={{ marginBottom: '2rem' }}>
        <div>
          <h1>Job Descriptions</h1>
          <p className="text-secondary">Manage job requirements and role definitions</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          ➕ Create Job Description
        </button>
      </div>

      {jobs.length === 0 ? (
        <div className="card empty-state" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <span style={{ fontSize: '4rem' }}>📋</span>
          <h2>No job descriptions yet</h2>
          <p>Create your first job description to start matching candidates</p>
          <button className="btn btn-primary mt-4" onClick={() => setShowModal(true)}>
            Create First JD
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2" style={{ gap: '1.5rem' }}>
          {jobs.map((job) => (
            <div key={job.id} className="card">
              <h3>{job.title}</h3>
              <p className="text-secondary" style={{ fontSize: '0.875rem', marginBottom: '1rem' }}>
                {job.description.substring(0, 150)}...
              </p>
              <div style={{ marginBottom: '1rem' }}>
                <strong style={{ fontSize: '0.875rem' }}>Required Skills:</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                  {job.requiredSkills?.slice(0, 5).map((skill: string, idx: number) => (
                    <span key={idx} className="badge badge-info">{skill}</span>
                  ))}
                  {job.requiredSkills?.length > 5 && (
                    <span className="badge badge-secondary">+{job.requiredSkills.length - 5} more</span>
                  )}
                </div>
              </div>
              <Link to={`/recruiter/job-descriptions/${job.id}`} className="btn btn-outline">
                View Details
              </Link>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Create Job Description</h2>
            <p className="text-secondary">Full job description creation form coming soon...</p>
            <div className="modal-actions" style={{ marginTop: '2rem' }}>
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobDescriptions;
