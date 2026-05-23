import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import Login from './pages/Login';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ChatbotDrawer from './components/ChatbotDrawer';

// Role Dashboards
import AdminDashboard from './pages/AdminDashboard';
import HRDashboard from './pages/HRDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';

const AppContent = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('');

  // Auto-set starting dashboard based on role
  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        setActiveTab('admin_dashboard');
      } else if (user.role === 'hr') {
        setActiveTab('hr_dashboard');
      } else {
        setActiveTab('emp_dashboard');
      }
    } else {
      setActiveTab('');
    }
  }, [user]);

  if (loading) {
    return (
      <div style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-slate-900)',
        color: '#fff',
        flexDirection: 'column',
        gap: '15px'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '4px solid rgba(255,255,255,0.05)',
          borderTopColor: 'var(--accent-cyan)',
          borderRadius: '50%',
          animation: 'spin 1s infinite linear'
        }} />
        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Syncing Aegis Security Token...
        </span>
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  // Render subpages based on activeTab state
  const renderPageContent = () => {
    switch (activeTab) {
      // Admin tabs
      case 'admin_dashboard':
      case 'user_management':
      case 'activity_logs':
        return <AdminDashboard activeTab={activeTab} setActiveTab={setActiveTab} />;
        
      // HR tabs
      case 'hr_dashboard':
      case 'employee_mgmt':
      case 'recruitment':
      case 'leave_approvals':
      case 'payroll_mgmt':
      case 'performance':
        return <HRDashboard activeTab={activeTab} setActiveTab={setActiveTab} />;
        
      // Employee tabs
      case 'emp_dashboard':
      case 'emp_attendance':
      case 'emp_leaves':
      case 'emp_tasks':
      case 'emp_payroll':
      case 'profile':
      default:
        return <EmployeeDashboard activeTab={activeTab} setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="dashboard-layout animate-fade">
      {/* Sidebar navigation */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      {/* Main content body */}
      <div className="dashboard-main">
        {/* Top Navbar */}
        <Navbar activeTab={activeTab} />
        
        {/* Grids and Tables */}
        <div style={{ flex: 1 }}>
          {renderPageContent()}
        </div>
      </div>
      
      {/* AI Chatbot Assistant */}
      <ChatbotDrawer setActiveTab={setActiveTab} />
    </div>
  );
};

function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </NotificationProvider>
  );
}

export default App;
