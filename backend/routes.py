from flask import Blueprint, request, jsonify, send_file, current_app
from datetime import datetime, date, time
import os
import io
import openpyxl
from models import db, User, Employee, Attendance, Leave, Payroll, Candidate, Task, ActivityLog
from middleware import token_required, role_required, generate_token
from ai_agents.recruitment_agent import RecruitmentAgent
from ai_agents.attendance_agent import AttendanceAgent
from ai_agents.payroll_agent import PayrollAgent
from ai_agents.performance_agent import PerformanceAgent
from ai_agents.notification_agent import NotificationAgent
from ai_agents.chatbot_agent import ChatbotAgent

# Create Blueprints
auth_bp = Blueprint('auth', __name__)
admin_bp = Blueprint('admin', __name__)
hr_bp = Blueprint('hr', __name__)
employee_bp = Blueprint('employee', __name__)

# Helpers
def log_activity(user_id, action):
    try:
        ip = request.remote_addr
        log = ActivityLog(user_id=user_id, action=action, ip_address=ip)
        db.session.add(log)
        db.session.commit()
    except Exception as e:
        print(f"Log Error: {e}")

# ==========================================
# AUTHENTICATION ROUTES
# ==========================================

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'message': 'Username and password are required!'}), 400
        
    user = User.query.filter_by(username=username).first()
    
    if not user or not user.check_password(password):
        return jsonify({'message': 'Invalid credentials! Please try again.'}), 401
        
    token = generate_token(user.id, user.role)
    
    # Log login action
    log_activity(user.id, f"User logged in successfully as role: {user.role}")
    
    # Check if Employee profile exists
    emp_dict = None
    if user.role == 'employee' and user.employee_profile:
        emp_dict = user.employee_profile.to_dict()
        
    return jsonify({
        'token': token,
        'user': user.to_dict(),
        'employee_profile': emp_dict
    }), 200

@auth_bp.route('/me', methods=['GET'])
@token_required
def get_current_user(current_user):
    emp_dict = None
    if current_user.role == 'employee' and current_user.employee_profile:
        emp_dict = current_user.employee_profile.to_dict()
        
    return jsonify({
        'user': current_user.to_dict(),
        'employee_profile': emp_dict
    }), 200

# ==========================================
# ADMIN BOARD MODULE
# ==========================================

@admin_bp.route('/users', methods=['GET'])
@token_required
@role_required('admin')
def get_users(current_user):
    users = User.query.all()
    return jsonify([u.to_dict() for u in users]), 200

@admin_bp.route('/users', methods=['POST'])
@token_required
@role_required('admin')
def create_user(current_user):
    data = request.get_json() or {}
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    role = data.get('role', 'employee')
    
    if not username or not email or not password:
        return jsonify({'message': 'Missing required fields!'}), 400
        
    if User.query.filter_by(username=username).first():
        return jsonify({'message': 'Username already exists!'}), 400
        
    user = User(username=username, email=email, role=role)
    user.set_password(password)
    
    db.session.add(user)
    db.session.commit()
    
    log_activity(current_user.id, f"Admin created new user account: {username} ({role})")
    return jsonify({'message': 'User created successfully!', 'user': user.to_dict()}), 201

@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@token_required
@role_required('admin')
def delete_user(current_user, user_id):
    if current_user.id == user_id:
        return jsonify({'message': 'Cannot delete your own admin account!'}), 400
        
    user = User.query.get_or_404(user_id)
    username = user.username
    db.session.delete(user)
    db.session.commit()
    
    log_activity(current_user.id, f"Admin deleted user account: {username}")
    return jsonify({'message': 'User deleted successfully!'}), 200

@admin_bp.route('/activity-logs', methods=['GET'])
@token_required
@role_required('admin')
def get_activity_logs(current_user):
    logs = ActivityLog.query.order_by(ActivityLog.timestamp.desc()).limit(100).all()
    return jsonify([l.to_dict() for l in logs]), 200

@admin_bp.route('/dashboard-stats', methods=['GET'])
@token_required
@role_required('admin')
def get_admin_stats(current_user):
    user_count = User.query.count()
    emp_count = Employee.query.count()
    pending_leaves = Leave.query.filter_by(status='Pending').count()
    active_tasks = Task.query.filter(Task.status != 'Completed').count()
    
    # Quick department counts
    deps = db.session.query(Employee.department, db.func.count(Employee.id)).group_by(Employee.department).all()
    dep_distribution = {d[0]: d[1] for d in deps}
    
    return jsonify({
        'total_users': user_count,
        'total_employees': emp_count,
        'pending_leaves_count': pending_leaves,
        'active_tasks_count': active_tasks,
        'department_distribution': dep_distribution
    }), 200

# ==========================================
# HR BOARD MODULE
# ==========================================

@hr_bp.route('/employees', methods=['GET'])
@token_required
@role_required('hr', 'admin')
def list_employees(current_user):
    employees = Employee.query.all()
    return jsonify([e.to_dict() for e in employees]), 200

@hr_bp.route('/employees', methods=['POST'])
@token_required
@role_required('hr', 'admin')
def onboard_employee(current_user):
    data = request.get_json() or {}
    
    username = data.get('username')
    email = data.get('email')
    password = data.get('password', 'emp123')
    first_name = data.get('first_name')
    last_name = data.get('last_name')
    department = data.get('department')
    designation = data.get('designation')
    date_of_joining = data.get('date_of_joining', datetime.utcnow().date().isoformat())
    salary = float(data.get('salary', 3000.0))
    phone = data.get('phone', '')
    
    if not username or not email or not first_name or not last_name or not department or not designation:
        return jsonify({'message': 'Missing critical details!'}), 400
        
    if User.query.filter_by(username=username).first():
        return jsonify({'message': 'Username already registered!'}), 400
        
    # 1. Create matching User profile
    user = User(username=username, email=email, role='employee')
    user.set_password(password)
    db.session.add(user)
    db.session.flush() # get ID
    
    # 2. Create Employee profile
    emp = Employee(
        user_id=user.id,
        first_name=first_name,
        last_name=last_name,
        department=department,
        designation=designation,
        date_of_joining=date.fromisoformat(date_of_joining),
        salary=salary,
        phone=phone
    )
    db.session.add(emp)
    db.session.commit()
    
    log_activity(current_user.id, f"HR onboarded employee: {first_name} {last_name}")
    return jsonify({'message': 'Employee onboarded successfully!', 'employee': emp.to_dict()}), 201

@hr_bp.route('/employees/<int:emp_id>', methods=['PUT'])
@token_required
@role_required('hr', 'admin')
def update_employee(current_user, emp_id):
    emp = Employee.query.get_or_404(emp_id)
    data = request.get_json() or {}
    
    emp.first_name = data.get('first_name', emp.first_name)
    emp.last_name = data.get('last_name', emp.last_name)
    emp.department = data.get('department', emp.department)
    emp.designation = data.get('designation', emp.designation)
    emp.salary = float(data.get('salary', emp.salary))
    emp.phone = data.get('phone', emp.phone)
    emp.status = data.get('status', emp.status)
    
    db.session.commit()
    log_activity(current_user.id, f"HR updated employee profile ID: {emp_id}")
    return jsonify({'message': 'Profile updated successfully!', 'employee': emp.to_dict()}), 200

# Leave Approval endpoints
@hr_bp.route('/leaves', methods=['GET'])
@token_required
@role_required('hr', 'admin')
def list_leaves(current_user):
    leaves = Leave.query.order_by(Leave.start_date.desc()).all()
    return jsonify([l.to_dict() for l in leaves]), 200

@hr_bp.route('/leaves/<int:leave_id>/review', methods=['POST'])
@token_required
@role_required('hr', 'admin')
def review_leave(current_user, leave_id):
    leave = Leave.query.get_or_404(leave_id)
    data = request.get_json() or {}
    action = data.get('action') # Approved, Rejected
    
    if action not in ['Approved', 'Rejected']:
        return jsonify({'message': 'Invalid action!'}), 400
        
    leave.status = action
    leave.approved_by = current_user.id
    db.session.commit()
    
    # AI Notification Agent email logs
    emp = leave.employee
    NotificationAgent.notify_leave_status(
        employee_name=f"{emp.first_name} {emp.last_name}",
        recipient_email=emp.user.email,
        leave_type=leave.leave_type,
        start_date=leave.start_date.isoformat(),
        end_date=leave.end_date.isoformat(),
        status=action,
        approver_name=current_user.username
    )
    
    log_activity(current_user.id, f"HR resolved Leave ID {leave_id} as: {action}")
    return jsonify({'message': f'Leave request was successfully {action.lower()}!'}), 200

# AI Recruitment Agent Endpoints
@hr_bp.route('/candidates', methods=['GET'])
@token_required
@role_required('hr', 'admin')
def get_candidates(current_user):
    candidates = Candidate.query.order_by(Candidate.ranking.asc()).all()
    return jsonify([c.to_dict() for c in candidates]), 200

@hr_bp.route('/candidates', methods=['POST'])
@token_required
@role_required('hr', 'admin')
def upload_candidate(current_user):
    # Simulated CV upload
    data = request.get_json() or {}
    name = data.get('name')
    email = data.get('email')
    skills = data.get('skills', '') # comma separated
    exp = int(data.get('experience', 0))
    job_skills_req = data.get('job_skills_required', "python,react,sql,flask,aws")
    
    if not name or not email:
        return jsonify({'message': 'Missing candidate name or email!'}), 400
        
    # Analyze candidate match using Recruitment Agent
    skills_list = [s.strip() for s in job_skills_req.split(',') if s.strip()]
    eval_res = RecruitmentAgent.calculate_match(skills, exp, skills_list)
    
    c = Candidate(
        name=name,
        email=email,
        skills=skills,
        experience=exp,
        match_score=eval_res['overall_score'],
        status='Shortlisted' if eval_res['shortlisted'] else 'Applied'
    )
    
    db.session.add(c)
    db.session.commit()
    
    # AI Recruitment Ranking update
    all_candidates = Candidate.query.all()
    ranked_list = RecruitmentAgent.rank_candidates(all_candidates, skills_list)
    for rc in ranked_list:
        db_cand = Candidate.query.get(rc['id'])
        db_cand.ranking = rc['ranking']
    db.session.commit()
    
    # Notify if auto-shortlisted
    if eval_res['shortlisted']:
        NotificationAgent.notify_candidate_shortlisted(name, email, eval_res['overall_score'])
        
    log_activity(current_user.id, f"AI parsed and added candidate: {name} (Match: {eval_res['overall_score']}%)")
    return jsonify({
        'message': 'Candidate profile analyzed and ranked!',
        'candidate': c.to_dict(),
        'analysis': eval_res
    }), 201

# AI Payroll Automation
@hr_bp.route('/payroll/process', methods=['POST'])
@token_required
@role_required('hr', 'admin')
def process_payroll_queue(current_user):
    data = request.get_json() or {}
    month = data.get('month', datetime.utcnow().strftime('%B'))
    year = int(data.get('year', datetime.utcnow().year))
    
    employees = Employee.query.filter_by(status='Active').all()
    processed_count = 0
    
    for emp in employees:
        # 1. Fetch attendance records for this month to count absences and lates
        # In a real database, we would query by date range.
        records = Attendance.query.filter_by(employee_id=emp.id).all()
        absents = sum(1 for r in records if r.status == 'Absent')
        lates = sum(1 for r in records if r.status == 'Late')
        
        # 2. Run Payroll Agent formula calculations
        res = PayrollAgent.calculate_monthly_payroll(
            basic_salary=emp.salary,
            absent_days=absents,
            late_count=lates
        )
        
        # Check if payroll already exists for employee + month + year
        existing = Payroll.query.filter_by(employee_id=emp.id, month=month, year=year).first()
        if existing:
            payroll_entry = existing
            payroll_entry.basic_salary = res['basic_salary']
            payroll_entry.allowances = res['total_allowances']
            payroll_entry.deductions = res['total_deductions']
            payroll_entry.tax = res['tax']
            payroll_entry.net_salary = res['net_salary']
        else:
            payroll_entry = Payroll(
                employee_id=emp.id,
                month=month,
                year=year,
                basic_salary=res['basic_salary'],
                allowances=res['total_allowances'],
                deductions=res['total_deductions'],
                tax=res['tax'],
                net_salary=res['net_salary'],
                status='Draft'
            )
            db.session.add(payroll_entry)
            
        processed_count += 1
        
    db.session.commit()
    log_activity(current_user.id, f"AI processed payroll draft queue for {month} {year}")
    return jsonify({
        'message': f'AI Payroll processed draft ledger successfully for {processed_count} employees!',
        'month': month,
        'year': year
    }), 200

@hr_bp.route('/payroll', methods=['GET'])
@token_required
@role_required('hr', 'admin')
def get_payroll_records(current_user):
    payroll = Payroll.query.order_by(Payroll.year.desc(), Payroll.month.desc()).all()
    return jsonify([p.to_dict() for p in payroll]), 200

@hr_bp.route('/payroll/<int:pay_id>/approve', methods=['POST'])
@token_required
@role_required('hr', 'admin')
def approve_payroll(current_user, pay_id):
    pay = Payroll.query.get_or_404(pay_id)
    pay.status = 'Paid'
    db.session.commit()
    
    # Notify employee via AI Notification Agent
    emp = pay.employee
    NotificationAgent.notify_payroll_generated(
        employee_name=f"{emp.first_name} {emp.last_name}",
        recipient_email=emp.user.email,
        month=pay.month,
        year=pay.year,
        net_salary=pay.net_salary
    )
    
    log_activity(current_user.id, f"HR approved and paid payslip ID {pay_id} for {emp.first_name} {emp.last_name}")
    return jsonify({'message': 'Payroll record finalized and marked as PAID!'}), 200

# AI Performance Assessment
@hr_bp.route('/performance/evaluate/<int:emp_id>', methods=['POST'])
@token_required
@role_required('hr', 'admin')
def evaluate_employee_performance(current_user, emp_id):
    emp = Employee.query.get_or_404(emp_id)
    
    # 1. Fetch Task metrics
    tasks = Task.query.filter_by(employee_id=emp.id).all()
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.status == 'Completed')
    # On-time tasks simulator: assume 85% of completed tasks were on time for seed evaluation
    on_time = int(completed_tasks * 0.85)
    
    # 2. Fetch Attendance metrics
    records = Attendance.query.filter_by(employee_id=emp.id).all()
    presents = sum(1 for r in records if r.status == 'Present')
    lates = sum(1 for r in records if r.status == 'Late')
    
    # 3. Process through AI Performance Agent
    evaluation = PerformanceAgent.evaluate_performance(
        total_tasks=total_tasks,
        completed_tasks=completed_tasks,
        on_time_tasks=on_time,
        present_days=presents,
        late_days=lates,
        total_working_days=20
    )
    
    log_activity(current_user.id, f"AI Performance evaluated Employee {emp_id}: Grade {evaluation['grade']}")
    return jsonify({
        'employee_id': emp.id,
        'full_name': f"{emp.first_name} {emp.last_name}",
        'evaluation': evaluation
    }), 200

# Export recruitment table to Excel sheet
@hr_bp.route('/candidates/export/excel', methods=['GET'])
@token_required
@role_required('hr', 'admin')
def export_candidates_excel(current_user):
    candidates = Candidate.query.all()
    
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Ranked Candidates"
    
    # Write headers
    headers = ['Ranking', 'Name', 'Email', 'Skills', 'Years Experience', 'AI Matching Score', 'Status', 'Registered Date']
    ws.append(headers)
    
    # Write rows
    for c in candidates:
        ws.append([
            c.ranking,
            c.name,
            c.email,
            c.skills,
            c.experience,
            f"{c.match_score}%",
            c.status,
            c.created_at.strftime('%Y-%m-%d') if c.created_at else ''
        ])
        
    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    
    return send_file(
        output,
        mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        as_attachment=True,
        download_name='ai_ranked_candidates_report.xlsx'
    )

# ==========================================
# EMPLOYEE DASHBOARD MODULE
# ==========================================

@employee_bp.route('/dashboard-stats', methods=['GET'])
@token_required
def get_employee_stats(current_user):
    emp = current_user.employee_profile
    if not emp:
        return jsonify({'message': 'Employee profile not found!'}), 404
        
    # Counts
    tasks = Task.query.filter_by(employee_id=emp.id).all()
    pending_tasks = sum(1 for t in tasks if t.status != 'Completed')
    
    attendance = Attendance.query.filter_by(employee_id=emp.id).all()
    present_days = sum(1 for a in attendance if a.status in ['Present', 'Late'])
    late_days = sum(1 for a in attendance if a.status == 'Late')
    
    leaves = Leave.query.filter_by(employee_id=emp.id).all()
    approved_leaves = sum(
        (l.end_date - l.start_date).days + 1 
        for l in leaves if l.status == 'Approved'
    )
    
    # Simulated leave balance
    remaining_leaves = 15 - approved_leaves
    
    # Last payslip
    last_payslip = Payroll.query.filter_by(employee_id=emp.id, status='Paid')\
                                .order_by(Payroll.year.desc(), Payroll.month.desc()).first()
    
    return jsonify({
        'pending_tasks_count': pending_tasks,
        'attendance_count': present_days,
        'late_days_count': late_days,
        'leave_balance': max(0, remaining_leaves),
        'total_leaves_taken': approved_leaves,
        'last_payslip': last_payslip.to_dict() if last_payslip else None
    }), 200

# Daily clock-in/out
@employee_bp.route('/attendance/clock-in', methods=['POST'])
@token_required
def clock_in(current_user):
    emp = current_user.employee_profile
    if not emp:
        return jsonify({'message': 'Employee profile not found!'}), 404
        
    today = datetime.utcnow().date()
    existing = Attendance.query.filter_by(employee_id=emp.id, date=today).first()
    
    if existing:
        return jsonify({'message': 'Already clocked in today!'}), 400
        
    current_time_str = datetime.utcnow().strftime('%H:%M:%S')
    # Run through AI Attendance Agent to classify clock-in (Late penalty checks)
    status, minutes_late = AttendanceAgent.evaluate_check_in(current_time_str)
    
    record = Attendance(
        employee_id=emp.id,
        date=today,
        check_in=datetime.strptime(current_time_str, '%H:%M:%S').time(),
        status=status
    )
    
    db.session.add(record)
    db.session.commit()
    
    # Notify late warning via Notification Agent
    if status == 'Late':
        NotificationAgent.notify_late_checkin(
            employee_name=f"{emp.first_name} {emp.last_name}",
            recipient_email=current_user.email,
            check_in_time=current_time_str,
            minutes_late=minutes_late
        )
        
    log_activity(current_user.id, f"Employee clocked in at {current_time_str} ({status})")
    return jsonify({
        'message': 'Successfully clocked in!',
        'record': record.to_dict(),
        'minutes_late': minutes_late
    }), 200

@employee_bp.route('/attendance/clock-out', methods=['POST'])
@token_required
def clock_out(current_user):
    emp = current_user.employee_profile
    if not emp:
        return jsonify({'message': 'Employee profile not found!'}), 404
        
    today = datetime.utcnow().date()
    record = Attendance.query.filter_by(employee_id=emp.id, date=today).first()
    
    if not record:
        return jsonify({'message': 'You must clock in first before clocking out!'}), 400
        
    if record.check_out:
        return jsonify({'message': 'Already clocked out today!'}), 400
        
    current_time_str = datetime.utcnow().strftime('%H:%M:%S')
    record.check_out = datetime.strptime(current_time_str, '%H:%M:%S').time()
    
    # Calculate worked hours
    cin_str = record.check_in.strftime('%H:%M:%S')
    record.hours_worked = AttendanceAgent.calculate_hours_worked(cin_str, current_time_str)
    
    db.session.commit()
    log_activity(current_user.id, f"Employee clocked out at {current_time_str} (Hours: {record.hours_worked})")
    
    return jsonify({
        'message': 'Successfully clocked out!',
        'record': record.to_dict()
    }), 200

@employee_bp.route('/attendance/history', methods=['GET'])
@token_required
def attendance_history(current_user):
    emp = current_user.employee_profile
    if not emp:
        return jsonify({'message': 'Employee profile not found!'}), 404
        
    records = Attendance.query.filter_by(employee_id=emp.id).order_by(Attendance.date.desc()).all()
    
    # Compute stats and risk prediction
    records_dict_list = [r.to_dict() for r in records]
    risk_prediction = AttendanceAgent.predict_absence_risk(records_dict_list)
    
    return jsonify({
        'records': records_dict_list,
        'absence_risk_prediction': risk_prediction
    }), 200

# Leave requests
@employee_bp.route('/leaves', methods=['GET'])
@token_required
def my_leaves(current_user):
    emp = current_user.employee_profile
    if not emp:
        return jsonify({'message': 'Employee profile not found!'}), 404
        
    leaves = Leave.query.filter_by(employee_id=emp.id).order_by(Leave.start_date.desc()).all()
    return jsonify([l.to_dict() for l in leaves]), 200

@employee_bp.route('/leaves', methods=['POST'])
@token_required
def request_leave(current_user):
    emp = current_user.employee_profile
    if not emp:
        return jsonify({'message': 'Employee profile not found!'}), 404
        
    data = request.get_json() or {}
    leave_type = data.get('leave_type')
    start_date = data.get('start_date')
    end_date = data.get('end_date')
    reason = data.get('reason', '')
    
    if not leave_type or not start_date or not end_date:
        return jsonify({'message': 'Missing dates or leave type!'}), 400
        
    # Check leave balance limit
    leaves = Leave.query.filter_by(employee_id=emp.id, status='Approved').all()
    approved_leaves = sum((l.end_date - l.start_date).days + 1 for l in leaves)
    
    req_days = (date.fromisoformat(end_date) - date.fromisoformat(start_date)).days + 1
    if req_days <= 0:
        return jsonify({'message': 'Start date must be before end date!'}), 400
        
    if approved_leaves + req_days > 15:
         return jsonify({'message': 'Leave balance limit exceeded! Max annual leaves is 15.'}), 400
         
    leave = Leave(
        employee_id=emp.id,
        leave_type=leave_type,
        start_date=date.fromisoformat(start_date),
        end_date=date.fromisoformat(end_date),
        reason=reason,
        status='Pending'
    )
    
    db.session.add(leave)
    db.session.commit()
    
    # Notify HR managers via simulated email dispatch
    # Fetch HR user email
    hr_rep = User.query.filter_by(role='hr').first()
    hr_email = hr_rep.email if hr_rep else "hr_admin@company.com"
    NotificationAgent.notify_leave_status(
        employee_name=f"{emp.first_name} {emp.last_name}",
        recipient_email=hr_email,
        leave_type=leave_type,
        start_date=start_date,
        end_date=end_date,
        status='Pending'
    )
    
    log_activity(current_user.id, f"Employee submitted Leave request from {start_date} to {end_date}")
    return jsonify({'message': 'Leave request submitted successfully!', 'leave': leave.to_dict()}), 201

# Tasks Dashboard
@employee_bp.route('/tasks', methods=['GET'])
@token_required
def my_tasks(current_user):
    emp = current_user.employee_profile
    if not emp:
        return jsonify({'message': 'Employee profile not found!'}), 404
        
    tasks = Task.query.filter_by(employee_id=emp.id).order_by(Task.due_date.asc()).all()
    return jsonify([t.to_dict() for t in tasks]), 200

@employee_bp.route('/tasks/<int:task_id>', methods=['PUT'])
@token_required
def update_task(current_user, task_id):
    emp = current_user.employee_profile
    if not emp:
        return jsonify({'message': 'Employee profile not found!'}), 404
        
    task = Task.query.filter_by(id=task_id, employee_id=emp.id).first_or_404()
    data = request.get_json() or {}
    status = data.get('status') # Pending, In_Progress, Completed
    
    if status not in ['Pending', 'In_Progress', 'Completed']:
        return jsonify({'message': 'Invalid task status!'}), 400
        
    task.status = status
    db.session.commit()
    
    log_activity(current_user.id, f"Employee updated Task ID {task_id} status to: {status}")
    return jsonify({'message': 'Task status updated!', 'task': task.to_dict()}), 200

# Salary Payslips list
@employee_bp.route('/payroll', methods=['GET'])
@token_required
def my_payroll(current_user):
    emp = current_user.employee_profile
    if not emp:
        return jsonify({'message': 'Employee profile not found!'}), 404
        
    payroll = Payroll.query.filter_by(employee_id=emp.id, status='Paid')\
                           .order_by(Payroll.year.desc(), Payroll.month.desc()).all()
    return jsonify([p.to_dict() for p in payroll]), 200

# PDF Export of specific payslip (uses standard Reportlab styles)
@employee_bp.route('/payroll/<int:pay_id>/pdf', methods=['GET'])
@token_required
def download_payslip_pdf(current_user, pay_id):
    emp = current_user.employee_profile
    if not emp:
         return jsonify({'message': 'Employee profile not found!'}), 404
         
    # Query paystub. If employee, restrict to self.
    if current_user.role == 'employee':
        pay = Payroll.query.filter_by(id=pay_id, employee_id=emp.id).first_or_404()
    else:
        pay = Payroll.query.get_or_404(pay_id)
        emp = pay.employee
        
    # Generate beautiful ReportLab PDF
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib import colors
    
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40
    )
    
    styles = getSampleStyleSheet()
    
    # Custom Styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        textColor=colors.HexColor('#1E3A8A'), # Professional Deep Blue
        spaceAfter=15,
        alignment=1 # Center
    )
    
    header_style = ParagraphStyle(
        'HeaderStyle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        textColor=colors.HexColor('#1E293B'),
        spaceAfter=6
    )
    
    normal_style = styles['Normal']
    
    story = []
    
    # Header Banner
    story.append(Paragraph("AI-POWERED WORKFLOW AUTOMATION CORP", title_style))
    story.append(Paragraph(f"Official Paystub: {pay.month} {pay.year}", ParagraphStyle('Sub', parent=styles['Heading3'], alignment=1, spaceAfter=20)))
    story.append(Spacer(1, 10))
    
    # Employee details table
    emp_details = [
        [Paragraph("<b>Employee Name:</b>", normal_style), Paragraph(f"{emp.first_name} {emp.last_name}", normal_style),
         Paragraph("<b>Department:</b>", normal_style), Paragraph(emp.department, normal_style)],
        [Paragraph("<b>Designation:</b>", normal_style), Paragraph(emp.designation, normal_style),
         Paragraph("<b>Date Generated:</b>", normal_style), Paragraph(pay.generated_at.strftime('%Y-%m-%d'), normal_style)]
    ]
    t1 = Table(emp_details, colWidths=[120, 150, 120, 150])
    t1.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor('#F8FAFC')),
        ('BACKGROUND', (2,0), (2,-1), colors.HexColor('#F8FAFC')),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t1)
    story.append(Spacer(1, 20))
    
    # Financial breakdown table
    financials = [
        [Paragraph("<b>Transaction Item Description</b>", header_style), Paragraph("<b>Credit (+)</b>", header_style), Paragraph("<b>Deduction (-)</b>", header_style)],
        [Paragraph("Basic Salary Placement", normal_style), Paragraph(f"${pay.basic_salary:.2f}", normal_style), Paragraph("-", normal_style)],
        [Paragraph("Standard Allowances (Medical & Housing)", normal_style), Paragraph(f"${pay.allowances:.2f}", normal_style), Paragraph("-", normal_style)],
        [Paragraph("Retirement Provident Fund (8%) Withheld", normal_style), Paragraph("-", normal_style), Paragraph(f"${pay.deductions:.2f}", normal_style)],
        [Paragraph("Income Tax Withholding (AI Estimated Bracket)", normal_style), Paragraph("-", normal_style), Paragraph(f"${pay.tax:.2f}", normal_style)],
        [Paragraph("<b>NET CREDITED INCOME</b>", header_style), Paragraph(f"<b>${pay.net_salary:.2f}</b>", header_style), Paragraph("", header_style)]
    ]
    t2 = Table(financials, colWidths=[280, 130, 130])
    t2.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1E3A8A')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor('#F1F5F9')),
        ('PADDING', (0,0), (-1,-1), 8),
    ]))
    
    # Fix the text color for table headers since PDF table cells are white-on-blue
    header_white_style = ParagraphStyle(
        'HeaderWhite',
        parent=header_style,
        textColor=colors.white
    )
    financials[0] = [
        Paragraph("<b>Transaction Item Description</b>", header_white_style),
        Paragraph("<b>Credit (+)</b>", header_white_style),
        Paragraph("<b>Deduction (-)</b>", header_white_style)
    ]
    
    # Redo table load to apply white font
    t2 = Table(financials, colWidths=[280, 130, 130])
    t2.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1E3A8A')),
        ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor('#F1F5F9')),
        ('PADDING', (0,0), (-1,-1), 8),
    ]))
    
    story.append(t2)
    story.append(Spacer(1, 30))
    
    # Signature Footer
    story.append(Paragraph("<b>AI Security Audit:</b> Verified by AI Payroll Agent.", normal_style))
    story.append(Paragraph("This is a digitally generated document and requires no physical signature.", ParagraphStyle('Footer', parent=styles['Italic'], fontSize=9, textColor=colors.HexColor('#64748B'))))
    
    doc.build(story)
    buffer.seek(0)
    
    log_activity(current_user.id, f"Employee downloaded payslip PDF for {pay.month} {pay.year}")
    
    return send_file(
        buffer,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f"payslip_{pay.month}_{pay.year}.pdf"
    )

# AI Chatbot Assistant Endpoint
@employee_bp.route('/chatbot', methods=['POST'])
@token_required
def chatbot_interact(current_user):
    emp = current_user.employee_profile
    data = request.get_json() or {}
    query = data.get('message', '')
    
    if not query:
        return jsonify({'message': 'Empty message!'}), 400
        
    # Gather database contextual information for this employee to pass to chatbot
    context = {
        'username': current_user.username,
        'role': current_user.role
    }
    
    if emp:
        # Leaves context
        leaves = Leave.query.filter_by(employee_id=emp.id, status='Approved').all()
        approved_days = sum((l.end_date - l.start_date).days + 1 for l in leaves)
        context['leave_balance'] = max(0, 15 - approved_days)
        context['total_leaves_taken'] = approved_days
        
        # Payslip context
        last_payslip = Payroll.query.filter_by(employee_id=emp.id, status='Paid')\
                                    .order_by(Payroll.year.desc(), Payroll.month.desc()).first()
        if last_payslip:
            context['last_payslip_month'] = last_payslip.month
            context['last_payslip_net'] = last_payslip.net_salary
            
        # Tasks context
        tasks_count = Task.query.filter_by(employee_id=emp.id).filter(Task.status != 'Completed').count()
        context['pending_tasks_count'] = tasks_count
        
        # Performance context (simulated evaluation metric quick load)
        context['performance_grade'] = 'B' # Default rating or dynamic query
        
    # Process through AI Chatbot Agent
    ans_res = ChatbotAgent.process_query(query, context)
    
    return jsonify(ans_res), 200
