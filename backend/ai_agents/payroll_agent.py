class PayrollAgent:
    """
    AI Payroll Agent
    - Automates payroll calculations (basic, allowances, deductions, taxes)
    - Automatically computes tax withholding based on tiered tax brackets
    - Adjusts payroll based on attendance anomalies (absenteeism deductions and late-entry penalties)
    """
    
    PROVIDENT_FUND_RATE = 0.08  # 8% standard retirement fund deduction
    HEALTH_INSURANCE_FLAT = 150.0  # $150 flat deduction
    LATE_PENALTY_THRESHOLD = 3   # allowed 3 grace lates per month
    LATE_PENALTY_FEE = 15.0       # $15 fine for each subsequent late arrival
    
    @classmethod
    def calculate_monthly_payroll(cls, basic_salary, allowances_list=None, deductions_list=None, 
                                  absent_days=0, late_count=0, month_working_days=22):
        """
        Calculates detailed net salary pay
        
        - basic_salary: base salary of the employee (float)
        - allowances_list: extra custom bonuses / travel allocations
        - deductions_list: custom deduction rules
        - absent_days: unexcused absences recorded (int)
        - late_count: late clock-ins recorded (int)
        - month_working_days: standard business days in the billing cycle (int)
        
        Returns:
            dict containing payroll breakdown and totals.
        """
        # 1. Total standard allowances
        total_allowances = sum(allowances_list) if allowances_list else 0.0
        
        # Add basic design allowances if not customized (e.g. 10% medical/housing)
        if not allowances_list:
            medical_allowance = round(basic_salary * 0.05, 2)
            housing_allowance = round(basic_salary * 0.10, 2)
            total_allowances = medical_allowance + housing_allowance
        else:
            medical_allowance = 0.0
            housing_allowance = 0.0
            
        # 2. Standard base deductions (Provident Fund + Health Insurance)
        provident_fund = round(basic_salary * cls.PROVIDENT_FUND_RATE, 2)
        health_ins = cls.HEALTH_INSURANCE_FLAT
        base_deductions = provident_fund + health_ins
        
        # 3. Attendance-based penalties (AI integrations)
        # Prorated basic salary deduction for absent days
        absence_deduction = 0.0
        if absent_days > 0:
            daily_rate = basic_salary / month_working_days
            absence_deduction = round(daily_rate * absent_days, 2)
            
        # Penalty fee for lates exceeding grace threshold
        late_deduction = 0.0
        if late_count > cls.LATE_PENALTY_THRESHOLD:
            chargeable_lates = late_count - cls.LATE_PENALTY_THRESHOLD
            late_deduction = chargeable_lates * cls.LATE_PENALTY_FEE
            
        attendance_deductions = absence_deduction + late_deduction
        
        # Extra custom deductions
        custom_deductions = sum(deductions_list) if deductions_list else 0.0
        
        total_deductions = round(base_deductions + attendance_deductions + custom_deductions, 2)
        
        # 4. Gross taxable income
        gross_salary = (basic_salary + total_allowances) - total_deductions
        gross_salary = max(0.0, gross_salary)
        
        # 5. Income Tax calculation (Monthly brackets scaled)
        # Brackets:
        # Up to $2,500: 5%
        # $2,501 to $5,000: 10%
        # $5,001 to $8,000: 15%
        # Above $8,000: 20%
        taxable_amt = gross_salary
        tax = 0.0
        
        if taxable_amt > 8000:
            tax += (taxable_amt - 8000) * 0.20
            taxable_amt = 8000
        if taxable_amt > 5000:
            tax += (taxable_amt - 5000) * 0.15
            taxable_amt = 5000
        if taxable_amt > 2500:
            tax += (taxable_amt - 2500) * 0.10
            taxable_amt = 2500
        tax += taxable_amt * 0.05
        
        tax = round(tax, 2)
        
        # 6. Net salary calculation
        net_salary = round(gross_salary - tax, 2)
        
        # Detail breakdown reasoning
        reasoning = (
            f"Base Pay: ${basic_salary}. Medical/Housing: ${total_allowances}. "
            f"Deducted PF & Ins: ${base_deductions}. "
        )
        if absent_days > 0:
            reasoning += f"Absence cut for {absent_days} day(s): -${absence_deduction}. "
        if late_count > cls.LATE_PENALTY_THRESHOLD:
            reasoning += f"Excessive late fee ({late_count} lates): -${late_deduction}. "
        reasoning += f"Withholding Tax: ${tax}."
        
        return {
            'basic_salary': basic_salary,
            'medical_allowance': medical_allowance,
            'housing_allowance': housing_allowance,
            'total_allowances': total_allowances,
            'provident_fund': provident_fund,
            'health_insurance': health_ins,
            'absence_deduction': absence_deduction,
            'late_deduction': late_deduction,
            'custom_deductions': custom_deductions,
            'total_deductions': total_deductions,
            'tax': tax,
            'net_salary': net_salary,
            'reasoning': reasoning
        }
