import React, { useState } from 'react';

const Settings: React.FC = () => {
  const [dataRetention, setDataRetention] = useState('90');
  const [cloudSync, setCloudSync] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const handleSave = async () => {
    try {
      await window.electronAPI.settings.set('dataRetention', dataRetention);
      await window.electronAPI.settings.set('cloudSync', cloudSync.toString());
      alert('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings');
    }
  };

  const handleSeedData = async () => {
    if (!confirm('This will add sample job descriptions and candidates to the database. Continue?')) {
      return;
    }

    setSeeding(true);
    try {
      // Seed job descriptions
      await window.electronAPI.seed.jobDescriptions();
      alert('Sample data added successfully! You can now view 8 job descriptions.');
    } catch (error) {
      console.error('Error seeding data:', error);
      alert('Failed to seed data. Please try again.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Settings</h1>
      <p className="text-secondary" style={{ marginBottom: '2rem' }}>
        Configure application preferences and privacy options
      </p>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>🗄️ Sample Data</h3>
        <p className="text-secondary">
          Seed the database with sample job descriptions for testing
        </p>
        <button 
          className="btn btn-primary" 
          onClick={handleSeedData}
          disabled={seeding}
          style={{ marginTop: '1rem' }}
        >
          {seeding ? '⏳ Seeding Data...' : '🌱 Add Sample Job Descriptions'}
        </button>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>Data Retention</h3>
        <div className="form-group">
          <label className="form-label">Auto-delete interview recordings after (days)</label>
          <input 
            type="number" 
            className="form-input" 
            value={dataRetention}
            onChange={(e) => setDataRetention(e.target.value)}
          />
          <p className="text-secondary text-sm mt-2">
            Interview videos will be automatically deleted after this period to save storage.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>Cloud Sync (Optional)</h3>
        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input 
              type="checkbox" 
              checked={cloudSync}
              onChange={(e) => setCloudSync(e.target.checked)}
            />
            <span>Enable cloud backup</span>
          </label>
          <p className="text-secondary text-sm mt-2">
            Sync candidate data to cloud for backup and multi-device access. (Coming in Phase 4)
          </p>
        </div>
      </div>

      <div className="card">
        <h3>Privacy & Security</h3>
        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input type="checkbox" defaultChecked />
            <span>Encrypt local storage</span>
          </label>
          <p className="text-secondary text-sm mt-2">
            All resume documents and interview recordings are encrypted on disk.
          </p>
        </div>
      </div>

      <div style={{ marginTop: '2rem' }}>
        <button className="btn btn-primary" onClick={handleSave}>Save Settings</button>
      </div>
    </div>
  );
};

export default Settings;
