import React, { useState, useEffect } from 'react';
import { useNotification } from '../context/NotificationContext';
import { 
  ShieldAlert, UserPlus, Trash2, Eye, ShieldCheck, 
  Database, FileClock, RefreshCw, LayoutDashboard, 
  Cpu, Server
} from 'lucide-react';
import axios from 'axios';

const AdminDashboard = ({ activeTab, setActiveTab }) => {
  const { triggerNotification } = useNotification();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Local Sub-tab state
  const [adminSubTab, setAdminSubTab] = useState('overview'); // overview, users, logs

  // Create User Form State
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('employee');
  const [submitLoading, setSubmitLoading] = useState(false);

  // Synchronize parent's activeTab to local sub-tab
  useEffect(() => {
    if (activeTab) {
      if (activeTab === 'admin_dashboard') setAdminSubTab('overview');
      else if (activeTab === 'user_management') setAdminSubTab('users');
      else if (activeTab === 'activity_logs') setAdminSubTab('logs');
    }
  }, [activeTab]);

  const changeTab = (tabName) => {
    setAdminSubTab(tabName);
    if (setActiveTab) {
      if (tabName === 'overview') setActiveTab('admin_dashboard');
      else if (tabName === 'users') setActiveTab('user_management');
      else if (tabName === 'logs') setActiveTab('activity_logs');
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, logsRes] = await Promise.all([
        axios.get('/api/admin/dashboard-stats'),
        axios.get('/api/admin/users'),
        axios.get('/api/admin/activity-logs')
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
      setLogs(logsRes.data);
    } catch (err) {
      console.error(err);
      triggerNotification("Failed to load admin ledger from server!", "danger");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUsername || !newEmail || !newPassword) {
      triggerNotification("Please fill in all user profile details!", "warning");
      return;
    }
    
    setSubmitLoading(true);
    try {
      const res = await axios.post('/api/admin/users', {
        username: newUsername,
        email: newEmail,
        password: newPassword,
        role: newRole
      });
      triggerNotification(res.data.message, "success");
      
      // Reset form
      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('employee');
      
      // Refresh data lists
      fetchAdminData();
    } catch (err) {
      triggerNotification(err.response?.data?.message || "User creation failed!", "danger");
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeleteUser = async (userId, username) => {
    if (!confirm(`Are you absolutely sure you want to delete user account '${username}'?`)) {
      return;
    }
    
    try {
      const res = await axios.delete(`/api/admin/users/${userId}`);
      triggerNotification(res.data.message, "success");
      fetchAdminData();
    } catch (err) {
      triggerNotification(err.response?.data?.message || "User deletion failed!", "danger");
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.05)', borderTopColor: 'var(--accent-cyan)', borderRadius: '50%', animation: 'spin 1s infinite linear' }} />
      </div>
    );
  }

  return (
    <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
      
      {/* Dynamic Sub-tab Navigation */}
      <div className="glass-panel" style={{ padding: '8px', display: 'flex', gap: '8px', overflowX: 'auto', borderRadius: '12px' }}>
        <button 
          onClick={() => changeTab('overview')}
          className={`btn-secondary ${adminSubTab === 'overview' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: adminSubTab === 'overview' ? 'var(--accent-blue)' : 'none' }}
        >
          <LayoutDashboard size={16} style={{ marginRight: '6px' }} />
          <span>System Overview</span>
        </button>
        <button 
          onClick={() => changeTab('users')}
          className={`btn-secondary ${adminSubTab === 'users' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: adminSubTab === 'users' ? 'var(--accent-blue)' : 'none' }}
        >
          <UserPlus size={16} style={{ marginRight: '6px' }} />
          <span>User Provisioning</span>
        </button>
        <button 
          onClick={() => changeTab('logs')}
          className={`btn-secondary ${adminSubTab === 'logs' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: adminSubTab === 'logs' ? 'var(--accent-blue)' : 'none' }}
        >
          <FileClock size={16} style={{ marginRight: '6px' }} />
          <span>Security Audit Trail</span>
        </button>
      </div>

      {/* 1. Subpage: Overview */}
      {adminSubTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }} className="animate-slideup">
          {/* Top KPI Summary */}
          <div className="kpi-grid">
            <div className="glass-panel kpi-card">
              <div className="kpi-title">TOTAL REGISTERED USERS</div>
              <div className="kpi-val">{stats?.total_users || 0}</div>
              <div className="kpi-desc">Secure JWT session logins</div>
            </div>
            <div className="glass-panel kpi-card" style={{ borderColor: 'rgba(16,185,129,0.1)' }}>
              <div className="kpi-title">EMPLOYEE DIRECTORY</div>
              <div className="kpi-val">{stats?.total_employees || 0}</div>
              <div className="kpi-desc">Assigned to active organizational units</div>
            </div>
            <div className="glass-panel kpi-card" style={{ borderColor: 'rgba(245,158,11,0.1)' }}>
              <div className="kpi-title">PENDING LEAVE REVIEWS</div>
              <div className="kpi-val">{stats?.pending_leaves_count || 0}</div>
              <div className="kpi-desc">Awaiting HR manager resolution</div>
            </div>
            <div className="glass-panel kpi-card" style={{ borderColor: 'rgba(6,182,212,0.1)' }}>
              <div className="kpi-title">ACTIVE WORK TASKS</div>
              <div className="kpi-val">{stats?.active_tasks_count || 0}</div>
              <div className="kpi-desc">In-progress or pending deadlines</div>
            </div>
          </div>

          <div className="responsive-grid-2">
            
            {/* Widget 1: System Health & Agent Overview */}
            <div className="glass-panel" style={{ padding: '25px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                <Cpu size={20} style={{ color: 'var(--accent-cyan)' }} />
                <h3 style={{ fontSize: '1.15rem', color: '#fff' }}>Aegis AI Core Engines</h3>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {[
                  { name: "Recruitment Shortlist Agent", desc: "Evaluates candidates, scores resumes, ranks directory.", type: "Autonomous" },
                  { name: "Attendance Penalty Agent", desc: "Checks real-time clock-in lateness and absence anomalies.", type: "Rule-Based" },
                  { name: "Payroll Calculator Agent", desc: "Processes monthly ledgers, tax deductions, allowances.", type: "Autonomous" },
                  { name: "Performance KPI Agent", desc: "Grades staff output, computes weighted index and grades.", type: "Autonomous" },
                  { name: "Notification Mailer Agent", desc: "Dispatches automated logs, warnings, review notices.", type: "Passive" }
                ].map((agent, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    background: 'rgba(255, 255, 255, 0.02)',
                    borderRadius: '10px',
                    border: '1px solid var(--glass-border)'
                  }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff' }}>{agent.name}</span>
                        <span style={{ fontSize: '0.65rem', padding: '1px 6px', borderRadius: '4px', background: 'rgba(6, 182, 212, 0.1)', color: 'var(--accent-cyan)', fontWeight: 600 }}>{agent.type}</span>
                      </div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2.5px' }}>{agent.desc}</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }}></span>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#10b981' }}>ONLINE</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Widget 2: Department Staffing Breakdown */}
            <div className="glass-panel" style={{ padding: '25px', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                <Server size={20} style={{ color: 'var(--accent-cyan)' }} />
                <h3 style={{ fontSize: '1.15rem', color: '#fff' }}>Department Staffing Breakdown</h3>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', flex: 1, justifyContent: 'center' }}>
                {[
                  { name: 'Engineering', key: 'Engineering', color: 'var(--accent-cyan)' },
                  { name: 'Sales', key: 'Sales', color: '#10b981' },
                  { name: 'Marketing', key: 'Marketing', color: '#f59e0b' },
                  { name: 'HR Operations', key: 'HR', color: '#ec4899' },
                  { name: 'Finance', key: 'Finance', color: '#8b5cf6' }
                ].map((dep, index) => {
                  const count = stats?.department_distribution?.[dep.key] || 0;
                  const pct = Math.min(100, Math.round((count / Math.max(1, stats?.total_employees || 1)) * 100));
                  return (
                    <div key={index}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', fontSize: '0.8rem' }}>
                        <span style={{ fontWeight: 600, color: '#fff' }}>{dep.name}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>{count} Employee(s) ({pct}%)</span>
                      </div>
                      <div style={{ height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          background: dep.color,
                          width: `${pct}%`,
                          borderRadius: '4px',
                          boxShadow: `0 0 8px ${dep.color}aa`
                        }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 2. Subpage: User Provisioning */}
      {adminSubTab === 'users' && (
        <div className="responsive-grid-2 animate-slideup">
          {/* Create User Account Panel */}
          <div className="glass-panel" style={{ padding: '25px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <UserPlus size={20} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.15rem', color: '#fff' }}>Provision User Account</h3>
            </div>
            
            <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: '6px' }}>LOGIN USERNAME</label>
                  <input
                    type="text"
                    placeholder="e.g. johndoe"
                    className="form-input"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    disabled={submitLoading}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: '6px' }}>EMAIL ADDRESS</label>
                  <input
                    type="email"
                    placeholder="john.doe@company.com"
                    className="form-input"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    disabled={submitLoading}
                  />
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: '6px' }}>SECURE PASSWORD</label>
                  <input
                    type="password"
                    placeholder="Min 6 characters"
                    className="form-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={submitLoading}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: '6px' }}>ACCESS LEVEL ROLE</label>
                  <select
                    className="form-select"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    disabled={submitLoading}
                    style={{ background: '#0f172a' }}
                  >
                    <option value="employee">Employee</option>
                    <option value="hr">HR Manager</option>
                    <option value="admin">System Administrator</option>
                  </select>
                </div>
              </div>
              
              <button
                type="submit"
                disabled={submitLoading}
                className="btn-primary btn-glow"
                style={{ marginTop: '10px', alignSelf: 'flex-start' }}
              >
                <UserPlus size={16} />
                <span>{submitLoading ? 'Provisioning...' : 'Provision Account'}</span>
              </button>
            </form>
          </div>

          {/* Account Roster Table */}
          <div className="glass-panel" style={{ padding: '25px', display: 'flex', flexDirection: 'column', height: '420px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <Database size={20} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.15rem', color: '#fff' }}>Access Security Roster</h3>
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.username}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                      <td>
                        <span className={`badge ${
                          u.role === 'admin' ? 'badge-danger' : u.role === 'hr' ? 'badge-warning' : 'badge-info'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          onClick={() => handleDeleteUser(u.id, u.username)}
                          style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', padding: '4px' }}
                          title="Delete User Account"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. Subpage: Security Audit Trail */}
      {adminSubTab === 'logs' && (
        <div className="glass-panel animate-slideup" style={{ padding: '25px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <FileClock size={20} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.15rem', color: '#fff' }}>Security Activity Audit Trail</h3>
            </div>
            
            <button 
              onClick={fetchAdminData}
              className="btn-secondary" 
              style={{ padding: '8px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px', borderRadius: '8px' }}
            >
              <RefreshCw size={12} />
              <span>Refresh Logs</span>
            </button>
          </div>
          
          <div style={{ maxHeight: '500px', overflowY: 'auto', border: '1px solid var(--glass-border)', borderRadius: '12px' }}>
            <table className="custom-table" style={{ fontSize: '0.85rem' }}>
              <thead style={{ background: 'rgba(255,255,255,0.01)', position: 'sticky', top: 0, zIndex: 1 }}>
                <tr>
                  <th>Timestamp</th>
                  <th>Operator</th>
                  <th>Action Log Description</th>
                  <th>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--accent-cyan)' }}>
                      {log.username}
                    </td>
                    <td style={{ color: '#fff' }}>{log.action}</td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{log.ip_address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
