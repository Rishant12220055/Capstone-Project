import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const CVUpload: React.FC = () => {
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [cvData, setCvData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadExistingCV();
  }, []);

  const loadExistingCV = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const userName = localStorage.getItem('fullName') || localStorage.getItem('userName') || 'Candidate';
      const userEmail = localStorage.getItem('userEmail') || '';

      if (!userId) {
        setLoading(false);
        return;
      }

      // Find existing candidate profile
      const allCandidates = await window.electronAPI.candidate.getAll();
      
      // Priority 1: Find by application ID pattern
      let existingCandidate = allCandidates.find((c: any) => 
        c.id.startsWith(`app-${userId}-`)
      );
      
      // Priority 2: Find by exact userId
      if (!existingCandidate) {
        try {
          existingCandidate = await window.electronAPI.candidate.getById(userId);
        } catch (error) {
          // Not found
        }
      }
      
      // Priority 3: Find by email
      if (!existingCandidate) {
        existingCandidate = allCandidates.find((c: any) => c.email === userEmail);
      }
      
      // Priority 4: Find by name
      if (!existingCandidate) {
        existingCandidate = allCandidates.find((c: any) => c.name === userName);
      }

      if (existingCandidate) {
        console.log('Found existing candidate with CV data:');
        console.log('  ID:', existingCandidate.id);
        console.log('  Name:', existingCandidate.name);
        console.log('  Email:', existingCandidate.email);
        console.log('  resumePath:', existingCandidate.resumePath);
        console.log('  skills:', existingCandidate.skills);
        console.log('  Full object:', JSON.stringify(existingCandidate, null, 2));
        setCvData(existingCandidate);
      } else {
        console.log('No existing candidate found for:');
        console.log('  userId:', userId);
        console.log('  userName:', userName);
        console.log('  userEmail:', userEmail);
      }
    } catch (error) {
      console.error('Error loading existing CV:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async () => {
    setUploading(true);
    try {
      const fileResult = await window.electronAPI.resume.selectFile();
      
      if (fileResult.canceled || !fileResult.filePath) {
        setUploading(false);
        return;
      }

      // Get user info from localStorage
      const userId = localStorage.getItem('userId');
      const userName = localStorage.getItem('fullName') || localStorage.getItem('userName') || 'Candidate';
      const userEmail = localStorage.getItem('userEmail') || 'candidate@example.com';

      if (!userId) {
        alert('Please login to upload your CV');
        navigate('/');
        return;
      }

      // Check if candidate profile already exists (by userId or by email)
      let candidateId = userId;
      let candidateExists = false;
      
      // First, try to find existing candidate by various methods
      const allCandidates = await window.electronAPI.candidate.getAll();
      console.log('All candidates:', allCandidates.map((c: any) => ({ id: c.id, email: c.email, name: c.name })));
      console.log('Looking for userId:', userId, 'userEmail:', userEmail, 'userName:', userName);
      
      // Priority 1: Find by application ID pattern (if they applied first)
      let existingCandidate = allCandidates.find((c: any) => 
        c.id.startsWith(`app-${userId}-`)
      );
      
      if (existingCandidate) {
        console.log('Found by application ID pattern:', existingCandidate.id);
      }
      
      // Priority 2: Find by exact userId
      if (!existingCandidate) {
        try {
          existingCandidate = await window.electronAPI.candidate.getById(userId);
          console.log('Found by exact userId:', existingCandidate.id);
        } catch (error) {
          console.log('Not found by userId');
        }
      }
      
      // Priority 3: Find by email
      if (!existingCandidate) {
        existingCandidate = allCandidates.find((c: any) => c.email === userEmail);
        if (existingCandidate) {
          console.log('Found by email:', existingCandidate.id);
        }
      }
      
      // Priority 4: Find by name
      if (!existingCandidate) {
        existingCandidate = allCandidates.find((c: any) => c.name === userName);
        if (existingCandidate) {
          console.log('Found by name:', existingCandidate.id);
        }
      }
      
      if (existingCandidate) {
        candidateExists = true;
        candidateId = existingCandidate.id;
        console.log('Found existing candidate:', existingCandidate.id);
      } else {
        console.log('No existing candidate found, will create new one');
      }

      // Create candidate profile ONLY if it doesn't exist at all
      if (!candidateExists) {
        await window.electronAPI.candidate.create({
          id: userId,
          name: userName,
          email: userEmail,
          status: 'new',
          candidateUserId: userId,
        });
        candidateId = userId;
      }

      console.log('Uploading CV to candidate ID:', candidateId);

      // Upload resume to the correct candidate ID
      const uploadResult = await window.electronAPI.resume.upload(fileResult.filePath, candidateId);
      console.log('Upload result:', uploadResult);
      
      if (!uploadResult.success) {
        throw new Error(uploadResult.error || 'Upload failed');
      }
      
      // Auto-analyze and shortlist for ALL applications this user has submitted
      try {
        const applications = await window.electronAPI.candidate.getApplicationsForUser(userId);
        console.log(`Found ${applications.length} application(s) to analyze`);
        
        let shortlistedCount = 0;
        for (const app of applications) {
          if (!app.jobDescriptionId) continue;
          
          console.log(`Analyzing application ${app.id} for job ${app.jobDescriptionId}`);
          try {
            const analysisResult = await window.electronAPI.resume.analyze(app.id, app.jobDescriptionId);
            console.log('Analysis result:', analysisResult);

            const overallScore = analysisResult?.scores?.overallScore ?? analysisResult?.resumeScore;
            const skillScore = analysisResult?.scores?.skillScore ?? 0;
            
            // Intelligent shortlisting based on skill match and overall score
            const shouldShortlist = 
              (skillScore >= 70 && overallScore >= 60) || // Good skill match + decent overall
              overallScore >= 75; // Or very high overall score
            
            if (shouldShortlist) {
              await window.electronAPI.candidate.update(app.id, { status: 'shortlisted' });
              console.log(`Auto-shortlisted application ${app.id} - Overall: ${overallScore}, Skills: ${skillScore}`);
              shortlistedCount++;
            } else {
              console.log(`Not shortlisting application ${app.id} - Overall: ${overallScore}, Skills: ${skillScore}`);
            }
          } catch (error) {
            console.error(`Error analyzing application ${app.id}:`, error);
          }
        }
        
        if (shortlistedCount > 0) {
          alert(`CV uploaded successfully! ${shortlistedCount} application(s) auto-shortlisted based on intelligent scoring.`);
        } else {
          alert('CV uploaded successfully! Your profile has been updated.');
        }
      } catch (error) {
        console.error('Error analyzing applications:', error);
        alert('CV uploaded successfully! Your profile has been updated.');
      }
      
      // Get candidate data to show extracted info
      const candidate = await window.electronAPI.candidate.getById(candidateId);
      console.log('Updated candidate data:', candidate);
      console.log('Resume path:', candidate.resumePath);
      console.log('Skills:', candidate.skills);
      setCvData(candidate);
    } catch (error) {
      console.error('Error uploading CV:', error);
      alert('Failed to upload CV. Please try again.');
    } finally {
      setUploading(false);
    }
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
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>CV Upload & Screening</h1>
        <button className="btn btn-outline" onClick={() => navigate('/candidate/dashboard')}>
          ← Back to Dashboard
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        
        {/* Current CV Status Banner - Show if CV already uploaded */}
        {cvData && cvData.resumePath && (
          <div className="card" style={{ 
            marginBottom: '2rem', 
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', 
            color: 'white' 
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ fontSize: '3rem' }}>✅</div>
              <div>
                <h3 style={{ color: 'white', margin: '0 0 0.5rem 0' }}>Resume on File</h3>
                <p style={{ margin: 0, opacity: 0.9 }}>
                  Your CV has been uploaded and analyzed. Upload a new one to update your profile.
                </p>
              </div>
            </div>
          </div>
        )}
        
        {/* Upload Section */}
        <div className="card" style={{ marginBottom: '2rem', textAlign: 'center' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📄</div>
          <h2>{cvData && cvData.resumePath ? 'Update Your Resume' : 'Upload Your Resume'}</h2>
          <p className="text-secondary" style={{ marginBottom: '2rem' }}>
            Our AI will automatically extract your skills, experience, and qualifications
          </p>
          
          <button 
            className="btn btn-primary" 
            onClick={handleFileUpload}
            disabled={uploading}
            style={{ fontSize: '1.125rem', padding: '0.75rem 2rem' }}
          >
            {uploading ? '⏳ Uploading...' : cvData && cvData.resumePath ? '📎 Upload New Resume (PDF/DOCX)' : '📎 Select Resume File (PDF/DOCX)'}
          </button>
        </div>

        {/* Extracted Information */}
        {cvData && cvData.resumePath && (
          <>
            <div className="card" style={{ marginBottom: '2rem' }}>
              <h3>✅ Resume Uploaded Successfully!</h3>
              <p className="text-secondary">
                Your resume has been analyzed. Here's what we extracted:
              </p>
            </div>

            {/* Scores Section - Show if available */}
            {(cvData.resumeScore || cvData.skillMatchScore || cvData.overallScore) && (
              <div className="card" style={{ marginBottom: '2rem', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
                <h3 style={{ color: 'white', marginBottom: '1rem' }}>📊 Your Scores</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  {cvData.resumeScore && (
                    <div style={{ background: 'rgba(255, 255, 255, 0.2)', padding: '1rem', borderRadius: '8px' }}>
                      <p style={{ margin: 0, fontSize: '0.875rem', opacity: 0.9 }}>Resume Score</p>
                      <p style={{ margin: '0.5rem 0 0 0', fontSize: '2rem', fontWeight: 'bold' }}>
                        {cvData.resumeScore.toFixed(1)}<span style={{ fontSize: '1rem' }}>/100</span>
                      </p>
                    </div>
                  )}
                  {cvData.skillMatchScore && (
                    <div style={{ background: 'rgba(255, 255, 255, 0.2)', padding: '1rem', borderRadius: '8px' }}>
                      <p style={{ margin: 0, fontSize: '0.875rem', opacity: 0.9 }}>Skill Match</p>
                      <p style={{ margin: '0.5rem 0 0 0', fontSize: '2rem', fontWeight: 'bold' }}>
                        {cvData.skillMatchScore.toFixed(1)}<span style={{ fontSize: '1rem' }}>/100</span>
                      </p>
                    </div>
                  )}
                  {cvData.overallScore && (
                    <div style={{ background: 'rgba(255, 255, 255, 0.2)', padding: '1rem', borderRadius: '8px' }}>
                      <p style={{ margin: 0, fontSize: '0.875rem', opacity: 0.9 }}>Overall Score</p>
                      <p style={{ margin: '0.5rem 0 0 0', fontSize: '2rem', fontWeight: 'bold' }}>
                        {cvData.overallScore.toFixed(1)}<span style={{ fontSize: '1rem' }}>/100</span>
                      </p>
                    </div>
                  )}
                </div>
                {cvData.status === 'shortlisted' && (
                  <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(16, 185, 129, 0.3)', borderRadius: '8px', border: '2px solid rgba(16, 185, 129, 0.5)' }}>
                    <p style={{ margin: 0, fontSize: '1.125rem', fontWeight: 'bold' }}>
                      🎉 Congratulations! You've been automatically shortlisted!
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="card" style={{ marginBottom: '2rem' }}>
              <h3>📋 Basic Information</h3>
              <div style={{ marginTop: '1rem' }}>
                <p><strong>Name:</strong> {String(cvData.name || 'N/A')}</p>
                <p><strong>Email:</strong> {String(cvData.email || 'N/A')}</p>
              </div>
            </div>

            {cvData.skills && Array.isArray(cvData.skills) && cvData.skills.length > 0 && (
              <div className="card" style={{ marginBottom: '2rem' }}>
                <h3>💼 Skills Extracted</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
                  {cvData.skills.map((skill: string, index: number) => (
                    <span key={index} className="badge badge-info">{String(skill)}</span>
                  ))}
                </div>
              </div>
            )}

            {cvData.experience && Array.isArray(cvData.experience) && cvData.experience.length > 0 && (
              <div className="card" style={{ marginBottom: '2rem' }}>
                <h3>💼 Experience</h3>
                {cvData.experience.map((exp: any, index: number) => (
                  <div key={index} style={{ marginTop: '1rem', paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
                    <p><strong>{exp.title || exp.position || 'Position'}</strong></p>
                    <p className="text-secondary">
                      {exp.company || 'Company'} • {exp.duration || (exp.yearsOfExperience ? `${exp.yearsOfExperience} years` : 'Duration not specified')}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {cvData.education && Array.isArray(cvData.education) && cvData.education.length > 0 && (
              <div className="card" style={{ marginBottom: '2rem' }}>
                <h3>🎓 Education</h3>
                {cvData.education.map((edu: any, index: number) => (
                  <div key={index} style={{ marginTop: '1rem', paddingBottom: '1rem', borderBottom: index < cvData.education.length - 1 ? '1px solid #e2e8f0' : 'none' }}>
                    <p><strong>{String(edu.degree || 'Degree')}</strong></p>
                    {edu.field && (
                      <p style={{ marginTop: '0.25rem', color: '#4a5568' }}>
                        Field: {String(edu.field)}
                      </p>
                    )}
                    <p className="text-secondary" style={{ marginTop: '0.5rem' }}>
                      {edu.institution ? String(edu.institution) : 'Institution not specified'}
                      {edu.year && ` • ${String(edu.year)}`}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="card">
              <h3>🎯 Next Steps</h3>
              <ul style={{ marginTop: '1rem', paddingLeft: '1.5rem' }}>
                <li>Browse job openings that match your skills</li>
                <li>Apply to positions you're interested in</li>
                <li>Get invited for AI video interviews</li>
                <li>Receive feedback on your applications</li>
              </ul>
              <button 
                className="btn btn-primary" 
                onClick={() => navigate('/candidate/jobs')}
                style={{ marginTop: '1rem' }}
              >
                Browse Job Openings →
              </button>
            </div>
          </>
        )}
        </div>
      </div>
    </div>
  );
};

export default CVUpload;
