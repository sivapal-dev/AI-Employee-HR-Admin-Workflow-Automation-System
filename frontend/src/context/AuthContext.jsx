import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('hr_token') || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('hr_user')) || null);
  const [employeeProfile, setEmployeeProfile] = useState(JSON.parse(localStorage.getItem('hr_emp_profile')) || null);
  const [loading, setLoading] = useState(true);

  // Set default API base URL (leverages Vite proxy on localhost, falls back to direct server path otherwise)
  axios.defaults.baseURL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? '' : 'http://localhost:5000';

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      // Verify token/fetch profile again to ensure session freshness
      axios.get('/api/auth/me')
        .then(res => {
          setUser(res.data.user);
          setEmployeeProfile(res.data.employee_profile);
          localStorage.setItem('hr_user', JSON.stringify(res.data.user));
          if (res.data.employee_profile) {
            localStorage.setItem('hr_emp_profile', JSON.stringify(res.data.employee_profile));
          }
        })
        .catch(err => {
          console.error("Token verification failed, logging out", err);
          logout();
        })
        .finally(() => setLoading(false));
    } else {
      delete axios.defaults.headers.common['Authorization'];
      setLoading(false);
    }
  }, [token]);

  const login = async (username, password) => {
    try {
      const response = await axios.post('/api/auth/login', { username, password });
      const { token, user, employee_profile } = response.data;
      
      setToken(token);
      setUser(user);
      setEmployeeProfile(employee_profile);
      
      localStorage.setItem('hr_token', token);
      localStorage.setItem('hr_user', JSON.stringify(user));
      if (employee_profile) {
        localStorage.setItem('hr_emp_profile', JSON.stringify(employee_profile));
      }
      
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed! Please check connection.';
      return { success: false, message };
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setEmployeeProfile(null);
    localStorage.removeItem('hr_token');
    localStorage.removeItem('hr_user');
    localStorage.removeItem('hr_emp_profile');
    delete axios.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider value={{ token, user, employeeProfile, loading, login, logout, setEmployeeProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
