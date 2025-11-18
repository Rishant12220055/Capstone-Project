import React, { useEffect, useState } from 'react';

const Interviews: React.FC = () => {
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const all = await window.electronAPI.interview.getAll();
        setInterviews(all);
      } catch (e) {
        console.error('Failed to load interviews:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <div className="card" style={{ margin: '2rem' }}>Loading interviews...</div>;
  }

  return (
    <div style={{ padding: '2rem' }}>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h2>🎥 Interviews</h2>
        <p className="text-secondary">Review scheduled and completed interviews</p>
      </div>

      <div className="card" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: '0.5rem', alignItems: 'center' }}>
        <strong>Candidate</strong>
        <strong>Job</strong>
        <strong>Status</strong>
        <strong>Overall</strong>
        <strong>Actions</strong>
      </div>

      {interviews.map((i) => (
        <div key={i.id} className="card" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: '0.5rem', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 600 }}>{i.candidate_name || i.candidate_id}</div>
            <div className="text-secondary" style={{ fontSize: '0.85rem' }}>{i.candidate_email}</div>
          </div>
          <div>{i.job_title || i.job_description_id}</div>
          <div>
            <span className={`badge ${i.status === 'completed' ? 'badge-success' : i.status === 'in-progress' ? 'badge-primary' : 'badge-info'}`}>{(i.status || 'scheduled').toUpperCase()}</span>
          </div>
          <div>{i.overall_score ? `${i.overall_score.toFixed(1)}/100` : '-'}</div>
          <div>
            <button className="btn btn-outline" onClick={() => setSelected(i)}>View</button>
          </div>
        </div>
      ))}

      {selected && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <h3>Interview #{selected.id} • {selected.candidate_name || selected.candidate_id}</h3>
            <button className="btn btn-outline" onClick={() => setSelected(null)}>Close</button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
            <div className="card"><strong>Overall</strong><div>{selected.overall_score?.toFixed?.(1) || '-'}/100</div></div>
            <div className="card"><strong>Technical</strong><div>{selected.technical_score?.toFixed?.(1) || '-'}/100</div></div>
            <div className="card"><strong>Behavioral</strong><div>{selected.behavioral_score?.toFixed?.(1) || '-'}/100</div></div>
            <div className="card"><strong>Confidence</strong><div>{selected.confidence_score?.toFixed?.(1) || '-'}/100</div></div>
          </div>

          <div style={{ marginTop: '1rem' }}>
            <h4>Questions & Answers</h4>
            {(selected.questions || []).map((q: any, idx: number) => {
              const ans = (selected.answers || []).find((a: any) => a.questionId === q.id);
              return (
                <div key={q.id} className="card" style={{ marginTop: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{idx + 1}. {q.question}</div>
                      <div className="text-secondary" style={{ fontSize: '0.85rem' }}>Type: {q.type} • Category: {q.category}</div>
                    </div>
                    <div>
                      <span className="badge badge-info">Expected: {q.expectedKeywords?.slice(0,5).join(', ')}</span>
                    </div>
                  </div>
                  {ans ? (
                    <div style={{ marginTop: '0.5rem' }}>
                      <div style={{ marginBottom: '0.25rem' }}><strong>Transcript:</strong></div>
                      <div style={{ background: '#f8fafc', padding: '0.5rem', borderRadius: 6 }}>{ans.transcript}</div>
                      <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <span className="badge badge-success">Tech: {ans.technicalScore}</span>
                        <span className="badge badge-primary">Confidence: {ans.confidence}</span>
                        <span className="badge badge-secondary">Duration: {Math.round(ans.duration)}s</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-secondary" style={{ marginTop: '0.5rem' }}>No answer recorded.</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default Interviews;
