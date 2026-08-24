from sqlalchemy import Column, Integer, String, Boolean
from app.database import Base

class Admin(Base):
    __tablename__ = "admins"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    # NAYA COLUMN ADD KIYA: Email
    email = Column(String, unique=True, index=True, nullable=False) 
    hashed_password = Column(String, nullable=False)
    
    # False means pending approval from Super Admin
    is_approved = Column(Boolean, default=False)