import re

class ChatbotAgent:
    """
    AI Chatbot Assistant
    - Matches natural language employee/HR queries using regex and keyword intents
    - Pulls contextual database information (if supplied by the controller)
    - Returns rich conversational and structured action card payloads
    """
    
    @classmethod
    def process_query(cls, query_text, user_context=None):
        """
        Processes a natural language query and resolves it against context
        
        - query_text: input query from the chatbot drawer (str)
        - user_context: dict containing key database statistics for the current user
            e.g. {
                'username': 'johndoe',
                'role': 'employee',
                'leave_balance': 15,
                'total_leaves_taken': 3,
                'last_payslip_month': 'April',
                'last_payslip_net': 4250.0,
                'performance_grade': 'B',
                'pending_tasks_count': 2
            }
            
        Returns:
            dict with:
                - response (str: conversational output text)
                - action (str or None: standard UI triggers like 'redirect_to_leave', 'download_payslip')
                - action_data (dict or None: data supporting the action)
        """
        query_text = query_text.lower().strip()
        user_context = user_context or {}
        username = user_context.get('username', 'Employee')
        role = user_context.get('role', 'employee')
        
        # 1. Intent: Leave balances or requests
        if any(kw in query_text for kw in ['leave', 'vacation', 'time off', 'sick day']):
            if any(kw in query_text for kw in ['apply', 'request', 'book', 'take']):
                return {
                    'response': (
                        f"Sure, {username}. I can help you apply for leave. "
                        f"Please use the Leave Request form in your dashboard to submit the dates. "
                        f"Once submitted, our AI Notification Agent will alert HR, and you will receive an email upon approval."
                    ),
                    'action': 'open_leave_modal',
                    'action_data': {'leave_types': ['Sick', 'Casual', 'Annual']}
                }
            else:
                balance = user_context.get('leave_balance', 12)
                taken = user_context.get('total_leaves_taken', 0)
                return {
                    'response': (
                        f"Hello {username}, you currently have an annual allotment of 15 leaves. "
                        f"You have taken {taken} days off and have **{balance} remaining leaves** available for use."
                    ),
                    'action': 'show_leave_balance',
                    'action_data': {'balance': balance, 'taken': taken}
                }
                
        # 2. Intent: Payroll / salary
        if any(kw in query_text for kw in ['salary', 'payslip', 'paycheck', 'paystub', 'earnings']):
            month = user_context.get('last_payslip_month', 'the current month')
            net_pay = user_context.get('last_payslip_net')
            
            if net_pay is not None:
                resp = (
                    f"Your most recent payslip for **{month}** has been processed! "
                    f"Your net credited salary was **${net_pay:.2f}** after standard tax and provident fund deductions. "
                    f"Would you like me to download the detailed PDF payslip for you?"
                )
            else:
                resp = (
                    f"I couldn't retrieve a specific payslip record for you, {username}. "
                    f"Please navigate to the 'Salary / Payslip View' tab on your dashboard, or ask HR to approve the payroll queue."
                )
                
            return {
                'response': resp,
                'action': 'download_latest_payslip' if net_pay else None,
                'action_data': {'month': month, 'net_salary': net_pay}
            }
            
        # 3. Intent: Performance
        if any(kw in query_text for kw in ['performance', 'kpi', 'rating', 'productivity', 'grade']):
            grade = user_context.get('performance_grade', 'Pending')
            pending_tasks = user_context.get('pending_tasks_count', 0)
            
            if grade != 'Pending':
                resp = (
                    f"According to our AI Performance Agent, your overall KPI performance grade is **'{grade}'**. "
                    f"This is based on your task turnaround speed and attendance scores. "
                )
                if pending_tasks > 0:
                    resp += f"You currently have **{pending_tasks} pending task(s)**. Completing them on-time will help boost your score!"
                else:
                    resp += "Excellent job! You have zero pending tasks currently."
            else:
                resp = (
                    f"Your performance evaluation is currently processing, {username}. "
                    f"Once your tasks are marked complete and approved, your KPI scores will generate automatically."
                )
                
            return {
                'response': resp,
                'action': 'navigate_to_performance',
                'action_data': {'grade': grade}
            }
            
        # 4. Intent: Tasks
        if any(kw in query_text for kw in ['task', 'todo', 'work item', 'deadline']):
            pending_tasks = user_context.get('pending_tasks_count', 0)
            if pending_tasks > 0:
                resp = (
                    f"You have **{pending_tasks} active task(s)** listed in your dashboard queue. "
                    f"Please keep your task board updated so the AI Performance Agent logs your productivity."
                )
            else:
                resp = f"Awesome! You have completed all assigned tasks. No pending work items found."
                
            return {
                'response': resp,
                'action': 'navigate_to_tasks',
                'action_data': {'pending_tasks': pending_tasks}
            }
            
        # 5. Intent: General FAQ policies
        if any(kw in query_text for kw in ['timing', 'hours', 'office', 'schedule', 'shift', 'work hours']):
            return {
                'response': (
                    "Our standard office hours are **09:00 AM to 06:00 PM**, Monday through Friday. "
                    "We offer a 15-minute grace check-in period (until 09:15 AM). "
                    "Clocking in after 09:15 AM will flag you as 'Late' by the AI Attendance Agent."
                ),
                'action': None,
                'action_data': None
            }
            
        if any(kw in query_text for kw in ['policy', 'benefits', 'insurance', 'pf', 'provident fund']):
            return {
                'response': (
                    "All active employees receive health insurance benefits ($150 flat premium covered) "
                    "and standard retirement benefits with an 8% employer-matched Provident Fund (PF) contribution, "
                    "automatically managed by our AI Payroll Agent."
                ),
                'action': None,
                'action_data': None
            }

        if any(kw in query_text for kw in ['contact', 'hr team', 'support', 'help', 'email']):
            return {
                'response': (
                    "For physical HR assistance, you can email our HR team at **hr@company.com** "
                    "or visit the HR manager's office on the 4th floor. "
                    "I am always available here for instant self-service queries!"
                ),
                'action': None,
                'action_data': None
            }
            
        # 6. Default Fallback
        return {
            'response': (
                f"I'm here to help, {username}! I can provide details on your leave balances, "
                f"payslips, tasks, and KPI performance. "
                f"Try asking: *'how many leaves do I have?'*, *'show my payslip'*, or *'what are my office hours?'*"
            ),
            'action': None,
            'action_data': None
        }
