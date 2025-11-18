import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const JobDescriptionDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState<any>(null);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadJobDetails();
  }, [id]);

  const loadJobDetails = async () => {
    try {
      // Load job description
      const jobData = await window.electronAPI.jobDescription.getById(id!);
      setJob(jobData);

      // Load candidates who applied for this job
      const allCandidates = await window.electronAPI.candidate.getAll();
      const matchedCandidates = allCandidates.filter((c: any) => 
        String(c.jobDescriptionId) === String(id!)
      );
      setCandidates(matchedCandidates);
    } catch (error) {
      console.error('Error loading job details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="page-loading"><div className="spinner"></div></div>;
  }

  if (!job) {
    return (
      <div style={{ padding: '2rem' }}>
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <h2>Job Description Not Found</h2>
          <p className="text-secondary">The job description you're looking for doesn't exist.</p>
          <button className="btn btn-primary" onClick={() => navigate('/recruiter/job-descriptions')}>
            ← Back to Job Descriptions
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <button className="btn btn-outline" onClick={() => navigate('/recruiter/job-descriptions')}>
          ← Back to Job Descriptions
        </button>
      </div>

      {/* Job Header */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
          <div>
            <h1 style={{ marginBottom: '0.5rem' }}>{job.title}</h1>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              {job.department && (
                <span className="badge badge-secondary">📁 {job.department}</span>
              )}
              {job.location && (
                <span className="badge badge-secondary">📍 {job.location}</span>
              )}
              {job.employmentType && (
                <span className="badge badge-secondary">💼 {job.employmentType}</span>
              )}
              {job.experienceLevel && (
                <span className="badge badge-secondary">⭐ {job.experienceLevel}</span>
              )}
            </div>
          </div>
          <span className={`badge ${job.status === 'active' ? 'badge-success' : 'badge-secondary'}`}>
            {job.status || 'active'}
          </span>
        </div>

        {job.salary && (
          <div style={{ marginTop: '1rem' }}>
            <strong>Salary:</strong> <span className="text-secondary">{job.salary}</span>
          </div>
        )}
      </div>

      {/* Job Description */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h3>Job Description</h3>
        <p style={{ whiteSpace: 'pre-wrap', marginTop: '1rem' }}>{job.description}</p>
      </div>

      {/* Responsibilities */}
      {job.responsibilities && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3>Key Responsibilities</h3>
          <p style={{ whiteSpace: 'pre-wrap', marginTop: '1rem' }}>{job.responsibilities}</p>
        </div>
      )}

      {/* Required Skills */}
      {job.requiredSkills && job.requiredSkills.length > 0 && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3>Required Skills</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
            {job.requiredSkills.map((skill: string, idx: number) => (
              <span key={idx} className="badge badge-primary">{skill}</span>
            ))}
          </div>
        </div>
      )}

      {/* Preferred Skills */}
      {job.preferredSkills && job.preferredSkills.length > 0 && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3>Preferred Skills</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
            {job.preferredSkills.map((skill: string, idx: number) => (
              <span key={idx} className="badge badge-info">{skill}</span>
            ))}
          </div>
        </div>
      )}

      {/* Matched Candidates */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3>Matched Candidates ({candidates.length})</h3>
          {candidates.length > 0 && (
            <button
              className="btn btn-outline"
              onClick={async () => {
                try {
                  const ids = candidates.map(c => c.id);
                  await window.electronAPI.interview.createBulk(ids, Number(id));
                  alert('Interviews scheduled for all matched candidates.');
                } catch (e) {
                  console.error(e);
                  alert('Failed to schedule interviews in bulk.');
                }
              }}
            >
              Schedule Interviews (All)
            </button>
          )}
        </div>

        {candidates.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', background: '#f8fafc', borderRadius: '8px' }}>
            <span style={{ fontSize: '3rem' }}>👥</span>
            <p className="text-secondary" style={{ marginTop: '1rem' }}>No candidates have applied yet</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Skills Match</th>
                  <th>Overall Score</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((candidate) => (
                  <tr key={candidate.id}>
                    <td><strong>{candidate.name}</strong></td>
                    <td className="text-secondary">{candidate.email}</td>
                    <td>
                      {candidate.skillMatchScore ? (
                        <span className="badge badge-info">{candidate.skillMatchScore.toFixed(1)}/100</span>
                      ) : (
                        <span className="text-secondary">-</span>
                      )}
                    </td>
                    <td>
                      {candidate.overallScore ? (
                        <span className="badge badge-primary">{candidate.overallScore.toFixed(1)}/100</span>
                      ) : (
                        <span className="text-secondary">-</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${
                        candidate.status === 'shortlisted' ? 'badge-success' :
                        candidate.status === 'rejected' ? 'badge-danger' :
                        candidate.status === 'interview' ? 'badge-warning' :
                        'badge-secondary'
                      }`}>
                        {candidate.status}
                      </span>
                    </td>
                    <td>
                      <button 
                        className="btn btn-sm btn-outline"
                        onClick={() => navigate(`/recruiter/candidates/${candidate.id}`)}
                      >
                        View Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default JobDescriptionDetail;
