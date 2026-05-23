import React, { useState, useEffect } from 'react';
import { useNotification } from '../context/NotificationContext';
import { 
  Users, Briefcase, CalendarDays, FileText, UserPlus, 
  TrendingUp, RefreshCw, Sparkles, Download, Check, X, Play, Award, HelpCircle
} from 'lucide-react';
import axios from 'axios';

const HRDashboard = ({ activeTab, setActiveTab }) => {
  const { triggerNotification } = useNotification();
  const [subTab, setSubTab] = useState('employees'); // employees, recruitment, leaves, payroll, performance
  const [employees, setEmployees] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payrollList, setPayrollList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Synchronize parent's activeTab to local sub-tab
  useEffect(() => {
    if (activeTab) {
      if (activeTab === 'hr_dashboard') setSubTab('employees');
      else if (activeTab === 'employee_mgmt') setSubTab('employees');
      else if (activeTab === 'recruitment') setSubTab('recruitment');
      else if (activeTab === 'leave_approvals') setSubTab('leaves');
      else if (activeTab === 'payroll_mgmt') setSubTab('payroll');
      else if (activeTab === 'performance') setSubTab('performance');
    }
  }, [activeTab]);

  const changeTab = (tabName) => {
    setSubTab(tabName);
    if (setActiveTab) {
      if (tabName === 'employees') setActiveTab('employee_mgmt');
      else if (tabName === 'recruitment') setActiveTab('recruitment');
      else if (tabName === 'leaves') setActiveTab('leave_approvals');
      else if (tabName === 'payroll') setActiveTab('payroll_mgmt');
      else if (tabName === 'performance') setActiveTab('performance');
    }
  };

  // 1. Employee Form State
  const [empUsername, setEmpUsername] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empFirstName, setEmpFirstName] = useState('');
  const [empLastName, setEmpLastName] = useState('');
  const [empDepartment, setEmpDepartment] = useState('Engineering');
  const [empDesignation, setEmpDesignation] = useState('');
  const [empSalary, setEmpSalary] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  
  // 2. Candidate Form State
  const [candName, setCandName] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candSkills, setCandSkills] = useState('');
  const [candExp, setCandExp] = useState('');
  const [jobReqSkills, setJobReqSkills] = useState('react, node, sql, python, typescript');
  const [recruitmentLoading, setRecruitmentLoading] = useState(false);

  // 3. Payroll Form State
  const [payrollMonth, setPayrollMonth] = useState('May');
  const [payrollYear, setPayrollYear] = useState(2026);
  const [payrollLoading, setPayrollLoading] = useState(false);

  // 4. Performance Form State
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [perfReport, setPerfReport] = useState(null);
  const [perfLoading, setPerfLoading] = useState(false);

  useEffect(() => {
    loadHRData();
  }, [subTab]);

  const loadHRData = async () => {
    setLoading(true);
    try {
      if (subTab === 'employees' || subTab === 'performance') {
        const res = await axios.get('/api/hr/employees');
        setEmployees(res.data);
        if (res.data.length > 0 && !selectedEmpId) {
          setSelectedEmpId(res.data[0].id.toString());
        }
      } else if (subTab === 'recruitment') {
        const res = await axios.get('/api/hr/candidates');
        setCandidates(res.data);
      } else if (subTab === 'leaves') {
        const res = await axios.get('/api/hr/leaves');
        setLeaves(res.data);
      } else if (subTab === 'payroll') {
        const res = await axios.get('/api/hr/payroll');
        setPayrollList(res.data);
      }
    } catch (err) {
      console.error(err);
      triggerNotification("Error retrieving data from Flask server!", "danger");
    } finally {
      setLoading(false);
    }
  };

  // Onboard Employee
  const handleOnboardEmployee = async (e) => {
    e.preventDefault();
    if (!empUsername || !empEmail || !empFirstName || !empLastName || !empDesignation || !empSalary) {
      triggerNotification("Please fill in all employee credentials!", "warning");
      return;
    }
    
    try {
      const res = await axios.post('/api/hr/employees', {
        username: empUsername,
        email: empEmail,
        first_name: empFirstName,
        last_name: empLastName,
        department: empDepartment,
        designation: empDesignation,
        salary: parseFloat(empSalary),
        phone: empPhone
      });
      triggerNotification(res.data.message, "success");
      
      // Reset form
      setEmpUsername('');
      setEmpEmail('');
      setEmpFirstName('');
      setEmpLastName('');
      setEmpDesignation('');
      setEmpSalary('');
      setEmpPhone('');
      
      loadHRData();
    } catch (err) {
      triggerNotification(err.response?.data?.message || "Onboarding failed!", "danger");
    }
  };

  // Upload/Add Candidate
  const handleAddCandidate = async (e) => {
    e.preventDefault();
    if (!candName || !candEmail || !candSkills || !candExp) {
      triggerNotification("Please complete candidate particulars!", "warning");
      return;
    }

    setRecruitmentLoading(true);
    try {
      const res = await axios.post('/api/hr/candidates', {
        name: candName,
        email: candEmail,
        skills: candSkills,
        experience: parseInt(candExp),
        job_skills_required: jobReqSkills
      });
      triggerNotification(res.data.message, "success");
      
      // Reset
      setCandName('');
      setCandEmail('');
      setCandSkills('');
      setCandExp('');
      
      loadHRData();
    } catch (err) {
      triggerNotification(err.response?.data?.message || "Candidate match calculation failed!", "danger");
    } finally {
      setRecruitmentLoading(false);
    }
  };

  const handleExportExcel = () => {
    window.open('http://localhost:5000/api/hr/candidates/export/excel', '_blank');
    triggerNotification("Excel report download triggered!", "success");
  };

  // Leave approval
  const handleReviewLeave = async (leaveId, action) => {
    try {
      const res = await axios.post(`/api/hr/leaves/${leaveId}/review`, { action });
      triggerNotification(res.data.message, "success");
      loadHRData();
    } catch (err) {
      triggerNotification(err.response?.data?.message || "Leave action failed!", "danger");
    }
  };

  // Process Payroll Draft Queue
  const handleProcessPayroll = async () => {
    setPayrollLoading(true);
    try {
      const res = await axios.post('/api/hr/payroll/process', {
        month: payrollMonth,
        year: payrollYear
      });
      triggerNotification(res.data.message, "success");
      loadHRData();
    } catch (err) {
      triggerNotification(err.response?.data?.message || "Payroll draft calculation failed!", "danger");
    } finally {
      setPayrollLoading(false);
    }
  };

  const handleApprovePayroll = async (payId) => {
    try {
      const res = await axios.post(`/api/hr/payroll/${payId}/approve`);
      triggerNotification(res.data.message, "success");
      loadHRData();
    } catch (err) {
      triggerNotification(err.response?.data?.message || "Payroll payment failed!", "danger");
    }
  };

  // Evaluate Performance KPI Scorecard
  const handleEvaluatePerformance = async () => {
    if (!selectedEmpId) return;
    setPerfLoading(true);
    try {
      const res = await axios.post(`/api/hr/performance/evaluate/${selectedEmpId}`);
      setPerfReport(res.data);
      triggerNotification("AI KPI review processed!", "success");
    } catch (err) {
      triggerNotification(err.response?.data?.message || "Performance generation failed!", "danger");
    } finally {
      setPerfLoading(false);
    }
  };

  return (
    <div className="animate-fade" style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
      
      {/* Dynamic Sub-tab navigation */}
      <div className="glass-panel" style={{ padding: '8px', display: 'flex', gap: '8px', overflowX: 'auto', borderRadius: '12px' }}>
        <button 
          onClick={() => { changeTab('employees'); setPerfReport(null); }}
          className={`btn-secondary ${subTab === 'employees' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: subTab === 'employees' ? 'var(--accent-blue)' : 'none' }}
        >
          <Users size={16} style={{ marginRight: '6px' }} />
          <span>Employees</span>
        </button>
        <button 
          onClick={() => { changeTab('recruitment'); setPerfReport(null); }}
          className={`btn-secondary ${subTab === 'recruitment' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: subTab === 'recruitment' ? 'var(--accent-blue)' : 'none' }}
        >
          <Briefcase size={16} style={{ marginRight: '6px' }} />
          <span>AI Recruitment</span>
        </button>
        <button 
          onClick={() => { changeTab('leaves'); setPerfReport(null); }}
          className={`btn-secondary ${subTab === 'leaves' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: subTab === 'leaves' ? 'var(--accent-blue)' : 'none' }}
        >
          <CalendarDays size={16} style={{ marginRight: '6px' }} />
          <span>Leave Reviews</span>
        </button>
        <button 
          onClick={() => { changeTab('payroll'); setPerfReport(null); }}
          className={`btn-secondary ${subTab === 'payroll' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: subTab === 'payroll' ? 'var(--accent-blue)' : 'none' }}
        >
          <FileText size={16} style={{ marginRight: '6px' }} />
          <span>AI Payroll</span>
        </button>
        <button 
          onClick={() => { changeTab('performance'); setPerfReport(null); }}
          className={`btn-secondary ${subTab === 'performance' ? 'active' : ''}`}
          style={{ padding: '10px 16px', fontSize: '0.85rem', flex: 1, border: 'none', background: subTab === 'performance' ? 'var(--accent-blue)' : 'none' }}
        >
          <Award size={16} style={{ marginRight: '6px' }} />
          <span>AI Performance</span>
        </button>
      </div>

      {/* Main Module Content */}
      {subTab === 'employees' && (
        <div className="responsive-grid-1-2">
          {/* Onboarding Form */}
          <div className="glass-panel" style={{ padding: '25px', height: 'fit-content' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <UserPlus size={20} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>Onboard New Employee</h3>
            </div>
            
            <form onSubmit={handleOnboardEmployee} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <input type="text" placeholder="First Name" className="form-input" value={empFirstName} onChange={(e) => setEmpFirstName(e.target.value)} />
                <input type="text" placeholder="Last Name" className="form-input" value={empLastName} onChange={(e) => setEmpLastName(e.target.value)} />
              </div>
              <input type="text" placeholder="Designation" className="form-input" value={empDesignation} onChange={(e) => setEmpDesignation(e.target.value)} />
              
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '12px' }}>
                <select className="form-select" value={empDepartment} onChange={(e) => setEmpDepartment(e.target.value)} style={{ background: '#0f172a' }}>
                  <option value="Engineering">Engineering</option>
                  <option value="Sales">Sales</option>
                  <option value="Marketing">Marketing</option>
                  <option value="HR">HR Operations</option>
                  <option value="Finance">Finance</option>
                </select>
                <input type="number" placeholder="Base Pay" className="form-input" value={empSalary} onChange={(e) => setEmpSalary(e.target.value)} />
              </div>
              
              <input type="text" placeholder="Phone (optional)" className="form-input" value={empPhone} onChange={(e) => setEmpPhone(e.target.value)} />
              
              <div style={{ borderTop: '1px dashed var(--glass-border)', margin: '5px 0', padding: '10px 0 0 0' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px' }}>SECURE LOGIN DETAILS</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <input type="text" placeholder="Username" className="form-input" value={empUsername} onChange={(e) => setEmpUsername(e.target.value)} />
                  <input type="email" placeholder="Email" className="form-input" value={empEmail} onChange={(e) => setEmpEmail(e.target.value)} />
                </div>
              </div>
              
              <button type="submit" className="btn-primary btn-glow" style={{ marginTop: '10px', justifyContent: 'center' }}>
                <UserPlus size={16} />
                <span>Onboard Employee</span>
              </button>
            </form>
          </div>

          {/* Roster list */}
          <div className="glass-panel" style={{ padding: '25px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <Users size={20} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>Employee Directory</h3>
            </div>
            
            <div style={{ overflowX: 'auto' }}>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Employee Name</th>
                    <th>Dept & Designation</th>
                    <th>Phone</th>
                    <th>Salary</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((e) => (
                    <tr key={e.id}>
                      <td style={{ fontWeight: 600 }}>{e.full_name}</td>
                      <td>
                        <div>{e.designation}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{e.department}</div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{e.phone || '-'}</td>
                      <td style={{ fontWeight: 700 }}>${e.salary.toLocaleString()}</td>
                      <td>
                        <span className="badge badge-success">{e.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'recruitment' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
          <div className="responsive-grid-1-2">
            {/* Candidate Parse Panel */}
            <div className="glass-panel" style={{ padding: '25px', height: 'fit-content' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                <Sparkles size={18} style={{ color: 'var(--accent-cyan)' }} />
                <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>AI Candidate Shortlister</h3>
              </div>
              
              <form onSubmit={handleAddCandidate} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <input type="text" placeholder="Candidate Full Name" className="form-input" value={candName} onChange={(e) => setCandName(e.target.value)} />
                <input type="email" placeholder="Email Address" className="form-input" value={candEmail} onChange={(e) => setCandEmail(e.target.value)} />
                
                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>CANDIDATE SKILLS (COMMA SEPARATED)</label>
                  <textarea 
                    rows="3" 
                    placeholder="React, CSS, HTML, JavaScript, Python" 
                    className="form-textarea" 
                    value={candSkills} 
                    onChange={(e) => setCandSkills(e.target.value)}
                  />
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>EXPERIENCE (YEARS)</label>
                    <input type="number" placeholder="4" className="form-input" value={candExp} onChange={(e) => setCandExp(e.target.value)} />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>MIN EXP REQ</label>
                    <input type="number" placeholder="2" className="form-input" defaultValue="2" disabled style={{ opacity: 0.6 }} />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>TARGET JOB REQUIREMENT SKILLS</label>
                  <input type="text" className="form-input" value={jobReqSkills} onChange={(e) => setJobReqSkills(e.target.value)} />
                </div>
                
                <button type="submit" disabled={recruitmentLoading} className="btn-primary btn-glow" style={{ marginTop: '10px', justifyContent: 'center' }}>
                  <Sparkles size={16} />
                  <span>{recruitmentLoading ? 'AI Evaluating...' : 'Parse & Score CV'}</span>
                </button>
              </form>
            </div>

            {/* Candidates Ranked Table */}
            <div className="glass-panel" style={{ padding: '25px' }}>
              <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Briefcase size={20} style={{ color: 'var(--accent-cyan)' }} />
                  <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>AI Ranked Candidates</h3>
                </div>
                
                <button onClick={handleExportExcel} className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem', borderRadius: '10px', background: 'linear-gradient(135deg, var(--color-success) 0%, #059669 100%)', boxShadow: 'none' }}>
                  <Download size={14} style={{ marginRight: '6px' }} />
                  <span>Excel Report</span>
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Candidate Name</th>
                      <th>Extracted Skills</th>
                      <th>Exp</th>
                      <th>Matching Score</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((c) => (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 800, fontSize: '1.1rem', color: c.ranking === 1 ? 'var(--accent-cyan)' : 'var(--text-muted)' }}>
                          #{c.ranking || '-'}
                        </td>
                        <td style={{ fontWeight: 600 }}>
                          <div>{c.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{c.email}</div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', maxWidth: '300px' }}>
                            {c.skills.map((s, idx) => (
                              <span key={idx} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)', borderRadius: '4px', padding: '1px 6px', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                                {s}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td style={{ textAlign: 'center' }}>{c.experience} yrs</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ flex: 1, height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', width: '60px', overflow: 'hidden' }}>
                              <div style={{ width: `${c.match_score}%`, height: '100%', background: c.match_score >= 70 ? 'var(--color-success)' : 'var(--color-warning)' }} />
                            </div>
                            <span style={{ fontWeight: 700, color: c.match_score >= 70 ? 'var(--color-success)' : 'var(--color-warning)' }}>{c.match_score}%</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${
                            c.status === 'Shortlisted' ? 'badge-success' : c.status === 'Rejected' ? 'badge-danger' : 'badge-info'
                          }`}>{c.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'leaves' && (
        <div className="glass-panel" style={{ padding: '25px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <CalendarDays size={20} style={{ color: 'var(--accent-cyan)' }} />
            <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>Company Leave Approvals Queue</h3>
          </div>
          
          <div style={{ overflowX: 'auto' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Leave Type</th>
                  <th>Dates Range</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'center' }}>HR Action</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td style={{ fontWeight: 600 }}>
                      <div>{l.employee_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{l.department}</div>
                    </td>
                    <td>{l.leave_type}</td>
                    <td>
                      <div style={{ fontSize: '0.85rem' }}>{l.start_date} to {l.end_date}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        ({((new Date(l.end_date) - new Date(l.start_date)) / 86400000) + 1} day(s))
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontStyle: 'italic', maxWidth: '200px' }}>"{l.reason || '-'}"</td>
                    <td>
                      <span className={`badge ${
                        l.status === 'Approved' ? 'badge-success' : l.status === 'Rejected' ? 'badge-danger' : 'badge-warning'
                      }`}>{l.status}</span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {l.status === 'Pending' ? (
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                          <button 
                            onClick={() => handleReviewLeave(l.id, 'Approved')}
                            className="btn-primary" 
                            style={{ padding: '6px 10px', borderRadius: '8px', background: 'linear-gradient(135deg, var(--color-success) 0%, #059669 100%)', boxShadow: 'none' }}
                          >
                            <Check size={14} />
                          </button>
                          <button 
                            onClick={() => handleReviewLeave(l.id, 'Rejected')}
                            className="btn-primary" 
                            style={{ padding: '6px 10px', borderRadius: '8px', background: 'linear-gradient(135deg, var(--color-danger) 0%, #dc2626 100%)', boxShadow: 'none' }}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Resolved by {l.approver_name}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'payroll' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
          {/* Action Trigger Card */}
          <div className="glass-panel" style={{ padding: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
            <div>
              <h3 style={{ fontSize: '1.2rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={20} style={{ color: 'var(--accent-cyan)' }} />
                <span>AI Automated Payroll Engine</span>
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Scan attendance clock-ins to compute late fees, prorated absence cuts, and dynamic tiered taxes.
              </p>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <select className="form-select" value={payrollMonth} onChange={(e) => setPayrollMonth(e.target.value)} style={{ width: '110px', background: '#0f172a' }}>
                <option value="January">January</option>
                <option value="February">February</option>
                <option value="March">March</option>
                <option value="April">April</option>
                <option value="May">May</option>
              </select>
              
              <button 
                onClick={handleProcessPayroll}
                disabled={payrollLoading}
                className="btn-primary btn-glow"
              >
                <Play size={15} />
                <span>{payrollLoading ? 'AI Calculating...' : 'Generate Payroll Queue'}</span>
              </button>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="glass-panel" style={{ padding: '25px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <FileText size={20} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>Company Salary Ledger</h3>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Payee Details</th>
                    <th>Month</th>
                    <th>Base Pay</th>
                    <th>Allowances</th>
                    <th>Deductions</th>
                    <th>Tax</th>
                    <th>Net salary</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {payrollList.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>
                        <div>{p.employee_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.department}</div>
                      </td>
                      <td>{p.month} {p.year}</td>
                      <td>${p.basic_salary.toFixed(2)}</td>
                      <td style={{ color: 'var(--color-success)' }}>+${p.allowances.toFixed(2)}</td>
                      <td style={{ color: 'var(--color-danger)' }}>-${p.deductions.toFixed(2)}</td>
                      <td style={{ color: 'var(--color-danger)' }}>-${p.tax.toFixed(2)}</td>
                      <td style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--accent-cyan)' }}>${p.net_salary.toFixed(2)}</td>
                      <td>
                        <span className={`badge ${
                          p.status === 'Paid' ? 'badge-success' : 'badge-warning'
                        }`}>{p.status}</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {p.status === 'Draft' ? (
                          <button 
                            onClick={() => handleApprovePayroll(p.id)}
                            className="btn-primary" 
                            style={{ padding: '6px 12px', fontSize: '0.8rem', borderRadius: '8px', background: 'linear-gradient(135deg, var(--royal-blue) 0%, var(--accent-blue) 100%)', boxShadow: 'none' }}
                          >
                            Approve Pay
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Paid</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'performance' && (
        <div className="responsive-grid-1-2">
          {/* Selector Panel */}
          <div className="glass-panel" style={{ padding: '25px', height: 'fit-content' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
              <Award size={18} style={{ color: 'var(--accent-cyan)' }} />
              <h3 style={{ fontSize: '1.1rem', color: '#fff' }}>Run AI Performance Review</h3>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>SELECT EMPLOYEE FOR KPI EVALUATION</label>
                <select 
                  className="form-select" 
                  value={selectedEmpId} 
                  onChange={(e) => { setSelectedEmpId(e.target.value); setPerfReport(null); }}
                  style={{ background: '#0f172a' }}
                >
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>{e.full_name} ({e.department})</option>
                  ))}
                </select>
              </div>
              
              <button 
                onClick={handleEvaluatePerformance}
                disabled={perfLoading || !selectedEmpId}
                className="btn-primary btn-glow"
                style={{ justifyContent: 'center' }}
              >
                <Sparkles size={16} />
                <span>{perfLoading ? 'AI Grading...' : 'Process KPI Assessment'}</span>
              </button>
            </div>
          </div>

          {/* Graded Card Display */}
          <div className="glass-panel" style={{ padding: '25px', minHeight: '350px', position: 'relative' }}>
            {perfReport ? (
              <div className="animate-slideup" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--glass-border)', paddingBottom: '15px' }}>
                  <div>
                    <h3 style={{ fontSize: '1.25rem', color: '#fff' }}>KPI Performance Scorecard</h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Employee: <span style={{ color: '#fff', fontWeight: 600 }}>{perfReport.full_name}</span>
                    </div>
                  </div>
                  
                  {/* Dynamic Grade Stamp */}
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.2) 0%, rgba(37, 99, 235, 0.2) 100%)',
                    border: '2px solid var(--accent-cyan)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-family-title)',
                    fontSize: '1.75rem',
                    fontWeight: 800,
                    color: 'var(--accent-cyan)',
                    boxShadow: '0 0 15px var(--accent-cyan-glow)'
                  }}>
                    {perfReport.evaluation.grade}
                  </div>
                </div>

                {/* Score indicators grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '12px', border: '1px solid var(--glass-border)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>TASK DELIVERY RATE</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff', marginTop: '4px' }}>{perfReport.evaluation.completion_rate}%</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '12px', border: '1px solid var(--glass-border)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ON-TIME TASK RATE</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff', marginTop: '4px' }}>{perfReport.evaluation.ontime_rate}%</div>
                  </div>
                  <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '12px', border: '1px solid var(--glass-border)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ATTENDANCE RATE</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff', marginTop: '4px' }}>{perfReport.evaluation.attendance_rate}%</div>
                  </div>
                </div>

                {/* KPI Weighted Index */}
                <div style={{ background: 'rgba(6, 182, 212, 0.04)', border: '1px solid rgba(6, 182, 212, 0.2)', padding: '15px 20px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>AI WEIGHTED WORK KPI INDEX</span>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>Weights: Tasks 50%, Punctuality 30%, Shift Presence 20%</div>
                  </div>
                  <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-cyan)' }}>{perfReport.evaluation.kpi_score}</span>
                </div>

                {/* Recommendations */}
                <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '15px' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '6px' }}>AI EXECUTIVE RECOMMENDATION</div>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: '1.45', background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '12px', border: '1px dashed var(--glass-border)' }}>
                    {perfReport.evaluation.recommendation}
                  </p>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>
                <HelpCircle size={40} style={{ marginBottom: '12px', strokeWidth: '1.5' }} />
                <h4>No Evaluation Logged</h4>
                <p style={{ fontSize: '0.85rem', maxWidth: '300px', marginTop: '4px' }}>
                  Select an employee and click "Process KPI Assessment" to generate their dynamic AI grade.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default HRDashboard;
