import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Sparkles, Shield, User, Lock, ArrowRight } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const { triggerNotification } = useNotification();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      triggerNotification("Please enter both username and password!", "warning");
      return;
    }
    
    setLoading(true);
    const result = await login(username, password);
    setLoading(false);
    
    if (result.success) {
      triggerNotification("Authenticated successfully! Welcome back to Aegis.", "success");
    } else {
      triggerNotification(result.message, "danger");
    }
  };

  // Automated credential fillers for testing
  const handleQuickFill = (userType) => {
    if (userType === 'admin') {
      setUsername('admin');
      setPassword('admin123');
    } else if (userType === 'hr') {
      setUsername('hr_manager');
      setPassword('hr123');
    } else if (userType === 'employee') {
      setUsername('employee_user');
      setPassword('employee123');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      position: 'relative'
    }}>
      {/* Background visual glowing bubbles */}
      <div style={{
        position: 'absolute',
        width: '450px',
        height: '450px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(37,99,235,0.2) 0%, transparent 70%)',
        top: '10%',
        left: '20%',
        filter: 'blur(30px)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        width: '350px',
        height: '350px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, transparent 70%)',
        bottom: '15%',
        right: '15%',
        filter: 'blur(40px)',
        pointerEvents: 'none'
      }} />

      {/* Login Card Panel */}
      <div className="glass-panel animate-slideup" style={{
        width: '100%',
        maxWidth: '460px',
        padding: '40px',
        border: '1px solid rgba(255,255,255,0.1)',
        position: 'relative',
        zIndex: 10
      }}>
        {/* Header Logo */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '30px', textAlign: 'center' }}>
          <div style={{
            background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.2), rgba(6, 182, 212, 0.2))',
            width: '60px',
            height: '60px',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px',
            border: '1px solid rgba(6, 182, 212, 0.3)'
          }}>
            <Sparkles size={30} style={{ color: 'var(--accent-cyan)' }} />
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, background: 'linear-gradient(to right, #ffffff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Aegis Smart HR
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            AI Agent-Based Workforce Automation Portal
          </p>
        </div>

        {/* Input Fields */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>USER LOGIN ID</label>
            <div style={{ position: 'relative' }}>
              <User size={16} style={{ position: 'absolute', left: '16px', top: '15px', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Enter username"
                className="form-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={{ paddingLeft: '48px' }}
                disabled={loading}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>SECURITY PASSWORD</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '16px', top: '15px', color: 'var(--text-muted)' }} />
              <input
                type="password"
                placeholder="Enter password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingLeft: '48px' }}
                disabled={loading}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary btn-glow"
            style={{ width: '100%', marginTop: '10px', justifyContent: 'center', height: '48px' }}
          >
            <span>{loading ? 'Authenticating...' : 'Sign In Now'}</span>
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        {/* Demo Accounts Panel */}
        <div style={{
          marginTop: '30px',
          paddingTop: '20px',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
            <Shield size={12} />
            <span>QUICK ACCESS SEED ACCOUNTS</span>
          </div>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
            <button
              onClick={() => handleQuickFill('admin')}
              className="btn-secondary"
              style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '8px' }}
              disabled={loading}
            >
              Admin Demo
            </button>
            <button
              onClick={() => handleQuickFill('hr')}
              className="btn-secondary"
              style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '8px' }}
              disabled={loading}
            >
              HR Lead
            </button>
            <button
              onClick={() => handleQuickFill('employee')}
              className="btn-secondary"
              style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '8px' }}
              disabled={loading}
            >
              Employee
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
