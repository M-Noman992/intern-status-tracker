import io
import csv
from fastapi.responses import StreamingResponse
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List

from app.database import get_db
from app.models.candidate import Candidate
from app.schemas.candidate import CandidateCreate, CandidateUpdate, CandidateResponse

router = APIRouter(prefix="/api/candidates", tags=["Candidates"])

# 1. Add a candidate (POST)
@router.post(
    "/", 
    response_model=CandidateResponse, 
    status_code=status.HTTP_201_CREATED,
    summary="Register a new Intern",
    description="This endpoint creates a new candidate profile in the database. The email address provided must be unique."
)
def create_candidate(candidate: CandidateCreate, db: Session = Depends(get_db)):
    db_candidate = db.query(Candidate).filter(Candidate.email == candidate.email).first()
    if db_candidate:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    new_candidate = Candidate(**candidate.model_dump())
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
    
    # Search Logic
    if search:
        query = query.filter(
            or_(
                Candidate.full_name.ilike(f"%{search}%"),
                Candidate.email.ilike(f"%{search}%")
            )
        )
    
    # Pagination Logic
    candidates = query.offset(skip).limit(limit).all()
    return candidates

# 6. Export Candidates to CSV (GET)
# NOTE: This must be placed above the ID route so FastAPI doesn't interpret "export" as a path parameter
@router.get(
    "/export/csv",
    summary="Export Candidates to CSV",
    description="Generates and downloads a CSV file containing the complete list of all registered candidates."
)
def export_candidates_csv(db: Session = Depends(get_db)):
    candidates = db.query(Candidate).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # CSV File Headers (Columns)
    writer.writerow(["ID", "Full Name", "Email", "Training Track", "Is Active", "Joined Date"])
    
    # Populate rows with database data
    for cand in candidates:
        writer.writerow([cand.id, cand.full_name, cand.email, cand.training_track, cand.is_active, cand.created_at])
    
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
    description="Modify the details of an existing candidate, such as updating their track or changing their active status."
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
    description="Permanently remove a candidate from the system. Warning: This will also delete their related statuses."
)
def delete_candidate(candidate_id: int, db: Session = Depends(get_db)):
    db_candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not db_candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    db.delete(db_candidate)
    db.commit()
    return None