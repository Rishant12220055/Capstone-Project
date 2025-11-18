import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const MyApplication: React.FC = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<any[]>([]);
  const [jobsById, setJobsById] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadApplication();
  }, []);

  const loadApplication = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const userName = localStorage.getItem('fullName') || localStorage.getItem('userName');

      if (!userId || !userName) {
        setLoading(false);
        return;
      }

      // Load all applications for this user
      const apps = await window.electronAPI.candidate.getApplicationsForUser(userId);
      setApplications(apps);

      // Load all jobs for quick lookup
      const allJobs = await window.electronAPI.jobDescription.getAll();
      const map: Record<string, any> = {};
      allJobs.forEach((j: any) => (map[String(j.id)] = j));
      setJobsById(map);

      setLoading(false);
    } catch (error) {
      console.error('Error loading application:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p>Loading your application...</p>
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
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>My Application</h1>
        <button className="btn btn-outline" onClick={() => navigate('/candidate/dashboard')}>
          ← Back to Dashboard
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        {applications.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📭</div>
            <h2>No Application Submitted</h2>
            <p className="text-secondary" style={{ marginBottom: '1.5rem' }}>
              You haven't applied for any position yet. Browse available jobs and submit your application!
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/candidate/jobs')}>
              Browse Jobs
            </button>
          </div>
        ) : (
          <>
            {/* Applications List */}
            <div className="card" style={{ marginBottom: '2rem' }}>
              <h2>My Applications</h2>
              <div style={{ overflowX: 'auto', marginTop: '1rem' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Role</th>
                      <th>Job</th>
                      <th>Status</th>
                      <th>Resume</th>
                      <th>Offer</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map((app) => {
                      const job = jobsById[String(app.jobDescriptionId)];
                      const statusBadge = app.status === 'shortlisted' ? 'badge-success'
                        : app.status === 'rejected' ? 'badge-danger'
                        : app.status === 'hired' ? 'badge-success'
                        : app.status === 'offer_extended' ? 'badge-warning'
                        : app.status === 'offer_declined' ? 'badge-secondary'
                        : app.status === 'interview' ? 'badge-primary'
                        : 'badge-info';
                      return (
                        <tr key={app.id}>
                          <td><strong>{app.appliedPosition || (job?.title ?? 'Position')}</strong></td>
                          <td className="text-secondary">{job ? `${job.title} • ${job.location || ''}` : `#${app.jobDescriptionId}`}</td>
                          <td><span className={`badge ${statusBadge}`}>{String(app.status).toUpperCase()}</span></td>
                          <td>{typeof app.resumeScore === 'number' ? `${app.resumeScore.toFixed(1)}/100` : '-'}</td>
                          <td>
                            {app.offerStatus === 'accepted' && <span className="badge badge-success">Accepted</span>}
                            {app.offerStatus === 'extended' && <span className="badge badge-warning">Extended</span>}
                            {app.offerStatus === 'declined' && <span className="badge badge-secondary">Declined</span>}
                            {!app.offerStatus || app.offerStatus === 'none' ? <span className="text-secondary">-</span> : null}
                          </td>
                          <td style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="btn btn-sm btn-outline" onClick={() => navigate(`/candidate/jobs/${app.jobDescriptionId}`)}>View Job</button>
                            {app.offerStatus === 'extended' && (
                              <>
                                <button className="btn btn-sm btn-primary" onClick={async () => {
                                  const res = await window.electronAPI.candidate.acceptOffer(app.id);
                                  if (!res.success) {
                                    alert(res.message || 'Could not accept offer');
                                  } else {
                                    alert('Offer accepted!');
                                  }
                                  await loadApplication();
                                }}>Accept</button>
                                <button className="btn btn-sm btn-outline" onClick={async () => {
                                  await window.electronAPI.candidate.declineOffer(app.id);
                                  await loadApplication();
                                }}>Decline</button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Skills Match */}
            {applications[0]?.skills && applications[0].skills.length > 0 && (
              <div className="card" style={{ marginBottom: '2rem' }}>
                <h2>Your Skills</h2>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
                  {applications[0].skills.map((skill: string, idx: number) => (
                    <span key={idx} className="badge badge-info">{skill}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Link */}
            <div className="card">
              <h2>Next Steps</h2>
              <p className="text-secondary">Browse more roles or check your interview invites.</p>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button className="btn btn-outline" onClick={() => navigate('/candidate/jobs')}>Browse Jobs</button>
                <button className="btn btn-outline" onClick={() => navigate('/candidate/dashboard')}>Go to Dashboard</button>
              </div>
            </div>
          </>
        )}
        </div>
      </div>
    </div>
  );
};

export default MyApplication;
