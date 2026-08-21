import io
import csv
from fastapi.responses import StreamingResponse
from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models.daily_status import DailyStatus
from app.models.candidate import Candidate
from app.schemas.daily_status import DailyStatusCreate, DailyStatusUpdate, DailyStatusResponse

router = APIRouter(prefix="/api/statuses", tags=["Daily Statuses"])

# 1. Create a daily status (POST)
@router.post(
    "/", 
    response_model=DailyStatusResponse, 
    status_code=status.HTTP_201_CREATED,
    summary="Submit Daily Status",
    description="Records a new daily progress report for a specific candidate. The system ensures that only one status report can be submitted per candidate per day to prevent duplicates."
)
def create_status(status_in: DailyStatusCreate, db: Session = Depends(get_db)):
    # Check if candidate exists
    candidate = db.query(Candidate).filter(Candidate.id == status_in.candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    new_status = DailyStatus(**status_in.model_dump())
    db.add(new_status)
    
    try:
        db.commit()
        db.refresh(new_status)
        return new_status
    except IntegrityError:
        # This error occurs when a second status is submitted for the same date (UniqueConstraint)
        db.rollback()
        raise HTTPException(
            status_code=400, 
            detail="A status report for this candidate on this date already exists."
        )

# 2. View status history with filters (GET)
@router.get(
    "/", 
    response_model=List[DailyStatusResponse],
    summary="Get Status History (with Filters)",
    description="Retrieves a list of submitted daily statuses. Supports filtering by specific candidate ID, exact date, or a date range (date_from / date_to)."
)
def read_statuses(
    candidate_id: Optional[int] = None,
    status_date: Optional[date] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    db: Session = Depends(get_db)
):
    query = db.query(DailyStatus)
    
    # Applying Filters
    if candidate_id:
        query = query.filter(DailyStatus.candidate_id == candidate_id)
    if status_date:
        query = query.filter(DailyStatus.status_date == status_date)
    if date_from:
        query = query.filter(DailyStatus.status_date >= date_from)
    if date_to:
        query = query.filter(DailyStatus.status_date <= date_to)
        
    return query.order_by(DailyStatus.status_date.desc()).all()

# 6. Export Daily Statuses to CSV with Filters & Candidate Name
# NOTE: This route must be placed above the ID route to prevent FastAPI from treating "export" as a path parameter!
@router.get(
    "/export/csv",
    summary="Export Daily Statuses to CSV",
    description="Generates and downloads a CSV report of daily statuses. It automatically applies the selected candidate and date filters so management can download specific reports."
)
def export_statuses_csv(
    candidate_id: Optional[int] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    db: Session = Depends(get_db)
):
    # Join with the Candidate model to fetch the candidate's name
    query = db.query(DailyStatus).join(Candidate)
    
    if candidate_id:
        query = query.filter(DailyStatus.candidate_id == candidate_id)
    if from_date:
        query = query.filter(DailyStatus.status_date >= from_date)
    if to_date:
        query = query.filter(DailyStatus.status_date <= to_date)
        
    statuses = query.all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # CSV Headers (Replaced Candidate ID with Candidate Name for better readability)
    writer.writerow(["Status ID", "Candidate Name", "Date", "Completion %", "Work Completed", "Topics Learned", "Blockers", "Next Day Plan"])
    
    for s in statuses:
        # Extract the intern's name from relational data
        cand_name = s.candidate.full_name if s.candidate else "Unknown"
        
        writer.writerow([
            s.id,
            cand_name,
            str(s.status_date), # Convert date to string format for the CSV
            f"{s.completion_percentage}%",
            s.work_completed,
            s.topics_learned,
            s.blockers or "None",
            s.next_day_plan
        ])
        
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=daily_statuses_report.csv"}
    )

# 3. View a single status by ID (GET)
@router.get(
    "/{status_id}", 
    response_model=DailyStatusResponse,
    summary="Get Single Status by ID",
    description="Fetch the complete details of a specific daily status report using its unique database ID."
)
def read_status(status_id: int, db: Session = Depends(get_db)):
    db_status = db.query(DailyStatus).filter(DailyStatus.id == status_id).first()
    if not db_status:
        raise HTTPException(status_code=404, detail="Status not found")
    return db_status

# 4. Edit a status (PUT)
@router.put(
    "/{status_id}", 
    response_model=DailyStatusResponse,
    summary="Update a Status Report",
    description="Modify an existing daily status report. Useful for updating work completed, progress percentage, or adding missing blockers."
)
def update_status(status_id: int, status_update: DailyStatusUpdate, db: Session = Depends(get_db)):
    db_status = db.query(DailyStatus).filter(DailyStatus.id == status_id).first()
    if not db_status:
        raise HTTPException(status_code=404, detail="Status not found")
    
    update_data = status_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_status, key, value)
        
    db.commit()
    db.refresh(db_status)
    return db_status

# 5. Delete a status (DELETE)
@router.delete(
    "/{status_id}", 
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a Status Report",
    description="Permanently remove a specific daily status report from the system."
)
def delete_status(status_id: int, db: Session = Depends(get_db)):
    db_status = db.query(DailyStatus).filter(DailyStatus.id == status_id).first()
    if not db_status:
        raise HTTPException(status_code=404, detail="Status not found")
    
    db.delete(db_status)
    db.commit()
    return None