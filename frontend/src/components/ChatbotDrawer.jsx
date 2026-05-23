import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { MessageSquare, X, Send, Sparkles, AlertCircle, ArrowRight, Download } from 'lucide-react';
import axios from 'axios';

const ChatbotDrawer = ({ setActiveTab }) => {
  const { user } = useAuth();
  const { triggerNotification } = useNotification();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([
    {
      sender: 'bot',
      text: "Hello! I am your AI HR Assistant. How can I help you manage your day? Ask me about your leave balance, latest payslip status, or daily KPI score!",
      action: null
    }
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatHistory, isOpen]);

  if (!user) return null;

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    const userMsg = message.trim();
    setMessage('');
    
    // Add user message to history
    setChatHistory(prev => [...prev, { sender: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const res = await axios.post('/api/employee/chatbot', { message: userMsg });
      
      // Add AI agent response
      setChatHistory(prev => [...prev, {
        sender: 'bot',
        text: res.data.response,
        action: res.data.action,
        actionData: res.data.action_data
      }]);
    } catch (err) {
      console.error(err);
      setChatHistory(prev => [...prev, {
        sender: 'bot',
        text: "Apologies, I encountered a communication error with the AI Brain. Please ensure the backend server is running."
      }]);
    } finally {
      setLoading(false);
    }
  };

  const executeAction = (action, data) => {
    const role = user?.role;
    
    switch (action) {
      case 'open_leave_modal':
      case 'show_leave_balance':
        if (role === 'hr') {
          setActiveTab('leave_approvals');
          triggerNotification("Redirected you to the Leave Approvals Queue!", "info");
        } else if (role === 'admin') {
          setActiveTab('admin_dashboard');
          triggerNotification("Redirected to Admin Command Center", "info");
        } else {
          setActiveTab('emp_leaves');
          triggerNotification("Redirected you to your Time Off page to view/apply!", "info");
        }
        break;
      case 'download_latest_payslip':
        if (role === 'hr') {
          setActiveTab('payroll_mgmt');
          triggerNotification("Redirected to dynamic Company Salary Ledger!", "info");
        } else if (role === 'admin') {
          setActiveTab('admin_dashboard');
          triggerNotification("Redirected to Admin Command Center", "info");
        } else {
          setActiveTab('emp_payroll');
          triggerNotification("Checking your payslips! Download from the ledger below.", "info");
        }
        break;
      case 'navigate_to_performance':
        if (role === 'hr') {
          setActiveTab('performance');
          triggerNotification("Redirected to AI Performance evaluation workspace!", "info");
        } else if (role === 'admin') {
          setActiveTab('admin_dashboard');
          triggerNotification("Redirected to Admin Command Center", "info");
        } else {
          setActiveTab('emp_dashboard');
          triggerNotification(`Checked performance index! Dynamic evaluation: Grade '${data?.grade || "N/A"}'`, "info");
        }
        break;
      case 'navigate_to_tasks':
        if (role === 'hr') {
          setActiveTab('performance');
          triggerNotification("Redirected to AI Performance evaluation workspace!", "info");
        } else if (role === 'admin') {
          setActiveTab('admin_dashboard');
          triggerNotification("Redirected to Admin Command Center", "info");
        } else {
          setActiveTab('emp_tasks');
          triggerNotification(`Loaded task dashboard with ${data?.pending_tasks || 0} active item(s)`, "info");
        }
        break;
      default:
        break;
    }
    setIsOpen(false);
  };

  return (
    <>
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="btn-primary btn-glow"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            justifyContent: 'center',
            zIndex: 90,
            boxShadow: '0 8px 30px var(--accent-cyan-glow)'
          }}
        >
          <MessageSquare size={24} />
        </button>
      )}

      {/* Floating Chat Drawer */}
      {isOpen && (
        <div className="chatbot-drawer glass-panel">
          {/* Header */}
          <div className="chatbot-header">
            <div style={{ display: 'flex', alignItem: 'center', gap: '8px' }}>
              <div style={{
                background: 'rgba(6, 182, 212, 0.2)',
                padding: '5px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Sparkles size={16} style={{ color: 'var(--accent-cyan)' }} />
              </div>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff' }}>Aegis HR Assistant</h4>
                <div style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)' }}>AI AGENT COMPANION</div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Messages Area */}
          <div className="chatbot-messages" ref={scrollRef}>
            {chatHistory.map((chat, idx) => (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                <div className={`chat-bubble ${chat.sender}`}>
                  {chat.text}
                  
                  {/* Action widget inside bot response */}
                  {chat.sender === 'bot' && chat.action && (
                    <div style={{ marginTop: '12px', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '10px' }}>
                      <button
                        onClick={() => executeAction(chat.action, chat.actionData)}
                        className="btn-primary"
                        style={{
                          width: '100%',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          justifyContent: 'center',
                          gap: '6px',
                          background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.25) 0%, rgba(37, 99, 235, 0.25) 100%)',
                          border: '1px solid rgba(6, 182, 212, 0.3)',
                          boxShadow: 'none'
                        }}
                      >
                        <span>Resolve Action</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 15px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '12px', alignSelf: 'flex-start', border: '1px dashed rgba(255, 255, 255, 0.08)' }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--accent-cyan)', animation: 'pulse 1s infinite alternate' }} />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>AI Agent thinking...</span>
              </div>
            )}
          </div>

          {/* Input Area */}
          <form className="chatbot-input-area" onSubmit={handleSendMessage}>
            <input
              type="text"
              placeholder="Ask me anything..."
              className="form-input"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              style={{ padding: '8px 12px', fontSize: '0.85rem' }}
            />
            <button
              type="submit"
              className="btn-primary btn-glow"
              style={{ padding: '8px 14px', borderRadius: '10px', boxShadow: 'none' }}
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default ChatbotDrawer;
