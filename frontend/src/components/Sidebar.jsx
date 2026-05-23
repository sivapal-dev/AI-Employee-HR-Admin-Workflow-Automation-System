import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Clock, 
  CalendarDays, 
  Briefcase, 
  TrendingUp, 
  Settings, 
  LogOut,
  Sparkles,
  CheckSquare
} from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab }) => {
  const { user, logout } = useAuth();
  
  if (!user) return null;

  // Custom menu links by role
  const getMenuItems = () => {
    switch (user.role) {
      case 'admin':
        return [
          { id: 'admin_dashboard', label: 'Admin Panel', icon: LayoutDashboard },
          { id: 'user_management', label: 'User Roles', icon: Users },
          { id: 'activity_logs', label: 'System Logs', icon: FileText },
        ];
      case 'hr':
        return [
          { id: 'hr_dashboard', label: 'HR Overview', icon: LayoutDashboard },
          { id: 'employee_mgmt', label: 'Employees', icon: Users },
          { id: 'recruitment', label: 'AI Recruitment', icon: Briefcase },
          { id: 'leave_approvals', label: 'Leave Reviews', icon: CalendarDays },
          { id: 'payroll_mgmt', label: 'AI Payroll', icon: FileText },
        ];
      case 'employee':
      default:
        return [
          { id: 'emp_dashboard', label: 'My Dashboard', icon: LayoutDashboard },
          { id: 'emp_attendance', label: 'Attendance', icon: Clock },
          { id: 'emp_leaves', label: 'Time Off', icon: CalendarDays },
          { id: 'emp_tasks', label: 'Tasks Dashboard', icon: CheckSquare },
          { id: 'emp_payroll', label: 'My Payslips', icon: FileText },
        ];
    }
  };

  const menuItems = getMenuItems();

  return (
    <div className="dashboard-sidebar glass-panel" style={{ borderRadius: '0px' }}>
      {/* Glowing Header Logo */}
      <div className="sidebar-logo">
        <Sparkles size={22} className="text-accent-cyan" style={{ color: 'var(--accent-cyan)' }} />
        <span className="sidebar-logo-text">Aegis HR Agent</span>
      </div>
      
      {/* User Quick Info */}
      <div style={{
        padding: '20px 24px',
        borderBottom: '1px solid var(--glass-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px'
      }}>
        <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{user.username}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span className="ai-badge" style={{ fontSize: '0.65rem', padding: '1px 6px' }}>
            {user.role.toUpperCase()}
          </span>
        </div>
      </div>
      
      {/* Navigation Links */}
      <ul className="sidebar-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.id}>
              <a 
                onClick={() => setActiveTab(item.id)}
                className={`sidebar-link ${activeTab === item.id ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
      
      {/* Logout Action */}
      <div style={{ padding: '20px 12px', borderTop: '1px solid var(--glass-border)' }}>
        <a 
          onClick={logout}
          className="sidebar-link"
          style={{ color: 'var(--color-danger)', border: 'none' }}
        >
          <LogOut size={18} />
          <span>Sign Out</span>
        </a>
      </div>
    </div>
  );
};

export default Sidebar;
