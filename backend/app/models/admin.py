from sqlalchemy import Column, Integer, String, Boolean
from app.database import Base

class Admin(Base):
    __tablename__ = "admins"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    #for approved new user
    is_approved = Column(Boolean, default=False)