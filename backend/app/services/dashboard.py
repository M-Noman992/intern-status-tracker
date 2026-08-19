# backend/app/services/dashboard.py
from sqlalchemy.orm import Session
from datetime import date
from app.models.candidate import Candidate
from app.models.daily_status import DailyStatus

def get_dashboard_summary(db: Session, target_date: date):
    # 1. Total active candidates
    active_candidates = db.query(Candidate).filter(Candidate.is_active == True).all()
    total_active = len(active_candidates)

    # 2. Statuses submitted on the selected date
    todays_statuses = db.query(DailyStatus).filter(DailyStatus.status_date == target_date).all()
    submitted_today_count = len(todays_statuses)
    
    # 3. Identify Missing Candidates
    # Jin candidates ne aaj status diya hai unki IDs nikal lein
    submitted_candidate_ids = [status.candidate_id for status in todays_statuses]
    
    missing_candidates = [
        {"id": c.id, "full_name": c.full_name, "email": c.email, "training_track": c.training_track} 
        for c in active_candidates if c.id not in submitted_candidate_ids
    ]
    missed_today_count = len(missing_candidates)

    # 4. Average completion percentage for today
    avg_completion = 0
    if todays_statuses:
        total_percentage = sum(status.completion_percentage for status in todays_statuses)
        avg_completion = round(total_percentage / submitted_today_count, 2)

    # 5. Latest status from EVERY candidate
    latest_statuses = []
    for c in active_candidates:
        # Har candidate ka sab se aakhri status dhoondein
        latest_status = db.query(DailyStatus)\
            .filter(DailyStatus.candidate_id == c.id)\
            .order_by(DailyStatus.status_date.desc())\
            .first()
        
        if latest_status:
            latest_statuses.append({
                "candidate_name": c.full_name,
                "training_track": c.training_track,
                "completion_percentage": latest_status.completion_percentage,
                "status_date": latest_status.status_date,
                "work_completed": latest_status.work_completed
            })
    
    # 6. Sort candidates by completion percentage (descending - highest first)
    latest_statuses.sort(key=lambda x: x["completion_percentage"], reverse=True)

    return {
        "total_active_candidates": total_active,
        "submitted_today": submitted_today_count,
        "missed_today": missed_today_count,
        "average_completion_percentage": avg_completion,
        "missing_candidates_list": missing_candidates,
        "latest_statuses": latest_statuses
    }