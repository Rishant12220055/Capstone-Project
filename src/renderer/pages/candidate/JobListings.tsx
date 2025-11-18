import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const JobListings: React.FC = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadJobs();
    checkAppliedJob();
  }, []);

  const loadJobs = async () => {
    try {
      const allJobs = await window.electronAPI.jobDescription.getAll();
      setJobs(allJobs);
    } catch (error) {
      console.error('Error loading jobs:', error);
    }
  };

  const checkAppliedJob = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const userName = localStorage.getItem('fullName') || localStorage.getItem('userName');
      
      if (!userId || !userName) return;

      const applications = await window.electronAPI.candidate.getApplicationsForUser(userId);
      const ids = new Set<string>();
      applications.forEach((a: any) => ids.add(String(a.jobDescriptionId)));
      setAppliedJobIds(ids);
    } catch (error) {
      console.error('Error checking application:', error);
    }
  };

  const filteredJobs = jobs.filter(job => {
    // Employment type filter
    if (filter !== 'all') {
      const jobType = job.employmentType?.toLowerCase().trim() || '';
      const filterType = filter.toLowerCase().trim();
      if (jobType !== filterType) return false;
    }
    
    // Department filter
    if (departmentFilter !== 'all') {
      const jobDept = job.department?.toLowerCase().trim() || '';
      const filterDept = departmentFilter.toLowerCase().trim();
      if (jobDept !== filterDept) return false;
    }
    
    // Location filter
    if (locationFilter !== 'all') {
      const jobLoc = job.location?.toLowerCase().trim() || '';
      const filterLoc = locationFilter.toLowerCase().trim();
      if (jobLoc !== filterLoc) return false;
    }
    
    return true;
  });

  // Get unique employment types and their counts
  const employmentTypeCounts = jobs.reduce((acc, job) => {
    const type = job.employmentType?.toLowerCase().trim() || 'unknown';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const availableTypes = Object.keys(employmentTypeCounts).sort();

  // Get unique departments and locations
  const departments = [...new Set(jobs.map(j => j.department?.trim()).filter(Boolean))].sort();
  const locations = [...new Set(jobs.map(j => j.location?.trim()).filter(Boolean))].sort();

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
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Job Listings</h1>
        <button className="btn btn-outline" onClick={() => navigate('/candidate/dashboard')}>
          ← Back to Dashboard
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Filters */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          {/* Employment Type Filter */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <strong>Type:</strong>
              <button 
                className={filter === 'all' ? 'btn btn-primary' : 'btn btn-outline'}
                onClick={() => setFilter('all')}
                style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
              >
                All ({jobs.length})
              </button>
              {availableTypes.map(type => (
                <button
                  key={type}
                  className={filter === type ? 'btn btn-primary' : 'btn btn-outline'}
                  onClick={() => setFilter(type)}
                  style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
                >
                  {type.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('-')} ({employmentTypeCounts[type]})
                </button>
              ))}
            </div>
          </div>

          {/* Department Filter */}
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <strong>Department:</strong>
              <button 
                className={departmentFilter === 'all' ? 'btn btn-primary' : 'btn btn-outline'}
                onClick={() => setDepartmentFilter('all')}
                style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
              >
                All
              </button>
              {departments.map(dept => (
                <button
                  key={dept}
                  className={departmentFilter === dept ? 'btn btn-primary' : 'btn btn-outline'}
                  onClick={() => setDepartmentFilter(dept)}
                  style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
                >
                  {dept}
                </button>
              ))}
            </div>
          </div>

          {/* Location Filter */}
          <div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <strong>Location:</strong>
              <button 
                className={locationFilter === 'all' ? 'btn btn-primary' : 'btn btn-outline'}
                onClick={() => setLocationFilter('all')}
                style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
              >
                All
              </button>
              {locations.map(loc => (
                <button
                  key={loc}
                  className={locationFilter === loc ? 'btn btn-primary' : 'btn btn-outline'}
                  onClick={() => setLocationFilter(loc)}
                  style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          {/* Results count */}
          {(filter !== 'all' || departmentFilter !== 'all' || locationFilter !== 'all') && (
            <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#f1f5f9', borderRadius: '0.5rem' }}>
              <strong>{filteredJobs.length}</strong> {filteredJobs.length === 1 ? 'job' : 'jobs'} matching your filters
            </div>
          )}
        </div>

        {/* Job Listings */}
        {filteredJobs.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {filteredJobs.map((job) => (
              <div key={job.id} className="card" style={{ cursor: 'pointer' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                  <div>
                    <h2 style={{ margin: 0, marginBottom: '0.5rem' }}>{job.title}</h2>
                    <p className="text-secondary" style={{ margin: 0 }}>
                      {job.department} • {job.location} • {job.employmentType}
                    </p>
                  </div>
                  <span className="badge badge-success" style={{ fontSize: '0.875rem' }}>
                    {job.status || 'Active'}
                  </span>
                </div>

                <p style={{ marginBottom: '1rem', lineHeight: '1.6' }}>
                  {job.description?.substring(0, 200)}...
                </p>

                <div style={{ marginBottom: '1rem' }}>
                  <strong>Required Skills:</strong>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                    {job.requiredSkills?.map((skill: string, idx: number) => (
                      <span key={idx} className="badge badge-info">{skill}</span>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e2e8f0' }}>
                  <div>
                    <span className="text-secondary">Experience: {job.experienceLevel}</span>
                    {job.salary && (
                      <span className="text-secondary" style={{ marginLeft: '1rem' }}>💰 {job.salary}</span>
                    )}
                  </div>
                  {appliedJobIds.has(job.id.toString()) ? (
                    <span className="badge badge-success" style={{ padding: '0.5rem 1rem' }}>
                      ✓ Applied
                    </span>
                  ) : (
                    <button 
                      className="btn btn-primary"
                      onClick={() => navigate(`/candidate/jobs/${job.id}`)}
                    >
                      View Details & Apply
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="alert alert-info">
            No jobs found matching your filters. Try adjusting your search criteria.
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

export default JobListings;
