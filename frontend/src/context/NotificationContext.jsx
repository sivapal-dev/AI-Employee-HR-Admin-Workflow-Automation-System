import React, { createContext, useState, useContext, useCallback } from 'react';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);

  const triggerNotification = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 5);
    
    setNotifications((prev) => [...prev, { id, message, type }]);
    
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, duration);
  }, []);

  return (
    <NotificationContext.Provider value={{ notifications, triggerNotification }}>
      {children}
      
      {/* Visual Toast Notification Overlay */}
      <div style={{
        position: 'fixed',
        top: '24px',
        right: '24px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        maxWidth: '350px'
      }}>
        {notifications.map((notif) => {
          let borderLeftColor = 'var(--accent-blue)';
          let iconColor = 'var(--accent-cyan)';
          
          if (notif.type === 'success') {
            borderLeftColor = 'var(--color-success)';
            iconColor = 'var(--color-success)';
          } else if (notif.type === 'warning') {
            borderLeftColor = 'var(--color-warning)';
            iconColor = 'var(--color-warning)';
          } else if (notif.type === 'danger') {
            borderLeftColor = 'var(--color-danger)';
            iconColor = 'var(--color-danger)';
          }
          
          return (
            <div
              key={notif.id}
              className="glass-panel"
              style={{
                padding: '16px 20px',
                borderLeft: `4px solid ${borderLeftColor}`,
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                animation: 'slideUp 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                background: 'rgba(15, 23, 42, 0.85)',
                color: '#fff',
                fontSize: '0.9rem',
                minWidth: '280px',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.3)'
              }}
            >
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: iconColor,
                boxShadow: `0 0 8px ${iconColor}`
              }} />
              <div style={{ flex: 1, fontWeight: 500 }}>{notif.message}</div>
            </div>
          );
        })}
      </div>
    </NotificationContext.Provider>
  );
};

export const useNotification = () => useContext(NotificationContext);
