import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [role, setRole] = useState<'candidate' | 'recruiter'>('recruiter');
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isForgotPassword) {
        // Reset Password
        if (formData.newPassword !== formData.confirmPassword) {
          setError('Passwords do not match');
          setLoading(false);
          return;
        }

        if (formData.newPassword.length < 6) {
          setError('Password must be at least 6 characters');
          setLoading(false);
          return;
        }

        const result = await window.electronAPI.auth.resetPassword(
          formData.username,
          formData.email,
          formData.newPassword
        );
        
        if (result.success) {
          setSuccess('Password reset successfully! Please login with your new password.');
          setFormData({ username: formData.username, fullName: '', email: '', password: '', newPassword: '', confirmPassword: '' });
          setTimeout(() => {
            setIsForgotPassword(false);
            setIsLogin(true);
            setSuccess('');
          }, 2000);
        } else {
          setError(result.error || 'Password reset failed');
        }
      } else if (isLogin) {
        // Login
        const result = await window.electronAPI.auth.login(formData.username, formData.password);
        
        if (result.success) {
          // Store user info in localStorage
          localStorage.setItem('userId', result.user.id);
          localStorage.setItem('username', result.user.username);
          localStorage.setItem('userRole', result.user.role);
          localStorage.setItem('userEmail', result.user.email);
          localStorage.setItem('fullName', result.user.fullName || result.user.username);
          
          // Navigate based on role
          if (result.user.role === 'candidate') {
            navigate('/candidate/dashboard');
          } else {
            navigate('/recruiter/dashboard');
          }
        } else {
          setError(result.error || 'Login failed');
        }
      } else {
        // Register
        const result = await window.electronAPI.auth.register(
          formData.username,
          formData.email,
          formData.password,
          role,
          formData.fullName
        );
        
        if (result.success) {
          setError('');
          alert('Account created successfully! Please login.');
          setIsLogin(true);
          setFormData({ username: formData.username, fullName: '', email: '', password: '', newPassword: '', confirmPassword: '' });
        } else {
          setError(result.error || 'Registration failed');
        }
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '2rem'
    }}>
      <div className="card" style={{ maxWidth: '450px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Quick Screening</h1>
          <p className="text-secondary">AI-Powered Candidate Screening Platform</p>
        </div>

        <div style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.5rem',
          padding: '0.25rem',
          background: '#f1f5f9',
          borderRadius: '8px'
        }}>
          {!isForgotPassword && (
            <>
              <button
                className={isLogin ? 'btn btn-primary' : 'btn btn-outline'}
                onClick={() => {
                  setIsLogin(true);
                  setError('');
                  setSuccess('');
                }}
                style={{ flex: 1 }}
              >
                Login
              </button>
              <button
                className={!isLogin ? 'btn btn-primary' : 'btn btn-outline'}
                onClick={() => {
                  setIsLogin(false);
                  setError('');
                  setSuccess('');
                }}
                style={{ flex: 1 }}
              >
                Sign Up
              </button>
            </>
          )}
          {isForgotPassword && (
            <button
              className="btn btn-outline"
              onClick={() => {
                setIsForgotPassword(false);
                setIsLogin(true);
                setError('');
                setSuccess('');
              }}
              style={{ width: '100%' }}
            >
              ← Back to Login
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          {success && (
            <div style={{
              padding: '0.75rem',
              marginBottom: '1rem',
              background: '#d1fae5',
              border: '1px solid #10b981',
              borderRadius: '6px',
              color: '#047857',
              fontSize: '0.875rem'
            }}>
              {success}
            </div>
          )}

          {error && (
            <div style={{
              padding: '0.75rem',
              marginBottom: '1rem',
              background: '#fee2e2',
              border: '1px solid #ef4444',
              borderRadius: '6px',
              color: '#dc2626',
              fontSize: '0.875rem'
            }}>
              {error}
            </div>
          )}

          {!isForgotPassword && !isLogin && (
            <div className="form-group">
              <label className="form-label">Role</label>
              <select
                className="form-input"
                value={role}
                onChange={(e) => setRole(e.target.value as 'candidate' | 'recruiter')}
              >
                <option value="candidate">👤 Candidate</option>
                <option value="recruiter">💼 Recruiter</option>
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-input"
              placeholder="Enter your username"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />
          </div>

          {isForgotPassword && (
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                placeholder="Enter your registered email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
          )}

          {isForgotPassword && (
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter new password"
                value={formData.newPassword}
                onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                required
                minLength={6}
              />
            </div>
          )}

          {isForgotPassword && (
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Confirm new password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                required
                minLength={6}
              />
            </div>
          )}

          {!isForgotPassword && !isLogin && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              />
            </div>
          )}

          {!isLogin && (
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
          )}

          {!isForgotPassword && (
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter your password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                minLength={6}
              />
            </div>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '1rem' }}
            disabled={loading}
          >
            {loading ? 'Please wait...' : (isForgotPassword ? 'Reset Password' : isLogin ? 'Login' : 'Sign Up')}
          </button>

          {isLogin && !isForgotPassword && (
            <div style={{ marginTop: '1rem', textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(true);
                  setError('');
                  setSuccess('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#667eea',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  textDecoration: 'underline'
                }}
              >
                Forgot Password?
              </button>
            </div>
          )}
        </form>

        <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#f8fafc', borderRadius: '6px' }}>
          <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '0 0 0.5rem 0', fontWeight: '600' }}>
            Demo Accounts:
          </p>
          <p style={{ fontSize: '0.75rem', color: '#475569', margin: 0 }}>
            <strong>Recruiter:</strong> username: <code>recruiter</code>, password: <code>recruiter123</code>
          </p>
          <p style={{ fontSize: '0.75rem', color: '#475569', margin: '0.25rem 0 0 0' }}>
            <strong>Admin:</strong> username: <code>admin</code>, password: <code>admin123</code>
          </p>
        </div>

        <div style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.875rem', color: '#64748b' }}>
          {isLogin ? (
            <p>Find the perfect candidates with AI-powered screening.</p>
          ) : (
            <p>Create an account to get started with Quick Screening.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
