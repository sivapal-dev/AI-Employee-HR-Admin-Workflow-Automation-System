import os
from datetime import datetime
from flask import current_app

class NotificationAgent:
    """
    AI Notification Agent
    - Manages in-app notification payloads
    - Handles simulated email transactional log outputs (SMTP simulation)
    - Automatically builds notification templates for: leaves, payroll, late-in flags, recruitment
    """
    
    @classmethod
    def send_simulated_email(cls, recipient_email, subject, body_content):
        """
        Simulates an SMTP email dispatch by appending details to a log file
        """
        log_path = current_app.config.get('SIMULATED_EMAIL_LOG', 'simulated_emails.log')
        timestamp = datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')
        
        email_template = (
            f"\n{'='*80}\n"
            f"SIMULATED EMAIL TRANSACTION - {timestamp}\n"
            f"Recipient: {recipient_email}\n"
            f"Subject: {subject}\n"
            f"{'-'*80}\n"
            f"{body_content}\n"
            f"{'='*80}\n"
        )
        
        try:
            with open(log_path, 'a', encoding='utf-8') as f:
                f.write(email_template)
            return True
        except Exception as e:
            print(f"Error writing to simulated email log: {e}")
            return False

    @classmethod
    def notify_leave_status(cls, employee_name, recipient_email, leave_type, start_date, end_date, status, approver_name=None):
        """
        Dispatches notification email for leave approvals/rejections
        """
        subject = f"Leave Request Update - {status}"
        
        if status == 'Approved':
            body = (
                f"Hello {employee_name},\n\n"
                f"We are pleased to inform you that your request for {leave_type} leave "
                f"from {start_date} to {end_date} has been APPROVED by {approver_name or 'HR'}.\n\n"
                f"Your leave balance will be adjusted accordingly. Please ensure all active "
                f"tasks are handed over prior to your leave start.\n\n"
                f"Best Regards,\n"
                f"AI HR & Admin Automation System"
            )
        elif status == 'Rejected':
            body = (
                f"Hello {employee_name},\n\n"
                f"Please be notified that your request for {leave_type} leave "
                f"from {start_date} to {end_date} was NOT APPROVED at this time.\n\n"
                f"For further clarification or to discuss rescheduling, please get in touch with "
                f"your manager or HR representative.\n\n"
                f"Best Regards,\n"
                f"AI HR & Admin Automation System"
            )
        else:
            body = (
                f"Hello HR/Admin,\n\n"
                f"A new leave request has been submitted by {employee_name} for your review:\n"
                f"- Type: {leave_type}\n"
                f"- Duration: {start_date} to {end_date}\n\n"
                f"Please log into the Admin portal to review and approve/reject this request.\n\n"
                f"Best Regards,\n"
                f"AI Notification Agent"
            )
            
        cls.send_simulated_email(recipient_email, subject, body)

    @classmethod
    def notify_payroll_generated(cls, employee_name, recipient_email, month, year, net_salary):
        """
        Dispatches notification email for generated pay slips
        """
        subject = f"Payslip Available for {month} {year}"
        body = (
            f"Hello {employee_name},\n\n"
            f"Your payslip for the month of {month} {year} has been processed "
            f"and is now ready for your review.\n\n"
            f"Summary details:\n"
            f"- Period: {month} {year}\n"
            f"- Net Credited Amount: ${net_salary:.2f}\n\n"
            f"You can view, search, and download your detailed PDF payslip directly from "
            f"your Employee Dashboard under the 'Salary / Payslip View' tab.\n\n"
            f"Best Regards,\n"
            f"AI HR & Admin Automation System"
        )
        cls.send_simulated_email(recipient_email, subject, body)

    @classmethod
    def notify_late_checkin(cls, employee_name, recipient_email, check_in_time, minutes_late):
        """
        Dispatches notification alert for a late clock-in
        """
        subject = f"Late Check-In Alert - {datetime.utcnow().date().isoformat()}"
        body = (
            f"Hello {employee_name},\n\n"
            f"This is an automated alert from the AI Attendance Agent.\n"
            f"A late clock-in was recorded for you today at {check_in_time}. "
            f"You were approximately {minutes_late} minutes late relative to the 09:00 AM shift start.\n\n"
            f"Consistent late clock-ins (greater than 3 per billing cycle) can trigger "
            f"performance grade decreases and payroll adjustments ($15 per infraction).\n"
            f"If there was a system issue or pre-approved reason, please contact your HR representative.\n\n"
            f"Best Regards,\n"
            f"AI Attendance Agent"
        )
        cls.send_simulated_email(recipient_email, subject, body)

    @classmethod
    def notify_candidate_shortlisted(cls, candidate_name, recipient_email, score):
        """
        Dispatches notification alert for candidate shortlisting
        """
        subject = f"AI Recruitment: Candidate Shortlisted - {candidate_name}"
        body = (
            f"Hello recruitment team,\n\n"
            f"The AI Recruitment Agent has automatically parsed and reviewed a new resume.\n"
            f"Candidate: {candidate_name} ({recipient_email})\n"
            f"AI Matching Score: {score}%\n\n"
            f"Since the score exceeds the 70% automated threshold, this candidate has been "
            f"moved to 'Shortlisted' status. Please log in to schedule the primary interview.\n\n"
            f"Best Regards,\n"
            f"AI Recruitment Agent"
        )
        cls.send_simulated_email(recipient_email, subject, body)
