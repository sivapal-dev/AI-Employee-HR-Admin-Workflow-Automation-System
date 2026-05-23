from datetime import datetime, date, time, timedelta
from app import create_app
from models import db, User, Employee, Attendance, Leave, Payroll, Candidate, Task, ActivityLog

def seed_database():
    print("Seeding database with professional workspace mock data...")
    
    # 1. Clear existing database contents
    db.drop_all()
    db.create_all()
    
    # 2. Create standard security profiles
    admin_user = User(username='admin', email='admin@company.com', role='admin')
    admin_user.set_password('admin123')
    
    hr_user = User(username='hr_manager', email='hr@company.com', role='hr')
    hr_user.set_password('hr123')
    
    emp_user = User(username='employee_user', email='john.doe@company.com', role='employee')
    emp_user.set_password('employee123')
    
    alice_user = User(username='alice_smith', email='alice.smith@company.com', role='employee')
    alice_user.set_password('emp123')
    
    bob_user = User(username='bob_johnson', email='bob.johnson@company.com', role='employee')
    bob_user.set_password('emp123')
    
    db.session.add_all([admin_user, hr_user, emp_user, alice_user, bob_user])
    db.session.flush() # Generate primary keys
    
    # 3. Create employee profiles
    john_profile = Employee(
        user_id=emp_user.id,
        first_name='John',
        last_name='Doe',
        department='Engineering',
        designation='Senior Frontend Developer',
        date_of_joining=date(2024, 1, 15),
        salary=6200.0,
        phone='+1-555-0199',
        status='Active'
    )
    
    alice_profile = Employee(
        user_id=alice_user.id,
        first_name='Alice',
        last_name='Smith',
        department='Engineering',
        designation='QA Automation Lead',
        date_of_joining=date(2024, 3, 1),
        salary=4800.0,
        phone='+1-555-0144',
        status='Active'
    )
    
    bob_profile = Employee(
        user_id=bob_user.id,
        first_name='Bob',
        last_name='Johnson',
        department='Sales',
        designation='Account Executive',
        date_of_joining=date(2023, 11, 10),
        salary=5200.0,
        phone='+1-555-0188',
        status='Active'
    )
    
    hr_profile = Employee(
        user_id=hr_user.id,
        first_name='Charlie',
        last_name='Brown',
        department='HR',
        designation='HR Operations Lead',
        date_of_joining=date(2023, 6, 1),
        salary=5500.0,
        phone='+1-555-0133',
        status='Active'
    )
    
    db.session.add_all([john_profile, alice_profile, bob_profile, hr_profile])
    db.session.flush()
    
    # 4. Generate historical attendance logs (Past 2 weeks)
    # We will simulate consistent patterns with some lates/absences to demonstrate the AI Anomaly and Absence prediction engines!
    today = date.today()
    employees = [john_profile, alice_profile, bob_profile]
    
    for i in range(14, 0, -1):
        log_date = today - timedelta(days=i)
        if log_date.weekday() >= 5: # skip weekends
            continue
            
        # Employee 1 (John): Mostly present on-time, 1 late check-in
        if i == 8: # late day
            db.session.add(Attendance(
                employee_id=john_profile.id,
                date=log_date,
                check_in=time(9, 45, 0), # late check in
                check_out=time(18, 0, 0),
                status='Late',
                hours_worked=8.25
            ))
        else:
            db.session.add(Attendance(
                employee_id=john_profile.id,
                date=log_date,
                check_in=time(8, 52, 0), # on time
                check_out=time(17, 30, 0),
                status='Present',
                hours_worked=8.63
            ))
            
        # Employee 2 (Alice): Consistent worker
        db.session.add(Attendance(
            employee_id=alice_profile.id,
            date=log_date,
            check_in=time(8, 45, 0),
            check_out=time(17, 0, 0),
            status='Present',
            hours_worked=8.25
        ))
        
        # Employee 3 (Bob): High absence/late pattern (High Absence Risk Simulator)
        if i in [3, 4]: # absent days
            db.session.add(Attendance(
                employee_id=bob_profile.id,
                date=log_date,
                status='Absent',
                hours_worked=0.0
            ))
        elif i in [1, 2, 7]: # excessive late days
            db.session.add(Attendance(
                employee_id=bob_profile.id,
                date=log_date,
                check_in=time(10, 15, 0), # late
                check_out=time(18, 30, 0),
                status='Late',
                hours_worked=8.25
            ))
        else:
            db.session.add(Attendance(
                employee_id=bob_profile.id,
                date=log_date,
                check_in=time(8, 59, 0),
                check_out=time(17, 0, 0),
                status='Present',
                hours_worked=8.02
            ))
            
    # 5. Seed leave requests
    # Active leave requests to approve/reject
    l1 = Leave(
        employee_id=john_profile.id,
        leave_type='Annual',
        start_date=today + timedelta(days=5),
        end_date=today + timedelta(days=8),
        reason='Family trip to Hawaii',
        status='Pending'
    )
    l2 = Leave(
        employee_id=alice_profile.id,
        leave_type='Sick',
        start_date=today - timedelta(days=20),
        end_date=today - timedelta(days=19),
        reason='Dental checkup and recovery',
        status='Approved',
        approved_by=hr_user.id
    )
    db.session.add_all([l1, l2])
    
    # 6. Seed task boards
    t1 = Task(
        employee_id=john_profile.id,
        title='Refactor State Management with Context API',
        description='Replace legacy prop-drilling with centralized React Context state for the authentication system.',
        due_date=today + timedelta(days=2),
        status='In_Progress'
    )
    t2 = Task(
        employee_id=john_profile.id,
        title='Integrate Reusable Chart Components',
        description='Incorporate animated glassmorphism Line and Bar charts in dashboard page.',
        due_date=today - timedelta(days=1),
        status='Completed'
    )
    t3 = Task(
        employee_id=alice_profile.id,
        title='Write API Integration Tests',
        description='Generate comprehensive pytest scripts to audit JWT middleware and database CRUD actions.',
        due_date=today + timedelta(days=4),
        status='Pending'
    )
    t4 = Task(
        employee_id=bob_profile.id,
        title='Schedule Client Proposal Review',
        description='Conduct dynamic sales pitch and project demo for potential Enterprise clients.',
        due_date=today - timedelta(days=2),
        status='Pending' # Late Task Anomaly
    )
    db.session.add_all([t1, t2, t3, t4])
    
    # 7. Seed historical paid paystubs
    p1 = Payroll(
        employee_id=john_profile.id,
        month='April',
        year=2026,
        basic_salary=6200.0,
        allowances=930.0, # medical 5% + housing 10%
        deductions=646.0, # PF 8% + Health Flat 150
        tax=488.4, # AI estimated
        net_salary=6000.0 - 488.4 + 930.0, # approx
        status='Paid'
    )
    db.session.add(p1)
    
    # 8. Seed Recruitment candidates
    c1 = Candidate(
        name='Sarah Jenkins',
        email='sarah.j@gmail.com',
        skills='React, Redux, Tailwind CSS, Javascript, TypeScript, HTML, CSS',
        experience=4,
        match_score=85.5,
        ranking=1,
        status='Shortlisted'
    )
    c2 = Candidate(
        name='Michael Chang',
        email='m.chang@yahoo.com',
        skills='Python, Django, SQL, MySQL, PostgreSQL, Docker, AWS, Flask',
        experience=5,
        match_score=78.2,
        ranking=2,
        status='Shortlisted'
    )
    c3 = Candidate(
        name='Emily Watson',
        email='emily.w@outlook.com',
        skills='Java, Spring Boot, Angular, Oracle, Hibernate',
        experience=1,
        match_score=35.0,
        ranking=3,
        status='Rejected'
    )
    db.session.add_all([c1, c2, c3])
    
    # 9. Seed audit activity log
    log = ActivityLog(
        user_id=admin_user.id,
        action="System database initialized and populated with seeded mock data.",
        ip_address="127.0.0.1"
    )
    db.session.add(log)
    
    db.session.commit()
    print("Database seeding completed successfully!")

if __name__ == '__main__':
    app = create_app()
    with app.app_context():
        seed_database()
