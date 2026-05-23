from datetime import datetime, time

class AttendanceAgent:
    """
    AI Attendance Agent
    - Classifies check-in records based on target shift timings
    - Computes statistics on working hours
    - Runs a statistical model to predict "Unplanned Absence Risk"
    """
    
    STANDARD_IN_TIME = time(9, 0, 0) # 09:00 AM

    @classmethod
    def evaluate_check_in(cls, check_in_time_str):
        """
        Classifies check-in times
        - check_in_time_str: "HH:MM:SS"
        Returns status ('Present' or 'Late') and minutes late
        """
        if not check_in_time_str:
            return 'Absent', 0
            
        try:
            t = datetime.strptime(check_in_time_str, '%H:%M:%S').time()
        except ValueError:
            try:
                t = datetime.strptime(check_in_time_str, '%H:%M').time()
            except ValueError:
                return 'Present', 0
                
        # Calculate time delta in minutes
        actual_minutes = t.hour * 60 + t.minute
        standard_minutes = cls.STANDARD_IN_TIME.hour * 60 + cls.STANDARD_IN_TIME.minute
        
        minutes_late = max(0, actual_minutes - standard_minutes)
        
        if minutes_late > 15: # 15-minute grace period
            return 'Late', minutes_late
        else:
            return 'Present', minutes_late

    @staticmethod
    def calculate_hours_worked(check_in_str, check_out_str):
        """
        Calculates total hours worked from check-in and check-out times
        """
        if not check_in_str or not check_out_str:
            return 0.0
            
        try:
            fmt = '%H:%M:%S'
            in_time = datetime.strptime(check_in_str, fmt)
            out_time = datetime.strptime(check_out_str, fmt)
        except ValueError:
            try:
                fmt = '%H:%M'
                in_time = datetime.strptime(check_in_str, fmt)
                out_time = datetime.strptime(check_out_str, fmt)
            except ValueError:
                return 8.0 # default back to standard
                
        delta = out_time - in_time
        hours = delta.total_seconds() / 3600.0
        return round(max(0.0, hours), 2)

    @classmethod
    def predict_absence_risk(cls, attendance_records):
        """
        Predicts the risk of unplanned absence for an employee based on their historical logs
        attendance_records: List of dicts representing historical attendance records, containing keys: 'status', 'hours_worked', 'date'
        
        Returns:
            dict with:
                - risk_score (float, 0-100)
                - risk_level (str: 'Low', 'Medium', 'High')
                - reason (str)
        """
        if not attendance_records:
            return {
                'risk_score': 10.0,
                'risk_level': 'Low',
                'reason': "New employee, insufficient historical data. Defaulting to low risk."
            }
            
        total_days = len(attendance_records)
        absent_days = sum(1 for r in attendance_records if r.get('status') == 'Absent')
        late_days = sum(1 for r in attendance_records if r.get('status') == 'Late')
        
        absence_rate = absent_days / total_days if total_days > 0 else 0
        late_rate = late_days / total_days if total_days > 0 else 0
        
        # Calculate recent trend (last 5 records)
        recent_records = attendance_records[-5:]
        recent_lates = sum(1 for r in recent_records if r.get('status') == 'Late')
        recent_absents = sum(1 for r in recent_records if r.get('status') == 'Absent')
        
        # Risk score formula
        # Base risk from historical rates + amplified risk from recent late arrivals / absences
        base_risk = (absence_rate * 40) + (late_rate * 20)
        recent_amplifier = (recent_absents * 10) + (recent_lates * 4)
        
        risk_score = min(max(5.0, base_risk + recent_amplifier), 95.0)
        risk_score = round(risk_score, 1)
        
        if risk_score < 30.0:
            level = 'Low'
            reason = f"Excellent record. Attendance is {round((1 - absence_rate) * 100, 1)}%. Extremely low absence probability."
        elif risk_score < 60.0:
            level = 'Medium'
            reason = f"Moderate risk alert. Employee has checked in late {late_days} times. Slight decay in attendance reliability."
        else:
            level = 'High'
            reason = f"Critical risk warning! Employee was absent {recent_absents} times and late {recent_lates} times in the last 5 days. High probability of upcoming absence."
            
        return {
            'risk_score': risk_score,
            'risk_level': level,
            'reason': reason
        }
