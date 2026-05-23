class RecruitmentAgent:
    """
    AI Recruitment Agent
    - Parses skills lists and matches against target job descriptions
    - Ranks candidates based on Jaccard skill similarity and experience weighting
    - Automates shortlisting decisions (Score > 70)
    """
    
    @staticmethod
    def calculate_match(candidate_skills, candidate_exp, job_skills, required_exp=2):
        """
        Calculates match score between candidate profile and job requirements
        - candidate_skills: list of strings or comma-separated string of candidate skills
        - candidate_exp: years of experience (int/float)
        - job_skills: list of strings of required job skills
        - required_exp: required minimum experience in years (int)
        
        Returns:
            dict containing:
                - skill_match_score (float, 0-100)
                - experience_score (float, 0-100)
                - overall_score (float, 0-100)
                - shortlisted (bool)
                - reasoning (str)
        """
        # Parse candidate skills
        if isinstance(candidate_skills, str):
            c_skills = {s.strip().lower() for s in candidate_skills.split(',') if s.strip()}
        else:
            c_skills = {s.strip().lower() for s in candidate_skills if s.strip()}
            
        j_skills = {s.strip().lower() for s in job_skills}
        
        if not j_skills:
            return {
                'skill_match_score': 0.0,
                'experience_score': 0.0,
                'overall_score': 0.0,
                'shortlisted': False,
                'reasoning': "Job skills requirements are empty."
            }
            
        # 1. Skill Match Calculation (Jaccard similarity style intersection)
        matched_skills = c_skills.intersection(j_skills)
        skill_match_score = (len(matched_skills) / len(j_skills)) * 100.0
        
        # 2. Experience Score (Linear scaling up to 100%)
        if required_exp > 0:
            exp_score = min((candidate_exp / required_exp) * 100.0, 100.0)
        else:
            exp_score = 100.0
            
        # 3. Overall Weighted Score (70% Skills, 30% Experience)
        overall_score = round((skill_match_score * 0.7) + (exp_score * 0.3), 1)
        
        # 4. Shortlisting decision threshold (e.g. 70%)
        shortlisted = overall_score >= 70.0
        
        # Generate reasoning summary
        skills_diff = j_skills - c_skills
        if shortlisted:
            reasoning = f"Excellent candidate match of {overall_score}%. Strong overlay of critical skills: {', '.join(matched_skills)}. "
            if candidate_exp >= required_exp:
                reasoning += f"Experience of {candidate_exp} years meets or exceeds the required {required_exp} years."
            else:
                reasoning += f"Experience is slightly low ({candidate_exp} years), but strong skills offset this."
        else:
            reasoning = f"Insufficient match score of {overall_score}%. Missing core requirements: {', '.join(list(skills_diff)[:3])}."
            if candidate_exp < required_exp:
                reasoning += f" Experience ({candidate_exp} years) is below target {required_exp} years."
                
        return {
            'skill_match_score': round(skill_match_score, 1),
            'experience_score': round(exp_score, 1),
            'overall_score': overall_score,
            'shortlisted': shortlisted,
            'reasoning': reasoning
        }

    @classmethod
    def rank_candidates(cls, candidates, job_skills, required_exp=2):
        """
        Ranks a collection of candidates against a job description.
        
        candidates: List of Candidate model dicts or SQLAlchemy objects.
        Returns: Sorted list of candidates with their match details and ranks.
        """
        scored_candidates = []
        for c in candidates:
            # Handle DB model or dict
            c_id = c.id if hasattr(c, 'id') else c.get('id')
            c_name = c.name if hasattr(c, 'name') else c.get('name')
            c_email = c.email if hasattr(c, 'email') else c.get('email')
            c_skills = c.skills if hasattr(c, 'skills') else c.get('skills')
            c_exp = c.experience if hasattr(c, 'experience') else c.get('experience', 0)
            c_status = c.status if hasattr(c, 'status') else c.get('status')
            
            match_res = cls.calculate_match(c_skills, c_exp, job_skills, required_exp)
            
            scored_candidates.append({
                'id': c_id,
                'name': c_name,
                'email': c_email,
                'experience': c_exp,
                'skills': c_skills,
                'match_score': match_res['overall_score'],
                'reasoning': match_res['reasoning'],
                'shortlisted': match_res['shortlisted'],
                'original_status': c_status
            })
            
        # Sort by match score descending
        scored_candidates.sort(key=lambda x: x['match_score'], reverse=True)
        
        # Assign ranks
        for rank, candidate in enumerate(scored_candidates, start=1):
            candidate['ranking'] = rank
            
        return scored_candidates
