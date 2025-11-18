import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const JobDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [appliedToThisJob, setAppliedToThisJob] = useState(false);

  useEffect(() => {
    loadJobDetails();
    checkIfAlreadyApplied();
  }, [id]);

  const loadJobDetails = async () => {
    try {
      const jobData = await window.electronAPI.jobDescription.getById(id!);
      setJob(jobData);
      setLoading(false);
    } catch (error) {
      console.error('Error loading job details:', error);
      setLoading(false);
    }
  };

  const checkIfAlreadyApplied = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const userName = localStorage.getItem('fullName') || localStorage.getItem('userName');
      
      if (!userId || !userName) return;

      // Load all applications for this user
      const applications = await window.electronAPI.candidate.getApplicationsForUser(userId);
      const appliedHere = applications.some((a: any) => String(a.jobDescriptionId) === String(id));
      setAppliedToThisJob(appliedHere);
    } catch (error) {
      console.error('Error checking application status:', error);
    }
  };

  const handleApply = async () => {
    const userId = localStorage.getItem('userId');
    const fullName = localStorage.getItem('fullName') || 'Candidate';

    if (!userId) {
      alert('Please login to apply for jobs');
      navigate('/');
      return;
    }

    if (appliedToThisJob) {
      alert('You have already applied for this position!');
      return;
    }

    setApplying(true);
    try {
      // Create unique application ID for each job application
      const applicationId = `app-${userId}-${job.id}-${Date.now()}`;
      
      // Create a separate candidate/application record for each job
      const candidateData = {
        id: applicationId,
        name: fullName,
        email: `${applicationId}@application.com`, // Unique email for each application
        status: 'new',
        appliedPosition: job.title,
        jobDescriptionId: job.id.toString(),
        candidateUserId: userId,
      };

      await window.electronAPI.candidate.create(candidateData);
      setAppliedToThisJob(true);
      alert('Application submitted successfully! You will be contacted soon.');
    } catch (error) {
      console.error('Error applying for job:', error);
      alert('Failed to submit application. Please try again.');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p>Loading job details...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '2rem' }}>
        <div className="card">
          <h2>Job not found</h2>
          <button className="btn btn-primary" onClick={() => navigate('/candidate/jobs')}>
            ← Back to Jobs
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', height: '100vh', background: '#f8fafc', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        background: 'white',
        borderBottom: '1px solid #e2e8f0',
        padding: '1rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexShrink: 0
      }}>
        <button className="btn btn-outline" onClick={() => navigate('/candidate/jobs')}>
          ← Back to Jobs
        </button>
        <button className="btn btn-outline" onClick={() => navigate('/candidate/dashboard')}>
          Dashboard
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Job Header */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
            <div style={{ flex: 1 }}>
              <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{job.title}</h1>
              <p className="text-secondary" style={{ fontSize: '1.1rem', margin: 0 }}>
                {job.department} • {job.location}
              </p>
            </div>
            <span className="badge badge-success" style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
              {job.status || 'Active'}
            </span>
          </div>

          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '1rem',
            marginTop: '1.5rem',
            padding: '1.5rem',
            background: '#f8fafc',
            borderRadius: '8px'
          }}>
            <div>
              <strong>Employment Type</strong>
              <p style={{ margin: '0.25rem 0 0 0' }}>{job.employmentType || 'Full-time'}</p>
            </div>
            <div>
              <strong>Experience Level</strong>
              <p style={{ margin: '0.25rem 0 0 0' }}>{job.experienceLevel || 'Mid-level'}</p>
            </div>
            {job.salary && (
              <div>
                <strong>Salary Range</strong>
                <p style={{ margin: '0.25rem 0 0 0' }}>💰 {job.salary}</p>
              </div>
            )}
          </div>

          {appliedToThisJob ? (
            <div style={{ 
              marginTop: '1.5rem', 
              padding: '1rem', 
              background: '#d1fae5', 
              border: '1px solid #10b981',
              borderRadius: '8px',
              textAlign: 'center'
            }}>
              <strong style={{ color: '#065f46' }}>✓ Application Submitted Successfully!</strong>
            </div>
          ) : (
            <button 
              className="btn btn-primary" 
              style={{ width: '100%', marginTop: '1.5rem', padding: '1rem', fontSize: '1.1rem' }}
              onClick={handleApply}
              disabled={applying}
            >
              {applying ? 'Submitting Application...' : '🚀 Apply for this Position'}
            </button>
          )}
        </div>

        {/* Job Description */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h2>Job Description</h2>
          <p style={{ lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>{job.description}</p>
        </div>

        {/* Responsibilities */}
        {job.responsibilities && (
          <div className="card" style={{ marginBottom: '2rem' }}>
            <h2>Key Responsibilities</h2>
            <p style={{ lineHeight: '1.8', whiteSpace: 'pre-wrap' }}>{job.responsibilities}</p>
          </div>
        )}

        {/* Required Skills */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h2>Required Skills</h2>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
            {job.requiredSkills && job.requiredSkills.length > 0 ? (
              job.requiredSkills.map((skill: string, idx: number) => (
                <span key={idx} className="badge badge-primary" style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
                  {skill}
                </span>
              ))
            ) : (
              <p className="text-secondary">No specific skills listed</p>
            )}
          </div>
        </div>

        {/* Preferred Skills */}
        {job.preferredSkills && job.preferredSkills.length > 0 && (
          <div className="card" style={{ marginBottom: '2rem' }}>
            <h2>Preferred Skills (Nice to Have)</h2>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
              {job.preferredSkills.map((skill: string, idx: number) => (
                <span key={idx} className="badge badge-info" style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Apply Again */}
        {true && (
          <div className="card" style={{ textAlign: 'center' }}>
            <h3>Ready to Apply?</h3>
            <p className="text-secondary" style={{ marginBottom: '1rem' }}>
              Make sure you have uploaded your CV before applying
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button className="btn btn-outline" onClick={() => navigate('/candidate/cv-upload')}>
                Upload CV First
              </button>
              <button className="btn btn-primary" onClick={handleApply} disabled={applying}>
                {applying ? 'Submitting...' : 'Apply Now'}
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

export default JobDetail;
