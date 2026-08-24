from sqlalchemy import Column, Integer, String, Text, Date, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.database import Base

class DailyStatus(Base):
    __tablename__ = "daily_statuses"

    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(Integer, ForeignKey("candidates.id"), nullable=False, index=True)
    status_date = Column(Date, nullable=False, index=True)
    
    work_completed = Column(Text, nullable=False)
    topics_learned = Column(Text, nullable=False)
    blockers = Column(Text, nullable=True)
    next_day_plan = Column(Text, nullable=False)
    completion_percentage = Column(Integer, nullable=False)
    
    # NAYA COLUMN: Track karne ke liye intern ne kitni dafa edit kiya
    intern_edit_count = Column(Integer, default=0)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    candidate = relationship("Candidate", back_populates="statuses")

    # Assignment Requirement: Prevent duplicate status for same date
    __table_args__ = (
        UniqueConstraint('candidate_id', 'status_date', name='uq_candidate_status_date'),
    )