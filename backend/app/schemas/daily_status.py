from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import date, datetime

class DailyStatusBase(BaseModel):
    candidate_id: int
    status_date: date
    work_completed: str
    topics_learned: str
    blockers: Optional[str] = None
    next_day_plan: str
    
    # Validation: strict 0 to 100 limit!
    completion_percentage: int = Field(ge=0, le=100, description="Must be between 0 and 100")
    
    # MISSING FIELD ADDED: Track intern edits
    intern_edit_count: int = 0

class DailyStatusCreate(DailyStatusBase):
    pass

class DailyStatusUpdate(BaseModel):
    work_completed: Optional[str] = None
    topics_learned: Optional[str] = None
    blockers: Optional[str] = None
    next_day_plan: Optional[str] = None
    completion_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    intern_edit_count: Optional[int] = None

class DailyStatusResponse(DailyStatusBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)