from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime

# Shared properties
class CandidateBase(BaseModel):
    full_name: str
    email: str
    training_track: str
    is_active: bool = True

# Properties to receive on Candidate creation
class CandidateCreate(CandidateBase):
    pass

# Properties to receive on Candidate update
class CandidateUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    training_track: Optional[str] = None
    is_active: Optional[bool] = None

# Properties to return to the frontend
class CandidateResponse(CandidateBase):
    id: int
    pin: Optional[str] = None  # PIN returned on registration & view
    created_at: datetime
    updated_at: datetime

    # Pydantic v2 configuration to read data from SQLAlchemy models
    model_config = ConfigDict(from_attributes=True)