from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from datetime import datetime, date

from app.database import get_db
from app.models.candidate import Candidate
from app.models.daily_status import DailyStatus 

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get(
    "/summary",
    summary="Get Daily Dashboard Summary",
    description="Retrieves core metrics for the dashboard on a specific date. This includes total active candidates, submission counts, overall average progress, and detailed lists of both missing and submitted intern reports."
)
def get_dashboard_summary(date: str = Query(...), db: Session = Depends(get_db)):
    # Convert string to date object safely
    target_date = datetime.strptime(date, "%Y-%m-%d").date()
    
    # 1. Fetch all active candidates from the database
    active_candidates = db.query(Candidate).filter(Candidate.is_active == True).all()
    total_active = len(active_candidates)

    # 2. Fetch submitted statuses for the given date
    todays_statuses = db.query(DailyStatus).filter(DailyStatus.status_date == target_date).all()
    submitted_today = len(todays_statuses)

    # 3. Calculate the overall average progress
    average_progress = 0
    if submitted_today > 0:
        total_progress = sum(status.completion_percentage for status in todays_statuses) 
        average_progress = round(total_progress / submitted_today)

    # 4. Identify missing candidates (those who have not submitted a report today)
    submitted_cand_ids = [status.candidate_id for status in todays_statuses]
    missing_candidates = [
        {
            "id": cand.id,
            "full_name": cand.full_name,
            "training_track": cand.training_track
        }
        for cand in active_candidates if cand.id not in submitted_cand_ids
    ]

    # 5. Format submitted statuses to match the frontend design requirements
    submitted_formatted = []
    
    # Include all candidates (even inactive ones) just in case they submitted before getting deactivated
    all_cands = db.query(Candidate).all()
    all_cands_dict = {c.id: c for c in all_cands}
    
    for status in todays_statuses:
        cand = all_cands_dict.get(status.candidate_id)
        
        # Tracking recent activity safely
        up_time = status.updated_at.isoformat() if status.updated_at else (status.created_at.isoformat() if status.created_at else "")
        
        submitted_formatted.append({
            "id": status.id,
            "candidate_id": status.candidate_id,
            "candidate_name": cand.full_name if cand else "Unknown",
            "track": cand.training_track if cand else "Unknown",
            "work_completed": status.work_completed,
            "completion_percentage": status.completion_percentage,
            "topics_learned": status.topics_learned,
            "blockers": status.blockers,
            "next_day_plan": status.next_day_plan,
            "intern_edit_count": getattr(status, 'intern_edit_count', 0),
            "updated_at": up_time # Added for JS sorting by recent
        })

    # Return the complete calculated payload to the frontend
    return {
        "total_active": total_active,
        "submitted_today": submitted_today,
        "missing_today": len(missing_candidates),
        "average_progress": average_progress,
        "missing_candidates": missing_candidates,
        "submitted_statuses": submitted_formatted
    }