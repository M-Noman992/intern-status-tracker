# app/routes/dashboard.py

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import date
from typing import List, Dict, Any
from datetime import timedelta
from app.database import get_db
from app.models.candidate import Candidate
from app.models.daily_status import DailyStatus 

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get(
    "/summary",
    summary="Get Daily Dashboard Summary",
    description="Retrieves core metrics for the dashboard on a specific date. This includes total active candidates, submission counts, overall average progress, and detailed lists of both missing and submitted intern reports."
)
def get_dashboard_summary(date: date, db: Session = Depends(get_db)):
    # 1. Tamam Active candidates ko database se nikalna
    active_candidates = db.query(Candidate).filter(Candidate.is_active == True).all()
    total_active = len(active_candidates)

    # 2. Aaj ke din ke jama shuda statuses nikalna (FIXED: status_date)
    todays_statuses = db.query(DailyStatus).filter(DailyStatus.status_date == date).all()
    submitted_today = len(todays_statuses)

    # 3. Average Progress calculate karna (FIXED: completion_percentage)
    average_progress = 0
    if submitted_today > 0:
        total_progress = sum(status.completion_percentage for status in todays_statuses) 
        average_progress = round(total_progress / submitted_today)

    # 4. Missing Candidates Dhoondna (Jinhon ne aaj report nahi di)
    submitted_cand_ids = [status.candidate_id for status in todays_statuses]
    missing_candidates = [
        {
            "id": cand.id,
            "full_name": cand.full_name,
            "training_track": cand.training_track
        }
        for cand in active_candidates if cand.id not in submitted_cand_ids
    ]

    # 5. Submitted Statuses ko Frontend ke design ke mutabiq format karna
    submitted_formatted = []
    all_cands_dict = {c.id: c for c in db.query(Candidate).all()}
    
    for status in todays_statuses:
        cand = all_cands_dict.get(status.candidate_id)
        submitted_formatted.append({
            "candidate_id": status.candidate_id,
            "candidate_name": cand.full_name if cand else "Unknown",
            "track": cand.training_track if cand else "Unknown",
            "work_completed": status.work_completed,
            "completion_percentage": status.completion_percentage  # FIXED
        })

    # Frontend ko mukammal calculations bhej dein
    return {
        "total_active": total_active,
        "submitted_today": submitted_today,
        "missing_today": len(missing_candidates),
        "average_progress": average_progress,
        "missing_candidates": missing_candidates,
        "submitted_statuses": submitted_formatted
    }

# 2. Weekly Progress Chart API
@router.get(
    "/weekly-progress",
    summary="Get Weekly Progress Analytics",
    description="Calculates and returns the average completion percentage of all interns over the past 7 days. This endpoint is specifically designed to feed data to the interactive Weekly Progress Chart."
)
def get_weekly_progress(db: Session = Depends(get_db)):
    # Aaj ki date se pichle 6 din pehle tak (Total 7 days)
    today_date = date.today()
    dates = [today_date - timedelta(days=i) for i in range(6, -1, -1)]
    
    chart_data = []
    for d in dates:
        statuses = db.query(DailyStatus).filter(DailyStatus.status_date == d).all()
        if statuses:
            total_prog = sum(s.completion_percentage for s in statuses)
            avg = round(total_prog / len(statuses))
        else:
            avg = 0
            
        chart_data.append({
            "date": d.strftime("%b %d"), # Misaal ke taur par: "Aug 20"
            "average_progress": avg
        })
        
    return chart_data