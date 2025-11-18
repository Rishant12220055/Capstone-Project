import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ErrorBoundary from '../components/ErrorBoundary';

const CandidateDetailContent: React.FC = () => {
  console.log('CandidateDetailContent function called');
  const { id } = useParams();
  console.log('useParams id:', id);
  const navigate = useNavigate();
  const [candidate, setCandidate] = useState<any>(null);
  const [jobDescriptions, setJobDescriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJdId, setSelectedJdId] = useState<number>(1);
  const [scheduleAt, setScheduleAt] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [skillGapData, setSkillGapData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('CandidateDetail useEffect triggered, id:', id);
    try {
      loadData();
    } catch (err: any) {
      console.error('Error in useEffect:', err);
      setError(err.message);
      setLoading(false);
    }
  }, [id]);

  const loadData = async () => {
    console.log('loadData called with id:', id);
    if (!id) {
      console.log('No id provided, returning');
      setLoading(false);
      return;
    }
    
    try {
      console.log('Fetching candidate and job descriptions...');
      const [candidateData, jds] = await Promise.all([
        window.electronAPI.candidate.getById(id),
        window.electronAPI.jobDescription.getAll()
      ]);
      console.log('Candidate data:', candidateData);
      console.log('Job descriptions:', jds);
      setCandidate(candidateData);
      setJobDescriptions(jds);
      if (jds.length > 0) {
        setSelectedJdId(jds[0].id);
      }
      setError(null);
    } catch (error: any) {
      console.error('Error loading data:', error);
      setError(error.message || 'Failed to load candidate data');
    } finally {
      console.log('Setting loading to false');
      setLoading(false);
    }
  };

  const handleStartInterview = async () => {
    if (!id) return;
    
    try {
      // Validate job description exists
      if (jobDescriptions.length === 0) {
        alert('No job descriptions available. Please create a job description first.');
        return;
      }
      
      console.log('=== SCHEDULING INTERVIEW ===');
      console.log('Candidate ID from URL:', id);
      console.log('Selected Job Description ID:', selectedJdId);
      console.log('Candidate Name:', candidate?.name);
      console.log('Candidate Email:', candidate?.email);
      
      // Create/schedule interview (recruiter can schedule for any candidate)
      if (scheduleAt) {
        const ts = new Date(scheduleAt).getTime();
        await window.electronAPI.interview.schedule(id, selectedJdId, ts, 'manual');
      } else {
        await window.electronAPI.interview.create(id, selectedJdId);
      }
      alert(`Interview scheduled successfully! The candidate will be notified and can access the interview from their dashboard.`);
      await loadData(); // Reload to show updated status
    } catch (error: any) {
      console.error('Error scheduling interview:', error);
      alert(`Failed to schedule interview: ${error.message || 'Please try again.'}`);
    }
  };

  const handleExtendOffer = async () => {
    if (!id) return;
    try {
      const ok = await window.electronAPI.candidate.extendOffer(id);
      if (ok) {
        alert('Offer extended to candidate.');
        await loadData();
      } else {
        alert('Failed to extend offer.');
      }
    } catch (e) {
      alert('Failed to extend offer.');
    }
  };

  const handleShortlist = async () => {
    if (!id) return;
    
    try {
      await window.electronAPI.candidate.update(id as string, { status: 'shortlisted' });
      loadData();
    } catch (error) {
      console.error('Error shortlisting candidate:', error);
    }
  };

  const handleReject = async () => {
    if (!id) return;
    
    try {
      await window.electronAPI.candidate.update(id as string, { status: 'rejected' });
      loadData();
    } catch (error) {
      console.error('Error rejecting candidate:', error);
    }
  };

  const handleResumeUpload = async () => {
    if (!id) return;
    
    setUploading(true);

    try {
      // Open file dialog
      const fileResult = await window.electronAPI.resume.selectFile();
      
      if (fileResult.canceled || !fileResult.filePath) {
        setUploading(false);
        return;
      }

      // Upload the selected file
      const result = await window.electronAPI.resume.upload(fileResult.filePath, id);
      console.log('Resume uploaded:', result);
      await loadData();
      alert('Resume uploaded successfully!');
    } catch (error) {
      console.error('Error uploading resume:', error);
      alert('Failed to upload resume. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyzeResume = async () => {
    if (!id || !candidate.resumePath) {
      alert('Please upload a resume first.');
      return;
    }

    setAnalyzing(true);

    try {
      // Analyze resume against selected JD
      const analysis = await window.electronAPI.resume.analyze(id, selectedJdId.toString());
      console.log('Resume analysis:', analysis);

      // Check if analysis was successful
      if (!analysis.success) {
        throw new Error(analysis.error || 'Analysis failed');
      }

      // Get skill gap analysis
      const skillGapResponse = await window.electronAPI.skillGap.analyze(id, selectedJdId.toString());
      console.log('Skill gap analysis:', skillGapResponse);
      
      if (skillGapResponse.success) {
        setSkillGapData(skillGapResponse.analysis);
      }

      // Reload candidate data to show updated scores
      await loadData();

      // Auto-shortlist if score is high enough
      const score = analysis.scores.overallScore;
      const aiInsights = analysis.scores.aiInsights || '';
      
      if (score >= 70) {
        await window.electronAPI.candidate.update(id as string, { status: 'shortlisted' });
        await loadData();
        alert(`Resume scored ${score}/100! Candidate automatically shortlisted.\n\n${aiInsights ? 'AI Analysis:\n' + aiInsights : ''}`);
      } else {
        alert(`Resume analyzed! Score: ${score}/100\n\n${aiInsights ? 'AI Analysis:\n' + aiInsights : ''}`);
      }
    } catch (error) {
      console.error('Error analyzing resume:', error);
      alert('Failed to analyze resume. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    console.log('Still loading...');
    return <div className="page-loading"><div className="spinner"></div><p>Loading candidate details...</p></div>;
  }

  if (error) {
    console.log('Error state:', error);
    return (
      <div style={{ padding: '2rem' }}>
        <h1>Error Loading Candidate</h1>
        <p style={{ color: 'red' }}>{error}</p>
        <button className="btn btn-outline" onClick={() => navigate('/recruiter/candidates')}>
          ← Back to Candidates
        </button>
      </div>
    );
  }

  if (!candidate) {
    console.log('No candidate data found');
    return (
      <div style={{ padding: '2rem' }}>
        <h1>Candidate not found</h1>
        <button className="btn btn-outline" onClick={() => navigate('/recruiter/candidates')}>
          ← Back to Candidates
        </button>
      </div>
    );
  }

  console.log('Rendering candidate details for:', candidate.name);
  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <button 
          className="btn btn-outline" 
          onClick={() => navigate('/recruiter/candidates')}
          style={{ marginBottom: '1rem' }}
        >
          ← Back to Candidates
        </button>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1>{candidate.name}</h1>
            <p className="text-secondary">{candidate.email}</p>
            {candidate.phone && <p className="text-secondary">{candidate.phone}</p>}
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <span className={`badge badge-${candidate.status === 'shortlisted' ? 'success' : candidate.status === 'rejected' ? 'danger' : 'info'}`}>
              {candidate.status}
            </span>
            {candidate.overallScore && (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#2563eb' }}>
                  {candidate.overallScore}/100
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Overall Score</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>📝 Basic Information</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
          <div>
            <strong>Applied Position:</strong>
            <p>{candidate.appliedPosition || 'Not specified'}</p>
          </div>
          <div>
            <strong>Status:</strong>
            <p>{candidate.status}</p>
          </div>
          <div>
            <strong>Offer:</strong>
            <p>{candidate.offerStatus || 'none'}</p>
          </div>
          <div>
            <strong>Resume Score:</strong>
            <p>{candidate.resumeScore ? `${candidate.resumeScore}/100` : 'Not scored yet'}</p>
          </div>
          <div>
            <strong>Interview Score:</strong>
            <p>{candidate.interviewScore ? `${candidate.interviewScore}/100` : 'Not interviewed yet'}</p>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>📄 Resume Upload & Analysis</h3>
        <p className="text-secondary" style={{ marginBottom: '1rem' }}>
          Upload candidate's resume to extract skills and calculate match score
        </p>
        
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
          <button 
            className="btn btn-outline"
            onClick={handleResumeUpload}
            disabled={uploading}
          >
            {uploading ? '⏳ Uploading...' : '📎 Upload Resume'}
          </button>
          
          {candidate.resumePath && (
            <span className="badge badge-success">✓ Resume uploaded</span>
          )}
        </div>

        {candidate.resumePath && (
          <div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">Select Job Description for Analysis:</label>
              <select 
                className="form-input"
                value={selectedJdId}
                onChange={(e) => setSelectedJdId(parseInt(e.target.value))}
                disabled={analyzing}
              >
                {jobDescriptions.map((jd) => (
                  <option key={jd.id} value={jd.id}>
                    {jd.title} - {jd.department || 'No department'}
                  </option>
                ))}
              </select>
            </div>
            
            <button 
              className="btn btn-primary"
              onClick={handleAnalyzeResume}
              disabled={analyzing || jobDescriptions.length === 0}
            >
              {analyzing ? '🔍 Analyzing...' : '🔍 Analyze Resume & Calculate Score'}
            </button>

            {candidate.resumeScore && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: '#f0f9ff', borderRadius: '8px' }}>
                <strong>Last Analysis Result:</strong>
                <div style={{ marginTop: '0.5rem' }}>
                  <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2563eb' }}>
                    {candidate.resumeScore}/100
                  </span>
                  <span className="text-secondary"> resume match score</span>
                </div>
                {candidate.resumeScore >= 70 && (
                  <p style={{ marginTop: '0.5rem', color: '#16a34a', fontWeight: 'bold' }}>
                    ✓ Automatically shortlisted (score ≥ 70)
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Schedule & Offer Actions */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>📅 Schedule Interview / 🎁 Offer</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
          <div>
            <label className="form-label">Schedule at (optional)</label>
            <input
              type="datetime-local"
              className="form-input"
              value={scheduleAt}
              onChange={(e) => setScheduleAt(e.target.value)}
            />
            <div style={{ marginTop: '0.75rem' }}>
              <button className="btn btn-outline" onClick={handleStartInterview}>Schedule Interview</button>
            </div>
          </div>
          <div>
            <label className="form-label">Offer</label>
            <div>
              <button className="btn btn-outline" onClick={handleExtendOffer}>Extend Offer</button>
            </div>
          </div>
        </div>
      </div>

      {candidate.skills && candidate.skills.length > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>💼 Extracted Skills</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
            {candidate.skills.map((skill: string, index: number) => (
              <span key={index} className="badge badge-info">{skill}</span>
            ))}
          </div>
        </div>
      )}

      {skillGapData && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>🎯 Skill Gap Analysis</h3>
          
          {skillGapData.matchedSkills && skillGapData.matchedSkills.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <strong style={{ color: '#16a34a' }}>✓ Matched Skills ({skillGapData.matchedSkills.length})</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                {skillGapData.matchedSkills.map((skill: string, index: number) => (
                  <span key={index} className="badge badge-success">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {skillGapData.missingRequiredSkills && skillGapData.missingRequiredSkills.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <strong style={{ color: '#dc2626' }}>✗ Missing Required Skills ({skillGapData.missingRequiredSkills.length})</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                {skillGapData.missingRequiredSkills.map((skill: string, index: number) => (
                  <span key={index} className="badge badge-danger">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {skillGapData.missingPreferredSkills && skillGapData.missingPreferredSkills.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <strong style={{ color: '#f59e0b' }}>⚠ Missing Preferred Skills ({skillGapData.missingPreferredSkills.length})</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                {skillGapData.missingPreferredSkills.map((skill: string, index: number) => (
                  <span key={index} className="badge badge-warning">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {skillGapData.additionalSkills && skillGapData.additionalSkills.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <strong style={{ color: '#3b82f6' }}>➕ Additional Skills ({skillGapData.additionalSkills.length})</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                {skillGapData.additionalSkills.map((skill: string, index: number) => (
                  <span key={index} className="badge badge-info">{skill}</span>
                ))}
              </div>
            </div>
          )}

          {skillGapData.recommendations && skillGapData.recommendations.length > 0 && (
            <div>
              <strong>💡 Training Recommendations</strong>
              <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                {skillGapData.recommendations.map((rec: string, index: number) => (
                  <li key={index} className="text-secondary">{rec}</li>
                ))}
              </ul>
            </div>
          )}

          <div style={{ marginTop: '1rem', padding: '1rem', background: '#f8fafc', borderRadius: '8px' }}>
            <strong>Match Score: </strong>
            <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#2563eb' }}>
              {skillGapData.matchScore || 0}/100
            </span>
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>📅 Schedule Interview</h3>
        <p className="text-secondary" style={{ marginBottom: '1rem' }}>
          Schedule a video interview for this candidate
        </p>
        
        {jobDescriptions.length > 0 ? (
          <div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">Select Job Description:</label>
              <select 
                className="form-input"
                value={selectedJdId}
                onChange={(e) => setSelectedJdId(parseInt(e.target.value))}
              >
                {jobDescriptions.map((jd) => (
                  <option key={jd.id} value={jd.id}>
                    {jd.title} - {jd.department || 'No department'}
                  </option>
                ))}
              </select>
            </div>
            
            <button 
              className="btn btn-primary"
              onClick={handleStartInterview}
            >
              📅 Schedule Interview
            </button>
          </div>
        ) : (
          <div className="alert alert-warning">
            No job descriptions available. Please create a job description first.
          </div>
        )}
      </div>

      <div className="card">
        <h3>⚡ Quick Actions</h3>
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
          <button 
            className="btn btn-success"
            onClick={handleShortlist}
            disabled={candidate.status === 'shortlisted'}
          >
            ✅ Shortlist Candidate
          </button>
          <button 
            className="btn btn-danger"
            onClick={handleReject}
            disabled={candidate.status === 'rejected'}
          >
            ❌ Reject Candidate
          </button>
        </div>
      </div>
    </div>
  );
};

const CandidateDetail: React.FC = () => {
  console.log('CandidateDetail wrapper called');
  return (
    <ErrorBoundary>
      <CandidateDetailContent />
    </ErrorBoundary>
  );
};

export default CandidateDetail;
