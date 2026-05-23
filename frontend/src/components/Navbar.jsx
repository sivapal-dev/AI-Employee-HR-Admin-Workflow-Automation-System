import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Calendar, Clock, LogIn, LogOut } from 'lucide-react';
import axios from 'axios';

const Navbar = ({ activeTab }) => {
  const { user, employeeProfile, setEmployeeProfile } = useAuth();
  const { triggerNotification } = useNotification();
  const [currentDate, setCurrentDate] = useState('');
  const [clockedStatus, setClockedStatus] = useState('Absent'); // Absent, Present, Late
  const [clockLoading, setClockLoading] = useState(false);

  // Dynamic titles based on tabs
  const getHeaderTitle = () => {
    switch (activeTab) {
      case 'admin_dashboard': return 'Admin Settings & Dashboard';
      case 'user_management': return 'System User Roles Control';
      case 'activity_logs': return 'Security Logs & Audit Trail';
      case 'hr_dashboard': return 'HR Analytics & Command Center';
      case 'employee_mgmt': return 'Employee Directory & Roster';
      case 'recruitment': return 'AI Smart Resume Shortlister';
      case 'leave_approvals': return 'Leave Requests & Approvals Queue';
      case 'payroll_mgmt': return 'AI Payroll Ledger & Salary Approvals';
      case 'emp_dashboard': return 'Employee Portal Workspace';
      case 'emp_attendance': return 'Attendance Logs & Anomaly Detection';
      case 'emp_leaves': return 'Leaves & Time Off Planner';
      case 'emp_tasks': return 'Personal Task Board & Deliverables';
      case 'emp_payroll': return 'My Earnings & Certified Paystubs';
      default: return 'Aegis Workspace';
    }
  };

  useEffect(() => {
    // Set real date
    const options = { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' };
    setCurrentDate(new Date().toLocaleDateString('en-US', options));
    
    // Fetch clock status today if user is employee
    if (user?.role === 'employee' && employeeProfile) {
      checkClockStatus();
    }
  }, [user, employeeProfile]);

  const checkClockStatus = async () => {
    try {
      const res = await axios.get('/api/employee/attendance/history');
      const todayStr = new Date().toISOString().split('T')[0];
      const todayRecord = res.data.records.find(r => r.date === todayStr);
      if (todayRecord) {
        setClockedStatus(todayRecord.check_out ? 'ClockedOut' : todayRecord.status);
      } else {
        setClockedStatus('Absent');
      }
    } catch (err) {
      console.error("Failed to check clock status", err);
    }
  };

  const handleClockAction = async () => {
    setClockLoading(true);
    try {
      if (clockedStatus === 'Absent') {
        const res = await axios.post('/api/employee/attendance/clock-in');
        triggerNotification(`Clocked in successfully today! Classified: ${res.data.record.status}`, 'success');
        setClockedStatus(res.data.record.status);
      } else if (clockedStatus === 'Present' || clockedStatus === 'Late') {
        const res = await axios.post('/api/employee/attendance/clock-out');
        triggerNotification(`Clocked out successfully today! Worked: ${res.data.record.hours_worked} hours`, 'success');
        setClockedStatus('ClockedOut');
      }
    } catch (err) {
      triggerNotification(err.response?.data?.message || "Clock action failed!", 'danger');
    } finally {
      setClockLoading(false);
    }
  };

  return (
    <div className="dashboard-navbar glass-panel">
      {/* Title */}
      <div>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#fff' }}>
          {getHeaderTitle()}
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          <Calendar size={13} />
          <span>{currentDate}</span>
        </div>
      </div>
      
      {/* Action Header controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        {/* Real-time Clock status for Employees */}
        {user?.role === 'employee' && employeeProfile && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="hide-mobile" style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>TODAY'S SHIFT STATUS</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: clockedStatus === 'Absent' ? 'var(--color-danger)' : 'var(--color-success)' }}>
                {clockedStatus === 'Absent' && 'Not Clocked In'}
                {clockedStatus === 'Present' && 'Present (On Time)'}
                {clockedStatus === 'Late' && 'Late Check-in'}
                {clockedStatus === 'ClockedOut' && 'Shift Completed'}
              </div>
            </div>
            
            {clockedStatus !== 'ClockedOut' && (
              <button 
                onClick={handleClockAction}
                disabled={clockLoading}
                className={`btn-primary ${clockedStatus === 'Absent' ? 'btn-glow' : ''}`}
                style={{
                  padding: '8px 16px',
                  fontSize: '0.85rem',
                  borderRadius: '10px',
                  background: clockedStatus === 'Absent' 
                    ? 'linear-gradient(135deg, var(--color-success) 0%, #10b981 100%)' 
                    : 'linear-gradient(135deg, var(--color-danger) 0%, #ef4444 100%)',
                  boxShadow: clockedStatus === 'Absent'
                    ? '0 4px 10px rgba(16, 185, 129, 0.3)'
                    : '0 4px 10px rgba(239, 68, 68, 0.3)'
                }}
              >
                {clockedStatus === 'Absent' ? <LogIn size={15} /> : <LogOut size={15} />}
                <span>{clockedStatus === 'Absent' ? 'Clock In' : 'Clock Out'}</span>
              </button>
            )}
          </div>
        )}
        
        {/* User status info pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>
              {employeeProfile ? `${employeeProfile.first_name} ${employeeProfile.last_name}` : 'Admin User'}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {employeeProfile ? employeeProfile.designation : 'Security Operations'}
            </div>
          </div>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, var(--royal-blue) 0%, var(--accent-cyan) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '1rem',
            color: '#fff',
            boxShadow: '0 4px 10px rgba(6, 182, 212, 0.15)'
          }}>
            {employeeProfile ? employeeProfile.first_name[0] : 'A'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
