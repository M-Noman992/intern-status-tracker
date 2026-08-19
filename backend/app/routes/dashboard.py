from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
# Import your models (Adjust paths if your models file name is different)
from app.models import candidate as candidate_model
from app.models import daily_status as status_model

router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"]
)

@router.get("/summary")
def get_dashboard_summary(date: str = Query(..., description="Date in YYYY-MM-DD format"), db: Session = Depends(get_db)):
    try:
        # Date string ko python Date object mein convert karna
        target_date = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

    # DB se Data lana
    active_candidates = db.query(candidate_model.Candidate).filter(candidate_model.Candidate.is_active == True).all()
    statuses_today = db.query(status_model.DailyStatus).filter(status_model.DailyStatus.status_date == target_date).all()

    # Logic: Submitted aur Missing Candidates alag karna
    submitted_candidate_ids = [s.candidate_id for s in statuses_today]
    missing_candidates = [c for c in active_candidates if c.id not in submitted_candidate_ids]

    # Average completion percentage nikalna
    avg_completion = 0
    if statuses_today:
        avg_completion = sum(s.completion_percentage for s in statuses_today) / len(statuses_today)

    # Submitted candidates ka data UI ke table ke liye tayyar karna
    submitted_statuses_data = []
    for status in statuses_today:
        cand = next((c for c in active_candidates if c.id == status.candidate_id), None)
        if cand:
            submitted_statuses_data.append({
                "candidate_name": cand.full_name,
                "track": cand.training_track,
                "work_completed": status.work_completed,
                "completion_percentage": status.completion_percentage
            })

    # Return Response
    return {
        "total_active": len(active_candidates),
        "submitted_today": len(statuses_today),
        "missing_today": len(missing_candidates),
        "average_progress": round(avg_completion, 1),
        "missing_candidates": [{"id": c.id, "full_name": c.full_name, "training_track": c.training_track} for c in missing_candidates],
        "submitted_statuses": submitted_statuses_data
    }