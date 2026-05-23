class PerformanceAgent:
    """
    AI Performance Agent
    - Aggregates task data (total assigned, completed, on-time completed)
    - Integrates attendance rate
    - Computes a weighted KPI Performance Index (0-100)
    - Assigns standard performance grades and structural recommendations
    """
    
    @classmethod
    def evaluate_performance(cls, total_tasks, completed_tasks, on_time_tasks, 
                             present_days, late_days, total_working_days=22):
        """
        Calculates employee performance scores
        
        - total_tasks: count of tasks assigned (int)
        - completed_tasks: count of tasks finished (int)
        - on_time_tasks: count of completed tasks that were finished before/on due date (int)
        - present_days: days clocked in on time (int)
        - late_days: days clocked in late (int)
        - total_working_days: target days in period (int)
        
        Returns:
            dict containing metrics, score, grade, and structured feedback.
        """
        # 1. Task Completion Rate (50% weight)
        if total_tasks > 0:
            completion_rate = (completed_tasks / total_tasks) * 100.0
        else:
            completion_rate = 85.0 # default to baseline standard if no tasks assigned yet
            
        # 2. Task On-Time Rate (30% weight)
        if completed_tasks > 0:
            ontime_rate = (on_time_tasks / completed_tasks) * 100.0
        else:
            ontime_rate = 90.0 # default baseline
            
        # 3. Attendance Reliability (20% weight)
        # Late entries are penalized slightly (worth 0.7 days instead of 1.0)
        effective_days = present_days + (late_days * 0.7)
        if total_working_days > 0:
            attendance_rate = min((effective_days / total_working_days) * 100.0, 100.0)
        else:
            attendance_rate = 100.0
            
        # 4. Weighted KPI Index
        kpi_score = round(
            (completion_rate * 0.50) + 
            (ontime_rate * 0.30) + 
            (attendance_rate * 0.20), 
            1
        )
        
        # 5. Grade & Feedback Mapping
        if kpi_score >= 90.0:
            grade = 'A'
            recommendation = (
                "Exceptional performance! Exceeds standard expectations across all metrics. "
                "Highly proactive task completion and excellent punctuality. "
                "Recommended for annual bonus pool and leadership path consideration."
            )
        elif kpi_score >= 80.0:
            grade = 'B'
            recommendation = (
                "Strong performance. Solid contributor who consistently delivers high-quality work "
                "within deadlines. Attendance and reliability are excellent. "
                "Continue setting high-impact milestones."
            )
        elif kpi_score >= 70.0:
            grade = 'C'
            recommendation = (
                "Satisfactory results. Meets standard baseline goals. "
                "Task completion speed can be optimized to avoid trailing deadlines. "
                "Recommend micro-monitoring of next task cycles to identify bottlenecks."
            )
        elif kpi_score >= 50.0:
            grade = 'D'
            recommendation = (
                "Performance Warning. High variance in deliverables. Task completion is subpar. "
                "Requires manager counseling and structured training support. "
                "Attendance anomalies might be contributing to project delays."
            )
        else:
            grade = 'F'
            recommendation = (
                "Critical Review Needed. Performance is significantly below organizational standards. "
                "Urgent performance improvement plan (PIP) should be initiated. "
                "Attendance and task completion rates show severe regression."
            )
            
        return {
            'completion_rate': round(completion_rate, 1),
            'ontime_rate': round(ontime_rate, 1),
            'attendance_rate': round(attendance_rate, 1),
            'kpi_score': kpi_score,
            'grade': grade,
            'recommendation': recommendation
        }
