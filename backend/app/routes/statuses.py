from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List, Optional
from datetime import date

from app.database import get_db
from app.models.daily_status import DailyStatus
from app.models.candidate import Candidate
from app.schemas.daily_status import DailyStatusCreate, DailyStatusUpdate, DailyStatusResponse

router = APIRouter(prefix="/api/statuses", tags=["Daily Statuses"])

# 1. Create a daily status (POST)
@router.post("/", response_model=DailyStatusResponse, status_code=status.HTTP_201_CREATED)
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
        # Yeh error tab aayega jab ek hi date par doosra status submit hoga (UniqueConstraint)
        db.rollback()
        raise HTTPException(
            status_code=400, 
            detail="A status report for this candidate on this date already exists."
        )

# 2. View status history with filters (GET)
@router.get("/", response_model=List[DailyStatusResponse])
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

# 3. View a single status by ID (GET)
@router.get("/{status_id}", response_model=DailyStatusResponse)
def read_status(status_id: int, db: Session = Depends(get_db)):
    db_status = db.query(DailyStatus).filter(DailyStatus.id == status_id).first()
    if not db_status:
        raise HTTPException(status_code=404, detail="Status not found")
    return db_status

# 4. Edit a status (PUT)
@router.put("/{status_id}", response_model=DailyStatusResponse)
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
@router.delete("/{status_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_status(status_id: int, db: Session = Depends(get_db)):
    db_status = db.query(DailyStatus).filter(DailyStatus.id == status_id).first()
    if not db_status:
        raise HTTPException(status_code=404, detail="Status not found")
    
    db.delete(db_status)
    db.commit()
    return None