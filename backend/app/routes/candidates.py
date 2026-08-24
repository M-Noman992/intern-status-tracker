import io
import csv
import random
from datetime import date, datetime
from fastapi.responses import StreamingResponse
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List

from app.database import get_db
from app.models.candidate import Candidate
from app.models.daily_status import DailyStatus  # NAYA IMPORT SUMMARY KE LIYE
from app.schemas.candidate import CandidateCreate, CandidateUpdate, CandidateResponse

router = APIRouter(prefix="/api/candidates", tags=["Candidates"])

# 1. Add a candidate (POST with 4-Digit Auto PIN)
@router.post(
    "/", 
    response_model=CandidateResponse, 
    status_code=status.HTTP_201_CREATED,
    summary="Register a new Intern",
    description="Creates a new candidate profile in the database and generates a unique 4-digit Login PIN."
)
def create_candidate(candidate: CandidateCreate, db: Session = Depends(get_db)):
    db_candidate = db.query(Candidate).filter(Candidate.email == candidate.email).first()
    if db_candidate:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Generate 4-digit numeric PIN
    generated_pin = str(random.randint(1000, 9999))
    
    new_candidate = Candidate(**candidate.model_dump(), pin=generated_pin)
    db.add(new_candidate)
    db.commit()
    db.refresh(new_candidate)
    return new_candidate

# 2. View all candidates (GET with Search and Pagination)
@router.get(
    "/", 
    response_model=List[CandidateResponse],
    summary="Get all Candidates (with Search & Pagination)",
    description="Retrieves a list of all enrolled interns. Use 'search' to find by name/email, and 'skip'/'limit' for pagination."
)
def read_candidates(
    skip: int = 0, 
    limit: int = 10, 
    search: str = None, 
    db: Session = Depends(get_db)
):
    query = db.query(Candidate)
    
    if search:
        query = query.filter(
            or_(
                Candidate.full_name.ilike(f"%{search}%"),
                Candidate.email.ilike(f"%{search}%")
            )
        )
    
    candidates = query.order_by(Candidate.id.desc()).offset(skip).limit(limit).all()
    return candidates

# 6. Export Candidates to CSV (GET)
@router.get(
    "/export/csv",
    summary="Export Candidates to CSV",
    description="Generates and downloads a CSV file containing the complete list of all registered candidates."
)
def export_candidates_csv(db: Session = Depends(get_db)):
    candidates = db.query(Candidate).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    writer.writerow(["ID", "Full Name", "Email", "Training Track", "Login PIN", "Is Active", "Joined Date"])
    
    for cand in candidates:
        status_text = "Active" if cand.is_active else "Inactive"
        writer.writerow([cand.id, cand.full_name, cand.email, cand.training_track, cand.pin or "N/A", status_text, str(cand.created_at)])
    
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=candidates.csv"}
    )

# 3. View a single candidate by ID (GET)
@router.get(
    "/{candidate_id}", 
    response_model=CandidateResponse,
    summary="Get Candidate by ID",
    description="Fetch a specific intern's complete profile details using their unique database ID."
)
def read_candidate(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate

# 4. Edit candidate information (PUT)
@router.put(
    "/{candidate_id}", 
    response_model=CandidateResponse,
    summary="Update Candidate Profile",
    description="Modify the details of an existing candidate."
)
def update_candidate(candidate_id: int, candidate_update: CandidateUpdate, db: Session = Depends(get_db)):
    db_candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not db_candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    update_data = candidate_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_candidate, key, value)
        
    db.commit()
    db.refresh(db_candidate)
    return db_candidate

# 5. Delete a candidate (DELETE)
@router.delete(
    "/{candidate_id}", 
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a Candidate",
    description="Permanently remove a candidate from the system."
)
def delete_candidate(candidate_id: int, db: Session = Depends(get_db)):
    db_candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not db_candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    db.delete(db_candidate)
    db.commit()
    return None

# ==========================================
# NAYA ENDPOINT: INTERN DASHBOARD SUMMARY
# ==========================================
@router.get(
    "/{candidate_id}/summary",
    summary="Get Intern Dashboard Summary",
    description="Calculates total submissions, today's status, submission rate, and current progress for the candidate portal."
)
def get_candidate_summary(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    statuses = db.query(DailyStatus).filter(DailyStatus.candidate_id == candidate_id).order_by(DailyStatus.status_date.desc()).all()
    
    total_submitted = len(statuses)
    
    today = date.today()
    submitted_today = any(s.status_date == today for s in statuses)
    
    current_progress = statuses[0].completion_percentage if statuses else 0
    
    joined_date = candidate.created_at.date() if candidate.created_at else today
    days_since_joined = (today - joined_date).days + 1
    if days_since_joined < 1:
        days_since_joined = 1
        
    submission_rate = round((total_submitted / days_since_joined) * 100) if days_since_joined > 0 else 0
    submission_rate = min(100, submission_rate) # Max 100%

    return {
        "total_submitted": total_submitted,
        "submitted_today": "Yes" if submitted_today else "No",
        "submission_rate": submission_rate,
        "current_progress": current_progress
    }