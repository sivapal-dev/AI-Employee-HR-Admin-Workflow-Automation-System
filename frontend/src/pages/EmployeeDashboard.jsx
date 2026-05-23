import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { 
  Clock, CalendarDays, FileText, CheckSquare, 
  User, RefreshCw, Sparkles, Send, Play, AlertTriangle, Download, ClipboardList
} from 'lucide-react';
import axios from 'axios';

const EmployeeDashboard = ({ activeTab, setActiveTab }) => {
  const { user, employeeProfile } = useAuth();
  const { triggerNotification } = useNotification();
  const [empSubTab, setEmpSubTab] = useState('attendance'); // attendance, leaves, tasks, payroll, profile
  const [stats, setStats] = useState(null);
  const [attendanceData, setAttendanceData] = useState({ records: [], absence_risk_prediction: null });
  const [myLeaves, setMyLeaves] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [myPayslips, setMyPayslips] = useState([]);
  const [loading, setLoading] = useState(true);

  // Synchronize parent's activeTab to local sub-tab
  useEffect(() => {
    if (activeTab) {
      if (activeTab === 'emp_dashboard') setEmpSubTab('attendance');
      else if (activeTab === 'emp_attendance') setEmpSubTab('attendance');
      else if (activeTab === 'emp_leaves') setEmpSubTab('leaves');
      else if (activeTab === 'emp_tasks') setEmpSubTab('tasks');
      else if (activeTab === 'emp_payroll') setEmpSubTab('payroll');
      else if (activeTab === 'profile') setEmpSubTab('profile');
    }
  }, [activeTab]);

  const changeTab = (tabName) => {
    setEmpSubTab(tabName);
    if (setActiveTab) {
      if (tabName === 'attendance') setActiveTab('emp_attendance');
      else if (tabName === 'leaves') setActiveTab('emp_leaves');
      else if (tabName === 'tasks') setActiveTab('emp_tasks');
      else if (tabName === 'payroll') setActiveTab('emp_payroll');
      else if (tabName === 'profile') setActiveTab('profile');
    }
  };

  // Form states
  const [leaveType, setLeaveType] = useState('Sick');
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveSubmitLoading, setLeaveSubmitLoading] = useState(false);

  useEffect(() => {
    loadEmployeeDashboard();
  }, [empSubTab]);

  const loadEmployeeDashboard = async () => {
    setLoading(true);
    try {
      // 1. Load general stats
      const statsRes = await axios.get('/api/employee/dashboard-stats');
      setStats(statsRes.data);

      // 2. Load tab-specific lists
      if (empSubTab === 'attendance') {
        const res = await axios.get('/api/employee/attendance/history');
        setAttendanceData(res.data);
      } else if (empSubTab === 'leaves') {
        const res = await axios.get('/api/employee/leaves');
        setMyLeaves(res.data);
      } else if (empSubTab === 'tasks') {
        const res = await axios.get('/api/employee/tasks');
        setMyTasks(res.data);
      } else if (empSubTab === 'payroll') {
        const res = await axios.get('/api/employee/payroll');
        setMyPayslips(res.data);
      }
    } catch (err) {
      console.error(err);
      triggerNotification("Failed to synchronize employee records!", "danger");
    } finally {
      setLoading(false);
    }
  };

  // Submit Leave request
  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    if (!leaveStart || !leaveEnd) {
      triggerNotification("Please choose start and end dates!", "warning");
      return;
    }

    setLeaveSubmitLoading(true);
    try {
      const res = await axios.post('/api/employee/leaves', {
        leave_type: leaveType,
        start_date: leaveStart,
        end_date: leaveEnd,
        reason: leaveReason
      });
      triggerNotification(res.data.message, "success");
      
      // Reset form
      setLeaveStart('');
      setLeaveEnd('');
      setLeaveReason('');
      
      // Refresh list
      loadEmployeeDashboard();
    } catch (err) {
      triggerNotification(err.response?.data?.message || "Leave request failed!", "danger");
    } finally {
      setLeaveSubmitLoading(false);
    }
  };

  // Update Task Status (completed tasks raise KPI)
  const handleUpdateTaskStatus = async (taskId, currentStatus) => {
    let nextStatus = 'In_Progress';
    if (currentStatus === 'Pending') nextStatus = 'In_Progress';
    else if (currentStatus === 'In_Progress') nextStatus = 'Completed';
    else if (currentStatus === 'Completed') nextStatus = 'Pending';
    
    try {
      const res = await axios.put(`/api/employee/tasks/${taskId}`, { status: nextStatus });
      triggerNotification(`Task progress updated to: ${nextStatus}!`, "success");
      loadEmployeeDashboard();
    } catch (err) {
      triggerNotification(err.response?.data?.message || "Task update failed!", "danger");
    }
  };

  const handleDownloadPayslip = (payId, month, year) => {
    window.open(`/api/employee/payroll/${payId}/pdf`, '_blank');
    triggerNotification(`Downloading paystub PDF for ${month} ${year}!`, "success");
  };

  if (loading && !stats) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.05)', borderTopColor: 'var(--accent-cyan)', borderRadius: '50%', animation: 'spin 1s infinite linear' }} />
      </div>
    );
  }

  return (
    <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
      
      {/* 1. Global KPI Metrics cards */}
      <div className="kpi-grid">
        <div className="glass-panel kpi-card">
          <div className="kpi-title">LEAVE BALANCE</div>
          <div className="kpi-val">{stats?.leave_balance ?? 15}</div>
          <div className="kpi-desc">Days remaining of 15 annual leaves</div>
        </div>
        <div className="glass-panel kpi-card" style={{ borderColor: 'rgba(245,158,11,0.1)' }}>
          <div className="kpi-title">PENDING WORK ITEMS</div>
          <div className="kpi-val">{stats?.pending_tasks_count ?? 0}</div>
          <div className="kpi-desc">Deliverables in active backlog</div>
        </div>
        <div className="glass-panel kpi-card" style={{ borderColor: 'rgba(16,185,129,0.1)' }}>
          <div className="kpi-title">TOTAL CLOCK-INS</div>
          <div className="kpi-val">{stats?.attendance_count ?? 0}</div>
          <div className="kpi-desc">Including {stats?.late_days_count ?? 0} late clock-in flags</div>
        </div>
        <div className="glass-panel kpi-card" style={{ borderColor: 'rgba(6,182,212,0.1)' }}>
          <div className="kpi-title">LAST REMITTANCE</div>
          <div className="kpi-val">
            {stats?.last_payslip ? `$${stats.last_payslip.net_salary.toLocaleString()}` : '$-'}
          </div>
          <div className="kpi-desc">
            {stats?.last_payslip ? `Paid for ${stats.last_payslip.month} ${stats.last_payslip.year}` : 'No processed payslips found'}
          </div>
        </div>
      </div>

      {/* Dynamic Employee Sub-tab navigation */}
      <div className="glass-panel" style={{ padding: '8px', display: 'flex', gap: '8px', overflowX: 'auto', borderRadius: '12px' }}>
        <button 
          onClick={() => changeTab('attendance')}
          className={`btn-secondary ${empSubTab === 'attendance' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: empSubTab === 'attendance' ? 'var(--accent-blue)' : 'none' }}
        >
          <Clock size={16} style={{ marginRight: '6px' }} />
          <span>Attendance Clock</span>
        </button>
        <button 
          onClick={() => changeTab('leaves')}
          className={`btn-secondary ${empSubTab === 'leaves' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: empSubTab === 'leaves' ? 'var(--accent-blue)' : 'none' }}
        >
          <CalendarDays size={16} style={{ marginRight: '6px' }} />
          <span>Time Off Planner</span>
        </button>
        <button 
          onClick={() => changeTab('tasks')}
          className={`btn-secondary ${empSubTab === 'tasks' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: empSubTab === 'tasks' ? 'var(--accent-blue)' : 'none' }}
        >
          <CheckSquare size={16} style={{ marginRight: '6px' }} />
          <span>Task Board</span>
        </button>
        <button 
          onClick={() => changeTab('payroll')}
          className={`btn-secondary ${empSubTab === 'payroll' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: empSubTab === 'payroll' ? 'var(--accent-blue)' : 'none' }}
        >
          <FileText size={16} style={{ marginRight: '6px' }} />
          <span>Earnings & Payslips</span>
        </button>
        <button 
          onClick={() => changeTab('profile')}
          className={`btn-secondary ${empSubTab === 'profile' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: empSubTab === 'profile' ? 'var(--accent-blue)' : 'none' }}
        >
          <User size={16} style={{ marginRight: '6px' }} />
          <span>My Profile</span>
        </button>
      </div>

      {/* 2. Employee Dashboard Tab Sections */}
      
      {empSubTab === 'attendance' && (
        <div className="responsive-grid-2-1">
          
          {/* History table */}
          <div className="glass-panel" style={{ padding: '25px' }}>
            <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Clock size={20} style={{ color: 'var(--accent-cyan)' }} />
                <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>Clock-in Logs</h3>
              </div>
              <button onClick={loadEmployeeDashboard} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <RefreshCw size={15} />
              </button>
            </div>
            
            <div style={{ overflowX: 'auto' }}>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Hours Worked</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceData.records.map((r, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 600 }}>{r.date}</td>
                      <td>{r.check_in || '-'}</td>
                      <td>{r.check_out || '-'}</td>
                      <td style={{ fontWeight: 600 }}>{r.hours_worked > 0 ? `${r.hours_worked} hrs` : '-'}</td>
                      <td>
                        <span className={`badge ${
                          r.status === 'Present' ? 'badge-success' : r.status === 'Late' ? 'badge-warning' : 'badge-danger'
                        }`}>{r.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* AI Absence risk predictor panel */}
          <div className="glass-panel" style={{ padding: '25px', display: 'flex', flexDirection: 'column', gap: '20px', height: 'fit-content' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={18} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>AI Attendance Predictor</h3>
            </div>
            
            {attendanceData.absence_risk_prediction ? (
              <div className="animate-slideup" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                
                {/* Visual Risk Meter */}
                <div style={{
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--glass-border)',
                  padding: '20px',
                  borderRadius: '16px',
                  textAlign: 'center',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  {/* Glowing vertical left bar based on risk level */}
                  <div style={{
                    position: 'absolute',
                    top: 0, left: 0, width: '4px', height: '100%',
                    backgroundColor: attendanceData.absence_risk_prediction.risk_level === 'High' ? 'var(--color-danger)' : 
                                    attendanceData.absence_risk_prediction.risk_level === 'Medium' ? 'var(--color-warning)' : 'var(--color-success)'
                  }} />
                  
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>UNPLANNED ABSENCE RISK</div>
                  <div style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: 'var(--font-family-title)', color: '#fff', margin: '4px 0' }}>
                    {attendanceData.absence_risk_prediction.risk_score}%
                  </div>
                  
                  <span className={`badge ${
                    attendanceData.absence_risk_prediction.risk_level === 'High' ? 'badge-danger' : 
                    attendanceData.absence_risk_prediction.risk_level === 'Medium' ? 'badge-warning' : 'badge-success'
                  }`} style={{ fontSize: '0.7rem' }}>
                    {attendanceData.absence_risk_prediction.risk_level} RISK LEVEL
                  </span>
                </div>

                {/* Predictor Reasoning */}
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <AlertTriangle size={13} style={{ color: 'var(--color-warning)' }} />
                    <span>AI ANALYTICAL INSIGHTS</span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: '1.45', background: 'rgba(15,23,42,0.4)', padding: '12px 15px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
                    {attendanceData.absence_risk_prediction.reason}
                  </p>
                </div>
                
                <div style={{ borderTop: '1px dashed var(--glass-border)', paddingTop: '12px', fontSize: '0.725rem', color: 'var(--text-muted)' }}>
                  * AI predicts upcoming attendance anomalies based on check-in hour variance, consecutive absences, and delay trends.
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Calculating prediction trends...</div>
            )}
          </div>

        </div>
      )}

      {empSubTab === 'leaves' && (
        <div className="responsive-grid-1-2">
          {/* Submit Leave request form */}
          <div className="glass-panel" style={{ padding: '25px', height: 'fit-content' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <CalendarDays size={18} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>Plan Time Off</h3>
            </div>
            
            <form onSubmit={handleSubmitLeave} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>LEAVE ALLOCATION TYPE</label>
                <select className="form-select" value={leaveType} onChange={(e) => setLeaveType(e.target.value)} style={{ background: '#0f172a' }}>
                  <option value="Sick">Sick Leave</option>
                  <option value="Casual">Casual Leave</option>
                  <option value="Annual">Annual Paid Vacation</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>START DATE</label>
                  <input type="date" className="form-input" value={leaveStart} onChange={(e) => setLeaveStart(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>END DATE</label>
                  <input type="date" className="form-input" value={leaveEnd} onChange={(e) => setLeaveEnd(e.target.value)} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>EXPLANATORY REASON</label>
                <textarea rows="3" placeholder="Explain the request context..." className="form-textarea" value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} />
              </div>

              <button type="submit" disabled={leaveSubmitLoading} className="btn-primary btn-glow" style={{ marginTop: '10px', justifyContent: 'center' }}>
                <Send size={15} />
                <span>{leaveSubmitLoading ? 'Submitting...' : 'Submit Request'}</span>
              </button>
            </form>
          </div>

          {/* History */}
          <div className="glass-panel" style={{ padding: '25px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <CalendarDays size={20} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>My Leave Request History</h3>
            </div>
            
            <div style={{ overflowX: 'auto' }}>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Dates Duration</th>
                    <th>Reason</th>
                    <th>HR Approver</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {myLeaves.map((l) => (
                    <tr key={l.id}>
                      <td style={{ fontWeight: 600 }}>{l.leave_type}</td>
                      <td>
                        <div style={{ fontSize: '0.9rem' }}>{l.start_date} to {l.end_date}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          ({((new Date(l.end_date) - new Date(l.start_date)) / 86400000) + 1} day(s))
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontStyle: 'italic', maxWidth: '200px' }}>"{l.reason || '-'}"</td>
                      <td style={{ color: 'var(--accent-cyan)' }}>{l.approver_name || 'Awaiting Review'}</td>
                      <td>
                        <span className={`badge ${
                          l.status === 'Approved' ? 'badge-success' : l.status === 'Rejected' ? 'badge-danger' : 'badge-warning'
                        }`}>{l.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {empSubTab === 'tasks' && (
        <div className="glass-panel" style={{ padding: '25px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <ClipboardList size={20} style={{ color: 'var(--accent-cyan)' }} />
            <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>My Personal Task Board</h3>
          </div>
          
          <div className="responsive-grid-2">
            {myTasks.map((t) => (
              <div 
                key={t.id} 
                className="glass-panel" 
                style={{ 
                  padding: '20px', 
                  borderLeft: `4px solid ${
                    t.status === 'Completed' ? 'var(--color-success)' : 
                    t.status === 'In_Progress' ? 'var(--color-warning)' : 'var(--border-slate)'
                  }`,
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, textDecoration: t.status === 'Completed' ? 'line-through' : 'none', color: t.status === 'Completed' ? 'var(--text-muted)' : '#fff' }}>
                    {t.title}
                  </h4>
                  
                  <span className={`badge ${
                    t.status === 'Completed' ? 'badge-success' : 
                    t.status === 'In_Progress' ? 'badge-warning' : 'badge-info'
                  }`} style={{ fontSize: '0.65rem' }}>
                    {t.status}
                  </span>
                </div>
                
                <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: '1.4' }}>
                  {t.description || 'No descriptive context added.'}
                </p>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '12px' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Due Deadline: <span style={{ color: 'var(--color-danger)', fontWeight: 600 }}>{t.due_date}</span>
                  </div>
                  
                  <button 
                    onClick={() => handleUpdateTaskStatus(t.id, t.status)}
                    className="btn-primary" 
                    style={{
                      padding: '6px 12px',
                      fontSize: '0.75rem',
                      borderRadius: '8px',
                      background: t.status === 'Completed' ? 'rgba(255,255,255,0.06)' : 'linear-gradient(135deg, var(--royal-blue) 0%, var(--accent-blue) 100%)',
                      boxShadow: 'none'
                    }}
                  >
                    {t.status === 'Completed' && 'Reopen Task'}
                    {t.status === 'In_Progress' && 'Mark Complete'}
                    {t.status === 'Pending' && 'Start Work'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          
          <div style={{ background: 'rgba(6, 182, 212, 0.03)', border: '1px dashed rgba(6, 182, 212, 0.2)', padding: '15px', borderRadius: '12px', marginTop: '25px', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} style={{ color: 'var(--accent-cyan)' }} />
            <span>Completing assigned tasks on or before deadlines boosts your score in the AI Performance evaluation engine!</span>
          </div>
        </div>
      )}

      {empSubTab === 'payroll' && (
        <div className="glass-panel" style={{ padding: '25px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <FileText size={20} style={{ color: 'var(--accent-cyan)' }} />
            <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>My Paid Payrolls Ledger</h3>
          </div>
          
          <div style={{ overflowX: 'auto' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Base Pay</th>
                  <th>Allowances</th>
                  <th>Deductions</th>
                  <th>Withholding Tax</th>
                  <th>Net salary</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'center' }}>Official Document</th>
                </tr>
              </thead>
              <tbody>
                {myPayslips.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.month} {p.year}</td>
                    <td>${p.basic_salary.toFixed(2)}</td>
                    <td style={{ color: 'var(--color-success)' }}>+${p.allowances.toFixed(2)}</td>
                    <td style={{ color: 'var(--color-danger)' }}>-${p.deductions.toFixed(2)}</td>
                    <td style={{ color: 'var(--color-danger)' }}>-${p.tax.toFixed(2)}</td>
                    <td style={{ fontWeight: 700, color: 'var(--accent-cyan)', fontSize: '0.95rem' }}>${p.net_salary.toFixed(2)}</td>
                    <td>
                      <span className="badge badge-success">Processed</span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button 
                        onClick={() => handleDownloadPayslip(p.id, p.month, p.year)}
                        className="btn-primary" 
                        style={{ padding: '6px 12px', fontSize: '0.75rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(37, 99, 235, 0.15) 100%)', border: '1px solid rgba(6, 182, 212, 0.3)', boxShadow: 'none', color: 'var(--accent-cyan)' }}
                      >
                        <Download size={12} />
                        <span>Download PDF</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {empSubTab === 'profile' && employeeProfile && (
        <div className="glass-panel" style={{ padding: '40px', maxWidth: '600px', margin: '0 auto', textAlign: 'center', position: 'relative' }}>
          {/* Avatar Icon */}
          <div style={{
            width: '90px',
            height: '90px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--royal-blue) 0%, var(--accent-cyan) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '2.5rem',
            fontWeight: 800,
            color: '#fff',
            margin: '0 auto 20px auto',
            boxShadow: '0 0 25px rgba(6,182,212,0.3)',
            border: '2px solid rgba(255,255,255,0.1)'
          }}>
            {employeeProfile.first_name[0]}
          </div>

          <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#fff' }}>
            {employeeProfile.first_name} {employeeProfile.last_name}
          </h3>
          <p style={{ color: 'var(--accent-cyan)', fontWeight: 600, fontSize: '0.9rem', marginTop: '2px' }}>
            {employeeProfile.designation}
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
            {employeeProfile.department} Department
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '15px',
            marginTop: '30px',
            textAlign: 'left',
            borderTop: '1px solid var(--glass-border)',
            paddingTop: '25px'
          }}>
            <div style={{ background: 'rgba(255,255,255,0.01)', padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>EMAIL ID</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff', marginTop: '2px' }}>{employeeProfile.email}</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.01)', padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>PHONE NO</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff', marginTop: '2px' }}>{employeeProfile.phone || '-'}</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.01)', padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>DATE OF JOINING</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fff', marginTop: '2px' }}>{employeeProfile.date_of_joining}</div>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.01)', padding: '12px 16px', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>EMPLOYMENT STATUS</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-success)', marginTop: '2px' }}>{employeeProfile.status.toUpperCase()}</div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default EmployeeDashboard;
