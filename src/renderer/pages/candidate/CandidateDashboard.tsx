import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

const CandidateDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [applications, setApplications] = useState<any[]>([]);
  const [suggestedJobs, setSuggestedJobs] = useState<any[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [candidateProfile, setCandidateProfile] = useState<any>(null);

  const parsedExperience = useMemo(() => {
    if (!candidateProfile?.experience) {
      return [];
    }

    let data = candidateProfile.experience;
    if (typeof data === 'string') {
      const trimmed = data.trim();
      if (!trimmed) {
        return [];
      }
      try {
        data = JSON.parse(trimmed);
      } catch (error) {
        return [{ description: data }];
      }
    }

    if (Array.isArray(data)) {
      return data.map((item) => {
        if (typeof item === 'string') {
          return { description: item };
        }
        return item || {};
      });
    }

    if (typeof data === 'object') {
      return [data];
    }

    return [];
  }, [candidateProfile?.experience]);

  const parsedEducation = useMemo(() => {
    if (!candidateProfile?.education) {
      return [];
    }

    let data = candidateProfile.education;
    if (typeof data === 'string') {
      const trimmed = data.trim();
      if (!trimmed) {
        return [];
      }
      try {
        data = JSON.parse(trimmed);
      } catch (error) {
        return [{ description: data }];
      }
    }

    if (Array.isArray(data)) {
      return data.map((item) => {
        if (typeof item === 'string') {
          return { description: item };
        }
        return item || {};
      });
    }

    if (typeof data === 'object') {
      return [data];
    }

    return [];
  }, [candidateProfile?.education]);

  useEffect(() => {
    if (parsedEducation.length > 0) {
      console.log('Parsed education entries:', parsedEducation);
    }
  }, [parsedEducation]);

  useEffect(() => {
    const name = localStorage.getItem('fullName') || localStorage.getItem('userName') || 'Candidate';
    const email = localStorage.getItem('userEmail') || '';
    setUserName(name);
    setUserEmail(email);
    loadData();
    
    // Add event listener for page visibility to reload when returning to dashboard
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log('Dashboard visible, reloading data...');
        loadData();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const loadData = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const userName = localStorage.getItem('fullName') || localStorage.getItem('userName') || 'Candidate';
      const userEmail = localStorage.getItem('userEmail') || '';
      const allCandidates = await window.electronAPI.candidate.getAll();
      
      // Load user's applications (multiple allowed)
      let apps: any[] = [];
      if (userId) {
        try {
          apps = await window.electronAPI.candidate.getApplicationsForUser(userId);
        } catch (e) {
          // fallback: derive from all candidates if needed
          const allCandidates = await window.electronAPI.candidate.getAll();
          apps = allCandidates.filter((c: any) => c.id.startsWith(`app-${userId}-`));
        }
      }
      setApplications(apps);

      // Load candidate profile - check multiple ways
      let candidateProfile: any = null;
      
      if (userId) {
        try {
          // Try to get by userId first
          candidateProfile = await window.electronAPI.candidate.getById(userId);
        } catch (error) {
          // Not found by userId, search in all candidates
        }
      }
      
      // If not found by userId, try email or name
      if (!candidateProfile) {
        candidateProfile = allCandidates.find((c: any) => 
          c.email === userEmail || 
          c.name === userName || 
          c.id.startsWith(`app-${userId}-`)
        );
      }
      
      if (candidateProfile) {
        console.log('Loaded candidate profile:');
        console.log('  ID:', candidateProfile.id);
        console.log('  Name:', candidateProfile.name);
        console.log('  Email:', candidateProfile.email);
        console.log('  resumePath:', candidateProfile.resumePath);
        console.log('  skills:', candidateProfile.skills);
        console.log('  Full object:', JSON.stringify(candidateProfile, null, 2));
        setCandidateProfile(candidateProfile);
      } else {
        console.log('No candidate profile found for:');
        console.log('  userId:', userId);
        console.log('  userName:', userName);
        console.log('  userEmail:', userEmail);
      }

      // Load interviews for this candidate (use resolved candidateProfile id if available)
      // IMPORTANT: Check ALL candidate records with same name to find interviews
      // because recruiter might schedule for a different candidate record
      const candidateIdsToCheck: string[] = [];
      
      // Add the primary candidate profile ID
      if (candidateProfile && candidateProfile.id) {
        candidateIdsToCheck.push(candidateProfile.id);
      }
      
      // Also check other candidate records with the same name or email
      const matchingCandidates = allCandidates.filter((c: any) => 
        (c.name === userName && userName !== 'Candidate') || 
        (c.email === userEmail && userEmail && !userEmail.includes('@application.com') && !userEmail.includes('@temp.com'))
      );
      
      matchingCandidates.forEach((c: any) => {
        if (!candidateIdsToCheck.includes(c.id)) {
          candidateIdsToCheck.push(c.id);
        }
      });
      
      console.log('=== INTERVIEW LOOKUP ===');
      console.log('Candidate Profile ID:', candidateProfile?.id);
      console.log('User ID from localStorage:', userId);
      console.log('All candidate IDs to check for interviews:', candidateIdsToCheck);
      
      // Load interviews from ALL matching candidate records
      const allInterviews: any[] = [];
      for (const candidateId of candidateIdsToCheck) {
        try {
          const userInterviews = await window.electronAPI.interview.getByCandidate(candidateId);
          console.log(`Found ${userInterviews?.length || 0} interviews for candidate ${candidateId}`);
          if (userInterviews && userInterviews.length > 0) {
            allInterviews.push(...userInterviews);
          }
        } catch (error) {
          console.error(`Error loading interviews for candidate ${candidateId}:`, error);
        }
      }
      
      console.log(`Total interviews found across all candidate records: ${allInterviews.length}`);
      setInterviews(allInterviews);

      // Load job descriptions as suggested jobs
      const jobs = await window.electronAPI.jobDescription.getAll();
      setSuggestedJobs(jobs.slice(0, 4));
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const handleStartInterview = (interviewId: number) => {
    const userId = localStorage.getItem('userId');
    navigate(`/candidate/interview/${userId}`, { state: { interviewId } });
  };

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
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Quick Screening - Candidate</h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <span className="text-secondary">Welcome, {userName}</span>
          <button className="btn btn-outline" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Welcome Banner */}
        <div className="card" style={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          marginBottom: '2rem'
        }}>
          <h1 style={{ margin: '0 0 0.5rem 0', color: 'white' }}>Welcome back, {userName}! 👋</h1>
          <p style={{ margin: 0, opacity: 0.9 }}>
            Track your applications, attend interviews, and find your dream job
          </p>
        </div>

        {/* Quick Actions */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
          <div className="card" style={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => navigate('/candidate/cv-upload')}>
            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>📄</div>
            <h3>Upload CV</h3>
            <p className="text-secondary">Upload and analyze your resume</p>
          </div>
          
          <div className="card" style={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => navigate('/candidate/jobs')}>
            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>💼</div>
            <h3>Browse Jobs</h3>
            <p className="text-secondary">Find jobs matching your skills</p>
          </div>
          
          <div className="card" style={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => navigate('/candidate/my-application')}>
            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>📊</div>
            <h3>My Application</h3>
            <p className="text-secondary">{applications.length > 0 ? `${applications.length} application${applications.length > 1 ? 's' : ''}` : 'No applications'}</p>
          </div>

          <div className="card" style={{ textAlign: 'center', cursor: 'pointer' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🎥</div>
            <h3>Interviews</h3>
            <p className="text-secondary">{interviews.length} scheduled</p>
          </div>
        </div>

        {/* Profile Summary */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h2>📋 Profile Summary</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
            <div>
              <strong>Name:</strong>
              <p style={{ margin: '0.25rem 0 0 0' }}>{userName}</p>
            </div>
            <div>
              <strong>Email:</strong>
              <p style={{ margin: '0.25rem 0 0 0' }}>{userEmail || 'Not set'}</p>
            </div>
            <div>
              <strong>CV Status:</strong>
              <p style={{ margin: '0.25rem 0 0 0' }}>
                {candidateProfile?.resumePath && candidateProfile.resumePath !== '' && candidateProfile.resumePath !== 'null' ? (
                  <span className="badge badge-success">✓ Uploaded</span>
                ) : (
                  <span className="badge badge-warning">Not Uploaded</span>
                )}
              </p>
            </div>
            <div>
              <strong>Application:</strong>
              <p style={{ margin: '0.25rem 0 0 0' }}>{applications.length > 0 ? '1 submitted' : 'None'}</p>
            </div>
            {candidateProfile?.overallScore && (
              <div>
                <strong>Overall Score:</strong>
                <p style={{ margin: '0.25rem 0 0 0' }}>
                  <span className="badge badge-primary">{candidateProfile.overallScore.toFixed(1)}/100</span>
                </p>
              </div>
            )}
            {candidateProfile?.resumeScore && (
              <div>
                <strong>Resume Score:</strong>
                <p style={{ margin: '0.25rem 0 0 0' }}>
                  <span className="badge badge-info">{candidateProfile.resumeScore.toFixed(1)}/100</span>
                </p>
              </div>
            )}
          </div>
          
          {/* Show extracted CV data if available */}
          {candidateProfile?.skills && candidateProfile.skills.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <strong>📚 Your Skills:</strong>
              <div style={{ 
                display: 'flex', 
                flexWrap: 'wrap', 
                gap: '0.5rem', 
                marginTop: '0.5rem' 
              }}>
                {candidateProfile.skills.slice(0, 10).map((skill: string, idx: number) => (
                  <span key={idx} className="badge badge-info" style={{ fontSize: '0.875rem' }}>
                    {skill}
                  </span>
                ))}
                {candidateProfile.skills.length > 10 && (
                  <span className="badge badge-secondary" style={{ fontSize: '0.875rem' }}>
                    +{candidateProfile.skills.length - 10} more
                  </span>
                )}
              </div>
            </div>
          )}
          
          {parsedExperience.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <strong>💼 Experience:</strong>
              <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {parsedExperience.map((exp: any, idx: number) => {
                  const title = exp.title || exp.position || 'Experience';
                  const company = exp.company || '';
                  const duration = exp.duration || (exp.yearsOfExperience ? `${exp.yearsOfExperience} years` : '');
                  return (
                    <div key={idx} style={{ padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#f8fafc' }}>
                      <p style={{ margin: 0, fontWeight: 600 }}>{title}</p>
                      {(company || duration) && (
                        <p className="text-secondary" style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
                          {[company, duration].filter(Boolean).join(' • ')}
                        </p>
                      )}
                      {exp.description && (
                        <p style={{ margin: '0.5rem 0 0 0', color: '#475569', fontSize: '0.9rem', lineHeight: 1.5 }}>
                          {exp.description}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          
          {parsedEducation.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <strong>🎓 Education:</strong>
              <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {parsedEducation.map((edu: any, idx: number) => {
                  const degree = edu.degree || edu.title || 'Education';
                  const institution = edu.institution || edu.college || edu.school || '';
                  const year = edu.year || edu.graduationYear || '';
                  const description = edu.description || edu.field || edu.major;
                  const summary = [institution, year].filter(Boolean).join(' • ');
                  return (
                    <div key={idx} style={{ padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '8px', background: '#f8fafc' }}>
                      <p style={{ margin: 0, fontWeight: 600 }}>{degree}</p>
                      {summary && (
                        <p className="text-secondary" style={{ margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>{summary}</p>
                      )}
                      {description && (
                        <p style={{ margin: '0.5rem 0 0 0', color: '#475569', fontSize: '0.9rem', lineHeight: 1.5 }}>
                          {description}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Application Status */}
        {applications.length > 0 && (
          <div className="card" style={{ marginBottom: '2rem' }}>
            <h2>📊 My Application</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              {applications.map((app) => (
                <div key={app.id} style={{
                  padding: '1rem',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: '0 0 0.5rem 0' }}>{app.appliedPosition || 'Position'}</h3>
                    <p className="text-secondary" style={{ margin: 0, fontSize: '0.875rem' }}>
                      Applied: {new Date(app.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className={`badge ${
                      app.status === 'shortlisted' ? 'badge-success' :
                      app.status === 'interview' ? 'badge-primary' :
                      app.status === 'rejected' ? 'badge-danger' :
                      'badge-info'
                    }`}>
                      {app.status?.toUpperCase() || 'NEW'}
                    </span>
                    {app.overallScore && (
                      <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.875rem' }}>
                        Score: <strong>{app.overallScore.toFixed(1)}/100</strong>
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scheduled Interviews */}
        {interviews.length > 0 && (
          <div className="card" style={{ marginBottom: '2rem' }}>
            <h2>🎥 Scheduled Interviews</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              {interviews.map((interview) => (
                <div key={interview.id} style={{
                  padding: '1rem',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <h3 style={{ margin: '0 0 0.5rem 0' }}>Video Interview</h3>
                    <p className="text-secondary" style={{ margin: 0 }}>
                      Status: <span className={`badge ${
                        interview.status === 'completed' ? 'badge-success' :
                        interview.status === 'in-progress' ? 'badge-primary' :
                        'badge-warning'
                      }`}>
                        {interview.status?.toUpperCase()}
                      </span>
                    </p>
                  </div>
                  {interview.status === 'scheduled' && (
                    <button 
                      className="btn btn-primary"
                      onClick={() => handleStartInterview(interview.id)}
                    >
                      Start Interview
                    </button>
                  )}
                  {interview.status === 'in-progress' && (
                    <button 
                      className="btn btn-primary"
                      onClick={() => handleStartInterview(interview.id)}
                    >
                      Continue Interview
                    </button>
                  )}
                  {interview.status === 'completed' && interview.overall_score && (
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ margin: 0 }}>Score: <strong>{interview.overall_score}/100</strong></p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Suggested Jobs */}
        <div className="card">
          <h2>💼 Suggested Jobs for You</h2>
          <p className="text-secondary" style={{ marginBottom: '1rem' }}>
            Jobs matching your profile and skills
          </p>
          
          {suggestedJobs.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {suggestedJobs.map((job) => (
                <div key={job.id} style={{
                  padding: '1rem',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>{job.title}</h3>
                    <p className="text-secondary" style={{ margin: 0, marginBottom: '0.5rem' }}>
                      {job.department} • {job.location} • {job.employmentType}
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {job.requiredSkills?.slice(0, 3).map((skill: string, idx: number) => (
                        <span key={idx} className="badge badge-info">{skill}</span>
                      ))}
                    </div>
                  </div>
                  <button 
                    className="btn btn-primary"
                    onClick={() => navigate(`/candidate/jobs/${job.id}`)}
                  >
                    View Details
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="alert alert-info">
              No job suggestions yet. Upload your CV to get personalized recommendations!
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
};

export default CandidateDashboard;
